// React
import { SupplierSelector } from '@/components/common/form/global-inputs/SupplierAsyncSelect'
import { usePaymentConditions } from '@/hooks/queries/usePaymentConditions'
import { suggestedCardFee } from '@/lib/card-fee'
import { AlertBanner } from '@/components/ui/alert-banner'
import { useEffect, useMemo, useRef } from 'react'

// UI
import { toast } from 'sonner'
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogDescription,
} from '@/components/ui/dialog'
import { Form } from '@/components/ui/form'
import { Button } from '@/components/ui/button'
import { FeaturedIcon } from '@/components/ui/featured-icon'

// Components
import { Separator } from '@/components/ui/separator'
import { PrintReceiptButton } from '../PrintReceiptButton'
import { FormBrlInput } from '@/components/common/form/FormBrlInput'
import { FormDatePickerInput } from '@/components/common/form/FormDatePickerInput'
import { FormSelect } from '@/components/common/form/FormSelect'
import { SelectTransactionNatureField } from '@/components/common/form/global-inputs/TransactionNatureSelectField'
import { AvailablePaymentConditionsSelectField } from '@/components/common/form/global-inputs/AvailablePaymentConditionsSelectField'
import { SelectTransactionCategoryField } from '@/components/common/form/global-inputs/TransactionCategorySelectField'

// Form
import { useForm } from 'react-hook-form'
import { schema, type FormType } from './schema'
import { zodResolver } from '@hookform/resolvers/zod'

// Third-party
import { useQuery, useQueryClient } from '@tanstack/react-query'

// Icons
import { IconCircleCheck, IconCornerRightDown } from '@tabler/icons-react'

// Types
import type {
  InstallmentType,
  TransactionListType,
} from '@/types/financial/financialFlow'

// Actions
import { updateItemNew } from '@/actions/_cruds'
import { getBankAccounts } from '@/actions/cash-accounts'

// Hooks
import { useAlertDialog } from '@/store/useAlertDialog'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'

// Lib
import { cn, formatCurrencyToBrl } from '@/lib/utils'
import { accountsForMethod } from '@/lib/accountsForMethod'
import { installmentTotal } from '@/lib/installment-value'
import { InfoHint } from '@/components/common/InfoHint'

interface Props {
  open: boolean
  setOpen: (value: string) => void
  rowData?: InstallmentType
  transactionData?: TransactionListType
  type?: 'receivable' | 'payable'
  transactionDialogOpen?: (open: boolean) => void
  triggerLoading?: () => void
}

export function PaymentDialog({
  type,
  open,
  rowData,
  transactionData,
  setOpen,
  transactionDialogOpen,
  triggerLoading,
}: Props) {
  const form = useForm<FormType>({
    resolver: zodResolver(schema),
  })

  const { watch, reset, handleSubmit, formState, setValue } = form

  const queryClient = useQueryClient()

  const alertDialog = useAlertDialog()

  const { canCreatePaymentDifference } = usePlanFeatures()
  const { notifyActionError } = usePlanErrorToast()

  const paymentConditionId = watch('paymentConditionId') || ''
  const bankAccountId = watch('bankAccountId') || ''
  const totalValue = watch('totalValue') || 0
  const amount = watch('amount') || 0
  const differenceNatureId = watch('differenceNatureId') || ''

  // Depois da forma de pagamento, só as contas ativas que recebem (ou pagam)
  // nela; a primeira vem escolhida (regra em lib/accountsForMethod)
  const { data: accountsRes } = useQuery({
    queryKey: ['bank-accounts-for-payment'],
    queryFn: () => getBankAccounts(),
    enabled: open,
  })
  const accountOptions = useMemo(
    () =>
      accountsForMethod(
        accountsRes?.data ?? [],
        paymentConditionId,
        type ?? 'receivable',
      ),
    [accountsRes, paymentConditionId, type],
  )

  // Calcula a diferença entre valor pago e valor original
  const difference = useMemo(() => {
    if (!totalValue || !amount) return 0
    return amount - totalValue
  }, [totalValue, amount])

  // O vale da folha (15/12/2026): pago por outro valor, não há diferença a
  // lançar. O valor pago passa a ser o valor do vale na folha
  const isAdvance =
    type === 'payable' && transactionData?.financialType === 'ADVANCE'
  const advanceChanged = isAdvance && difference !== 0

  // A taxa da operadora na baixa (Maicol, 15/12/2026): quem recebe em uma
  // etapa, sem conciliar, vê o valor a receber já sem a taxa cadastrada na
  // condição de pagamento, e informa o que caiu de fato. A diferença vira
  // despesa do fornecedor que fica com a taxa. Na conta que provisiona, a
  // taxa fica para a compensação, quando o dinheiro cai.
  const { data: conditions } = usePaymentConditions()
  const condition = conditions.find((item) => item.id === paymentConditionId)
  const provisions =
    accountOptions
      .find((account) => account.id === bankAccountId)
      ?.rules.find((rule) => rule.methodId === paymentConditionId)
      ?.incomeType === 'PROVISION'
  const suggestedFee = useMemo(
    () =>
      type === 'receivable' && canCreatePaymentDifference() && !provisions
        ? suggestedCardFee(
            condition,
            totalValue,
            transactionData?.installmentsQuantity || 1,
          )
        : 0,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [type, provisions, condition, totalValue, transactionData],
  )
  const isCardFee = suggestedFee > 0 && difference < 0

  // O valor recebido acompanha a forma e a conta escolhidas: sem a taxa
  // quando a forma tem uma, cheio nas outras. Depois, vale o que a pessoa
  // digitar
  const lastSuggestedRef = useRef<number | null>(null)
  useEffect(() => {
    if (!open || !totalValue) {
      lastSuggestedRef.current = null
      return
    }
    if (lastSuggestedRef.current === suggestedFee) return
    // Na abertura sem taxa, o valor já está cheio: não mexe
    if (lastSuggestedRef.current !== null || suggestedFee > 0) {
      setValue('amount', totalValue - suggestedFee)
    }
    lastSuggestedRef.current = suggestedFee
    setValue(
      'feeSupplierId',
      condition?.feeSupplier
        ? { label: condition.feeSupplier.name, value: condition.feeSupplier.id }
        : null,
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, totalValue, suggestedFee, condition?.feeSupplier?.id])

  // Se há diferença, determina se os campos de centro de custos são obrigatórios
  const hasDifference = difference !== 0 && !isAdvance && !isCardFee

  // Calcula o tipo da diferença atual
  const differenceType = useMemo(() => {
    if (difference === 0) return null
    return (type === 'payable' && difference > 0) ||
      (type === 'receivable' && difference < 0)
      ? 'payable'
      : 'receivable'
  }, [difference, type])

  // Ref para rastrear o tipo anterior da diferença
  const previousDifferenceTypeRef = useRef<string | null>(null)

  useEffect(() => {
    if (open) {
      // O valor da parcela já com o acréscimo (31/12/2026): a venda de
      // R$ 1.000 com R$ 50 de acréscimo recebe R$ 1.050.
      // Em centavos inteiros (01/01/2027): a conta gravada com fração de
      // centavo (R$ 91,354437, da venda por m² ou com desconto em %) baixa
      // pelos R$ 91,35 que a tela mostra. Antes, digitar esse mesmo valor
      // abria um "Saldo" de R$ 0,004 e pedia natureza e categoria para ele
      const value = Math.round(installmentTotal(rowData))
      reset({
        paidDate: new Date(),
        paymentConditionId: rowData?.paymentCondition?.id || '',
        bankAccountId: rowData?.bankAccount?.id,
        totalValue: value,
        amount: value,
        differenceNatureId: '',
        differenceCategoryId: '',
      })

      // Reset do ref quando modal abre
      previousDifferenceTypeRef.current = null
    }
  }, [open, rowData, reset])

  // A conta acompanha a forma: a que já estava vale se a forma a aceita;
  // senão entra a primeira da regra (ou nenhuma, se nenhuma conta aceita)
  useEffect(() => {
    if (!accountsRes) return
    if (accountOptions.some((account) => account.id === bankAccountId)) return
    setValue('bankAccountId', accountOptions[0]?.id ?? '', {
      shouldValidate: !!bankAccountId,
    })
  }, [accountsRes, accountOptions, bankAccountId, setValue])

  // O banco só acompanha a conta escolhida: um banco pode ter mais de uma
  // conta, então ele aparece travado, para manter o desenho de sempre
  const chosenBank =
    accountOptions.find((account) => account.id === bankAccountId)?.bankName ??
    ''
  useEffect(() => {
    setValue('bankId', chosenBank)
  }, [chosenBank, setValue])

  // Limpa a categoria quando a natureza é alterada
  useEffect(() => {
    setValue('differenceCategoryId', '')
  }, [differenceNatureId, setValue])

  // Limpa natureza e categoria quando o tipo da diferença muda (receita/despesa)
  useEffect(() => {
    if (
      previousDifferenceTypeRef.current !== null &&
      previousDifferenceTypeRef.current !== differenceType &&
      differenceType !== null
    ) {
      setValue('differenceNatureId', '')
      setValue('differenceCategoryId', '')
    }
    previousDifferenceTypeRef.current = differenceType
  }, [differenceType, setValue])

  const paymentLabel = type === 'payable' ? 'Valor pago' : 'Valor recebido'
  const additionalFee = rowData?.additionalFee || 0

  const submitPayment = async ({ feeSupplierId, ...data }: FormType) => {
    delete data.totalValue
    delete data.bankId

    // Adicionar dados da diferença se necessário (apenas se tem feature)
    // Com a diferença lançada à parte, a parcela baixa pelo valor dela: o
    // servidor lança a parcela e a diferença na conta, e mandar o valor pago
    // contava a diferença duas vezes no saldo (R$ 100 pagos com R$ 102 tiravam
    // R$ 104 da conta; 11/12/2026)
    const submitData = {
      ...data,
      ...(hasDifference &&
        canCreatePaymentDifference() && {
          amount: totalValue,
          difference,
          differenceNatureId: data.differenceNatureId,
          differenceCategoryId: data.differenceCategoryId,
        }),
    }

    // Remover campos de diferença se não há diferença ou não tem feature
    if (!hasDifference || !canCreatePaymentDifference()) {
      delete submitData.differenceNatureId
      delete submitData.differenceCategoryId
    }

    // A taxa da operadora: a parcela baixa pelo valor cheio, e o valor que
    // caiu na conta vai ao lado, com o fornecedor que fica com a taxa
    if (isCardFee) {
      Object.assign(submitData, {
        amount: totalValue,
        deposited: data.amount,
        feeSupplierId: feeSupplierId?.value,
      })
    }

    const response = await updateItemNew({
      route: `/financial/${type}/pay-installment/${rowData?.id}`,
      data: submitData,
    })

    if (response.success) {
      queryClient.invalidateQueries()
      toast.success(
        `${type === 'payable' ? 'Pagamento confirmado!' : 'Recebimento confirmado!'}`,
      )
      handleOpenChange(false)
      transactionDialogOpen?.(false)
      triggerLoading?.()
    } else {
      // Lançar a diferença é recurso de plano: o servidor recusa sem ele.
      notifyActionError(response)
    }
  }

  const onSubmit = async (data: FormType) => {
    if (isCardFee && !data.feeSupplierId?.value) {
      toast.error(
        'Informe o fornecedor que fica com a taxa (a operadora de cartão).',
      )
      return
    }
    if (hasDifference && !canCreatePaymentDifference()) {
      const confirmed = await alertDialog.open({
        title: 'Alterar valor?',
        description: `O ${paymentLabel.toLowerCase()} é diferente do valor da parcela. Deseja alterar o valor da movimentação?`,
        cancelLabel: 'Cancelar',
        confirmLabel: 'Alterar',
        confirmVariant: 'default',
        toastMsg: {
          loading: `Aguarde...`,
          success: `Valor alterado!`,
          error: `Erro ao processar ${type === 'payable' ? 'pagamento' : 'recebimento'}.`,
        },
      })

      if (!confirmed) return
    }

    // Se há diferença e tem feature, validar se os campos necessários foram preenchidos
    if (
      hasDifference &&
      canCreatePaymentDifference() &&
      (!data.differenceNatureId || !data.differenceCategoryId)
    ) {
      toast.error('Selecione a natureza e categoria para a diferença')
      return
    }

    await submitPayment(data)
  }

  const handleOpenChange = (openDialog: boolean) => {
    setOpen(openDialog ? 'payment' : '')
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[644px]">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <div className="min-w-0">
              <DialogTitle className="mb-1">
                {type === 'payable' ? 'Pagamento' : 'Recebimento'}
              </DialogTitle>
              <DialogDescription className="truncate">
                {`${transactionData?.client?.name || transactionData?.supplier?.name || transactionData?.employee?.name || ''} - ${transactionData?.description || ''}`}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <DialogBody>
          <Form {...form}>
            <form
              id="edit-transaction-data"
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="flex flex-wrap gap-4"
            >
              <FormDatePickerInput
                name="paidDate"
                label={
                  type === 'payable'
                    ? 'Data do pagamento'
                    : 'Data do recebimento'
                }
                width="flex-[1_0_250px]"
              />
              <AvailablePaymentConditionsSelectField
                name="paymentConditionId"
                label="Forma de pagamento"
                width="flex-[1_0_250px]"
                type={type}
              />
              <FormSelect
                name="bankId"
                label="Banco"
                width="flex-[1_0_250px]"
                placeholder="—"
                options={
                  chosenBank ? [{ value: chosenBank, label: chosenBank }] : []
                }
                disabled
              />
              {/* Uma conta só aceita a forma: ela já vem e o campo fica travado */}
              <FormSelect
                name="bankAccountId"
                label="Conta"
                width="flex-[1_0_250px]"
                placeholder={
                  !paymentConditionId
                    ? 'Escolha a forma de pagamento'
                    : type === 'payable'
                      ? 'Nenhuma conta paga nesta forma'
                      : 'Nenhuma conta recebe nesta forma'
                }
                emptyMessage={
                  type === 'payable'
                    ? 'Nenhuma conta paga nesta forma'
                    : 'Nenhuma conta recebe nesta forma'
                }
                options={accountOptions.map((account) => ({
                  value: account.id,
                  label: account.name,
                }))}
                disabled={accountOptions.length <= 1}
              />
              <FormBrlInput
                name="totalValue"
                placeholder="0,00"
                label="Valor"
                startAdornment={<>R$</>}
                width="flex-[1_0_250px]"
                disabled
              />
              <FormBrlInput
                name="amount"
                placeholder="0,00"
                label={type === 'payable' ? 'Valor pago' : 'Valor recebido'}
                startAdornment={<>R$</>}
                width="flex-[1_0_250px]"
              />

              {additionalFee > 0 && (
                <p className="w-full text-sm text-gray-600">
                  {`O valor inclui ${formatCurrencyToBrl(additionalFee)} de acréscimo.`}
                </p>
              )}

              {advanceChanged && (
                <AlertBanner
                  variant="info"
                  className="w-full rounded-lg border"
                  title={`O vale passa a ser de ${formatCurrencyToBrl(amount)} na folha`}
                  description="O valor pago corrige o vale e o salário a receber. Ele não pode passar do que o colaborador tem a receber nesta folha."
                />
              )}

              {isCardFee && (
                <div className="w-full space-y-3 rounded-lg border bg-gray-50 p-4">
                  <p className="text-sm font-medium text-gray-800">
                    {`Taxa da operadora: ${formatCurrencyToBrl(-difference)}`}
                  </p>
                  <p className="text-sm text-gray-600">
                    O valor recebido já vem sem a taxa cadastrada nesta forma de
                    pagamento. Confira com o que caiu na conta e corrija se for
                    diferente. A taxa sai como despesa do fornecedor abaixo.
                  </p>
                  <SupplierSelector
                    name="feeSupplierId"
                    labelSuffix={
                      <InfoHint title="Fornecedor que fica com a taxa">
                        <p>
                          Escolha a operadora do cartão ou do boleto, cadastrada
                          como fornecedor.
                        </p>
                        <p>
                          Se ainda não existe, cadastre em Cadastros ›
                          Fornecedores e volte aqui.
                        </p>
                      </InfoHint>
                    }
                    label="Fornecedor que fica com a taxa"
                    width="w-full"
                  />
                </div>
              )}

              {/* Seção de Diferença */}
              {hasDifference && (
                <div className="w-full p-4 border rounded-lg bg-gray-50">
                  <div
                    className={cn(
                      'flex justify-between gap-5 rounded-lg p-3',
                      (type === 'payable' && difference > 0) ||
                        (type === 'receivable' && difference < 0)
                        ? 'bg-error-200 text-error-900'
                        : 'bg-success-200 text-success-900',
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <FeaturedIcon
                        tone={
                          (type === 'payable' && difference > 0) ||
                          (type === 'receivable' && difference < 0)
                            ? 'error'
                            : 'success'
                        }
                        size="sm"
                        Icon={IconCornerRightDown}
                      />
                      <p className="text-sm font-medium">Saldo</p>
                    </div>
                    <p className="text-sm font-semibold">
                      {formatCurrencyToBrl(difference)}
                    </p>
                  </div>

                  {canCreatePaymentDifference() && (
                    <>
                      <Separator className="my-5" />

                      <div className="flex flex-wrap gap-4">
                        <SelectTransactionNatureField
                          name="differenceNatureId"
                          label="Natureza"
                          width="flex-[1_0_250px]"
                          type={
                            (type === 'payable' && difference > 0) ||
                            (type === 'receivable' && difference < 0)
                              ? 'payable'
                              : 'receivable'
                          }
                        />
                        <SelectTransactionCategoryField
                          name="differenceCategoryId"
                          label="Categoria"
                          width="flex-[1_0_250px]"
                          natureId={differenceNatureId}
                        />
                      </div>
                    </>
                  )}
                </div>
              )}
            </form>
          </Form>
        </DialogBody>
        <DialogFooter className="sm:justify-between">
          <div>
            <PrintReceiptButton
              type={type}
              installmentId={rowData?.id}
              paidDate={watch('paidDate')}
              // O recibo é do que o cliente pagou: com a taxa da operadora, o
              // valor da parcela, e não o que caiu na conta
              paidAmount={isCardFee ? totalValue : amount}
              feeIncluded
            />
          </div>
          <div className="space-x-4">
            <DialogClose asChild>
              <Button type="button" variant="neutralOutline">
                Cancelar
              </Button>
            </DialogClose>
            <Button
              type="submit"
              form="edit-transaction-data"
              RightIcon={IconCircleCheck}
              isLoading={formState.isSubmitting}
            >
              {type === 'payable'
                ? 'Confirmar pagamento'
                : 'Confirmar recebimento'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

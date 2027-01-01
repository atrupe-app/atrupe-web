// React
import { SupplierSelector } from '@/components/common/form/global-inputs/SupplierAsyncSelect'
import { usePaymentConditions } from '@/hooks/queries/usePaymentConditions'
import { isCardCondition, suggestedCardFeeOfAll } from '@/lib/card-fee'
import { AlertBanner } from '@/components/ui/alert-banner'
import { useEffect, useMemo, useRef, useState } from 'react'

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
import { Checkbox } from '@/components/ui/checkbox'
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
import { getItem, updateItemNew } from '@/actions/_cruds'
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

  // O cartão parcelado (Maicol, 01/01/2027): o cliente passa o cartão uma
  // vez só, e a baixa de uma parcela pode levar junto as outras parcelas em
  // aberto do título. Na conta que provisiona, ficam Provisionadas; na que
  // compensa na baixa, ficam Pagas. Nenhuma fica em aberto para vencer, e o
  // servidor explica o que foi feito nas Observações do título
  const [settleAll, setSettleAll] = useState(false)
  const { data: titleRes } = useQuery({
    queryKey: ['installment-details', transactionData?.id],
    queryFn: () =>
      getItem({ route: `/financial/receivable/${transactionData?.id}` }),
    enabled: open && type === 'receivable' && !!transactionData?.id,
  })
  const openInstallments = useMemo(
    () =>
      ((titleRes?.data?.installments ?? []) as InstallmentType[]).filter(
        (row) => row.status === 'PENDING' || row.status === 'OVERDUE',
      ),
    [titleRes],
  )
  // Cada parcela em centavos inteiros, como a baixa de uma só
  const openValues = useMemo(
    () => openInstallments.map((row) => Math.round(installmentTotal(row))),
    [openInstallments],
  )
  const openTotal = useMemo(
    () => openValues.reduce((sum, value) => sum + value, 0),
    [openValues],
  )
  const ownValue = Math.round(installmentTotal(rowData))
  // "1, 2, 3, 4": sem "e", para a frase servir nos três idiomas
  const openNumbers = openInstallments
    .map((row) => row.installmentNumber)
    .join(', ')
  const canSettleAll =
    type === 'receivable' &&
    isCardCondition(condition) &&
    openInstallments.length >= 2 &&
    openInstallments.some((row) => row.id === rowData?.id) &&
    openValues.every((value) => value > 0)

  // A taxa de uma parcela, ou a soma da taxa de cada parcela em aberto
  const feeOf = (values: number[]) =>
    type === 'receivable' && canCreatePaymentDifference() && !provisions
      ? suggestedCardFeeOfAll(
          condition,
          values,
          transactionData?.installmentsQuantity || 1,
        )
      : 0
  const suggestedFee = useMemo(
    () => feeOf(settleAll ? openValues : [totalValue]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      type,
      provisions,
      condition,
      totalValue,
      transactionData,
      settleAll,
      openValues,
    ],
  )
  const isCardFee = suggestedFee > 0 && difference < 0

  // O valor recebido acompanha a forma e a conta escolhidas: sem a taxa
  // quando a forma tem uma, cheio nas outras. Depois, vale o que a pessoa
  // digitar
  const lastSuggestedRef = useRef<number | null>(null)
  // Cada vez que a janela carrega uma parcela, a sugestão é refeita. Sem
  // isso, reabrir a mesma parcela trazia o valor cheio, sem a taxa: os
  // valores não mudavam e a conta abaixo não rodava de novo (01/01/2027)
  const [loadCount, setLoadCount] = useState(0)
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
  }, [open, loadCount, totalValue, suggestedFee, condition?.feeSupplier?.id])

  // Marcar ou desmarcar "baixar todas": o valor passa a ser a soma das
  // parcelas em aberto, ou volta a ser o desta parcela
  const applySettleAll = (checked: boolean) => {
    const values = checked ? openValues : [ownValue]
    const total = values.reduce((sum, value) => sum + value, 0)
    const fee = feeOf(values)
    setSettleAll(checked)
    setValue('totalValue', total)
    setValue('amount', total - fee)
    // O valor recebido já saiu sem a taxa: o efeito acima não refaz a conta
    lastSuggestedRef.current = fee
  }

  // A oferta some (a forma deixou de ser cartão) ou as parcelas em aberto
  // mudaram com a janela aberta: os valores acompanham
  useEffect(() => {
    if (!open || !settleAll) return
    if (!canSettleAll) applySettleAll(false)
    else if (openTotal !== totalValue) applySettleAll(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, settleAll, canSettleAll, openTotal, totalValue])

  // Se há diferença, determina se os campos de centro de custos são obrigatórios
  const hasDifference = difference !== 0 && !isAdvance && !isCardFee
  // Todas as parcelas de uma vez: o recebido é o total delas. A diferença
  // (juros, desconto) é de uma parcela, e se lança baixando uma por vez
  const settleAllBlocked = settleAll && hasDifference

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
      // A janela abre para esta parcela: "baixar todas" é uma escolha de
      // cada abertura, e a taxa é sugerida de novo
      setSettleAll(false)
      lastSuggestedRef.current = null
      setLoadCount((count) => count + 1)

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
  // O acréscimo desta parcela, ou o de todas as parcelas em aberto
  const additionalFee = settleAll
    ? openInstallments.reduce((sum, row) => sum + (row.additionalFee || 0), 0)
    : rowData?.additionalFee || 0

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

    // Todas as parcelas em aberto de uma vez: o valor é a soma delas, e o
    // servidor baixa cada uma pelo valor dela
    if (settleAll) {
      Object.assign(submitData, { amount: totalValue, allOpen: true })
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
      const settled = Number(response.data?.settled) || 0
      toast.success(
        settled > 1
          ? `Recebimento confirmado: ${settled} parcelas baixadas.`
          : `${type === 'payable' ? 'Pagamento confirmado!' : 'Recebimento confirmado!'}`,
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
    if (settleAllBlocked) {
      toast.error(
        'Para baixar todas as parcelas de uma vez, o valor recebido precisa ser o total delas. Com diferença a lançar, baixe uma parcela por vez.',
      )
      return
    }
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
              {/* O cartão parcelado: a baixa leva junto as outras parcelas
                  em aberto do título */}
              {canSettleAll && (
                <div className="w-full rounded-lg border bg-gray-50 p-4">
                  <div className="flex items-center gap-1.5">
                    <label className="inline-flex cursor-pointer select-none items-center gap-2 text-sm font-medium text-gray-800">
                      <Checkbox
                        checked={settleAll}
                        onCheckedChange={(checked) => applySettleAll(!!checked)}
                      />
                      <span>
                        {`Baixar as ${openInstallments.length} parcelas em aberto de uma vez (${formatCurrencyToBrl(openTotal)})`}
                      </span>
                    </label>
                    <InfoHint title="Baixar todas as parcelas">
                      <p>
                        Use quando o cliente passou o cartão uma vez só, no
                        valor de todas as parcelas.
                      </p>
                      <p>
                        Na conta que provisiona, as parcelas ficam
                        Provisionadas, e cada uma vira Paga quando é compensada.
                        Na conta que compensa na baixa, todas ficam Pagas agora.
                      </p>
                      <p>
                        Nenhuma fica em aberto para vencer. As Observações do
                        título guardam o que foi feito.
                      </p>
                    </InfoHint>
                  </div>
                  <p className="mt-1 text-sm text-gray-600">
                    {settleAll
                      ? `O valor passa a ser o das parcelas ${openNumbers}. O recibo continua sendo o de cada parcela.`
                      : 'O cliente passou o cartão uma vez só? Marque para não deixar parcela em aberto.'}
                  </p>
                </div>
              )}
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

              {settleAllBlocked && (
                <AlertBanner
                  variant="warning"
                  className="w-full rounded-lg border"
                  title="O valor recebido precisa ser o total das parcelas"
                  description="Para baixar todas de uma vez, não pode haver diferença a lançar. Com juros, desconto ou outra diferença, baixe uma parcela por vez."
                />
              )}

              {/* Seção de Diferença */}
              {hasDifference && !settleAll && (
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
              // Com todas as parcelas de uma vez, o recibo é o desta parcela
              paidAmount={
                settleAll ? ownValue : isCardFee ? totalValue : amount
              }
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

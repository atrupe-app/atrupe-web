// React
import { useEffect, useState } from 'react'

// UI
import { toast } from 'sonner'
import {
  Dialog,
  DialogBody,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogTrigger,
  DialogDescription,
} from '@/components/ui/dialog'
import { Form } from '@/components/ui/form'
import { Button, buttonVariants } from '@/components/ui/button'

// Components
import { FormInput } from '@/components/common/form/FormInput'
import { FormInputZipCode } from '@/components/common/form/FormInputZipCode'
import { ActionButton } from '@/components/common/ActionButton'
import { FormSelect } from '@/components/common/form/FormSelect'
import { FormRadio } from '@/components/common/form/FormRadio'
import { FormBrlInput } from '@/components/common/form/FormBrlInput'
import { FormTextarea } from '@/components/common/form/FormTextarea'
import { FormDatePickerInput } from '@/components/common/form/FormDatePickerInput'
import { SupplierSelector } from '@/components/common/form/global-inputs/SupplierAsyncSelect'
import { ClientAddressSelectField } from '@/components/common/form/global-inputs/ClientAddressSelectField'

// Form
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { schema, type FormType } from './schema'

// Icons
import { IconClock, IconPencil, IconCircleCheck } from '@tabler/icons-react'
import { ICON_SIZE } from '@/components/ui/icon'

// Third-party
import { useQueryClient } from '@tanstack/react-query'

// Libs
import { cn, maskTime } from '@/lib/utils'
import { actionDisabled } from '@/lib/quotation'

// Actions
import { updateItemNew } from '@/actions/_cruds'

// Types
import { QuotationType } from '@/types/sales/quotation'
import { QUOTATION_DATA_QUERY_KEY } from '../../Quotation'

// Consts
import {
  deliveryTypeOptions,
  deliveryModalityOptions,
} from '@/consts/quotations'
import { PermissionGate } from '@/components/common/PermissionGate'
import { InfoHint } from '@/components/common/InfoHint'

interface Props {
  quotationData: QuotationType
}

function isFreightOutsideSaleByValues(
  deliveryType?: string | null,
  modality?: string | null,
) {
  return (
    deliveryType === 'PICKUP' ||
    modality?.includes('FOB') ||
    modality?.includes('Sem ocorr')
  )
}

export function DeliveryDialog({ quotationData }: Props) {
  const [open, setOpen] = useState(false)

  const { deliveryInfo } = quotationData

  // Orçamento pode não ter cliente (venda rápida / cliente não informado)
  const clientId = quotationData.client?.id ?? ''

  const form = useForm<FormType>({
    resolver: zodResolver(schema),
  })

  const { handleSubmit, setValue, clearErrors, watch, reset, setError } = form

  useEffect(() => {
    if (open) {
      const defaultEstimatedDate = deliveryInfo?.timeFrame
        ? new Date(
            new Date().setDate(new Date().getDate() + deliveryInfo.timeFrame),
          )
        : null

      reset({
        deliveryType: deliveryInfo?.type || '',
        daysAfterApproval: deliveryInfo?.timeFrame || 0,
        estimatedDate: defaultEstimatedDate,
        modality: deliveryInfo?.modality || '',
        cost: deliveryInfo?.cost || 0,
        value: deliveryInfo?.value || 0,
        supplierId: deliveryInfo?.supplier
          ? ({
              value: deliveryInfo?.supplier?.id,
              label: deliveryInfo?.supplier?.name,
            } as unknown as string)
          : null,
        clientAddressId:
          deliveryInfo?.clientAddress?.type === 'CustomForDelivery'
            ? 'custom'
            : deliveryInfo?.clientAddress?.id || '',
        customAddress:
          deliveryInfo?.clientAddress?.type === 'CustomForDelivery'
            ? {
                street: deliveryInfo?.clientAddress?.street || '',
                number: deliveryInfo?.clientAddress?.number || '',
                complement: deliveryInfo?.clientAddress?.complement || '',
                neighborhood: deliveryInfo?.clientAddress?.neighborhood || '',
                city: deliveryInfo?.clientAddress?.city || '',
                state: deliveryInfo?.clientAddress?.state || '',
                zipcode: deliveryInfo?.clientAddress?.zipcode || '',
              }
            : {},
        notes: deliveryInfo?.notes || '',
        deliveryDisplayMode: deliveryInfo?.deliveryDisplayMode ?? 'DAYS',
        deliveryTime: deliveryInfo?.deliveryTime ?? '',
      })
    }
  }, [reset, deliveryInfo, open])

  const deliveryType = watch('deliveryType')
  const cost = watch('cost')
  const value = watch('value')
  const clientAddressId = watch('clientAddressId')
  const modality = watch('modality')

  const isFreightOutsideSale = isFreightOutsideSaleByValues(
    deliveryType,
    modality,
  )
  const showSupplierField =
    !isFreightOutsideSale && (deliveryType === 'CARRIER' || cost > 0)
  const showCostFields = !isFreightOutsideSale
  const showCustomAddressFields = clientAddressId === 'custom'

  const queryClient = useQueryClient()

  useEffect(() => {
    if (!open || !isFreightOutsideSale) return

    if (cost !== 0) {
      setValue('cost', 0)
    }

    if (value !== 0) {
      setValue('value', 0)
    }

    setValue('supplierId', null)
    clearErrors('supplierId')
  }, [clearErrors, cost, isFreightOutsideSale, open, setValue, value])

  const onSubmit = async (data: FormType) => {
    if (actionDisabled('delivery', quotationData?.status)) return

    const isSubmittedFreightOutsideSale = isFreightOutsideSaleByValues(
      data.deliveryType,
      data.modality,
    )

    if (isSubmittedFreightOutsideSale) {
      data.supplierId = null
      data.cost = 0
      data.value = 0
    } else if (!showSupplierField) {
      data.supplierId = null
    }

    // Only send estimatedDate when the client chose to display by date
    if (data.deliveryDisplayMode !== 'DATE') {
      delete data.estimatedDate
    }

    if (
      !isSubmittedFreightOutsideSale &&
      (data.deliveryType === 'CARRIER' || data.cost > 0) &&
      !data.supplierId
    ) {
      setError('supplierId', {
        message: 'Campo obrigatório',
      })
      return
    }

    try {
      const res = await updateItemNew({
        route: `/quotation/delivery/${deliveryInfo.id}`,
        data,
      })

      if (!res.success) {
        toast.error(res.message)
        return
      }

      queryClient.invalidateQueries({ queryKey: [QUOTATION_DATA_QUERY_KEY] })
      handleOpenChange(false)
    } catch (error) {
      toast.error('Erro ao salvar informações de entrega')
    }
  }

  const handleOpenChange = (open: boolean) => {
    // if (!open) reset()
    setOpen(open)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <ActionButton
          Icon={IconPencil}
          tooltip="Editar entrega"
          className={cn(
            buttonVariants({ variant: 'neutralLight', size: 'icon' }),
          )}
          disabled={actionDisabled('delivery', quotationData?.status)}
        />
      </DialogTrigger>
      <DialogContent className="sm:max-w-[695px]">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <DialogTitle>Editar entrega</DialogTitle>
          </div>
          <DialogDescription hidden></DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Form {...form}>
            <form
              id="quotation-delivery"
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="flex flex-wrap gap-4"
            >
              <FormSelect
                name="deliveryType"
                labelSuffix={
                  <InfoHint title="Tipo de entrega">
                    <p>
                      Escolha como o pedido chega ao cliente: você entrega ou
                      instala, vai por transportadora ou o cliente retira.
                    </p>
                  </InfoHint>
                }
                label="Tipo de entrega"
                options={deliveryTypeOptions}
                width="flex-[1_0_200px]"
              />
              <FormInput
                name="daysAfterApproval"
                label="Dias após aprovação"
                type="number"
                min={0}
                width="flex-[1_0_200px]"
                additionalOnChange={(value) => {
                  const daysAfterApproval = value || 0
                  const newDate = new Date()
                  newDate.setDate(newDate.getDate() + Number(daysAfterApproval))
                  setValue('estimatedDate', newDate)
                }}
              />
              <FormDatePickerInput
                name="estimatedDate"
                label="Data estimada"
                width="flex-[1_0_200px]"
                // fromDate={new Date()}
                additionalOnChange={(value) => {
                  const defaultEstimatedDate = deliveryInfo?.timeFrame
                    ? new Date(
                        new Date().setDate(
                          new Date().getDate() + deliveryInfo.timeFrame,
                        ),
                      )
                    : null

                  const estimatedDate =
                    value instanceof Date && !isNaN(value.getTime())
                      ? value
                      : defaultEstimatedDate

                  if (!estimatedDate) return

                  const today = new Date()
                  today.setHours(0, 0, 0, 0)
                  defaultEstimatedDate?.setHours(0, 0, 0, 0)
                  const diffMs = estimatedDate.getTime() - today.getTime()
                  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24))
                  setValue('daysAfterApproval', diffDays)
                }}
              />
              <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2">
                <FormRadio<FormType>
                  name="deliveryDisplayMode"
                  label="Exibir prazo no PDF como"
                  className="min-w-0"
                  items={[
                    { value: 'DAYS', label: 'Quantidade de dias' },
                    { value: 'DATE', label: 'Data exata' },
                  ]}
                />
                <FormInput
                  name="deliveryTime"
                  label="Horário de entrega"
                  placeholder="00:00"
                  maxLength={5}
                  inputMode="numeric"
                  endAdornment={<IconClock aria-hidden size={ICON_SIZE.sm} />}
                  width="w-full"
                  additionalOnChange={(value) => {
                    setValue('deliveryTime', maskTime(String(value)))
                  }}
                />
              </div>
              {showSupplierField && (
                <SupplierSelector
                  name="supplierId"
                  label="Fornecedor"
                  width="w-full"
                  additionalOnChange={() => {
                    clearErrors('supplierId')
                  }}
                />
              )}
              <ClientAddressSelectField
                name="clientAddressId"
                label="Endereço de entrega"
                width="w-full"
                clientId={clientId}
                placeholder="Selecione o endereço de entrega"
              />
              {showCustomAddressFields && (
                <>
                  <FormInputZipCode
                    name="customAddress.zipcode"
                    label="CEP"
                    width="flex-[1_0_120px]"
                    addressFields={{
                      street: 'customAddress.street',
                      neighborhood: 'customAddress.neighborhood',
                      city: 'customAddress.city',
                      state: 'customAddress.state',
                    }}
                  />
                  <FormInput
                    name="customAddress.state"
                    label="Estado"
                    width="flex-[1_0_100px]"
                  />
                  <FormInput
                    name="customAddress.city"
                    label="Cidade"
                    width="flex-[1_0_150px]"
                  />
                  <FormInput
                    name="customAddress.neighborhood"
                    label="Bairro"
                    width="flex-[1_0_150px]"
                  />
                  <FormInput
                    name="customAddress.number"
                    label="Número"
                    width="flex-[1_0_100px]"
                  />
                  <FormInput
                    name="customAddress.street"
                    label="Rua"
                    width="flex-[2_0_200px]"
                  />
                  <FormInput
                    name="customAddress.complement"
                    label="Complemento"
                    width="flex-[1_0_150px]"
                  />
                </>
              )}
              <FormSelect
                name="modality"
                labelSuffix={
                  <InfoHint title="Modalidade do frete">
                    <p>
                      Escolha quem leva e quem paga o frete: veículo próprio,
                      por sua conta (CIF), por conta do cliente (FOB) ou
                      retirada.
                    </p>
                    <p>Essa informação vai na nota fiscal.</p>
                  </InfoHint>
                }
                label="Modalidade frete"
                options={deliveryModalityOptions}
                width="flex-[1_0_200px]"
              />
              {isFreightOutsideSale && (
                <p className="w-full rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-700">
                  O frete não faz parte desta venda
                </p>
              )}
              {/* TODO : Se houver custo, deve ir para despesas */}
              {showCostFields && (
                <PermissionGate permissions={['values:values:create']}>
                  <FormBrlInput
                    name="cost"
                    labelSuffix={
                      <InfoHint title="Custo do frete">
                        <p>
                          Informe quanto você paga pelo frete: o valor da
                          transportadora ou o gasto da entrega própria.
                        </p>
                      </InfoHint>
                    }
                    label="Custo"
                    startAdornment={<>R$</>}
                    width="flex-[1_0_200px]"
                  />
                  <FormBrlInput
                    name="value"
                    labelSuffix={
                      <InfoHint title="Valor do frete">
                        <p>
                          Informe quanto você cobra do cliente pela entrega.
                          Pode ser diferente do custo, ou zero se o frete é
                          cortesia.
                        </p>
                      </InfoHint>
                    }
                    label="Valor"
                    startAdornment={<>R$</>}
                    width="flex-[1_0_200px]"
                  />
                </PermissionGate>
              )}
              <FormTextarea name="notes" label="Observações" width="w-full" />
            </form>
          </Form>
        </DialogBody>
        <DialogFooter className="sm:justify-between">
          <div></div>
          <div className="space-x-4">
            <DialogTrigger asChild>
              <Button type="button" variant="neutralOutline">
                Cancelar
              </Button>
            </DialogTrigger>
            <Button
              type="submit"
              form="quotation-delivery"
              RightIcon={IconCircleCheck}
              isLoading={form.formState.isSubmitting}
            >
              Salvar
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

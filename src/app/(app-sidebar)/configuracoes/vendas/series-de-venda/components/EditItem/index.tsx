'use client'

// UI
import { InfoHint } from '@/components/common/InfoHint'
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
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'

// Components
import { FormInput } from '@/components/common/form/FormInput'
import { FormSelect } from '@/components/common/form/FormSelect'
import { FormSwitch } from '@/components/common/form/FormSwitch'
import { CheckboxBasic } from '@/components/common/form/FormCheckbox'

// Icons
import { IconCircleCheck } from '@tabler/icons-react'

// Form
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { schema, type FormType } from './schema'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'

// Types
import type { SaleSeriesType } from '@/types/settings/saleSeries'
import type { SellerProfileType } from '@/types/settings/sellerProfile'

// Actions
import { getDataOld, updateItemNew } from '@/actions/_cruds'
import { DisableSerieAlertDialog } from './DisableSerie'
import { ProposalTextsFields } from '../ProposalTextsFields'
import { PermissionGate } from '@/components/common/PermissionGate'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { useState, useEffect } from 'react'

// O que a série fatura sem o recurso do plano (START): faturar na entrega e
// "o vendedor define" valem como faturar no pedido, como o servidor faz
// (series-billing.ts). A série que guardou uma dessas no LITE mostra o que
// vale, e não a opção que o plano não tem (relatório do START, 02/12/2026)
export const PLAN_BILLING = ['ON_DELIVERY', 'SELLER_CHOICE']

export const effectiveBilling = (
  value: string | undefined,
  hasFeature: boolean,
) => (!hasFeature && value && PLAN_BILLING.includes(value) ? 'ON_ORDER' : value)

export const billingOptions = [
  {
    value: 'ON_ORDER',
    label: 'Faturar no pedido (Ao aprovar a venda)',
  },
  {
    value: 'ON_DELIVERY',
    label: 'Faturar na entrega (Após produção)',
  },
  // Do LITE em diante (Maicol, 01/12/2026): em cada venda, o vendedor escolhe
  // entre faturar no pedido e faturar na entrega
  {
    value: 'SELLER_CHOICE',
    label: 'O vendedor define na venda (no pedido ou na entrega)',
  },
  {
    value: 'ON_CHECKOUT',
    label: 'Faturar na frente de caixa (o caixa recebe)',
  },
  // Separado da frente de caixa (VR-10, 14/11/2026): uma série é um ou outro
  {
    value: 'ON_SALE',
    label: 'Cobrar na venda (o vendedor recebe à vista)',
  },
  {
    value: 'NO_INVOICE',
    label: 'Sem lançamento',
  },
]

const productionStatusOptions = [
  { value: 'MANAGE_PRODUCTION', label: 'Gerenciar produção' },
  {
    value: 'PRODUCTION_COMPLETED',
    label: 'Produção concluída',
  },
]

interface Props {
  open?: boolean
  setOpen?: (value: string) => void
  rowData?: SaleSeriesType
}

export function EditItemDialog({ open, setOpen, rowData }: Props) {
  const queryClient = useQueryClient()
  const { data: session } = useSession()
  const [selectedProfileIds, setSelectedProfileIds] = useState<string[]>([])
  const isAdmin = Boolean(session?.user?.isAdmin)

  const {
    canBillOnDeliveryAndCheckout,
    canBillOnCheckout,
    canManageDeliverySchedule,
  } = usePlanFeatures()

  const { data: profilesData, isLoading: isLoadingProfiles } = useQuery({
    staleTime: 60000,
    queryKey: ['seller-profile-list-series'],
    queryFn: () => getDataOld({ route: 'sellerProfileRoute', perPage: '100' }),
    enabled: open,
  })

  const profiles: SellerProfileType[] = (profilesData?.profiles ?? [])
    .map((p: { profile: SellerProfileType }) => p.profile)
    .filter((p: SellerProfileType) => p.isActive)

  // Os valores atuais da série. O formulário é preenchido a cada abertura:
  // antes ele se esvaziava ao fechar e, reaberta a mesma série depois de
  // salvar, vinha em branco (teste do LITE, 14/11/2026)
  const currentValues = (): FormType => ({
    code: rowData?.code || '',
    description: rowData?.description || '',
    title: rowData?.title || '',
    currentBudgetNumber: rowData?.currentBudgetNumber || 0,
    proposalValidity: rowData?.proposalValidity || 0,
    deliveryDeadline: rowData?.deliveryDeadline || 0,
    billing:
      effectiveBilling(
        rowData?.billing?.value,
        canBillOnDeliveryAndCheckout(),
      ) || '',
    sendToProduction: rowData?.sendToProduction?.value || '',
    productionStatus: rowData?.productionStatus?.value || '',
    isDefault: rowData?.isDefault || false,
    textBeforeItems: rowData?.textBeforeItems ?? '',
    textAfterItems: rowData?.textAfterItems ?? '',
  })

  const form = useForm<FormType>({
    resolver: zodResolver(schema),
    defaultValues: currentValues(),
  })

  const { handleSubmit, reset } = form

  useEffect(() => {
    if (open) {
      reset(currentValues())
      setSelectedProfileIds(rowData?.allowedProfiles?.map((p) => p.id) ?? [])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, rowData])

  const onSubmit = async (data: FormType) => {
    if (!isAdmin) {
      delete data.currentBudgetNumber
    }

    const res = await updateItemNew({
      route: `/sale/series/${rowData?.id}`,
      data: { ...data, allowedProfileIds: selectedProfileIds },
    })

    if (!res.success) {
      toast.error(res.message)
      return
    }

    queryClient.invalidateQueries()
    handleOpenChange(false)
  }

  const handleOpenChange = (openDialog: boolean) => {
    setOpen?.(openDialog ? 'edit' : '')
  }

  const toggleProfile = (id: string) => {
    setSelectedProfileIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  // A série que já fatura de um jeito o mantém na lista, se o plano tem
  const currentBilling = effectiveBilling(
    rowData?.billing?.value,
    canBillOnDeliveryAndCheckout(),
  )
  const filteredBillingOptions = billingOptions.filter(
    (option) =>
      option.value === currentBilling ||
      (option.value === 'ON_CHECKOUT'
        ? canBillOnCheckout()
        : option.value === 'ON_DELIVERY' ||
            option.value === 'SELLER_CHOICE' ||
            option.value === 'ON_SALE'
          ? canBillOnDeliveryAndCheckout()
          : true),
  )

  const filterProductionStatusOptions = !canManageDeliverySchedule()
    ? productionStatusOptions.filter(
        (option) => option.value === 'PRODUCTION_COMPLETED',
      )
    : productionStatusOptions

  return (
    <PermissionGate permissions={['sales_settings:series:edit']}>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-[950px]">
          <DialogHeader>
            <DialogTitle>
              <div className="flex items-center gap-4">
                <span>Configurar série de venda</span>
              </div>
            </DialogTitle>
            <DialogDescription hidden></DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Form {...form}>
              <form
                id="submit-form"
                onSubmit={handleSubmit(onSubmit)}
                className="flex flex-wrap gap-5"
                noValidate
              >
                <p className="w-full text-md font-semibold text-gray-700">
                  Configurações gerais
                </p>
                <FormInput<FormType>
                  name="code"
                  label="Código"
                  width="flex-[1_0_250px]"
                />
                <FormInput<FormType>
                  name="description"
                  label="Descrição"
                  width="flex-[1_0_250px]"
                />
                <FormInput<FormType>
                  name="title"
                  labelSuffix={
                    <InfoHint title="Nomenclatura">
                      <p>
                        Informe como o documento se chama para o cliente:
                        Orçamento, Proposta, Pedido. É o nome que sai no PDF.
                      </p>
                    </InfoHint>
                  }
                  label="Nomenclatura"
                  width="flex-[1_0_250px]"
                />
                <FormInput<FormType>
                  type="number"
                  name="currentBudgetNumber"
                  label="Número orçamento atual"
                  placeholder="Nenhum orçamento nesta série"
                  width="flex-[1_0_250px]"
                  disabled={!isAdmin}
                />
                <FormInput<FormType>
                  type="number"
                  name="proposalValidity"
                  label="Validade da proposta (dias)"
                  width="flex-[1_0_250px]"
                />
                <FormInput<FormType>
                  type="number"
                  name="deliveryDeadline"
                  label="Prazo de entrega (dias)"
                  width="flex-[1_0_250px]"
                />
                <FormSwitch<FormType>
                  name="isDefault"
                  labelSuffix={
                    <InfoHint title="Série padrão">
                      <p>
                        Ligue na série mais usada. Ela já vem escolhida ao criar
                        um orçamento.
                      </p>
                    </InfoHint>
                  }
                  label="Série padrão"
                  className="flex-[1_0_250px]"
                />
                <Separator className="bg-gray-300" />
                <p className="w-full text-md font-semibold text-gray-700">
                  Flow de aprovação
                </p>
                <FormSelect<FormType>
                  name="billing"
                  labelSuffix={
                    <InfoHint title="Faturamento">
                      <p>
                        Escolha em que momento a venda desta série vira
                        cobrança: na aprovação, na entrega, no caixa, ou se o
                        vendedor decide a cada venda.
                      </p>
                    </InfoHint>
                  }
                  label="Faturamento"
                  width="flex-[1_0_250px]"
                  options={filteredBillingOptions}
                />
                {canManageDeliverySchedule() && (
                  <>
                    <FormSelect<FormType>
                      name="sendToProduction"
                      label="Envio para produção"
                      width="flex-[1_0_250px]"
                      options={[
                        { value: 'DIRECT', label: 'Enviar diretamente' },
                      ]}
                    />
                    <FormSelect<FormType>
                      name="productionStatus"
                      labelSuffix={
                        <InfoHint title="Status de produção">
                          <p>
                            Escolha se a venda desta série passa pelo
                            gerenciador de produção ou se já nasce pronta (venda
                            de balcão, produto de prateleira).
                          </p>
                        </InfoHint>
                      }
                      label="Status de produção"
                      width="flex-[1_0_250px]"
                      options={filterProductionStatusOptions}
                    />
                  </>
                )}
                <Separator className="bg-gray-300" />
                <div className="w-full space-y-3">
                  <div className="flex items-center gap-1.5">
                    <p className="text-md font-semibold text-gray-700">
                      Restrição por perfil de vendedor
                    </p>
                    <InfoHint title="Restrição por perfil de vendedor">
                      <p>
                        Selecione os perfis que podem usar esta série. Se nenhum
                        for selecionado, todos os vendedores terão acesso.
                      </p>
                    </InfoHint>
                  </div>
                  {isLoadingProfiles ? (
                    <div className="flex gap-4 flex-wrap">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <Skeleton key={i} className="h-5 w-32" />
                      ))}
                    </div>
                  ) : profiles.length === 0 ? (
                    <p className="text-sm text-gray-400">
                      Nenhum perfil de vendedor cadastrado.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-x-6 gap-y-3">
                      {profiles.map((profile) => (
                        <CheckboxBasic
                          key={profile.id}
                          name={`profile-${profile.id}`}
                          label={profile.name}
                          checked={selectedProfileIds.includes(profile.id)}
                          onCheckedChange={() => toggleProfile(profile.id)}
                          className="flex-[0_0_auto]"
                        />
                      ))}
                    </div>
                  )}
                </div>
                <Separator className="bg-gray-300" />
                <ProposalTextsFields />
              </form>
            </Form>
          </DialogBody>
          <DialogFooter className="sm:justify-between">
            <div>
              <DisableSerieAlertDialog
                rowData={rowData}
                onChange={handleOpenChange}
              />
            </div>
            <div className="space-x-4">
              <DialogTrigger asChild>
                <Button type="button" variant="neutralOutline">
                  Voltar
                </Button>
              </DialogTrigger>
              <Button
                type="submit"
                form="submit-form"
                isLoading={form.formState.isSubmitting}
                RightIcon={IconCircleCheck}
              >
                Salvar
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PermissionGate>
  )
}

'use client'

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
import { Button } from '@/components/ui/button'

// Components
import { FormInput } from '@/components/common/form/FormInput'
import { FormBrlInput } from '@/components/common/form/FormBrlInput'

// Icons
import { IconCircleCheck } from '@tabler/icons-react'

// Form
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { schema, type FormType } from './schema'
import { useMutation, useQueryClient } from '@tanstack/react-query'

// Types
import type { SearchParamsType } from '@/types/coreTypes'
import type { SellerProfileType } from '@/types/settings/sellerProfile'

// Actions
import { updateItem } from '@/actions/_cruds'
import { FormSwitch } from '@/components/common/form/FormSwitch'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { FEATURES } from '@/consts/features'
import { InfoHint } from '@/components/common/InfoHint'

interface Props extends SearchParamsType {
  open?: boolean
  setOpen?: (value: string) => void
  rowData?: SellerProfileType
}

export function ConfigureProfileDialog({ open, setOpen, rowData }: Props) {
  const queryClient = useQueryClient()
  const { hasFeature } = usePlanFeatures()

  const form = useForm<FormType>({
    resolver: zodResolver(schema),
    values: {
      name: rowData?.name || '',
      commission: rowData?.commission || 0,
      // Sem valor gravado, o padrão do perfil novo: 30% (22/12/2026)
      maxDiscount: rowData?.maxDiscount ?? 30,
      minValue: rowData?.minValue || 0,
      canApprovePreRegistration: rowData?.canApprovePreRegistration || false,
      canCancelSale: rowData?.canCancelSale || false,
      onlySendToCash: rowData?.onlySendToCash || false,
    },
  })

  const { handleSubmit, reset } = form

  const mutation = useMutation({
    mutationFn: (data: FormType) =>
      updateItem('sellerProfileRoute', rowData?.id || '', data),
    onSuccess: () => {
      queryClient.invalidateQueries()
    },
  })

  const onSubmit = async (data: FormType) => {
    await mutation
      .mutateAsync(data)
      .then(() => {
        toast.success('Perfil configurado')
        handleOpenChange(false)
      })
      .catch((err) => {
        toast.error(err.message)
      })
  }

  const handleOpenChange = (openDialog: boolean) => {
    setOpen?.(openDialog ? 'configure' : '')
    reset({})
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <DialogTitle>Configurar perfil do vendedor</DialogTitle>
          </div>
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
              <FormInput<FormType>
                name="name"
                label="Nome do perfil"
                width="w-full"
              />
              <FormInput<FormType>
                type="number"
                name="commission"
                labelSuffix={
                  <InfoHint title="Comissão">
                    <p>
                      Informe a porcentagem de comissão dos vendedores deste
                      perfil.
                    </p>
                  </InfoHint>
                }
                label="Comissão"
                width="flex-[1_0_140px]"
                endAdornment={<>%</>}
              />
              <FormInput<FormType>
                type="number"
                name="maxDiscount"
                labelSuffix={
                  <InfoHint title="Desconto máximo">
                    <p>
                      Informe até quanto de desconto o vendedor deste perfil
                      pode dar sozinho numa venda.
                    </p>
                    <p>
                      Comece com um número conservador. Dá para ajustar quando
                      quiser.
                    </p>
                  </InfoHint>
                }
                label="Desconto máximo"
                width="flex-[1_0_140px]"
                endAdornment={<>%</>}
              />
              <FormBrlInput<FormType>
                name="minValue"
                labelSuffix={
                  <InfoHint title="Valor mínimo">
                    <p>
                      Informe o menor valor de venda que o vendedor deste perfil
                      pode concluir sozinho. Abaixo dele, o sistema avisa e não
                      conclui.
                    </p>
                    <p>Se não quer esse limite, deixe zero.</p>
                  </InfoHint>
                }
                label="Valor mínimo"
                width="flex-[1_0_140px]"
                startAdornment={<>R$</>}
              />
              <div className="flex flex-col w-full gap-5 p-6 border border-gray-300 rounded-xl bg-white">
                <FormSwitch<FormType>
                  name="canApprovePreRegistration"
                  label="Aprova pré-cadastro"
                  className="w-full"
                />
                <FormSwitch<FormType>
                  name="canCancelSale"
                  label="Cancela venda"
                  className="w-full"
                />
                {/* O vendedor só envia a venda à frente de caixa: a
                    forma de pagamento e o faturamento ficam com o caixa
                    (FC-12.1) */}
                {hasFeature(FEATURES.FINANCIAL.PDV_SCREEN) && (
                  <FormSwitch<FormType>
                    name="onlySendToCash"
                    labelSuffix={
                      <InfoHint title="Somente enviar ao caixa">
                        <p>
                          Ligue se o vendedor só monta a venda e manda para o
                          caixa. A forma de pagamento fica com quem recebe.
                        </p>
                      </InfoHint>
                    }
                    label="Somente enviar ao caixa"
                    className="w-full"
                  />
                )}
              </div>
            </form>
          </Form>
        </DialogBody>
        <DialogFooter className="sm:justify-between">
          <div></div>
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
  )
}

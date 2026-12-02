'use client'

// React
import { useEffect, useLayoutEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

// UI
import {
  Dialog,
  DialogBody,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogTrigger,
  DialogContent,
  DialogDescription,
} from '@/components/ui/dialog'
import { Form } from '@/components/ui/form'
import { Button } from '@/components/ui/button'
import { FeaturedIcon } from '@/components/ui/featured-icon'
import { Tabs, TabsList, TabsContent, TabsTrigger } from '@/components/ui/tabs'

// Components
import { toast } from 'sonner'
import { cn, maskCnpj, MaskPhoneNumber } from '@/lib/utils'
import { Step1 } from './Steps/Step1'
import { Step2 } from './Steps/Step2'
import { Step3 } from './Steps/Step3'
import { Step4 } from './Steps/Step4'
import { Step5 } from './Steps/Step5'
import { PermissionGate } from '@/components/common/PermissionGate'
import { DangerActionCompanyModal } from './DangerActionCompanyModal'

// Icons
import { IconArrowRight, IconCircleCheck, IconPlus } from '@tabler/icons-react'

// Form
import {
  ICompanyData,
  defaultValues,
  companySchema,
  CompanyFormType,
} from './schema'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { createItemNew, updateItemNew } from '@/actions/_cruds'

// Third-party
import { useForm } from 'react-hook-form'
import { useSession } from 'next-auth/react'

// Tema de marca (whitelabel)
import { parseCompanyTheme } from '@/lib/theme'
import {
  clearThemePreview,
  holdThemePreview,
  showThemePreview,
} from '@/lib/theme/preview'
import { readThemeCookie, writeThemeCookie } from '@/lib/theme/saved'

// Hooks
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'

interface Props {
  editMode?: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
  companyData?: ICompanyData
}

export function NewCompany({
  open,
  editMode,
  companyData,
  onOpenChange,
}: Props) {
  const [openActionDialog, setOpenActionDialog] = useState<
    'inactive' | 'active' | ''
  >('')

  const queryClient = useQueryClient()
  const { update } = useSession()
  const router = useRouter()
  const { notifyActionError } = usePlanErrorToast()

  const form = useForm<CompanyFormType>({
    resolver: zodResolver(companySchema),
    defaultValues,
  })

  const {
    handleSubmit,
    formState: { errors },
  } = form

  const hasGeneralErrors = Boolean(errors?.general)
  const hasAddressErrors = Boolean(errors?.address)
  const hasCustomizeErrors = Boolean(errors?.personalization)
  const hasSocialNetworksErrors = Boolean(errors?.socialNetworks)

  // Pré-visualização da cor: só vale para a empresa principal, que é a que o
  // sistema mostra. Ao fechar o modal ou trocar de empresa, desfaz.
  const previewTheme = form.watch('personalization.theme') ?? null
  const previewOn = open && Boolean(editMode && companyData?.principal)
  useEffect(() => {
    if (!previewOn) return
    showThemePreview(previewTheme)
    return clearThemePreview
  }, [previewOn, previewTheme])

  const handleToggleModal = () => {
    form.reset()
    form.clearErrors()
    onOpenChange(false)
  }

  const onSubmit = async (data: CompanyFormType) => {
    const loadingToast = toast.loading('Aguarde...')
    delete data.fiscal.certificateLastUpload
    const chosenTheme = data.personalization.theme ?? null
    // Sem cor escolhida (laranja da Atrupe) o campo só vai, como null, se a
    // empresa já tinha uma cor salva (para apagá-la). Do contrário nem vai: um
    // servidor que ainda não conhece `theme` não recusa quem não mexeu na cor
    if (!data.personalization.theme) {
      if (companyData?.personalization?.theme) data.personalization.theme = null
      else delete data.personalization.theme
    }

    const save = () =>
      editMode
        ? updateItemNew({ route: `/company/${companyData?.id}`, data })
        : createItemNew({ route: '/company', data })
    let result = await save()

    // Servidor que ainda não aceita `personalization.theme` recusa o salvar
    // inteiro (400 "property theme should not exist"). Salva o resto sem a
    // cor e avisa, em vez de travar a empresa por causa dela. Sai quando o
    // backend declarar o campo (docs/backend/pendencias.md)
    let themeRejected = false
    if (
      !result.success &&
      'theme' in data.personalization &&
      result.code === 400 &&
      /\btheme should not exist/.test(String(result.message ?? ''))
    ) {
      delete data.personalization.theme
      themeRejected = true
      result = await save()
    }

    if (!result.success) {
      // O aviso de carregando ficava na tela para sempre.
      toast.dismiss(loadingToast)
      // Cadastrar outra empresa é recurso de plano: o servidor recusa sem ele.
      notifyActionError(result)
      return
    }

    // O modal vai fechar: segura a cor nova até o servidor entregar a página
    if (previewOn) holdThemePreview()
    // A cor fica salva neste navegador também (a do backend, quando houver,
    // tem precedência): é o que a faz valer enquanto o servidor recusa o campo.
    // Vale para toda empresa: a principal pinta o sistema; as outras, os
    // documentos que emitem (src/lib/theme/document.ts)
    if (editMode && companyData?.id)
      writeThemeCookie(companyData.id, chosenTheme)

    // Primeiro invalidar as queries específicas para garantir que os dados sejam atualizados
    await queryClient.invalidateQueries({ queryKey: ['companies-data'] })
    await queryClient.invalidateQueries({ queryKey: ['company-list'] })

    // Depois fechar o modal e resetar o formulário
    handleToggleModal()

    try {
      if (editMode && companyData?.principal) {
        await update({
          company: {
            name: data.general.name,
            legalName: data.general.legalName,
            logo: data.personalization.logoUrl,
            logoDark: data.personalization.logoDarkUrl,
            favicon: data.personalization.favIconUrl,
            theme: chosenTheme,
          },
        })
        // O layout raiz escreve o tema no servidor: refaz a página com o novo
        router.refresh()
      }

      if (themeRejected)
        toast.warning(
          `Empresa ${editMode ? 'atualizada' : 'criada'}. Por enquanto, a cor da marca vale só neste navegador.`,
        )
      else
        toast.success(
          `Empresa ${editMode ? 'atualizada' : 'criada'} com sucesso!`,
        )
    } catch (error) {
      console.error('Erro ao processar dados da empresa:', error)
      toast.error(`Erro ao ${editMode ? 'atualizar' : 'criar'} empresa`)
    }

    toast.dismiss(loadingToast)
  }

  useLayoutEffect(() => {
    if (!companyData) return
    const company = companyData

    const formData = {
      general: {
        name: company?.general?.name ?? '',
        legalName: company?.general?.legalName ?? '',
        cnpj: maskCnpj(company?.general?.cnpj ?? ''),
        municipalRegistration: company?.general?.municipalRegistration ?? '',
        stateRegistration: company?.general?.stateRegistration ?? '',
        email: company?.general?.email ?? '',
        siteUrl: company?.general?.siteUrl ?? '',
        phone: MaskPhoneNumber(company?.general?.phone ?? '') || '',
        mobile: MaskPhoneNumber(company?.general?.mobile ?? '') || '',
      },
      address: {
        number: company?.address?.number ?? '',
        zipcode: company?.address?.zipcode ?? '',
        state: company?.address?.state ?? '',
        city: company?.address?.city ?? '',
        neighborhood: company?.address?.neighborhood ?? '',
        street: company?.address?.street ?? '',
        complement: company?.address?.complement ?? '',
      },
      personalization: {
        logoUrl: company?.personalization?.logoUrl ?? '',
        logoDarkUrl: company?.personalization?.logoDarkUrl ?? '',
        favIconUrl: company?.personalization?.favIconUrl ?? '',
        textsBeforeItems: company?.personalization?.textsBeforeItems ?? '',
        textsAfterItems: company?.personalization?.textsAfterItems ?? '',
        // Sem cor no backend, a salva neste navegador, de toda empresa: a
        // principal pinta o sistema, e as outras, os documentos. Lida só na
        // principal, a outra empresa abria "Cor padrão", e salvar qualquer
        // campo dela apagava a cor gravada (02/12/2026)
        theme:
          parseCompanyTheme(company?.personalization?.theme) ??
          (company?.id ? readThemeCookie(company.id) : null),
      },
      socialNetworks: {
        instagram: company?.socialNetworks?.instagram ?? '',
        facebook: company?.socialNetworks?.facebook ?? '',
        linkedin: company?.socialNetworks?.linkedin ?? '',
      },
      fiscal: {
        cnae: company?.fiscal?.cnae ?? '',
        accessKey: company?.fiscal?.accessKey ?? '',
        certificateType: company?.fiscal?.certificateType ?? '',
        certificateDescription: company?.fiscal?.certificateDescription ?? '',
        certificatePassword: company?.fiscal?.certificatePassword ?? '',
        certificate: company?.fiscal?.certificate ?? '',
        certificateName: company?.fiscal?.certificateName ?? '',
        certificateLastUpload: company?.fiscal?.certificateLastUpload ?? '',
      },
    }
    form.reset(formData)

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyData, open])

  const errorTabStyle = 'text-red-500 animate-pulse transition-all'

  return (
    <PermissionGate
      permissions={[
        'company_settings:company:view',
        editMode
          ? 'company_settings:company:edit'
          : 'company_settings:company:create',
      ]}
      requireAll={true}
    >
      <Dialog open={open} onOpenChange={handleToggleModal}>
        <DialogContent className="sm:max-w-[800px]">
          <DialogHeader>
            <div className="flex items-center gap-4">
              <DialogTitle>Configuração da empresa</DialogTitle>
            </div>
            <DialogDescription hidden></DialogDescription>
          </DialogHeader>
          <DialogBody className="max-h-[calc(100vh-200px)]">
            <Tabs defaultValue="general">
              <TabsList className="grid w-full grid-cols-5 mb-6 max-sm:flex max-sm:justify-start max-sm:overflow-x-auto">
                <TabsTrigger value="general">
                  <span className={cn(hasGeneralErrors && errorTabStyle)}>
                    Gerais
                  </span>
                </TabsTrigger>
                <TabsTrigger value="address">
                  <span className={cn(hasAddressErrors && errorTabStyle)}>
                    Endereço
                  </span>
                </TabsTrigger>
                <TabsTrigger value="fiscal">
                  <span>Nota Fiscal</span>
                </TabsTrigger>
                <TabsTrigger value="social">
                  <span
                    className={cn(hasSocialNetworksErrors && errorTabStyle)}
                  >
                    Redes sociais
                  </span>
                </TabsTrigger>
                <TabsTrigger value="customize">
                  <span className={cn(hasCustomizeErrors && errorTabStyle)}>
                    Personalização
                  </span>
                </TabsTrigger>
              </TabsList>
              <Form {...form}>
                <form
                  id="company-info"
                  onSubmit={handleSubmit(onSubmit)}
                  autoComplete="off"
                  noValidate
                >
                  <TabsContent value="general">
                    <Step1 />
                  </TabsContent>
                  <TabsContent value="address">
                    <Step2 />
                  </TabsContent>
                  <TabsContent value="customize">
                    <Step3 principal={Boolean(companyData?.principal)} />
                  </TabsContent>
                  <TabsContent value="social">
                    <Step4 />
                  </TabsContent>
                  <TabsContent value="fiscal">
                    <Step5 />
                  </TabsContent>
                </form>
              </Form>
            </Tabs>
          </DialogBody>
          <DialogFooter className="sm:justify-between">
            <div>
              {editMode && companyData?.isActive && !companyData?.principal && (
                <Button
                  type="button"
                  variant="error"
                  onClick={() => setOpenActionDialog('inactive')}
                >
                  Inativar
                </Button>
              )}
            </div>
            <div className="space-x-4">
              <DialogTrigger asChild>
                <Button type="button" variant="neutralOutline">
                  Cancelar
                </Button>
              </DialogTrigger>
              <Button
                type="submit"
                form="company-info"
                RightIcon={IconCircleCheck}
                isLoading={form.formState.isSubmitting}
              >
                Salvar
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <DangerActionCompanyModal
        type="inactive"
        open={openActionDialog === 'inactive'}
        companyId={companyData?.id ?? ''}
        setOpen={() => setOpenActionDialog('')}
        title={`Deseja inativar esta empresa?`}
        description={`Ao inativar, não será mais possível gerar orçamentos utilizando este CNPJ.`}
        onSuccess={() => {
          handleToggleModal()
        }}
      />
    </PermissionGate>
  )
}

export function NewCompanyTriggerButton({
  editMode,
  onOpenChange,
}: {
  editMode?: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { canManageMultipleCompanies } = usePlanFeatures()

  // Se estiver no modo de edição, não há restrições
  if (editMode) {
    return (
      <Button
        type="button"
        variant="default"
        size="default"
        RightIcon={IconArrowRight}
        onClick={() => onOpenChange(true)}
      >
        Configurar
      </Button>
    )
  }

  if (!canManageMultipleCompanies()) {
    return (
      <Button
        type="button"
        variant="neutralGhost"
        size="default"
        title="Não disponível no plano atual"
        className="hidden"
      >
        <FeaturedIcon tone="brand" Icon={IconPlus} />
        Adicionar empresa
      </Button>
    )
  }

  return (
    <Button
      type="button"
      variant="neutralGhost"
      size="default"
      onClick={() => onOpenChange(true)}
    >
      <FeaturedIcon tone="brand" Icon={IconPlus} />
      Adicionar empresa
    </Button>
  )
}

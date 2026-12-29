'use client'

import { FormTextarea } from '@/components/common/form/FormTextarea'

import { CompanyFormType } from '../../schema'

import { Path, useFormContext } from 'react-hook-form'
import { ProductImageUpload } from '@/components/common/form/global-inputs/ProductImageUpload'
import Image from 'next/image'
import { IconExternalLink, IconRefresh, IconTrash } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import { LOADING_OVERLAY, LoadingMessage } from '@/components/ui/spinner'
import { FeaturedIcon } from '@/components/ui/featured-icon'
// EC-3: o @react-pdf/renderer não entra no topo do arquivo. Os componentes
// dele chegam como undefined na renderização do servidor e derrubam a página
// com "Element type is invalid". Biblioteca e documento são carregados dentro
// do clique que gera o PDF
import { useState } from 'react'
import {
  HEADER_HEIGHT_MM,
  IMAGE_SIZE_SUGGESTION,
} from '@/hooks/use-image-compression'
import { formData, quotationExampleData } from './previewData'
import { cn, maskCnpj } from '@/lib/utils'
import { BrandColorField } from './BrandColorField'
import { useAlertDialog } from '@/store/useAlertDialog'

const LOGO_HELP =
  'PNG com fundo transparente, de preferência deitado\nAté 10 MB: o sistema reduz a imagem sozinho'
const SYMBOL_HELP =
  'PNG com fundo transparente, quadrado\nAté 10 MB: o sistema reduz a imagem sozinho'

// `principal`: a cor desta empresa muda o sistema (só a principal) ou só os
// documentos que ela emite (as outras), conforme src/lib/theme/document.ts
export function Step3({
  principal = true,
  onUploadingChange,
}: {
  principal?: boolean
  /** Uma imagem começou (true) ou terminou (false) de ser enviada */
  onUploadingChange?: (uploading: boolean) => void
}) {
  const { watch, setValue } = useFormContext<CompanyFormType>()
  const [isLoading, setIsLoading] = useState(false)
  const alertDialog = useAlertDialog()

  // Redefinir: tira a cor, os logotipos e o símbolo da empresa; o sistema volta
  // a mostrar a identidade do Atrupe. Os textos da proposta ficam. Como o resto
  // do modal, só vale depois de Salvar (Cancelar desfaz)
  const handleReset = () => {
    alertDialog
      .open({
        title: 'Redefinir a aparência da empresa?',
        description:
          'A cor da marca, o logotipo, o logotipo do tema escuro e o símbolo serão removidos, e o sistema volta a usar a identidade do Atrupe. Os textos da proposta comercial não mudam. Para concluir, clique em Salvar.',
        Icon: IconRefresh,
        iconTone: 'warning',
        confirmLabel: 'Redefinir',
        cancelLabel: 'Voltar',
        confirmVariant: 'error',
        // Ação local (só mexe no formulário): sem aviso de carregando/sucesso
        toastMsg: undefined,
        onConfirm: () => {
          const opts = { shouldDirty: true }
          setValue('personalization.theme', null, opts)
          setValue('personalization.logoUrl', '', opts)
          setValue('personalization.logoDarkUrl', '', opts)
          setValue('personalization.favIconUrl', '', opts)
        },
      })
      // O diálogo tem tempo-limite; esgotado, só fecha
      .catch(() => {})
  }

  const logoUrl = watch('personalization.logoUrl')
  const logoDarkUrl = watch('personalization.logoDarkUrl')
  const favIconUrl = watch('personalization.favIconUrl')

  // Dados para a pré-visualização do orçamento
  const customData = {
    company: {
      name: watch('general.name'),
      cnpj: maskCnpj(watch('general.cnpj')),
      email: watch('general.email'),
      siteUrl: watch('general.siteUrl'),
      address: {
        street: watch('address.street'),
        number: watch('address.number'),
        complement: watch('address.complement'),
        neighborhood: watch('address.neighborhood'),
        city: watch('address.city'),
        state: watch('address.state'),
        zipCode: watch('address.zipcode'),
      },
      socialNetworks: {
        facebook: watch('socialNetworks.facebook'),
        instagram: watch('socialNetworks.instagram'),
        linkedin: watch('socialNetworks.linkedin'),
      },
      logo: logoUrl,
      headerImageUrl: watch('personalization.headerImageUrl'),
      textBeforeItems: watch('personalization.textsBeforeItems'),
      textAfterItems: watch('personalization.textsAfterItems'),
    },
  }

  const handlePreview = async () => {
    setIsLoading(true)

    const pdfData = {
      ...quotationExampleData,
      ...customData,
    }

    const [{ pdf }, { GeneratePdf }] = await Promise.all([
      import('@react-pdf/renderer'),

      import('@/components/common/PrintQuotation/GeneratePdf'),
    ])

    const blob = await pdf(
      <GeneratePdf data={pdfData} printOptions={formData} type="quotation" />,
    ).toBlob()

    const url = URL.createObjectURL(blob)
    window.open(url, '_blank')
    setIsLoading(false)
  }

  return (
    <div className="flex flex-wrap gap-4">
      <BrandColorField principal={principal} />
      <div className="border border-gray-300 w-full my-3" />
      {/* No desktop, cada coluna ocupa três linhas da grade (título,
          descrição e caixa) por subgrid: as caixas começam na mesma altura
          mesmo quando uma descrição tem mais linhas que as outras */}
      <div className="grid w-full min-h-52 gap-4 md:grid-cols-3 md:gap-y-0">
        <LogoUpload
          title="Logotipo"
          description="Obrigatório junto com o símbolo. Será aplicado no menu lateral da plataforma, orçamentos e relatórios."
          name="personalization.logoUrl"
          imageUrl={logoUrl ?? undefined}
          customHelpText={LOGO_HELP}
          onUploadingChange={onUploadingChange}
        />
        {/* O menu lateral troca para esta versão no tema escuro; sem ela,
            vale o logotipo normal. Orçamentos e relatórios usam sempre o
            normal, porque o papel é branco */}
        <LogoUpload
          title="Logotipo para o tema escuro"
          description="Versão com letras claras, para o menu lateral no tema escuro. Sem ela, vale o logotipo acima."
          name="personalization.logoDarkUrl"
          imageUrl={logoDarkUrl ?? undefined}
          customHelpText={LOGO_HELP}
          onUploadingChange={onUploadingChange}
          darkPreview
        />
        <LogoUpload
          title="Símbolo"
          description="Obrigatório junto com o logotipo. Aparece no menu lateral recolhido e na aba do navegador. Utilize apenas o símbolo da sua marca."
          name="personalization.favIconUrl"
          imageUrl={favIconUrl ?? undefined}
          customHelpText={SYMBOL_HELP}
          onUploadingChange={onUploadingChange}
        />
      </div>
      <div className="w-full flex flex-wrap items-center justify-between gap-3 mt-2">
        <span className="text-sm text-gray-500">
          Redefinir remove a cor, os logotipos e o símbolo da empresa.
        </span>
        <Button
          type="button"
          variant="neutralOutline"
          size="sm"
          LeftIcon={IconRefresh}
          onClick={handleReset}
        >
          Redefinir
        </Button>
      </div>
      <div className="border border-gray-300 w-full my-7" />
      <HeaderImageField onUploadingChange={onUploadingChange} />
      <div className="border border-gray-300 w-full my-7" />
      <div className="w-full mb-4">
        <p className="text-md font-semibold text-gray-700">
          Textos da proposta comercial
        </p>
        <p className="text-sm text-gray-500">
          Valem para as séries de venda sem texto próprio. Cada série pode ter
          os seus em Configurações › Vendas › Séries de venda.
        </p>
      </div>
      <FormTextarea<CompanyFormType>
        name="personalization.textsBeforeItems"
        label="Texto antes dos itens"
        placeholder="Digite aqui"
        className="col-span-2"
        rows={5}
      />
      <FormTextarea<CompanyFormType>
        name="personalization.textsAfterItems"
        label="Texto depois dos itens"
        placeholder="Digite aqui"
        className="col-span-2"
        rows={5}
      />
      <Button
        type="button"
        variant="neutralOutline"
        RightIcon={IconExternalLink}
        className="mx-auto"
        onClick={handlePreview}
        isLoading={isLoading}
      >
        Pré-visualizar proposta
      </Button>
    </div>
  )
}

interface LogoUploadProps {
  name: string
  title: string
  description: string
  imageUrl?: string
  customHelpText?: string
  /** Mostra a imagem sobre fundo escuro, como ela vai aparecer */
  darkPreview?: boolean
  onUploadingChange?: (uploading: boolean) => void
}

function LogoUpload({
  title,
  description,
  name,
  imageUrl,
  customHelpText,
  darkPreview,
  onUploadingChange,
}: LogoUploadProps) {
  const { control, setValue } = useFormContext<CompanyFormType>()
  // Até a imagem baixar, o aviso de carregando
  const [loadedUrl, setLoadedUrl] = useState<string>()

  return (
    <div className="w-full flex flex-col items-stretch justify-stretch relative md:row-span-3 md:grid md:grid-rows-subgrid">
      <p className="text-md font-semibold text-gray-700 pb-1">{title}</p>
      <span className="text-sm text-gray-500 pb-5">{description}</span>
      {!imageUrl && (
        <ProductImageUpload<CompanyFormType>
          control={control}
          name={name as Path<CompanyFormType>}
          className="w-full h-full"
          maxHeight="!max-h-[200px]"
          customHelpText={customHelpText}
          // Reduz sozinha, como a foto do produto: acima de 50 KB o logotipo
          // era recusado sem dizer o motivo (29/12/2026)
          compress="logo"
          onBusyChange={onUploadingChange}
        />
      )}
      {imageUrl && imageUrl.length > 0 && (
        <div
          className={cn(
            'w-full h-full min-h-32 flex items-center justify-center relative rounded-xl',
            darkPreview && 'bg-gray-900',
          )}
        >
          <Image
            src={imageUrl}
            alt="Logo"
            fill
            objectFit="contain"
            className="my-auto"
            onLoad={() => setLoadedUrl(imageUrl)}
            onError={() => setLoadedUrl(imageUrl)}
          />
          {loadedUrl !== imageUrl && (
            <LoadingMessage className={LOADING_OVERLAY}>
              Carregando a imagem…
            </LoadingMessage>
          )}
          <Button
            size={'icon'}
            variant={'none'}
            onClick={() => setValue(name as Path<CompanyFormType>, '')}
            className="absolute top-2 right-2 bg-white rounded-full p-1 shadow-md hover:bg-gray-200"
            aria-label="Remover imagem"
          >
            <FeaturedIcon tone="neutral" Icon={IconTrash} />
          </Button>
        </div>
      )}
    </div>
  )
}

// O cabeçalho personalizado dos documentos (23/12/2026): sem imagem, vale a
// faixa automática (logotipo, dados e redes sociais); com imagem, ela ocupa
// a faixa inteira da proposta, do recibo, da folha e dos relatórios. A medida
// sugerida é a de 25 mm; de 20 a 30 mm entra, fora disso o aviso diz o porquê
function HeaderImageField({
  onUploadingChange,
}: {
  onUploadingChange?: (uploading: boolean) => void
}) {
  const { control, setValue, watch } = useFormContext<CompanyFormType>()
  const headerImageUrl = watch('personalization.headerImageUrl')
  const [loadedUrl, setLoadedUrl] = useState<string>()

  return (
    <div className="w-full flex flex-col gap-1">
      <p className="text-md font-semibold text-gray-700">
        Cabeçalho dos documentos
      </p>
      <span className="text-sm text-gray-500 pb-4">
        Sem imagem, propostas, recibos e relatórios usam a faixa automática, com
        o logotipo, os dados e as redes sociais da empresa. Se preferir, envie
        uma imagem montada por você: ela ocupa a faixa inteira.
      </span>
      {!headerImageUrl ? (
        // Sem altura fixa: o aviso da imagem recusada aparece embaixo
        <div>
          <ProductImageUpload<CompanyFormType>
            control={control}
            name={'personalization.headerImageUrl' as Path<CompanyFormType>}
            className="w-full"
            maxHeight="!h-28"
            compress="header"
            onBusyChange={onUploadingChange}
            customHelpText={`PNG ou JPG · ${IMAGE_SIZE_SUGGESTION.header}\nAceita de ${HEADER_HEIGHT_MM.min} a ${HEADER_HEIGHT_MM.max} mm de altura`}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="relative w-full overflow-hidden rounded-xl border border-gray-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={headerImageUrl}
              alt="Cabeçalho dos documentos"
              className="block w-full h-auto"
              onLoad={() => setLoadedUrl(headerImageUrl)}
              onError={() => setLoadedUrl(headerImageUrl)}
            />
            {loadedUrl !== headerImageUrl && (
              <LoadingMessage className={LOADING_OVERLAY}>
                Carregando a imagem…
              </LoadingMessage>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-gray-500">
              Para ver no documento, use Pré-visualizar proposta, abaixo.
            </span>
            <Button
              type="button"
              variant="neutralOutline"
              size="sm"
              LeftIcon={IconRefresh}
              onClick={() =>
                setValue('personalization.headerImageUrl', '', {
                  shouldDirty: true,
                })
              }
            >
              Voltar ao padrão
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

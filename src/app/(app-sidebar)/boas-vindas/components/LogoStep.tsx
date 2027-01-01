'use client'

// A logo na proposta (31/12/2026): a pessoa escolhe a imagem e vê o topo da
// proposta com ela antes de gravar. Este passo não usa a IA.

import { useEffect, useState } from 'react'
import { IconCheck, IconPhoto, IconPhotoUp } from '@tabler/icons-react'
import { useDropzone } from 'react-dropzone'
import { toast } from 'sonner'

import { uploadFile } from '@/actions/_cruds'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { useImageCompression } from '@/hooks/use-image-compression'
import { errorReason } from '@/lib/error-reason'
import { cn } from '@/lib/utils'
import { Answer, DoneLine, Question, ReviewCard } from './pieces'
import { ProposalPreview } from './ProposalPreview'
import { Shell } from './Shell'
import { useSideChat } from './SideChat'
import { useSetupCompany } from './use-company'
import { useSetupProducts } from './use-products'
import { useWelcome } from './welcome-context'

const MAX_BYTES = 10 * 1024 * 1024
const ACCEPTED = {
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/webp': ['.webp'],
}

export function LogoStep() {
  const {
    note,
    finish,
    skip,
    skipping,
    company: companyName,
    seller,
  } = useWelcome()
  const { company, save } = useSetupCompany()
  const { data: products } = useSetupProducts()
  const { compressImage } = useImageCompression()
  const { thread, foot } = useSideChat()

  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    accept: ACCEPTED,
    multiple: false,
    noClick: true,
    noKeyboard: true,
    disabled: saving,
    onDrop: ([accepted]) => {
      if (!accepted) {
        toast.error('A logo precisa ser uma imagem PNG, JPG ou WebP.')
        return
      }
      if (accepted.size > MAX_BYTES) {
        toast.error('A imagem passa de 10 MB. Envie uma menor.')
        return
      }
      setFile(accepted)
    },
  })

  // A que já está no cadastro também aparece na proposta, para conferir
  const saved = company?.personalization.logoUrl || null
  const logo = file ? preview : saved

  const apply = async () => {
    const already = <>A sua logo já sai na proposta</>
    if (!file) {
      setSaving(true)
      await finish(null, already)
      setSaving(false)
      return
    }
    setSaving(true)
    try {
      const small = await compressImage(file, 'logo').catch(() => null)
      if (!small) {
        toast.error(
          'Não foi possível ler esta imagem. Salve em PNG ou JPG e envie de novo.',
        )
        return
      }
      const form = new FormData()
      form.append('file', small)
      const logoUrl: string = await uploadFile('/file/upload-file', form)
      if (await save({ personalization: { logoUrl } })) {
        await finish(null, already)
      }
    } catch (error) {
      toast.error(
        errorReason(error, 'Não foi possível enviar a imagem. Tente de novo.'),
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Shell label="Pergunta 4 de 5" current="logo" foot={foot}>
      {note && <DoneLine>{note}</DoneLine>}
      <Question
        title="Agora a sua marca."
        text="Envie a logo e veja como a proposta chega ao cliente."
      />
      <div {...getRootProps({ className: 'flex flex-col gap-4' })}>
        <input {...getInputProps({ 'aria-label': 'Escolher a logo' })} />
        {file && <Answer icon={IconPhoto}>{file.name}</Answer>}
        {logo ? (
          <ReviewCard
            key={logo}
            title="A sua proposta com a logo"
            confirmLabel={file ? 'Usar esta logo' : 'Continuar com esta logo'}
            onConfirm={apply}
            confirming={saving}
            cancelLabel="Trocar a imagem"
            onCancel={open}
            reversible
            quiet={!file}
          >
            <div className="flex flex-wrap gap-5 overflow-hidden rounded-lg border border-gray-200 bg-gray-100 px-4 pt-5 lg:pl-5">
              <ProposalPreview
                logo={logo}
                company={company}
                fallbackName={companyName}
                seller={seller}
                products={products ?? []}
              />
              <div className="flex flex-[1_1_180px] flex-col gap-3 pb-5">
                <h4 className="text-sm font-semibold text-gray-800">
                  Ela também entra em
                </h4>
                <ul className="space-y-2.5">
                  <Place>Ordens de serviço</Place>
                  <Place>Recibos e relatórios</Place>
                  <Place>Topo do menu, no lugar da marca do Atrupe</Place>
                </ul>
              </div>
            </div>
          </ReviewCard>
        ) : (
          <>
            <button
              type="button"
              onClick={open}
              className={cn(
                'flex min-h-40 flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-6 text-center transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-1',
                isDragActive
                  ? 'border-brand-500 bg-brand-50'
                  : 'border-gray-400 bg-white hover:border-gray-600',
              )}
            >
              <Icon icon={IconPhotoUp} size="lg" className="text-brand-600" />
              <span className="text-sm font-semibold text-gray-800">
                Escolher a imagem
              </span>
              <span className="text-xs text-gray-600">
                PNG, JPG ou WebP, até 10 MB. O PNG guarda o fundo transparente.
              </span>
            </button>
            <Button
              type="button"
              variant="neutralGhost"
              className="self-start max-lg:h-11 max-lg:self-stretch"
              isLoading={skipping}
              onClick={() => skip('logo')}
            >
              Pular por agora
            </Button>
          </>
        )}
      </div>
      {thread}
    </Shell>
  )
}

function Place({ children }: { children: string }) {
  return (
    <li className="flex items-start gap-2 text-sm text-gray-700">
      <Icon
        icon={IconCheck}
        size="sm"
        className="mt-0.5 shrink-0 text-success-700"
      />
      <span>{children}</span>
    </li>
  )
}

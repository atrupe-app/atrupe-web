'use client'

// A imagem e os avisos ao lado do login (02/12/2026). À esquerda o que se
// edita, à direita o quadro como vai aparecer. Nada muda para os clientes
// até "Salvar"; salvo, todas as contas passam a ver na hora.

import { useState } from 'react'
import { toast } from 'sonner'
import {
  IconDeviceFloppy,
  IconEye,
  IconPlus,
  IconRestore,
  IconTrash,
} from '@tabler/icons-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { FileUploader } from '@/components/ui/file-uploader'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { SelectBasic } from '@/components/common/form/FormSelect'
import { AuthSidePanelView } from '@/components/auth/AuthSidePanelView'
import { useUploadFile } from '@/hooks/use-upload-file'
import { useRouter } from '@/hooks/useRouter'
import { updateLoginPanel } from '@/actions/systemSettings'
import {
  activeLoginNotice,
  todayInBrazil,
  type LoginNotice,
} from '@/config/login-notice'
import type { LoginPanel, LoginPanelPosition } from '@/lib/login-panel'

// O envio de arquivos aceita até 1 MB
const MAX_SIZE = 1024 * 1024

const POSITIONS: { value: LoginPanelPosition; label: string }[] = [
  { value: 'top', label: 'A parte de cima' },
  { value: 'center', label: 'O meio' },
  { value: 'bottom', label: 'A parte de baixo' },
]

const formatDay = (day: string) =>
  day ? day.split('-').reverse().join('/') : '—'

const statusOf = (notice: LoginNotice, today: string) => {
  if (!notice.from || !notice.until) return null
  if (today < notice.from)
    return { label: 'Agendado', className: 'bg-blue-50 text-blue-700' }
  if (today > notice.until)
    return { label: 'Encerrado', className: 'bg-gray-100 text-gray-600' }
  return { label: 'No ar', className: 'bg-success-50 text-success-700' }
}

const newNotice = (today: string): LoginNotice => ({
  eyebrow: '',
  title: '',
  text: '',
  icon: '',
  image: null,
  link: null,
  from: today,
  until: today,
})

/** O aviso como vai para a API: vazio vira null. */
const cleanNotice = (notice: LoginNotice): LoginNotice => ({
  eyebrow: notice.eyebrow?.trim() || null,
  title: notice.title.trim(),
  text: notice.text.trim(),
  icon: notice.icon?.trim() || null,
  image: notice.image || null,
  link:
    notice.link?.label.trim() && notice.link.href.trim()
      ? { label: notice.link.label.trim(), href: notice.link.href.trim() }
      : null,
  from: notice.from,
  until: notice.until,
})

const problemOf = (notice: LoginNotice, index: number): string | null => {
  const name = `Aviso ${index + 1}`
  if (!notice.title.trim()) return `${name}: escreva o título.`
  if (!notice.from || !notice.until) return `${name}: informe as datas.`
  if (notice.from > notice.until)
    return `${name}: a data de fim vem antes da de início.`
  const href = notice.link?.href.trim()
  if (href && !/^https:\/\//i.test(href))
    return `${name}: o link precisa começar com https://`
  if (href && !notice.link?.label.trim())
    return `${name}: escreva o texto do link.`
  return null
}

export function LoginPanelEditor({ initial }: { initial: LoginPanel }) {
  const router = useRouter()
  const today = todayInBrazil()
  const [panel, setPanel] = useState<LoginPanel>(initial)
  // O aviso mostrado no quadro ao lado; null mostra o que o login mostra hoje
  const [previewIndex, setPreviewIndex] = useState<number | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const imageUpload = useUploadFile()

  const setNotice = (index: number, patch: Partial<LoginNotice>) =>
    setPanel((current) => ({
      ...current,
      notices: current.notices.map((notice, i) =>
        i === index ? { ...notice, ...patch } : notice,
      ),
    }))

  const removeNotice = (index: number) => {
    setPanel((current) => ({
      ...current,
      notices: current.notices.filter((_, i) => i !== index),
    }))
    setPreviewIndex(null)
  }

  const addNotice = () => {
    setPanel((current) => ({
      ...current,
      notices: [...current.notices, newNotice(today)],
    }))
    setPreviewIndex(panel.notices.length)
  }

  const previewNotice =
    previewIndex != null
      ? (panel.notices[previewIndex] ?? null)
      : activeLoginNotice(panel.notices)

  async function handleImage(files: File[]) {
    const url = await imageUpload.handleUpload(files)
    if (typeof url !== 'string' || !url) return
    setPanel((current) => ({
      ...current,
      image: {
        url,
        position: current.image?.position ?? 'center',
        alt: current.image?.alt ?? null,
      },
    }))
    setPreviewIndex(null)
  }

  async function handleSave() {
    const problem = panel.notices
      .map((notice, index) => problemOf(notice, index))
      .find(Boolean)
    if (problem) {
      toast.error(problem)
      return
    }
    setIsSaving(true)
    const toastId = toast.loading('Salvando a tela de entrada...')
    const response = await updateLoginPanel({
      image: panel.image
        ? { ...panel.image, alt: panel.image.alt?.trim() || null }
        : null,
      notices: panel.notices.map(cleanNotice),
    })
    setIsSaving(false)
    if (!response.success) {
      toast.error(response.message, { id: toastId })
      return
    }
    setPanel(response.data)
    toast.success('Tela de entrada atualizada para todas as contas.', {
      id: toastId,
    })
    router.refresh()
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-5">
        <Card>
          <CardHeader>
            <CardTitle>Imagem ao lado do login</CardTitle>
            <CardDescription>
              Aparece no login, no cadastro, na recuperação de senha e no
              convite. O quadro é um pouco mais largo que alto (738 × 705):
              prefira uma imagem em JPG com 1476 × 1410 pixels e até 1 MB. No
              celular a imagem não aparece, só os avisos.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 p-6 pt-0">
            <FileUploader
              multiple={false}
              maxFileCount={1}
              maxSize={MAX_SIZE}
              accept={{ 'image/jpeg': [], 'image/png': [], 'image/webp': [] }}
              imageOnly
              disabled={imageUpload.isUploading}
              onUpload={handleImage}
              customHelpText={'Formato: JPG, PNG ou WEBP\nTamanho: até 1 MB'}
            />
            {panel.image ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectBasic
                  name="position"
                  label="Que parte da imagem aparece"
                  options={POSITIONS}
                  value={panel.image.position}
                  onChange={(value) =>
                    setPanel((current) =>
                      current.image
                        ? {
                            ...current,
                            image: {
                              ...current.image,
                              position: value as LoginPanelPosition,
                            },
                          }
                        : current,
                    )
                  }
                />
                <div className="flex flex-col gap-2">
                  <Label htmlFor="alt">Descrição da imagem (opcional)</Label>
                  <Input
                    id="alt"
                    maxLength={200}
                    placeholder="Para quem usa leitor de tela"
                    value={panel.image.alt ?? ''}
                    onChange={(event) =>
                      setPanel((current) =>
                        current.image
                          ? {
                              ...current,
                              image: {
                                ...current.image,
                                alt: event.target.value,
                              },
                            }
                          : current,
                      )
                    }
                  />
                </div>
              </div>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-gray-600">
                {panel.image
                  ? 'Usando a imagem enviada.'
                  : 'Usando a imagem padrão da Atrupe.'}
              </p>
              {panel.image ? (
                <Button
                  type="button"
                  variant="outline"
                  LeftIcon={IconRestore}
                  onClick={() =>
                    setPanel((current) => ({ ...current, image: null }))
                  }
                >
                  Voltar à imagem padrão
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Avisos</CardTitle>
            <CardDescription>
              Uma mensagem de época (Natal, Ano-Novo), uma novidade ou um aviso
              de manutenção. No período do aviso, ele entra no lugar da imagem;
              fora dele some sozinho. Com dois avisos no mesmo dia, vale o
              primeiro da lista.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 p-6 pt-0">
            {panel.notices.length === 0 ? (
              <p className="text-sm text-gray-600">Nenhum aviso cadastrado.</p>
            ) : null}
            {panel.notices.map((notice, index) => (
              <NoticeForm
                key={index}
                index={index}
                notice={notice}
                today={today}
                previewing={previewIndex === index}
                onChange={(patch) => setNotice(index, patch)}
                onRemove={() => removeNotice(index)}
                onPreview={() =>
                  setPreviewIndex(previewIndex === index ? null : index)
                }
              />
            ))}
            <Button
              type="button"
              variant="outline"
              LeftIcon={IconPlus}
              onClick={addNotice}
            >
              Novo aviso
            </Button>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button
            type="button"
            LeftIcon={IconDeviceFloppy}
            isLoading={isSaving}
            disabled={imageUpload.isUploading}
            onClick={handleSave}
          >
            Salvar
          </Button>
        </div>
      </div>

      <div className="space-y-3 lg:sticky lg:top-6 lg:self-start">
        <p className="text-sm font-semibold text-gray-900">
          {previewIndex != null
            ? `Como fica o aviso ${previewIndex + 1}`
            : 'Como fica o login hoje'}
        </p>
        {/* O quadro de 738 px reduzido à coluna de 380 px */}
        <div style={{ zoom: 380 / 738 }}>
          <AuthSidePanelView image={panel.image} notice={previewNotice} />
        </div>
        <p className="text-xs text-gray-500">
          Só muda para os clientes depois de salvar.
        </p>
      </div>
    </div>
  )
}

interface NoticeFormProps {
  index: number
  notice: LoginNotice
  today: string
  previewing: boolean
  onChange: (patch: Partial<LoginNotice>) => void
  onRemove: () => void
  onPreview: () => void
}

function NoticeForm({
  index,
  notice,
  today,
  previewing,
  onChange,
  onRemove,
  onPreview,
}: NoticeFormProps) {
  const upload = useUploadFile()
  const status = statusOf(notice, today)
  const id = (field: string) => `notice-${index}-${field}`

  return (
    <div className="space-y-4 rounded-xl border border-gray-200 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-gray-900">
            Aviso {index + 1}
          </p>
          {status ? (
            <Badge className={status.className}>{status.label}</Badge>
          ) : null}
          <span className="text-xs text-gray-500">
            {formatDay(notice.from)} a {formatDay(notice.until)}
          </span>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant={previewing ? 'light' : 'ghost'}
            size="sm"
            LeftIcon={IconEye}
            onClick={onPreview}
          >
            Ver no quadro
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            LeftIcon={IconTrash}
            onClick={onRemove}
          >
            Remover
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={id('from')}>Aparece de</Label>
          <Input
            id={id('from')}
            type="date"
            value={notice.from}
            onChange={(event) => onChange({ from: event.target.value })}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={id('until')}>Até (inclusive)</Label>
          <Input
            id={id('until')}
            type="date"
            value={notice.until}
            onChange={(event) => onChange({ until: event.target.value })}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={id('eyebrow')}>Linha de cima (opcional)</Label>
          <Input
            id={id('eyebrow')}
            maxLength={60}
            placeholder="Ex.: Boas festas"
            value={notice.eyebrow ?? ''}
            onChange={(event) => onChange({ eyebrow: event.target.value })}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={id('icon')}>Emoji (opcional)</Label>
          <Input
            id={id('icon')}
            maxLength={16}
            placeholder="Ex.: 🎄"
            value={notice.icon ?? ''}
            onChange={(event) => onChange({ icon: event.target.value })}
          />
        </div>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label htmlFor={id('title')}>Título</Label>
          <Input
            id={id('title')}
            maxLength={120}
            placeholder="Ex.: Um ótimo fim de ano para você e sua equipe"
            value={notice.title}
            onChange={(event) => onChange({ title: event.target.value })}
          />
        </div>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label htmlFor={id('text')}>Texto</Label>
          <Textarea
            id={id('text')}
            maxLength={400}
            rows={3}
            value={notice.text}
            onChange={(event) => onChange({ text: event.target.value })}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={id('link-label')}>Texto do link (opcional)</Label>
          <Input
            id={id('link-label')}
            maxLength={60}
            placeholder="Ex.: Saiba mais"
            value={notice.link?.label ?? ''}
            onChange={(event) =>
              onChange({
                link: {
                  label: event.target.value,
                  href: notice.link?.href ?? '',
                },
              })
            }
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={id('link-href')}>Endereço do link</Label>
          <Input
            id={id('link-href')}
            placeholder="https://"
            value={notice.link?.href ?? ''}
            onChange={(event) =>
              onChange({
                link: {
                  label: notice.link?.label ?? '',
                  href: event.target.value,
                },
              })
            }
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Imagem pequena no lugar do emoji (opcional)</Label>
        {notice.image ? (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={notice.image}
              alt=""
              className="h-16 w-auto rounded-md border border-gray-200 object-contain"
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              LeftIcon={IconTrash}
              onClick={() => onChange({ image: null })}
            >
              Tirar a imagem
            </Button>
          </div>
        ) : (
          <FileUploader
            multiple={false}
            maxFileCount={1}
            maxSize={MAX_SIZE}
            accept={{ 'image/jpeg': [], 'image/png': [], 'image/webp': [] }}
            imageOnly
            disabled={upload.isUploading}
            onUpload={async (files) => {
              const url = await upload.handleUpload(files)
              if (typeof url === 'string' && url) onChange({ image: url })
            }}
            customHelpText={
              'Até 240 pixels de largura\nFormato: JPG, PNG ou WEBP'
            }
          />
        )}
      </div>
    </div>
  )
}

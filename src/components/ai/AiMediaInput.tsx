'use client'

// O pedido por áudio ou foto (15/12/2026): a pessoa grava ou anexa, o
// servidor devolve o texto. No "Montar com IA" vale áudio e foto, e o texto
// vai para o campo, para a pessoa conferir. No chat vale só o áudio, e a
// pergunta segue sozinha ao parar a gravação (30/12/2026). O arquivo não
// fica guardado. No "Montar com IA" a leitura conta uma mensagem na cota; no
// chat, só a pergunta conta.

import { useRef, useState } from 'react'
import {
  IconMicrophone,
  IconPaperclip,
  IconPlayerStopFilled,
  IconX,
} from '@tabler/icons-react'
import { toast } from 'sonner'

import { transcribeAiMedia } from '@/actions/ai-chat'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { useAiAccess } from '@/hooks/useAiAccess'
import { cn } from '@/lib/utils'
import type { AiTranscription } from '@/types/ai-chat'
import {
  AI_AUDIO_ACCEPT,
  AI_IMAGE_ACCEPT,
  AI_MEDIA_MAX_BYTES,
  isImageFile,
  recordingTime,
  shrinkImage,
} from './ai-media'
import { recorderErrorMessage, useAiRecorder } from './useAiRecorder'

export function AiMediaInput({
  purpose,
  disabled,
  compact,
  onText,
}: {
  // order: o "Montar com IA" (áudio e foto); chat: o microfone do chat
  purpose: 'order' | 'chat'
  disabled?: boolean
  // Só os ícones, ao lado do campo do chat
  compact?: boolean
  onText: (transcription: AiTranscription) => void
}) {
  const { setQuotaExceeded, refetch } = useAiAccess()
  const [busy, setBusy] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const recorder = useAiRecorder((file) => {
    transcribe(file)
  })

  async function transcribe(original: File) {
    const file = isImageFile(original) ? await shrinkImage(original) : original
    if (file.size > AI_MEDIA_MAX_BYTES) {
      toast.error(
        'O arquivo passa de 4 MB. Envie um áudio mais curto ou uma foto menor.',
      )
      return
    }
    setBusy(true)
    const form = new FormData()
    form.append('file', file, file.name)
    form.append('purpose', purpose)
    const res = await transcribeAiMedia(form)
    setBusy(false)
    if (!res.success || !res.data) {
      if (res.status === 429) setQuotaExceeded()
      toast.error(res.message || 'Não foi possível ler o arquivo.')
      return
    }
    refetch()
    onText(res.data)
  }

  async function startRecording() {
    try {
      await recorder.start()
    } catch (error) {
      toast.error(recorderErrorMessage(error))
    }
  }

  const accept =
    purpose === 'order'
      ? `${AI_AUDIO_ACCEPT},${AI_IMAGE_ACCEPT}`
      : AI_AUDIO_ACCEPT

  const fileField = (
    <input
      ref={fileInput}
      type="file"
      accept={accept}
      className="hidden"
      onChange={(event) => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (file) transcribe(file)
      }}
    />
  )

  if (recorder.status === 'opening') {
    return (
      <div
        className={cn(
          'flex shrink-0 items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3',
          compact ? 'h-11' : 'py-2',
        )}
        role="status"
      >
        <span className="size-2 shrink-0 animate-pulse rounded-full bg-gray-400" />
        <span className="whitespace-nowrap text-sm text-gray-600">
          Abrindo o microfone…
        </span>
        <Button
          type="button"
          variant="neutralGhost"
          size="iconSm"
          aria-label="Cancelar a gravação"
          title="Cancelar"
          onClick={recorder.cancel}
        >
          <Icon icon={IconX} size="sm" />
        </Button>
      </div>
    )
  }

  if (recorder.status === 'recording') {
    return (
      <div
        className={cn(
          'flex shrink-0 items-center gap-2 rounded-lg border border-error-200 bg-error-25 px-3',
          compact ? 'h-11' : 'py-2',
        )}
        role="status"
      >
        <span className="size-2 shrink-0 animate-pulse rounded-full bg-error-600" />
        <span className="whitespace-nowrap text-sm tabular-nums text-error-700">
          {recordingTime(recorder.seconds)}
        </span>
        {compact ? (
          <>
            <Button
              type="button"
              variant="neutralGhost"
              size="iconSm"
              aria-label="Parar e enviar"
              title="Parar e enviar"
              onClick={recorder.stop}
            >
              <Icon icon={IconPlayerStopFilled} size="sm" />
            </Button>
            <Button
              type="button"
              variant="neutralGhost"
              size="iconSm"
              aria-label="Cancelar a gravação"
              title="Cancelar"
              onClick={recorder.cancel}
            >
              <Icon icon={IconX} size="sm" />
            </Button>
          </>
        ) : (
          <>
            <Button
              type="button"
              size="sm"
              LeftIcon={IconPlayerStopFilled}
              onClick={recorder.stop}
            >
              Parar e transcrever
            </Button>
            <Button
              type="button"
              size="sm"
              variant="neutralGhost"
              onClick={recorder.cancel}
            >
              Cancelar
            </Button>
          </>
        )}
      </div>
    )
  }

  if (compact) {
    return (
      <Button
        type="button"
        variant="neutralOutline"
        size="iconMd"
        isLoading={busy}
        disabled={disabled || busy}
        aria-label="Gravar a pergunta por áudio"
        title="Gravar a pergunta por áudio"
        onClick={startRecording}
      >
        <Icon icon={IconMicrophone} size="md" />
      </Button>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="neutralOutline"
        size="sm"
        LeftIcon={IconMicrophone}
        disabled={disabled || busy}
        onClick={startRecording}
      >
        Gravar áudio
      </Button>
      <Button
        type="button"
        variant="neutralOutline"
        size="sm"
        LeftIcon={IconPaperclip}
        disabled={disabled || busy}
        onClick={() => fileInput.current?.click()}
      >
        {purpose === 'order' ? 'Anexar áudio ou foto' : 'Anexar áudio'}
      </Button>
      {busy && (
        <span className="text-xs text-gray-500" role="status">
          Lendo o arquivo...
        </span>
      )}
      {fileField}
    </div>
  )
}

'use client'

// O pedido por áudio ou foto (15/12/2026): a pessoa grava ou anexa, o
// servidor devolve o texto. No "Montar com IA" vale áudio e foto, e o texto
// vai para o campo, para a pessoa conferir. No chat vale só o áudio, e a
// pergunta segue sozinha ao parar a gravação (30/12/2026). O arquivo não
// fica guardado. No "Montar com IA" a leitura conta uma mensagem na cota; no
// chat, só a pergunta conta. No primeiro orçamento das boas-vindas, os dois
// botões ficam ao lado do campo, e o pedido também segue sozinho (31/12/2026).

import { useRef } from 'react'
import {
  IconCamera,
  IconMicrophone,
  IconPaperclip,
  IconPlayerStopFilled,
  IconX,
} from '@tabler/icons-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { cn } from '@/lib/utils'
import type { AiTranscription } from '@/types/ai-chat'
import { AI_AUDIO_ACCEPT, AI_IMAGE_ACCEPT, recordingTime } from './ai-media'
import { recorderErrorMessage, useAiRecorder } from './useAiRecorder'
import { useAiTranscription } from './useAiTranscription'

export function AiMediaInput({
  purpose,
  disabled,
  compact,
  reply,
  onText,
}: {
  // order: o "Montar com IA" (áudio e foto); chat: o microfone do chat
  purpose: 'order' | 'chat'
  disabled?: boolean
  // Só os ícones, ao lado do campo
  compact?: boolean
  // A gravação responde a uma pergunta da tela, em vez de fazer uma
  reply?: boolean
  onText: (transcription: AiTranscription) => void
}) {
  const { busy, transcribe } = useAiTranscription(purpose)
  const fileInput = useRef<HTMLInputElement>(null)
  const recorder = useAiRecorder((file) => {
    read(file)
  })

  async function read(file: File) {
    const transcription = await transcribe(file)
    if (transcription) onText(transcription)
  }

  async function startRecording() {
    try {
      await recorder.start()
    } catch (error) {
      toast.error(recorderErrorMessage(error))
    }
  }

  const accept =
    purpose === 'chat'
      ? AI_AUDIO_ACCEPT
      : compact
        ? AI_IMAGE_ACCEPT
        : `${AI_AUDIO_ACCEPT},${AI_IMAGE_ACCEPT}`

  const fileField = (
    <input
      ref={fileInput}
      type="file"
      accept={accept}
      className="hidden"
      onChange={(event) => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (file) read(file)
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
    const chat = purpose === 'chat'
    const asks = chat && !reply
    return (
      <>
        {!chat && (
          <Button
            type="button"
            variant="neutralOutline"
            size="iconMd"
            disabled={disabled || busy}
            aria-label="Enviar uma foto"
            title="Enviar uma foto"
            onClick={() => fileInput.current?.click()}
          >
            <Icon icon={IconCamera} size="md" />
          </Button>
        )}
        <Button
          type="button"
          variant="neutralOutline"
          size="iconMd"
          isLoading={busy}
          disabled={disabled || busy}
          aria-label={
            asks ? 'Gravar a pergunta por áudio' : 'Responder por áudio'
          }
          title={asks ? 'Gravar a pergunta por áudio' : 'Responder por áudio'}
          onClick={startRecording}
        >
          <Icon icon={IconMicrophone} size="md" />
        </Button>
        {!chat && fileField}
      </>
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

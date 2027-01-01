'use client'

// A gravação dos preços: na tela larga, um cartão na conversa; no celular, o
// pé da tela, com botões grandes. Ao parar, a resposta segue sozinha.

import { useEffect, useState } from 'react'
import { IconPlayerStopFilled } from '@tabler/icons-react'

import { recordingTime } from '@/components/ai/ai-media'
import type { useAiRecorder } from '@/components/ai/useAiRecorder'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useWelcome } from './welcome-context'

type Recorder = ReturnType<typeof useAiRecorder>

const BARS = 34
const BAR_EVERY_MS = 120

export function Recording({ recorder }: { recorder: Recorder }) {
  const { phone } = useWelcome()
  const recording = recorder.status === 'recording'

  const status = (
    <div role="status" className="flex items-center gap-2">
      <span
        className={cn(
          'size-2.5 shrink-0 animate-pulse rounded-full',
          recording ? 'bg-error-600' : 'bg-gray-400',
        )}
      />
      <span className={cn('font-semibold text-gray-800', !phone && 'text-sm')}>
        {recording ? 'Gravando' : 'Abrindo o microfone'}
      </span>
      {recording && (
        <span className={cn('tabular-nums text-gray-600', !phone && 'text-sm')}>
          {recordingTime(recorder.seconds)}
        </span>
      )}
    </div>
  )

  if (phone) {
    return (
      <section
        aria-label="Gravação"
        className="flex flex-col items-center gap-4 pb-2 pt-3"
      >
        {status}
        <Wave recorder={recorder} />
        <div className="w-full space-y-2">
          <Button
            type="button"
            LeftIcon={IconPlayerStopFilled}
            className="h-12 w-full text-base"
            disabled={!recording}
            onClick={recorder.stop}
          >
            Parar e enviar
          </Button>
          <Button
            type="button"
            variant="neutralGhost"
            className="h-11 w-full"
            onClick={recorder.cancel}
          >
            Cancelar
          </Button>
        </div>
      </section>
    )
  }

  return (
    <section
      aria-label="Gravação"
      className="w-full max-w-[440px] space-y-3 self-end rounded-lg border border-brand-200 bg-white px-4 py-3.5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        {status}
        <span className="text-xs text-gray-600">
          Ao parar, a resposta segue sozinha
        </span>
      </div>
      <Wave recorder={recorder} />
      <div className="flex gap-2">
        <Button
          type="button"
          LeftIcon={IconPlayerStopFilled}
          disabled={!recording}
          onClick={recorder.stop}
        >
          Parar e enviar
        </Button>
        <Button type="button" variant="neutralGhost" onClick={recorder.cancel}>
          Cancelar
        </Button>
      </div>
    </section>
  )
}

/** A onda do que o microfone ouve: mostra que a voz está chegando. */
function Wave({ recorder }: { recorder: Recorder }) {
  const [heard, setHeard] = useState<number[]>([])
  const { status, level } = recorder

  useEffect(() => {
    if (status !== 'recording') return
    const timer = window.setInterval(() => {
      // A fala fica entre 0,02 e 0,2: a raiz deixa a voz baixa visível
      const height = Math.min(1, Math.sqrt(level.current * 4))
      setHeard((current) => [...current, height].slice(-BARS))
    }, BAR_EVERY_MS)
    return () => window.clearInterval(timer)
  }, [status, level])

  return (
    <div
      aria-hidden="true"
      className="flex h-11 items-center justify-center gap-[5px] max-lg:h-14 max-lg:gap-1"
    >
      {Array.from({ length: BARS }, (_, index) => {
        const height = heard[index]
        return (
          <span
            key={index}
            className={cn(
              'w-1.5 rounded-full max-lg:w-[5px]',
              height === undefined ? 'bg-gray-300' : 'bg-brand-500',
            )}
            style={{ height: Math.round(6 + (height ?? 0) * 38) }}
          />
        )
      })}
    </div>
  )
}

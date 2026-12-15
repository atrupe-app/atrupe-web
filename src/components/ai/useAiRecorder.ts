'use client'

// A gravação do áudio do pedido pelo microfone (15/12/2026). Grava pelo Web
// Audio, e não pelo MediaRecorder, para sair WAV em todo navegador. Para
// sozinha em 2 minutos; fechar a tela solta o microfone.

import { useCallback, useEffect, useRef, useState } from 'react'

import { AI_RECORD_MAX_SECONDS, encodeWav } from './ai-media'

type Session = {
  stream: MediaStream
  context: AudioContext
  source: MediaStreamAudioSourceNode
  processor: ScriptProcessorNode
  chunks: Float32Array[]
  timer: number
}

// A mensagem para cada recusa do navegador
export const recorderErrorMessage = (error: unknown) => {
  const name = (error as { name?: string })?.name
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'Permita o uso do microfone no navegador para gravar.'
  }
  if (name === 'NotFoundError') return 'Nenhum microfone encontrado.'
  return 'Não foi possível usar o microfone neste navegador.'
}

export function useAiRecorder(onRecorded: (file: File) => void) {
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const session = useRef<Session | null>(null)
  const recorded = useRef(onRecorded)

  useEffect(() => {
    recorded.current = onRecorded
  }, [onRecorded])

  const release = useCallback(() => {
    const current = session.current
    if (!current) return null
    session.current = null
    window.clearInterval(current.timer)
    current.processor.onaudioprocess = null
    current.processor.disconnect()
    current.source.disconnect()
    current.stream.getTracks().forEach((track) => track.stop())
    current.context.close().catch(() => undefined)
    setRecording(false)
    setSeconds(0)
    return current
  }, [])

  const stop = useCallback(() => {
    const current = release()
    if (!current?.chunks.length) return
    const wav = encodeWav(current.chunks, current.context.sampleRate)
    recorded.current(
      new File([wav], `audio-${Date.now()}.wav`, { type: 'audio/wav' }),
    )
  }, [release])

  // Joga fora o que gravou
  const cancel = useCallback(() => {
    release()
  }, [release])

  // Pede o microfone e começa; a recusa do navegador sobe como erro
  const start = useCallback(async () => {
    if (session.current) return
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Este navegador não grava áudio.')
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
      },
    })
    let context: AudioContext | undefined
    let source: MediaStreamAudioSourceNode
    let processor: ScriptProcessorNode
    const chunks: Float32Array[] = []
    try {
      const Context =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext
      context = new Context()
      if (context.state === 'suspended') await context.resume()
      source = context.createMediaStreamSource(stream)
      processor = context.createScriptProcessor(4096, 1, 1)
      processor.onaudioprocess = (event) => {
        chunks.push(new Float32Array(event.inputBuffer.getChannelData(0)))
      }
      source.connect(processor)
      processor.connect(context.destination)
    } catch (error) {
      // Sem o Web Audio, o microfone não pode ficar ligado
      stream.getTracks().forEach((track) => track.stop())
      context?.close().catch(() => undefined)
      throw error
    }

    const startedAt = Date.now()
    const timer = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000)
      setSeconds(elapsed)
      if (elapsed >= AI_RECORD_MAX_SECONDS) stop()
    }, 250)

    session.current = { stream, context, source, processor, chunks, timer }
    setSeconds(0)
    setRecording(true)
  }, [stop])

  // Saiu da tela gravando: solta o microfone e descarta
  useEffect(
    () => () => {
      release()
    },
    [release],
  )

  return { recording, seconds, start, stop, cancel }
}

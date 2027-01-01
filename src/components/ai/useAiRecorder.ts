'use client'

// A gravação do áudio do pedido pelo microfone (15/12/2026). Grava pelo Web
// Audio, e não pelo MediaRecorder, para sair WAV em todo navegador. Para
// sozinha em 2 minutos; fechar a tela solta o microfone.
//
// O microfone leva até uns 2 segundos para abrir: "opening" até o primeiro
// som chegar, e só então "recording" e o contador. Antes a tela dizia que já
// gravava, e o começo da fala se perdia.

import { useCallback, useEffect, useRef, useState } from 'react'

import { AI_RECORD_MAX_SECONDS, encodeWav } from './ai-media'

type Session = {
  stream: MediaStream
  context: AudioContext
  source: MediaStreamAudioSourceNode
  processor: ScriptProcessorNode
  chunks: Float32Array[]
  // O contador começa com o primeiro som
  timer: number | null
}

export type AiRecorderStatus = 'idle' | 'opening' | 'recording'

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
  const [status, setStatus] = useState<AiRecorderStatus>('idle')
  const [seconds, setSeconds] = useState(0)
  const session = useRef<Session | null>(null)
  // A tentativa em curso: cancelar enquanto o microfone abre a invalida
  const attempt = useRef(0)
  const recorded = useRef(onRecorded)
  // O volume do último pedaço gravado, de 0 a 1: a onda da tela lê daqui
  const level = useRef(0)

  useEffect(() => {
    recorded.current = onRecorded
  }, [onRecorded])

  const release = useCallback(() => {
    attempt.current += 1
    setStatus('idle')
    setSeconds(0)
    const current = session.current
    if (!current) return null
    session.current = null
    if (current.timer !== null) window.clearInterval(current.timer)
    current.processor.onaudioprocess = null
    current.processor.disconnect()
    current.source.disconnect()
    current.stream.getTracks().forEach((track) => track.stop())
    current.context.close().catch(() => undefined)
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
    attempt.current += 1
    const mine = attempt.current
    setStatus('opening')
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      })
    } catch (error) {
      // Cancelou antes de responder ao navegador: a recusa não interessa mais
      if (attempt.current !== mine) return
      setStatus('idle')
      throw error
    }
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
      // Cancelou, ou saiu da tela, enquanto o microfone abria
      if (attempt.current !== mine) {
        stream.getTracks().forEach((track) => track.stop())
        context.close().catch(() => undefined)
        return
      }
      source = context.createMediaStreamSource(stream)
      processor = context.createScriptProcessor(4096, 1, 1)
      processor.onaudioprocess = (event) => {
        const samples = event.inputBuffer.getChannelData(0)
        chunks.push(new Float32Array(samples))
        let sum = 0
        for (let i = 0; i < samples.length; i++) sum += samples[i] ** 2
        level.current = Math.sqrt(sum / samples.length)
        const current = session.current
        if (!current || current.timer !== null) return
        // O primeiro som: agora, sim, está gravando
        const startedAt = Date.now()
        current.timer = window.setInterval(() => {
          const elapsed = Math.floor((Date.now() - startedAt) / 1000)
          setSeconds(elapsed)
          if (elapsed >= AI_RECORD_MAX_SECONDS) stop()
        }, 250)
        setStatus('recording')
      }
      source.connect(processor)
      processor.connect(context.destination)
    } catch (error) {
      // Sem o Web Audio, o microfone não pode ficar ligado
      stream.getTracks().forEach((track) => track.stop())
      context?.close().catch(() => undefined)
      if (attempt.current !== mine) return
      setStatus('idle')
      throw error
    }

    session.current = {
      stream,
      context,
      source,
      processor,
      chunks,
      timer: null,
    }
  }, [stop])

  // Saiu da tela gravando: solta o microfone e descarta
  useEffect(
    () => () => {
      release()
    },
    [release],
  )

  return { status, seconds, level, start, stop, cancel }
}

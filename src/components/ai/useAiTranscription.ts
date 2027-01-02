'use client'

// O áudio ou a foto vira texto (15/12/2026): reduz a foto, confere o tamanho,
// manda ao servidor e avisa quando não deu. O arquivo não fica guardado.

import { useState } from 'react'
import { toast } from 'sonner'

import { transcribeAiMedia } from '@/actions/ai-chat'
import { useAiAccess } from '@/hooks/useAiAccess'
import type { AiTranscription } from '@/types/ai-chat'
import { AI_MEDIA_MAX_BYTES, isImageFile, shrinkImage } from './ai-media'

// order: o pedido do cliente ("Montar com IA"); chat: o microfone do chat, só
// áudio; prices: os preços da configuração inicial
export type AiMediaPurpose = 'order' | 'chat' | 'prices'

export function useAiTranscription(purpose: AiMediaPurpose) {
  const { setQuotaExceeded, refetch } = useAiAccess()
  const [busy, setBusy] = useState(false)

  // Nulo quando falhou: o aviso já saiu
  async function transcribe(original: File): Promise<AiTranscription | null> {
    setBusy(true)
    try {
      const file = isImageFile(original)
        ? await shrinkImage(original)
        : original
      if (file.size > AI_MEDIA_MAX_BYTES) {
        toast.error(
          'O arquivo passa de 4 MB. Envie um áudio mais curto ou uma foto menor.',
        )
        return null
      }
      const form = new FormData()
      form.append('file', file, file.name)
      form.append('purpose', purpose)
      const res = await transcribeAiMedia(form)
      if (!res.success || !res.data) {
        if (res.status === 429) setQuotaExceeded()
        toast.error(res.message || 'Não foi possível ler o arquivo.')
        return null
      }
      refetch()
      return res.data
    } finally {
      setBusy(false)
    }
  }

  return { busy, transcribe }
}

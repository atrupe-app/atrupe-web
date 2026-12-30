'use client'

// O rodapé de cada resposta do assistente (15/12/2026): o que ele consultou
// e em que período, o Copiar (a mensagem pronta para o cliente sai por ele)
// e a avaliação. O 👎 pede, sem obrigar, o que faltou, e oferece o suporte
// com a pergunta já escrita. As avaliações aparecem no painel de qualidade
// do Super Admin.

import { useState } from 'react'
import {
  IconBrandWhatsapp,
  IconCheck,
  IconCopy,
  IconThumbDown,
  IconThumbDownFilled,
  IconThumbUp,
  IconThumbUpFilled,
} from '@tabler/icons-react'
import { toast } from 'sonner'

import { sendAiFeedback } from '@/actions/ai-chat'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Textarea } from '@/components/ui/textarea'
import { useSuporteWhatsApp } from '@/components/suporte/SuporteWhatsApp'
import type { AiFeedbackValue, AiToolCall } from '@/types/ai-chat'
import { sourcesOf } from './ai-sources'

// O texto sem as marcas do Markdown, para colar numa conversa
export const plainText = (markdown: string) =>
  markdown
    .replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^(\s*)[-*]\s+/gm, '$1• ')
    .trim()

export function AiAnswerFooter({
  messageId,
  content,
  toolCalls,
  feedback,
  question,
}: {
  // Sem id (a resposta ainda não voltou do servidor), não há avaliação
  messageId?: string
  content: string
  toolCalls?: AiToolCall[] | null
  feedback?: AiFeedbackValue | null
  // A pergunta que esta resposta atendeu, para o suporte
  question?: string
}) {
  const sources = sourcesOf(toolCalls)
  const [value, setValue] = useState<AiFeedbackValue | null>(feedback ?? null)
  const [commenting, setCommenting] = useState(false)
  const [comment, setComment] = useState('')
  const [sending, setSending] = useState(false)
  const [copied, setCopied] = useState(false)
  const support = useSuporteWhatsApp(question)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(plainText(content))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Não foi possível copiar. Selecione o texto e copie.')
    }
  }

  const rate = async (next: AiFeedbackValue | null) => {
    if (!messageId) return
    const previous = value
    setValue(next)
    setCommenting(next === 'down')
    const res = await sendAiFeedback({ messageId, value: next })
    if (!res.success) {
      setValue(previous)
      setCommenting(false)
      toast.error(res.message || 'Não foi possível salvar a avaliação.')
    }
  }

  const sendComment = async () => {
    if (!messageId || !comment.trim()) return
    setSending(true)
    const res = await sendAiFeedback({
      messageId,
      value: 'down',
      comment: comment.trim(),
    })
    setSending(false)
    if (!res.success) {
      toast.error(res.message || 'Não foi possível enviar o comentário.')
      return
    }
    setCommenting(false)
    setComment('')
    toast.success('Obrigado. Isso ajuda a melhorar o assistente.')
  }

  return (
    <div className="flex w-full max-w-[78%] flex-col gap-1.5">
      {sources.length > 0 && (
        <p className="text-xs text-gray-500">
          Consultado: {sources.join(' · ')}
        </p>
      )}
      <div className="flex items-center gap-0.5">
        <Button
          type="button"
          variant="neutralGhost"
          size="iconXs"
          aria-label={copied ? 'Copiado' : 'Copiar a resposta'}
          title={copied ? 'Copiado' : 'Copiar'}
          onClick={copy}
        >
          <Icon
            icon={copied ? IconCheck : IconCopy}
            size="sm"
            className={copied ? 'text-success-600' : 'text-gray-500'}
          />
        </Button>
        {messageId && (
          <>
            <Button
              type="button"
              variant="neutralGhost"
              size="iconXs"
              aria-label="Resposta útil"
              aria-pressed={value === 'up'}
              title="Resposta útil"
              onClick={() => rate(value === 'up' ? null : 'up')}
            >
              <Icon
                icon={value === 'up' ? IconThumbUpFilled : IconThumbUp}
                size="sm"
                className={value === 'up' ? 'text-brand-600' : 'text-gray-500'}
              />
            </Button>
            <Button
              type="button"
              variant="neutralGhost"
              size="iconXs"
              aria-label="Resposta não ajudou"
              aria-pressed={value === 'down'}
              title="Não ajudou"
              onClick={() => rate(value === 'down' ? null : 'down')}
            >
              <Icon
                icon={value === 'down' ? IconThumbDownFilled : IconThumbDown}
                size="sm"
                className={
                  value === 'down' ? 'text-error-600' : 'text-gray-500'
                }
              />
            </Button>
          </>
        )}
      </div>
      {commenting && (
        <div className="space-y-2 rounded-lg border border-gray-200 bg-white p-3">
          <Textarea
            value={comment}
            rows={2}
            maxLength={500}
            placeholder="O que faltou na resposta? (opcional)"
            className="min-h-16 resize-none"
            onChange={(event) => setComment(event.target.value)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              isLoading={sending}
              disabled={!comment.trim()}
              onClick={sendComment}
            >
              Enviar
            </Button>
            {support && (
              <Button asChild size="sm" variant="neutralOutline">
                <a href={support} target="_blank" rel="noopener noreferrer">
                  <Icon icon={IconBrandWhatsapp} size="sm" />
                  Falar com o suporte
                </a>
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="neutralGhost"
              onClick={() => setCommenting(false)}
            >
              Agora não
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

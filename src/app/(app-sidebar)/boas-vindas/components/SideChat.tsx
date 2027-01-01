'use client'

// A pergunta livre nas telas em que o campo de baixo não responde ao passo
// (31/12/2026): "como imprimo", "como convido a equipe". O assistente responde
// ali mesmo, na conversa de sempre dele. Sem a IA na conta, o campo não existe.

import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import { sendAiChatMessage } from '@/actions/ai-chat'
import { AiMarkdown } from '@/components/ai/AiMarkdown'
import { AiMediaInput } from '@/components/ai/AiMediaInput'
import { AiProposalCard } from '@/components/ai/AiProposalCard'
import { WELCOME_PAGE } from '@/config/routes'
import { useAiAccess } from '@/hooks/useAiAccess'
import { useRouter } from '@/hooks/useRouter'
import type { AiActionSummary } from '@/types/ai-chat'
import { Answer, Composer, Say } from './pieces'
import { useWelcome } from './welcome-context'

interface Turn {
  id: number
  question: string
  // Vazia enquanto o assistente responde
  answer?: string
  actions?: AiActionSummary[]
}

export function useSideChat({
  placeholder = 'Pergunte o que quiser',
  disabled,
  onText,
}: {
  placeholder?: string
  disabled?: boolean
  // Verdadeiro quando o texto era para o passo, e não uma pergunta
  onText?: (text: string) => boolean
} = {}) {
  const router = useRouter()
  const { ai, chat } = useWelcome()
  const { refetch, setQuotaExceeded } = useAiAccess()
  const [turns, setTurns] = useState<Turn[]>([])
  const [text, setText] = useState('')
  const [asking, setAsking] = useState(false)
  const end = useRef<HTMLDivElement>(null)

  // A resposta aparece embaixo: a leitura acompanha
  useEffect(() => {
    if (turns.length) {
      end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [turns])

  async function ask(question: string) {
    if (onText?.(question)) {
      setText('')
      return
    }
    const id = Date.now()
    setTurns((current) => [...current, { id, question }])
    setText('')
    setAsking(true)
    const res = await sendAiChatMessage({
      message: question,
      conversationId: chat.current,
      context: { currentPath: WELCOME_PAGE },
    })
    setAsking(false)
    if ('failed' in res) {
      setTurns((current) => current.filter((turn) => turn.id !== id))
      setText(question)
      if (res.status === 429) setQuotaExceeded(res.quota)
      else refetch()
      toast.error(res.message)
      return
    }
    chat.current = res.conversationId
    setTurns((current) =>
      current.map((turn) =>
        turn.id === id
          ? { ...turn, answer: res.message, actions: res.actions }
          : turn,
      ),
    )
    refetch()
  }

  const thread = turns.length > 0 && (
    <>
      {turns.map(({ id, question, answer, actions }) => (
        <div key={id} className="flex flex-col gap-4">
          <Answer>{question}</Answer>
          {answer === undefined ? (
            <Say>
              <span role="status" className="text-gray-600">
                Pensando...
              </span>
            </Say>
          ) : (
            <Say>
              <AiMarkdown
                content={answer}
                onNavigate={(href) => router.push(href)}
              />
            </Say>
          )}
          {actions?.map((action) => (
            <AiProposalCard
              key={action.id}
              actionId={action.id}
              summary={action.summary}
              onApplied={(_, result) => {
                if (typeof result.quotationId === 'string') {
                  router.push(`/vendas/orcamentos/${result.quotationId}`)
                }
              }}
            />
          ))}
        </div>
      ))}
      <div ref={end} className="scroll-mb-28" />
    </>
  )

  const foot = ai ? (
    <Composer
      value={text}
      onChange={setText}
      onSend={ask}
      busy={asking}
      disabled={disabled}
      maxLength={2000}
      placeholder={placeholder}
    >
      <AiMediaInput
        purpose="chat"
        compact
        disabled={disabled || asking}
        onText={(transcription) => ask(transcription.text)}
      />
    </Composer>
  ) : undefined

  return { thread, foot }
}

'use client'

// O primeiro orçamento (31/12/2026): o pedido colado, falado ou fotografado
// vira o rascunho do assistente, com o Cliente Exemplo quando o pedido não diz
// o cliente. Sem a IA na conta, a pessoa monta na tela de Orçamentos.

import { useState } from 'react'
import { IconMicrophone, IconPhoto } from '@tabler/icons-react'
import { toast } from 'sonner'

import { createAiQuotationDraft } from '@/actions/ai-chat'
import { AiMediaInput } from '@/components/ai/AiMediaInput'
import { AiProposalCard } from '@/components/ai/AiProposalCard'
import { stepInfo } from '@/components/account-setup/steps'
import { Button } from '@/components/ui/button'
import type { IconComponentType } from '@/components/ui/icon'
import { Skeleton } from '@/components/ui/skeleton'
import { useAiAccess } from '@/hooks/useAiAccess'
import { useRouter } from '@/hooks/useRouter'
import type { AiAction } from '@/types/ai-chat'
import { Answer, Composer, DoneLine, Question } from './pieces'
import { QuotationRow } from './QuotationRow'
import { Shell } from './Shell'
import { useWelcome } from './welcome-context'

const MAX_TEXT = 4000

export function QuotationStep() {
  const router = useRouter()
  const { ai, steps, note, finish, skip, skipping, go } = useWelcome()
  const { refetch, setQuotaExceeded } = useAiAccess()

  const [text, setText] = useState('')
  const [order, setOrder] = useState<{
    text: string
    icon?: IconComponentType
  } | null>(null)
  const [action, setAction] = useState<AiAction | null>(null)
  const [drafting, setDrafting] = useState(false)

  const { done, quotation } = steps.quotation

  async function draft(request: string, icon?: IconComponentType) {
    setOrder({ text: request, icon })
    setText('')
    setAction(null)
    setDrafting(true)
    const res = await createAiQuotationDraft({
      text: request.slice(0, MAX_TEXT),
      sampleClient: true,
    })
    setDrafting(false)
    if (!res.success || !res.data) {
      if (res.status === 429) setQuotaExceeded()
      toast.error(res.message)
      // O pedido volta ao campo, para não se perder
      setOrder(null)
      setText(request)
      return
    }
    setAction(res.data)
    refetch()
  }

  const discard = () => {
    setAction(null)
    setOrder(null)
    setText(order?.text ?? '')
  }

  const foot = ai ? (
    <Composer
      value={text}
      onChange={setText}
      onSend={(request) => draft(request)}
      busy={drafting}
      maxLength={MAX_TEXT}
      placeholder="Cole ou escreva o pedido do cliente"
    >
      <AiMediaInput
        purpose="order"
        compact
        disabled={drafting}
        onText={(heard) =>
          draft(heard.text, heard.kind === 'image' ? IconPhoto : IconMicrophone)
        }
      />
    </Composer>
  ) : undefined

  const leave = (
    <Button
      type="button"
      variant="neutralGhost"
      className="max-lg:h-11 max-lg:w-full"
      isLoading={skipping}
      onClick={() => skip('quotation')}
    >
      Pular por agora
    </Button>
  )

  return (
    <Shell
      label="Pergunta 5 de 5"
      current="quotation"
      screen={order ? 'pedido' : 'pergunta'}
      foot={foot}
    >
      {note && <DoneLine>{note}</DoneLine>}
      {done ? (
        <Question
          title="O primeiro orçamento já está pronto."
          text={
            ai
              ? 'Se quiser montar outro, cole o pedido de um cliente.'
              : undefined
          }
        />
      ) : (
        <Question
          title="Vamos fazer o primeiro orçamento?"
          text={
            ai
              ? 'Cole um pedido que um cliente já mandou. Também vale áudio ou foto.'
              : 'Clique em Novo orçamento, escolha o Cliente Exemplo e adicione um produto. Quando você voltar, este passo já aparece pronto.'
          }
        />
      )}
      {order && <Answer icon={order.icon}>{order.text}</Answer>}
      {drafting && (
        <div
          role="status"
          className="space-y-2 rounded-lg border border-brand-200 bg-brand-25 p-3"
        >
          <p className="text-sm font-medium text-brand-700">
            Montando o rascunho
          </p>
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}
      {action && (
        <AiProposalCard
          key={action.id}
          actionId={action.id}
          initial={action}
          // A série de treino é a padrão até a conta começar a valer
          seriesName={steps.live.done ? null : steps.live.series}
          onApplied={() => {
            finish(null)
          }}
          onDiscarded={discard}
        />
      )}
      {!order && done && quotation && <QuotationRow quotation={quotation} />}
      {!order && done && (
        <Button
          type="button"
          className="self-start max-lg:h-11 max-lg:self-stretch"
          onClick={() => go('closing')}
        >
          Continuar
        </Button>
      )}
      {!order && !done && (
        <div className="flex flex-wrap items-center gap-2">
          {!ai && (
            <Button
              type="button"
              className="max-lg:h-11 max-lg:w-full"
              onClick={() => router.push(stepInfo('quotation').path)}
            >
              Abrir Orçamentos
            </Button>
          )}
          {leave}
        </div>
      )}
    </Shell>
  )
}

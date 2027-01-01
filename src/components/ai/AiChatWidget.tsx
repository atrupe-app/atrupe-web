'use client'

// O assistente de IA (área 11): o botão flutuante e a janela do chat. Obedece
// ao plano e à cota (seção 9 do documento de 28/10/2026): sem o assistente
// no plano ou com a chave global desligada, não aparece; com a cota do mês
// estourada, mostra o aviso e não envia. As propostas da IA chegam como
// cartões abaixo da resposta, com Aplicar e Descartar.
//
// Desde 15/12/2026: a resposta vem em Markdown, com links para os
// registros; embaixo, o que foi consultado, a avaliação e o próximo passo
// sugerido. A conversa vazia mostra o resumo do dia, e o botão flutuante, o
// número de avisos de hoje. A pergunta também pode ir por áudio.
//
// Desde 29/12/2026, o aviso que a pessoa ainda não viu abre um balão ao lado
// do botão (AiNoticeBalloon).
//
// Desde 31/12/2026, a configuração inicial da conta aparece aqui: o anel do
// botão com os passos prontos, o balão do próximo e a lista dos seis, na
// conversa "Boas-vindas". Sem a IA na conta, o botão leva só à lista.

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { usePathname } from 'next/navigation'
import { useRouter } from '@/hooks/useRouter'
import {
  IconMessages as Messages,
  IconRobot as Bot,
  IconMessage as MessageSquare,
  IconPlus as Plus,
  IconSend as Send,
  IconTrash as Trash2,
} from '@tabler/icons-react'
import { Icon } from '@/components/ui/icon'
import { toast } from 'sonner'

import {
  SetupBalloon,
  SetupList,
  SetupRing,
} from '@/components/account-setup/SetupGuide'
import { isSetupRunning, welcomePath } from '@/components/account-setup/steps'
import {
  deleteAiConversation,
  getAiConversations,
  getAiMessages,
  sendAiChatMessage,
} from '@/actions/ai-chat'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { HOME_PAGE, WELCOME_PAGE } from '@/config/routes'
import { cn } from '@/lib/utils'
import type {
  AiMessage,
  AiConversation,
  AiActionSummary,
  AiFeedbackValue,
} from '@/types/ai-chat'
import { AiProposalCard } from './AiProposalCard'
import { AiMarkdown } from './AiMarkdown'
import { AiAnswerFooter } from './AiAnswerFooter'
import { AiMediaInput } from './AiMediaInput'
import { AiNoticeBalloon } from './AiNoticeBalloon'
import { AiStartPanel, SuggestionChip } from './AiStartPanel'
import { useAccountSetup } from '@/hooks/useAccountSetup'
import { useAiAccess, quotaText } from '@/hooks/useAiAccess'
import { useAiDailySummary } from '@/hooks/useAiDailySummary'
import { useAiNotices } from '@/hooks/useAiNotices'
import { useAiChat, type AiChatContext } from '@/store/useAiChat'
import { useQueryClient } from '@tanstack/react-query'

type LocalMessage = AiMessage & {
  pending?: boolean
  // As propostas desta resposta (o histórico traz o id na ferramenta)
  actions?: AiActionSummary[]
  // O próximo passo sugerido e a avaliação da pessoa
  suggestions?: string[]
  feedback?: AiFeedbackValue | null
}

// Depois disto, o "Pensando..." avisa que a consulta ainda está rodando
const SLOW_ANSWER_MS = 8000

// As propostas de uma mensagem guardada: o id vem na ferramenta que propôs
const actionsOf = (message: AiMessage): AiActionSummary[] =>
  (message.toolCalls || [])
    .filter((tool) => tool.actionId)
    .map((tool) => ({
      id: tool.actionId as string,
      type: 'QUOTATION_DRAFT',
      summary: '',
    }))

// A mensagem guardada como a tela usa: propostas, sugestões e avaliação
const fromHistory = (message: AiMessage): LocalMessage => {
  const suggestions = message.metadata?.suggestions
  return {
    ...message,
    actions: actionsOf(message),
    suggestions: Array.isArray(suggestions) ? suggestions : [],
    feedback: message.metadata?.feedback?.value ?? null,
  }
}

// O conteúdo rolável do Radix é uma tabela, que cresce com o texto mais
// longo: em bloco, o título é cortado com reticências e nada sai da janela
const SCROLL_BLOCK = '[&>[data-radix-scroll-area-viewport]>div]:!block'

const isLocal = (id: string) => id.startsWith('local-')

export function AiChatWidget() {
  const pathname = usePathname()
  const router = useRouter()
  const queryClient = useQueryClient()
  const { access, visible, exceeded, refetch, setQuotaExceeded } = useAiAccess()
  const daily = useAiDailySummary(visible)
  const { mark } = useAiNotices()
  const { setup, refresh: refreshSetup } = useAccountSetup()
  const [open, setOpen] = useState(false)
  // A configuração inicial em andamento: o anel, o balão e a lista
  const guide = isSetupRunning(setup)
  // A que a pessoa já encerrou só traz os passos quando a janela abre
  const { setup: closedSetup } = useAccountSetup({
    full: true,
    enabled: open && !!setup?.closed,
  })
  const progress = setup?.steps ? setup : closedSetup
  // A conversa "Boas-vindas", com os passos, no lugar do chat
  const [guideOpen, setGuideOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [slow, setSlow] = useState(false)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [message, setMessage] = useState('')
  const [conversationId, setConversationId] = useState<string>()
  const [conversations, setConversations] = useState<AiConversation[]>([])
  const [messages, setMessages] = useState<LocalMessage[]>([])
  // No celular, a lista de conversas toma o lugar do chat
  const [listOpen, setListOpen] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  const activeConversation = useMemo(
    () => conversations.find((item) => item.id === conversationId),
    [conversationId, conversations],
  )

  const loadConversations = useCallback(async () => {
    try {
      const data = await getAiConversations()
      setConversations(data)
    } catch {
      await refetch()
      toast.error('Não foi possível carregar as conversas.')
    }
  }, [refetch])

  useEffect(() => {
    if (!open || !visible) return
    loadConversations()
    refetch()
  }, [loadConversations, open, visible, refetch])

  // O que a pessoa fez na tela de onde veio pode ter terminado um passo
  useEffect(() => {
    if (guide) refreshSetup()
  }, [pathname, guide, refreshSetup])

  // Rola só a conversa: o scrollIntoView rolava também a janela, e sobrava
  // uma faixa branca embaixo. A conversa vazia começa do topo
  useEffect(() => {
    if (!messages.length) return
    const viewport = bottomRef.current?.closest(
      '[data-radix-scroll-area-viewport]',
    )
    viewport?.scrollTo({ top: viewport.scrollHeight, behavior: 'smooth' })
  }, [messages, loading])

  useEffect(() => {
    if (!loading) {
      setSlow(false)
      return
    }
    const timer = window.setTimeout(() => setSlow(true), SLOW_ANSWER_MS)
    return () => window.clearTimeout(timer)
  }, [loading])

  // Com a lista de avisos na tela, o que era novo passa a visto
  const fresh = useMemo(
    () => (daily.data?.items || []).filter((item) => item.isNew),
    [daily.data],
  )
  const listShown = open && !guideOpen && !messages.length && !loadingMessages
  useEffect(() => {
    if (listShown && fresh.length) mark('seen', fresh)
  }, [listShown, fresh, mark])

  // O link de uma resposta ou do resumo do dia: fecha a janela e abre a tela
  const openPath = (href: string) => {
    setOpen(false)
    router.push(href)
  }

  async function selectConversation(id: string) {
    setConversationId(id)
    setGuideOpen(false)
    setListOpen(false)
    setLoadingMessages(true)
    try {
      const data = await getAiMessages(id)
      setMessages(data.map(fromHistory))
    } catch {
      await refetch()
      toast.error('Não foi possível carregar esta conversa.')
    } finally {
      setLoadingMessages(false)
    }
  }

  function startNewConversation() {
    setConversationId(undefined)
    setMessages([])
    setMessage('')
    setGuideOpen(false)
    setListOpen(false)
  }

  // A pergunta feita a partir dos passos começa uma conversa nova
  function openGuide() {
    startNewConversation()
    setGuideOpen(true)
    setOpen(true)
  }

  async function removeConversation(id: string) {
    try {
      await deleteAiConversation(id)
      if (conversationId === id) startNewConversation()
      setConversations((current) => current.filter((item) => item.id !== id))
    } catch {
      await refetch()
      toast.error('Não foi possível excluir a conversa.')
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await send(message.trim(), { currentPath: pathname })
  }

  // Envia a mensagem com o contexto da tela; os botões de contexto passam o
  // que a tela tem aberto (produto, item, lançamento)
  async function send(text: string, context: AiChatContext) {
    if (!text || loading || exceeded) return

    const userMessage: LocalMessage = {
      id: `local-user-${Date.now()}`,
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
      pending: true,
    }

    setMessages((current) => [...current, userMessage])
    setMessage('')
    setGuideOpen(false)
    setLoading(true)

    const response = await sendAiChatMessage({
      message: text,
      conversationId,
      context: { currentPath: pathname, ...context },
    })
    setLoading(false)

    if ('failed' in response) {
      setMessages((current) =>
        current.filter((item) => item.id !== userMessage.id),
      )
      setMessage(text)
      // A cota do mês estourou (429): o aviso fica na janela
      if (response.status === 429) setQuotaExceeded(response.quota)
      else await refetch()
      toast.error(response.message)
      return
    }

    setConversationId(response.conversationId)
    setMessages((current) => [
      ...current.map((item) =>
        item.id === userMessage.id ? { ...item, pending: false } : item,
      ),
      {
        id: response.messageId || `local-assistant-${Date.now()}`,
        role: 'assistant',
        content: response.message,
        toolCalls: response.toolCalls || [],
        actions: response.actions || [],
        suggestions: response.suggestions || [],
        feedback: null,
        createdAt: new Date().toISOString(),
      },
    ])
    await loadConversations()
    refetch()
  }

  const ask = (text: string) => send(text, { currentPath: pathname })

  // A pergunta por áudio vai assim que a gravação termina, junto do que já
  // estava digitado. Se nesse meio tempo a pessoa trocou de conversa ou já
  // enviou outra pergunta, o texto fica no campo, para não se perder
  const receiveAudio = (text: string, recordedIn?: string) => {
    const typed = message.trim()
    const full = typed ? `${typed} ${text}` : text
    if (loading || exceeded || recordedIn !== conversationId) {
      setMessage(full)
      return
    }
    send(full, { currentPath: pathname })
  }
  // A transcrição demora: na volta vale o estado da tela de agora, e não o
  // de quando a gravação parou
  const latestAudio = useRef(receiveAudio)
  useEffect(() => {
    latestAudio.current = receiveAudio
  })

  // O pedido de um botão de contexto: abre o chat numa conversa nova e
  // envia na hora
  const request = useAiChat((state) => state.request)
  const clearRequest = useAiChat((state) => state.clear)
  useEffect(() => {
    if (!request || !visible) return
    clearRequest()
    setOpen(true)
    setConversationId(undefined)
    setMessages([])
    setMessage('')
    send(request.message, { currentPath: pathname, ...request.context })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request, visible])

  // A conversa de boas-vindas já é com o assistente
  if (pathname === WELCOME_PAGE || (!visible && !guide)) return null

  const quota = quotaText(access.quota)
  const attention = daily.data?.attention || 0
  const shown = messages.filter(
    (item) => item.role === 'user' || item.role === 'assistant',
  )
  // A pergunta de cada resposta (para o suporte) e a última resposta (a
  // que mostra o próximo passo)
  const questions: (string | undefined)[] = []
  let lastAssistant = -1
  let lastQuestion: string | undefined
  shown.forEach((item, index) => {
    if (item.role === 'user') {
      lastQuestion = item.content
      return
    }
    questions[index] = lastQuestion
    lastAssistant = index
  })
  const steps = progress?.steps && (
    <SetupList
      setup={progress}
      steps={progress.steps}
      ai={access.enabled}
      onOpen={openPath}
    />
  )

  return (
    <>
      <span className="relative inline-flex">
        {!open && fresh.length > 0 && (
          <AiNoticeBalloon
            items={fresh}
            onOpen={() => {
              startNewConversation()
              setOpen(true)
            }}
            onClose={() => mark('seen', fresh)}
          />
        )}
        {/* No painel, o cartão já diz o próximo passo */}
        {!open &&
          !fresh.length &&
          guide &&
          setup?.next &&
          pathname !== HOME_PAGE && (
            <SetupBalloon
              key={setup.next}
              setup={setup}
              next={setup.next}
              onStart={() => router.push(welcomePath(setup.next ?? undefined))}
              onList={openGuide}
            />
          )}
        <Button
          type="button"
          size="iconLg"
          rounded="full"
          // A posição fica no layout, que empilha este botão com o do suporte.
          className="shadow-xl"
          // Sem uma conversa em curso, os passos que faltam vêm primeiro
          onClick={() => {
            if (guide && !conversationId && !message) setGuideOpen(true)
            setOpen(true)
          }}
          aria-label={
            attention
              ? `Abrir assistente IA: ${attention} ${attention === 1 ? 'aviso' : 'avisos'} para hoje`
              : 'Abrir assistente IA'
          }
        >
          <Icon icon={Bot} size="lg" />
        </Button>
        {guide && setup && <SetupRing done={setup.done} total={setup.total} />}
        {attention > 0 && (
          <span
            className={cn(
              'pointer-events-none absolute -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-error-600 px-1 text-xs font-semibold text-white ring-2 ring-white',
              // À direita fica o número dos passos
              guide ? '-left-1' : '-right-1',
            )}
            aria-hidden="true"
          >
            {attention > 9 ? '9+' : attention}
          </span>
        )}
      </span>

      {/* Sem a IA na conta, só os passos */}
      <Dialog open={open && !visible} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[82vh] max-w-2xl flex-col gap-0 overflow-hidden p-0">
          <DialogHeader className="shrink-0 px-5 py-4">
            <DialogTitle>Boas-vindas</DialogTitle>
            <DialogDescription>
              Os seis passos para deixar a sua conta pronta.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 overflow-y-auto bg-gray-50 p-5 max-sm:p-3">
            {steps}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={open && visible} onOpenChange={setOpen}>
        <DialogContent className="flex h-[82vh] max-w-5xl flex-col gap-0 overflow-hidden p-0 max-sm:h-[100dvh] max-sm:overflow-hidden">
          <DialogHeader className="shrink-0 px-5 py-4">
            <DialogTitle>Assistente IA</DialogTitle>
            <DialogDescription>
              Consulte a operação, os relatórios e o uso do sistema. O que ele
              propõe, você confere e aplica.
              {quota && <span className="block text-xs">{quota}</span>}
            </DialogDescription>
          </DialogHeader>

          <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] bg-white md:grid-cols-[260px_minmax(0,1fr)]">
            <aside
              className={cn(
                'min-h-0 flex-col border-r border-gray-200 bg-gray-50',
                listOpen ? 'flex' : 'hidden md:flex',
              )}
            >
              <div className="p-3 border-b border-gray-200">
                <Button
                  type="button"
                  variant="secondaryOutline"
                  className="w-full justify-start"
                  LeftIcon={Plus}
                  onClick={startNewConversation}
                >
                  Nova conversa
                </Button>
              </div>
              <ScrollArea className={cn('min-h-0 flex-1', SCROLL_BLOCK)}>
                <div className="p-2 space-y-1">
                  {progress?.steps && (
                    <button
                      type="button"
                      aria-current={guideOpen || undefined}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-gray-700 hover:bg-gray-100',
                        guideOpen && 'bg-brand-50',
                      )}
                      onClick={openGuide}
                    >
                      <Icon
                        icon={MessageSquare}
                        size="sm"
                        className="shrink-0 text-gray-500"
                      />
                      Boas-vindas
                    </button>
                  )}
                  {conversations.map((item) => (
                    <div
                      key={item.id}
                      className={cn(
                        'flex items-center gap-1 rounded-md',
                        item.id === conversationId && 'bg-brand-50',
                      )}
                    >
                      <button
                        type="button"
                        className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-gray-700 hover:bg-gray-100"
                        onClick={() => selectConversation(item.id)}
                      >
                        <Icon
                          icon={MessageSquare}
                          size="sm"
                          className="shrink-0 text-gray-500"
                        />
                        <span className="truncate" title={item.title}>
                          {item.title}
                        </span>
                      </button>
                      <Button
                        type="button"
                        variant="neutralGhost"
                        size="iconSm"
                        className="mr-1 text-gray-500"
                        onClick={() => removeConversation(item.id)}
                        aria-label="Excluir conversa"
                      >
                        <Icon icon={Trash2} size="sm" />
                      </Button>
                    </div>
                  ))}
                  {!conversations.length && !progress?.steps && (
                    <p className="px-2 py-3 text-xs text-gray-500">
                      Nenhuma conversa ainda.
                    </p>
                  )}
                </div>
              </ScrollArea>
            </aside>

            <section
              className={cn(
                'flex min-h-0 min-w-0 flex-col',
                listOpen && 'max-md:hidden',
              )}
            >
              <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-3">
                <Button
                  type="button"
                  variant="neutralGhost"
                  size="iconSm"
                  className="md:hidden"
                  onClick={() => setListOpen(true)}
                  aria-label="Ver as conversas"
                >
                  <Icon icon={Messages} size="sm" />
                </Button>
                <p className="min-w-0 flex-1 truncate text-sm font-semibold text-gray-800">
                  {guideOpen
                    ? 'Boas-vindas'
                    : activeConversation?.title || 'Nova conversa'}
                </p>
                <Button
                  type="button"
                  variant="neutralGhost"
                  size="iconSm"
                  className="md:hidden"
                  onClick={startNewConversation}
                  aria-label="Nova conversa"
                >
                  <Icon icon={Plus} size="sm" />
                </Button>
              </div>

              <ScrollArea
                className={cn('min-h-0 flex-1 bg-gray-50', SCROLL_BLOCK)}
              >
                <div className="space-y-4 p-5 max-sm:p-3">
                  {guideOpen && steps ? (
                    steps
                  ) : loadingMessages ? (
                    // Esqueleto no formato da conversa
                    <div className="space-y-4" aria-label="Carregando">
                      <Skeleton className="ml-auto h-10 w-2/3 rounded-2xl" />
                      <Skeleton className="h-16 w-3/4 rounded-2xl" />
                      <Skeleton className="ml-auto h-10 w-1/2 rounded-2xl" />
                    </div>
                  ) : shown.length ? (
                    shown.map((item, index) => {
                      const suggestions =
                        index === lastAssistant && !loading && !exceeded
                          ? item.suggestions || []
                          : []
                      return (
                        <div
                          key={item.id}
                          className={cn(
                            'flex flex-col gap-2',
                            item.role === 'user' ? 'items-end' : 'items-start',
                          )}
                        >
                          <div
                            className={cn(
                              'max-w-[78%] rounded-lg px-4 py-3 text-sm leading-6 shadow-sm max-sm:max-w-[92%]',
                              item.role === 'user'
                                ? 'bg-brand-600 text-white'
                                : 'bg-white text-gray-800 border border-gray-200',
                              item.pending && 'opacity-70',
                            )}
                          >
                            {item.role === 'assistant' ? (
                              <AiMarkdown
                                content={item.content}
                                onNavigate={openPath}
                              />
                            ) : (
                              <p className="whitespace-pre-wrap">
                                {item.content}
                              </p>
                            )}
                          </div>
                          {item.role === 'assistant' && (
                            <AiAnswerFooter
                              messageId={isLocal(item.id) ? undefined : item.id}
                              content={item.content}
                              toolCalls={item.toolCalls}
                              feedback={item.feedback}
                              question={questions[index]}
                            />
                          )}
                          {/* O cartão de cada proposta desta resposta */}
                          {item.actions?.map((action) => (
                            <div key={action.id} className="w-full max-w-[92%]">
                              <AiProposalCard
                                actionId={action.id}
                                summary={action.summary}
                                onApplied={(_applied, result) => {
                                  queryClient.invalidateQueries()
                                  if (typeof result.quotationId === 'string') {
                                    openPath(
                                      `/vendas/orcamentos/${result.quotationId}`,
                                    )
                                  }
                                }}
                              />
                            </div>
                          ))}
                          {/* O próximo passo, só na última resposta */}
                          {suggestions.length > 0 && (
                            <div className="flex max-w-[92%] flex-wrap gap-2">
                              {suggestions.map((suggestion) => (
                                <SuggestionChip
                                  key={suggestion}
                                  text={suggestion}
                                  onClick={() => ask(suggestion)}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    })
                  ) : (
                    <AiStartPanel
                      pathname={pathname}
                      daily={daily.data}
                      dailyLoading={daily.isLoading}
                      disabled={exceeded}
                      onAsk={ask}
                      onOpen={openPath}
                    />
                  )}
                  {loading && (
                    <div className="flex justify-start">
                      <div
                        className="rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm text-gray-500 shadow-sm"
                        role="status"
                      >
                        {slow
                          ? 'Ainda trabalhando na resposta...'
                          : 'Pensando...'}
                      </div>
                    </div>
                  )}
                  <div ref={bottomRef} />
                </div>
              </ScrollArea>

              <form
                onSubmit={handleSubmit}
                className="border-t border-gray-200 bg-white p-4 max-sm:p-3"
              >
                {exceeded && (
                  <p className="mb-3 rounded-lg bg-warning-50 px-4 py-2 text-sm text-warning-700">
                    Sua empresa usou as mensagens do assistente deste mês.
                    {access.quota &&
                      ` A cota renova em ${new Date(access.quota.renewsAt).toLocaleDateString('pt-BR')}.`}
                  </p>
                )}
                <div className="flex items-end gap-2">
                  <Textarea
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder={
                      exceeded ? 'Cota do mês esgotada' : 'Digite sua pergunta'
                    }
                    disabled={exceeded}
                    className="min-h-11 max-h-32 resize-none bg-white"
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault()
                        event.currentTarget.form?.requestSubmit()
                      }
                    }}
                  />
                  <AiMediaInput
                    purpose="chat"
                    compact
                    disabled={exceeded || loading}
                    onText={({ text }) =>
                      latestAudio.current(text, conversationId)
                    }
                  />
                  <Button
                    type="submit"
                    size="iconMd"
                    isLoading={loading}
                    disabled={!message.trim() || exceeded}
                    aria-label="Enviar mensagem"
                  >
                    <Icon icon={Send} size="md" />
                  </Button>
                </div>
              </form>
            </section>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

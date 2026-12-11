'use client'

// A caixa de aviso com aceite (04/12/2026): quando uma atualização pede o
// aceite do administrador, ela abre ao entrar no sistema, em qualquer tela,
// com cara de novidade, não de contrato (Maicol, 04/12): um cabeçalho de
// destaque, as novidades como cartões de benefício (o recurso e o que ele
// traz) e, só no fim, os termos do contrato que entram, com "Estou de
// acordo". Quem não quer fecha a janela e continua no endereço de sempre;
// ela volta na próxima entrada, até aceitar. O aceite é da empresa: um
// administrador aceita e vale para todos. Com a entrada no beta, a empresa
// muda de endereço na hora, e quem aceitou vai direto ao login do beta. Os
// textos falam de "o beta" e de "o endereço de sempre", nunca de "versão
// nova" (pedido do usuário em 03/12/2026).
//
// No beta a caixa é obrigatória (pedido do usuário em 11/12/2026): quem já
// usava o Atrupe aceita a atualização, e a conta nova assina o contrato
// inteiro. Ela não fecha; quem não quer agora sai.

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  IconCircleCheck,
  IconArrowUpRight,
  IconFileText,
  IconRocket,
  IconSparkles,
  IconTrendingUp,
  IconX,
} from '@tabler/icons-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FeaturedIcon } from '@/components/ui/featured-icon'
import { ICON_SIZE } from '@/components/ui/icon'
import { formatToLocaleDate } from '@/lib/formatDate'
import {
  BETA_APP_URL,
  IS_BETA_APP,
  UPDATE_GUIDE_URL,
  hostOf,
} from '@/config/channels'
import {
  RELEASE_LIST_KEY,
  RELEASE_PENDING_KEY,
  RELEASE_SUMMARY_KEY,
  acceptRelease,
  usePendingRelease,
  type ReleaseItemKind,
} from '@/hooks/queries/useReleaseNotes'

// Fechada nesta entrada: não volta até a próxima (o prefixo é o dos guardados
// da aba, apagados no logout; a aba nova é uma entrada nova)
const CLOSED_KEY = 'atrupe:guardado:aceite-fechado'

const closedNow = (id: string) => {
  try {
    return sessionStorage.getItem(CLOSED_KEY) === id
  } catch {
    return false
  }
}

/** O ícone e o tom de cada tipo de novidade, no cartão de benefício. */
const KIND_ICON: Record<
  ReleaseItemKind,
  { Icon: typeof IconSparkles; tone: 'brand' | 'success' | 'info' }
> = {
  NEW: { Icon: IconSparkles, tone: 'brand' },
  IMPROVEMENT: { Icon: IconTrendingUp, tone: 'success' },
  FIX: { Icon: IconCircleCheck, tone: 'info' },
}

export function ReleaseAcceptanceGate() {
  const { data: session } = useSession()
  const queryClient = useQueryClient()
  const isAdmin = !!session?.user?.isAdmin && !session?.user?.isSystemAdmin
  const { data: pending } = usePendingRelease(isAdmin)
  const [closedId, setClosedId] = useState<string | null>(null)
  const [agreed, setAgreed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [contractOpen, setContractOpen] = useState(false)

  if (!pending) return null

  const fullContract = !!pending.fullContract
  const mandatory = IS_BETA_APP || fullContract
  const closed = closedId === pending.id || closedNow(pending.id)
  if (closed && !mandatory) return null

  const contract = pending.contract
  const clauses = (pending.contractSummary ?? '')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
  const items = pending.items ?? []
  // No endereço do beta a empresa já está lá (o Super Admin a ligou): o
  // aceite vale para o contrato e as novidades, sem trocar de endereço
  const entersBeta = !!pending.movesToNewVersion && !IS_BETA_APP

  const close = () => {
    try {
      sessionStorage.setItem(CLOSED_KEY, pending.id)
    } catch {
      // Sem sessionStorage, a caixa só não volta nesta página
    }
    setClosedId(pending.id)
  }

  const accept = async () => {
    setSaving(true)
    const res = await acceptRelease(pending.id)
    setSaving(false)
    if (!res.success) {
      toast.error(res.message || 'Não deu para registrar o aceite.')
      return
    }
    const moved = !!(res.data as { moved?: boolean } | undefined)?.moved
    if (moved && entersBeta) {
      // A empresa já está no beta: a sessão daqui sai e quem aceitou vai
      // direto ao login do beta, com o mesmo usuário e senha
      toast.success('Aceito. Agora sua empresa está no beta do Atrupe.')
      window.location.assign('/logout?versao=beta&aceite=1')
      return
    }
    if (entersBeta) {
      // O aceite ficou gravado, mas a empresa não entrou no beta (a API
      // registra o motivo); o suporte a liga pelo Super Admin
      toast.warning(
        'Aceite registrado. A entrada no beta não foi concluída agora: fale com o suporte para concluir.',
      )
    } else {
      toast.success(fullContract ? 'Contrato assinado' : 'Atualização aceita')
    }
    queryClient.setQueryData(RELEASE_PENDING_KEY, null)
    queryClient.invalidateQueries({ queryKey: RELEASE_SUMMARY_KEY })
    queryClient.invalidateQueries({ queryKey: RELEASE_LIST_KEY })
  }

  return (
    <>
      <Dialog open onOpenChange={(next) => !next && !mandatory && close()}>
        <DialogContent
          closeButton={false}
          className="flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-[800px]"
        >
          {/* O cabeçalho de destaque: a novidade, não o contrato */}
          <DialogHeader className="relative shrink-0 space-y-0 overflow-visible border-0 bg-gradient-to-br from-brand-500 to-brand-700 px-8 pb-7 pt-8 text-left text-white">
            {!mandatory && (
              <button
                type="button"
                aria-label={
                  entersBeta
                    ? 'Fechar e continuar no endereço de sempre'
                    : 'Fechar'
                }
                onClick={close}
                className="absolute right-4 top-4 inline-flex size-9 items-center justify-center rounded-md text-white/80 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <IconX size={ICON_SIZE.md} aria-hidden />
              </button>
            )}
            <p className="type-eyebrow mb-3 inline-flex w-fit items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-white">
              {fullContract ? (
                <>
                  <IconFileText size={ICON_SIZE.sm} aria-hidden />
                  Contrato
                </>
              ) : (
                <>
                  <IconRocket size={ICON_SIZE.sm} aria-hidden />
                  Novidades do Atrupe
                </>
              )}
            </p>
            <DialogTitle className="text-2xl font-semibold leading-tight text-white">
              {pending.title}
            </DialogTitle>
            <DialogDescription className="mt-2 max-w-[60ch] text-base text-white">
              {pending.summary}
            </DialogDescription>
            {!fullContract && (
              <p className="mt-3 text-sm text-white">
                {[
                  pending.version,
                  formatToLocaleDate(pending.publishedAt ?? undefined),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </DialogHeader>

          <DialogBody className="min-h-0 flex-1 space-y-6 overflow-y-auto px-8 py-6">
            {items.length > 0 && (
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="type-eyebrow text-gray-600">
                    O que você ganha
                  </h3>
                  {/* O guia da atualização, tela por tela, antes e agora
                      (Maicol, 07/12/2026): para o administrador ver tudo o
                      que muda antes de decidir */}
                  {pending.movesToNewVersion && (
                    <a
                      href={UPDATE_GUIDE_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 underline-offset-2 hover:underline"
                    >
                      Ver o guia completo da atualização
                      <IconArrowUpRight size={ICON_SIZE.sm} aria-hidden />
                    </a>
                  )}
                </div>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {items.map((item, index) => {
                    const { Icon, tone } = KIND_ICON[item.kind] ?? KIND_ICON.NEW
                    return (
                      <li
                        key={index}
                        className="flex gap-3 rounded-xl border border-gray-200 bg-white p-4"
                      >
                        <FeaturedIcon Icon={Icon} tone={tone} size="sm" />
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-semibold text-gray-900">
                            {item.title || item.text}
                          </p>
                          {item.title ? (
                            <p className="text-sm text-gray-700">{item.text}</p>
                          ) : null}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}

            {entersBeta && (
              <p className="rounded-xl bg-brand-50 p-4 text-sm text-gray-800">
                Ao aceitar, sua empresa entra no beta do Atrupe na hora e já usa
                os novos recursos e melhorias: todos os usuários dela passam a
                entrar pelo endereço do beta,{' '}
                <span className="font-semibold">{hostOf(BETA_APP_URL)}</span>,
                com o mesmo usuário e senha e os mesmos dados. Se preferir
                continuar no endereço de sempre por enquanto, feche esta janela;
                ela volta na próxima entrada.
              </p>
            )}

            {contract && fullContract && (
              <section className="space-y-3">
                <h3 className="text-base font-semibold text-gray-900">
                  {contract.name}
                </h3>
                <div
                  className="prose prose-sm max-w-none text-gray-700"
                  // O texto vem do banco da Atrupe, gravado pela migração
                  dangerouslySetInnerHTML={{ __html: contract.html }}
                />
              </section>
            )}

            {contract && !fullContract && (
              <section className="space-y-2 border-t border-gray-200 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <IconFileText size={ICON_SIZE.sm} aria-hidden />
                    Termos do contrato que passam a valer com o aceite
                  </h3>
                  <button
                    type="button"
                    className="text-sm font-medium text-brand-600 underline-offset-2 hover:underline"
                    onClick={() => setContractOpen(true)}
                  >
                    {`Ler o contrato completo (${contract.name})`}
                  </button>
                </div>
                {clauses.length > 0 ? (
                  <ul className="space-y-1.5 text-sm text-gray-600">
                    {clauses.map((line, index) => (
                      <li key={index}>{line}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-600">
                    Leia o contrato completo antes de aceitar.
                  </p>
                )}
              </section>
            )}
          </DialogBody>

          <div className="flex flex-col gap-4 border-t border-gray-200 bg-gray-50 px-8 py-5 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex items-start gap-3 text-sm text-gray-800">
              <Checkbox
                checked={agreed}
                onCheckedChange={(checked) => setAgreed(checked === true)}
                className="mt-0.5"
              />
              <span>
                {contract && fullContract
                  ? `Li e assino, em nome da empresa, o ${contract.name}.`
                  : entersBeta
                    ? contract
                      ? `Estou de acordo, em nome da empresa, com a entrada no beta e com o ${contract.name}.`
                      : 'Estou de acordo, em nome da empresa, com a entrada no beta.'
                    : contract
                      ? `Estou de acordo, em nome da empresa, com esta atualização e com o ${contract.name}.`
                      : 'Estou de acordo, em nome da empresa, com esta atualização.'}
              </span>
            </label>
            <div className="flex shrink-0 items-center justify-end gap-3">
              {mandatory && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={saving}
                  onClick={() => window.location.assign('/logout')}
                >
                  Sair
                </Button>
              )}
              <Button
                type="button"
                disabled={!agreed}
                isLoading={saving}
                onClick={accept}
              >
                {fullContract
                  ? 'Assinar contrato'
                  : entersBeta
                    ? 'Aceitar e entrar no beta'
                    : 'Aceitar atualização'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {contract && (
        <Dialog open={contractOpen} onOpenChange={setContractOpen}>
          <DialogContent className="flex max-h-[90vh] max-w-4xl flex-col">
            <DialogHeader>
              <DialogTitle>{contract.name}</DialogTitle>
            </DialogHeader>
            <DialogBody className="overflow-y-auto">
              <div
                className="prose prose-sm max-w-none text-gray-700"
                // O texto vem do banco da Atrupe, gravado pela migração
                dangerouslySetInnerHTML={{ __html: contract.html }}
              />
            </DialogBody>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}

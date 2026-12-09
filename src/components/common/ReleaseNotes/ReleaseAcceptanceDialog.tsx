'use client'

// A caixa de aceite no desenho do Maicol (09/12/2026): o cabeçalho escuro
// "O Atrupe evoluiu.", os cartões do que a empresa ganha com a miniatura de
// cada recurso, os termos do contrato que entram e, no pé, o "Estou de
// acordo" com o botão "Aceitar atualização". Tudo vem da novidade gravada
// pelo Super Admin; o desenho só arruma. No celular, ela sobe do pé da tela.

import { useRef, useState } from 'react'
import Image from 'next/image'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import {
  IconArrowUpRight,
  IconCheck,
  IconInfoCircle,
  IconLoader2,
  IconSparkles,
  IconX,
} from '@tabler/icons-react'

import logo from '@public/logo/logo.png'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogPortal,
  DialogTitle,
} from '@/components/ui/dialog'
import { BETA_APP_URL, UPDATE_GUIDE_URL, hostOf } from '@/config/channels'
import type { PendingRelease } from '@/hooks/queries/useReleaseNotes'
import { archivo } from '@/lib/fonts'
import { cn } from '@/lib/utils'

import { ReleaseMiniature } from './ReleaseMiniatures'

// O fundo do cabeçalho: o escuro da marca com o brilho laranja vindo de cima
const HERO_BACKGROUND = {
  backgroundColor: '#1b1818',
  backgroundImage: [
    'radial-gradient(55% 125% at 100% 0, #ef41239e 0%, #ef41234d 38%, #ef412314 72%, #0000 100%)',
    'radial-gradient(40% 90% at 78% 120%, #ef412342 0%, #ef412314 60%, #0000 100%)',
    'radial-gradient(35% 80% at 0 0, #ef41231a 0%, #0000 100%)',
  ].join(', '),
}

/** "8 de dezembro de 2026", no horário de Brasília. */
function longDate(iso?: string | null) {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  }).format(date)
}

type Clause = { number: string | null; text: string }

/**
 * O resumo do contrato vem uma cláusula por linha, "5.11 e 5.11.1: texto". O
 * número vai para a coluna da esquerda; a linha sem número ocupa as duas.
 */
function parseClauses(summary?: string | null): Clause[] {
  return (summary ?? '')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const at = line.indexOf(': ')
      if (at <= 0 || at > 24) return { number: null, text: line }
      const text = line.slice(at + 2).trim()
      return {
        number: line.slice(0, at),
        text: text.charAt(0).toUpperCase() + text.slice(1),
      }
    })
}

export function ReleaseAcceptanceDialog({
  pending,
  open,
  entersBeta,
  saving,
  onClose,
  onAccept,
}: {
  pending: PendingRelease
  open: boolean
  /** Ao aceitar, a empresa entra no beta e muda de endereço */
  entersBeta: boolean
  saving: boolean
  onClose: () => void
  onAccept: () => void
}) {
  const [agreed, setAgreed] = useState(false)
  const [contractOpen, setContractOpen] = useState(false)
  // O botão de fechar fica claro sobre o cabeçalho e branco depois dele
  const [overHeader, setOverHeader] = useState(true)
  const headerRef = useRef<HTMLElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)

  const contract = pending.contract
  const clauses = parseClauses(pending.contractSummary)
  const items = pending.items ?? []
  // Os dois primeiros recursos em destaque, os outros em três colunas
  const featured = items.length > 4 ? items.slice(0, 2) : items
  const others = items.length > 4 ? items.slice(2) : []

  const title = pending.title.trim()
  const titleEndsWithDot = title.endsWith('.')
  const date = longDate(pending.publishedAt)
  const agreeText = contract
    ? `Estou de acordo, em nome da empresa, com esta atualização e com o ${contract.name}.`
    : 'Estou de acordo, em nome da empresa, com esta atualização.'

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
        <DialogPortal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#161616]/45 backdrop-blur-[3px] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
          <DialogPrimitive.Content
            ref={contentRef}
            tabIndex={-1}
            onOpenAutoFocus={(event) => {
              // O foco vai para a caixa, não para o botão de fechar; ela
              // reabre no topo, com o botão claro sobre o cabeçalho
              event.preventDefault()
              setOverHeader(true)
              contentRef.current?.focus()
            }}
            className={cn(
              archivo.className,
              'fixed z-50 flex flex-col overflow-hidden bg-white text-[#242424] shadow-[0_32px_64px_-16px_rgb(16_24_40/0.3),0_0_0_1px_rgb(16_24_40/0.06)] focus:outline-none',
              'inset-x-0 bottom-0 max-h-[92dvh] w-full rounded-t-2xl',
              'sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:max-h-[min(900px,calc(100dvh-48px))] sm:w-[min(900px,calc(100vw-32px))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl',
              'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0',
              'max-sm:data-[state=open]:slide-in-from-bottom-8 sm:data-[state=open]:zoom-in-95 sm:data-[state=open]:slide-in-from-left-1/2 sm:data-[state=open]:slide-in-from-top-[48%]',
            )}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label={
                entersBeta
                  ? 'Fechar e continuar no endereço de sempre'
                  : 'Fechar'
              }
              className={cn(
                'absolute right-3 top-4 z-10 grid size-9 place-items-center rounded-full ring-1 backdrop-blur-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6361b] sm:right-5 sm:top-5',
                overHeader
                  ? 'bg-white/10 text-white/80 ring-white/15 hover:bg-white/20 hover:text-white'
                  : 'bg-white/90 text-[#707070] shadow-sm ring-[#161616]/5 hover:bg-white hover:text-[#242424]',
              )}
            >
              <IconX size={20} stroke={1.75} />
            </button>

            <div
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
              onScroll={(event) => {
                const headerHeight = headerRef.current?.offsetHeight ?? 0
                setOverHeader(event.currentTarget.scrollTop < headerHeight - 56)
              }}
            >
              <header
                ref={headerRef}
                className="grid items-center gap-x-8 gap-y-4 px-5 pb-6 pt-5 text-white sm:py-6 sm:pl-10 sm:pr-16 md:grid-cols-[auto_minmax(0,1fr)]"
                style={HERO_BACKGROUND}
              >
                <div className="flex items-center gap-3.5 max-sm:pr-12">
                  <Image
                    src={logo}
                    alt=""
                    className="h-9 w-auto shrink-0 sm:h-10"
                    priority
                  />
                  <DialogPrimitive.Title className="whitespace-nowrap text-[28px] font-semibold leading-9 tracking-[-0.02em] text-white sm:text-[34px] sm:leading-10">
                    {titleEndsWithDot ? title.slice(0, -1) : title}
                    {titleEndsWithDot && (
                      <span className="text-[#ef4123]">.</span>
                    )}
                  </DialogPrimitive.Title>
                </div>
                <div className="md:border-l md:border-white/15 md:pl-6">
                  <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 py-1 pl-2 pr-2.5 font-semibold text-white ring-1 ring-white/15 backdrop-blur-sm">
                      <IconSparkles
                        size={14}
                        stroke={2}
                        className="text-[#ef4123]"
                      />
                      Novidades do Atrupe
                    </span>
                    {(date || pending.version) && (
                      <time
                        dateTime={pending.publishedAt ?? undefined}
                        className="text-white/55"
                      >
                        {date ?? pending.version}
                      </time>
                    )}
                  </p>
                  <DialogPrimitive.Description className="mt-2.5 text-sm leading-[22px] text-white/75">
                    {pending.summary}
                  </DialogPrimitive.Description>
                </div>
              </header>

              <div className="px-5 pb-10 pt-7 sm:px-10">
                {items.length > 0 && (
                  <section aria-label="O que você ganha">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <h3 className="text-base font-semibold leading-6 text-[#242424]">
                        O que você ganha
                      </h3>
                      {/* O guia da atualização, tela por tela, antes e agora
                          (Maicol, 07/12/2026) */}
                      {pending.movesToNewVersion && (
                        <a
                          href={UPDATE_GUIDE_URL}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-sm font-semibold text-[#b42d14] underline-offset-4 hover:underline"
                        >
                          Guia completo da atualização
                          <IconArrowUpRight size={16} stroke={2} />
                        </a>
                      )}
                    </div>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      {featured.map((item, index) => (
                        <BenefitCard key={index} item={item} />
                      ))}
                    </div>
                    {others.length > 0 && (
                      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {others.map((item, index) => (
                          <BenefitCard key={index} item={item} />
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {entersBeta && (
                  <p className="mt-8 flex gap-3 rounded-xl bg-[#f8f9fa] p-4 text-sm leading-5 text-[#424242] ring-1 ring-[#e0e0e0]">
                    <IconInfoCircle
                      size={20}
                      stroke={1.75}
                      className="shrink-0 text-[#d6361b]"
                    />
                    <span>
                      Ao aceitar, sua empresa entra no beta na hora: todos os
                      usuários dela passam a entrar pelo endereço do beta,{' '}
                      <span className="font-semibold text-[#242424]">
                        {hostOf(BETA_APP_URL)}
                      </span>
                      , com o mesmo usuário, a mesma senha e os mesmos dados.
                      Para continuar no endereço de sempre por enquanto, feche
                      esta janela; ela volta na próxima entrada.
                    </span>
                  </p>
                )}

                {contract && (
                  <section aria-label="Termos do contrato" className="mt-10">
                    <h3 className="text-base font-semibold leading-6 text-[#242424]">
                      Termos do contrato que passam a valer com o aceite
                    </h3>
                    <p className="mt-0.5 text-[13px] leading-5 text-[#707070]">
                      {contract.name.replace(/\s+—\s+/, ', ')}.{' '}
                      <button
                        type="button"
                        onClick={() => setContractOpen(true)}
                        className="font-semibold text-[#242424] underline decoration-[#d1d1d1] underline-offset-4 hover:decoration-[#242424]"
                      >
                        Ler o contrato completo
                      </button>
                    </p>
                    {clauses.length > 0 ? (
                      <dl className="mt-4 divide-y divide-[#e0e0e0] border-y border-[#e0e0e0]">
                        {clauses.map((clause, index) => (
                          <div
                            key={index}
                            className={cn(
                              'grid gap-1 py-3 text-sm leading-5',
                              clause.number &&
                                'sm:grid-cols-[112px_1fr] sm:gap-4',
                            )}
                          >
                            {clause.number && (
                              <dt className="whitespace-nowrap font-semibold tabular-nums text-[#242424]">
                                <span className="sr-only">Cláusulas </span>
                                {clause.number}
                              </dt>
                            )}
                            <dd className="text-[#616161]">{clause.text}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className="mt-4 text-sm text-[#616161]">
                        Leia o contrato completo antes de aceitar.
                      </p>
                    )}
                  </section>
                )}
              </div>
            </div>

            <footer className="flex shrink-0 flex-col items-stretch gap-4 border-t border-[#e0e0e0] bg-white px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-4 sm:flex-row sm:items-center sm:gap-6 sm:px-10 sm:py-4">
              <label className="flex flex-1 cursor-pointer items-start gap-3 text-sm leading-5 text-[#424242]">
                <span className="relative mt-px grid size-5 shrink-0 place-items-center">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(event) => setAgreed(event.target.checked)}
                    className="peer size-5 cursor-pointer appearance-none rounded-md border border-[#d1d1d1] bg-white transition-colors checked:border-[#d6361b] checked:bg-[#d6361b] hover:border-[#707070] checked:hover:border-[#d6361b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d6361b]"
                  />
                  <IconCheck
                    size={14}
                    stroke={3}
                    className="pointer-events-none absolute text-white opacity-0 transition-opacity peer-checked:opacity-100"
                  />
                </span>
                <span>{agreeText}</span>
              </label>
              <button
                type="button"
                disabled={!agreed || saving}
                aria-busy={saving}
                onClick={onAccept}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#d6361b] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#b42d14] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d6361b] disabled:cursor-not-allowed disabled:bg-[#efefef] disabled:text-[#707070] disabled:shadow-none"
              >
                {saving && (
                  <IconLoader2 size={16} className="animate-spin" aria-hidden />
                )}
                Aceitar atualização
              </button>
            </footer>
          </DialogPrimitive.Content>
        </DialogPortal>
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

function BenefitCard({ item }: { item: PendingRelease['items'][number] }) {
  return (
    <article className="rounded-xl bg-[#f8f9fa] p-2 pb-4 ring-1 ring-[#e0e0e0]">
      <ReleaseMiniature title={item.title} kind={item.kind} />
      <h4 className="mt-3.5 px-2 text-[15px] font-semibold leading-5 text-[#242424]">
        {item.title || item.text}
      </h4>
      {item.title ? (
        <p className="mt-1 px-2 text-[13px] leading-[19px] text-[#616161]">
          {item.text}
        </p>
      ) : null}
    </article>
  )
}

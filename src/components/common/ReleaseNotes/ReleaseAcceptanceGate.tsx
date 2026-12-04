'use client'

// A caixa de aviso com aceite (04/12/2026): quando uma atualização pede o
// aceite do administrador, ela abre ao entrar no sistema, em qualquer tela:
// primeiro as melhorias, no fim o que muda no contrato (com o texto inteiro à
// mão) e um "Estou de acordo". Quem não quer fecha a janela e continua na
// versão atual; ela volta na próxima entrada, até aceitar (Maicol, 04/12).
// O aceite é da empresa: um administrador aceita e vale para todos. Com
// "passa para a versão nova", a empresa muda de endereço na hora. Os demais
// usuários seguem usando normalmente.

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { IconFileText, IconSparkles } from '@tabler/icons-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FeaturedIcon } from '@/components/ui/featured-icon'
import { ICON_SIZE } from '@/components/ui/icon'
import { formatToLocaleDate } from '@/lib/formatDate'
import {
  RELEASE_LIST_KEY,
  RELEASE_PENDING_KEY,
  RELEASE_SUMMARY_KEY,
  acceptRelease,
  usePendingRelease,
} from '@/hooks/queries/useReleaseNotes'
import { ReleaseNoteItems } from './ReleaseNoteItems'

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

export function ReleaseAcceptanceGate() {
  const { data: session } = useSession()
  const queryClient = useQueryClient()
  const isAdmin = !!session?.user?.isAdmin && !session?.user?.isSystemAdmin
  const { data: pending } = usePendingRelease(isAdmin)
  const [closedId, setClosedId] = useState<string | null>(null)
  const [agreed, setAgreed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [contractOpen, setContractOpen] = useState(false)

  if (!pending || closedId === pending.id || closedNow(pending.id)) return null

  const contract = pending.contract
  const clauses = (pending.contractSummary ?? '')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)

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
    if (moved) {
      // A empresa já está na versão nova: a saída leva ao login do endereço
      // novo, com a explicação e o botão (o mesmo caminho do 409 da API)
      toast.success('Aceito. Você vai entrar na versão nova do Atrupe.')
      window.location.assign('/logout?versao=beta')
      return
    }
    toast.success('Atualização aceita')
    queryClient.setQueryData(RELEASE_PENDING_KEY, null)
    queryClient.invalidateQueries({ queryKey: RELEASE_SUMMARY_KEY })
    queryClient.invalidateQueries({ queryKey: RELEASE_LIST_KEY })
  }

  return (
    <>
      <Dialog open onOpenChange={(next) => !next && close()}>
        <DialogContent className="flex max-h-[90vh] flex-col sm:max-w-[680px]">
          <DialogHeader>
            <div className="flex items-center gap-4">
              <FeaturedIcon Icon={IconSparkles} tone="success" />
              <div>
                <DialogTitle>{`Atualização do Atrupe: ${pending.title}`}</DialogTitle>
                <DialogDescription>
                  {[
                    pending.version,
                    formatToLocaleDate(pending.publishedAt ?? undefined),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <DialogBody className="min-h-0 flex-1 space-y-5 overflow-y-auto">
            <p className="text-sm text-gray-700">{pending.summary}</p>
            <ReleaseNoteItems items={pending.items} />

            {contract && (
              <section className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                    <IconFileText size={ICON_SIZE.sm} aria-hidden />
                    {`Contrato: o que muda (${contract.name})`}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="neutralOutline"
                    onClick={() => setContractOpen(true)}
                  >
                    Ler o contrato completo
                  </Button>
                </div>
                {clauses.length > 0 ? (
                  <div className="space-y-2 text-sm text-gray-700">
                    {clauses.map((line, index) => (
                      <p key={index}>{line}</p>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-700">
                    Leia o contrato completo antes de aceitar.
                  </p>
                )}
              </section>
            )}

            {pending.movesToNewVersion && (
              <p className="text-sm text-gray-700">
                Ao aceitar, sua empresa passa para a versão nova do Atrupe na
                hora: todos os usuários dela passam a entrar pelo endereço novo,
                com o mesmo usuário e senha e os mesmos dados. Se preferir
                continuar na versão atual por enquanto, feche esta janela; ela
                volta na próxima entrada.
              </p>
            )}

            <label className="flex items-start gap-3 text-sm text-gray-800">
              <Checkbox
                checked={agreed}
                onCheckedChange={(checked) => setAgreed(checked === true)}
                className="mt-0.5"
              />
              <span>
                {contract
                  ? `Estou de acordo, em nome da empresa, com esta atualização e com a ${contract.name}.`
                  : 'Estou de acordo, em nome da empresa, com esta atualização.'}
              </span>
            </label>
          </DialogBody>

          <DialogFooter>
            <Button
              type="button"
              disabled={!agreed}
              isLoading={saving}
              onClick={accept}
            >
              {pending.movesToNewVersion
                ? 'Aceitar e passar para a versão nova'
                : 'Aceitar'}
            </Button>
          </DialogFooter>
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

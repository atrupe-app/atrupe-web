'use client'

// A caixa de aviso com aceite (04/12/2026): quando uma atualização exige o
// aceite do administrador, ela abre ao entrar no sistema, em qualquer tela, e
// não fecha sem ação. Mostra a lista do que muda, o que muda no contrato (com
// o texto inteiro à mão) e pede "Li e aceito". O aceite é da empresa: um
// administrador aceita e vale para todos. Quem não aceita vai à assinatura,
// onde pode cancelar (cláusula 14.2); lá a caixa não aparece, e volta na
// próxima tela. Os demais usuários seguem usando normalmente.

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { IconFileText, IconSparkles } from '@tabler/icons-react'

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FeaturedIcon } from '@/components/ui/featured-icon'
import { ICON_SIZE } from '@/components/ui/icon'
import { useRouter } from '@/hooks/useRouter'
import { formatToLocaleDate } from '@/lib/formatDate'
import {
  RELEASE_LIST_KEY,
  RELEASE_PENDING_KEY,
  RELEASE_SUMMARY_KEY,
  acceptRelease,
  usePendingRelease,
} from '@/hooks/queries/useReleaseNotes'
import { ReleaseNoteItems } from './ReleaseNoteItems'

/** Onde a caixa não aparece: a assinatura, para quem não aceita poder cancelar. */
const SUBSCRIPTION_SETTINGS = '/configuracoes/empresa-e-sistema/assinatura'

export function ReleaseAcceptanceGate() {
  const { data: session } = useSession()
  const pathname = usePathname()
  const router = useRouter()
  const queryClient = useQueryClient()
  const isAdmin = !!session?.user?.isAdmin && !session?.user?.isSystemAdmin
  const { data: pending } = usePendingRelease(isAdmin)
  const [agreed, setAgreed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [contractOpen, setContractOpen] = useState(false)

  if (!pending || pathname.startsWith(SUBSCRIPTION_SETTINGS)) return null

  const contract = pending.contract
  const clauses = (pending.contractSummary ?? '')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)

  const accept = async () => {
    setSaving(true)
    const res = await acceptRelease(pending.id)
    setSaving(false)
    if (!res.success) {
      toast.error(res.message || 'Não deu para registrar o aceite.')
      return
    }
    toast.success('Atualização aceita')
    queryClient.setQueryData(RELEASE_PENDING_KEY, null)
    queryClient.invalidateQueries({ queryKey: RELEASE_SUMMARY_KEY })
    queryClient.invalidateQueries({ queryKey: RELEASE_LIST_KEY })
  }

  const refuse = () => {
    toast.info(
      'Sem o aceite, a assinatura pode ser cancelada aqui. A caixa volta na próxima tela.',
    )
    router.push(SUBSCRIPTION_SETTINGS)
  }

  return (
    <>
      <AlertDialog open>
        <AlertDialogContent className="flex max-h-[90vh] flex-col sm:max-w-[680px]">
          <AlertDialogHeader>
            <div className="flex items-center gap-4">
              <FeaturedIcon Icon={IconSparkles} tone="success" />
              <div>
                <AlertDialogTitle>
                  {`Atualização do Atrupe: ${pending.title}`}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {[
                    pending.version,
                    formatToLocaleDate(pending.publishedAt ?? undefined),
                    'Precisa do aceite do administrador para continuar',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </AlertDialogDescription>
              </div>
            </div>
          </AlertDialogHeader>

          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto py-2">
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

            <label className="flex items-start gap-3 text-sm text-gray-800">
              <Checkbox
                checked={agreed}
                onCheckedChange={(checked) => setAgreed(checked === true)}
                className="mt-0.5"
              />
              <span>
                {contract
                  ? `Li e aceito, em nome da empresa, esta atualização e a ${contract.name}.`
                  : 'Li e aceito, em nome da empresa, esta atualização.'}
              </span>
            </label>
          </div>

          <AlertDialogFooter>
            <Button type="button" variant="neutralOutline" onClick={refuse}>
              Não aceito
            </Button>
            <Button
              type="button"
              disabled={!agreed}
              isLoading={saving}
              onClick={accept}
            >
              Aceitar e continuar
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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

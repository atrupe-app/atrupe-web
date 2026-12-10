'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

// UI
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'

// Actions
import {
  bloquearConta,
  liberarConta,
  telasDaConta,
} from '@/actions/protecao-cadastro'

// Lib
import { formatToLocaleDateTime } from '@/lib/formatDate'
import {
  CONTAS_EM_ANALISE_KEY,
  ETAPA_LABEL,
  MOTIVO_LABEL,
  formatarCelular,
} from './labels'

// Types
import type { ContaEmAnalise } from '@/types/protecao-cadastro'

interface Props {
  conta: ContaEmAnalise | null
  onOpenChange: (open: boolean) => void
}

/**
 * A conta em análise: por que foi bloqueada, com que dados se cadastrou e que
 * telas abriu. Daqui o suporte libera (ou bloqueia de novo), com observação.
 */
export function ReviewDetailsDialog({ conta, onOpenChange }: Props) {
  const queryClient = useQueryClient()
  const [nota, setNota] = useState('')
  const [salvando, setSalvando] = useState<'liberar' | 'bloquear' | null>(null)

  const { data: telas, isLoading: carregandoTelas } = useQuery({
    queryKey: [CONTAS_EM_ANALISE_KEY, 'telas', conta?.companyId],
    queryFn: async () => {
      const result = await telasDaConta(conta!.companyId)
      if (!result.success) throw new Error(result.message)
      return result.data ?? []
    },
    enabled: !!conta,
  })

  const decidir = async (acao: 'liberar' | 'bloquear') => {
    if (!conta) return
    setSalvando(acao)
    const result =
      acao === 'liberar'
        ? await liberarConta(conta.companyId, nota.trim())
        : await bloquearConta(conta.companyId, nota.trim())
    setSalvando(null)
    if (!result.success) {
      toast.error(result.message ?? 'Não foi possível salvar agora.')
      return
    }
    toast.success(
      acao === 'liberar'
        ? `${conta.companyName} liberada. A pessoa já pode entrar.`
        : `${conta.companyName} bloqueada.`,
    )
    setNota('')
    await queryClient.invalidateQueries({ queryKey: [CONTAS_EM_ANALISE_KEY] })
    onOpenChange(false)
  }

  return (
    <Dialog
      open={!!conta}
      onOpenChange={(open) => {
        if (!open) setNota('')
        onOpenChange(open)
      }}
    >
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{conta?.companyName ?? 'Conta em análise'}</DialogTitle>
          <DialogDescription>
            {conta?.status === 'BLOCKED'
              ? 'Bloqueada desde ' +
                formatToLocaleDateTime(conta.blockedAt ?? undefined)
              : conta
                ? `Liberada em ${formatToLocaleDateTime(conta.releasedAt ?? undefined)}${conta.decidedByName ? ` por ${conta.decidedByName}` : ''}`
                : ''}
          </DialogDescription>
        </DialogHeader>

        {conta && (
          <DialogBody>
            <Tabs defaultValue="motivos" className="space-y-4">
              <TabsList>
                <TabsTrigger value="motivos">Motivos</TabsTrigger>
                <TabsTrigger value="cadastro">Cadastro</TabsTrigger>
                <TabsTrigger value="telas">
                  Telas ({conta.screensOpened})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="motivos" className="space-y-3">
                {conta.reasons.length === 0 ? (
                  <p className="text-sm text-gray-600">
                    Sem motivo registrado.
                  </p>
                ) : (
                  conta.reasons.map((reason, index) => (
                    <div
                      key={`${reason.code}-${reason.at}-${index}`}
                      className="rounded-lg border border-gray-200 p-3"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="warningLight">
                          {MOTIVO_LABEL[reason.code] ?? reason.code}
                        </Badge>
                        <span className="text-xs text-gray-500">
                          {ETAPA_LABEL[reason.stage] ?? reason.stage} ·{' '}
                          {formatToLocaleDateTime(reason.at)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-gray-700">
                        {reason.detail}
                      </p>
                    </div>
                  ))
                )}
                {conta.note && (
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Observação:</span>{' '}
                    {conta.note}
                  </p>
                )}
              </TabsContent>

              <TabsContent value="cadastro">
                {conta.signup ? (
                  <dl className="grid grid-cols-[160px_1fr] gap-x-4 gap-y-2 text-sm">
                    <dt className="text-gray-500">E-mail</dt>
                    <dd className="text-gray-800">{conta.signup.email}</dd>
                    <dt className="text-gray-500">Celular</dt>
                    <dd className="text-gray-800">
                      {formatarCelular(conta.signup.phoneDigits)}
                    </dd>
                    <dt className="text-gray-500">IP</dt>
                    <dd className="font-mono text-gray-800">
                      {conta.signup.ipAddress ?? '-'}
                    </dd>
                    <dt className="text-gray-500">Navegador</dt>
                    <dd className="break-all text-gray-800">
                      {conta.signup.userAgent ?? '-'}
                    </dd>
                    <dt className="text-gray-500">Termos de Uso</dt>
                    <dd className="text-gray-800">
                      Versão {conta.signup.termsVersion}, aceita em{' '}
                      {formatToLocaleDateTime(conta.signup.acceptedAt)}
                    </dd>
                  </dl>
                ) : (
                  <p className="text-sm text-gray-600">
                    Conta criada antes do registro do cadastro: sem os dados do
                    aceite.
                  </p>
                )}
              </TabsContent>

              <TabsContent value="telas">
                {carregandoTelas ? (
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-10/12" />
                    <Skeleton className="h-4 w-11/12" />
                  </div>
                ) : !telas?.length ? (
                  <p className="text-sm text-gray-600">
                    Nenhuma tela registrada.
                  </p>
                ) : (
                  <ul className="max-h-80 space-y-1 overflow-y-auto text-sm">
                    {telas.map((tela, index) => (
                      <li
                        key={`${tela.createdAt}-${index}`}
                        className="flex justify-between gap-4 border-b border-gray-100 py-1"
                      >
                        <span className="font-mono text-gray-800">
                          {tela.path}
                        </span>
                        <span className="shrink-0 text-xs text-gray-500">
                          {formatToLocaleDateTime(tela.createdAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </TabsContent>
            </Tabs>

            <div className="mt-6 space-y-2">
              <Label htmlFor="nota-da-analise">Observação (opcional)</Label>
              <Textarea
                id="nota-da-analise"
                value={nota}
                onChange={(event) => setNota(event.target.value)}
                placeholder="Ex.: falei com a pessoa pelo WhatsApp, é gráfica de Joinville."
                maxLength={500}
              />
            </div>
          </DialogBody>
        )}

        <DialogFooter className="mt-4 gap-2">
          {conta?.status === 'BLOCKED' ? (
            <Button
              onClick={() => decidir('liberar')}
              isLoading={salvando === 'liberar'}
              disabled={!!salvando}
            >
              Liberar acesso
            </Button>
          ) : (
            <Button
              variant="error"
              onClick={() => decidir('bloquear')}
              isLoading={salvando === 'bloquear'}
              disabled={!!salvando}
            >
              Bloquear de novo
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

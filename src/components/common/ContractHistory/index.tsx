'use client'

// O histórico do contrato (12/12/2026): na conta do assinante (Assinatura) e
// nos dados do cliente no Super Admin. Fica à vista o aceite do primeiro
// contrato e o de cada atualização, como a da versão 1.2 aceita na caixa de
// aviso, que leva a empresa ao beta. Antes só aparecia o último aceite, e a
// atualização escondia o primeiro contrato.

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { IconFileText } from '@tabler/icons-react'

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
import { Skeleton } from '@/components/ui/skeleton'
import {
  fetchContractVersion,
  type ContractHistory,
  type ContractHistoryEntry,
} from '@/actions/contractHistory'
import { formatToLocaleDate, formatToLocaleDateTime } from '@/lib/formatDate'
import { maskCnpj, maskCpf } from '@/lib/utils'

/** O que cada aceite foi, pelo contexto em que o contrato foi aceito. */
function entryTitle(entry: ContractHistoryEntry): string {
  if (entry.kind === 'EARLY') return 'Aceite do contrato'
  if (entry.kind === 'UPDATE') return 'Aceite da atualização'
  switch (entry.context) {
    case 'NEW_CONTRACT':
      return 'Contratação'
    case 'REGULARIZATION':
      return 'Regularização da assinatura'
    case 'EVOLUTION':
      return 'Mudança de plano'
    case 'COMPLEMENTS':
      return 'Inclusão de usuários ou módulos'
    case 'OWNERSHIP_TRANSFER':
      return 'Transferência de titularidade'
    case 'VERSION_UPDATE':
      return 'Atualização do contrato'
    case 'BETA_ENTRY':
      return 'Contrato assinado na entrada do beta'
    default:
      return 'Aceite do contrato'
  }
}

function contractorDocument(
  contractor: NonNullable<ContractHistoryEntry['contractor']>,
) {
  return contractor.type === 'PJ'
    ? `CNPJ ${maskCnpj(contractor.document)}`
    : `CPF ${maskCpf(contractor.document)}`
}

/**
 * A linha do primeiro contrato quando o aceite dele não está registrado: o
 * cliente do sistema anterior, ou a contratação anterior ao registro.
 */
function InitialNote({ history }: { history: ContractHistory }) {
  return (
    <li className="space-y-1 py-4 text-sm text-gray-600 first:pt-0 last:pb-0">
      <p className="font-semibold text-gray-900">Primeiro contrato</p>
      <p>
        {history.legacyImportAt
          ? 'Cliente do sistema anterior: o primeiro contrato foi aceito lá, antes de os aceites serem registrados neste sistema.'
          : 'O aceite do primeiro contrato é anterior ao registro dos aceites neste sistema.'}
        {history.subscriptionSince
          ? ` Assinatura neste sistema desde ${formatToLocaleDate(history.subscriptionSince)}.`
          : ''}
      </p>
    </li>
  )
}

/**
 * A lista dos aceites, do primeiro ao mais recente. Com `detailed` (Super
 * Admin), cada aceite mostra também o e-mail, o IP, o navegador, o
 * contratante e o resumo do texto aceito.
 */
export function ContractHistoryList({
  history,
  detailed = false,
}: {
  history: ContractHistory
  detailed?: boolean
}) {
  const [reading, setReading] = useState<ContractHistoryEntry | null>(null)
  const { entries, current } = history

  // O selo "Em vigor" vai no aceite mais recente da versão em vigor
  const currentEntryId = current
    ? [...entries].reverse().find((entry) => entry.contract?.id === current.id)
        ?.id
    : undefined

  if (!entries.length && !history.subscriptionSince) {
    return (
      <p className="text-sm text-gray-600">
        Nenhum aceite de contrato registrado.
      </p>
    )
  }

  return (
    <>
      <ol className="divide-y divide-gray-200">
        {!history.initialRecorded && <InitialNote history={history} />}
        {entries.map((entry) => (
          <li
            key={entry.id}
            className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
          >
            <div className="min-w-0 space-y-1 text-sm text-gray-600">
              <p className="flex flex-wrap items-center gap-2 font-semibold text-gray-900">
                {entryTitle(entry)}
                {entry.contract && (
                  <Badge variant="neutralLight">
                    {`versão ${entry.contract.label}`}
                  </Badge>
                )}
                {entry.id === currentEntryId && (
                  <Badge variant="successLight">Em vigor</Badge>
                )}
              </p>
              <p>
                {`Aceito em ${formatToLocaleDateTime(entry.at)}`}
                {entry.acceptedBy ? ` por ${entry.acceptedBy.name}` : ''}
                {detailed && entry.acceptedBy?.email
                  ? ` (${entry.acceptedBy.email})`
                  : ''}
              </p>
              {entry.update && (
                <p>
                  {`Na atualização “${entry.update.title}”.`}
                  {entry.update.movesToNewVersion
                    ? ' Com o aceite, a empresa passou para o beta.'
                    : ''}
                </p>
              )}
              {detailed && (
                <div className="space-y-0.5 text-xs text-gray-500">
                  {entry.kind === 'EARLY' && (
                    <p>
                      Registro anterior a 22/09/2026: guarda quem aceitou,
                      quando e de onde.
                    </p>
                  )}
                  {entry.contractor && (
                    <p>
                      {`Contratante: ${entry.contractor.name}, ${contractorDocument(entry.contractor)}`}
                    </p>
                  )}
                  {entry.ipAddress && <p>{`IP: ${entry.ipAddress}`}</p>}
                  {entry.userAgent && (
                    <p className="break-all">{`Navegador: ${entry.userAgent}`}</p>
                  )}
                  {entry.termsSha256 && (
                    <p className="break-all">
                      {`Resumo do texto aceito (SHA-256): ${entry.termsSha256}`}
                    </p>
                  )}
                </div>
              )}
            </div>
            {entry.contract && (
              <Button
                type="button"
                size="sm"
                variant="neutralOutline"
                className="flex-none"
                LeftIcon={IconFileText}
                onClick={() => setReading(entry)}
              >
                Ver contrato
              </Button>
            )}
          </li>
        ))}
      </ol>

      <ContractVersionDialog
        entry={reading}
        onOpenChange={(open) => !open && setReading(null)}
      />
    </>
  )
}

/** O texto da versão aceita, com os dados do aceite no rodapé. */
function ContractVersionDialog({
  entry,
  onOpenChange,
}: {
  entry: ContractHistoryEntry | null
  onOpenChange: (open: boolean) => void
}) {
  const contractId = entry?.contract?.id
  const { data, isLoading, isError } = useQuery({
    queryKey: ['contract-version', contractId],
    queryFn: async () => {
      const response = await fetchContractVersion(contractId as string)
      if (!response.success) throw new Error(response.message)
      return response.data
    },
    enabled: !!contractId,
    staleTime: Infinity,
  })

  return (
    <Dialog open={!!entry} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] max-w-4xl flex-col">
        <DialogHeader>
          <DialogTitle>{entry?.contract?.name ?? 'Contrato'}</DialogTitle>
          <DialogDescription>
            {entry
              ? `${entryTitle(entry)}, versão ${entry.contract?.label}`
              : ''}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="overflow-y-auto px-6 py-4">
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : isError || !data ? (
            <p className="text-sm text-gray-600">
              Não foi possível abrir o texto desta versão agora.
            </p>
          ) : (
            <div
              className="prose prose-sm max-w-none text-gray-700"
              // O texto da versão, gravado pela Atrupe no backend
              dangerouslySetInnerHTML={{ __html: data.html }}
            />
          )}
        </DialogBody>

        <DialogFooter className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
          {entry && (
            <div className="flex flex-col gap-1 text-left text-xs text-gray-500">
              <span>
                {`Aceito em ${formatToLocaleDateTime(entry.at)}`}
                {entry.acceptedBy ? ` por ${entry.acceptedBy.name}` : ''}
              </span>
              {entry.ipAddress && (
                <span>{`IP de aceite: ${entry.ipAddress}`}</span>
              )}
            </div>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

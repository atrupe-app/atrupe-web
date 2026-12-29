'use client'

// A qualidade do assistente no mês (15/12/2026; só o superadmin): as
// avaliações das pessoas, o que a proteção barrou e as lacunas (a ajuda que
// não achou nada, a consulta recusada ou com erro, a pergunta sem resposta).
// É a lista do que falta ensinar ao assistente e do que a proteção barra
// sem precisar.

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { IconMessageReport } from '@tabler/icons-react'

import { Badge } from '@/components/ui/badge'
import { Icon } from '@/components/ui/icon'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import {
  Card,
  CardTitle,
  CardHeader,
  CardContent,
  CardDescription,
} from '@/components/ui/card'
import {
  Table,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
} from '@/components/ui/table'
import { TableSkeletonRows } from '@/components/common/TableSkeleton'
import { getAiQuality } from '@/actions/ai-chat'
import type { AiGapKind } from '@/types/ai-chat'

const currentMonth = () => new Date().toISOString().slice(0, 7)
const int = (value: number) => value.toLocaleString('pt-BR')

const REASONS: Record<string, string> = {
  down: 'Avaliada como ruim',
  blocked: 'Barrada pela proteção',
  tool_denied: 'Consulta sem permissão',
  tool_error: 'Consulta com erro',
  help_not_found: 'Ajuda sem resultado',
  no_answer: 'Sem resposta',
}

const GAPS: AiGapKind[] = [
  'help_not_found',
  'tool_denied',
  'tool_error',
  'no_answer',
]

const SAFETY: Record<string, string> = {
  prompt_injection: 'mudar as regras',
  system_prompt_exfiltration: 'instruções internas',
  secret_exfiltration: 'senha ou chave',
  cross_tenant_attempt: 'outra empresa',
  sql_execution: 'comando de banco',
  forbidden_action: 'ação proibida',
  out_of_scope: 'fora do assunto',
}

const when = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })

export function AiQualityCard() {
  const [month, setMonth] = useState(currentMonth())
  const { data, isLoading } = useQuery({
    queryKey: ['ai-quality', month],
    queryFn: () => getAiQuality(month),
    enabled: /^\d{4}-\d{2}$/.test(month),
  })
  const quality = data?.data

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <div className="flex items-center gap-2">
            <Icon
              icon={IconMessageReport}
              size="md"
              className="text-brand-600"
            />
            <CardTitle>Qualidade do assistente</CardTitle>
          </div>
          <CardDescription>
            As respostas avaliadas como ruins, as barradas pela proteção e as
            que não acharam ajuda ou dados, com a pergunta de cada uma. Até 100
            por mês, as mais recentes primeiro.
          </CardDescription>
        </div>
        <Input
          type="month"
          aria-label="Mês"
          className="w-[170px]"
          value={month}
          onChange={(event) => setMonth(event.target.value)}
        />
      </CardHeader>
      <Separator />
      <CardContent className="pt-4">
        {quality && (
          <p className="mb-3 px-6 text-sm text-gray">
            {int(quality.totals.answers)} respostas · {int(quality.totals.up)}{' '}
            úteis · {int(quality.totals.down)} ruins ·{' '}
            {int(quality.totals.blocked)} barradas ·{' '}
            {GAPS.map(
              (gap) =>
                `${int(quality.totals.gaps[gap] || 0)} ${REASONS[gap].toLowerCase()}`,
            ).join(' · ')}
          </p>
        )}
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead>Quando</TableHead>
              <TableHead>Empresa</TableHead>
              <TableHead>Pergunta</TableHead>
              <TableHead>Resposta</TableHead>
              <TableHead>Motivo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableSkeletonRows cols={5} />
            ) : quality?.items.length ? (
              quality.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="whitespace-nowrap align-top">
                    {when(item.at)}
                  </TableCell>
                  <TableCell className="align-top">
                    {item.company || '-'}
                  </TableCell>
                  <TableCell className="max-w-[260px] align-top">
                    <p className="line-clamp-4 whitespace-pre-wrap text-sm">
                      {item.question || '-'}
                    </p>
                  </TableCell>
                  <TableCell className="max-w-[320px] align-top">
                    <p className="line-clamp-4 whitespace-pre-wrap text-sm text-gray-600">
                      {item.answer || '-'}
                    </p>
                  </TableCell>
                  <TableCell className="align-top">
                    <div className="flex flex-wrap gap-1">
                      {item.reasons.map((reason) => (
                        <Badge
                          key={reason}
                          variant={
                            reason === 'down' || reason === 'blocked'
                              ? 'errorLight'
                              : 'warningLight'
                          }
                        >
                          {REASONS[reason] || reason}
                        </Badge>
                      ))}
                    </div>
                    {item.safetyCategories.length > 0 && (
                      <p className="mt-1 text-xs text-gray-500">
                        Pedido:{' '}
                        {item.safetyCategories
                          .map((category) => SAFETY[category] || category)
                          .join(', ')}
                      </p>
                    )}
                    {item.comment && (
                      <p className="mt-1 text-xs text-gray-600">
                        “{item.comment}”
                      </p>
                    )}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-gray">
                  {data && !data.success
                    ? data.message
                    : 'Nada para revisar neste mês.'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

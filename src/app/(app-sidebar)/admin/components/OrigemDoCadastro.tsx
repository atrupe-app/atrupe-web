'use client'

// A origem do cadastro nas listas do Super Admin (Maicol, 17/12/2026): a
// coluna "Origem" (fonte / campanha da visita mais recente, com a primeira
// visita no detalhe) e o filtro por fonte. O conteúdo veio do navegador do
// visitante: o servidor já limpou e cortou, e aqui ele só entra como texto —
// nunca como link, HTML ou atributo.

// React
import { useRouter } from '@/hooks/useRouter'

// UI
import { SelectBasic } from '@/components/common/form/FormSelect'
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card'

// Actions
import { getData } from '@/actions/_cruds'

// Libs
import { formatToLocaleDate } from '@/lib/formatDate'
import {
  resumoDaOrigem,
  type OrigemNaLista,
  type VisitaDeOrigem,
} from '@/lib/origem-do-cadastro'

// Third-party
import { useQuery } from '@tanstack/react-query'

// Types
import type { SearchParamsType } from '@/types/coreTypes'

/** O valor que o servidor entende como "sem origem" (signup-origin.ts). */
const SEM_ORIGEM = 'sem-origem'

const CAMPOS: { chave: keyof VisitaDeOrigem; rotulo: string }[] = [
  { chave: 'source', rotulo: 'Fonte' },
  { chave: 'medium', rotulo: 'Meio' },
  { chave: 'campaign', rotulo: 'Campanha' },
  { chave: 'content', rotulo: 'Conteúdo' },
  { chave: 'term', rotulo: 'Termo' },
  { chave: 'referrer', rotulo: 'Veio de' },
  { chave: 'landing', rotulo: 'Página de entrada' },
]

function dataDaVisita(ts?: string) {
  if (!ts) return ''
  try {
    return formatToLocaleDate(ts)
  } catch {
    return ''
  }
}

/** Uma visita, campo a campo, só com o que foi preenchido. */
export function VisitaDeOrigemDetalhe({
  titulo,
  visita,
}: {
  titulo: string
  visita: VisitaDeOrigem | null
}) {
  const codigos = Object.keys(visita?.click_ids ?? {})
  const linhas = CAMPOS.filter(({ chave }) => visita?.[chave])

  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold text-gray-900">
        {titulo}
        {visita?.ts ? (
          <span className="font-normal text-gray-500">
            {' '}
            — {dataDaVisita(visita.ts)}
          </span>
        ) : null}
      </p>
      {!visita ? (
        <p className="mt-1 text-xs text-gray-500">Sem registro</p>
      ) : (
        <dl className="mt-1 space-y-0.5 text-xs">
          {linhas.map(({ chave, rotulo }) => (
            <div key={chave} className="flex gap-1.5">
              <dt className="shrink-0 text-gray-500">{rotulo}:</dt>
              <dd className="min-w-0 break-words text-gray-900">
                {String(visita[chave])}
              </dd>
            </div>
          ))}
          {codigos.length ? (
            <div className="flex gap-1.5">
              <dt className="shrink-0 text-gray-500">Código de clique:</dt>
              <dd className="min-w-0 break-words text-gray-900">
                {codigos.join(', ')}
              </dd>
            </div>
          ) : null}
        </dl>
      )}
    </div>
  )
}

/** As duas visitas lado a lado (página de detalhe da conta). */
export function OrigemDoCadastroDetalhe({
  origem,
}: {
  origem: OrigemNaLista | null | undefined
}) {
  if (!origem) {
    return <p className="text-sm text-gray-500">Sem origem registrada</p>
  }
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <VisitaDeOrigemDetalhe
        titulo="Visita mais recente"
        visita={
          origem.last ?? { source: origem.source, campaign: origem.campaign }
        }
      />
      <VisitaDeOrigemDetalhe titulo="Primeira visita" visita={origem.first} />
    </div>
  )
}

/** A célula da coluna "Origem": o resumo, com as duas visitas ao passar o mouse. */
export function OrigemCell({
  origem,
}: {
  origem: OrigemNaLista | null | undefined
}) {
  const resumo = resumoDaOrigem(origem)
  if (!origem || !resumo) return <span className="text-gray-400">-</span>

  return (
    <HoverCard openDelay={150}>
      <HoverCardTrigger asChild>
        <button
          type="button"
          className="max-w-[200px] cursor-default text-left text-sm"
          aria-label={`Origem: ${resumo}. Ver as visitas`}
        >
          <span className="block truncate font-medium text-gray-900">
            {origem.source}
          </span>
          {origem.campaign ? (
            <span className="block truncate text-xs text-gray-600">
              {origem.campaign}
            </span>
          ) : null}
        </button>
      </HoverCardTrigger>
      <HoverCardContent align="start" className="w-80 space-y-3">
        <VisitaDeOrigemDetalhe
          titulo="Visita mais recente"
          visita={
            origem.last ?? { source: origem.source, campaign: origem.campaign }
          }
        />
        <VisitaDeOrigemDetalhe titulo="Primeira visita" visita={origem.first} />
      </HoverCardContent>
    </HoverCard>
  )
}

/** O filtro por origem das três listas: as fontes que existem e "Sem origem". */
export function OrigemFilter({ searchParams }: SearchParamsType) {
  const router = useRouter()

  const { data } = useQuery({
    staleTime: 5 * 60 * 1000,
    queryKey: ['signup-origins'],
    queryFn: () => getData({ route: '/subscriptions/signup-origins' }),
  })
  const fontes: string[] = Array.isArray(data?.data) ? data.data : []

  const options = [
    { value: 'default', label: 'Todas' },
    ...fontes.map((fonte) => ({ value: fonte, label: fonte })),
    { value: SEM_ORIGEM, label: 'Sem origem' },
  ]

  const handleChange = (value: string) => {
    const params = new URLSearchParams(searchParams)
    if (!value || value === 'default') {
      params.delete('origin')
    } else {
      params.set('origin', value)
    }
    params.delete('page')
    router.push(`?${params.toString()}`)
  }

  return (
    <SelectBasic
      name="origin"
      label="Origem"
      value={searchParams?.origin || 'default'}
      onChange={handleChange}
      options={options}
      className="w-[180px]"
    />
  )
}

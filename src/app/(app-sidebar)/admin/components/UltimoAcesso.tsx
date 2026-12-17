'use client'

// A coluna "Último acesso" das listas de contas do Super Admin: o acesso mais
// recente de qualquer usuário da empresa (o Super Admin não conta).

// Libs
import { formatToLocaleDateTime } from '@/lib/formatDate'
import { tempoDesde } from './ultimo-acesso'

interface Props {
  /** A data do acesso mais recente; vazia quando não há. */
  em?: string | null
  /**
   * Falso na conta criada antes de o acesso passar a ser guardado: ela pode
   * ter acessado, só não há registro.
   */
  conhecido?: boolean
}

export function UltimoAcessoCell({ em, conhecido }: Props) {
  if (!em) {
    return (
      <p className="text-sm text-gray-500 text-nowrap">
        {conhecido ? 'nunca acessou' : 'sem registro'}
      </p>
    )
  }
  return (
    <div className="text-nowrap">
      <p className="text-sm text-gray-700">{tempoDesde(em)}</p>
      <p className="text-xs text-gray-500">{formatToLocaleDateTime(em)}</p>
    </div>
  )
}

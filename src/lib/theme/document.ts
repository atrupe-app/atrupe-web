// A cor da marca nos documentos (01/12/2026). Com mais de um CNPJ, o sistema
// usa a cor da empresa principal (a da sessão); cada empresa pode ter a sua,
// e ela aparece nos documentos que essa empresa emite, como a proposta em
// PDF, numa faixa no cabeçalho, ao lado do logo. A cor vem nos dados do
// documento (o servidor grava a cor desde 02/12/2026).

import { ATRUPE_BRAND } from './presets'
import { parseCompanyTheme, type CompanyTheme } from './types'

/** A empresa que emite o documento: a escolhida no orçamento, ou a dona. */
export function documentCompanyId(
  quotation?: { company?: { id?: string } | null; companyId?: string } | null,
): string | undefined {
  return quotation?.company?.id || quotation?.companyId || undefined
}

/**
 * A cor da empresa para o documento, ou null (sem cor escolhida, ou a cor
 * padrão da Atrupe: o documento fica como sempre foi). Ordem: a cor que vier
 * nos dados do documento e a da sessão (empresa principal), para os dados
 * que não trazem a cor.
 */
export function documentBrand(
  companyId: string | undefined,
  options: {
    fromDocument?: unknown
    sessionCompanyId?: string
    sessionTheme?: CompanyTheme | null
  } = {},
): string | null {
  const theme =
    parseCompanyTheme(options.fromDocument) ??
    (companyId && companyId === options.sessionCompanyId
      ? options.sessionTheme
      : null)
  if (!theme || theme.brand === ATRUPE_BRAND) return null
  return theme.brand
}

/**
 * Quando o documento não traz a empresa (a lista de orçamentos não traz), a
 * achamos pelo CNPJ, que os dados de impressão sempre trazem.
 */
export function companyIdByCnpj(
  companies: { id: string; general?: { cnpj?: string } }[] | undefined,
  cnpj: string | undefined,
): string | undefined {
  const digits = (v?: string) => (v ?? '').replace(/\D/g, '')
  const wanted = digits(cnpj)
  if (!wanted) return undefined
  return companies?.find((c) => digits(c.general?.cnpj) === wanted)?.id
}

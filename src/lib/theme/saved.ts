// Cor da marca salva neste navegador, por empresa, num cookie. Provisório:
// enquanto o backend não aceita `personalization.theme`, é o que faz a cor
// valer depois de recarregar ou de entrar de novo. O layout raiz lê o cookie
// no servidor (a cor chega com a página); a cor do backend, quando existir,
// tem precedência. Sai junto com o desvio de "salvar sem a cor" em
// NewCompanyInfo.tsx, quando o campo for aceito (docs/backend/pendencias.md).
import { parseCompanyTheme, type CompanyTheme } from './types'

const UM_ANO = 60 * 60 * 24 * 365

/** Nome do cookie da empresa; o id só entra com letras, números, `-` e `_`. */
export function themeCookieName(companyId: string): string {
  return `atrupe-cor-${companyId.replace(/[^A-Za-z0-9_-]/g, '')}`
}

/** Lê o valor do cookie; qualquer coisa fora do formato vira null. */
export function parseThemeCookie(
  value: string | undefined | null,
): CompanyTheme | null {
  if (!value) return null
  try {
    return parseCompanyTheme(JSON.parse(decodeURIComponent(value)))
  } catch {
    return null
  }
}

/** No navegador: a cor salva da empresa, ou null. */
export function readThemeCookie(companyId: string): CompanyTheme | null {
  const name = themeCookieName(companyId) + '='
  const raw = document.cookie
    .split('; ')
    .find((c) => c.startsWith(name))
    ?.slice(name.length)
  return parseThemeCookie(raw)
}

/** No navegador: grava a cor da empresa; null apaga. */
export function writeThemeCookie(
  companyId: string,
  theme: CompanyTheme | null,
) {
  const name = themeCookieName(companyId)
  if (!theme) {
    document.cookie = `${name}=; path=/; max-age=0; samesite=lax`
    return
  }
  const value = encodeURIComponent(JSON.stringify(theme))
  document.cookie = `${name}=${value}; path=/; max-age=${UM_ANO}; samesite=lax`
}

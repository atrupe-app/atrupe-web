// Tema de marca de uma empresa (whitelabel). Só as ENTRADAS são gravadas: os
// tons saem delas e da versão do motor, então uma melhoria futura do algoritmo
// não muda a cor de quem já configurou (a versão nova vale ao salvar de novo).
import { isBackgroundId } from './suggest'

/** Versão do algoritmo que gera os tons. Sobe quando o resultado muda. */
export const THEME_ENGINE_VERSION = 1

/** Fundo da área de trabalho: marca (padrão), sólido, malha ou padrão de pontos. */
export const THEME_BACKGROUNDS = ['marca', 'solido', 'malha', 'padrao'] as const
/** Os de CSS do motor ou um dos cinzas (`cz-`). Um fundo que saiu da lista
 * (o mesh Aurora, `mesh-1`, até 30/11/2026) volta ao `marca`. */
export type ThemeBackground =
  | (typeof THEME_BACKGROUNDS)[number]
  | `cz-${string}`

export interface CompanyTheme {
  engine: number
  /** Cor da marca, `#RRGGBB` em maiúsculas. */
  brand: string
  /** Cor de apoio (a 2ª cor do logo), ou null. */
  accent: string | null
  background: ThemeBackground
}

const HEX = /^#[0-9A-F]{6}$/

/**
 * Valida o que veio da sessão ou do formulário. Devolve o tema normalizado ou
 * null (sem tema: vale o laranja da Atrupe). Nunca deixa texto livre chegar ao
 * `<style>`: só hex `#RRGGBB`, fundo da lista e versão inteira passam.
 */
export function parseCompanyTheme(input: unknown): CompanyTheme | null {
  if (!input || typeof input !== 'object') return null
  const t = input as Record<string, unknown>
  const brand = typeof t.brand === 'string' ? t.brand.toUpperCase() : ''
  if (!HEX.test(brand)) return null
  const accentRaw = typeof t.accent === 'string' ? t.accent.toUpperCase() : null
  const accent = accentRaw && HEX.test(accentRaw) ? accentRaw : null
  // Só fundo da lista ou gradiente que existe: nada de texto livre no CSS
  const background: ThemeBackground =
    THEME_BACKGROUNDS.find((b) => b === t.background) ??
    (typeof t.background === 'string' && isBackgroundId(t.background)
      ? (t.background as ThemeBackground)
      : undefined) ??
    'marca'
  const engine =
    typeof t.engine === 'number' && Number.isInteger(t.engine) && t.engine >= 1
      ? t.engine
      : THEME_ENGINE_VERSION
  return { engine, brand, accent, background }
}

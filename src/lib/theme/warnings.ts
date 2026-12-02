// Avisos da escolha de cor da marca. Só informam: nenhuma cor é recusada.
import { distance } from './color'
import { buildPalette } from './palette'

/** Cores de significado do sistema (o 500 de cada uma, igual no claro e no escuro). */
const SIGNIFICADO = {
  error: '#D53465',
  success: '#12B76A',
  warning: '#F79009',
} as const

export type BrandWarning = 'light' | keyof typeof SIGNIFICADO

/**
 * ΔE2000 abaixo do qual a marca se confunde com uma cor de significado. O laranja
 * da Atrupe (21,2 do erro) e o amarelo (19,7 do alerta) ficam de fora; um
 * vermelho de erro comum (18,2) entra.
 */
const LIMITE_SIGNIFICADO = 19

/**
 * `light`: cor clara demais para texto branco, o botão passa a ter texto escuro.
 * `error`/`success`/`warning`: parecida com a cor de significado.
 */
export function brandWarnings(brandHex: string): BrandWarning[] {
  const out: BrandWarning[] = []
  if (buildPalette(brandHex).ink === 'dark') out.push('light')
  for (const [name, ref] of Object.entries(SIGNIFICADO)) {
    if (distance(brandHex, ref) < LIMITE_SIGNIFICADO)
      out.push(name as BrandWarning)
  }
  return out
}

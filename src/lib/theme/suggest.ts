// Fundos oferecidos para a cor escolhida: o "Padrão" (o fundo de hoje com o
// brilho da cor, o `marca` do motor, que a tela mostra à parte) e cinco cinzas
// (src/lib/theme/grays.ts).
import {
  BRAND_GRAY_ID,
  STATIC_GRAYS,
  brandGray,
  type BackgroundOption,
} from './grays'

export type { BackgroundOption } from './grays'

/** Os cinco cinzas, na ordem da tela. */
export function suggestBackgrounds(brandHex: string): BackgroundOption[] {
  return [brandGray(brandHex), ...STATIC_GRAYS]
}

/** Qualquer cinza por id (o cinza da marca nasce da cor). */
export function findBackground(
  id: string,
  brandHex: string,
): BackgroundOption | undefined {
  if (id === BRAND_GRAY_ID) return brandGray(brandHex)
  return STATIC_GRAYS.find((g) => g.id === id)
}

/** Ids aceitos além dos fundos de CSS do motor. */
export function isBackgroundId(id: string): boolean {
  return id === BRAND_GRAY_ID || STATIC_GRAYS.some((g) => g.id === id)
}

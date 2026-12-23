// Fundos oferecidos para a cor escolhida: o "Padrão" (o fundo de hoje com o
// brilho da cor, o `marca` do motor, que a tela mostra à parte) e cinco cinzas
// (src/lib/theme/grays.ts).
import {
  BRAND_GRAY_ID,
  DARKER_GRAYS,
  LIGHTER_GRAYS,
  RETIRED_GRAYS,
  STATIC_GRAYS,
  brandGray,
  type BackgroundOption,
} from './grays'

export type { BackgroundOption } from './grays'

/**
 * Os cinzas na ordem da tela, do mais claro para o mais escuro. O fundo que
 * saiu da lista só aparece para a empresa que já o usa (`current`).
 */
export function suggestBackgrounds(
  brandHex: string,
  current?: string,
): BackgroundOption[] {
  return [
    ...LIGHTER_GRAYS,
    brandGray(brandHex),
    ...DARKER_GRAYS,
    ...RETIRED_GRAYS.filter((g) => g.id === current),
  ]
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

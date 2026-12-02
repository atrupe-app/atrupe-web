// Cor em OKLCH com culori/fn (só os modos usados, ~7 kB gzip). Todas as
// conversões para texto de CSS passam por aqui: se o formato dos tokens mudar
// (canais `r g b` na mudança cores-e-contraste), troca-se `token` e só.
import {
  clampChroma,
  converter,
  differenceCiede2000,
  formatHex,
  modeLab65,
  modeLrgb,
  modeOklch,
  modeRgb,
  parse,
  useMode as registrarModo,
  wcagContrast,
  wcagLuminance,
  type Color,
  type Oklch,
} from 'culori/fn'

// `useMode` da culori registra um espaço de cor; não é um hook do React
registrarModo(modeRgb)
registrarModo(modeOklch)
// Contraste WCAG usa o RGB linear; ΔE2000 usa o Lab com branco D65
registrarModo(modeLrgb)
registrarModo(modeLab65)

const toOklch = converter('oklch')
const toRgb = converter('rgb')
const deltaE = differenceCiede2000()

export const WHITE = '#ffffff'
/** A tinta escura que o sistema já usa sobre a primária no tema escuro. */
export const INK_DARK = '#0c111d'
/** `--surface` no tema escuro. */
export const CARD_DARK = '#292929'

export type Lch = { l: number; c: number; h: number }

/** Cor em OKLCH ajustada ao gamut sRGB (reduz o croma, nunca troca a matiz). */
export function ok(l: number, c: number, h: number): Oklch {
  return clampChroma({ mode: 'oklch', l, c, h }, 'oklch') as Oklch
}

export function oklchOf(color: Color | string): Lch {
  const parsed = typeof color === 'string' ? parse(color) : color
  if (!parsed) throw new TypeError(`Invalid color: ${String(color)}`)
  const o = toOklch(parsed)
  return { l: o.l, c: o.c, h: o.h ?? 0 }
}

export const contrast = (a: Color | string, b: Color | string) =>
  wcagContrast(a as Color, b as Color)

export const hex = (color: Color) => formatHex(color).toUpperCase()

/** Luminância relativa (WCAG) de uma cor. */
export const luminance = (color: Color | string) =>
  wcagLuminance(color as Color)

/** Canais `r g b` (0-255) separados por espaço, para `rgb(var(--x) / 0.12)`. */
export function channels(color: Color): string {
  const { r, g, b } = toRgb(color)
  return [r, g, b]
    .map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255))
    .join(' ')
}

/**
 * Valor de um token de cor no formato vigente do sistema: `rgba(r, g, b, 1)`.
 * Único ponto a trocar quando os tokens passarem a canais.
 */
export function token(color: Color): string {
  return `rgba(${channels(color).split(' ').join(', ')}, 1)`
}

/** Cor com opacidade, para os gradientes de fundo. */
export function withAlpha(color: Color, alpha: number): string {
  return `rgba(${channels(color).split(' ').join(', ')}, ${alpha})`
}

export const distance = (a: Color | string, b: Color | string) =>
  deltaE(a as Color, b as Color)

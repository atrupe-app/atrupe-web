// Fundos da área de trabalho, todos em CSS puro: `background-image` com camadas
// de `radial-gradient`, sem imagem, sem JavaScript na tela e sem canvas. O menu
// de vidro (`.app-glass`) deixa transparecer. Geram-se a partir da cor da marca
// e da cor de apoio.
import { ok, oklchOf, withAlpha, type Lch } from './color'
import type { Palette } from './palette'
import { ATRUPE_BRAND } from './presets'
import type { ThemeBackground } from './types'
import type { Oklch } from 'culori/fn'

/** Cor de apoio: a 2ª cor do logo, ou um análogo a +40° se o logo tiver uma só. */
export function accentFor(p: Palette, accentHex: string | null): Oklch {
  if (accentHex)
    return ok(
      ...(Object.values(oklchOf(accentHex)) as [number, number, number]),
    )
  return ok(0.82, Math.min(p.chroma, 0.14), (p.hue + 40) % 360)
}

const GRAIN =
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E` +
  `%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E` +
  `%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .05 0'/%3E%3C/filter%3E` +
  `%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`

// O fundo `marca` da Atrupe (globals.css, `--ground-1…3`) é a referência:
// laranja da marca num canto, âmbar no oposto e um véu marinho; no escuro, uma
// ameixa no lugar do âmbar. Para outra cor, as mesmas camadas giram em volta
// dela: cada uma guarda a distância de matiz que tem do laranja, a sua
// luminosidade e um croma proporcional ao da marca (marca quase cinza, fundo
// quase cinza). Com o laranja, a conta devolve o gradiente de globals.css.
const REF = oklchOf(ATRUPE_BRAND)
const AMBER = oklchOf('#FAC849')
const PLUM = oklchOf('#803E70')
const NAVY = oklchOf('#021A2A')

function around(ref: Lch, brand: Lch): Oklch {
  const c = ref.c * Math.min(1, brand.c / REF.c)
  return ok(ref.l, c, (brand.h + ref.h - REF.h + 360) % 360)
}

/** As três camadas de cor do fundo `marca`, em variáveis (`--ground-1…3`). */
export function groundVars(brandHex: string, accentHex: string | null) {
  const b = oklchOf(brandHex)
  const brand = ok(b.l, b.c, b.h)
  // A 2ª cor do logo, quando houver, ocupa o canto do âmbar
  const side = accentHex
    ? ok(...(Object.values(oklchOf(accentHex)) as [number, number, number]))
    : around(AMBER, b)
  const veil = around(NAVY, b)
  return {
    light: [
      withAlpha(brand, 0.12),
      withAlpha(side, 0.16),
      withAlpha(veil, 0.05),
    ],
    dark: [
      withAlpha(brand, 0.16),
      withAlpha(around(PLUM, b), 0.22),
      withAlpha(veil, 0.55),
    ],
  }
}

interface Layer {
  image: string
  size?: string
}

/** Camadas dos fundos que não são o `marca`; null = o fundo é só o cinza da página. */
export function backgroundLayers(
  kind: Exclude<ThemeBackground, 'marca'>,
  p: Palette,
  accent: Oklch,
): { light: Layer; dark: Layer } | null {
  const s = p.scale['400']
  const pd = p.dark.primary
  if (kind === 'solido') return null
  if (kind === 'malha') {
    const third = ok(0.85, 0.1, (p.hue + 320) % 360)
    const thirdDark = ok(0.6, 0.1, (p.hue + 320) % 360)
    const fourth = ok(0.9, 0.06, (p.hue + 180) % 360)
    return {
      light: {
        image: `${GRAIN}, radial-gradient(900px 600px at 85% 5%, ${withAlpha(s, 0.16)}, transparent 65%), radial-gradient(800px 600px at 10% 90%, ${withAlpha(accent, 0.2)}, transparent 65%), radial-gradient(700px 500px at 60% 100%, ${withAlpha(third, 0.14)}, transparent 65%), radial-gradient(700px 520px at 0% 0%, ${withAlpha(fourth, 0.14)}, transparent 65%)`,
      },
      dark: {
        image: `${GRAIN}, radial-gradient(900px 600px at 85% 5%, ${withAlpha(s, 0.2)}, transparent 65%), radial-gradient(800px 600px at 10% 90%, ${withAlpha(accent, 0.14)}, transparent 65%), radial-gradient(700px 500px at 60% 100%, ${withAlpha(thirdDark, 0.16)}, transparent 65%)`,
      },
    }
  }
  // padrao: pontos na cor da marca, bem leves, com um brilho no canto
  return {
    light: {
      image: `radial-gradient(${withAlpha(p.scale['300'], 0.35)} 1px, transparent 1.2px), radial-gradient(1100px 700px at 100% 0%, ${withAlpha(s, 0.08)}, transparent 70%)`,
      size: '22px 22px, auto',
    },
    dark: {
      image: `radial-gradient(${withAlpha(pd, 0.18)} 1px, transparent 1.2px), radial-gradient(1100px 700px at 100% 0%, ${withAlpha(s, 0.12)}, transparent 70%)`,
      size: '22px 22px, auto',
    },
  }
}

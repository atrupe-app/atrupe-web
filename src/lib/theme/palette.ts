// Gera a paleta da marca: 11 tons no claro e 11 no escuro, em OKLCH, com três
// travas de contraste (WCAG 2 AA, 4,5:1 para texto). Qualquer cor entra;
// nenhuma sai ilegível. Função pura: mesma entrada e mesma versão, mesmo CSS.
import {
  CARD_DARK,
  INK_DARK,
  WHITE,
  contrast,
  ok,
  oklchOf,
  type Lch,
} from './color'
import type { Oklch } from 'culori/fn'

export const STEPS = [
  '25',
  '50',
  '100',
  '200',
  '300',
  '400',
  '500',
  '600',
  '700',
  '800',
  '900',
] as const
export type Step = (typeof STEPS)[number]

/** Luminosidade-alvo (OKLCH) de cada passo, calibrada na escala laranja atual. */
const L_LIGHT: Record<Step, number> = {
  '25': 0.985,
  '50': 0.968,
  '100': 0.932,
  '200': 0.878,
  '300': 0.8,
  '400': 0.69,
  '500': 0.6,
  '600': 0.53,
  '700': 0.46,
  '800': 0.39,
  '900': 0.31,
}
/** Quanto do croma da semente cada passo leva (curva em sino: cheio no meio). */
const C_FACTOR: Record<Step, number> = {
  '25': 0.08,
  '50': 0.16,
  '100': 0.3,
  '200': 0.5,
  '300': 0.75,
  '400': 1,
  '500': 1,
  '600': 0.95,
  '700': 0.85,
  '800': 0.75,
  '900': 0.62,
}

export interface Palette {
  /** Escala do tema claro. */
  scale: Record<Step, Oklch>
  /** Escala do tema escuro, mais a primária iluminada e seus estados. */
  dark: Record<Step, Oklch> & { primary: Oklch; hover: Oklch; active: Oklch }
  /** Tinta do texto sobre a marca no tema claro. */
  ink: 'light' | 'dark'
  /** Tom escuro da marca: sombras e véu do fundo. */
  deep: Oklch
  /** O 500 foi escurecido ou clareado para passar na trava do botão. */
  adjusted: boolean
  hue: number
  chroma: number
}

function darkenUntil(color: Lch, against: string | Oklch, min: number): Oklch {
  let { l } = color
  let cur = ok(l, color.c, color.h)
  while (contrast(cur, against) < min && l > 0.05) {
    l -= 0.005
    cur = ok(l, color.c, color.h)
  }
  return cur
}

function lightenUntil(color: Lch, against: string | Oklch, min: number): Oklch {
  let { l } = color
  let cur = ok(l, color.c, color.h)
  while (contrast(cur, against) < min && l < 0.98) {
    l += 0.005
    cur = ok(l, color.c, color.h)
  }
  return cur
}

export function buildPalette(brandHex: string): Palette {
  const seed = oklchOf(brandHex)
  const h = seed.h
  const c = Math.max(seed.c, 0)
  const seedOk = ok(seed.l, seed.c, h)

  // Trava 1 — o botão (500) é a cor da marca. Passa com texto branco: fica.
  // Falha por pouco: escurece até passar (laranja, verde vivo). Falha por
  // muito (amarelo, limão, ciano claro): mantém a cor e troca a tinta do
  // botão para escura, como o tema escuro do sistema já faz.
  let ink: 'light' | 'dark' = 'light'
  let b500 = seedOk
  let adjusted = false
  if (contrast(seedOk, WHITE) < 4.5) {
    const darker = darkenUntil(oklchOf(seedOk), WHITE, 4.5)
    if (seed.l - oklchOf(darker).l <= 0.1) {
      b500 = darker
      adjusted = true
    } else {
      ink = 'dark'
      if (contrast(seedOk, INK_DARK) < 4.5) {
        b500 = lightenUntil(oklchOf(seedOk), INK_DARK, 4.5)
        adjusted = true
      }
    }
  }
  const L5 = oklchOf(b500).l

  // Passos claros (25–400): alvos fixos; com um 500 muito claro, espalhados
  // entre o quase branco e o 500.
  const span = [0, 0.12, 0.28, 0.48, 0.68, 0.85]
  const scale = {} as Record<Step, Oklch>
  ;(['25', '50', '100', '200', '300', '400'] as const).forEach((s, i) => {
    const l = L5 < 0.66 ? L_LIGHT[s] : 0.985 - (0.985 - L5) * span[i]
    scale[s] = ok(l, c * C_FACTOR[s] * (c < 0.03 ? 1 : 1.1), h)
  })
  scale['500'] = b500
  // Escuros (600–900): descem a partir do 500, sem chegar no preto.
  const stepDown = Math.min(0.075, (L5 - 0.2) / 4)
  ;(['600', '700', '800', '900'] as const).forEach((s, i) => {
    scale[s] = ok(L5 - stepDown * (i + 1), c * C_FACTOR[s], h)
  })
  // Trava 2 — texto da marca (700) sobre o fundo claro da marca (50) ≥ 4,5:1.
  scale['700'] = darkenUntil(oklchOf(scale['700']), scale['50'], 4.5)
  // Trava 3 — o 600 também é texto (text-brand-600, 78 usos): ≥ 4,5:1 no branco.
  scale['600'] = darkenUntil(oklchOf(scale['600']), WHITE, 4.5)
  // A escala sempre desce: cada passo escuro abaixo do anterior.
  for (const [s, prev] of [
    ['700', '600'],
    ['800', '700'],
    ['900', '800'],
  ] as const) {
    const p = oklchOf(scale[prev])
    const cur = oklchOf(scale[s])
    if (cur.l > p.l - 0.05) scale[s] = ok(Math.max(p.l - 0.06, 0.16), cur.c, h)
  }

  // Tema escuro: superfícies tingidas (25–200), primária iluminada, textos claros.
  const card = oklchOf(CARD_DARK)
  const mixDark = (amt: number) =>
    ok(card.l + amt * 0.05, Math.min(c, 0.12) * amt, h)
  let primary = lightenUntil(
    oklchOf(ok(Math.max(seed.l, 0.7), Math.min(seed.c, 0.2), h)),
    CARD_DARK,
    4.5,
  )
  if (contrast(primary, INK_DARK) < 4.5)
    primary = lightenUntil(oklchOf(primary), INK_DARK, 4.5)
  const pk = oklchOf(primary)
  const dark = {
    '25': mixDark(0.35),
    '50': mixDark(0.6),
    '100': mixDark(0.95),
    '200': mixDark(1.4),
    '300': scale['300'],
    '400': primary,
    '500': primary,
    '600': lightenUntil(oklchOf(scale['300']), CARD_DARK, 4.5),
    '700': scale['200'],
    '800': scale['100'],
    '900': scale['50'],
    primary,
    hover: ok(pk.l + 0.04, pk.c, h),
    active: ok(pk.l - 0.03, pk.c, h),
  }
  const deep = ok(0.22, Math.min(c, 0.05), h)

  return { scale, dark, ink, deep, adjusted, hue: h, chroma: c }
}

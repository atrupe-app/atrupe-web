// Os cinzas de fundo, a partir de como marcas que trabalham com cinza resolvem
// o fundo da área de trabalho. Cada um é um degradê quase imperceptível entre
// dois tons próximos (dá profundidade sem virar cor). Todos passam na trava de
// contraste do fundo (texto secundário ≥ 4,5:1 no claro e no escuro; teste).
//
// - Neutro: cinza sem matiz, como o fundo do Geist (Vercel), #FBFBFA.
// - Agrupado: o systemGroupedBackground da Apple, #F2F2F7, levemente frio.
// - Papel: o off-white quente do Notion, #F7F6F3 (escuro #191919).
// - Ardósia: o cinza azulado do GitHub e da Stripe, #F6F8FA (escuro #0D1117).
// - Cinza da marca: como o tema do Linear, um cinza com uma pitada da matiz
//   da cor escolhida; calculado na hora.
import { hex, luminance, ok, oklchOf } from './color'

/** O que a tela e o CSS precisam de um fundo. */
export interface BackgroundOption {
  id: string
  name: string
  light: string
  dark: string
}

const linear = (deg: number, a: string, b: string) =>
  `linear-gradient(${deg}deg, ${a} 0%, ${b} 100%)`

export const STATIC_GRAYS: readonly BackgroundOption[] = [
  {
    id: 'cz-neutro',
    name: 'Neutro',
    light: linear(180, '#FBFBFA', '#F3F3F2'),
    dark: linear(180, '#111111', '#0A0A0A'),
  },
  {
    id: 'cz-agrupado',
    name: 'Agrupado',
    light: linear(180, '#F7F7FA', '#F2F2F7'),
    dark: linear(180, '#1C1C1E', '#000000'),
  },
  {
    id: 'cz-papel',
    name: 'Papel',
    light: linear(180, '#FBFBF9', '#F7F6F3'),
    dark: linear(180, '#202020', '#191919'),
  },
  {
    id: 'cz-ardosia',
    name: 'Ardósia',
    light: linear(180, '#F9FAFB', '#F1F4F8'),
    dark: linear(180, '#161B22', '#0D1117'),
  },
]

export const BRAND_GRAY_ID = 'cz-marca'

/** Luminância mínima no claro e máxima no escuro (as travas do fundo). */
const LIGHT_MIN = 0.728
const DARK_MAX = 0.052

function locked(l: number, c: number, h: number, mode: 'light' | 'dark') {
  let color = ok(l, c, h)
  for (let i = 0; i < 400; i++) {
    const y = luminance(color)
    if (mode === 'light' ? y >= LIGHT_MIN : y <= DARK_MAX) break
    l =
      mode === 'light' ? Math.min(0.995, l + 0.003) : Math.max(0.05, l - 0.003)
    color = ok(l, c, h)
  }
  return hex(color)
}

/** Cinza com uma pitada da matiz da marca (croma baixo, como o Linear). */
export function brandGray(brandHex: string): BackgroundOption {
  const { h } = oklchOf(brandHex)
  return {
    id: BRAND_GRAY_ID,
    name: 'Cinza da marca',
    light: linear(
      180,
      locked(0.982, 0.006, h, 'light'),
      locked(0.958, 0.01, h, 'light'),
    ),
    dark: linear(
      180,
      locked(0.21, 0.012, h, 'dark'),
      locked(0.165, 0.01, h, 'dark'),
    ),
  }
}

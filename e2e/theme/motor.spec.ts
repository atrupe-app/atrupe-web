import { test, expect } from '@playwright/test'

import {
  ATRUPE_BRAND,
  BRAND_PRESETS,
  STEPS,
  brandWarnings,
  colorsFromPixels,
  STATIC_GRAYS,
  brandGray,
  findBackground,
  suggestBackgrounds,
  parseThemeCookie,
  themeCookieName,
  buildPalette,
  contrast,
  distance,
  hex,
  parseCompanyTheme,
  themeCss,
} from '../../src/lib/theme'
import { CARD_DARK, INK_DARK, WHITE, oklchOf } from '../../src/lib/theme/color'
import { groundVars } from '../../src/lib/theme/background'

/**
 * Motor de tema do whitelabel: as três travas de contraste valem para qualquer
 * cor de marca, inclusive as difíceis (amarelos, cianos, quase pretos, quase
 * brancos). Funções puras: roda sem navegador e sem servidor
 * (`npm run test:tema`, playwright.theme.config.ts).
 */
const CORES_DIFICEIS: Record<string, string> = {
  'amarelo puro': '#FFD400',
  'amarelo sol': '#F5B700',
  ouro: '#FFC107',
  limão: '#C6FF00',
  lima: '#CDDC39',
  'ciano elétrico': '#00E5FF',
  ciano: '#00BCD4',
  'azul-claro': '#4FC3F7',
  'verde vivo': '#00C853',
  'verde floresta': '#2E7D32',
  'rosa choque': '#FF4081',
  magenta: '#FF00FF',
  roxo: '#6200EA',
  vermelho: '#D50000',
  marrom: '#5D4037',
  'laranja Atrupe': '#EF4123',
  'azul marinho': '#1D3F9E',
  branco: '#FFFFFF',
  'quase branco': '#F8F8F8',
  'cinza médio': '#808080',
  'quase preto': '#111111',
  preto: '#000000',
}

// A escala feita à mão que vale hoje (globals.css, tema claro)
const LARANJA_DE_HOJE: Record<string, string> = {
  '25': '#FDF9F8',
  '50': '#FDF0ED',
  '100': '#FDE1DA',
  '200': '#FEC4B7',
  '300': '#FE9D87',
  '400': '#EF4123',
  '500': '#DC340A',
  '600': '#C02D07',
  '700': '#A42405',
  '800': '#831B03',
  '900': '#601101',
}

for (const [nome, cor] of Object.entries(CORES_DIFICEIS)) {
  test(`travas de contraste: ${nome} ${cor}`, () => {
    const p = buildPalette(cor)

    // 1 · Botão: a tinta do botão passa de 4,5:1 sobre a cor da marca
    const tinta = p.ink === 'light' ? WHITE : INK_DARK
    expect(contrast(p.scale['500'], tinta)).toBeGreaterThanOrEqual(4.5)

    // 2 · Texto da marca (700) sobre o fundo da marca (50), e o 600 no branco
    expect(contrast(p.scale['700'], p.scale['50'])).toBeGreaterThanOrEqual(4.5)
    expect(contrast(p.scale['600'], WHITE)).toBeGreaterThanOrEqual(4.5)

    // 3 · Tema escuro: primária com a tinta escura e contra o cartão
    expect(contrast(p.dark.primary, INK_DARK)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(p.dark.primary, CARD_DARK)).toBeGreaterThanOrEqual(3)

    // A escala só desce, do quase branco ao escuro. Nas cores extremas (quase
    // pretas ou quase brancas) ela não tem para onde descer ou subir, e só o
    // contraste é garantido; a tela de cores avisa e oferece cores prontas.
    const semente = oklchOf(cor).l
    if (semente > 0.25 && semente < 0.97) {
      const l = STEPS.map((s) => p.scale[s].l)
      for (let i = 1; i < l.length; i++)
        expect(l[i]).toBeLessThanOrEqual(l[i - 1] + 1e-9)
    }
  })
}

test('o CSS gerado nunca carrega marcação nem script', () => {
  for (const background of ['marca', 'solido', 'malha', 'padrao'] as const) {
    for (const cor of Object.values(CORES_DIFICEIS)) {
      const css = themeCss({ engine: 1, brand: cor, accent: null, background })
      expect(css).not.toContain('<')
      expect(css).not.toMatch(/javascript|expression\(|@import/i)
    }
  }
})

test('fundo "marca" usa as variáveis; os outros trocam o background-image', () => {
  const base = { engine: 1, brand: '#1D3F9E', accent: '#F5B700' }
  const marca = themeCss({ ...base, background: 'marca' })
  expect(marca).toContain('--ground-1:')
  expect(marca).toContain('--shadow-tint:')
  expect(marca).not.toContain('.app-ground')
  expect(themeCss({ ...base, background: 'malha' })).toContain('.app-ground')
  expect(themeCss({ ...base, background: 'solido' })).toContain(
    'background-image: none',
  )
})

test('parseCompanyTheme só deixa passar hex, fundo da lista e versão inteira', () => {
  expect(parseCompanyTheme(null)).toBeNull()
  expect(parseCompanyTheme('#FF0000')).toBeNull()
  expect(parseCompanyTheme({ brand: 'red' })).toBeNull()
  expect(parseCompanyTheme({ brand: '#12345' })).toBeNull()
  expect(parseCompanyTheme({ brand: '</style><script>' })).toBeNull()
  expect(
    parseCompanyTheme({
      brand: '#1d3f9e',
      accent: 'x',
      background: 'xx',
      engine: 1.5,
    }),
  ).toEqual({
    engine: 1,
    brand: '#1D3F9E',
    accent: null,
    background: 'marca',
  })
})

test('o mesmo tema gera sempre o mesmo CSS (determinístico)', () => {
  const t = {
    engine: 1,
    brand: '#F5B700',
    accent: null,
    background: 'malha',
  } as const
  expect(themeCss(t)).toBe(themeCss(t))
})

test('refaz a escala laranja de hoje a partir de #EF4123 (ΔE2000 por tom)', () => {
  const p = buildPalette('#EF4123')
  const delta: Record<string, number> = {}
  for (const s of STEPS)
    delta[s] = distance(hex(p.scale[s]), LARANJA_DE_HOJE[s])
  console.log(
    'ΔE por tom:',
    JSON.stringify(delta, (_, v) =>
      typeof v === 'number' ? +v.toFixed(2) : v,
    ),
  )
  // Até 3,5 só se vê lado a lado. O 400 da escala de hoje é o laranja exato
  // do site, e o motor entrega a cor escolhida ajustada ao botão: é a única
  // diferença visível (a implementação cobre com a regra "mais clara que o
  // botão entra no 400 sem ajuste").
  for (const s of STEPS.filter((x) => x !== '400'))
    expect(delta[s]).toBeLessThanOrEqual(3.5)
})

test.describe('Cor da marca: avisos, cores prontas e texto na marca', () => {
  test('nenhuma cor pronta dispara aviso de cor de significado', () => {
    for (const p of BRAND_PRESETS) {
      const w = brandWarnings(p.hex).filter((x) => x !== 'light')
      expect(w, p.name).toEqual([])
    }
  })

  test('o laranja da Atrupe não avisa nada; o amarelo avisa cor clara', () => {
    expect(brandWarnings(ATRUPE_BRAND)).toEqual([])
    expect(brandWarnings('#F7C600')).toEqual(['light'])
  })

  test('vermelho de erro e verde de sucesso avisam a cor parecida', () => {
    expect(brandWarnings('#D92D20')).toContain('error')
    expect(brandWarnings('#12B76A')).toContain('success')
  })

  test('cor clara: text-brand lê o 600, que passa no branco', () => {
    const css = themeCss(parseCompanyTheme({ brand: '#F7C600' })!)
    const m = css.match(/\.text-brand, [^{]*\{ color: rgba\(([^)]*)\)/)
    expect(m, 'regra de text-brand').not.toBeNull()
    const [r, g, b] = m![1].split(',').map((v) => Number(v))
    expect(contrast(`rgb(${r}, ${g}, ${b})`, WHITE)).toBeGreaterThanOrEqual(4.5)
  })

  test('cor escura: não escreve regra de text-brand', () => {
    expect(themeCss(parseCompanyTheme({ brand: '#1D3F9E' })!)).not.toContain(
      '.text-brand',
    )
  })
})

test.describe('Extração de cor do logo', () => {
  /** Imagem 40x40 feita de faixas [cor, pixels]; transparente onde falta. */
  const img = (faixas: [string, number][]) => {
    const rgba = new Uint8ClampedArray(40 * 40 * 4)
    let i = 0
    for (const [cor, n] of faixas)
      for (let k = 0; k < n; k++, i += 4) {
        const v = parseInt(cor.slice(1), 16)
        rgba.set([(v >> 16) & 255, (v >> 8) & 255, v & 255, 255], i)
      }
    return rgba
  }

  test('logo azul com texto cinza: a primeira sugestão é o azul', () => {
    const cores = colorsFromPixels(
      img([
        ['#1D3F9E', 500],
        ['#555555', 300],
      ]),
    )
    expect(cores.length).toBeGreaterThan(0)
    expect(distance(cores[0], '#1D3F9E')).toBeLessThan(6)
  })

  test('logo de duas cores: traz as duas, sem o cinza', () => {
    const cores = colorsFromPixels(
      img([
        ['#7B2D8E', 500],
        ['#FF7A59', 150],
        ['#4A4A4A', 300],
      ]),
    )
    expect(cores.some((c) => distance(c, '#7B2D8E') < 8)).toBe(true)
    expect(cores.some((c) => distance(c, '#FF7A59') < 8)).toBe(true)
    expect(cores.every((c) => oklchOf(c).c >= 0.04)).toBe(true)
  })

  test('logo preto, branco ou cinza: nenhuma cor', () => {
    expect(
      colorsFromPixels(
        img([
          ['#111111', 400],
          ['#FFFFFF', 400],
          ['#8A8A8A', 200],
        ]),
      ),
    ).toEqual([])
  })

  test('pixel transparente não conta; imagem vazia não dá cor', () => {
    expect(colorsFromPixels(new Uint8ClampedArray(40 * 40 * 4))).toEqual([])
    expect(colorsFromPixels(new Uint8ClampedArray(0))).toEqual([])
  })
})

test.describe('Cor salva no navegador (cookie provisório)', () => {
  test('lê o tema gravado e recusa qualquer coisa fora do formato', () => {
    const t = { engine: 1, brand: '#1D3F9E', accent: null, background: 'marca' }
    expect(parseThemeCookie(encodeURIComponent(JSON.stringify(t)))).toEqual(t)
    expect(parseThemeCookie(undefined)).toBeNull()
    expect(parseThemeCookie('lixo')).toBeNull()
    expect(
      parseThemeCookie(
        encodeURIComponent(JSON.stringify({ brand: 'red;}</style><script>' })),
      ),
    ).toBeNull()
  })

  test('o nome do cookie só leva letras, números, - e _', () => {
    expect(themeCookieName('abc-123_X')).toBe('atrupe-cor-abc-123_X')
    expect(themeCookieName('a;b=c d')).toBe('atrupe-cor-abcd')
  })
})

test.describe('Fundos: Padrão e cinco cinzas', () => {
  const cores = (css: string) => css.match(/#[0-9a-f]{6}/gi) ?? []
  const passa = (css: string, texto: string, id: string) => {
    for (const c of cores(css))
      expect(contrast(texto, c), `${id} ${c}`).toBeGreaterThanOrEqual(4.5)
  }
  const marcas = ['#EF4123', '#52525B', '#F7C600', '#03F4DC', '#1D3F9E']
  for (let h = 0; h < 360; h += 30) marcas.push(`oklch(0.6 0.15 ${h})`)

  test('os cinzas fixos passam na trava, no claro e no escuro', () => {
    expect(STATIC_GRAYS.map((g) => g.id)).toEqual([
      'cz-neutro',
      'cz-agrupado',
      'cz-papel',
      'cz-ardosia',
    ])
    for (const g of STATIC_GRAYS) {
      passa(g.light, '#616161', g.id)
      passa(g.dark, '#adadad', g.id)
    }
  })

  test('o cinza da marca passa na trava para qualquer cor', () => {
    for (const m of marcas) {
      const b = brandGray(m)
      passa(b.light, '#616161', `${b.id} ${m}`)
      passa(b.dark, '#adadad', `${b.id} ${m}`)
    }
  })

  test('o cinza da marca é cinza: croma baixo em toda parada', () => {
    for (const m of marcas)
      for (const c of cores(brandGray(m).light))
        expect(oklchOf(c).c, `${m} ${c}`).toBeLessThan(0.02)
  })

  test('opções da tela: cinco cinzas (o Padrão a tela mostra à parte)', () => {
    expect(suggestBackgrounds('#1D3F9E').map((b) => b.id)).toEqual([
      'cz-marca',
      'cz-neutro',
      'cz-agrupado',
      'cz-papel',
      'cz-ardosia',
    ])
  })

  test('cor padrão com outro fundo: só o fundo muda, a escala laranja fica a de hoje', () => {
    const css = themeCss(
      parseCompanyTheme({
        engine: 1,
        brand: '#EF4123',
        accent: null,
        background: 'cz-papel',
      })!,
    )
    expect(css).toContain(findBackground('cz-papel', '#EF4123')!.light)
    expect(css).not.toContain('--brand-')
    expect(
      themeCss(
        parseCompanyTheme({
          engine: 1,
          brand: '#EF4123',
          accent: null,
          background: 'marca',
        })!,
      ),
    ).toBe('')
  })

  test('validador aceita os cinzas que existem, e só eles', () => {
    const base = { engine: 1, brand: '#1D3F9E', accent: null }
    for (const ok of ['cz-marca', 'cz-neutro', 'cz-ardosia'])
      expect(parseCompanyTheme({ ...base, background: ok })?.background).toBe(
        ok,
      )
    // mesh-1 era o Aurora, retirado em 30/11/2026: quem o salvou volta ao Padrão
    for (const no of [
      'mesh-1',
      'mesh-2',
      'wg-001',
      'cq-1',
      'cz-xyz',
      'cz-papel;}',
    ])
      expect(parseCompanyTheme({ ...base, background: no })?.background).toBe(
        'marca',
      )
    const css = themeCss(
      parseCompanyTheme({ ...base, background: 'cz-papel' })!,
    )
    expect(css).toContain('linear-gradient')
    expect(css).not.toMatch(/url\(|<|>/)
  })
})

test.describe('Fundo Padrão: a lógica do gradiente da Atrupe para qualquer cor', () => {
  const rgba = (v: string) => v.match(/[\d.]+/g)!.map(Number)

  test('com o laranja, a conta devolve o gradiente de globals.css', () => {
    const g = groundVars('#EF4123', null)
    const perto = (a: string, b: string) =>
      rgba(a).forEach((n, i) =>
        expect(Math.abs(n - rgba(b)[i]), `${a} ≈ ${b}`).toBeLessThanOrEqual(1),
      )
    ;[
      'rgba(239, 65, 35, 0.12)',
      'rgba(250, 200, 73, 0.16)',
      'rgba(2, 26, 42, 0.05)',
    ].forEach((v, i) => perto(g.light[i], v))
    ;[
      'rgba(239, 65, 35, 0.16)',
      'rgba(128, 62, 112, 0.22)',
      'rgba(2, 26, 42, 0.55)',
    ].forEach((v, i) => perto(g.dark[i], v))
  })

  test('outra cor: as camadas giram com a marca e guardam a distância do laranja', () => {
    const g = groundVars('#1D3F9E', null)
    const h = (v: string) => {
      const [r, gg, b] = rgba(v)
      return oklchOf(`rgb(${r}, ${gg}, ${b})`).h
    }
    const giro = (oklchOf('#1D3F9E').h - oklchOf('#EF4123').h + 360) % 360
    const amber = (oklchOf('#FAC849').h + giro) % 360
    expect(Math.abs(h(g.light[1]) - amber)).toBeLessThan(6)
    expect(rgba(g.light[0]).slice(0, 3)).toEqual([29, 63, 158])
  })

  test('marca quase cinza: o fundo fica quase cinza', () => {
    const g = groundVars('#52525B', null)
    for (const v of [...g.light, ...g.dark]) {
      const [r, gg, b] = rgba(v)
      expect(oklchOf(`rgb(${r}, ${gg}, ${b})`).c, v).toBeLessThan(0.05)
    }
  })

  test('a 2ª cor do logo ocupa o canto do âmbar', () => {
    expect(groundVars('#1D3F9E', '#F5B700').light[1]).toBe(
      'rgba(245, 183, 0, 0.16)',
    )
  })
})

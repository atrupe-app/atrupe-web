import type { Config } from 'tailwindcss'
import plugin from 'tailwindcss/plugin'

import { typographyRoles } from './tailwind/typography-roles'
import { iconSpacing } from './src/lib/icon-sizes'

// Tema escuro — design/openspec/changes/tema-claro-escuro (Decisões 3 e 6)

// Paletas padrão do Tailwind em uso viram variáveis: no claro valem os valores
// do Tailwind (nada muda); no escuro, os de globals.css (.dark)
const TAILWIND_PALETTES = [
  'red',
  'green',
  'amber',
  'emerald',
  'yellow',
  'neutral',
  'slate',
  'violet',
]
const TAILWIND_SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]

// Variáveis em canais RGB para manter as classes com opacidade (`/50`)
const tailwindPaletteColors = Object.fromEntries(
  TAILWIND_PALETTES.map((name) => [
    name,
    Object.fromEntries(
      TAILWIND_SHADES.map((shade) => [
        shade,
        `rgb(var(--${name}-${shade}) / <alpha-value>)`,
      ]),
    ),
  ]),
)

// Fundo de tom 600–900 é preenchimento sólido (botão, marcação): no escuro
// mantém a cor do claro pela variável -fill, que só existe em .dark
const fill = (token: string) => `var(--${token}-fill, var(--${token}))`
const fillRgb = (token: string) =>
  `rgb(var(--${token}-fill, var(--${token})) / <alpha-value>)`

// [prefixo da classe, prefixo da variável]
const SOLID_FILL_FAMILIES = [
  ['gray-', 'gray-'],
  ['brand-', 'brand-'],
  ['error-', 'error-'],
  ['warning-', 'warning-'],
  ['success-', 'success-'],
  ['blue-', 'blue-'],
  ['indigo-', 'indigo-'],
  ['purple-', 'purple-'],
  ['pink-', 'pink-'],
  ['orange-', 'orange-'],
  ['ros-', 'ros-'],
  ['rose-', 'ros-'],
  ['blue-gray', 'blue-gray'],
  ['blue-gray-', 'blue-gray'],
  ['blue-light', 'blue-light'],
  ['blue-light-', 'blue-light'],
]

const solidFills = {
  // `bg-brand` (botão `default`) também é preenchimento: no escuro usa a
  // primária do tema escuro (--brand-500-fill)
  brand: fill('brand-500'),
  'brand-500': fill('brand-500'),
  // `bg-gray` (botão `neutral`, texto branco) também: mantém o cinza do claro
  gray: fill('gray-500'),
  'gray-500': fill('gray-500'),
  ...Object.fromEntries(
    SOLID_FILL_FAMILIES.flatMap(([classPrefix, varPrefix]) =>
      [600, 700, 800, 900].map((shade) => [
        `${classPrefix}${shade}`,
        fill(`${varPrefix}${shade}`),
      ]),
    ),
  ),
  ...Object.fromEntries(
    TAILWIND_PALETTES.map((name) => [
      name,
      Object.fromEntries(
        [600, 700, 800, 900, 950].map((shade) => [
          shade,
          fillRgb(`${name}-${shade}`),
        ]),
      ),
    ]),
  ),
}

const config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  prefix: '',
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      // Ícones (design/openspec, icones): `size-icon-sm|md|lg` lidos de
      // src/lib/icon-sizes.ts, a mesma fonte do componente Icon. Servem para
      // o contêiner que força o tamanho do SVG filho, como o botão.
      spacing: iconSpacing,
      // `white` como fundo, borda, anel ou divisória é superfície: escurece no
      // tema escuro. Como cor de texto (`text-white`) continua branco.
      backgroundColor: {
        white: 'var(--surface)',
        // Camada sobreposta (menu, modal, aviso): no escuro, mais clara que o cartão
        'surface-raised': 'var(--surface-raised)',
        // Véus do Fluent (hover e seleção) que funcionam sobre qualquer fundo
        'fill-hover': 'var(--fill-hover)',
        'fill-selected': 'var(--fill-selected)',
        // gray-200/300 como fundo (trilho, base de aba) é recuado: no escuro fica
        // abaixo da página; como borda segue a escala comum
        'gray-200': 'var(--gray-200-bg, var(--gray-200))',
        'gray-300': 'var(--gray-300-bg, var(--gray-300))',
        ...solidFills,
      },
      // Linhas e contornos em cinza claro têm cor própria no escuro
      // (--line-*): lá, o cinza da escala fica colado no fundo do cartão e a
      // linha some. No claro, valem os mesmos tons da escala
      borderColor: {
        DEFAULT: 'var(--gray-500)',
        white: 'var(--surface)',
        'gray-50': 'var(--line-50, var(--gray-50))',
        'gray-60': 'var(--line-60, var(--gray-60))',
        'gray-100': 'var(--line-100, var(--gray-100))',
        'gray-200': 'var(--line-200, var(--gray-200))',
        'gray-300': 'var(--line-300, var(--gray-300))',
      },
      divideColor: {
        white: 'var(--surface)',
        'gray-100': 'var(--line-100, var(--gray-100))',
        'gray-200': 'var(--line-200, var(--gray-200))',
      },
      ringColor: { white: 'var(--surface)' },
      ringOffsetColor: { white: 'var(--surface)' },
      // Gradiente segue a regra do fundo: tons 600–900 mantêm a cor do claro
      gradientColorStops: { white: 'var(--surface)', ...solidFills },
      colors: {
        ...tailwindPaletteColors,
        // Tinta sobre a primária: branca no claro, escura sobre a primária iluminada do escuro
        'on-primary': 'var(--on-primary)',
        black: 'var(--black)',
        'blue-100': 'var(--blue-100)',
        'blue-200': 'var(--blue-200)',
        'blue-25': 'var(--blue-25)',
        'blue-300': 'var(--blue-300)',
        'blue-400': 'var(--blue-400)',
        'blue-50': 'var(--blue-50)',
        'blue-500': 'var(--blue-500)',
        'blue-600': 'var(--blue-600)',
        'blue-700': 'var(--blue-700)',
        'blue-800': 'var(--blue-800)',
        'blue-900': 'var(--blue-900)',
        'blue-gray100': 'var(--blue-gray100)',
        'blue-gray200': 'var(--blue-gray200)',
        'blue-gray25': 'var(--blue-gray25)',
        'blue-gray300': 'var(--blue-gray300)',
        'blue-gray400': 'var(--blue-gray400)',
        'blue-gray50': 'var(--blue-gray50)',
        'blue-gray500': 'var(--blue-gray500)',
        'blue-gray600': 'var(--blue-gray600)',
        'blue-gray700': 'var(--blue-gray700)',
        'blue-gray800': 'var(--blue-gray800)',
        'blue-gray900': 'var(--blue-gray900)',
        'blue-light100': 'var(--blue-light100)',
        'blue-light200': 'var(--blue-light200)',
        'blue-light25': 'var(--blue-light25)',
        'blue-light300': 'var(--blue-light300)',
        'blue-light400': 'var(--blue-light400)',
        'blue-light50': 'var(--blue-light50)',
        'blue-light500': 'var(--blue-light500)',
        'blue-light600': 'var(--blue-light600)',
        'blue-light700': 'var(--blue-light700)',
        'blue-light800': 'var(--blue-light800)',
        'blue-light900': 'var(--blue-light900)',
        'brand-100': 'var(--brand-100)',
        'brand-200': 'var(--brand-200)',
        'brand-25': 'var(--brand-25)',
        'brand-300': 'var(--brand-300)',
        'brand-400': 'var(--brand-400)',
        'brand-50': 'var(--brand-50)',
        'brand-500': 'var(--brand-500)',
        'brand-600': 'var(--brand-600)',
        'brand-700': 'var(--brand-700)',
        'brand-800': 'var(--brand-800)',
        'brand-900': 'var(--brand-900)',
        'error-100': 'var(--error-100)',
        'error-200': 'var(--error-200)',
        'error-25': 'var(--error-25)',
        'error-300': 'var(--error-300)',
        'error-400': 'var(--error-400)',
        'error-50': 'var(--error-50)',
        'error-500': 'var(--error-500)',
        'error-600': 'var(--error-600)',
        'error-700': 'var(--error-700)',
        'error-800': 'var(--error-800)',
        'error-900': 'var(--error-900)',
        'focus-ring': 'var(--focus-ring)',
        'gray-100': 'var(--gray-100)',
        'gray-200': 'var(--gray-200)',
        'gray-25': 'var(--gray-25)',
        'gray-300': 'var(--gray-300)',
        'gray-400': 'var(--gray-400)',
        'gray-50': 'var(--gray-50)',
        'gray-60': 'var(--gray-60)',
        'gray-500': 'var(--gray-500)',
        'gray-600': 'var(--gray-600)',
        'gray-700': 'var(--gray-700)',
        'gray-800': 'var(--gray-800)',
        'gray-900': 'var(--gray-900)',
        'indigo-100': 'var(--indigo-100)',
        'indigo-200': 'var(--indigo-200)',
        'indigo-25': 'var(--indigo-25)',
        'indigo-300': 'var(--indigo-300)',
        'indigo-400': 'var(--indigo-400)',
        'indigo-50': 'var(--indigo-50)',
        'indigo-500': 'var(--indigo-500)',
        'indigo-600': 'var(--indigo-600)',
        'indigo-700': 'var(--indigo-700)',
        'indigo-800': 'var(--indigo-800)',
        'indigo-900': 'var(--indigo-900)',
        'orange-100': 'var(--orange-100)',
        'orange-200': 'var(--orange-200)',
        'orange-25': 'var(--orange-25)',
        'orange-300': 'var(--orange-300)',
        'orange-400': 'var(--orange-400)',
        'orange-50': 'var(--orange-50)',
        'orange-500': 'var(--orange-500)',
        'orange-600': 'var(--orange-600)',
        'orange-700': 'var(--orange-700)',
        'orange-800': 'var(--orange-800)',
        'orange-900': 'var(--orange-900)',
        'pink-100': 'var(--pink-100)',
        'pink-200': 'var(--pink-200)',
        'pink-25': 'var(--pink-25)',
        'pink-300': 'var(--pink-300)',
        'pink-400': 'var(--pink-400)',
        'pink-50': 'var(--pink-50)',
        'pink-500': 'var(--pink-500)',
        'pink-600': 'var(--pink-600)',
        'pink-700': 'var(--pink-700)',
        'pink-800': 'var(--pink-800)',
        'pink-900': 'var(--pink-900)',
        'purple-100': 'var(--purple-100)',
        'purple-200': 'var(--purple-200)',
        'purple-25': 'var(--purple-25)',
        'purple-300': 'var(--purple-300)',
        'purple-400': 'var(--purple-400)',
        'purple-50': 'var(--purple-50)',
        'purple-500': 'var(--purple-500)',
        'purple-600': 'var(--purple-600)',
        'purple-700': 'var(--purple-700)',
        'purple-800': 'var(--purple-800)',
        'purple-900': 'var(--purple-900)',
        'ros-100': 'var(--ros-100)',
        'ros-200': 'var(--ros-200)',
        'ros-25': 'var(--ros-25)',
        'ros-300': 'var(--ros-300)',
        'ros-400': 'var(--ros-400)',
        'ros-50': 'var(--ros-50)',
        'ros-500': 'var(--ros-500)',
        'ros-600': 'var(--ros-600)',
        'ros-700': 'var(--ros-700)',
        'ros-800': 'var(--ros-800)',
        'ros-900': 'var(--ros-900)',
        'success-100': 'var(--success-100)',
        'success-200': 'var(--success-200)',
        'success-25': 'var(--success-25)',
        'success-300': 'var(--success-300)',
        'success-400': 'var(--success-400)',
        'success-50': 'var(--success-50)',
        'success-500': 'var(--success-500)',
        'success-600': 'var(--success-600)',
        'success-700': 'var(--success-700)',
        'success-800': 'var(--success-800)',
        'success-900': 'var(--success-900)',
        'warning-100': 'var(--warning-100)',
        'warning-200': 'var(--warning-200)',
        'warning-25': 'var(--warning-25)',
        'warning-300': 'var(--warning-300)',
        'warning-400': 'var(--warning-400)',
        'warning-50': 'var(--warning-50)',
        'warning-500': 'var(--warning-500)',
        'warning-600': 'var(--warning-600)',
        'warning-700': 'var(--warning-700)',
        'warning-800': 'var(--warning-800)',
        'warning-900': 'var(--warning-900)',
        white: 'var(--white)',
        gray: 'var(--gray-500)',
        brand: 'var(--brand-500)',
        error: 'var(--error-500)',
        warning: 'var(--warning-500)',
        success: 'var(--success-500)',
        blue: 'var(--blue-500)',
        indigo: 'var(--indigo-500)',
        purple: 'var(--purple-500)',
        pink: 'var(--pink-500)',
        rose: 'var(--ros-500)',
        ros: 'var(--ros-500)',
        orange: 'var(--orange-500)',
        logo: '#EF4123',
        'blue-gray-100': 'var(--blue-gray100)',
        'blue-gray-200': 'var(--blue-gray200)',
        'blue-gray-25': 'var(--blue-gray25)',
        'blue-gray-300': 'var(--blue-gray300)',
        'blue-gray-400': 'var(--blue-gray400)',
        'blue-gray-50': 'var(--blue-gray50)',
        'blue-gray-500': 'var(--blue-gray500)',
        'blue-gray-600': 'var(--blue-gray600)',
        'blue-gray-700': 'var(--blue-gray700)',
        'blue-gray-800': 'var(--blue-gray800)',
        'blue-gray-900': 'var(--blue-gray900)',
        'blue-light-100': 'var(--blue-light100)',
        'blue-light-200': 'var(--blue-light200)',
        'blue-light-25': 'var(--blue-light25)',
        'blue-light-300': 'var(--blue-light300)',
        'blue-light-400': 'var(--blue-light400)',
        'blue-light-50': 'var(--blue-light50)',
        'blue-light-500': 'var(--blue-light500)',
        'blue-light-600': 'var(--blue-light600)',
        'blue-light-700': 'var(--blue-light700)',
        'blue-light-800': 'var(--blue-light800)',
        'blue-light-900': 'var(--blue-light900)',
        'rose-100': 'var(--ros-100)',
        'rose-200': 'var(--ros-200)',
        'rose-25': 'var(--ros-25)',
        'rose-300': 'var(--ros-300)',
        'rose-400': 'var(--ros-400)',
        'rose-50': 'var(--ros-50)',
        'rose-500': 'var(--ros-500)',
        'rose-600': 'var(--ros-600)',
        'rose-700': 'var(--ros-700)',
        'rose-800': 'var(--ros-800)',
        'rose-900': 'var(--ros-900)',
      },
      boxShadow: {
        // Escala do Figma (design.md §2.5): substitui as sombras padrão do Tailwind
        // para que `shadow-sm`, `shadow-lg` etc. usem os valores do design system.
        xs: 'var(--shadow-xs)',
        sm: 'var(--shadow-sm)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
        xl: 'var(--shadow-xl)',
        '2xl': 'var(--shadow-2xl)',
        '3xl': 'var(--shadow-3xl)',
        // Aba segmentada ativa (Shadows/sm-strong)
        'sm-strong': 'var(--shadow-sm-strong)',
        'focus-ring-4px-error-100': 'var(--focus-ring-4px-error-100)',
        'focus-ring-4px-gray-100': 'var(--focus-ring-4px-gray-100)',
        'focus-ring-4px-gray-600': 'var(--focus-ring-4px-gray-600)',
        'focus-ring-4px-primary-100': 'var(--focus-ring-4px-primary-100)',
        'focus-ring-4px-primary-600': 'var(--focus-ring-4px-primary-600)',
        'shadow-2xl': 'var(--shadow-2xl)',
        'shadow-3xl': 'var(--shadow-3xl)',
        'shadow-lg': 'var(--shadow-lg)',
        'shadow-md': 'var(--shadow-md)',
        'shadow-portfolio-mockup-grid-shadow-md':
          'var(--shadow-portfolio-mockup-grid-shadow-md)',
        'shadow-portfolio-mockup-main-centre-lg':
          'var(--shadow-portfolio-mockup-main-centre-lg)',
        'shadow-portfolio-mockup-main-centre-md':
          'var(--shadow-portfolio-mockup-main-centre-md)',
        'shadow-portfolio-mockup-overlay-left-lg':
          'var(--shadow-portfolio-mockup-overlay-left-lg)',
        'shadow-portfolio-mockup-overlay-right-lg':
          'var(--shadow-portfolio-mockup-overlay-right-lg)',
        'shadow-sm': 'var(--shadow-sm)',
        'shadow-sm-focused-4px-gray-100':
          'var(--shadow-sm-focused-4px-gray-100)',
        'shadow-sm-focused-4px-primary-100':
          'var(--shadow-sm-focused-4px-primary-100)',
        'shadow-xl': 'var(--shadow-xl)',
        'shadow-xs': 'var(--shadow-xs)',
        'shadow-xs-focused-4px-error-100':
          'var(--shadow-xs-focused-4px-error-100)',
        'shadow-xs-focused-4px-gray-100':
          'var(--shadow-xs-focused-4px-gray-100)',
        'shadow-xs-focused-4px-primary-100':
          'var(--shadow-xs-focused-4px-primary-100)',
      },
      borderRadius: {
        // Raio 10 do ícone de destaque quadrado de 40 px (design.md §2.4).
        // Os demais raios do Figma (4/6/8/12/16) já existem: rounded, -md, -lg, -xl, -2xl.
        '10': '10px',
      },
      // Escala de tipos do Fluent 2 (fluent2.microsoft.design/typography),
      // com a Archivo: 12/16, 14/20, 16/22, 20/26, 24/32, 28/36, 32/40,
      // 40/52 e 68/92. Os nomes antigos continuam e apontam para o degrau mais
      // próximo; o 18, o 30, o 36, o 48 e o 60 deixam de existir (fundação do
      // redesenho, 26/11/2026)
      fontSize: {
        'display-2xl': [
          '68px',
          { lineHeight: '92px', letterSpacing: '-0.02em' },
        ],
        'display-xl': [
          '68px',
          { lineHeight: '92px', letterSpacing: '-0.02em' },
        ],
        // Título de página (27/11/2026): 32 px com linha de 32 px, a altura
        // dos botões da direita (h-8). A faixa do título não passa da altura
        // dos botões e não rouba altura da tela. Antes: 40/52. Em 22/12/2026
        // desceu para 30 px e depois para 28 px, o tamanho do número de
        // destaque: o Maicol achou o 32 desproporcional
        'display-lg': [
          '28px',
          { lineHeight: '32px', letterSpacing: '-0.015em' },
        ],
        'display-md': [
          '32px',
          { lineHeight: '40px', letterSpacing: '-0.01em' },
        ],
        'display-sm': [
          '28px',
          { lineHeight: '36px', letterSpacing: '-0.01em' },
        ],
        'display-xs': [
          '24px',
          { lineHeight: '32px', letterSpacing: '-0.005em' },
        ],
        '5xl': ['40px', { lineHeight: '52px' }],
        '4xl': ['32px', { lineHeight: '40px' }],
        '3xl': ['28px', { lineHeight: '36px' }],
        '2xl': ['24px', { lineHeight: '32px' }],
        xl: ['20px', { lineHeight: '26px' }],
        lg: ['20px', { lineHeight: '26px' }],
        base: ['16px', { lineHeight: '22px' }],
        md: ['16px', { lineHeight: '22px' }],
        sm: ['14px', { lineHeight: '20px' }],
        xs: ['12px', { lineHeight: '16px' }],
      },
      backdropBlur: {
        sm: '8px',
        md: '16px',
        lg: '24px',
        xl: '40px',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
        'caret-blink': {
          '0%,70%,100%': { opacity: '1' },
          '20%,50%': { opacity: '0' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        // Conteúdo que aparece dentro da tela (o item aberto, a etapa nova):
        // entra de perto, 4 px, sem empurrar a vista
        reveal: {
          from: { opacity: '0', transform: 'translateY(-4px)' },
          to: { opacity: '1', transform: 'none' },
        },
        // As barras dos micrográficos crescem do zero até o valor
        'grow-x': {
          from: { transform: 'scaleX(0)' },
          to: { transform: 'scaleX(1)' },
        },
        // A linha do micrográfico se traça da esquerda para a direita
        'draw-line': {
          from: { strokeDashoffset: '1' },
          to: { strokeDashoffset: '0' },
        },
        'skeleton-pulse': {
          '0%,100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
        'progress-indeterminate': {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(400%)' },
        },
      },
      // Movimento do Fluent 2 (27/11/2026): os tokens de globals.css. Abrir
      // desacelera, fechar acelera e é mais curto
      animation: {
        'accordion-down':
          'accordion-down var(--duration-gentle) var(--curve-decelerate-mid)',
        'accordion-up':
          'accordion-up var(--duration-normal) var(--curve-accelerate-min)',
        // Troca de tela é "top level": um fade rápido, sem deslizar a página
        'page-in': 'fade-in var(--duration-normal) var(--curve-easy-ease) both',
        reveal:
          'reveal var(--duration-normal) var(--curve-decelerate-mid) both',
        'grow-x':
          'grow-x var(--duration-slower) var(--curve-decelerate-max) both',
        'draw-line':
          'draw-line var(--duration-ultra-slow) var(--curve-decelerate-mid) both',
        'caret-blink': 'caret-blink 1.25s var(--curve-easy-ease) infinite',
        // Esqueleto: aparece após 150 ms (carga rápida não pisca) e pulsa
        skeleton:
          'fade-in var(--duration-slow) var(--curve-decelerate-mid) 150ms both, skeleton-pulse 1.8s var(--curve-easy-ease) 450ms infinite',
        'progress-indeterminate':
          'progress-indeterminate 1.2s var(--curve-easy-ease-max) infinite',
      },
      // A escala do Fluent com os nomes dele: `duration-normal`,
      // `ease-decelerate-mid`. O tailwindcss-animate lê as mesmas chaves, então
      // valem para transições e para animate-in/animate-out. Sem classe, a
      // transição usa fast + easy-ease (mudança de estado)
      transitionDuration: {
        DEFAULT: 'var(--duration-fast)',
        'ultra-fast': 'var(--duration-ultra-fast)',
        faster: 'var(--duration-faster)',
        fast: 'var(--duration-fast)',
        normal: 'var(--duration-normal)',
        gentle: 'var(--duration-gentle)',
        slow: 'var(--duration-slow)',
        slower: 'var(--duration-slower)',
        'ultra-slow': 'var(--duration-ultra-slow)',
      },
      transitionTimingFunction: {
        DEFAULT: 'var(--curve-easy-ease)',
        'accelerate-max': 'var(--curve-accelerate-max)',
        'accelerate-mid': 'var(--curve-accelerate-mid)',
        'accelerate-min': 'var(--curve-accelerate-min)',
        'decelerate-max': 'var(--curve-decelerate-max)',
        'decelerate-mid': 'var(--curve-decelerate-mid)',
        'decelerate-min': 'var(--curve-decelerate-min)',
        'easy-ease-max': 'var(--curve-easy-ease-max)',
        'easy-ease': 'var(--curve-easy-ease)',
      },
    },
  },
  plugins: [
    require('tailwindcss-animate'),
    typographyRoles,
    // Desabilitado sem estar em progresso: o botão em progresso também é
    // `disabled`, mas mantém a cor da variante (Decisão 3)
    plugin(({ addVariant }) => {
      addVariant('disabled-idle', '&:disabled:not([data-loading])')
    }),
  ],
} satisfies Config

export default config

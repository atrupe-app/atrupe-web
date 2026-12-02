// O CSS do tema de uma empresa: sobrescreve SÓ os tokens da marca, do fundo e
// dos gráficos. Neutros, cores de significado (sucesso, alerta, erro), cores
// de setor, tipografia, raios e componentes não são tocados. Escrito como
// `<style>` no `<head>` pelo layout raiz; sem tema, nada é escrito.
import { INK_DARK, channels, hex, token } from './color'
import { accentFor, backgroundLayers, groundVars } from './background'
import { buildPalette, STEPS } from './palette'
import { findBackground } from './suggest'
import { ATRUPE_BRAND } from './presets'
import type { CompanyTheme } from './types'

export function themeCss(theme: CompanyTheme): string {
  // Cor padrão com outro fundo: só o fundo muda; a escala laranja feita à mão
  // (globals.css) fica exata, sem a paleta gerada pelo motor
  if (theme.brand === ATRUPE_BRAND) {
    const g = findBackground(theme.background, theme.brand)
    return g
      ? `:root:root .app-ground { background-image: ${g.light}; } :root:root.dark .app-ground { background-image: ${g.dark}; }`
      : ''
  }
  const p = buildPalette(theme.brand)
  const accent = accentFor(p, theme.accent)

  const light = STEPS.map((k) => `--brand-${k}: ${token(p.scale[k])};`).join(
    ' ',
  )
  const dark = STEPS.map((k) => `--brand-${k}: ${token(p.dark[k])};`).join(' ')

  const rootLight = [
    light,
    `--chart-brand: ${hex(p.scale['400'])};`,
    `--brand-vivid: ${hex(p.scale['400'])};`,
    `--shadow-tint: ${channels(p.deep).split(' ').join(', ')};`,
    // Cor clara demais para texto branco: a tinta do botão vira escura, como no
    // tema escuro (a regra em globals.css lê --on-primary também no claro)
    p.ink === 'dark' ? `--on-primary: ${INK_DARK};` : '',
  ]
  const rootDark = [
    dark,
    `--brand-primary: ${token(p.dark.primary)};`,
    `--brand-primary-hover: ${token(p.dark.hover)};`,
    `--brand-primary-active: ${token(p.dark.active)};`,
    `--brand-900-fill: ${token(p.scale['900'])};`,
    `--chart-brand: ${hex(p.dark.primary)};`,
    `--brand-vivid: ${hex(p.scale['400'])};`,
    `--on-primary: ${INK_DARK};`,
  ]

  let ground = ''
  const gradient = findBackground(theme.background, theme.brand)
  if (gradient) {
    // Gradiente do webgradients, já dentro da trava de contraste nos dois temas
    ground = `:root:root .app-ground { background-image: ${gradient.light}; } :root:root.dark .app-ground { background-image: ${gradient.dark}; }`
  } else if (theme.background === 'marca') {
    const g = groundVars(theme.brand, theme.accent)
    rootLight.push(...g.light.map((v, i) => `--ground-${i + 1}: ${v};`))
    rootDark.push(...g.dark.map((v, i) => `--ground-${i + 1}: ${v};`))
  } else {
    const layers = backgroundLayers(theme.background, p, accent)
    const rule = (
      sel: string,
      l: { image: string; size?: string } | undefined,
    ) =>
      `${sel} { background-image: ${l ? l.image : 'none'};${l?.size ? ` background-size: ${l.size};` : ''} }`
    ground = `${rule(':root:root .app-ground', layers?.light)} ${rule(':root:root.dark .app-ground', layers?.dark)}`
  }

  // Texto na cor da marca (`text-brand`, `text-brand-500`, botão de contorno): vale
  // o 500, que numa cor clara (amarelo) não passa no branco. No claro, o texto
  // lê o 600, que a trava 3 garante ≥ 4,5:1. Só cor; o escuro já usa a iluminada
  const text =
    p.ink === 'dark'
      ? `:root:root:not(.dark) .text-brand, :root:root:not(.dark) .text-brand-500, :root:root:not(.dark) .active\\:text-brand:active { color: ${token(p.scale['600'])}; }`
      : ''

  return `:root:root { ${rootLight.filter(Boolean).join(' ')} } :root:root.dark { ${rootDark.join(' ')} } ${text} ${ground}`.trim()
}

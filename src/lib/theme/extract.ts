// Cores de um logo, para sugerir a cor da marca. Roda no navegador (canvas);
// a parte que decide as cores (`colorsFromPixels`) é pura e roda em teste.
// Logo é feito de poucas cores chapadas: basta contar os pixels por cor
// (4 bits por canal) e juntar as parecidas, sem biblioteca de quantização.
import { getProxiedImageUrl } from '../image-proxy'
import { distance, hex, oklchOf } from './color'

/** Croma mínimo (OKLCH) para uma cor contar como "colorida". */
const CROMA_COLORIDO = 0.05
/** Menos que isso de pixels coloridos: o logo é preto, branco ou cinza. */
const PARTE_MINIMA = 0.02
/** Uma cor sugerida precisa de pelo menos isso dos pixels (some borda suavizada). */
const PARTE_POR_COR = 0.03
/** ΔE2000 abaixo do qual duas cores contam como a mesma. */
const MESMA_COR = 14

const rgbHex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`.toUpperCase()

/**
 * As até `max` cores de marca de um logo, da que mais aparece para a que menos.
 * Vazio quando o logo não tem cor. Ignora pixel transparente.
 */
export function colorsFromPixels(rgba: Uint8ClampedArray, max = 4): string[] {
  // Conta por cor reduzida (16 níveis por canal) e guarda a média real
  const bins = new Map<number, { n: number; r: number; g: number; b: number }>()
  let total = 0
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] < 128) continue
    total++
    const key =
      ((rgba[i] >> 4) << 8) | ((rgba[i + 1] >> 4) << 4) | (rgba[i + 2] >> 4)
    const bin = bins.get(key) ?? { n: 0, r: 0, g: 0, b: 0 }
    bin.n++
    bin.r += rgba[i]
    bin.g += rgba[i + 1]
    bin.b += rgba[i + 2]
    bins.set(key, bin)
  }
  if (total === 0) return []

  const coloridas = Array.from(bins.values())
    .map((b) => ({ n: b.n, cor: rgbHex(b.r / b.n, b.g / b.n, b.b / b.n) }))
    .filter((c) => oklchOf(c.cor).c >= CROMA_COLORIDO)
    .sort((a, b) => b.n - a.n)
  const pixelsColoridos = coloridas.reduce((s, c) => s + c.n, 0)
  if (pixelsColoridos / total < PARTE_MINIMA) return []

  // Junta as parecidas na mais frequente do grupo
  const grupos: { n: number; cor: string }[] = []
  for (const c of coloridas) {
    const g = grupos.find((x) => distance(x.cor, c.cor) < MESMA_COR)
    if (g) g.n += c.n
    else grupos.push({ ...c })
  }
  return grupos
    .filter((g) => g.n / total >= PARTE_POR_COR)
    .sort((a, b) => b.n - a.n)
    .slice(0, max)
    .map((g) => hex({ mode: 'rgb', ...channelsOf(g.cor) }))
}

function channelsOf(h: string) {
  const v = parseInt(h.slice(1), 16)
  return {
    r: ((v >> 16) & 255) / 255,
    g: ((v >> 8) & 255) / 255,
    b: (v & 255) / 255,
  }
}

/**
 * Cores do logo de uma URL. O canvas só lê pixels de imagem do mesmo domínio,
 * e o S3 não manda CORS: logotipo do S3 vem pelo proxy do app
 * (`/api/proxy-image`), que entrega o arquivo original, inclusive SVG. Outro
 * endereço vai pelo otimizador do Next (`/_next/image`), que recusa SVG.
 */
export async function colorsFromImageUrl(
  url: string,
  max = 4,
): Promise<string[]> {
  const proxied = getProxiedImageUrl(url)
  const src =
    url.startsWith('data:') || proxied !== url
      ? proxied
      : `/_next/image?url=${encodeURIComponent(url)}&w=256&q=75`
  const img = new Image()
  img.src = src
  await img.decode()
  // SVG sem largura e altura declaradas chega com tamanho 0
  const nw = img.naturalWidth || 256
  const nh = img.naturalHeight || 128
  const w = Math.min(128, nw)
  const h = Math.max(1, Math.round((nh / nw) * w))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return []
  ctx.drawImage(img, 0, 0, w, h)
  return colorsFromPixels(ctx.getImageData(0, 0, w, h).data, max)
}

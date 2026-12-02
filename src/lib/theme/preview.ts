// Pré-visualização ao vivo da cor da marca: escreve um `<style>` no fim do
// `<head>` (ganha do tema salvo, que está antes) e, ao escolher "padrão",
// desliga o tema salvo. Só mexe no DOM do navegador; nada é gravado aqui.
import { themeCss } from './css'
import type { CompanyTheme } from './types'

const PREVIEW_ID = 'tema-previa'
const SAVED_ID = 'tema-empresa'

function setSavedEnabled(enabled: boolean) {
  const saved = document.getElementById(SAVED_ID)
  if (saved instanceof HTMLStyleElement) saved.media = enabled ? '' : 'not all'
}

/** Mostra o tema; `null` mostra o laranja da Atrupe (desliga o tema salvo). */
export function showThemePreview(theme: CompanyTheme | null) {
  let el = document.getElementById(PREVIEW_ID)
  if (!theme) {
    el?.remove()
    setSavedEnabled(false)
    return
  }
  setSavedEnabled(true)
  if (!el) {
    el = document.createElement('style')
    el.id = PREVIEW_ID
    document.head.appendChild(el)
  }
  el.textContent = themeCss(theme)
}

let held = false

/** Desfaz a pré-visualização e volta ao tema salvo (a menos que esteja retida). */
export function clearThemePreview() {
  if (held) return
  document.getElementById(PREVIEW_ID)?.remove()
  setSavedEnabled(true)
}

/**
 * Depois de salvar, o tema novo chega pelo servidor (`router.refresh`): a
 * pré-visualização fica retida por um instante, para a cor não piscar de volta
 * quando o modal fecha, e depois sai.
 */
export function holdThemePreview(ms = 2500) {
  held = true
  setTimeout(() => {
    held = false
    clearThemePreview()
  }, ms)
}

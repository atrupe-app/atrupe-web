import type { Page } from '@playwright/test'

/**
 * A chave de acesso para automação (seguranca.md, SEG-4, 14/12/2026). Nos
 * endereços com a verificação contra robôs no login (produção e beta), o
 * botão Entrar só libera para o Playwright com ela. Vem da variável
 * `AUTOMATION_ACCESS_KEY` de quem roda os testes, igual à do servidor do site;
 * sem a variável, nada muda (homologação e ambiente local não precisam).
 * Chame antes de abrir o /login.
 */
export async function applyAutomationKey(page: Page): Promise<void> {
  const key = process.env.AUTOMATION_ACCESS_KEY?.trim()
  if (!key) return
  await page.addInitScript((value) => {
    try {
      window.localStorage.setItem('atrupe:chave-de-automacao', value)
    } catch {
      // sem armazenamento, o login segue pela verificação normal
    }
  }, key)
}

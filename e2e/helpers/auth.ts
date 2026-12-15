import type { Page } from '@playwright/test'
import { applyAutomationKey } from './automation-key'

/**
 * Logs in as a given user by navigating to /login and submitting credentials.
 * Waits until the browser has redirected away from /login (to dashboard or main page).
 */
export async function loginAs(
  page: Page,
  email: string,
  password: string,
): Promise<void> {
  await applyAutomationKey(page)
  await page.goto('/login')

  // Fill in credentials. A senha pelo rótulo exato: o olho do campo se
  // chama "Mostrar senha" desde o redesenho (02/12/2026), e o /senha/i
  // achava os dois
  await page.getByLabel(/e-?mail/i).fill(email)
  await page.getByLabel('Senha', { exact: true }).fill(password)

  // Submit
  await page.getByRole('button', { name: /entrar|login|acessar/i }).click()

  // Wait for redirect away from /login
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), {
    timeout: 30_000,
  })
}

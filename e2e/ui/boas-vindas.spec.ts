import { expect, test } from '@playwright/test'

/**
 * A conversa de boas-vindas (31/12/2026) numa conta que já existe: a tela abre
 * com os seis passos, na mesa e no celular. Abrir não grava nada; a conversa só
 * começa com o clique da pessoa, que aqui não acontece.
 */

const STEPS = [
  'O que a empresa faz',
  'Preços dos mais vendidos',
  'Dados da empresa',
  'Logo na proposta',
  'Primeiro orçamento',
  'Começar a valer',
]

test.describe('Boas-vindas', () => {
  test('mostra os seis passos da configuração', async ({ page }) => {
    await page.goto('/boas-vindas')
    await expect(
      page.getByRole('heading', { name: 'Boas-vindas', level: 1 }),
    ).toBeVisible()

    const steps = page.getByRole('region', { name: 'Passos da configuração' })
    for (const name of STEPS) {
      await expect(steps.getByRole('button', { name })).toBeVisible()
    }
  })

  test('cabe na tela do celular', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/boas-vindas')
    await expect(
      page.getByRole('button', { name: 'Continuar depois' }),
    ).toBeVisible()

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })
})

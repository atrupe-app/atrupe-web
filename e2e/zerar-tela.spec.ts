import { test, expect, type Page } from '@playwright/test'

const abrir = async (page: Page, id = 'empresa-1') => {
  await page.goto(`/admin/clientes/gerenciar-contas/${id}`)
  await page
    .getByRole('button')
    .filter({ has: page.locator('svg.tabler-icon-eraser') })
    .click()
  const janela = page.getByRole('dialog')
  await expect(janela.getByText('Será apagado:')).toBeVisible()
  return janela
}

test('manter clientes e produtos: prévia, exclusão mútua e envio', async ({ page, request }) => {
  const janela = await abrir(page)
  const manter = janela.locator('#reset-keep-registries')
  const padrao = janela.locator('#reset-settings')
  const fornecedores = janela.locator('#reset-keep-suppliers')
  const numeracao = janela.locator('#reset-numbering')

  await expect(manter).not.toBeChecked()
  await expect(numeracao).not.toBeChecked()
  await expect(fornecedores).toHaveCount(0)
  await expect(janela.getByText('Clientes: 30')).toBeVisible()
  await expect(janela.getByRole('button', { name: 'Zerar 74 registros' })).toBeDisabled()
  await page.screenshot({ path: 'test-results/fronteira/1-aberta.png', fullPage: true })

  await janela.getByText('Manter clientes e produtos').click()
  await expect(manter).toBeChecked()
  await expect(janela.getByText('Clientes: 30')).toHaveCount(0)
  await expect(janela.getByText('Fornecedores: 5')).toBeVisible()
  await expect(janela.getByText('Cadastros: Clientes (30), Produtos (20), Materiais (4)')).toBeVisible()
  await expect(janela.getByRole('button', { name: 'Zerar 20 registros' })).toBeVisible()
  await page.screenshot({ path: 'test-results/fronteira/2-mantendo.png', fullPage: true })

  // Os fornecedores também ficam: nenhum cadastro na lista do que sai
  await fornecedores.click()
  await expect(janela.getByText('Fornecedores: 5')).toHaveCount(0)
  await expect(janela.getByText('Cadastros: Clientes (30), Fornecedores (5), Produtos (20), Materiais (4)')).toBeVisible()
  await expect(janela.getByRole('button', { name: 'Zerar 15 registros' })).toBeVisible()
  await numeracao.click()
  await expect(numeracao).toBeChecked()
  await page.screenshot({ path: 'test-results/fronteira/2b-fornecedores.png', fullPage: true })

  // O padrão de conta nova desmarca as outras, e elas não voltam sozinhas
  await padrao.click()
  await expect(padrao).toBeChecked()
  await expect(manter).not.toBeChecked()
  await expect(janela.getByRole('button', { name: 'Zerar 83 registros' })).toBeVisible()
  await expect(fornecedores).toHaveCount(0)
  await expect(numeracao).toHaveCount(0)

  await manter.click()
  await expect(manter).toBeChecked()
  await expect(padrao).not.toBeChecked()
  await expect(fornecedores).not.toBeChecked()
  await expect(numeracao).not.toBeChecked()
  await expect(janela.getByRole('button', { name: 'Zerar 20 registros' })).toBeVisible()
  await fornecedores.click()
  await numeracao.click()

  await janela.locator('input[name="confirmation"]').fill('empresa de teste')
  await janela.locator('input[name="password"]').fill('senha')
  await janela.getByRole('button', { name: 'Zerar 15 registros' }).click()
  await expect(page.getByText('Dados de Empresa de Teste zerados: 15 registros apagados.')).toBeVisible()

  const enviado = await (await request.get('http://localhost:9999/__ultimo')).json()
  expect(enviado).toEqual({
    confirmation: 'empresa de teste',
    password: 'senha',
    includeFiscalDocuments: false,
    restoreDefaults: false,
    keepClientsAndProducts: true,
    keepSuppliers: true,
    restartNumbering: true,
  })

  // Reaberta, volta ao padrão
  const outra = await abrir(page)
  await expect(outra.locator('#reset-keep-registries')).not.toBeChecked()
})

test('o histórico mostra a opção, e a limpeza antiga segue com o traço', async ({ page }) => {
  await page.goto('/admin/clientes/gerenciar-contas/empresa-1')
  await expect(page.getByText('Clientes, produtos e fornecedores mantidos')).toHaveCount(1)
  await expect(page.getByText('Numeração recomeçada')).toHaveCount(1)
  await page.getByText('Dados zerados').scrollIntoViewIfNeeded()
  await page.screenshot({ path: 'test-results/fronteira/3-historico.png', fullPage: true })
})

test('com a API anterior à opção, a janela abre e não quebra', async ({ page }) => {
  const janela = await abrir(page, 'api-antiga')
  await janela.getByText('Manter clientes e produtos').click()
  await expect(janela.getByText('Colaboradores, usuários e permissões')).toBeVisible()
  await expect(janela.getByText('Cadastros: Clientes')).toHaveCount(0)
})

import { expect, test, type Page } from '@playwright/test'

import { hasTestCredentials, planStorageState } from '../helpers/credentials'
import {
  createFiscalApiClient,
  type FiscalApiClient,
} from '../helpers/fiscal-api'

/**
 * Separar materiais contra a API (/material/from-product), com a conta do PRO
 * (E2E_PRO_EMAIL/PASSWORD; sem ela, o arquivo é pulado).
 *
 * O teste cria o próprio produto pela API, com nome único, passa para
 * Materiais pela tela e volta. No fim, o produto e o material ficam inativos:
 * os cadastros de exemplo da conta não mudam.
 */

const ROUTE = '/configuracoes/produtos/separemateriais'
const MATERIALS = '/configuracoes/produtos/materiais'

const productRow = (page: Page, name: string) =>
  page.getByRole('row').filter({ hasText: name })

test.describe('Separar materiais (PRO)', () => {
  test.skip(
    !hasTestCredentials('PRO'),
    'Sem credencial do plano PRO (E2E_PRO_EMAIL/PASSWORD).',
  )
  test.use({ storageState: planStorageState('PRO') })

  // Os passos dependem um do outro: um produto só
  test.describe.configure({ mode: 'serial' })

  const code = `E2E-${Date.now()}`
  const name = `E2E Chapa ${code}`
  const search = `search=${encodeURIComponent(name)}`
  let api: FiscalApiClient | undefined
  let productId: string | undefined

  test.beforeAll(async () => {
    if (!hasTestCredentials('PRO')) return
    api = await createFiscalApiClient('PRO')
    const headers = { Authorization: `Bearer ${api.token}` }

    // O setor e o grupo são os de um produto que a conta já tem
    const list = await api.ctx.get('/material/from-product?limit=1', {
      headers,
    })
    expect(list.status(), await list.text()).toBe(200)
    const [example] = (await list.json()).data

    const created = await api.ctx.post('/product', {
      headers,
      data: {
        name,
        code,
        technicalDescription: '',
        sectorId: example.sectorId,
        categoryId: example.categoryId,
        items: [
          { name: 'UN', unitKind: 'UNITY', unitCost: 1850, salePrice: 1850 },
        ],
      },
    })
    expect(created.status(), await created.text()).toBe(201)
    productId = (await created.json()).id
  })

  test.afterAll(async () => {
    if (api && productId) {
      const headers = { Authorization: `Bearer ${api.token}` }
      // Se um passo falhou no meio, tira também o material de linha
      await api.ctx.post('/material/from-product/undo', {
        headers,
        data: { productIds: [productId] },
      })
      await api.ctx.delete(`/product/${productId}`, { headers })
    }
    await api?.dispose()
  })

  test('o produto marcado sai de Produtos e entra em Materiais', async ({
    page,
  }) => {
    await page.goto(`${ROUTE}?${search}`)
    const row = productRow(page, name)
    await expect(row).toContainText('R$ 18,50')
    await row.getByRole('checkbox', { name: `Marcar ${name}` }).click()
    await expect(page.getByText('1 produto marcado')).toBeVisible()
    await page.getByRole('button', { name: 'Passar para Materiais' }).click()

    await page
      .getByRole('dialog', { name: 'Passar 1 produto para Materiais?' })
      .getByRole('button', { name: 'Passar para Materiais' })
      .click()
    await expect(
      page.getByText('1 produto passou para Materiais'),
    ).toBeVisible()
    await expect(row).toHaveCount(0)

    await page.goto(`${MATERIALS}?${search}`)
    await expect(row).toContainText(/MAT-\d+/)
    await expect(row).toContainText('R$ 18,50')
  })

  test('em Já separados, o produto volta e o material fica inativo', async ({
    page,
  }) => {
    await page.goto(`${ROUTE}?aba=separados&${search}`)
    const row = productRow(page, name)
    await expect(row).toContainText(/MAT-\d+ em Materiais/)
    await row.getByRole('checkbox', { name: `Marcar ${name}` }).click()
    await page.getByRole('button', { name: 'Voltar para Produtos' }).click()

    await page
      .getByRole('dialog', { name: 'Voltar 1 item para Produtos?' })
      .getByRole('button', { name: 'Voltar para Produtos' })
      .click()
    await expect(page.getByText('1 produto voltou para Produtos')).toBeVisible()
    await expect(row).toHaveCount(0)

    await page.goto(`${ROUTE}?${search}`)
    await expect(row).toBeVisible()
    await page.goto(`${MATERIALS}?status=inativos&${search}`)
    await expect(row).toBeVisible()
  })
})

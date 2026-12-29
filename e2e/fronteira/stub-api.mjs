// Só da conferência da janela "Zerar dados" (branch descartável).
import http from 'node:http'

const PORT = Number(process.env.STUB_API_PORT || 9999)
const EMPTY = {
  success: true, message: '', data: [], items: [], itens: [], results: [],
  total: 0, count: 0, comPendencia: 0, totalServicos: 0,
  pagination: { page: 1, limit: 10, total: 0, totalPages: 0, lastPage: 1 },
  meta: { page: 1, limit: 10, total: 0, totalPages: 0, lastPage: 1 },
}
const account = (id) => ({
  id, companyName: 'Empresa de Teste', code: '1', document: '11111111000111',
  userId: 'u1', userName: 'Dono', userDocument: '', phone: '', email: 'dono@exemplo.invalid',
  createdAt: '2026-06-01T12:00:00Z', plan: 'Start', planType: 'START', status: 'ACTIVE',
  state: { id: 'SC', name: 'SC' }, city: { id: '1', name: 'Joinville' }, owner: null, origin: null,
  subscriptionId: 's1', cycle: 'MONTHLY', billingMode: 'MANUAL', installmentCount: null,
  valueCents: 14700, nextChargeDate: null, hasOverdueCharge: false, modules: [],
  users: { inUse: 1, included: 3, additional: 0, limit: 3, additionalUserPriceCents: 1500 },
})
const details = (id) => ({
  account: account(id),
  company: { name: 'Empresa de Teste', legalName: null, email: null, phone: null, createdAt: '2026-06-01T12:00:00Z', blockedAt: null, blockReason: null },
  subscription: { id: 's1', status: 'ACTIVE', billingType: 'PIX', contractedAt: '2026-06-01T12:00:00Z', couponCode: null },
  users: [], payments: [], changes: [],
})
const group = (name, label, optional, included, items) => ({
  group: name, label, optional, included,
  items: items.map(([l, count]) => ({ label: l, count })),
  total: items.reduce((sum, [, count]) => sum + count, 0),
})
function preview(id, q) {
  const keep = q.get('keepClientsAndProducts') === 'true'
  const defaults = q.get('restoreDefaults') === 'true'
  const fiscal = q.get('includeFiscalDocuments') === 'true'
  const suppliers = q.get('keepSuppliers') === 'true'
  const numbering = q.get('restartNumbering') === 'true'
  if ((keep && defaults) || (suppliers && !keep)) return null
  const cadastros = keep
    ? [['Fornecedores', 5]]
    : [['Clientes', 30], ['Fornecedores', 5], ['Produtos', 20], ['Materiais', 4]]
  const groups = [
    group('documents', 'Orçamentos e ordens de serviço', false, true, [['Orçamentos', 12], ['Ordens de serviço', 3]]),
    group('registries', 'Cadastros', false, !suppliers, cadastros),
    group('fiscal', 'Notas fiscais', true, fiscal, [['NF-e', 2]]),
    group('settings', 'Configurações', true, defaults, [['Categorias', 9]]),
  ]
  const kept = { users: 1, employees: 4, digitalCertificates: 0, subscription: { plan: 'Atrupe Start', status: 'ACTIVE', value: 147, cycle: 'MONTHLY' } }
  // A API anterior à opção não manda `registries`: a janela não pode quebrar
  if (id !== 'api-antiga') {
    kept.registries = keep
      ? [['Clientes', 30], ...(suppliers ? [['Fornecedores', 5]] : []), ['Produtos', 20], ['Processos', 0], ['Materiais', 4], ['Patrimônio', 0]].map(([label, count]) => ({ label, count }))
      : []
  }
  return {
    company: { id, name: 'Empresa de Teste', cnpj: '11111111000111' },
    options: { includeFiscalDocuments: fiscal, restoreDefaults: defaults, keepClientsAndProducts: keep, keepSuppliers: suppliers, restartNumbering: numbering },
    groups, kept,
    totalToDelete: groups.filter((g) => g.included).reduce((sum, g) => sum + g.total, 0),
  }
}

let ultimo = null
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  const send = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(body))
  }
  let raw = ''
  req.on('data', (c) => (raw += c))
  req.on('end', () => {
    const p = url.pathname
    const m = p.match(/admin[/]companies[/]([^/]+)[/](data-reset[^?]*)$/)
    if (p === '/__ultimo') return send(200, ultimo)
    if (m && m[2] === 'data-reset/preview') {
      const body = preview(m[1], url.searchParams)
      return body ? send(200, body) : send(400, { message: 'as duas juntas' })
    }
    if (m && m[2] === 'data-reset' && req.method === 'POST') {
      ultimo = JSON.parse(raw)
      return send(200, { resetId: 'r1', companyId: m[1], companyName: 'Empresa de Teste', options: ultimo, summary: [], total: 15, backupExpiresAt: '2027-01-28T12:00:00Z', defaultsRestored: false, warning: null })
    }
    if (m && m[2] === 'data-resets') {
      return send(200, [
        { id: 'r1', createdAt: '2026-12-29T15:00:00Z', createdByName: 'Superadmin', options: { includeFiscalDocuments: false, restoreDefaults: false, keepClientsAndProducts: true, keepSuppliers: true, restartNumbering: true }, summary: [{ model: 'Quotation', label: 'Orçamentos', group: 'x', count: 12 }], backupExpiresAt: '2027-01-28T12:00:00Z', backupAvailable: true },
        { id: 'r0', createdAt: '2026-10-20T15:00:00Z', createdByName: 'Superadmin', options: { includeFiscalDocuments: false, restoreDefaults: false }, summary: [], backupExpiresAt: null, backupAvailable: false },
      ])
    }
    const d = p.match(/active-clients[/]([^/]+)[/]details$/)
    if (d) return send(200, details(d[1]))
    if (/contract|beta/i.test(p)) return send(404, { message: 'fora do teste' })
    return send(200, EMPTY)
  })
}).listen(PORT, () => console.log(`[tela] API de mentira em ${PORT}`))

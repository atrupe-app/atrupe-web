import type { CompanySwitch } from '@/components/common/UpgradeFallback'

// As chaves de "O que a empresa faz" (Configurações › Empresa e sistema).
// Com a chave desligada, a API tira o recurso da empresa mesmo com o plano
// incluindo: a parede manda ligar a chave, no lugar de oferecer upgrade.
export const RENTAL_SWITCH: CompanySwitch = {
  availability:
    'A Locação está desligada nesta empresa. Ligue em Empresa e sistema, no cartão "O que a empresa faz".',
  href: '/configuracoes/empresa-e-sistema',
  label: 'Abrir Empresa e sistema',
}

// A frente de caixa vem desligada em todos os planos (11/12/2026): a chave
// fica em Configurações › Financeiro, no Configurar do cartão (22/12/2026)
export const CASH_FRONT_SWITCH: CompanySwitch = {
  availability:
    'A Frente de caixa está desligada nesta empresa. Ligue em Configurações › Financeiro, no cartão "Frente de caixa".',
  href: '/configuracoes/financeiro',
  label: 'Abrir Configurações do financeiro',
}

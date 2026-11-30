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

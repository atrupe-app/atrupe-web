'use client'

// Components
import { CreditLimit } from './limite-de-credito/CreditLimit'
import {
  CashFrontSettings,
  useCashFrontUsage,
} from './frente-de-caixa/CashFrontSettings'
import { CompanySettingsList } from '../components/CompanySettingsList'

// Hooks
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { useSettingStatus } from '../components/useSettingStatus'

// Types
import type { CompanySettingsType } from '../components/CompanySettingsList'

// Icons
import {
  IconCoins,
  IconFoldUp,
  IconFileDollar,
  IconBuildingBank,
  IconCreditCardPay,
  IconCalendarDollar,
  IconCashRegister,
} from '@tabler/icons-react'

const defaultPath = 'financeiro'

export function FinanceSettingsClient() {
  const { hasFinancialModule, hasFeature } = usePlanFeatures()
  // A frente de caixa desligada sai da sessão: a chave pergunta ao plano
  const { data: cashFront } = useCashFrontUsage()
  const cashFrontOn = hasFeature('pdv_screen') || !!cashFront?.enabled
  // O estado de cada item, das mesmas rotas que as telas usam
  const banks = useSettingStatus('bankAccountRoute', {
    one: 'conta',
    many: 'contas',
  })
  const chart = useSettingStatus('accountsPlanTotalsRoute', {
    one: 'conta ativa',
    many: 'contas ativas',
  })
  const fixed = useSettingStatus('fixedExpensesConfigTotalsRoute', {
    one: 'despesa ativa',
    many: 'despesas ativas',
  })

  const settings: CompanySettingsType[] = [
    {
      category: 'Financeiro',
      items: [
        // As formas vêm antes das contas: a conta marca o que recebe e paga
        // entre as formas já cadastradas (decisão de 24/10/2026)
        {
          title: 'Condições de pagamento',
          icon: IconCreditCardPay,
          description: 'Cadastre as condições de pagamento da sua empresa',
          link: `${defaultPath}/configuracoes-de-pagamento/condicoes-de-pagamento`,
          permission: 'financial_settings:payment_methods:view',
        },
        {
          title: 'Bancos e contas',
          status: banks,
          icon: IconBuildingBank,
          description: 'Cadastre as contas bancárias da sua empresa',
          link: `${defaultPath}/contas-bancarias`,
          permission: 'financial_settings:bank_accounts:view',
        },
        {
          title: 'Plano de contas',
          status: chart,
          icon: IconCoins,
          description:
            'Defina a relação de códigos e classificações para registrar as movimentações financeiras da empresa',
          link: `${defaultPath}/plano-de-contas`,
          permission: 'financial_settings:chart_accounts:view',
        },
        {
          title: 'Despesas fixas',
          status: fixed,
          icon: IconCalendarDollar,
          description:
            'Cadastre as despesas regulares de acordo com a sua recorrência',
          link: `${defaultPath}/config-despesas-fixas`,
          permission: [
            'financial_settings:fixed_expenses:view',
            'values:values:view',
          ],
        },
        // Mostra limite de crédito apenas se o plano permitir
        ...(hasFinancialModule('credit_limit')
          ? [
              {
                title: 'Limite de crédito padrão',
                icon: IconFoldUp,
                description:
                  'Defina o padrão de limite de crédito para os clientes',
                cta: <CreditLimit />,
                permission: 'financial_settings:credit_limits:edit',
              },
            ]
          : []),
        // Saiu da tela do caixa (14/11/2026): configurar é do administrador.
        // Vem desligada e a empresa liga aqui (11/12/2026)
        ...(cashFrontOn || cashFront?.available
          ? [
              {
                title: 'Frente de caixa',
                icon: IconCashRegister,
                description: cashFrontOn
                  ? 'Cadastre os caixas e defina a conferência do fechamento, a tolerância, o arredondamento e as contas de cada forma'
                  : 'Ligue se a sua empresa recebe as vendas no balcão. Ligada, a frente de caixa aparece no menu do Financeiro e nas vendas',
                cta: <CashFrontSettings enabled={cashFrontOn} />,
                permission: 'financial:pdv_settings:edit',
              },
            ]
          : []),
        {
          title: 'Folha de pagamento',
          icon: IconFileDollar,
          description: 'Gerencie os custos por colaborador',
          link: `${defaultPath}/folhas-de-pagamento`,
          permission: ['financial_settings:payroll:view', 'values:values:view'],
        },
        // Base de custos e Precificação saíram daqui em 24/09/2026: elas têm
        // menu próprio, "Custos e preços". Não são configuração — é onde a
        // empresa descobre quanto custa e decide por quanto vende, trabalho
        // de uso frequente. Mantê-las nos dois lugares dividia a entrada e
        // sugeria que fossem ajuste de sistema
      ],
    },
  ]

  return <CompanySettingsList settings={settings} />
}

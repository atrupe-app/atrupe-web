'use client'

import { useSession } from 'next-auth/react'

// Components
import { CompanyInfo } from '../components/CompanyInfo'
import { BusinessLinesDialog } from '../components/BusinessLinesDialog'
import { RentalContractModelsDialog } from '../components/RentalContractModelsDialog'
import { OffsetMachinesDialog } from '../components/OffsetMachinesDialog'
import { useQuery } from '@tanstack/react-query'
import { getItem } from '@/actions/_cruds'

// Hooks / Consts
import { FEATURES } from '@/consts/features'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import {
  useSettingPayload,
  useSettingStatus,
} from '../../components/useSettingStatus'
import { StorageUsage, UsersUsage } from './SettingVisuals'
import { CompanySettingsList } from '../../components/CompanySettingsList'

// Types
import type { CompanySettingsType } from '../../components/CompanySettingsList'
import type { UsersQuotaType } from '@/types/settings/employee'

// Icons
import {
  IconRuler2,
  IconBuilding,
  IconPrinter,
  IconCalendarTime,
  IconFileDollar,
  IconUserShield,
  IconSettingsCog,
  IconBuildingWarehouse,
  IconDatabase,
  IconFileDescription,
} from '@tabler/icons-react'
import { MeasureDefaultsDialog } from '../padrao-de-medida/components/MeasureDefaultsDialog'

const defaultPath = 'empresa-e-sistema'

export function CompanySettingsClient() {
  const { canManageSectors, hasFeature } = usePlanFeatures()
  // O estado de cada item, das mesmas rotas que as telas usam
  const sectors = useSettingStatus(
    'sectorRoute',
    { one: 'setor', many: 'setores' },
    canManageSectors(),
  )
  const people = useSettingStatus('employeeTotalsRoute', {
    one: 'colaborador ativo',
    many: 'colaboradores ativos',
  })
  // Os mesmos dados do estado, para o micrográfico do cartão
  const peopleTotals = useSettingPayload('employeeTotalsRoute')
  const { data: session } = useSession()
  const isAdmin = !!session?.user?.isAdmin
  // O que a empresa faz: a offset liga as máquinas offset
  const { data: lines } = useQuery({
    queryKey: ['company-business-lines'],
    queryFn: async () => {
      const res = await getItem({ route: '/company/business-lines' })
      return res.success ? (res.data as { worksWithOffset?: boolean }) : null
    },
  })

  const settings: CompanySettingsType[] = [
    {
      category: 'Empresa e sistema',
      items: [
        {
          title: 'Configuração da empresa',
          icon: IconBuilding,
          description:
            'Defina as informações gerais, endereços e personalização de marca de uma ou mais empresas.',
          cta: <CompanyInfo />,
          permission: 'company_settings:company:edit',
        },
        // Assinatura é só do administrador (troca de plano, cancelamento e
        // contrato): não se concede pela tela de cargos
        ...(isAdmin
          ? [
              {
                title: 'Assinatura',
                icon: IconFileDollar,
                description:
                  'Gerencie a assinatura do seu plano, usuários adicionais e faturas.',
                link: `${defaultPath}/assinatura`,
              },
            ]
          : []),
        // O armazenamento dos arquivos, em todos os planos, como o iCloud
        // (GP-49): só o administrador, porque a limpeza não tem volta
        ...(isAdmin
          ? [
              {
                title: 'Armazenamento',
                icon: IconDatabase,
                description:
                  'O espaço dos arquivos da empresa: o que ocupa, as O.S. que mais ocupam e a limpeza.',
                visual: <StorageUsage />,
                link: `${defaultPath}/armazenamento`,
              },
            ]
          : []),
        // Gráfica e locação são ligadas na empresa, fora dos setores (Maicol,
        // 27/11/2026). Do LITE em diante: no START o produto é sempre simples
        ...(hasFeature(FEATURES.PRODUCTS.PRODUCT_PRODUCTION_STAGES)
          ? [
              {
                title: 'O que a empresa faz',
                icon: IconPrinter,
                description:
                  'Ligue a gráfica se a sua empresa imprime em folha, e a locação se ela aluga outdoor, painel ou estruturas. O que fica desligado não aparece nos cadastros.',
                cta: <BusinessLinesDialog />,
                permission: 'company_settings:company:edit',
              },
            ]
          : []),
        // As máquinas offset (OF-7): no PRO, com a Gráfica offset ligada em O
        // que a empresa faz
        ...(hasFeature(FEATURES.COSTS.COST_BASE) && lines?.worksWithOffset
          ? [
              {
                title: 'Máquinas offset',
                icon: IconPrinter,
                description:
                  'Informe o formato da folha, a pinça, as torres, o acerto e a chapa de cada impressora offset.',
                cta: <OffsetMachinesDialog />,
                permission: 'company_settings:company:edit',
              },
            ]
          : []),
        // Os modelos do contrato de locação (LC-15), com a Locação ligada
        ...(hasFeature(FEATURES.PRODUCTS.RENTAL)
          ? [
              {
                title: 'Contrato de locação',
                icon: IconFileDescription,
                description:
                  'Edite as cláusulas do contrato de locação e tenha mais de um modelo, como outdoor e eventos.',
                cta: <RentalContractModelsDialog />,
                permission: 'company_settings:company:edit',
              },
            ]
          : []),
        // Setores é recurso de plano (configurado pelo superadmin).
        ...(canManageSectors()
          ? [
              {
                title: 'Setores',
                status: sectors,
                icon: IconSettingsCog,
                description:
                  'Defina os setores da sua empresa que serão utilizados em cadastros e etapas de produção.',
                link: `${defaultPath}/setores`,
                permission: 'company_settings:sectors:view',
              },
            ]
          : []),
        // O expediente da empresa é do ELITE (GP-49): o padrão de cada
        // gerenciador novo; o cadastro fica com o da produção. A tela da
        // produção ainda está em DEMO_ROUTES: o cartão só aparece com a flag
        ...(hasFeature(FEATURES.PRODUCTION.PRODUCTION_MANAGER)
          ? [
              {
                title: 'Expediente',
                icon: IconCalendarTime,
                description:
                  'Dias e horário de trabalho, intervalo e feriados. Cada setor novo da produção começa com esse horário.',
                link: 'producao?aba=expediente',
                permission: 'production:production:view',
                demo: true,
              },
            ]
          : []),
        {
          title: 'Padrão de medida',
          icon: IconRuler2,
          description:
            'Defina os padrões usados para quantificar diferentes propriedades.',
          cta: <MeasureDefaultsDialog />,
          permission: 'company_settings:measurement_standards:edit',
        },
        {
          title: 'Colaboradores e usuários',
          status: people,
          visual: (
            <UsersUsage
              quota={peopleTotals?.USERS as UsersQuotaType | undefined}
            />
          ),
          icon: IconUserShield,
          description: 'Gerencie os usuários e suas permissões',
          link: `${defaultPath}/colaboradores-e-usuarios`,
          permission: 'company_settings:users:view',
        },
        // Recurso do PRO: aparece só quando o plano tiver a chave
        ...(hasFeature(FEATURES.COSTS.COST_BASE)
          ? [
              {
                title: 'Patrimônios',
                icon: IconBuildingWarehouse,
                description:
                  'Cadastre máquinas, equipamentos, móveis e veículos, com depreciação e custo por unidade',
                link: `${defaultPath}/patrimonios`,
                permission: ['cost:base:view', 'values:values:view'],
                demo: true,
              },
            ]
          : []),
      ],
    },
  ]

  return <CompanySettingsList settings={settings} />
}

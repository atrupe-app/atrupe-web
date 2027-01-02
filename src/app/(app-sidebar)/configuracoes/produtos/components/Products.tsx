'use client'

import { useEffect, useState } from 'react'

// UI
import { Card } from '@/components/ui/card'
import { TooltipProvider } from '@/components/ui/tooltip'

// Components
import {
  ListDataTotalEmpty,
  ListDataStatusEmpty,
} from '@/components/common/TableEmptyState'
import { ProductsData } from './ProductsTable/ProductsData'
import { ListSkeleton } from '@/components/common/ListSkeleton'
import { TabNavType, Topbar } from '@/components/common/Topbar'
import { ProductsFilter } from './ProductsTable/ProductsFilter'
import { NewProduct, NewProductTriggerButton } from './NewProduct'
import { ProductFiscalDataDialog } from './ProductFiscalData'
import { usePermissions } from '@/hooks/usePermissions'
import { useRouter } from '@/hooks/useRouter'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { FEATURES } from '@/consts/features'
import { PermissionGate } from '@/components/common/PermissionGate'
import { TableFiltersHeader } from '@/components/common/TableHeader'
import { FiscalPendenciasAlert } from './FiscalPendenciasAlert'
import { ActionButton } from '@/components/common/ActionButton'
import { ExportDataButton } from '@/components/common/ExportDataButton'

// Types
import type { SearchParamsType } from '@/types/coreTypes'
import type { ExportColumn } from '@/lib/export-excel'
import type { ProductListType } from '@/types/settings/products'

// Actions
import { getData, getDataOld } from '@/actions/_cruds'

// Libs
import { convertRawToUnitCost } from '@/components/common/form/global-inputs/products/UnitCostInput'

// Third-party
import { useQuery } from '@tanstack/react-query'

// Icons
import { IconPackageOff, IconFolders } from '@tabler/icons-react'

function getProductUnitKind(product: ProductListType) {
  return product.items?.[0]?.unitKind || 'UNITY'
}

function getVisualCurrencyValue(product: ProductListType, value: number) {
  return convertRawToUnitCost(getProductUnitKind(product), value || 0) / 100
}

const PRODUCT_EXPORT_COLUMNS: ExportColumn<ProductListType>[] = [
  {
    header: 'Produto',
    key: 'name',
  },
  {
    header: 'Código',
    key: 'code',
  },
  {
    header: 'Status',
    getValue: (product) => (product.isActive ? 'Ativo' : 'Inativo'),
  },
  {
    header: 'Grupo',
    getValue: (product) => product.category?.name,
  },
  {
    header: 'Setor',
    key: 'sectorName',
  },
  {
    header: 'Unidade',
    getValue: (product) => getProductUnitKind(product),
  },
  {
    // unitCost é o preço de venda por unidade de medida (R$/m², R$/hora), o
    // mesmo da coluna "Preço de venda" da tela: o nome "Custo unitário" do
    // EC-28 fazia o cliente ler a própria tabela de preços como custo (CC-2)
    // A primeira unidade de venda, a da coluna Unidade: o unitCost do produto
    // soma todas, inclusive m² com unidade (Lite 4, item 07)
    header: 'Preço de venda',
    type: 'currency',
    getValue: (product) =>
      getVisualCurrencyValue(
        product,
        product.items?.[0]?.unitCost ?? product.unitCost,
      ),
  },
  {
    // salePrice é o total da medida padrão, em centavos: não passa pela
    // conversão de unidade, que o multiplicava por 1.000.000 (EC-28)
    header: 'Valor total',
    type: 'currency',
    getValue: (product) =>
      (product.items?.[0]?.salePrice ?? product.salePrice ?? 0) / 100,
  },
]

// Colunas exclusivas do módulo de Nota Fiscal — só exportadas quando contratado
const PRODUCT_FISCAL_EXPORT_COLUMNS: ExportColumn<ProductListType>[] = [
  {
    header: 'NCM',
    getValue: (product) => product.fiscalData?.ncm,
  },
  {
    header: 'CEST',
    getValue: (product) => product.fiscalData?.cest,
  },
  {
    header: 'CFOP interno',
    getValue: (product) => product.fiscalData?.cfopInState,
  },
  {
    header: 'CFOP externo',
    getValue: (product) => product.fiscalData?.cfopOutState,
  },
  {
    header: 'ICMS CST',
    getValue: (product) => product.fiscalData?.icmsCst,
  },
  {
    header: 'PIS CST',
    getValue: (product) => product.fiscalData?.pisCst,
  },
  {
    header: 'COFINS CST',
    getValue: (product) => product.fiscalData?.cofinsCst,
  },
  {
    header: 'Código do serviço',
    getValue: (product) => product.fiscalData?.codigoServico,
  },
  {
    header: 'Alíquota ISS',
    type: 'percent',
    getValue: (product) => product.fiscalData?.aliquotaIss,
  },
  {
    header: 'Discriminacao',
    getValue: (product) => product.fiscalData?.discriminacao,
  },
]

export function Products({ searchParams: urlParams }: SearchParamsType) {
  // ?produto=<id> abre o cadastro dele (o Corrigir das pendências fiscais e o
  // Resultado da locação, 01/01/2027); não é filtro da lista
  // &aba=composicao abre a janela na aba Composição (o lugar da antiga
  // página da composição)
  const {
    produto: linkedProductId,
    aba: linkedTab,
    ...searchParams
  } = urlParams
  const [openDialog, setOpenDialog] = useState<string>('')
  const [selectedProductId, setSelectedProductId] = useState<string>('')
  const [selectedProductName, setSelectedProductName] = useState<string>('')
  const { hasAllPermissions } = usePermissions()
  const { hasFiscalModule, hasFeature } = usePlanFeatures()

  const canConfigureProductFiscalData =
    hasFiscalModule() && hasAllPermissions(['nota_fiscal:config:edit'])
  // No PRO o produto recém-criado reabre na aba Composição (CP-16)
  const canCompose = hasFeature(FEATURES.COSTS.COST_BASE)
  const router = useRouter()

  useEffect(() => {
    if (!linkedProductId) return
    setSelectedProductId(linkedProductId as string)
    setOpenDialog(
      linkedTab === 'composicao' && canCompose
        ? 'compose-product'
        : 'edit-product',
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedProductId, linkedTab])

  // No PRO, o produto novo reabre na aba Composição, que termina no bloco
  // Venda: a unidade e o preço (Maicol, 31/12/2026 e 02/01/2027)
  const openComposition = (product: { id: string }) =>
    setTimeout(() => {
      setSelectedProductId(product.id)
      setOpenDialog('compose-product')
    }, 500)

  const openAfterCreate = (product: { id: string; name: string }) => {
    setTimeout(() => {
      setSelectedProductId(product.id)
      setSelectedProductName(product.name)
      setOpenDialog(canCompose ? 'compose-product' : 'fiscal-data')
    }, 500)
  }

  // O botão Tabelar valores do produto novo (Maicol, 20/12/2026): o produto
  // é salvo e reabre na tabela de valores
  const openTableAfterCreate = (product: { id: string; name: string }) => {
    setTimeout(() => {
      setSelectedProductId(product.id)
      setSelectedProductName(product.name)
      setOpenDialog('table-product')
    }, 500)
  }

  // EC-26: sem a permissão "Valores", a planilha sai sem as colunas de preço
  const canSeeValues = hasAllPermissions(['values:values:view'])

  const baseColumns = canSeeValues
    ? PRODUCT_EXPORT_COLUMNS
    : PRODUCT_EXPORT_COLUMNS.filter((column) => column.type !== 'currency')

  const exportColumns = hasFiscalModule()
    ? [...baseColumns, ...PRODUCT_FISCAL_EXPORT_COLUMNS]
    : baseColumns

  const { data, isLoading } = useQuery({
    staleTime: Infinity,
    queryKey: ['product-totals'],
    queryFn: () => getDataOld({ route: 'productTotalsRoute' }),
  })

  const totals: { [key: string]: number } = {
    ativos: data?.ACTIVE,
    inativos: data?.INACTIVE,
    todos: data?.TOTAL,
  }

  const status = searchParams.status
  const statusEmpty = totals?.[status] === 0

  const tabs: TabNavType[] = [
    {
      value: 'ACTIVE',
      tab: 'ativos',
      label: 'Ativos',
      count: totals?.ativos,
    },
    {
      value: 'INACTIVE',
      tab: 'inativos',
      label: 'Inativos',
      count: totals?.inativos,
    },
  ]

  const statusLabel =
    tabs?.find((tab) => tab.tab === searchParams.status)?.label || ''

  const getExportProducts = async () => {
    const exportStatus =
      tabs.find((tab) => tab.tab === searchParams.status)?.value || ''
    const filters = { ...searchParams, status: exportStatus }
    const result = await getData({ route: '/product/export', filters })

    if (!result.success) {
      throw new Error(result.message)
    }

    return (result.data || []) as ProductListType[]
  }

  return (
    <PermissionGate permissions={['product_settings:products:view']}>
      <div className="space-y-5">
        <Topbar
          title="Produtos"
          tabs={tabs}
          activeTab={searchParams?.status || 'ativos'}
          paramName="status"
          countsLoading={isLoading}
          primaryCta={
            <TooltipProvider>
              {/* Exportar só aparece com o que exportar (18/12/2026) */}
              {(totals?.todos ?? 0) > 0 && (
                <PermissionGate
                  permissions={['product_settings:products:export']}
                >
                  <ExportDataButton
                    columns={exportColumns}
                    fileName="produtos"
                    getData={getExportProducts}
                    sheetName="Produtos"
                    emptyMessage="Nenhum produto disponível para exportação"
                  />
                </PermissionGate>
              )}
              <ActionButton
                tooltip="Grupos de produtos"
                size="iconMd"
                variant="neutralOutline"
                Icon={IconFolders}
                link="/configuracoes/produtos/grupo-de-produtos"
              />
              <PermissionGate
                permissions={['product_settings:products:create']}
              >
                <NewProductTriggerButton
                  outsourced
                  onOpenChange={() => {
                    setOpenDialog('new-outsourced')
                  }}
                />
                <NewProductTriggerButton
                  onOpenChange={() => {
                    setOpenDialog('new-product')
                  }}
                />
              </PermissionGate>
            </TooltipProvider>
          }
        />
        {/* As pendências são da emissão: sem o módulo, a API recusa a rota */}
        {hasFiscalModule() &&
          hasAllPermissions(['nota_fiscal:config:view']) && (
            <FiscalPendenciasAlert />
          )}

        <div>
          <Card>
            {isLoading ? (
              <ListSkeleton cols={5} filters={1} />
            ) : totals?.todos && totals?.todos > 0 ? (
              statusEmpty ? (
                <ListDataStatusEmpty
                  title={`Nenhum produto para o status: ${statusLabel}`}
                  icon={IconPackageOff}
                />
              ) : (
                <>
                  <TableFiltersHeader searchParams={searchParams} narrowSearch>
                    <ProductsFilter searchParams={searchParams} />
                  </TableFiltersHeader>
                  <ProductsData searchParams={searchParams} tabs={tabs} />
                </>
              )
            ) : (
              <ListDataTotalEmpty
                icon={IconPackageOff}
                title="Nenhum produto cadastrado"
                description="Cadastre seu primeiro produto"
                cta={
                  <NewProduct
                    open={openDialog === 'new-product'}
                    onOpenChange={() => setOpenDialog('')}
                    onSuccess={(product, intent) => {
                      if (intent === 'compose') openComposition(product)
                      else if (intent === 'table') openTableAfterCreate(product)
                      else if (canCompose || canConfigureProductFiscalData) {
                        openAfterCreate(product)
                      }
                    }}
                  />
                }
              />
            )}
          </Card>
        </div>
        <NewProduct
          open={openDialog === 'new-product'}
          onOpenChange={() => setOpenDialog('')}
          onSuccess={(product, intent) => {
            if (intent === 'compose') openComposition(product)
            else if (intent === 'table') openTableAfterCreate(product)
            else if (canCompose || canConfigureProductFiscalData) {
              openAfterCreate(product)
            }
          }}
        />
        {/* O produto terceirizado (T-5): o mesmo formulário, já com a
            estrutura Terceirizado (EP-1) */}
        <NewProduct
          open={openDialog === 'new-outsourced'}
          initialValues={{ structure: 'OUTSOURCED' }}
          onOpenChange={() => setOpenDialog('')}
          onSuccess={(product, intent) => {
            if (intent === 'compose') openComposition(product)
            else if (intent === 'table') openTableAfterCreate(product)
            else if (canCompose || canConfigureProductFiscalData) {
              openAfterCreate(product)
            }
          }}
        />
        <NewProduct
          open={openDialog === 'edit-product'}
          editMode
          productId={selectedProductId}
          onOpenChange={(open) => {
            if (!open) {
              setOpenDialog('')
              setSelectedProductId('')
              // O endereço volta ao da lista: o mesmo atalho abre de novo
              router.replace(
                `/configuracoes/produtos?${new URLSearchParams(
                  searchParams as Record<string, string>,
                )}`,
              )
            }
          }}
        />
        <NewProduct
          open={openDialog === 'compose-product'}
          editMode
          productId={selectedProductId}
          initialTab="composition"
          onOpenChange={(open) => {
            if (!open) {
              setOpenDialog('')
              setSelectedProductId('')
              setSelectedProductName('')
              // Aberta pelo endereço, ele volta ao da lista
              if (linkedProductId) {
                router.replace(
                  `/configuracoes/produtos?${new URLSearchParams(
                    searchParams as Record<string, string>,
                  )}`,
                )
              }
            }
          }}
        />
        <NewProduct
          open={openDialog === 'table-product'}
          editMode
          autoOpenTable
          productId={selectedProductId}
          onOpenChange={(open) => {
            if (!open) {
              setOpenDialog('')
              setSelectedProductId('')
              setSelectedProductName('')
            }
          }}
        />
        <ProductFiscalDataDialog
          open={openDialog === 'fiscal-data'}
          productId={selectedProductId}
          productName={selectedProductName}
          onOpenChange={(open) => {
            if (!open) {
              setOpenDialog('')
              setSelectedProductId('')
              setSelectedProductName('')
            }
          }}
        />
      </div>
    </PermissionGate>
  )
}

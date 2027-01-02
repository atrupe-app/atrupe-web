// Types
import type { BadgeType } from '@/types/coreTypes'
import type {
  AssetKind,
  AssetRegisterType,
  AssetUnit,
  CostNature,
  AssetLifeStatus,
} from '@/app/(app-sidebar)/configuracoes/empresa-e-sistema/patrimonios/types'

// Unidade única em todas as telas (MT-6)
export const assetUnitObj: { [key in AssetUnit]: string } = {
  HR: 'HR – Hora',
  M2: 'M² – Metro quadrado',
  M: 'M – Metro',
  KM: 'KM – Quilometragem',
  UN: 'UN – Unidade',
  KG: 'KG – Quilograma',
  LT: 'LT – Litro',
  DAY: 'Dia',
}

export const assetUnitShort: { [key in AssetUnit]: string } = {
  HR: 'h',
  M2: 'm²',
  M: 'm',
  KM: 'km',
  UN: 'un',
  KG: 'kg',
  LT: 'l',
  DAY: 'dia',
}

// A quantidade com a unidade: só o dia tem plural na sigla
export const assetUnitFor = (unit: AssetUnit, value: number) =>
  unit === 'DAY' && value !== 1 ? 'dias' : assetUnitShort[unit]

// O dia vem do tipo de patrimônio de locação: não é escolhido numa lista
export const assetUnitOptions = (Object.keys(assetUnitObj) as AssetUnit[])
  .filter((unit) => unit !== 'DAY')
  .map((unit) => ({ value: unit, label: assetUnitObj[unit] }))

// O tipo de cadastro do bem (23/12/2026)
export const assetRegisterTypeObj: { [key in AssetRegisterType]: string } = {
  COMMON: 'Patrimônio genérico',
  CNC: 'Equipamento CNC',
  VISUAL_PRINTER: 'Impressora de comunicação visual',
  GRAPHIC_PRINTER: 'Impressora de gráfica rápida',
  OFFSET_PRINTER: 'Impressora offset',
  FINISHING: 'Equipamento de acabamento',
  VEHICLE: 'Veículo',
  RENTAL: 'Painel ou equipamento de locação',
}

// Agrupamento da listagem, mantido depois que os tipos saíram (P-29)
export const assetKindObj: { [key in AssetKind]: string } = {
  MACHINES: 'Máquinas e equipamentos',
  FURNITURE: 'Móveis e utensílios',
  VEHICLES: 'Veículos e frota',
}

export const assetKindOptions = (Object.keys(assetKindObj) as AssetKind[]).map(
  (kind) => ({ value: kind, label: assetKindObj[kind] }),
)

// Ciclo de vida (P-9) e inconsistência (P-26)
export const assetLifeStatusObj: { [key in AssetLifeStatus]: BadgeType } = {
  DEPRECIATING: { text: 'Em depreciação', variant: 'successLight' },
  REVIEW_NEEDED: { text: 'Revisão necessária', variant: 'warningLight' },
  DEPRECIATED: { text: 'Depreciado', variant: 'blueLight' },
  INCONSISTENT: { text: 'Inconsistência', variant: 'errorLight' },
  INACTIVE: { text: 'Inativo', variant: 'neutralLight' },
}

// As três naturezas de custo confirmadas pelo time (P-6)
export const costNatureObj: { [key in CostNature]: string } = {
  FIXED: 'Custos fixos',
  MACHINE_VARIABLE: 'Custos variáveis — toda a máquina',
  SETUP_VARIABLE: 'Custos variáveis — configuração produtiva',
}

export const costNatureOptions = (
  Object.keys(costNatureObj) as CostNature[]
).map((nature) => ({ value: nature, label: costNatureObj[nature] }))

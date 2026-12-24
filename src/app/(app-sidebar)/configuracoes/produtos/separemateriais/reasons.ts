// Os motivos da API, como a tela mostra.

// Types
import type { SeparateBlock, SeparateSkipReason } from './types'

/** O selo do produto que não pode virar material */
export const BLOCK_LABEL: Record<SeparateBlock, string> = {
  SECTOR_BASE: 'Base do setor',
  SERVICE: 'Serviço',
  OUTSOURCED: 'Terceirizado',
  RENTAL: 'Locação',
  PRINT: 'Produto de gráfica',
  COMPOSITION: 'Com composição',
  PART: 'Dentro de outro produto',
  VARIATIONS: 'Com variações',
  UNITS: 'Mais de uma unidade',
}

/** Por que um dos marcados não mudou de lugar */
export const SKIP_LABEL: Record<SeparateSkipReason, string> = {
  ...BLOCK_LABEL,
  INACTIVE: 'Já tinha saído de Produtos',
  NOT_SEPARATED: 'Sem material com esse nome',
  SECTOR_INACTIVE: 'Setor inativo',
}

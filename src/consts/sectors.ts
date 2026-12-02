import type { ComponentType } from 'react'

import {
  IconCnc,
  IconTime,
  IconFleet,
  IconPrint,
  IconRental,
  IconCreation,
  IconDelivery,
  IconPainting,
  IconProperty,
  IconClothing,
  IconWoodwork,
  IconCommercial,
  IconFinishing,
  IconMetalwork,
  IconWarehouse,
  IconOutsourced,
  IconProduction,
  IconSerigraphy,
  IconFastPrinting,
  IconInstallation,
  IconClientPickup,
  IconAdministration,
} from '@/assets/icons/pictogramas'
import type { PictogramaProps } from '@/assets/icons/pictogramas'

// Cada setor tem uma cor (regra de 05/10/2026, área 9 §4.14): um padrão
// inicial por setor conhecido, que o cadastro de setores pode trocar. A cor
// acompanha o setor em todo lugar: gerenciador, ficha de produção, Agenda de
// entrega, composição e lista de processos. O tipo de tarefa não tem cor
// própria: usa a do setor.
// Paleta refeita em 25/11/2026 (crítica de layout): os setores que viram
// etapa de produção têm matizes espaçados em OKLCH, com contraste de texto
// ≥ 4,5:1 sobre branco e diferença perceptível entre si (ΔE OKLab ≥ 0,05);
// nenhum é laranja (a marca, desde 26/11/2026), carmim (erro) nem verde
// (dinheiro): a Serralheria virou azul-aço e a Confecção, ameixa. Os
// setores administrativos ficam numa família neutra, de ardósia, porque
// raramente viram etapa.
const sectors: {
  [key: string]: {
    text: string
    icon: ComponentType<PictogramaProps>
    color: string
  }
} = {
  'device-desktop-analytics': {
    text: 'Administração',
    icon: IconAdministration,
    color: '#64748B',
  },
  shirt: {
    text: 'Confecção',
    icon: IconClothing,
    color: '#7D4E6E',
  },
  cnc: {
    text: 'CNC',
    icon: IconCnc,
    color: '#0D7CB6',
  },
  'heart-handshake': {
    text: 'Comercial',
    icon: IconCommercial,
    color: '#5B6B82',
  },
  bulb: {
    text: 'Criação',
    icon: IconCreation,
    color: '#6D47B8',
  },
  'package-export': {
    text: 'Entrega',
    icon: IconDelivery,
    color: '#107C73',
  },
  'user-up': {
    text: 'Retirada Cliente',
    icon: IconClientPickup,
    color: '#6B7468',
  },
  printer: {
    text: 'Impressão Rápida',
    icon: IconFastPrinting,
    color: '#0B7F94',
  },
  slice: {
    text: 'Acabamento',
    icon: IconFinishing,
    color: '#966A00',
  },
  truck: {
    text: 'Frota',
    icon: IconFleet,
    color: '#59656F',
  },
  track: {
    text: 'Instalação',
    icon: IconInstallation,
    color: '#04585C',
  },
  hacksaw: {
    text: 'Marcenaria',
    icon: IconWoodwork,
    color: '#7A4306',
  },
  metalwork: {
    text: 'Serralheria',
    icon: IconMetalwork,
    color: '#45607F',
  },
  'users-group': {
    text: 'Terceirizado',
    icon: IconOutsourced,
    color: '#5A5D04',
  },
  painting: {
    text: 'Pintura',
    icon: IconPainting,
    color: '#B53C7F',
  },
  print: {
    text: 'Impressão',
    icon: IconPrint,
    color: '#2E49B2',
  },
  'settings-cog': {
    text: 'Produção',
    icon: IconProduction,
    color: '#475569',
  },
  'devices-2': {
    text: 'Patrimônio',
    icon: IconProperty,
    color: '#78716C',
  },
  'presentation-analytics': {
    text: 'Painel',
    icon: IconRental,
    color: '#5F6475',
  },
  'screen-printing': {
    text: 'Serigrafia',
    icon: IconSerigraphy,
    color: '#8C399E',
  },
  'clock-hour-8': {
    text: 'Controle',
    icon: IconTime,
    color: '#57606B',
  },
  wallpaper: {
    text: 'Estoque',
    icon: IconWarehouse,
    color: '#7A6E5D',
  },
}

// A paleta oferecida no cadastro de setores: as cores padrão, sem repetição,
// mais uma neutra. Todas legíveis sobre branco; nenhuma verde nem vermelha
export const SECTOR_PALETTE = Array.from(
  new Set([...Object.values(sectors).map((item) => item.color), '#4B5563']),
)

// Cor de reserva para setor desconhecido
export const SECTOR_FALLBACK_COLOR = '#4B5563'

// Ordena os setores alfabeticamente
export const sectorIcons = Object.fromEntries(
  Object.entries(sectors).sort(([, a], [, b]) => a.text.localeCompare(b.text)),
)

// O setor conhecido pelo nome, para quem só tem o nome (a composição, o
// processo, a tarefa). Setores que o legado nomeia de outro jeito (Gráfica,
// Produção) caem no mais próximo
const sectorByName = (name: string) => {
  const lower = name.trim().toLowerCase()
  const entries = Object.values(sectors)
  const exact = entries.find((item) => item.text.toLowerCase() === lower)
  if (exact) return exact
  const starts = entries.find((item) =>
    lower.startsWith(item.text.toLowerCase()),
  )
  if (starts) return starts
  if (lower.includes('gráfica') || lower.includes('grafica')) {
    return sectors.printer
  }
  if (lower.includes('acabamento')) return sectors.slice
  return null
}

// A chave do ícone pelo nome, para o setor criado só com o nome (a etapa
// "Seus setores de produção", área 9 §4.16)
export const sectorKeyByName = (name: string) => {
  const found = sectorByName(name)
  return found
    ? Object.keys(sectors).find((key) => sectors[key] === found)
    : undefined
}

// O ícone do setor pelo nome, para as caixas do fluxo da composição (FL-5):
// a mesma figura que o modal "Qual item deseja adicionar?" usa
export const sectorIconByName = (name: string) =>
  sectorByName(name)?.icon || IconProduction

// A cor padrão do setor, pelo ícone (cadastro) ou pelo nome (composição)
export const sectorDefaultColor = (sector: {
  icon?: string | null
  name?: string | null
}) => {
  if (sector.icon && sectors[sector.icon]) return sectors[sector.icon].color
  if (sector.name)
    return sectorByName(sector.name)?.color || SECTOR_FALLBACK_COLOR
  return SECTOR_FALLBACK_COLOR
}

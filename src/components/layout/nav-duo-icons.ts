// Ícone duotone de cada módulo do menu, pelo caminho do módulo (consts/nav.ts).
// Fica fora do nav.ts porque ele também é lido no servidor, e o Phosphor é
// componente de cliente (26/11/2026)

import {
  AddressBook,
  Calculator,
  ChartBar,
  ClipboardText,
  Factory,
  GearSix,
  GraduationCap,
  House,
  Package,
  Receipt,
  Storefront,
  UsersThree,
  Wallet,
} from '@phosphor-icons/react'
import type { DuoIconComponent } from '@/components/ui/duo-icon'

export const NAV_DUO_ICONS: Record<string, DuoIconComponent> = {
  '/dashboard': House,
  '/vendas': Storefront,
  '/financeiro': Wallet,
  '/base-de-custos': Calculator,
  '/producao': Factory,
  '/nota-fiscal/emitir': Receipt,
  '/cadastros': AddressBook,
  '/estoque': Package,
  '/relatorios': ChartBar,
  '/configuracoes': GearSix,
  '/academy': GraduationCap,
  '/admin/avaliacao': ClipboardText,
  '/admin/clientes': UsersThree,
  '/admin/academy': GraduationCap,
  '/admin/sistema': GearSix,
}

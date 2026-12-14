// Type
import {
  LogoItau,
  LogoStripe,
  LogoPayPal,
  LogoBradesco,
  LogoSantander,
  LogoAtrupe,
  LogoBancoDoBrasil,
  LogoCaixa,
  LogoNubank,
  LogoInter,
  LogoC6,
  LogoBtg,
  LogoSicredi,
  LogoSicoob,
  LogoBv,
  LogoOriginal,
  LogoBrb,
  LogoAsaas,
  LogoStone,
  LogoArbi,
  LogoMercadoPago,
  LogoPagBank,
  LogoSafra,
  LogoBanrisul,
  LogoCora,
  LogoNeon,
  LogoPicPay,
  LogoPan,
  LogoCresol,
  LogoUnicred,
  LogoBnb,
} from '@/assets/logos'
import { BadgeType } from '@/types/coreTypes'
import type { ComponentType } from 'react'
import type { LogoProps } from '@/assets/logos'

export const cashControlStatusObj: {
  [key: string]: BadgeType
} = {
  OPEN: { text: 'Aberto', variant: 'blueLight' },
  CLOSED: { text: 'Fechado', variant: 'warningLight' },
}

export const bankIcons: {
  [key: string]: ComponentType<LogoProps>
} = {
  company: LogoAtrupe,
  payPal: LogoPayPal,
  bradesco: LogoBradesco,
  bancoBradesco: LogoBradesco,
  stripe: LogoStripe,
  bancoItau: LogoItau,
  bancoDoBrasil: LogoBancoDoBrasil,
  caixaEconomicaFederal: LogoCaixa,
  bancoSantanderBrasil: LogoSantander,
  // As chaves que a API manda (o campo icon do banco)
  nubank: LogoNubank,
  bancoInter: LogoInter,
  c6Bank: LogoC6,
  btgPactual: LogoBtg,
  bancoCooperativoSicredi: LogoSicredi,
  bancoob: LogoSicoob,
  bancoVotorantim: LogoBv,
  bancoOriginal: LogoOriginal,
  brbBancoDeBrasilia: LogoBrb,
  asaas: LogoAsaas,
  stonePagamentos: LogoStone,
  bcoArbi: LogoArbi,
  // Os bancos da lista do Banco Central, que chegam sem ícone: a chave vem
  // do código do banco (iconByCode, em actions/cash-accounts)
  mercadoPago: LogoMercadoPago,
  pagBank: LogoPagBank,
  bancoSafra: LogoSafra,
  banrisul: LogoBanrisul,
  cora: LogoCora,
  neon: LogoNeon,
  picPay: LogoPicPay,
  bancoPan: LogoPan,
  cresol: LogoCresol,
  unicred: LogoUnicred,
  bancoDoNordeste: LogoBnb,
}

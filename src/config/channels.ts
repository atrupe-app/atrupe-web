/**
 * As duas versões do Atrupe (plano de 02/12/2026): a de sempre e a beta, que
 * é a versão nova liberada a empresas escolhidas, sobre o mesmo banco da
 * produção. A API recusa a empresa que está na versão errada com 409 e um
 * código que diz para onde ela vai; o front a leva para lá.
 *
 * Os endereços vêm daqui, e não da resposta da API, para o front nunca seguir
 * um endereço que chegou de fora.
 */

export type Channel = 'beta' | 'estavel'

export const BETA_APP_URL =
  process.env.NEXT_PUBLIC_BETA_APP_URL || 'https://beta.atrupe.com.br'

export const STABLE_APP_URL =
  process.env.NEXT_PUBLIC_STABLE_APP_URL || 'https://app.atrupe.com.br'

/** O destino pelo código da API (`WRONG_CHANNEL_*`), ou null. */
export function channelFromCode(code: unknown): Channel | null {
  if (code === 'WRONG_CHANNEL_BETA') return 'beta'
  if (code === 'WRONG_CHANNEL_STABLE') return 'estavel'
  return null
}

/** O destino lido da URL (`?versao=`), só se for um dos dois. */
export function channelFromParam(value: unknown): Channel | null {
  return value === 'beta' || value === 'estavel' ? value : null
}

export function channelUrl(channel: Channel): string {
  return `${channel === 'beta' ? BETA_APP_URL : STABLE_APP_URL}/login`
}

export const CHANNEL_MESSAGE: Record<Channel, string> = {
  beta: 'Sua empresa está usando a versão beta do Atrupe. Entre por ela para continuar.',
  estavel:
    'Sua empresa usa a versão de sempre do Atrupe. Entre por ela para continuar.',
}

export const CHANNEL_BUTTON: Record<Channel, string> = {
  beta: 'Entrar na versão beta',
  estavel: 'Entrar na versão de sempre',
}

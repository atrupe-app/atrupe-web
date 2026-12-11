/**
 * Os dois endereços do Atrupe (plano de 02/12/2026): o de sempre e o do beta,
 * onde empresas escolhidas experimentam os novos recursos e melhorias antes da
 * publicação para todos, sobre o mesmo banco da produção. A API recusa a
 * empresa que entrou pelo endereço errado com 409 e um código que diz para
 * onde ela vai; o front a leva para lá.
 *
 * Os endereços vêm daqui, e não da resposta da API, para o front nunca seguir
 * um endereço que chegou de fora.
 */

export type Channel = 'beta' | 'estavel'

export const BETA_APP_URL =
  process.env.NEXT_PUBLIC_BETA_APP_URL || 'https://beta.atrupe.com.br'

export const STABLE_APP_URL =
  process.env.NEXT_PUBLIC_STABLE_APP_URL || 'https://app.atrupe.com.br'

/**
 * O guia da atualização em PDF, tela por tela, com o antes e o agora
 * (07/12/2026). A caixa de aceite leva a ele. Fica em public/docs, servido
 * pelo próprio front, nos dois endereços.
 */
export const UPDATE_GUIDE_URL = '/docs/atrupe-start-guia-da-atualizacao.pdf'

/** O endereço sem o protocolo e sem a barra final, como o usuário o lê. */
export function hostOf(url: string): string {
  return url.replace(/^https?:\/\//, '').replace(/\/+$/, '')
}

/**
 * Este build é o do beta: o deploy-beta.yml põe o endereço do beta em
 * NEXT_PUBLIC_APP_URL. Mostra a etiqueta "beta" sobre o logo.
 */
export const IS_BETA_APP =
  !!process.env.NEXT_PUBLIC_APP_URL &&
  hostOf(process.env.NEXT_PUBLIC_APP_URL) === hostOf(BETA_APP_URL)

/**
 * O endereço de sempre leva ao beta (11/12/2026): todas as empresas foram
 * para ele, e os dois endereços confundiam. Desligar aqui devolve a entrada
 * em app.atrupe.com.br (src/lib/leva-ao-beta.ts).
 */
export const STABLE_LEADS_TO_BETA = true

/**
 * `?permanecer=1` no endereço de sempre: a pessoa não é levada ao beta. É o
 * caminho da empresa que o beta recusa, por não estar nele.
 */
export const STAY_PARAM = 'permanecer'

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
  return channel === 'beta'
    ? `${BETA_APP_URL}/login`
    : `${STABLE_APP_URL}/login?${STAY_PARAM}=1`
}

export const CHANNEL_MESSAGE: Record<Channel, string> = {
  beta: 'Sua empresa está no beta do Atrupe e experimenta os novos recursos antes da publicação para todos. Para continuar, entre pelo endereço do beta.',
  estavel:
    'Sua empresa não está no beta. Para continuar, entre pelo endereço de sempre do Atrupe.',
}

export const CHANNEL_BUTTON: Record<Channel, string> = {
  beta: 'Entrar no beta',
  estavel: 'Entrar pelo endereço de sempre',
}

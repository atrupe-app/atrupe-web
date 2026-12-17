// A origem do cadastro de teste (Maicol, 17/12/2026): de qual anúncio ou canal
// a pessoa veio. O site institucional (www.atrupe.com.br) grava dois cookies
// no domínio .atrupe.com.br, pelo Gerenciador de Tags do Google; aqui eles só
// são lidos, no primeiro passo do cadastro, para valer também no cadastro
// incompleto.
//
// Contrato dos cookies (valor: JSON com encodeURIComponent):
//   atrupe_origem_primeira — primeira visita, 90 dias, nunca sobrescrito
//   atrupe_origem_ultima   — visita mais recente com origem identificada
//   { source, medium, campaign, content, term, landing, referrer,
//     click_ids: { gclid, fbclid, ... }, ts }
//
// Sem cookie, valem os utm_* e os códigos de clique do próprio link do
// cadastro; sem nada, a origem é "direto". O servidor confere e corta tudo de
// novo antes de gravar: isto é conteúdo que o visitante pode alterar. Nada
// aqui lança erro — cookie ausente ou malformado nunca atrapalha o cadastro.

export const COOKIE_PRIMEIRA = 'atrupe_origem_primeira'
export const COOKIE_ULTIMA = 'atrupe_origem_ultima'
export const ORIGEM_DIRETO = 'direto'

/** Acima disto o cookie é ignorado sem ser lido. */
const TAMANHO_MAXIMO = 4000

/** Os códigos de clique das plataformas, guardados para a segunda etapa. */
const CODIGOS_DE_CLIQUE = [
  'gclid',
  'gbraid',
  'wbraid',
  'fbclid',
  'msclkid',
  'ttclid',
  'li_fat_id',
  'oppref',
]

export interface VisitaDeOrigem {
  source?: string
  medium?: string
  campaign?: string
  content?: string
  term?: string
  landing?: string
  referrer?: string
  click_ids?: Record<string, string>
  ts?: string
}

export interface OrigemDoCadastro {
  first?: VisitaDeOrigem
  last?: VisitaDeOrigem
}

/** O valor de um cookie, como está em `document.cookie`. */
function valorDoCookie(cookies: string, nome: string): string | null {
  for (const parte of cookies.split(';')) {
    const igual = parte.indexOf('=')
    if (igual < 0) continue
    if (parte.slice(0, igual).trim() === nome) return parte.slice(igual + 1)
  }
  return null
}

/** A visita gravada num cookie, ou nulo quando ele falta ou está estragado. */
export function visitaDoCookie(
  cookies: string,
  nome: string,
): VisitaDeOrigem | null {
  try {
    const bruto = valorDoCookie(cookies, nome)
    if (!bruto || bruto.length > TAMANHO_MAXIMO) return null
    const valor: unknown = JSON.parse(decodeURIComponent(bruto.trim()))
    if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return null
    return valor as VisitaDeOrigem
  } catch {
    return null
  }
}

/** A visita descrita pelos parâmetros de um link (utm_* e códigos de clique). */
export function visitaDoLink(
  busca: string,
  agora: Date,
): VisitaDeOrigem | null {
  try {
    const params = new URLSearchParams(busca)
    const texto = (nome: string) => (params.get(nome) ?? '').slice(0, 300)
    const codigos: Record<string, string> = {}
    for (const codigo of CODIGOS_DE_CLIQUE) {
      const valor = texto(codigo)
      if (valor) codigos[codigo] = valor
    }
    const visita: VisitaDeOrigem = {
      source: texto('utm_source'),
      medium: texto('utm_medium'),
      campaign: texto('utm_campaign'),
      content: texto('utm_content'),
      term: texto('utm_term'),
      click_ids: codigos,
      ts: agora.toISOString(),
    }
    const identificada =
      visita.source ||
      visita.medium ||
      visita.campaign ||
      Object.keys(codigos).length > 0
    return identificada ? visita : null
  } catch {
    return null
  }
}

/**
 * A origem que vai no primeiro passo do cadastro. `buscas` são os parâmetros
 * de link disponíveis, do mais confiável ao menos (o endereço atual e o que a
 * entrada do funil guardou).
 */
export function montarOrigem(
  cookies: string,
  buscas: string[],
  agora: Date = new Date(),
): OrigemDoCadastro {
  const first = visitaDoCookie(cookies, COOKIE_PRIMEIRA)
  const last = visitaDoCookie(cookies, COOKIE_ULTIMA)
  if (first || last) {
    return { first: first ?? undefined, last: last ?? undefined }
  }
  for (const busca of buscas) {
    const visita = visitaDoLink(busca, agora)
    if (visita) return { first: visita, last: visita }
  }
  const direto: VisitaDeOrigem = {
    source: ORIGEM_DIRETO,
    ts: agora.toISOString(),
  }
  return { first: direto, last: direto }
}

/** Os parâmetros que a entrada do funil guardou, de volta em forma de link. */
export function buscaDaAtribuicao(atribuicao: {
  oppref: string | null
  gclid: string | null
  utm: Record<string, string>
}): string {
  const params = new URLSearchParams()
  for (const [chave, valor] of Object.entries(atribuicao.utm ?? {})) {
    if (valor) params.set(chave, valor)
  }
  if (atribuicao.gclid) params.set('gclid', atribuicao.gclid)
  if (atribuicao.oppref) params.set('oppref', atribuicao.oppref)
  return params.toString()
}

/** Lê a origem no navegador. Fora dele, ou em qualquer falha, não manda nada. */
export function lerOrigemDoCadastro(
  atribuicao?: Parameters<typeof buscaDaAtribuicao>[0],
): OrigemDoCadastro | undefined {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return undefined
  }
  try {
    return montarOrigem(document.cookie ?? '', [
      window.location.search,
      atribuicao ? buscaDaAtribuicao(atribuicao) : '',
    ])
  } catch {
    return undefined
  }
}

// --- Super Admin -----------------------------------------------------------

/** A origem como as listas do Super Admin recebem do servidor (já conferida). */
export interface OrigemNaLista {
  source: string
  campaign: string
  first: VisitaDeOrigem | null
  last: VisitaDeOrigem | null
}

/** "fonte / campanha", como a coluna Origem mostra. */
export function resumoDaOrigem(origem: OrigemNaLista | null | undefined) {
  if (!origem?.source) return ''
  return origem.campaign
    ? `${origem.source} / ${origem.campaign}`
    : origem.source
}

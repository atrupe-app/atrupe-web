// Toda resposta que grava a sessão deixa o conjunto inteiro (04/12/2026).
//
// O Auth.js grava o token num cookie só, se couber em 3.968 caracteres, ou em
// pedaços (.0, .1...). Ao gravar, ele apaga só os nomes que vieram no pedido.
// Duas respostas que partiram dos mesmos cookies podem então deixar o
// navegador com o cookie inteiro e os pedaços juntos: o GET da sessão (que
// renova o prazo) volta depois de um update() que passou a gravar em
// pedaços, e regrava o inteiro sem saber deles. Na leitura o Auth.js junta
// tudo, o token não abre e a sessão cai no login. Aconteceu no e2e da conta
// FULL, com o token perto do limite, e pode acontecer ao voltar para a aba
// (o SessionProvider busca a sessão e o provider faz update() juntos).
//
// Aqui, cada resposta que grava um nome da sessão também apaga os nomes
// irmãos que ela não grava. A última resposta a chegar decide o conjunto
// inteiro, e ele sempre abre. No pior caso volta um token anterior, que o
// próximo update() corrige.

const NOMES_DA_SESSAO = [
  '__Secure-authjs.session-token',
  'authjs.session-token',
]

/** Pedaços apagados além dos gravados: 6 pedaços são uns 24 KB de token. */
const PEDACOS = 6

function nomeDoCookie(setCookie: string) {
  return setCookie.slice(0, setCookie.indexOf('=')).trim()
}

function apagar(nome: string) {
  // Os mesmos atributos com que o Auth.js grava: sem o Secure, o navegador
  // recusa o cookie com prefixo __Secure-
  const seguro = nome.startsWith('__Secure-') ? '; Secure' : ''
  return `${nome}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0; HttpOnly; SameSite=Lax${seguro}`
}

/** Os `set-cookie` que faltam para a resposta decidir a sessão inteira. */
export function cookiesQueFaltam(setCookies: string[]) {
  const gravados = new Set(setCookies.map(nomeDoCookie))
  const faltam: string[] = []
  for (const base of NOMES_DA_SESSAO) {
    const irmaos = [
      base,
      ...Array.from({ length: PEDACOS }, (_, i) => `${base}.${i}`),
    ]
    if (!irmaos.some((nome) => gravados.has(nome))) continue
    for (const nome of irmaos) {
      if (!gravados.has(nome)) faltam.push(apagar(nome))
    }
  }
  return faltam
}

/** A resposta da rota do Auth.js, com os irmãos da sessão apagados. */
export function completarCookiesDaSessao(resposta: Response): Response {
  const faltam = cookiesQueFaltam(resposta.headers.getSetCookie())
  if (!faltam.length) return resposta

  const headers = new Headers(resposta.headers)
  for (const cookie of faltam) headers.append('set-cookie', cookie)
  return new Response(resposta.body, {
    status: resposta.status,
    statusText: resposta.statusText,
    headers,
  })
}

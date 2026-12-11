import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import {
  BETA_APP_URL,
  STABLE_APP_URL,
  STABLE_LEADS_TO_BETA,
  STAY_PARAM,
  channelFromParam,
  hostOf,
} from '@/config/channels'

/** Quem precisa do endereço de sempre fica nele por este cookie. */
const STAY_COOKIE = 'atrupe-endereco-de-sempre'
const STAY_MAX_AGE = 180 * 24 * 60 * 60

/**
 * As telas que terminam o que começou aqui: o cadastro guarda os dados no
 * navegador, por endereço, e recomeçaria do zero no beta. Sem esses dados,
 * elas mesmas voltam ao /cadastro/inicio, que já leva ao beta. A saída apaga
 * a sessão daqui antes de seguir.
 */
const FINISHES_HERE = [
  '/logout',
  '/cadastro/verificar-email',
  '/cadastro/nova-senha',
  '/validar-cadastro',
]

interface Session {
  isLoggedIn: boolean
  isSystemAdmin: boolean
}

/**
 * O endereço de sempre leva ao beta (11/12/2026), na mesma página e com os
 * mesmos parâmetros: os links dos e-mails (troca de senha, convite) e o
 * cadastro com a origem da campanha seguem valendo. Devolve null quando a
 * requisição segue aqui:
 *
 * - fora de app.atrupe.com.br (o beta, o homolog e o computador de quem
 *   desenvolve rodam o mesmo código);
 * - com a sessão de uma empresa aberta: a API daqui só aceita a empresa que
 *   não está no beta, e o beta recusaria o login dela;
 * - com `?permanecer=1`, o caminho do botão "Entrar pelo endereço de sempre"
 *   do beta. Sem ele, a empresa fora do beta iria de um endereço ao outro sem
 *   entrar em nenhum. O cookie guarda a escolha até a empresa passar ao beta.
 */
export function leadToBeta(
  req: NextRequest,
  { isLoggedIn, isSystemAdmin }: Session,
): NextResponse | null {
  if (!STABLE_LEADS_TO_BETA) return null
  if (req.headers.get('host') !== hostOf(STABLE_APP_URL)) return null
  if (req.method !== 'GET' && req.method !== 'HEAD') return null

  const { pathname, searchParams } = req.nextUrl

  if (searchParams.get(STAY_PARAM) === '1') {
    const params = new URLSearchParams(searchParams)
    params.delete(STAY_PARAM)
    const response = NextResponse.redirect(
      urlOf(STABLE_APP_URL, pathname, params),
    )
    response.cookies.set(STAY_COOKIE, '1', {
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      path: '/',
      maxAge: STAY_MAX_AGE,
    })
    return response
  }

  if (FINISHES_HERE.includes(pathname)) return null

  // A empresa passou ao beta com o sistema aberto aqui (/logout?versao=beta)
  const movedToBeta =
    pathname === '/login' &&
    channelFromParam(searchParams.get('versao')) === 'beta'

  if (isLoggedIn && !isSystemAdmin) return null
  if (req.cookies.has(STAY_COOKIE) && !movedToBeta) return null

  const params = new URLSearchParams(searchParams)
  if (movedToBeta) params.delete('versao')

  // 307: o desvio é por enquanto, e o navegador não pode guardá-lo
  const response = NextResponse.redirect(
    urlOf(BETA_APP_URL, pathname, params),
    307,
  )
  response.headers.set('Cache-Control', 'no-store')
  if (movedToBeta) response.cookies.delete(STAY_COOKIE)
  return response
}

function urlOf(base: string, pathname: string, params: URLSearchParams): URL {
  // Pelo `pathname`, e não por new URL(pathname, base): um caminho como
  // "//outro.site" trocaria o domínio
  const url = new URL(base)
  url.pathname = pathname
  url.search = params.toString()
  return url
}

import type { NextRequest } from 'next/server'

import { BETA_APP_URL, STABLE_APP_URL, hostOf } from '@/config/channels'

/** Onde o cadastro começa. As telas seguintes terminam o que começou aqui. */
const SIGNUP_START = ['/cadastro', '/cadastro/inicio']

/**
 * O cadastro é só no beta (11/12/2026): quem chega ao começo dele pelo
 * endereço de sempre, por qualquer link, vai ao do beta com os mesmos
 * parâmetros (a origem da campanha segue valendo). Só em app.atrupe.com.br: o
 * homolog e o computador de quem desenvolve rodam o mesmo código. Devolve
 * null quando a requisição segue aqui.
 */
export function signupOnBeta(req: NextRequest): URL | null {
  if (req.headers.get('host') !== hostOf(STABLE_APP_URL)) return null
  const { pathname, search } = req.nextUrl
  if (!SIGNUP_START.includes(pathname)) return null
  const url = new URL('/cadastro/inicio', BETA_APP_URL)
  url.search = search
  return url
}

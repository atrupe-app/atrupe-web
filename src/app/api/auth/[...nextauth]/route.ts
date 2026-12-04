// Next Imports
import type { NextRequest } from 'next/server'

// Lib Imports
import { GET as authGet, POST as authPost } from '@/lib/auth'
import { completarCookiesDaSessao } from '@/lib/cookies-da-sessao'

// Cada resposta que grava a sessão apaga os pedaços que ela não grava: duas
// respostas cruzadas não deixam o cookie inteiro e os pedaços juntos
// (lib/cookies-da-sessao.ts)
export async function GET(req: NextRequest) {
  return completarCookiesDaSessao(await authGet(req))
}

export async function POST(req: NextRequest) {
  return completarCookiesDaSessao(await authPost(req))
}

import { NextResponse, type NextRequest } from 'next/server'
import { LEITURAS } from './leituras'
import { comRecusa } from '@/lib/recusa-de-leitura.server'

export const dynamic = 'force-dynamic'

/**
 * As leituras das telas no navegador (B1, 03/12/2026): `pelaRota`
 * (lib/leitura-pela-rota.ts) chama esta rota em vez da server action, para os
 * pedidos de uma tela saírem juntos (o Next.js 14 manda uma server action por
 * vez). Chama a mesma função, com o token da sessão, e devolve o mesmo retorno.
 */

const semCache = { 'cache-control': 'no-store' }

/** Só caminho da API: um endereço completo levaria o token para fora. */
const caminhoValido = (valor: unknown) =>
  valor === undefined ||
  (typeof valor === 'string' &&
    !valor.includes('://') &&
    !valor.startsWith('//'))

/** As leituras genéricas recebem o caminho; as demais têm caminho fixo. */
const argsValidos = (args: unknown[]) =>
  args.every((arg) => {
    if (!arg || typeof arg !== 'object') return true
    const { route, customPath } = arg as Record<string, unknown>
    return caminhoValido(route) && caminhoValido(customPath)
  })

export async function GET(request: NextRequest) {
  const chave = request.nextUrl.searchParams.get('f') ?? ''
  let args: unknown
  try {
    args = JSON.parse(request.nextUrl.searchParams.get('a') || '[]')
  } catch {
    args = null
  }

  const leitura = Object.prototype.hasOwnProperty.call(LEITURAS, chave)
    ? LEITURAS[chave]
    : null
  if (!leitura || !Array.isArray(args) || !argsValidos(args)) {
    return NextResponse.json(
      { message: 'Leitura inválida.' },
      { status: 400, headers: semCache },
    )
  }

  try {
    const { resultado, recusa } = await comRecusa(() =>
      (leitura as (...a: unknown[]) => Promise<unknown>)(...args),
    )
    return NextResponse.json(
      { resultado: resultado ?? null, ...(recusa ? { recusa } : {}) },
      { headers: semCache },
    )
  } catch (error) {
    // O interceptor de lib/api manda para o /logout (sessão encerrada, conta
    // bloqueada, empresa em outra versão): o navegador segue para lá
    const digest = (error as { digest?: unknown })?.digest
    if (typeof digest === 'string' && digest.startsWith('NEXT_REDIRECT')) {
      const alvo = digest.split(';')[2] || ''
      const destino =
        alvo.startsWith('/') && !alvo.startsWith('//') ? alvo : '/logout'
      return NextResponse.json({ redirecionar: destino }, { headers: semCache })
    }
    return NextResponse.json(
      { message: 'Não deu para carregar os dados.' },
      { status: 500, headers: semCache },
    )
  }
}

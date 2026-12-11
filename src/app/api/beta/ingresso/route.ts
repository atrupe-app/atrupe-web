import axios from 'axios'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { auth } from '@/lib/auth'

export const dynamic = 'force-dynamic'

const reply = (ticket: string | null, status = 200) =>
  NextResponse.json(
    { ticket },
    { status, headers: { 'Cache-Control': 'no-store' } },
  )

/**
 * O ingresso de quem está com a sessão aberta aqui e cuja empresa está no
 * beta: a API confere a sessão. Sem ele, a pessoa entra no beta com a senha.
 */
export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.accessToken) return reply(null, 401)
  try {
    const res = await axios.post(
      `${process.env.API_URL}/auth/beta-handoff`,
      undefined,
      {
        headers: {
          Authorization: session.accessToken,
          'x-user-ip':
            req.headers.get('x-real-ip') ||
            (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim(),
        },
        timeout: 8000,
      },
    )
    return reply(typeof res.data?.ticket === 'string' ? res.data.ticket : null)
  } catch {
    return reply(null)
  }
}

import { headers } from 'next/headers'

/**
 * O IP e o navegador de quem está na tela, para o backend. As chamadas saem
 * deste servidor: sem os cabeçalhos, o backend registraria o IP e o navegador
 * do próprio servidor (e a análise das contas de teste ficaria cega).
 *
 * Fora de uma requisição (build, tarefa agendada) não há o que repassar.
 */
export function cabecalhosDoNavegador(): Record<string, string> {
  try {
    const h = headers()
    const ip =
      h.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      h.get('x-real-ip') ||
      ''
    const userAgent = h.get('user-agent') || ''
    return {
      ...(ip ? { 'x-user-ip': ip } : {}),
      ...(userAgent ? { 'x-user-agent': userAgent } : {}),
    }
  } catch {
    return {}
  }
}

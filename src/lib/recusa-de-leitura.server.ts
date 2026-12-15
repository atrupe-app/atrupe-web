import { AsyncLocalStorage } from 'node:async_hooks'

/**
 * A recusa por permissão de uma leitura antiga (`getDataOld`, `getItemOld`).
 * Essas leituras devolvem `null` quando a API recusa, e a tela mostrava a
 * lista ou o campo vazio, sem dizer que era o cargo. A rota /api/leitura
 * abre o contexto, a leitura anota o motivo e a rota o devolve ao navegador
 * junto do resultado (Maicol, 15/12/2026).
 */
const contexto = new AsyncLocalStorage<{ recusa?: string }>()

/** Roda a leitura e devolve, com o resultado, a recusa que ela anotou. */
export async function comRecusa<T>(
  ler: () => Promise<T>,
): Promise<{ resultado: T; recusa?: string }> {
  const anotado: { recusa?: string } = {}
  const resultado = await contexto.run(anotado, ler)
  return { resultado, recusa: anotado.recusa }
}

/** Anota a recusa por permissão; fora da rota /api/leitura não faz nada. */
export function anotarRecusa(payload: unknown) {
  const anotado = contexto.getStore()
  if (!anotado || anotado.recusa) return
  const body = (payload as { userMessage?: unknown } | undefined)?.userMessage
  if (!body || typeof body !== 'object') return
  const { code, message } = body as { code?: unknown; message?: unknown }
  if (code === 'PERMISSION_DENIED' && typeof message === 'string') {
    anotado.recusa = message
  }
}

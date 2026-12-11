import { BETA_APP_URL, channelUrl } from '@/config/channels'

/**
 * O ingresso para entrar no beta já logado (11/12/2026): um token curto, de
 * uso único, que a API dá a quem acabou de provar quem é. Vai no fragmento do
 * endereço (#), que o navegador não manda a servidor nenhum. Sem ingresso, o
 * destino é o login do beta, com e-mail e senha.
 */
export function betaEntryUrl(ticket?: string | null): string {
  return ticket
    ? `${BETA_APP_URL}/entrar-no-beta#t=${encodeURIComponent(ticket)}`
    : channelUrl('beta')
}

// Do encerramento da sessão até o clique em "Entrar no beta", no login: a
// página recarrega no meio, e o ingresso espera na aba
const STORAGE_KEY = 'atrupe:ingresso-do-beta'

/** Um minuto a menos que a validade dada pela API (10 minutos). */
const VALID_FOR_MS = 9 * 60 * 1000

export function saveTicket(ticket: string) {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ticket, at: Date.now() }),
    )
  } catch {
    // Sem sessionStorage, a entrada no beta pede a senha
  }
}

/** Lê o ingresso e o apaga: ele vale uma vez. */
export function takeTicket(): string | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    sessionStorage.removeItem(STORAGE_KEY)
    const saved = raw ? JSON.parse(raw) : null
    if (typeof saved?.ticket !== 'string') return null
    return Date.now() - saved.at < VALID_FOR_MS ? saved.ticket : null
  } catch {
    return null
  }
}

/** Pede o ingresso com a sessão aberta neste endereço; null se não deu. */
export async function requestTicket(): Promise<string | null> {
  try {
    const res = await fetch('/api/beta/ingresso', {
      method: 'POST',
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    })
    const data = res.ok ? await res.json() : null
    return typeof data?.ticket === 'string' ? data.ticket : null
  } catch {
    return null
  }
}

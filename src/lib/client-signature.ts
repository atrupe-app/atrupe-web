// A assinatura do sistema nas chamadas à API (seguranca.md, SEG-4, 02/12/2026):
// o HMAC do token da sessão com um segredo que só o servidor do site e a API
// têm (CLIENT_SIGNATURE_SECRET). Quem copia o token do navegador e chama a API
// por fora não tem o segredo, e a API vê a chamada como automação.
//
// Só no servidor: o segredo nunca vai ao navegador. Usa a criptografia padrão
// (Web Crypto), que existe no Node e no middleware. Sem o segredo, não manda
// nada, e a API também não confere.

export const CLIENT_HEADER = 'x-atrupe-client'

const base64url = (bytes: ArrayBuffer) =>
  Buffer.from(bytes)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

export async function clientSignatureHeaders(
  authorization: string | null | undefined,
): Promise<Record<string, string>> {
  const secret = process.env.CLIENT_SIGNATURE_SECRET
  const token = String(authorization ?? '')
    .replace(/^Bearer\s+/i, '')
    .trim()
  if (!secret || !token) return {}

  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(token))
  return { [CLIENT_HEADER]: base64url(signature) }
}

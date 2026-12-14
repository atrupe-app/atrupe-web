// Chave de acesso para automação (seguranca.md, SEG-4, 14/12/2026). O login
// tem a verificação contra robôs (Cloudflare Turnstile), que barra também os
// nossos testes automáticos e o acesso por programa ao Super Admin. Com esta
// chave, o login das contas da lista passa sem a verificação. A senha da conta
// continua obrigatória, e as outras contas continuam com a verificação.
//
// As duas variáveis ficam só no servidor do site (nunca com NEXT_PUBLIC):
// - AUTOMATION_ACCESS_KEY: a chave, com 32 caracteres ou mais;
// - AUTOMATION_ACCESS_EMAILS: os e-mails que podem usá-la, separados por
//   vírgula.
// Sem uma das duas, a chave não vale para ninguém. Trocar a chave tira o
// acesso de quem tinha a antiga.

const MIN_KEY_LENGTH = 32

// Comparação em tempo constante, sem o `crypto` do Node: este arquivo entra
// no pacote do middleware, que roda sem ele.
const sameText = (a: string, b: string) => {
  if (a.length !== b.length) return false
  let diff = 0
  for (let index = 0; index < a.length; index++) {
    diff |= a.charCodeAt(index) ^ b.charCodeAt(index)
  }
  return diff === 0
}

/** A chave enviada vale para este e-mail. */
export function chaveDeAutomacaoOk(key: unknown, email: unknown): boolean {
  const secret = process.env.AUTOMATION_ACCESS_KEY?.trim() ?? ''
  if (secret.length < MIN_KEY_LENGTH) return false
  if (typeof key !== 'string' || typeof email !== 'string') return false
  const allowed = (process.env.AUTOMATION_ACCESS_EMAILS ?? '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)
  if (!allowed.includes(email.trim().toLowerCase())) return false
  return sameText(key, secret)
}

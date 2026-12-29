/**
 * Cadastro e entrada com Google e Microsoft (17/12/2026): o que o servidor
 * do front e as telas combinam entre si.
 */

/** O vale de cadastro que a API devolve quando o e-mail ainda não tem conta. */
export const COOKIE_DO_VALE = 'atrupe_cadastro_provedor'
/** Vale o mesmo tempo que o vale na API (30 minutos). */
export const VALE_MAX_AGE_SECONDS = 30 * 60

/** De qual tela veio o clique no botão: 'login' ou 'cadastro'. */
export const COOKIE_DA_ORIGEM = 'atrupe_provedor_origem'

export interface ProvedoresAtivos {
  google: boolean
  microsoft: boolean
}

/**
 * Os provedores com o ID e a chave secreta no ambiente. Sem eles, o botão
 * continua na tela com "Em breve". Só no servidor: as telas recebem o
 * resultado.
 */
export function provedoresAtivos(): ProvedoresAtivos {
  const tem = (name: string) => !!process.env[name]?.trim()
  return {
    google: tem('AUTH_GOOGLE_ID') && tem('AUTH_GOOGLE_SECRET'),
    microsoft:
      tem('AUTH_MICROSOFT_ENTRA_ID_ID') &&
      tem('AUTH_MICROSOFT_ENTRA_ID_SECRET'),
  }
}

/** O nome e o e-mail que o vale traz, para a tela mostrar. Não confere nada: quem confere é a API. */
export function lerVale(
  vale: string | undefined,
): { name: string; email: string; provider: 'GOOGLE' | 'MICROSOFT' } | null {
  const payload = vale?.split('.')[1]
  if (!payload) return null
  try {
    // Sem o Buffer: este arquivo também é carregado pelo middleware
    const bytes = Uint8Array.from(
      atob(payload.replace(/-/g, '+').replace(/_/g, '/')),
      (char) => char.charCodeAt(0),
    )
    const claims = JSON.parse(new TextDecoder().decode(bytes))
    if (typeof claims?.email !== 'string' || typeof claims?.exp !== 'number') {
      return null
    }
    if (Date.now() >= claims.exp * 1000) return null
    return {
      email: claims.email,
      name: typeof claims.name === 'string' ? claims.name : '',
      provider: claims.provider === 'MICROSOFT' ? 'MICROSOFT' : 'GOOGLE',
    }
  } catch {
    return null
  }
}

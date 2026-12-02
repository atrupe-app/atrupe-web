import {
  EMPTY_LOGIN_PANEL,
  LOGIN_PANEL_TAG,
  type LoginPanel,
} from './login-panel'

/**
 * A imagem e os avisos ao lado do login, do Super Admin › Sistema › Tela de
 * entrada. A rota da API não pede sessão, porque quem lê ainda não entrou. Sem
 * o cliente de lib/api, que leva a /logout quando a API não responde. O Next
 * guarda por 5 minutos, e salvar no Super Admin limpa o cache na hora. Se a
 * API não responder, vale a imagem padrão: a tela de login nunca quebra por
 * causa do quadro.
 */
export async function buscarQuadroDoLogin(): Promise<LoginPanel> {
  const apiUrl = process.env.API_URL
  if (!apiUrl) return EMPTY_LOGIN_PANEL
  try {
    const res = await fetch(`${apiUrl}/login-panel`, {
      next: { revalidate: 300, tags: [LOGIN_PANEL_TAG] },
    })
    if (!res.ok) return EMPTY_LOGIN_PANEL
    const body = (await res.json()) as Partial<LoginPanel>
    return {
      image: body.image?.url ? body.image : null,
      notices: Array.isArray(body.notices) ? body.notices : [],
    }
  } catch {
    return EMPTY_LOGIN_PANEL
  }
}

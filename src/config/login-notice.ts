// Um aviso ao lado do formulário de entrada (login, cadastro, senha, convite),
// no lugar da imagem (01/12/2026). Serve para uma mensagem de época (Natal,
// Ano-Novo), uma novidade do sistema ou um aviso de manutenção, sem precisar
// gerar uma imagem: escreva os textos e, se quiser, um ícone.
//
// Desde 02/12/2026 o Super Admin escreve os avisos e troca a imagem em
// Super Admin › Sistema › Tela de entrada (src/lib/login-panel.server.ts).
// A lista abaixo continua valendo, depois da do Super Admin, para um aviso
// que precise ir junto com uma versão.
//
// - `from` e `until` (AAAA-MM-DD, inclusive) definem quando o aviso aparece;
//   fora desse intervalo ele some sozinho e volta a imagem.
// - `icon` é um emoji, opcional; `image` é o endereço de uma imagem pequena
//   (até ~240 px de largura), opcional. Se os dois vierem, vale a imagem.
// - `link` é opcional: um texto curto e o endereço (abre em outra aba).

export interface LoginNotice {
  /** Linha curta acima do título, ex.: "Boas festas", "Novidade". */
  eyebrow?: string | null
  title: string
  text: string
  icon?: string | null
  image?: string | null
  link?: { label: string; href: string } | null
  from: string
  until: string
}

export const LOGIN_NOTICES: LoginNotice[] = []

/** O dia de hoje no horário de Brasília, AAAA-MM-DD. */
export function todayInBrazil(today = new Date()): string {
  return today.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
}

/** O aviso que vale hoje, ou null. Com mais de um no intervalo, o primeiro. */
export function activeLoginNotice(
  notices: LoginNotice[] = LOGIN_NOTICES,
  today = new Date(),
): LoginNotice | null {
  const day = todayInBrazil(today)
  return notices.find((n) => n.from <= day && day <= n.until) ?? null
}

// Um aviso ao lado do formulário de entrada (login, cadastro, senha, convite),
// no lugar da imagem padrão (AUTH_BRAND.sideImage), num lugar só (01/12/2026).
// Serve para uma mensagem de época (Natal, Ano-Novo), uma novidade do sistema
// ou um aviso de manutenção, sem precisar gerar uma imagem: escreva os textos
// e, se quiser, um ícone.
//
// - `from` e `until` (AAAA-MM-DD, inclusive) definem quando o aviso aparece;
//   fora desse intervalo ele some sozinho e volta a imagem padrão.
// - `icon` é um emoji, opcional; `image` é um caminho em /public, opcional,
//   para uma imagem pequena (até ~240 px de largura). Se os dois vierem,
//   vale a imagem.
// - `link` é opcional: um texto curto e o endereço (abre em outra aba).
// - Sem aviso no período (ou com a lista vazia), vale a imagem padrão.

export interface LoginNotice {
  /** Linha curta acima do título, ex.: "Boas festas", "Novidade". */
  eyebrow?: string
  title: string
  text: string
  icon?: string
  image?: string
  link?: { label: string; href: string }
  from: string
  until: string
}

// Exemplo de época, para copiar para dentro da lista:
// {
//   eyebrow: 'Boas festas',
//   title: 'Um ótimo fim de ano para você e sua equipe',
//   text: 'Obrigado por organizar a sua gráfica com a gente.',
//   icon: '🎄',
//   from: '2026-12-15',
//   until: '2027-01-06',
// },
export const LOGIN_NOTICES: LoginNotice[] = []

/** O aviso que vale hoje, ou null. Com mais de um no intervalo, o primeiro. */
export function activeLoginNotice(today = new Date()): LoginNotice | null {
  const day = today.toISOString().slice(0, 10)
  return LOGIN_NOTICES.find((n) => n.from <= day && day <= n.until) ?? null
}

// O quadro ao lado do formulário de entrada, como o Super Admin deixou em
// Super Admin › Sistema › Tela de entrada (02/12/2026): o aviso do período,
// a imagem escolhida ou a imagem padrão da marca. Os avisos de
// src/config/login-notice.ts entram depois dos do Super Admin.

// Components
import { AuthSidePanelView } from './AuthSidePanelView'

// Config
import { LOGIN_NOTICES, activeLoginNotice } from '@/config/login-notice'
import { buscarQuadroDoLogin } from '@/lib/login-panel.server'

export async function AuthSidePanel() {
  const panel = await buscarQuadroDoLogin()
  const notice = activeLoginNotice([...panel.notices, ...LOGIN_NOTICES])
  return <AuthSidePanelView image={panel.image} notice={notice} />
}

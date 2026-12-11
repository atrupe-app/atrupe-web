// O quadro ao lado do formulário de entrada, como o Super Admin deixou em
// Super Admin › Sistema › Tela de entrada (02/12/2026): o aviso do período,
// a imagem escolhida ou o quadro padrão. Os avisos de
// src/config/login-notice.ts entram depois dos do Super Admin.

// Components
import { AuthSidePanelCompact, AuthSidePanelView } from './AuthSidePanelView'

// Config
import { LOGIN_NOTICES, activeLoginNotice } from '@/config/login-notice'
import { buscarQuadroDoLogin } from '@/lib/login-panel.server'

export async function AuthSidePanel({ compact }: { compact?: boolean }) {
  const panel = await buscarQuadroDoLogin()
  const notice = activeLoginNotice([...panel.notices, ...LOGIN_NOTICES])
  const View = compact ? AuthSidePanelCompact : AuthSidePanelView
  return <View image={panel.image} notice={notice} />
}

// O quadro ao lado do login como o Super Admin deixou (02/12/2026): a imagem
// (ou null para a imagem padrão da marca, AUTH_BRAND.sideImage) e os avisos
// de época. Os tipos e a etiqueta do cache; a leitura fica em
// login-panel.server.ts.

import type { LoginNotice } from '@/config/login-notice'

export const LOGIN_PANEL_TAG = 'login-panel'

export type LoginPanelPosition = 'top' | 'center' | 'bottom'

export interface LoginPanelImage {
  url: string
  position: LoginPanelPosition
  alt: string | null
}

export interface LoginPanel {
  image: LoginPanelImage | null
  notices: LoginNotice[]
}

export const EMPTY_LOGIN_PANEL: LoginPanel = { image: null, notices: [] }

/** Que parte da imagem aparece no quadro quadrado (CSS object-position). */
export const POSITION_CSS: Record<LoginPanelPosition, string> = {
  top: '50% 0%',
  center: '50% 50%',
  bottom: '50% 100%',
}

// Libs
import { auth } from '@/lib/auth'

// Components
import { TrialWatchClient } from './TrialWatchClient'

/**
 * Toda conta manda as telas abertas ao backend, com o aviso do navegador
 * controlado por programa (`navigator.webdriver`): o robô ou o agente de IA
 * que abre as telas é bloqueado na primeira (seguranca.md, SEG-4, 12/12/2026).
 * Antes, só as contas em teste mandavam. O Super Admin nunca entra.
 */
export async function TrialWatch() {
  const session = await auth()
  if (!session || session.user?.isSystemAdmin) return null
  return <TrialWatchClient />
}

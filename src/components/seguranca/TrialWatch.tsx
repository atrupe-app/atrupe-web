// Libs
import { auth } from '@/lib/auth'

// Components
import { TrialWatchClient } from './TrialWatchClient'

/**
 * Só as contas em teste mandam as telas abertas ao backend, que procura o
 * passeio de reconhecimento (muitas telas, quase nada cadastrado) e o
 * navegador automatizado. O Super Admin nunca entra.
 */
export async function TrialWatch() {
  const session = await auth()
  if (!session || session.user?.isSystemAdmin) return null
  if (session.company?.plan?.name !== 'TRIAL') return null
  return <TrialWatchClient />
}

import { Topbar } from '@/components/common/Topbar'
import {
  fetchAccessBlacklist,
  fetchAccessBlocks,
  fetchAccessConfig,
  fetchAccessSignals,
} from '@/actions/accessGuard'
import { AccessGuardPanel } from './components/AccessGuardPanel'

export function metadata() {
  return {
    title: 'Acessos bloqueados - Sistema',
  }
}

// Bloqueio por acesso automatizado (seguranca.md, SEG-4, 02/12/2026): quem foi
// bloqueado e por quê, o desbloqueio, a lista negra (14/12/2026), os sinais
// vistos e o modo de cada sinal.
export default async function AcessosBloqueadosPage() {
  const [blocks, blacklist, signals, config] = await Promise.all([
    fetchAccessBlocks(true),
    fetchAccessBlacklist(),
    fetchAccessSignals(),
    fetchAccessConfig(),
  ])

  return (
    <div className="space-y-5">
      <Topbar title="Acessos bloqueados" label="Super Admin" />
      <AccessGuardPanel
        blocks={blocks.success ? blocks.data : []}
        blacklist={blacklist.success ? blacklist.data : []}
        signals={signals.success ? signals.data : []}
        config={config.success ? config.data : null}
        error={
          [blocks, blacklist, signals, config].find((result) => !result.success)
            ? 'Parte dos dados não carregou. Confira se a API já tem o bloqueio por acesso automatizado.'
            : null
        }
      />
    </div>
  )
}

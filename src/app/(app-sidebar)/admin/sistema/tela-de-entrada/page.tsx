import { Topbar } from '@/components/common/Topbar'
import { buscarQuadroDoLogin } from '@/lib/login-panel.server'
import { LoginPanelEditor } from './components/LoginPanelEditor'

export function metadata() {
  return {
    title: 'Tela de entrada - Sistema',
  }
}

// A imagem e os avisos ao lado do login (Maicol, 02/12/2026): o Super Admin
// troca aqui e todas as contas passam a ver, sem publicar versão nova.
export default async function TelaDeEntradaPage() {
  const panel = await buscarQuadroDoLogin()

  return (
    <div className="space-y-5">
      <Topbar
        title="Tela de entrada"
        label="Super Admin"
        classNames={{ title: 'text-white', label: 'bg-[#FF4201]' }}
      />
      <LoginPanelEditor initial={panel} />
    </div>
  )
}

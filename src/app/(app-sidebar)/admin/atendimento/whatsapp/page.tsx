import { Topbar } from '@/components/common/Topbar'
import { AvisosEquipe } from '../_components/AvisosEquipe'
import { ConectarWhatsApp } from '../_components/ConectarWhatsApp'
import { Card } from '../_components/primitives'

export function metadata() {
  return {
    title: 'Atendimento - WhatsApp',
  }
}

// O número do suporte: pela API oficial da Meta ou pelo WhatsApp Web (OpenWA,
// não oficial), que a tela só libera depois do aceite do risco.
export default function WhatsAppPage() {
  return (
    <div className="space-y-5">
      <Topbar
        title="WhatsApp do suporte"
        label="Super Admin"
        classNames={{ title: 'text-white', label: 'bg-[#FF4201]' }}
      />
      <ConectarWhatsApp />
      <Card title="Avisar a equipe no WhatsApp">
        <AvisosEquipe />
      </Card>
    </div>
  )
}

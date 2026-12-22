// Components
import { Sidebar } from '@/components/layout/Sidebar'
import { MobileHeader } from '@/components/layout/MobileHeader'
import { CamposPorTela } from '@/components/layout/CamposPorTela'
import { TrialExpiredAlert } from '@/components/TrialExpiredAlert'
import { PartialBlockAlert } from '@/components/PartialBlockAlert'
import { BillingPendingAlert } from '@/components/BillingPendingAlert'
import { AiChatWidgetLazy } from '@/components/ai/AiChatWidgetLazy'
import { ReleaseAcceptanceGate } from '@/components/common/ReleaseNotes/ReleaseAcceptanceGate'
import { TrialWatch } from '@/components/seguranca/TrialWatch'
import { ScreenTrap } from '@/components/seguranca/ScreenTrap'
import {
  SuporteWhatsAppBotao,
  SuporteWhatsAppProvider,
} from '@/components/suporte/SuporteWhatsApp'

// Lib
import { buscarNumeroDoSuporte } from '@/lib/suporte-whatsapp.server'

// Types
import type { PropsWithChildren } from 'react'

export default async function AppLayout({ children }: PropsWithChildren) {
  const numeroDoSuporte = await buscarNumeroDoSuporte()

  return (
    <SuporteWhatsAppProvider numero={numeroDoSuporte}>
      {/* Ocupa o que sobra abaixo da faixa de homologação (DevEnvAlert): com
          h-screen o bloco passava da tela pela altura da faixa e o fim de
          cada página (barras fixas de salvar, rodapés) ficava fora da vista */}
      <div className="flex h-0 min-h-0 flex-[1_1_0px] flex-col">
        <TrialExpiredAlert />
        <PartialBlockAlert />
        <BillingPendingAlert />
        {/* A atualização que o administrador precisa aceitar (04/12/2026) */}
        <ReleaseAcceptanceGate />
        {/* As telas abertas, com o aviso do navegador automatizado (SEG-4, 12/12/2026) */}
        <TrialWatch />
        {/* O aviso e os links que só quem lê a página por programa encontra (SEG-4, 14/12/2026) */}
        <ScreenTrap />
        {/* Campos maiores em Vendas e Financeiro (22/12/2026) */}
        <CamposPorTela />
        <MobileHeader />
        {/* O gradiente cobre o menu e a área de trabalho; o menu fica à
            frente, translúcido, e deixa o fundo passar (26/11/2026) */}
        <div className="app-ground flex flex-1 overflow-hidden">
          <Sidebar />
          {/* Margens da área de trabalho com respiro (26/11/2026): 32 px à
              esquerda, 24 px no topo e à direita. Embaixo, o pb-36 de 25/11:
              o fim da tela sobe acima dos dois botões flutuantes */}
          <main className="flex-1 pl-8 pr-6 pt-6 overflow-y-auto pb-36 max-lg:px-4">
            {children}
          </main>
          {/* Os botões flutuantes, um sobre o outro: o suporte no WhatsApp e
              o assistente de IA (este só com acesso à IA, carregado depois da
              tela) */}
          <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
            <SuporteWhatsAppBotao />
            <AiChatWidgetLazy />
          </div>
        </div>
      </div>
    </SuporteWhatsAppProvider>
  )
}

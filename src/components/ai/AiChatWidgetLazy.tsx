'use client'

// O chat de IA carrega depois da tela: o layout o monta em todas as páginas,
// e o botão flutuante não precisa estar pronto antes do conteúdo. Sem esta
// separação o código do chat entra no pacote de toda troca de página
import dynamic from 'next/dynamic'

export const AiChatWidgetLazy = dynamic(
  () => import('./AiChatWidget').then((mod) => mod.AiChatWidget),
  { ssr: false },
)

// O template monta de novo a cada navegação (o layout fica): a tela nova entra
// com o movimento de entrada do Fluent 2, subindo 8 px em 300 ms com
// desaceleração. Quem pede menos movimento no sistema não vê a animação
// (26/11/2026)
//
// Altura mínima, e não fixa (02/12/2026): com `h-full`, a página longa passava
// da altura do embrulho e o <main> perdia o espaço do pé (o pb-36 do layout).
// Os botões flutuantes do suporte e do assistente cobriam o fim da tela, como
// a paginação. Medido no Chromium: 0 px depois do conteúdo, contra 144 px.

import type { PropsWithChildren } from 'react'

export default function AppTemplate({ children }: PropsWithChildren) {
  return (
    <div className="min-h-full animate-page-in motion-reduce:animate-none">
      {children}
    </div>
  )
}

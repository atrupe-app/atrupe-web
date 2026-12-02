// O template monta de novo a cada navegação (o layout fica): a tela nova entra
// com o movimento de entrada do Fluent 2, subindo 8 px em 300 ms com
// desaceleração. Quem pede menos movimento no sistema não vê a animação
// (26/11/2026)

import type { PropsWithChildren } from 'react'

export default function AppTemplate({ children }: PropsWithChildren) {
  return (
    <div className="h-full animate-page-in motion-reduce:animate-none">
      {children}
    </div>
  )
}

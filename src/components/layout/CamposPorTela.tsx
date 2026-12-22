'use client'

// O tamanho dos campos pela tela (Maicol, 19 e 22/12/2026): nas telas do dia
// a dia, onde se preenche (Vendas e Financeiro), os campos ficam com 40 px e
// texto de 16 px; nos cadastros e configurações, com os 32 px de sempre. A
// marca vai no <html> para valer também nas janelas, que abrem fora da
// página. As medidas estão em globals.css (--campo-h e --campo-texto)

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

const TELAS_DO_DIA_A_DIA = ['/vendas', '/financeiro']

export function CamposPorTela() {
  const pathname = usePathname()

  useEffect(() => {
    const grandes = TELAS_DO_DIA_A_DIA.some(
      (inicio) => pathname === inicio || pathname?.startsWith(`${inicio}/`),
    )
    if (grandes) document.documentElement.dataset.campos = 'grandes'
    else delete document.documentElement.dataset.campos
  }, [pathname])

  return null
}

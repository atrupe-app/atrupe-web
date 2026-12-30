'use client'

// O quadro inteiro abre a edição, como o lápis (Maicol, 26/12/2026): em
// Condições de pagamento e em Entrega. Só a setinha continua recolhendo, e
// os outros botões do quadro seguem fazendo o que já faziam.

import { useRef } from 'react'
import type { MouseEvent, ReactNode } from 'react'

/**
 * Envolve o quadro. O clique em qualquer área que não seja botão, link ou
 * campo aciona o botão de editar marcado com `EditSlot`. Sem botão de editar
 * habilitado (sem permissão, ou a situação não deixa), o quadro não vira
 * clicável.
 */
export function EditOnBoxClick({ children }: { children: ReactNode }) {
  const boxRef = useRef<HTMLDivElement>(null)

  const open = (event: MouseEvent<HTMLDivElement>) => {
    const box = boxRef.current
    const target = event.target as HTMLElement
    // A janela aberta fica fora do quadro na página, mas o clique nela
    // chega aqui pelo React: não conta
    if (!box?.contains(target)) return
    if (target.closest('button, a, input, textarea, select, [role="dialog"]'))
      return
    box
      .querySelector<HTMLButtonElement>('[data-edit-slot] button:enabled')
      ?.click()
  }

  return (
    <div
      ref={boxRef}
      onClick={open}
      className="[&:has([data-edit-slot]_button:enabled)]:cursor-pointer"
    >
      {children}
    </div>
  )
}

/** Marca o botão de editar do quadro (o lápis). */
export function EditSlot({ children }: { children: ReactNode }) {
  return (
    <span data-edit-slot className="contents">
      {children}
    </span>
  )
}

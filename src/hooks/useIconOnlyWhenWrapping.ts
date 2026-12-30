'use client'

import { useEffect, useRef, useState } from 'react'

// A fileira de ações do orçamento e da ordem de serviço cabe numa linha
// (Maicol, 29/12/2026): quando os botões com o nome não cabem na largura, a
// fileira passa a mostrar só os ícones, e o nome aparece ao passar o mouse
// (o `title` do botão). A largura pedida é somada pelo texto de cada botão,
// que continua medível mesmo escondido, então a conta não depende do estado.

const BUTTON = "[data-slot='custom-button']"
const LABEL = "[data-slot='custom-button-label']"
// Por botão: as laterais, o ícone e o espaço até o nome; e o vão entre botões
const CHROME = 20 + 24 + 6
const GAP = 8

export function useIconOnlyWhenWrapping<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [iconOnly, setIconOnly] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => {
      const buttons = element.querySelectorAll<HTMLElement>(BUTTON)
      let needed = 0
      buttons.forEach((button) => {
        const label = button.querySelector<HTMLElement>(LABEL)
        needed += CHROME + (label?.scrollWidth ?? 0) + GAP
      })
      setIconOnly(buttons.length > 1 && needed > element.clientWidth)
    }
    measure()
    const resize = new ResizeObserver(measure)
    resize.observe(element)
    const mutation = new MutationObserver(measure)
    mutation.observe(element, { childList: true, subtree: true })
    return () => {
      resize.disconnect()
      mutation.disconnect()
    }
  }, [])

  return { ref, iconOnly }
}

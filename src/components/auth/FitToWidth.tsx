'use client'

import { useEffect, useRef, type PropsWithChildren } from 'react'

// O painel (738 px) e o cartão (424 px, 80 px por cima dele) medem 1082 px
// (18/12/2026). De 900 px até eles caberem, a composição inteira encolhe por
// igual.
const PANEL_WIDTH = 738
const CARD_WIDTH = 424
const CARD_OVERLAP = 80
const COMPOSITION_WIDTH = PANEL_WIDTH + CARD_WIDTH - CARD_OVERLAP
const SIDE_BY_SIDE_FROM = 900
const PAGE_GUTTER = 32

export function FitToWidth({
  className,
  children,
}: PropsWithChildren<{ className?: string }>) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const fit = () => {
      const width = window.innerWidth
      element.style.zoom =
        width >= SIDE_BY_SIDE_FROM && width < COMPOSITION_WIDTH + PAGE_GUTTER
          ? String((width - PAGE_GUTTER) / COMPOSITION_WIDTH)
          : ''
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}

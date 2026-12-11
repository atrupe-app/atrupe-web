'use client'

import { useEffect, useRef, type PropsWithChildren } from 'react'

// O painel (738 px) e o cartão (464 px, 91 px por cima dele) medem 1142 px.
// De 900 px até eles caberem, a composição inteira encolhe por igual.
const COMPOSITION_WIDTH = 1142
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

'use client'

// A moldura das telas de entrada. O login do endereço de sempre ganha o
// desenho do Maicol (09/12/2026): o painel da novidade à esquerda e o cartão
// do formulário por cima dele, com o logo dentro. As outras telas (cadastro,
// senha, convite) e o login com o anúncio desligado seguem com a imagem ao
// lado, como antes.

import { useEffect, useRef, type PropsWithChildren } from 'react'
import { usePathname } from 'next/navigation'

import { Card } from '@/components/ui/card'
import { Logo } from '@/components/Logo'
import { LOGIN_ANNOUNCES_BETA } from '@/config/channels'

import { BetaNewsCompact, BetaNewsPanel } from './BetaNewsHero'

// A composição lado a lado (painel de 738 px + cartão de 464 px, 91 px por
// cima do painel) mede 1142 px. De 900 px até ela caber, a tela inteira
// encolhe por igual, em vez de quebrar o desenho.
const COMPOSITION_WIDTH = 1142
const SIDE_BY_SIDE_FROM = 900
const PAGE_GUTTER = 32

function FitToWidth({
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

function LoginWithNews({ children }: PropsWithChildren) {
  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-[#f2f4f7] px-4 py-10">
      <FitToWidth className="flex w-full flex-col items-center gap-4 min-[900px]:w-auto min-[900px]:flex-row min-[900px]:gap-0">
        <div className="hidden min-[900px]:block">
          <BetaNewsPanel />
        </div>
        <BetaNewsCompact className="w-full max-w-[464px] min-[900px]:hidden" />
        <div className="relative z-10 w-full max-w-[464px] rounded-2xl bg-white px-6 py-10 shadow-[0_3px_1px_0_#0992600f,0_5px_1.5px_0_#09926005] sm:w-[464px] sm:px-8 min-[900px]:-ml-[91px]">
          <div className="flex flex-col items-center gap-8">
            <a
              href="http://www.atrupe.com.br/"
              target="_blank"
              rel="noreferrer"
            >
              <Logo text width={175} />
            </a>
            <div className="w-full">{children}</div>
          </div>
        </div>
      </FitToWidth>
    </main>
  )
}

function ClassicAuth({ children }: PropsWithChildren) {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#f2f4f7] py-8 overflow-y-auto">
      <div className="w-full max-w-[1440px] flex justify-center items-center gap-10 flex-col-reverse lg:flex-row mx-auto px-4 my-auto">
        {/* Coluna da esquerda - Banner */}
        <div className="flex justify-start items-center flex-grow-0 flex-shrink-0 relative">
          <div className="flex-grow-0 flex-shrink-0 w-full lg:w-[744px] aspect-square lg:h-[744px] relative overflow-hidden rounded-3xl">
            <img
              src="/img/auth-start.png"
              alt="Atrupe Banner"
              className="w-full h-full object-cover absolute left-0 top-0"
            />
          </div>
        </div>

        <div className="flex flex-col justify-center items-center flex-grow-0 flex-shrink-0 relative gap-10 py-4 w-full lg:w-[464px]">
          <a href="http://www.atrupe.com.br/" target="_blank" rel="noreferrer">
            <Logo text width={154} />
          </a>
          <Card className="rounded-2xl w-full px-8 py-10 bg-white border border-[#eaecf0] shadow-sm">
            {children}
          </Card>
        </div>
      </div>
    </div>
  )
}

export function AuthShell({ children }: PropsWithChildren) {
  const pathname = usePathname()
  if (LOGIN_ANNOUNCES_BETA && pathname === '/login') {
    return <LoginWithNews>{children}</LoginWithNews>
  }
  return <ClassicAuth>{children}</ClassicAuth>
}

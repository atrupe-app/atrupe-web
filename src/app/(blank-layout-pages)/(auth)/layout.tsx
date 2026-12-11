// Next
import { Inter } from 'next/font/google'

// Component
import { Logo } from '@/components/Logo'
import { AttributionCapture } from '@/components/AttributionCapture'
import { AuthSidePanel } from '@/components/auth/AuthSidePanel'
import { FitToWidth } from '@/components/auth/FitToWidth'

// Config
import { AUTH_BRAND } from '@/config/auth-brand'

// Types
import type { PropsWithChildren } from 'react'

// O desenho da entrada usa a Inter no cartão e a Archivo, a fonte do sistema,
// nos títulos do quadro
const inter = Inter({ subsets: ['latin'], display: 'swap' })

// A entrada no desenho de 11/12/2026 (protótipo atrupe-sistema-entrega): o
// quadro à esquerda e o cartão do formulário por cima dele, com o logo
// dentro. Abaixo de 900 px, o quadro compacto fica acima do cartão. Vale para
// login, cadastro, recuperação de senha e convite, que usam esta moldura.
export default async function AuthLayout({ children }: PropsWithChildren) {
  return (
    <main
      className={`${inter.className} flex min-h-dvh w-full shrink-0 items-center justify-center bg-gray-100 px-4 py-10`}
    >
      {/* Captura oppref + UTMs na entrada do funil (§6) */}
      <AttributionCapture />

      <FitToWidth className="flex w-full flex-col items-center gap-4 min-[900px]:w-auto min-[900px]:flex-row min-[900px]:gap-0">
        <div className="hidden min-[900px]:block">
          <AuthSidePanel />
        </div>
        <div className="w-full max-w-[464px] min-[900px]:hidden">
          <AuthSidePanel compact />
        </div>

        <section className="relative z-10 w-full max-w-[464px] rounded-2xl bg-white px-6 py-10 text-gray-900 shadow-[0_3px_1px_0_#dc340a0f,0_5px_1.5px_0_#dc340a05] sm:w-[464px] sm:px-8 min-[900px]:-ml-[91px]">
          <div className="flex flex-col items-center gap-8">
            <a href={AUTH_BRAND.site} target="_blank" rel="noreferrer">
              <Logo text width={175} />
            </a>
            <div className="w-full">{children}</div>
          </div>
        </section>
      </FitToWidth>
    </main>
  )
}

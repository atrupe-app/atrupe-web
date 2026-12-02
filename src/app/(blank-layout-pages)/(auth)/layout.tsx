// Component
import { Logo } from '@/components/Logo'
import { AttributionCapture } from '@/components/AttributionCapture'
import { AuthSidePanel } from '@/components/auth/AuthSidePanel'

// Config
import { AUTH_BRAND } from '@/config/auth-brand'

// Types
import type { PropsWithChildren } from 'react'

// Entrada no modelo do protótipo (01/12/2026): o logo e o formulário num
// cartão e, ao lado, um quadro com a imagem padrão da marca ou, no período
// de um aviso (src/config/login-notice.ts), o aviso. No celular, o formulário
// vem primeiro e o quadro embaixo. Vale para login, cadastro, recuperação de
// senha e convite, que usam esta moldura.
export default async function AuthLayout({ children }: PropsWithChildren) {
  return (
    <div className="min-h-screen w-full overflow-y-auto bg-gray-100">
      {/* Captura oppref + UTMs na entrada do funil (§6) */}
      <AttributionCapture />

      <div className="mx-auto flex min-h-screen w-full max-w-[1040px] flex-col items-center justify-center gap-8 px-4 py-10 sm:px-8 lg:flex-row lg:gap-12">
        <section className="flex w-full max-w-[464px] flex-col items-center gap-6">
          <a
            href={AUTH_BRAND.site}
            target="_blank"
            rel="noreferrer"
            className="flex w-fit flex-col items-center gap-2"
          >
            <Logo text width={156} />
            <span className="text-sm font-medium text-gray-600">
              {AUTH_BRAND.tagline}
            </span>
          </a>

          <div className="w-full rounded-2xl border border-gray-200 bg-white px-8 py-10 text-gray-900 shadow-sm max-sm:px-5 max-sm:py-8">
            {children}
          </div>
        </section>

        <div className="w-full max-w-[464px] lg:order-first lg:max-w-[420px]">
          <AuthSidePanel />
        </div>
      </div>
    </div>
  )
}

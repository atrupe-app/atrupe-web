import type { Metadata } from 'next'

// UI
import { Card, CardContent } from '@/components/ui/card'

// Component
import { Logo } from '@/components/Logo'

// Actions
import { buscarTermosDoTeste } from '@/actions/protecao-cadastro'

export const metadata: Metadata = {
  title: 'Termos de Uso',
  description: 'Termos de Uso do teste gratuito do Atrupe',
}

/**
 * Os Termos de Uso do teste gratuito, na versão que o cadastro pede para
 * aceitar. O texto vem do backend (signup-protection/terms), que guarda a
 * versão e o hash de cada aceite.
 */
export default async function TermosDeUsoPage() {
  const termos = await buscarTermosDoTeste()

  return (
    <div className="min-h-screen w-full bg-gray-100 py-10 px-4">
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-8">
        <a href="http://www.atrupe.com.br/" target="_blank">
          <Logo text width={154} />
        </a>
        <Card className="w-full rounded-2xl">
          <CardContent className="p-8">
            {termos ? (
              <>
                <h1 className="mb-1 text-xl font-semibold text-gray-900">
                  {termos.title}
                </h1>
                <p className="mb-6 text-sm text-gray-500">
                  Versão {termos.version}
                </p>
                <div
                  className="prose prose-sm max-w-none text-gray-700"
                  // Texto fixo do nosso backend (trial-terms.ts), não de usuário.
                  dangerouslySetInnerHTML={{ __html: termos.html }}
                />
              </>
            ) : (
              <p className="text-sm text-gray-600">
                Não foi possível carregar os Termos de Uso agora. Tente de novo
                em alguns minutos.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

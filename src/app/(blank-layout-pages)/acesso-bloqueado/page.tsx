import Link from 'next/link'
import type { Metadata } from 'next'

// Icons
import {
  IconBrandWhatsapp,
  IconShieldExclamation as ShieldAlert,
} from '@tabler/icons-react'

// UI
import { Button } from '@/components/ui/button'
import { FeaturedIcon } from '@/components/ui/featured-icon'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

// Component
import { Logo } from '@/components/Logo'

// Lib
import { linkDoSuporte } from '@/lib/suporte-whatsapp'
import { buscarNumeroDoSuporte } from '@/lib/suporte-whatsapp.server'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Acesso bloqueado',
  description: 'O acesso desta empresa foi bloqueado por atividade suspeita',
}

/**
 * Para onde vai quem foi bloqueado por leitura automatizada (seguranca.md,
 * SEG-4, 12/12/2026): no login, no meio do uso (aí já sem sessão, depois do
 * /logout) ou na entrada do beta. O bloqueio é da empresa inteira.
 *
 * Na primeira vez, a pessoa explica ao suporte pelo WhatsApp, e o Super Admin
 * pode liberar. Na segunda (`?definitivo=1`), o bloqueio é definitivo.
 */
export default async function AcessoBloqueadoPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const definitive = (await searchParams).definitivo === '1'
  const numeroDoSuporte = await buscarNumeroDoSuporte()

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-100 py-8 overflow-y-auto">
      <div className="flex flex-col items-center justify-center w-full max-w-[464px] gap-10 py-4 px-4 mx-auto my-auto">
        <a href="http://www.atrupe.com.br/" target="_blank">
          <Logo text width={154} />
        </a>
        <Card className="rounded-2xl w-full px-8 py-10">
          <CardHeader className="p-0 pb-6 text-center">
            <div className="flex justify-center mb-4">
              <FeaturedIcon
                size="lg"
                Icon={ShieldAlert}
                tone={definitive ? 'error' : 'warning'}
              />
            </div>
            <CardTitle>Acesso bloqueado</CardTitle>
          </CardHeader>
          <CardContent className="p-0 space-y-6">
            {definitive ? (
              <p className="text-gray-600 text-center text-sm">
                O acesso desta empresa ao Atrupe foi bloqueado de forma
                definitiva. É a segunda vez que identificamos leitura
                automatizada das telas, por robô ou por agente de inteligência
                artificial, o que os Termos de Uso não permitem.
              </p>
            ) : (
              <>
                <p className="text-gray-600 text-center text-sm">
                  O acesso desta empresa ao Atrupe foi bloqueado porque
                  identificamos leitura automatizada das telas, por robô ou por
                  agente de inteligência artificial, o que os Termos de Uso não
                  permitem. O bloqueio vale para todos os usuários da empresa.
                </p>
                <p className="text-gray-600 text-center text-sm">
                  Fale com o suporte pelo WhatsApp e explique o que aconteceu. A
                  Atrupe analisa e pode liberar o acesso. Se acontecer de novo,
                  o bloqueio será definitivo.
                </p>
              </>
            )}

            <div className="flex flex-col gap-3">
              {numeroDoSuporte ? (
                <Button asChild className="w-full" LeftIcon={IconBrandWhatsapp}>
                  <a
                    href={linkDoSuporte(
                      numeroDoSuporte,
                      definitive
                        ? 'Olá! O acesso da minha empresa ao Atrupe foi bloqueado de forma definitiva e preciso falar sobre isso.'
                        : 'Olá! O acesso da minha empresa ao Atrupe foi bloqueado por atividade suspeita e quero explicar o que aconteceu.',
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Falar com o suporte
                  </a>
                </Button>
              ) : (
                <p className="text-sm text-gray-600 text-center">
                  Fale com o suporte pelo site{' '}
                  <a
                    href="https://www.atrupe.com.br/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-success hover:underline"
                  >
                    atrupe.com.br
                  </a>
                  .
                </p>
              )}

              <Button asChild variant="neutralOutline" className="w-full">
                <Link href="/termos-de-uso">Ler os Termos de Uso</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

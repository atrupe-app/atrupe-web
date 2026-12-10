import Link from 'next/link'
import type { Metadata } from 'next'

// Icons
import { ShieldAlert } from 'lucide-react'
import { IconBrandWhatsapp } from '@tabler/icons-react'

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
  title: 'Conta em análise',
  description: 'O acesso desta conta de teste está em análise',
}

/**
 * Para onde vai a conta de teste suspensa na primeira suspeita (no cadastro,
 * no login ou no meio do uso). Sem sessão: o /logout já a encerrou. O único
 * caminho é falar com o suporte, que libera pelo Super Admin.
 */
export default async function ContaEmAnalisePage() {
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
                size="xl"
                Icon={ShieldAlert}
                variant="warningBorderedLight"
                rounded
              />
            </div>
            <CardTitle className="text-lg font-semibold text-gray-700">
              Conta em análise
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 space-y-6">
            <p className="text-gray-600 text-center text-sm">
              O acesso a este teste gratuito está suspenso enquanto a Atrupe
              confere o cadastro. Isso acontece quando algum sinal do cadastro
              ou do uso foge do esperado, e não quer dizer que você fez algo
              errado.
            </p>
            <p className="text-gray-600 text-center text-sm">
              Fale com o suporte para liberar o acesso. Se puder, informe o
              e-mail do cadastro e o nome da empresa.
            </p>

            <div className="flex flex-col gap-3">
              {numeroDoSuporte ? (
                <Button asChild className="w-full" LeftIcon={IconBrandWhatsapp}>
                  <a
                    href={linkDoSuporte(
                      numeroDoSuporte,
                      'Olá! Minha conta de teste no Atrupe está em análise e preciso liberar o acesso.',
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

import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'

// Icons
import {
  IconLock as Lock,
  IconCreditCard as CreditCard,
  IconAlertTriangle as AlertTriangle,
} from '@tabler/icons-react'
import { ICON_SIZE } from '@/components/ui/icon'

// UI
import { Button } from '@/components/ui/button'
import { FeaturedIcon } from '@/components/ui/featured-icon'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

// Component
import { Logo } from '@/components/Logo'

// Config
import { HOME_PAGE, SYSTEM_HOME_PAGE } from '@/config/routes'

// Actions
import { auth } from '@/lib/auth'
import { getPendingPaymentUrl } from '@/actions/subscription'
import { TryAgainButton } from './components/TryAgainButton'

// Lib
import { linkDoSuporte } from '@/lib/suporte-whatsapp'
import { buscarNumeroDoSuporte } from '@/lib/suporte-whatsapp.server'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Conta Suspensa',
  description: 'Sua conta foi suspensa por pendências financeiras',
}

export default async function BlockedPage() {
  const session = await auth()

  // Só o middleware envia para cá, e apenas com bloqueio total (EC-6)
  if (session?.company?.blockLevel !== 'FULL') {
    redirect(session?.user?.isSystemAdmin ? SYSTEM_HOME_PAGE : HOME_PAGE)
  }

  // Get dynamic payment URL
  const [{ paymentUrl }, numeroDoSuporte] = await Promise.all([
    getPendingPaymentUrl(),
    buscarNumeroDoSuporte(),
  ])

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-100 py-8 overflow-y-auto">
      <div className="w-full max-w-[1248px] flex items-center gap-10 flex-col-reverse lg:flex-row mx-auto px-4 my-auto">
        {/* Coluna da esquerda - Imagem */}
        <div className="w-full max-w-[744px] aspect-square rounded-3xl bg-[url('/img/auth-hero.jpg')] bg-cover bg-[position:72%_center] relative"></div>

        {/* Coluna do formulário */}
        <div className="flex flex-col items-center justify-center w-full max-w-[464px] gap-10 py-4">
          <a href="http://www.atrupe.com.br/" target="_blank">
            <Logo text width={154} />
          </a>
          <Card className="rounded-2xl w-full px-8 py-10">
            <CardHeader className="p-0 pb-6 text-center">
              <div className="flex justify-center mb-4">
                <FeaturedIcon size="lg" Icon={Lock} tone="error" />
              </div>
              <CardTitle>Conta Suspensa</CardTitle>
            </CardHeader>
            <CardContent className="p-0 space-y-6">
              <p className="text-gray-600 text-center text-sm">
                O acesso da sua empresa foi suspenso devido a pendências
                financeiras. Regularize sua situação para voltar a utilizar o
                sistema.
              </p>

              <Alert variant="error">
                <AlertTriangle aria-hidden size={ICON_SIZE.sm} />
                <AlertDescription>
                  Sua assinatura possui pagamentos pendentes. Após a confirmação
                  do pagamento, o acesso será restaurado.
                </AlertDescription>
              </Alert>

              <div className="flex flex-col gap-3">
                <Button
                  asChild
                  className="w-full"
                  disabled={!paymentUrl}
                  LeftIcon={CreditCard}
                >
                  <Link href={paymentUrl || '#'} target="_blank">
                    Regularizar Pagamento
                  </Link>
                </Button>

                {/* A troca livre de plano saiu daqui: com a conta suspensa, o
                    caminho é pagar a cobrança em aberto — por outra forma de
                    pagamento, se a da fatura não servir. */}
                <Button asChild variant="neutralOutline" className="w-full">
                  <Link href="/assinatura/contratacao?modo=regularizacao">
                    Pagar de outra forma
                  </Link>
                </Button>

                <TryAgainButton />
              </div>

              {numeroDoSuporte ? (
                <p className="text-xs text-gray-400 text-center">
                  Se você acredita que isso é um erro,{' '}
                  <a
                    href={linkDoSuporte(
                      numeroDoSuporte,
                      'Olá! A conta da minha empresa no Atrupe está suspensa e preciso de ajuda.',
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray hover:underline"
                  >
                    entre em contato conosco
                  </a>
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

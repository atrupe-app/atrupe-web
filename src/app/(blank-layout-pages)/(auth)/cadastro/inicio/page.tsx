// Next
import type { Metadata } from 'next'

// UI
import {
  CardHeader,
  CardContent,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'

// Components
import { SignupForm } from './components/SignupForm'

// Actions
import { buscarTermosDoTeste } from '@/actions/protecao-cadastro'
import { buscarNumeroDoSuporte } from '@/lib/suporte-whatsapp.server'
import { provedoresAtivos } from '@/lib/provedores-de-entrada'

export const metadata: Metadata = {
  title: 'Cadastro',
  description: 'Crie sua conta',
}

export default async function SignupPage({
  searchParams,
}: {
  searchParams: { to?: string }
}) {
  const [termos, numeroDoSuporte] = await Promise.all([
    buscarTermosDoTeste(),
    buscarNumeroDoSuporte(),
  ])

  return (
    <>
      <CardHeader className="p-0 mb-6">
        <CardTitle className="type-section-title">Vamos começar!</CardTitle>
        <CardDescription>
          Crie sua conta e experimente grátis por 7 dias!
        </CardDescription>
      </CardHeader>
      <CardContent>
        <SignupForm
          redirectTo={searchParams?.to}
          termsVersion={termos?.version ?? 1}
          entersBeta={termos?.entersBeta === true}
          numeroDoSuporte={numeroDoSuporte}
          provedores={provedoresAtivos()}
        />
      </CardContent>
    </>
  )
}

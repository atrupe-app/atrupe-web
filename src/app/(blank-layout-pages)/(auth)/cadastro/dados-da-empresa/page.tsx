// Next
import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

// UI
import {
  CardHeader,
  CardContent,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'

// Components
import { CompanyDataForm } from './components/CompanyDataForm'

// Actions
import { buscarTermosDoTeste } from '@/actions/protecao-cadastro'

// Lib
import { COOKIE_DO_VALE, lerVale } from '@/lib/provedores-de-entrada'
import { buscarNumeroDoSuporte } from '@/lib/suporte-whatsapp.server'

export const metadata: Metadata = {
  title: 'Dados da sua empresa',
  description: 'Crie sua conta',
}

/**
 * A etapa do cadastro de quem clicou em "Continuar com Google" ou "Continuar
 * com Microsoft" e ainda não tem conta (17/12/2026). O nome e o e-mail vêm do
 * provedor; faltam o nome fantasia e o celular. Sem o vale da entrada pelo
 * provedor (ou com ele vencido), volta ao início do cadastro.
 */
export default async function CompanyDataPage({
  searchParams,
}: {
  searchParams: { to?: string }
}) {
  const vale = lerVale(cookies().get(COOKIE_DO_VALE)?.value)
  if (!vale) redirect('/cadastro/inicio')

  const [termos, numeroDoSuporte] = await Promise.all([
    buscarTermosDoTeste(),
    buscarNumeroDoSuporte(),
  ])

  return (
    <>
      <CardHeader className="p-0 mb-6">
        <CardTitle className="type-section-title">
          Dados da sua empresa
        </CardTitle>
        <CardDescription>
          Falta pouco para começar o seu teste grátis de 7 dias.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <CompanyDataForm
          name={vale.name}
          email={vale.email}
          provider={vale.provider}
          redirectTo={searchParams?.to}
          termsVersion={termos?.version ?? 1}
          entersBeta={termos?.entersBeta === true}
          numeroDoSuporte={numeroDoSuporte}
        />
      </CardContent>
    </>
  )
}

// Next
import type { Metadata } from 'next'

// UI
import { CardContent } from '@/components/ui/card'

// Components
import { LoginForm } from './components/LoginForm'

// Lib
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import {
  COOKIE_DA_ORIGEM,
  COOKIE_DO_VALE,
  lerVale,
  provedoresAtivos,
} from '@/lib/provedores-de-entrada'
import { buscarNumeroDoSuporte } from '@/lib/suporte-whatsapp.server'

export const metadata: Metadata = {
  title: 'Login',
  description: 'Entre em sua conta',
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: { error?: string }
}) {
  // A pessoa desistiu na janela do Google ou da Microsoft (ou ela voltou com
  // erro): quem tinha clicado no cadastro volta para o cadastro
  if (
    searchParams?.error &&
    cookies().get(COOKIE_DA_ORIGEM)?.value === 'cadastro'
  ) {
    redirect('/cadastro/inicio')
  }

  const numeroDoSuporte = await buscarNumeroDoSuporte()

  return (
    <>
      {/* No desenho de 11/12/2026, o cartão tem só o logo e o formulário */}
      <h1 className="sr-only">Login</h1>
      <CardContent>
        <LoginForm
          provedores={provedoresAtivos()}
          // O e-mail de quem clicou em "Continuar com…" e ainda não tem conta
          emailSemConta={
            lerVale(cookies().get(COOKIE_DO_VALE)?.value)?.email ?? null
          }
          numeroDoSuporte={numeroDoSuporte}
        />
      </CardContent>
    </>
  )
}

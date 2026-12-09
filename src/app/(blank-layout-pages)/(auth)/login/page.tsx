// Next
import type { Metadata } from 'next'

// UI
import { CardHeader, CardContent, CardTitle } from '@/components/ui/card'

// Components
import { LoginForm } from './components/LoginForm'

// Config
import { LOGIN_ANNOUNCES_BETA } from '@/config/channels'

export const metadata: Metadata = {
  title: 'Login',
  description: 'Entre em sua conta',
}

export default function LoginPage() {
  return (
    <>
      {/* No desenho com a novidade (09/12/2026), o cartão tem só o logo e o
          formulário; o título fica para o leitor de tela */}
      {LOGIN_ANNOUNCES_BETA ? (
        <h1 className="sr-only">Login</h1>
      ) : (
        <CardHeader className="p-0 mb-8 text-center">
          <CardTitle className="text-xl font-bold">Login</CardTitle>
        </CardHeader>
      )}
      <CardContent>
        <LoginForm />
      </CardContent>
    </>
  )
}

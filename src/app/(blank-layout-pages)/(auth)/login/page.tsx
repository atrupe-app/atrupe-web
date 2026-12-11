// Next
import type { Metadata } from 'next'

// UI
import { CardContent } from '@/components/ui/card'

// Components
import { LoginForm } from './components/LoginForm'

export const metadata: Metadata = {
  title: 'Login',
  description: 'Entre em sua conta',
}

export default function LoginPage() {
  return (
    <>
      {/* No desenho de 11/12/2026, o cartão tem só o logo e o formulário */}
      <h1 className="sr-only">Login</h1>
      <CardContent>
        <LoginForm />
      </CardContent>
    </>
  )
}

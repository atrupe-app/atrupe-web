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

export const metadata: Metadata = {
  title: 'Cadastro',
  description: 'Crie sua conta',
}

export default function SignupPage({
  searchParams,
}: {
  searchParams: { to?: string }
}) {
  return (
    <>
      <CardHeader className="p-0 mb-6">
        <CardTitle className="type-section-title">Vamos começar!</CardTitle>
        <CardDescription>
          Crie sua conta e experimente grátis por 7 dias!
        </CardDescription>
      </CardHeader>
      <CardContent>
        <SignupForm redirectTo={searchParams?.to} />
      </CardContent>
    </>
  )
}

// Next
import { redirect } from 'next/navigation'

// Config
import { IS_BETA_APP, STABLE_SIGNUP_URL } from '@/config/channels'

// Types
import type { PropsWithChildren } from 'react'

// O cadastro acontece só no endereço de sempre (09/12/2026): o build do beta
// leva para lá quem abre uma das telas dele aqui
export default function SignupLayout({ children }: PropsWithChildren) {
  if (IS_BETA_APP) redirect(STABLE_SIGNUP_URL)

  return <>{children}</>
}

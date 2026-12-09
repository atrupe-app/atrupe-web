// Next
import { redirect } from 'next/navigation'

// Config
import { IS_BETA_APP, STABLE_SIGNUP_URL } from '@/config/channels'

// Types
import type { PropsWithChildren } from 'react'

// O cadastro acontece só no endereço de sempre (09/12/2026): no build do beta,
// a conclusão dele também leva para lá
export default function SignupValidationLayout({
  children,
}: PropsWithChildren) {
  if (IS_BETA_APP) redirect(STABLE_SIGNUP_URL)

  return <>{children}</>
}

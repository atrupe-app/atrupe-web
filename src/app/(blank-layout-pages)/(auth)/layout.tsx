// Component
import { AttributionCapture } from '@/components/AttributionCapture'
import { AuthShell } from './_components/AuthShell'

// Types
import type { PropsWithChildren } from 'react'

export default async function AuthLayout({ children }: PropsWithChildren) {
  return (
    <>
      {/* Captura oppref + UTMs na entrada do funil (§6) */}
      <AttributionCapture />
      {/* O login anuncia o beta; as outras telas seguem com a imagem ao lado */}
      <AuthShell>{children}</AuthShell>
    </>
  )
}

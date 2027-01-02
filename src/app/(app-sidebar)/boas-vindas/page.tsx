import { Suspense } from 'react'

// Components
import { Welcome } from './components/Welcome'
import { PermissionGate } from '@/components/common/PermissionGate'

export function metadata() {
  return {
    title: 'Boas-vindas',
  }
}

export default function WelcomePage() {
  return (
    <PermissionGate
      permissions={['company_settings:company:edit']}
      fallback={
        <div className="p-4">
          Você não tem permissão para configurar a conta da empresa.
        </div>
      }
    >
      <Suspense>
        <Welcome />
      </Suspense>
    </PermissionGate>
  )
}

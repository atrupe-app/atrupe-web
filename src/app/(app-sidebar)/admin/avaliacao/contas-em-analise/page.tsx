// Components
import { Main } from './components/Main'

// Types
import type { SearchParamsType } from '@/types/coreTypes'

export function metadata() {
  return {
    title: 'Contas em análise',
  }
}

export default function Page({ searchParams }: SearchParamsType) {
  const status = searchParams.status || 'bloqueadas'

  return <Main status={status} />
}

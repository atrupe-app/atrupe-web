'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

import { formatCurrencyToBrl } from '@/lib/utils'
import { useSession } from 'next-auth/react'
import { usePermissions } from '@/hooks/usePermissions'

const STORAGE_KEY = 'dashboard:show-values'
const MASK = '••••••'

interface DashboardValuesContextValue {
  showValues: boolean
  // EC-24: sem a permissão "Valores", o dashboard não mostra número nenhum e
  // o botão de olho nem aparece
  canSeeValues: boolean
  toggleValues: () => void
  formatValue: (value: number) => string
  maskText: (text: string) => string
}

const DashboardValuesContext = createContext<DashboardValuesContextValue>({
  showValues: false,
  canSeeValues: false,
  toggleValues: () => {},
  formatValue: () => MASK,
  maskText: () => MASK,
})

export function DashboardValuesProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [showValues, setShowValues] = useState(false)
  const { hasPermission } = usePermissions()
  // A escolha é de cada usuário (Maicol, 01/12/2026): no mesmo computador,
  // quem entra com outra conta não herda os valores à mostra do anterior
  const { data: session } = useSession()
  const userKey = session?.user?.id || session?.user?.email || ''
  const storageKey = userKey ? `${STORAGE_KEY}:${userKey}` : null

  // A permissão manda: sem ela, não há o que alternar (EC-24)
  const canSeeValues = hasPermission('values:values:view')
  const visible = canSeeValues && showValues

  useEffect(() => {
    if (!storageKey) return
    setShowValues(window.localStorage.getItem(storageKey) === 'true')
  }, [storageKey])

  const toggleValues = useCallback(() => {
    setShowValues((previous) => {
      if (storageKey) {
        window.localStorage.setItem(storageKey, String(!previous))
      }
      return !previous
    })
  }, [storageKey])

  const value = useMemo<DashboardValuesContextValue>(
    () => ({
      showValues: visible,
      canSeeValues,
      toggleValues,
      formatValue: (amount: number) =>
        visible ? formatCurrencyToBrl(amount) : MASK,
      maskText: (text: string) => (visible ? text : MASK),
    }),
    [visible, canSeeValues, toggleValues],
  )

  return (
    <DashboardValuesContext.Provider value={value}>
      {children}
    </DashboardValuesContext.Provider>
  )
}

export function useDashboardValues() {
  return useContext(DashboardValuesContext)
}

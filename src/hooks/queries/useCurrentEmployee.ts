import { getDataOld } from '@/actions/_cruds'
import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { guardarNaAba, useGuardadoNaAba } from '@/lib/guardado-na-aba'
import type {
  EmployeeType,
  ListEmployeeDataType,
} from '@/types/settings/employee'

async function fetchCurrentEmployee(
  employeeId: string,
): Promise<EmployeeType | null> {
  if (!employeeId) return null

  try {
    // Buscar todos os funcionários
    const data = await getDataOld({
      route: 'employeeRoute',
    })

    // A API retorna data.data que é um array de ListEmployeeDataType[]
    const employeeArray: ListEmployeeDataType[] = data?.data || []

    // Buscar o funcionário específico na resposta
    for (const group of employeeArray) {
      const employee = group.employees.find(
        (emp: EmployeeType) => emp.id === employeeId,
      )
      if (employee) return employee
    }

    return null
  } catch (error) {
    console.error('Erro ao buscar dados do funcionário:', error)
    return null
  }
}

const PRAZO = 5 * 60 * 1000 // 5 minutos

export function useCurrentEmployee() {
  const { data: session } = useSession()
  const employeeId = session?.user?.employeeId
  const dono = employeeId && `${employeeId}:${session?.company?.id}`
  const queryKey = ['current-employee', employeeId]
  // Guardado na aba (B2): a página carregada de novo não pede outra vez
  const pronto = useGuardadoNaAba(queryKey, 'funcionario', dono, PRAZO)

  const { data, isError, isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      const employee = await fetchCurrentEmployee(employeeId || '')
      if (employee && dono) guardarNaAba('funcionario', dono, employee)
      return employee
    },
    enabled: !!employeeId && pronto,
    staleTime: PRAZO,
  })

  return { data, isError, isLoading }
}

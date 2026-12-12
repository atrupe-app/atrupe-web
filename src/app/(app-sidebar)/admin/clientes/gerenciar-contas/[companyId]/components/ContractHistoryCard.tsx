'use client'

// UI
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

// Components
import { ContractHistoryList } from '@/components/common/ContractHistory'

// Actions
import { fetchCompanyContractHistory } from '@/actions/contractHistory'

// Third-party
import { useQuery } from '@tanstack/react-query'

/**
 * O contrato da empresa nos dados do cliente (12/12/2026): o aceite do
 * primeiro contrato e o de cada atualização, como a da versão 1.2 aceita na
 * caixa de aviso, com quem aceitou, quando, de onde e o resumo do texto
 * aceito.
 */
export function ContractHistoryCard({ companyId }: { companyId: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ['contract-history', 'company', companyId],
    queryFn: () => fetchCompanyContractHistory(companyId),
  })
  const history = data?.success ? data.data : null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-gray-700">Contrato</CardTitle>
        <p className="text-sm text-gray-600">
          Os aceites do contrato desta empresa, do primeiro ao mais recente.
          Cada um guarda quem aceitou, quando, de onde e o resumo do texto
          aceito, que confere com a versão gravada.
        </p>
      </CardHeader>
      <CardContent className="px-6 pb-5">
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-72" />
            <Skeleton className="h-4 w-56" />
          </div>
        ) : history ? (
          <ContractHistoryList history={history} detailed />
        ) : (
          <p className="text-sm text-gray-600">
            Não foi possível carregar o histórico do contrato agora.
          </p>
        )}
      </CardContent>
    </Card>
  )
}

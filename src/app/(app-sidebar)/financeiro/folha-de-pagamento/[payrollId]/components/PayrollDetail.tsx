'use client'

// Next

// UI
import { Skeleton } from '@/components/ui/skeleton'
import { Card, CardHeader, CardContent } from '@/components/ui/card'

// Components
import { PayrollItems } from './PayrollItems'
import { PayrollActions } from './PayrollActions'
import { Topbar } from '@/components/common/Topbar'
import { LoadFailure } from '@/components/common/LoadFailure'
import { PayrollMovement } from './PayrollMovement'
import { TableSkeleton } from '@/components/common/TableSkeleton'
import { PermissionGate } from '@/components/common/PermissionGate'

// Lib
import { getItem } from '@/actions/_cruds'

// Third-party
import { useQuery } from '@tanstack/react-query'

// Hooks
import { usePreviousUrl } from '@/hooks/usePreviousUrl'

// Consts
import { payrollStatusObj } from '@/consts/payroll'
import { PayrollDetailType } from '@/types/financial/payroll'

interface Props {
  payrollId: string
}

export function PayrollDetail({ payrollId }: Props) {
  const previousUrl = usePreviousUrl(
    '/financeiro/folha-de-pagamento',
    '/financeiro/folha-de-pagamento',
  )

  const { data, isLoading, error } = useQuery({
    staleTime: Infinity,
    queryKey: ['payroll-data', payrollId],
    queryFn: () => getItem({ route: `/financial/payroll/${payrollId}` }),
  })

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Topbar title="Folha de pagamento" previousPage={previousUrl} />
        <div className="pt-2">
          <div className="inline-flex items-center h-[70px] w-42 px-6 gap-3 shadow justify-start bg-white rounded-lg border border-gray-200 ">
            <Skeleton className="size-[38px] rounded-full" />
            <Skeleton className="h-6 w-16" />
          </div>
        </div>
        <Card className="w-full">
          <CardHeader>
            <div className="flex gap-3 items-center">
              <Skeleton className="size-[38px]" />
              <Skeleton className="h-6 w-20" />
            </div>
          </CardHeader>
          <CardContent>
            <TableSkeleton cols={6} rows={3} />
          </CardContent>
        </Card>
        <Card className="w-full">
          <CardHeader>
            <div className="flex gap-3 items-center">
              <Skeleton className="size-[40px]" />
              <Skeleton className="h-6 w-20" />
            </div>
          </CardHeader>
          <CardContent>
            <TableSkeleton cols={5} rows={2} />
          </CardContent>
        </Card>
      </div>
    )
  }

  const payrollData: PayrollDetailType = data?.data

  if (error || !payrollData) {
    return (
      <LoadFailure
        title="Folha de pagamento"
        heading="Não foi possível abrir esta folha de pagamento"
        reason={data?.success === false ? data?.message : undefined}
        backHref={previousUrl}
        backLabel="Voltar às folhas de pagamento"
      />
    )
  }

  return (
    <PermissionGate permissions={['financial:payroll:view']}>
      <div className="relative space-y-5">
        <Topbar
          title={`Folha de pagamento ${(payrollData?.month + 1).toString().padStart(2, '0')}/${payrollData?.year.toString().slice(-2)}`}
          supportText={payrollData?.employee?.name || ''}
          previousPage={previousUrl}
          badge={{
            text: payrollStatusObj[payrollData?.status]?.text,
            variant: payrollStatusObj[payrollData?.status]?.variant,
          }}
        />
        <div className="space-y-3">
          <PayrollActions data={payrollData} />
          <PayrollItems data={payrollData} />
          <PayrollMovement data={payrollData} />
        </div>
      </div>
    </PermissionGate>
  )
}

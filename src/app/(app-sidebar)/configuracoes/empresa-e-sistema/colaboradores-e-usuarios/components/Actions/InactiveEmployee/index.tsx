'use client'

// Icons
import { errorReason } from '@/lib/error-reason'
import { IconAlertTriangle } from '@tabler/icons-react'

// UI
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogTitle,
  AlertDialogCancel,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogContent,
  AlertDialogTrigger,
  AlertDialogDescription,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { FeaturedIcon } from '@/components/ui/featured-icon'

// Third-party
import { useMutation, useQueryClient } from '@tanstack/react-query'

// Types
import type { EmployeeType } from '@/types/settings/employee'
import type { SearchParamsType } from '@/types/coreTypes'

// Actions
import { updateItem } from '@/actions/_cruds'

interface Props extends SearchParamsType {
  rowData?: EmployeeType
  onChange: (value: boolean) => void
}
export function InactiveEmployeeAlertDialog(props: Props) {
  const { rowData, onChange } = props

  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (body: { isActive: boolean }) =>
      updateItem('employeeRoute', rowData?.id || '', body),
    onSuccess: () => {
      queryClient.invalidateQueries()
      // toast.success('Status alterado.')
      onChange(false)
    },
    onError: (error) => {
      toast.error(errorReason(error, 'Algo deu errado. Tente de novo.'))
    },
  })

  const handleDisable = async () => {
    if (!rowData) return

    const activate = rowData?.isActive

    const body = {
      isActive: !activate,
    }

    await mutation.mutateAsync(body)
  }

  return (
    <>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            type="button"
            variant={rowData?.isActive ? 'error' : 'default'}
          >
            {rowData?.isActive ? 'Inativar' : 'Ativar'}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <FeaturedIcon
              Icon={IconAlertTriangle}
              size="lg"
              tone="warning"
              className="mx-auto mb-2 flex"
            />
            <AlertDialogTitle>
              Deseja {rowData?.isActive ? 'inativar' : 'ativar'} este
              colaborador?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {rowData?.isActive ? (
                <>
                  Ao inativar{' '}
                  <strong>{rowData?.name || 'este colaborador'}</strong>, ele
                  não poderá mais acessar o sistema.
                </>
              ) : (
                <>
                  Ao ativar{' '}
                  <strong>{rowData?.name || 'este colaborador'}</strong>, você
                  deverá ativar o usuário para que ele possa acessar o sistema.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <Button
              type="button"
              onClick={handleDisable}
              isLoading={mutation.isPending}
            >
              {rowData?.isActive ? 'Inativar' : 'Ativar'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

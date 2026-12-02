// UI
import { toast } from 'sonner'
import {
  Dialog,
  DialogBody,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogDescription,
} from '@/components/ui/dialog'
import { Form } from '@/components/ui/form'
import { Button } from '@/components/ui/button'

// Components
import { FormTextarea } from '@/components/common/form/FormTextarea'

// Form
import { useForm } from 'react-hook-form'
import { schema, type FormType } from './schema'
import { zodResolver } from '@hookform/resolvers/zod'

// Icons
import { IconCircleCheck } from '@tabler/icons-react'

// Third-party
import { useQueryClient } from '@tanstack/react-query'

// Action
import { updateItemNew } from '@/actions/_cruds'

// Types
import type { TransactionListType } from '@/types/financial/financialFlow'
import { PermissionGate } from '@/components/common/PermissionGate'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'

interface Props {
  open: boolean
  setOpen: (value: string) => void
  rowData?: TransactionListType
  type?: 'receivable' | 'payable'
}

export function TransacionNotesDialog({ open, type, rowData, setOpen }: Props) {
  const form = useForm<FormType>({
    resolver: zodResolver(schema),
    values: {
      notes: rowData?.notes || '',
    },
  })

  const { handleSubmit, formState } = form

  const queryClient = useQueryClient()

  const onSubmit = async (data: FormType) => {
    const result = await updateItemNew({
      route: `/financial/${type}/${rowData?.id}/notes`,
      data,
    })

    if (result.success) {
      queryClient.invalidateQueries()
      toast.success('Observações salvas')
      setOpen('')
    } else {
      toast.error('Algo deu errado. Tente de novo.')
    }
  }

  const handleOpenChange = (openDialog: boolean) => {
    setOpen(openDialog ? 'notes' : '')
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[950px]">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <div className="min-w-0">
              <DialogTitle className="mb-1">Observação</DialogTitle>
              <DialogDescription className="truncate">
                {`${rowData?.client?.name || rowData?.supplier?.name || rowData?.employee?.name || ''} - ${rowData?.description}`}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <DialogBody>
          <PermissionGate
            permissions={['financial:flow:edit']}
            fallback={
              <div className="space-y-1">
                <Label>Observação da movimentação</Label>
                <Textarea
                  className="resize-none"
                  value={rowData?.notes || ''}
                  rows={6}
                  readOnly
                />
              </div>
            }
          >
            <Form {...form}>
              <form
                id="transaction-notes"
                onSubmit={handleSubmit(onSubmit)}
                noValidate
              >
                <FormTextarea<FormType>
                  name="notes"
                  label="Observação da movimentação"
                  rows={6}
                />
              </form>
            </Form>
          </PermissionGate>
        </DialogBody>
        <DialogFooter className="sm:justify-between">
          <div></div>
          <div className="space-x-4">
            <Button
              type="button"
              variant="neutralOutline"
              onClick={() => handleOpenChange(false)}
            >
              Cancelar
            </Button>
            <PermissionGate permissions={['financial:flow:edit']}>
              <Button
                type="submit"
                form="transaction-notes"
                RightIcon={IconCircleCheck}
                isLoading={formState.isSubmitting}
              >
                Salvar
              </Button>
            </PermissionGate>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

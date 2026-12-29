// React
import { errorReason } from '@/lib/error-reason'
import { useMemo, useState } from 'react'

// UI
import {
  Dialog,
  DialogBody,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

// Icons
import { IconLoader2, IconSend } from '@tabler/icons-react'
import { ICON_SIZE, ICON_STROKE } from '@/components/ui/icon'

// Types
import type { TrialAccountItem } from '../Table/Data'
import { Timeline } from '@/components/common/Timeline'

// Hooks
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// Actions
import { getData, createItem } from '@/actions/_cruds'

// Lib
import { formatHistoryEvent } from '@/lib/formatHistoryEvent'
import { toast } from 'sonner'

interface Props {
  open: boolean
  setOpen: (value: boolean) => void
  rowData: TrialAccountItem | null
}

export function TrialAccountHistoryDialog({ open, setOpen, rowData }: Props) {
  const [message, setMessage] = useState('')
  const queryClient = useQueryClient()

  const { data: historyData, isLoading } = useQuery({
    queryKey: ['company-history', rowData?.company?.id],
    queryFn: () =>
      getData({
        route: `company/${rowData?.company?.id}/history`,
      }),
    enabled: open && !!rowData?.company?.id,
  })

  const events = useMemo(() => {
    const history = historyData?.data || []
    return history.map(formatHistoryEvent)
  }, [historyData?.data])

  const mutation = useMutation({
    mutationFn: (messageData: { message: string }) =>
      createItem({
        route: `trial-accounts/${rowData?.company?.id}/messages`,
        data: messageData,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['company-history', rowData?.company?.id],
      })
      toast.success('Mensagem enviada com sucesso')
      setMessage('')
    },
    onError: (error) => {
      console.error(error)
      toast.error(errorReason(error, 'Ocorreu um erro ao enviar a mensagem'))
    },
  })

  const handleOpenChange = (openDialog: boolean) => {
    if (!openDialog) {
      setMessage('')
    }
    setOpen(openDialog)
  }

  const handleSendMessage = () => {
    if (!message.trim()) {
      toast.error('Digite uma mensagem')
      return
    }
    mutation.mutate({ message: message.trim() })
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[692px]">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <DialogTitle>Histórico</DialogTitle>
          </div>
          <DialogDescription hidden></DialogDescription>
        </DialogHeader>
        <DialogBody>
          {isLoading ? (
            <div className="flex items-center justify-center py-10">
              <IconLoader2
                aria-hidden
                size={ICON_SIZE.lg}
                stroke={ICON_STROKE.lg}
                className="animate-spin text-gray-500"
              />
            </div>
          ) : events.length > 0 ? (
            <Timeline events={events} />
          ) : (
            <div className="flex items-center justify-center py-10">
              <p className="text-sm text-gray-500">
                Nenhum histórico encontrado
              </p>
            </div>
          )}

          <div className="mt-6 space-y-4">
            <Textarea
              placeholder="Digite uma mensagem"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="min-h-[120px]"
            />
          </div>
        </DialogBody>
        <DialogFooter className="flex justify-end gap-3">
          <Button
            type="button"
            variant="neutralOutline"
            onClick={() => handleOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleSendMessage}
            disabled={mutation.isPending || !message.trim()}
            isLoading={mutation.isPending}
          >
            <IconSend aria-hidden size={ICON_SIZE.md} className="mr-2" />
            Enviar mensagem
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

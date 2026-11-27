'use client'

// O que a empresa faz (Maicol, 27/11/2026). Gráfica e locação são ligadas
// aqui, na empresa, e não nos setores: quem não liga não vê papel nem locação
// em tela nenhuma. O plano libera o recurso; esta chave diz se a empresa
// trabalha com aquilo. A API tira o recurso da sessão quando a chave está
// desligada, então o menu e as telas seguem sozinhos.
//
// A offset e a locação já têm a chave na API (worksWithOffset,
// worksWithRental), mas só entram aqui quando as telas delas existirem: o
// que não está pronto não aparece.

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { IconArrowRight } from '@tabler/icons-react'

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { getItem, updateItemNew } from '@/actions/_cruds'
import { useRefreshCompanySession } from '@/hooks/useRefreshCompanySession'
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'

type BusinessLines = {
  worksWithQuickPrint: boolean
  worksWithOffset: boolean
  worksWithRental: boolean
}

const LINES: {
  key: keyof BusinessLines
  title: string
  description: string
}[] = [
  {
    key: 'worksWithQuickPrint',
    title: 'Gráfica rápida',
    description:
      'Impressão em folha: cartão de visita, panfleto, impressão A4. Libera o cadastro de Papéis e o tipo Gráfica no produto, com papel, sangria, folhas de acerto e a contagem de folhas.',
  },
]

const QUERY_KEY = ['company-business-lines']

export function BusinessLinesDialog() {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const { refresh } = useRefreshCompanySession()
  const { notifyActionError } = usePlanErrorToast()

  const { data } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const res = await getItem({ route: '/company/business-lines' })
      return res.success ? (res.data as BusinessLines) : null
    },
    enabled: open,
  })

  const change = async (key: keyof BusinessLines, value: boolean) => {
    setSaving(key)
    const res = await updateItemNew({
      route: '/company/business-lines',
      data: { [key]: value },
    })
    if (!res.success) {
      setSaving(null)
      notifyActionError(res)
      return
    }
    queryClient.setQueryData(QUERY_KEY, res.data)
    // O menu e as telas leem os recursos da sessão
    await refresh()
    queryClient.invalidateQueries()
    setSaving(null)
    toast.success(value ? 'Recurso ligado' : 'Recurso desligado')
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" RightIcon={IconArrowRight} className="w-full">
          Configurar
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>O que a sua empresa faz</DialogTitle>
          <DialogDescription>
            Ligue só o que a sua empresa trabalha. O que ficar desligado não
            aparece nos cadastros nem no menu, e nada do que já foi cadastrado é
            apagado: volta a aparecer quando você ligar de novo.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-3">
          {LINES.map((line) => (
            <label
              key={line.key}
              className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-gray-200 p-4"
            >
              <span className="space-y-1">
                <span className="block text-sm font-semibold text-gray-800">
                  {line.title}
                </span>
                <span className="block text-sm text-gray">
                  {line.description}
                </span>
              </span>
              <Switch
                checked={!!data?.[line.key]}
                disabled={!data || saving === line.key}
                onCheckedChange={(value) => change(line.key, value)}
              />
            </label>
          ))}
        </DialogBody>
        <DialogFooter>
          <Button type="button" onClick={() => setOpen(false)}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

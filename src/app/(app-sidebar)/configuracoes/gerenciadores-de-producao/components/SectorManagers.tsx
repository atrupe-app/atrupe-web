'use client'

// Configurações › Gerenciadores de produção (LITE; Maicol, 26/12/2026). Ao
// exemplo do legado: a lista dos gerenciadores e, em cada um, o nome, a
// situação e os usuários com acesso. No LITE há um gerenciador por setor de
// produção, criado sozinho com o nome do setor. O controle de tempo
// (individual ou coletivo) e os tipos de tarefa são do ELITE.

import { useState } from 'react'
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { IconPencil } from '@tabler/icons-react'

import { Topbar } from '@/components/common/Topbar'
import { SectorIcon } from '@/components/common/SectorIcon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { getItem, putItemNew } from '@/actions/_cruds'
import { usePermissions } from '@/hooks/usePermissions'
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'

type Manager = {
  id: string
  name: string
  active: boolean
  sector: { id: string; name: string; icon: string | null }
  employeeIds: string[]
}

type Config = {
  people: { id: string; name: string }[]
  managers: Manager[]
}

const QUERY = 'sector-managers'

const fetchConfig = async (): Promise<Config> => {
  const res = await getItem({ route: '/sale/production-stage/managers' })
  if (!res.success) throw new Error(res.message || 'Erro ao carregar')
  const data = (res.data ?? {}) as Partial<Config>
  return {
    people: Array.isArray(data.people) ? data.people : [],
    managers: Array.isArray(data.managers) ? data.managers : [],
  }
}

export function SectorManagers() {
  const { hasPermission } = usePermissions()
  const canEdit = hasPermission('company_settings:sectors:edit')
  const [editing, setEditing] = useState<Manager | null>(null)
  const { data, isLoading } = useQuery({
    queryKey: [QUERY],
    queryFn: fetchConfig,
  })
  const people = data?.people ?? []
  const nameOf = (id: string) =>
    people.find((person) => person.id === id)?.name ?? ''

  return (
    <div className="space-y-5">
      <Topbar
        title="Gerenciadores de produção"
        previousPage="/configuracoes"
        supportText="Cada setor de produção tem o seu gerenciador. Adicione quem acessa cada um. O administrador e quem tem no cargo a permissão de ver todos os gerenciadores veem todos; sem ninguém adicionado, só eles veem o gerenciador."
      />
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-12 w-full" />
              ))}
            </div>
          ) : !data?.managers.length ? (
            <p className="p-6 text-sm text-gray">
              Nenhum setor de produção ativo. Ative os setores em Produção ›
              Setores.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {data.managers.map((manager) => (
                <li
                  key={manager.id}
                  className="flex flex-wrap items-center gap-3 px-4 py-3"
                >
                  <SectorIcon
                    name={manager.sector.name}
                    icon={manager.sector.icon}
                    sectorId={manager.sector.id}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-gray-900">
                      {manager.name}
                      {!manager.active && (
                        <Badge variant="neutralLight">Inativo</Badge>
                      )}
                    </p>
                    <p className="text-xs text-gray">
                      {manager.name !== manager.sector.name
                        ? `Setor: ${manager.sector.name} · `
                        : ''}
                      {manager.employeeIds.length
                        ? manager.employeeIds.map(nameOf).join(', ')
                        : 'Só gerentes e administradores'}
                    </p>
                  </div>
                  {canEdit && (
                    <Button
                      type="button"
                      size="sm"
                      variant="neutralOutline"
                      LeftIcon={IconPencil}
                      onClick={() => setEditing(manager)}
                    >
                      Configurar
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {editing && (
        <ManagerDialog
          manager={editing}
          people={people}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}

function ManagerDialog({
  manager,
  people,
  onClose,
}: {
  manager: Manager
  people: Config['people']
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const { notifyActionError } = usePlanErrorToast()
  const [name, setName] = useState(manager.name)
  const [active, setActive] = useState(manager.active)
  const [ids, setIds] = useState<string[]>(manager.employeeIds)
  const [saving, setSaving] = useState(false)

  const save = async () => {
    setSaving(true)
    const res = await putItemNew({
      route: `/sale/production-stage/managers/${manager.id}`,
      data: { name, active, employeeIds: ids },
    })
    setSaving(false)
    if (!res.success) {
      notifyActionError(res, 'Não foi possível gravar o gerenciador')
      return
    }
    queryClient.setQueryData([QUERY], res.data as Config)
    queryClient.invalidateQueries({ queryKey: ['sector-work-list'] })
    toast.success('Gerenciador gravado')
    onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Configurar o gerenciador</DialogTitle>
          <DialogDescription>
            {`Setor: ${manager.sector.name}`}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="manager-name">Nome</Label>
            <Input
              id="manager-name"
              value={name}
              maxLength={80}
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="manager-active">Ativo</Label>
            <Switch
              id="manager-active"
              checked={active}
              onCheckedChange={setActive}
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-900">
              Usuários com acesso
            </p>
            <p className="text-xs text-gray">
              Só aparece quem tem usuário ativo. Sem ninguém marcado, só
              gerentes e administradores veem o gerenciador.
            </p>
            {!people.length ? (
              <p className="text-sm text-gray">
                Nenhuma pessoa com usuário ativo.
              </p>
            ) : (
              <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
                {people.map((person) => (
                  <li key={person.id}>
                    <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm text-gray-800">
                      <Checkbox
                        checked={ids.includes(person.id)}
                        onCheckedChange={(checked) =>
                          setIds((current) =>
                            checked === true
                              ? [...current, person.id]
                              : current.filter((id) => id !== person.id),
                          )
                        }
                      />
                      {person.name}
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </DialogBody>

        <DialogFooter>
          <Button type="button" variant="neutralOutline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="button"
            isLoading={saving}
            disabled={!name.trim()}
            onClick={save}
          >
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

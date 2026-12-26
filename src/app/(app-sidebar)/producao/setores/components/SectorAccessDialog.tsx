'use client'

// Quem acessa cada setor (gerenciador simplificado do LITE; Maicol,
// 26/12/2026). O setor sem ninguém marcado fica aberto a todos; o
// administrador e o gerente de produção veem todos. Só entra aqui quem tem
// usuário: é o que a pessoa usa para abrir a tela do setor.

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { IconUsers } from '@tabler/icons-react'

import { SectorIcon } from '@/components/common/SectorIcon'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { putItemNew } from '@/actions/_cruds'
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'
import {
  ACCESS_QUERY,
  WORK_QUERY,
  fetchAccess,
  type AccessConfig,
} from '../work'

export function SectorAccessDialog() {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const queryClient = useQueryClient()
  const { notifyActionError } = usePlanErrorToast()
  const { data, isLoading } = useQuery({
    queryKey: [ACCESS_QUERY],
    queryFn: fetchAccess,
    enabled: open,
  })

  const save = async (route: string, body: Record<string, unknown>) => {
    setSaving(true)
    const res = await putItemNew({ route, data: body })
    setSaving(false)
    if (!res.success) {
      notifyActionError(res, 'Não foi possível gravar o acesso')
      return
    }
    queryClient.setQueryData([ACCESS_QUERY], res.data as AccessConfig)
    queryClient.invalidateQueries({ queryKey: [WORK_QUERY] })
  }

  const toggleManager = (id: string, manager: boolean) =>
    save(`/sale/production-stage/access/manager/${id}`, { manager })

  const toggleSector = (
    sector: AccessConfig['sectors'][number],
    id: string,
    checked: boolean,
  ) =>
    save(`/sale/production-stage/access/sector/${sector.id}`, {
      employeeIds: checked
        ? [...sector.employeeIds, id]
        : sector.employeeIds.filter((item) => item !== id),
    })

  const people = data?.people ?? []
  const operators = people.filter((person) => !person.manager)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          size="sm"
          variant="neutralOutline"
          LeftIcon={IconUsers}
        >
          Quem acessa
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Quem acessa os setores</DialogTitle>
          <DialogDescription>
            O administrador e o gerente de produção veem todos os setores. O
            setor sem ninguém marcado fica aberto a todos.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : !people.length ? (
          <p className="text-sm text-gray">
            Nenhuma pessoa com usuário ativo.
          </p>
        ) : (
          <div className="space-y-6">
            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-gray-900">
                Gerentes de produção
              </h3>
              <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
                {people.map((person) => (
                  <li
                    key={person.id}
                    className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                  >
                    <span className="min-w-0 truncate text-gray-800">
                      {person.name}
                    </span>
                    <Switch
                      aria-label={`Gerente de produção: ${person.name}`}
                      checked={person.manager}
                      disabled={saving}
                      onCheckedChange={(checked) =>
                        toggleManager(person.id, checked)
                      }
                    />
                  </li>
                ))}
              </ul>
            </section>

            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-gray-900">
                Acesso por setor
              </h3>
              {!operators.length ? (
                <p className="text-sm text-gray">
                  Todas as pessoas são gerentes de produção e já veem todos os
                  setores.
                </p>
              ) : (
                <ul className="space-y-2">
                  {(data?.sectors ?? []).map((sector) => (
                    <li
                      key={sector.id}
                      className="rounded-lg border border-gray-200 px-3 py-2"
                    >
                      <div className="flex items-center gap-2">
                        <SectorIcon
                          name={sector.name}
                          icon={sector.icon}
                          sectorId={sector.id}
                          size="sm"
                        />
                        <span className="text-sm font-medium text-gray-900">
                          {sector.name}
                        </span>
                        {!sector.employeeIds.length && (
                          <span className="text-xs text-gray">
                            aberto a todos
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
                        {operators.map((person) => (
                          <label
                            key={person.id}
                            className="flex items-center gap-2 text-sm text-gray-800"
                          >
                            <Checkbox
                              checked={sector.employeeIds.includes(person.id)}
                              disabled={saving}
                              onCheckedChange={(checked) =>
                                toggleSector(
                                  sector,
                                  person.id,
                                  checked === true,
                                )
                              }
                            />
                            {person.name}
                          </label>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

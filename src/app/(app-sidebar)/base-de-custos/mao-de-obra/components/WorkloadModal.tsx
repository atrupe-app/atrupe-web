'use client'

// React / Next
import { useEffect, useState } from 'react'

// UI
import { Slider } from '@/components/ui/slider'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogDescription,
} from '@/components/ui/dialog'

// Components
import { EmptyState } from '@/components/ui/empty-state'
import { PermissionGate } from '@/components/common/PermissionGate'
import {
  RateInput,
  parseHours,
  formatHours,
  formatHoursLabel,
} from '@/components/common/RateInput'

import {
  SUMMARY_CARD,
  SUMMARY_LINE,
  SUMMARY_TITLE,
} from '../../../precificacao/components/PriceBoard'

// Types
import type { LaborSector } from '../../types'

// Actions
import { updateLaborHours } from '@/actions/cost-base'

// Hooks / Store / Consts
import { cn, formatCurrencyToBrl } from '@/lib/utils'

// Third-party
import { toast } from 'sonner'
import { useMutation, useQueryClient } from '@tanstack/react-query'

// Icons

interface Props {
  sector?: LaborSector
  open: boolean
  onOpenChange: () => void
}

export function WorkloadModal({ sector, open, onOpenChange }: Props) {
  const queryClient = useQueryClient()
  const [hours, setHours] = useState<Record<string, number>>({})

  useEffect(() => {
    if (!sector) return

    setHours(
      Object.fromEntries(
        sector.collaborators.map((person) => [person.id, person.hours]),
      ),
    )
  }, [sector])

  const { mutate, isPending } = useMutation({
    mutationFn: () =>
      updateLaborHours({
        sectorId: sector?.id || '',
        hours: Object.entries(hours).map(([id, value]) => ({
          id,
          hours: value,
        })),
      }),
    onSuccess: (response) => {
      if (!response.success) {
        return toast.error(response.message || 'Erro ao salvar a carga horária')
      }

      toast.success('Carga horária salva')
      // O custo-hora do setor é o custo da hora na Precificação
      queryClient.invalidateQueries({ queryKey: ['labor-sectors'] })
      queryClient.invalidateQueries({ queryKey: ['pricing-items'] })
      queryClient.invalidateQueries({ queryKey: ['pricing-summary'] })
      onOpenChange()
    },
    onError: () => toast.error('Erro ao salvar a carga horária'),
  })

  const totalHours = Object.values(hours).reduce((sum, value) => sum + value, 0)
  const cost = sector?.distributedCost || 0
  const costPerHour = totalHours ? Math.round(cost / totalHours) : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Carga de produção por colaborador</DialogTitle>
          <DialogDescription>{sector?.name}</DialogDescription>
        </DialogHeader>
        {/* Os quadros são os da janela de precificação (Maicol, 01/01/2027) */}
        <DialogBody className="space-y-4">
          <div className="grid grid-cols-3 gap-4 max-sm:grid-cols-1">
            {[
              {
                label: 'Custo distribuído',
                value: cost ? formatCurrencyToBrl(cost) : '-',
              },
              {
                label: 'Carga horária estimada',
                value: totalHours ? formatHoursLabel(totalHours) : '-',
              },
              {
                label: 'Custo hora estimado',
                value: costPerHour ? formatCurrencyToBrl(costPerHour) : '-',
              },
            ].map((card) => (
              <div key={card.label} className={SUMMARY_CARD}>
                <p className={SUMMARY_TITLE}>{card.label}</p>
                <p className="type-kpi-value px-4 py-3">{card.value}</p>
              </div>
            ))}
          </div>

          {sector?.collaborators.length ? (
            <div className={SUMMARY_CARD}>
              <p className={SUMMARY_TITLE}>Colaboradores</p>
              {sector.collaborators.map((person, index) => (
                <div
                  key={person.id}
                  className={cn(
                    'flex flex-wrap items-center gap-4 px-4 py-3',
                    index < sector.collaborators.length - 1 && SUMMARY_LINE,
                  )}
                >
                  <div className="w-[180px]">
                    <p className="text-sm font-medium">{person.name}</p>
                    <p className="text-sm text-gray">{person.role}</p>
                  </div>
                  <Slider
                    className="flex-1 min-w-[140px]"
                    min={0}
                    // O limite da barra é de desenho: o campo pode passar dele
                    max={Math.max(220, Math.ceil(hours[person.id] ?? 0))}
                    step={1}
                    value={[hours[person.id] ?? 0]}
                    aria-label={`Carga horária — ${person.name}`}
                    onValueChange={([value]) =>
                      setHours((current) => ({
                        ...current,
                        [person.id]: value,
                      }))
                    }
                  />
                  <RateInput
                    className="h-10 w-[112px]"
                    value={hours[person.id] ?? 0}
                    format={formatHours}
                    parse={parseHours}
                    placeholder="0:00"
                    endAdornment={<span className="text-sm">h</span>}
                    aria-label={`Carga horária em horas e minutos — ${person.name}`}
                    onCommit={(value) =>
                      setHours((current) => ({
                        ...current,
                        [person.id]: value,
                      }))
                    }
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className={SUMMARY_CARD}>
              <p className={SUMMARY_TITLE}>Colaboradores</p>
              <EmptyState
                iconType="data"
                title="Nenhum colaborador ativo neste setor"
                description="Para estimar o custo hora deste setor é necessário ao menos um colaborador cadastrado."
              />
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="neutralOutline">
              Cancelar
            </Button>
          </DialogClose>
          {/* Sem cost:base:edit a API recusa: quem só vê simula a carga e o
              custo-hora, sem o salvar */}
          <PermissionGate permissions={['cost:base:edit']}>
            <Button
              isLoading={isPending}
              disabled={!sector?.collaborators.length}
              onClick={() => mutate()}
            >
              Salvar carga
            </Button>
          </PermissionGate>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

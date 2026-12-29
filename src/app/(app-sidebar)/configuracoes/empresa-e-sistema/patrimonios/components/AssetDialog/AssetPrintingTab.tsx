'use client'

// A aba Impressão do patrimônio (Maicol, 19/12/2026): a máquina é de gráfica
// rápida (impressão digital) ou de offset, nunca as duas. A aba pergunta qual
// e abre só a configuração dela. Com uma delas gravada, a escolha fica presa:
// para trocar, a pessoa tira a configuração atual pelo botão da própria tela.
// Com só uma das duas ligada em O que a empresa faz, não há pergunta.

import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { Skeleton } from '@/components/ui/skeleton'
import { getItem } from '@/actions/_cruds'
import { getOffsetMachines } from '@/actions/offset'
import { cn } from '@/lib/utils'

import type { AssetRecord } from '../../types'
import { AssetOffsetTab } from './AssetOffsetTab'
import { PrinterSetupForm } from './PrinterSetupForm'
import { AssetPrintTab, DIGITAL_MACHINES_KEY } from './AssetPrintTab'

type Kind = 'digital' | 'offset'

const OPTIONS: { value: Kind; label: string; description: string }[] = [
  {
    value: 'digital',
    label: 'Gráfica rápida',
    description: 'Impressão digital: print colorido e print preto.',
  },
  {
    value: 'offset',
    label: 'Offset',
    description: 'Impressão com chapas, acerto e tiragem.',
  },
]

export function AssetPrintingTab({
  asset,
  canEdit,
  quickPrint,
  offsetPrint,
  initialKind,
  fixedKind,
}: {
  // O processo que vem do tipo do patrimônio (24/12/2026): com ele, a
  // seção não pergunta. Só o bem de antes, sem tipo, ainda responde aqui
  fixedKind?: Kind
  // O processo escolhido no cadastro da impressora gráfica
  initialKind?: Kind
  asset: AssetRecord
  canEdit: boolean
  // O que a empresa ligou em O que a empresa faz
  quickPrint: boolean
  offsetPrint: boolean
}) {
  const queryClient = useQueryClient()
  const { data: digital, isLoading: loadingDigital } = useQuery({
    enabled: quickPrint,
    queryKey: DIGITAL_MACHINES_KEY,
    queryFn: async () => {
      const res = await getItem({ route: '/digital/machines' })
      return res.success
        ? ((res.data?.data || []) as { id: string; digital: unknown }[])
        : []
    },
  })
  const { data: offset, isLoading: loadingOffset } = useQuery({
    enabled: offsetPrint,
    queryKey: ['offset-machines'],
    queryFn: () => getOffsetMachines(),
  })
  const isDigital = !!digital?.find((item) => item.id === asset.id)?.digital
  const isOffset = !!offset?.data?.find((item) => item.id === asset.id)?.offset
  const saved: Kind | null = isDigital ? 'digital' : isOffset ? 'offset' : null
  const only: Kind | null =
    quickPrint && !offsetPrint
      ? 'digital'
      : offsetPrint && !quickPrint
        ? 'offset'
        : null

  const [picked, setPicked] = useState<Kind | null>(initialKind ?? null)
  useEffect(() => {
    setPicked(initialKind ?? null)
  }, [asset.id, initialKind])
  const kind = saved ?? fixedKind ?? only ?? picked

  if ((quickPrint && loadingDigital) || (offsetPrint && loadingOffset)) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {!only && !fixedKind && (
        <fieldset disabled={!canEdit || !!saved} className="space-y-2">
          <legend className="mb-2 text-sm font-medium text-gray-800">
            Esta máquina imprime em qual processo?
          </legend>
          <div
            role="radiogroup"
            aria-label="Processo de impressão"
            className="grid gap-2 sm:grid-cols-2"
          >
            {OPTIONS.map((option) => {
              const checked = kind === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  onClick={() => setPicked(option.value)}
                  className={cn(
                    'flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors',
                    'border-gray-200 bg-white hover:bg-gray-50 disabled:cursor-not-allowed disabled:hover:bg-white',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                    checked &&
                      'border-brand-500 bg-brand-50 hover:bg-brand-50 disabled:hover:bg-brand-50',
                    !checked && saved && 'opacity-50',
                  )}
                >
                  <span className="text-sm font-medium text-gray-800">
                    {option.label}
                  </span>
                  <span className="text-xs text-gray">
                    {option.description}
                  </span>
                </button>
              )
            })}
          </div>
          {saved && (
            <p className="text-xs text-gray">
              {saved === 'digital'
                ? 'Para trocar o processo, use antes o botão "Não é impressora digital", no fim desta tela.'
                : 'Para trocar o processo, use antes o botão "Não é máquina offset", no fim desta tela.'}
            </p>
          )}
        </fieldset>
      )}
      {/* Sem configuração produtiva, a impressora de gráfica rápida é montada
          pelas perguntas (como vende e o volume); depois, a tela mostra
          como ela vende, para ajustar. Os papéis são do produto */}
      {kind === 'digital' &&
        (asset.detailed && asset.setups.length === 0 && !isDigital ? (
          <PrinterSetupForm
            asset={asset}
            canEdit={canEdit}
            onDone={() => {
              queryClient.invalidateQueries({ queryKey: ['asset', asset.id] })
              queryClient.invalidateQueries({ queryKey: ['assets'] })
              queryClient.invalidateQueries({ queryKey: DIGITAL_MACHINES_KEY })
            }}
          />
        ) : (
          <AssetPrintTab asset={asset} canEdit={canEdit} />
        ))}
      {kind === 'offset' && (
        <AssetOffsetTab assetId={asset.id} canEdit={canEdit} />
      )}
    </div>
  )
}

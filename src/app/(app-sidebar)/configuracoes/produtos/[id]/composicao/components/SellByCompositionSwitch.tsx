'use client'

// Vender pela composição (Maicol, 02/01/2027): desligada, vale o preço
// tabelado; ligada, o preço sai do que foi montado. É a mesma chave na janela
// do produto e no processo, sempre abaixo da composição: primeiro se monta,
// depois se acertam os valores.

import type { ReactNode } from 'react'

import { InfoHint } from '@/components/common/InfoHint'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'

import { cn } from '@/lib/utils'

export function SellByCompositionSwitch({
  name,
  byComposition,
  disabled,
  className = 'w-full',
  note,
  onChange,
}: {
  name: string
  byComposition: boolean
  disabled?: boolean
  className?: string
  // O preço sugerido ou o calculado, logo abaixo da chave
  note?: ReactNode
  onChange: (byComposition: boolean) => void
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className="flex items-center gap-2">
        <Switch
          id={name}
          checked={byComposition}
          disabled={disabled}
          onCheckedChange={(next) => {
            if (next !== byComposition) onChange(next)
          }}
        />
        <Label htmlFor={name}>Vender pela composição</Label>
        <InfoHint title="Vender pela composição">
          <p>Ligue para o preço sair do que foi montado na composição.</p>
          <p>Desligada, vale o preço que você informar.</p>
        </InfoHint>
      </div>
      {note && <p className="text-sm text-gray">{note}</p>}
    </div>
  )
}

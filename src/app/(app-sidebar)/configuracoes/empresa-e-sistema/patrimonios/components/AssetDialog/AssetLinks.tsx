'use client'

// "Ligado a" (Maicol, 24/12/2026): o lugar de ligar dois equipamentos que
// fazem o mesmo trabalho, para terem um custo e um preço só. Substitui o
// campo "Grupo de bens equivalentes", que pedia criar o grupo antes e não
// dizia para que servia. Só aparece a partir do segundo equipamento
// equivalente (mesmo tipo, setor, forma de venda e modos de trabalho), ou
// quando o bem já está ligado a outro.

import { useState } from 'react'

// UI
import { Button } from '@/components/ui/button'

// Components
import { SelectBasic } from '@/components/common/form/FormSelect'
import { CompositionsWarning } from '../CompositionsWarning'

// Actions
import { linkAsset, updateAsset, type AssetLinks } from '@/actions/asset'

// Types
import type { AssetComposition, AssetRecord } from '../../types'

// Third-party
import { toast } from 'sonner'
import { useQueryClient } from '@tanstack/react-query'

// Icons
import { IconLink, IconUnlink } from '@tabler/icons-react'
import { ICON_SIZE } from '@/components/ui/icon'

type Pending = {
  kind: 'link' | 'unlink'
  compositions: AssetComposition[]
  message: string
}

export function AssetLinksBlock({
  asset,
  links,
  canEdit,
}: {
  asset: AssetRecord
  links: AssetLinks
  canEdit: boolean
}) {
  const queryClient = useQueryClient()
  const [otherId, setOtherId] = useState('')
  const [saving, setSaving] = useState(false)
  // O que muda nas composições, para confirmar antes de gravar
  const [pending, setPending] = useState<Pending>()
  const linked = links.linked.length > 0

  const refresh = () => {
    setPending(undefined)
    setOtherId('')
    for (const key of [
      'asset',
      'assets',
      'asset-links',
      'asset-groups',
      'asset-pricing',
      'pricing-items',
    ]) {
      queryClient.invalidateQueries({ queryKey: [key] })
    }
  }

  const link = async (confirmed: boolean) => {
    if (!otherId) return
    setSaving(true)
    const res = await linkAsset({ id: asset.id, otherId, confirmed })
    setSaving(false)
    if (!res.success) {
      if (res.compositions.length) {
        return setPending({
          kind: 'link',
          compositions: res.compositions,
          message:
            'Estas composições passam a usar os equipamentos ligados, juntos. Confirme para ligar:',
        })
      }
      return toast.error(res.message)
    }
    toast.success('Equipamentos ligados')
    refresh()
  }

  const unlink = async (confirmed: boolean) => {
    setSaving(true)
    const res = await updateAsset({ id: asset.id, groupId: null, confirmed })
    setSaving(false)
    if (!res.success) {
      if (res.compositions.length) {
        return setPending({
          kind: 'unlink',
          compositions: res.compositions,
          message:
            'Estas composições mudam com a saída deste equipamento. Confirme para desligar:',
        })
      }
      return toast.error(res.message)
    }
    toast.success(`${asset.name} desligado`)
    refresh()
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-medium text-gray-900">Ligado a</p>
        <p className="text-sm text-gray">
          Equipamentos ligados têm um custo e um preço só, e o trabalho é
          vendido sem escolher a máquina.
        </p>
      </div>
      {linked ? (
        <div className="flex flex-wrap items-center gap-2">
          {links.linked.map((item) => (
            <span
              key={item.id}
              className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1 text-sm text-gray-800"
            >
              <IconLink
                aria-hidden
                size={ICON_SIZE.sm}
                className="text-gray-500"
              />
              {item.name}
            </span>
          ))}
          {canEdit && (
            <Button
              size="sm"
              type="button"
              variant="outline"
              LeftIcon={IconUnlink}
              isLoading={saving && pending?.kind !== 'link'}
              onClick={() => unlink(false)}
            >
              Desligar este equipamento
            </Button>
          )}
        </div>
      ) : (
        <p className="text-sm text-gray-700">
          Este equipamento não está ligado a nenhum outro.
        </p>
      )}
      {canEdit && links.candidates.length > 0 && (
        <div className="flex flex-wrap items-end gap-3">
          <SelectBasic
            name="asset-link"
            label={
              linked
                ? 'Ligar a mais um equipamento'
                : 'Ligar a outro equipamento'
            }
            placeholder="Selecione"
            className="w-full max-w-[320px]"
            value={otherId}
            onChange={(value) => {
              setOtherId(value)
              setPending(undefined)
            }}
            options={links.candidates.map((item) => ({
              value: item.id,
              label: item.name,
            }))}
          />
          <Button
            type="button"
            variant="outline"
            size="lg"
            LeftIcon={IconLink}
            disabled={!otherId}
            isLoading={saving && pending?.kind !== 'unlink'}
            onClick={() => link(false)}
          >
            Ligar
          </Button>
        </div>
      )}
      {pending && (
        <div className="space-y-2">
          <CompositionsWarning
            compositions={pending.compositions}
            message={pending.message}
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              type="button"
              isLoading={saving}
              onClick={() =>
                pending.kind === 'link' ? link(true) : unlink(true)
              }
            >
              {pending.kind === 'link'
                ? 'Confirmar e ligar'
                : 'Confirmar e desligar'}
            </Button>
            <Button
              size="sm"
              type="button"
              variant="neutralOutline"
              onClick={() => setPending(undefined)}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

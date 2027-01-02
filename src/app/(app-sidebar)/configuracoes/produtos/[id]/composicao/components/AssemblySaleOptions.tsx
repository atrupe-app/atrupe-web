'use client'

// O que a venda lê da composição e ficava só na página dela, em Dados de
// venda (Maicol, 02/01/2027): a medida no orçamento e o renomear das etapas.
// Agora ficam no bloco Venda da janela do produto, e o Salvar dela grava.

// Components
import { SelectBasic } from '@/components/common/form/FormSelect'
import { Switch } from '@/components/ui/switch'

// Types
import { productDimensionObj, type ProductDimension } from '../assembly'

// Actions
import { getAssembly } from '@/actions/assembly'

// Hooks
import { usePermissions } from '@/hooks/usePermissions'

// Third-party
import { useQuery } from '@tanstack/react-query'

// Só o que a pessoa mudou: o resto continua o da composição
export type AssemblySaleValues = {
  dimension?: ProductDimension
  allowRenameStages?: boolean
}

export function AssemblySaleOptions({
  productId,
  enabled,
  value,
  onChange,
}: {
  productId: string
  enabled: boolean
  value: AssemblySaleValues
  onChange: (value: AssemblySaleValues) => void
}) {
  const { hasPermission } = usePermissions()
  const canEdit = hasPermission('product_settings:composition:edit')
  // A mesma leitura da forma de venda: uma consulta só para o bloco
  const { data } = useQuery({
    enabled,
    queryKey: ['assembly', productId, 'sale'],
    queryFn: () => getAssembly({ productId }),
  })
  const assembly = enabled ? data?.data : undefined
  if (!assembly) return null

  return (
    <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
      <SelectBasic
        name="product-dimension"
        label="Medida no orçamento"
        className="w-full sm:w-[250px]"
        disabled={!canEdit}
        options={(Object.keys(productDimensionObj) as ProductDimension[]).map(
          (key) => ({ value: key, label: productDimensionObj[key] }),
        )}
        value={value.dimension ?? assembly.dimension}
        onChange={(next) =>
          next && onChange({ ...value, dimension: next as ProductDimension })
        }
      />
      <label className="flex h-10 items-center gap-2 whitespace-nowrap text-sm font-medium">
        <Switch
          checked={
            value.allowRenameStages ?? assembly.allowRenameStages ?? true
          }
          disabled={!canEdit}
          onCheckedChange={(checked) =>
            onChange({ ...value, allowRenameStages: checked })
          }
          aria-label="Permitir renomear etapas"
        />
        Permitir renomear etapas
      </label>
    </div>
  )
}

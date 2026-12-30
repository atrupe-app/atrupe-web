import React, { useMemo } from 'react'

// UI
import { FormSelect } from '../FormSelect'

// Types
import { useFormContext } from 'react-hook-form'
import type { Path, FieldValues } from 'react-hook-form'

// hooks
import {
  offeredGroups,
  useProductGroupWithSector,
} from '@/hooks/queries/useProductGroup'

interface Props<T extends FieldValues> {
  // O asterisco do campo obrigatório e o (i) ao lado do rótulo
  requiredMark?: boolean
  labelSuffix?: React.ReactNode
  name: Path<T>
  label?: string
  placeholder?: string
  width?: string
  disabled?: boolean
  selectedSectorId?: string
}

export function SelectProductGroupWithSectorField<T extends FieldValues>({
  name,
  label = 'Grupo de produto',
  placeholder = label,
  width = 'flex-[1_0_100px]',
  selectedSectorId,
  ...props
}: Props<T>) {
  const { data: productGroups } = useProductGroupWithSector()
  // O grupo que o cadastro já tem: continua na lista mesmo inativo
  const chosenId = useFormContext<T>().watch(name) as string | undefined

  const options = useMemo(() => {
    return offeredGroups(
      productGroups?.find((group) => group?.sectorId === selectedSectorId)
        ?.groups,
      chosenId,
    ).map((group) => ({
      value: group.id,
      label: group.name,
    }))
  }, [productGroups, selectedSectorId, chosenId])

  return (
    <FormSelect<T>
      name={name}
      label={label}
      placeholder={placeholder}
      options={options ?? []}
      width={width}
      disabled={!selectedSectorId}
      emptyMessage="Não há grupos de produtos para o setor selecionado"
      {...props}
    />
  )
}

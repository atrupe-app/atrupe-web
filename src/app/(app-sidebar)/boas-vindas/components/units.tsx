'use client'

// A unidade em que o produto é vendido, por extenso, e as quantidades de quem
// é vendido por unidade: o cartão tem preço por milheiro.

import { SelectBasic } from '@/components/common/form/FormSelect'

/** "3 setores", "1 setor". */
export const plural = (count: number, one: string, many: string) =>
  `${count.toLocaleString('pt-BR')} ${count === 1 ? one : many}`

const NAMES: Record<string, string> = {
  un: 'unidade',
  h: 'hora',
  m: 'metro',
  l: 'litro',
}

/** "m²", "hora", "1.000 unidades". */
export const unitName = (unit: string, quantity = 1) =>
  unit === 'un' && quantity > 1
    ? plural(quantity, 'unidade', 'unidades')
    : (NAMES[unit] ?? unit)

const BATCHES = [1, 100, 500, 1000]

/** "Vendido por": a unidade ou o lote em que a empresa dá o preço. */
export function SoldBy({
  id,
  product,
  unit,
  quantity,
  disabled,
  onChange,
}: {
  id: string
  // O nome do produto, para o leitor de tela
  product: string
  unit: string
  quantity: number
  disabled?: boolean
  onChange: (quantity: number) => void
}) {
  if (unit !== 'un') {
    return <span className="text-sm text-gray-600">{unitName(unit)}</span>
  }
  const options = BATCHES.includes(quantity)
    ? BATCHES
    : [...BATCHES, quantity].sort((a, b) => a - b)
  return (
    <SelectBasic
      name={id}
      label={`Vendido por, ${product}`}
      hideLabel
      // A letra das outras linhas da coluna: "1.000 unidades" cabe inteiro
      className="[--campo-texto:0.875rem]"
      disabled={disabled}
      options={options.map((value) => ({
        value: String(value),
        label: unitName(unit, value),
      }))}
      value={String(quantity)}
      onChange={(value) => value && onChange(Number(value))}
    />
  )
}

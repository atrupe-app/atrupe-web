'use client'

// A marca e a cor do material na venda (Maicol, 31/12/2026): um campo para
// cada, só com o que existe. O material só com cor mostra só a cor. Serve à
// venda direta do material, às escolhas do produto e às do processo.

// React
import { useEffect, useState } from 'react'

// Components
import { SelectBasic } from '@/components/common/form/FormSelect'

export type VariationOption = {
  id: string
  brand?: string
  color?: string
  // Sem preço de venda, aparece e não se escolhe
  disabled?: boolean
}

interface Props {
  name: string
  // O material, na frente de "Marca" e "Cor", quando há mais de um na tela
  prefix?: string
  options: VariationOption[]
  // O id da variação; vazio enquanto falta escolher
  value: string
  onChange: (id: string) => void
  className?: string
}

const distinct = (values: string[]) => Array.from(new Set(values))

export function VariationPicker({
  name,
  prefix,
  options,
  value,
  onChange,
  className,
}: Props) {
  const picked = options.find((option) => option.id === value)
  // A marca já escolhida, enquanto a cor ainda não foi
  const [brand, setBrand] = useState<string | null>(picked?.brand ?? null)
  useEffect(() => {
    if (picked) setBrand(picked.brand ?? '')
  }, [picked])

  const brands = distinct(options.map((option) => option.brand ?? ''))
  const asksBrand = brands.some(Boolean)
  const asksColor = options.some((option) => option.color)
  const ofBrand = asksBrand
    ? options.filter((option) => (option.brand ?? '') === brand)
    : options

  const pickBrand = (next: string) => {
    setBrand(next)
    const same = options.filter(
      (option) => (option.brand ?? '') === next && !option.disabled,
    )
    // A cor que já estava continua, se a marca nova a tem; com uma opção só,
    // não há o que perguntar
    const kept = same.find(
      (option) => picked && (option.color ?? '') === (picked.color ?? ''),
    )
    onChange((kept ?? (same.length === 1 ? same[0] : undefined))?.id ?? '')
  }

  return (
    <>
      {asksBrand && (
        <SelectBasic
          name={`${name}-brand`}
          label={prefix ? `${prefix} · Marca` : 'Marca'}
          requiredMark
          className={className}
          placeholder="Escolha a marca"
          options={brands.map((item) => {
            const usable = options.some(
              (option) => (option.brand ?? '') === item && !option.disabled,
            )
            const label = item || 'Sem marca'
            return {
              value: item || NONE,
              label: usable ? label : `${label} (sem preço de venda)`,
              disabled: !usable,
            }
          })}
          value={brand === null ? '' : brand || NONE}
          onChange={(next) =>
            next && pickBrand(next === NONE ? '' : String(next))
          }
        />
      )}
      {asksColor && (
        <SelectBasic
          name={`${name}-color`}
          label={prefix ? `${prefix} · Cor` : 'Cor'}
          requiredMark
          className={className}
          placeholder={
            asksBrand && brand === null
              ? 'Escolha a marca primeiro'
              : 'Escolha a cor'
          }
          disabled={asksBrand && brand === null}
          options={ofBrand.map((option) => ({
            value: option.id,
            label: option.disabled
              ? `${option.color || 'Sem cor'} (sem preço de venda)`
              : option.color || 'Sem cor',
            disabled: option.disabled,
          }))}
          value={value}
          onChange={(next) => next && onChange(String(next))}
        />
      )}
    </>
  )
}

// A caixa de escolha não aceita valor em branco
const NONE = 'none'

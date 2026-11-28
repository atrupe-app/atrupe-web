'use client'

// A empresa (CNPJ) da conta (LL-1; Maicol, 20, 23 e 28/11/2026). Só aparece
// na conta com duas empresas ou mais: com uma só, tudo é da principal e não
// há o que escolher. Serve de filtro nas listas (com "Todas") e de campo no
// lançamento e na conta bancária (sem "Todas", com a principal de padrão).

import { SelectBasic } from '@/components/common/form/FormSelect'
import { useCompany } from '@/hooks/queries/useCompany'

interface Props {
  name?: string
  value?: string | null
  onChange: (value: string) => void
  // Filtro: acrescenta "Todas"
  withAll?: boolean
  className?: string
}

export function AccountCompanySelect({
  name = 'subCompanyId',
  value,
  onChange,
  withAll = false,
  className = 'w-full sm:w-[220px]',
}: Props) {
  const { data: companies } = useCompany()
  if (!companies || companies.length < 2) return null

  const options = companies.map((company) => ({
    value: company.id,
    label: company.general?.name || 'Empresa',
  }))

  return (
    <SelectBasic
      name={name}
      label="Empresa"
      placeholder="Selecione a empresa"
      className={className}
      options={
        withAll ? [{ value: 'all', label: 'Todas' }, ...options] : options
      }
      value={value || (withAll ? 'all' : undefined)}
      onChange={(next) => onChange(String(next))}
    />
  )
}

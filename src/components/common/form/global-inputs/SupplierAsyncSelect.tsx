'use client'

import { IconUser as User } from '@tabler/icons-react'
import { FormAsyncSelect } from '@/components/common/form/FormAsyncSelect'

const ACTIVE_ONLY = { status: 'ACTIVE' }

interface Props {
  name: string
  label: string
  placeholder?: string
  width?: string
  value?: string
  additionalOnChange?: (value: string) => void
  // O asterisco do campo obrigatório e o (i) ao lado do rótulo
  requiredMark?: boolean
  labelSuffix?: React.ReactNode
  // Os inativos só entram onde se consulta o que passou (filtro de relatório)
  includeInactive?: boolean
  // Vários fornecedores: os nomes ficam dentro da caixa
  isMulti?: boolean
}

/**
 * Componente especializado para seleção de fornecedores
 * Utiliza o componente genérico FormAsyncSelect com configurações específicas para fornecedores
 */
export function SupplierSelector({
  name,
  label,
  width,
  placeholder = 'Selecione um fornecedor',
  additionalOnChange,
  requiredMark,
  labelSuffix,
  includeInactive = false,
  isMulti,
}: Props) {
  return (
    <FormAsyncSelect
      name={name}
      label={label}
      requiredMark={requiredMark}
      labelSuffix={labelSuffix}
      width={width}
      placeholder={placeholder}
      route="/supplier"
      icon={User}
      minChars={1}
      emptyMessage="Nenhum fornecedor encontrado"
      loadingMessage="Buscando fornecedores..."
      additionalOnChange={additionalOnChange}
      isMulti={isMulti}
      // Fornecedor inativo não entra em lançamento novo (relatório do START,
      // 02/12/2026)
      filters={includeInactive ? undefined : ACTIVE_ONLY}
    />
  )
}

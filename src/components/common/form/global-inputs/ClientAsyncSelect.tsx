'use client'

import { IconUser as User } from '@tabler/icons-react'
import { FormAsyncSelect } from '@/components/common/form/FormAsyncSelect'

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
}

/**
 * Componente especializado para seleção de clientes
 * Utiliza o componente genérico FormAsyncSelect com configurações específicas para clientes
 */
export function ClientSelector({
  name,
  label,
  width,
  placeholder = 'Selecione um cliente',
  additionalOnChange,
  requiredMark,
  labelSuffix,
}: Props) {
  return (
    <FormAsyncSelect
      name={name}
      label={label}
      requiredMark={requiredMark}
      labelSuffix={labelSuffix}
      width={width}
      placeholder={placeholder}
      route="/client"
      icon={User}
      minChars={1}
      emptyMessage="Nenhum cliente encontrado"
      loadingMessage="Buscando clientes..."
      additionalOnChange={additionalOnChange}
    />
  )
}

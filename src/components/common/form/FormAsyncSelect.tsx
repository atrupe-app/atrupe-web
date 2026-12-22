'use client'

import { RequiredMark } from '@/components/ui/label'
import type { ReactNode } from 'react'

// Components
import {
  FormMessage,
  FormField,
  FormLabel,
  FormItem,
  FormControl,
} from '@/components/ui/form'

// Icons
import {
  IconChevronDown as ChevronDown,
  IconUser as User,
  type TablerIcon,
} from '@tabler/icons-react'
import { ICON_SIZE } from '@/components/ui/icon'

// Lib
import { cn } from '@/lib/utils'
import { getData } from '@/actions/_cruds'
import AsyncSelect from 'react-select/async'
import { useFormContext } from 'react-hook-form'
import { MenuProps, GroupBase } from 'react-select'

// Tipo genérico para qualquer entidade com id e nome
export interface EntityBase {
  id: string
  name: string
  [key: string]: unknown // Permite propriedades adicionais
}

// Tipo para as opções do select
export interface SelectOption {
  value: string
  label: string
  [key: string]: unknown // Permite dados adicionais
}

// A lista inteira, em ordem alfabética, ao abrir o campo: dá para rolar até
// qualquer item ou digitar para filtrar (Maicol, 11/12/2026). Antes vinham só
// os 5 últimos alterados.
async function fetchAllEntities<T extends EntityBase>(
  route: string,
  mapFunction?: (entity: T) => SelectOption,
  extraFilters?: Record<string, string>,
): Promise<SelectOption[]> {
  const data = await getData({
    route,
    filters: { ...extraFilters },
    perPage: '9999',
  })

  // Função padrão de mapeamento
  const defaultMapper = (entity: T): SelectOption => ({
    value: entity.id,
    label: entity.name,
  })

  // Usar a função de mapeamento personalizada ou a padrão
  const mapper = mapFunction || defaultMapper

  return sortByLabel((data?.data || []).map(mapper))
}

export function sortByLabel(options: SelectOption[]): SelectOption[] {
  return [...options].sort((a, b) =>
    String(a.label ?? '').localeCompare(String(b.label ?? ''), 'pt-BR', {
      sensitivity: 'base',
    }),
  )
}

// TODO: usar tanstack pra cache
// Função genérica para buscar entidades
async function fetchEntities<T extends EntityBase>(
  query: string,
  route: string,
  filterField: string = 'search',
  minChars: number,
  mapFunction?: (entity: T) => SelectOption,
  extraFilters?: Record<string, string>,
): Promise<SelectOption[]> {
  if (query.length < minChars) return []

  const data = await getData({
    route,
    filters: { ...extraFilters, [filterField]: query },
    perPage: '9999',
  })

  // Função padrão de mapeamento
  const defaultMapper = (entity: T): SelectOption => ({
    value: entity.id,
    label: entity.name,
  })

  // Usar a função de mapeamento personalizada ou a padrão
  const mapper = mapFunction || defaultMapper

  return (data?.data || []).map(mapper)
}

const classNames = {
  control: ({ isFocused }: { isFocused: boolean }) =>
    cn(
      'flex h-[var(--campo-h)] items-center w-full text-left rounded border border-gray-300 border-b-gray-600 bg-white px-2.5 py-1 text-[length:var(--campo-texto)] pl-9',
      'focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
      isFocused ? 'ring-1 ring-brand border-brand' : '',
    ),
  valueContainer: () => 'px-0',
  input: () => 'm-0 p-0',
  indicatorSeparator: () => 'hidden',
  menu: (props: MenuProps<SelectOption, false, GroupBase<SelectOption>>) =>
    cn(
      'z-50 overflow-hidden rounded-md border border-gray-200 bg-white shadow-md mt-1 text-sm',
      props.selectProps.menuIsOpen
        ? 'opacity-100 scale-100 animate-in fade-in-0 zoom-in-95'
        : 'opacity-0 scale-95 animate-out fade-out-0 zoom-out-95',
    ),
  // async-select-menu: a marca para rolar a lista sem fechar o menu
  menuList: () => 'async-select-menu p-1',
  option: ({ isFocused }: { isFocused: boolean }) =>
    cn(
      'relative flex w-full cursor-default select-none items-center rounded-sm py-2 pl-8 pr-2',
      isFocused ? 'bg-gray-100 text-gray-900' : '',
    ),
  noOptionsMessage: () => 'text-sm py-1.5 px-2 text-gray-500',
  loadingMessage: () => 'text-sm py-1.5 px-2 text-gray-500',
  placeholder: () => 'text-gray',
}

// Com vários escolhidos, os nomes ficam dentro da caixa, cada um com o seu
// "x", e a caixa cresce com eles (Maicol, 21/12/2026)
const multiClassNames = {
  ...classNames,
  control: ({ isFocused }: { isFocused: boolean }) =>
    cn(
      'flex min-h-[var(--campo-h)] items-center w-full text-left rounded border border-gray-300 border-b-gray-600 bg-white px-2.5 py-1 text-[length:var(--campo-texto)] pl-9',
      isFocused ? 'ring-1 ring-brand border-brand' : '',
    ),
  valueContainer: () => 'flex flex-wrap gap-1 px-0',
  multiValue: () =>
    'inline-flex items-center gap-1 rounded bg-gray-100 pl-2 pr-1 text-sm text-gray-900',
  multiValueRemove: () => 'rounded p-0.5 text-gray-600 hover:bg-gray-200',
}

interface Props<T extends EntityBase = EntityBase> {
  name: string
  label: string
  labelSuffix?: ReactNode
  requiredMark?: boolean
  placeholder?: string
  width?: string
  value?: string
  route: string // Rota da API para buscar os dados
  filterField?: string // Campo usado para filtrar na API (default: 'search')
  icon?: TablerIcon // Ícone personalizado
  minChars?: number // Mínimo de caracteres para iniciar a busca
  mapFunction?: (entity: T) => SelectOption // Função para mapear entidades para opções
  additionalOnChange?: (value: string) => void
  // Filtros fixos da busca (ex.: só os ativos)
  filters?: Record<string, string>
  emptyMessage?: string // Mensagem quando não há resultados
  loadingMessage?: string // Mensagem durante o carregamento
  // Vários escolhidos: o valor do campo é a lista de opções
  isMulti?: boolean
}

export function FormAsyncSelect<T extends EntityBase = EntityBase>({
  name,
  label,
  labelSuffix,
  requiredMark,
  width,
  placeholder,
  route,
  filterField = 'search',
  icon: Icon = User,
  minChars = 1,
  mapFunction,
  emptyMessage = 'Vazio',
  loadingMessage = 'Buscando...',
  additionalOnChange,
  filters,
  isMulti = false,
}: Props<T>) {
  const form = useFormContext()
  const { control } = form

  // Função de carregamento específica para esta instância
  const loadOptions = (query: string) =>
    fetchEntities<T>(query, route, filterField, minChars, mapFunction, filters)

  // Ao abrir: a lista inteira, em ordem alfabética
  const loadDefaultOptions = () =>
    fetchAllEntities<T>(route, mapFunction, filters)

  // Handler para processar mudanças no select
  const handleChange = (selectedOption: SelectOption | null) => {
    // Se tiver um callback adicional, chame-o com o valor selecionado
    if (additionalOnChange && selectedOption) {
      additionalOnChange(selectedOption.value)
    }
  }

  return (
    <FormField
      name={name}
      control={control}
      render={({ field }) => (
        <FormItem className={cn('flex flex-col', width)}>
          {label ? (
            <FormLabel>
              {label}
              {requiredMark ? <RequiredMark /> : null}
              {labelSuffix ? (
                <span className="ml-1 inline-flex align-middle">
                  {labelSuffix}
                </span>
              ) : null}
            </FormLabel>
          ) : null}
          <FormControl>
            <div className="relative">
              <Icon className="size-5 text-gray absolute z-10 left-3.5 top-1/2 -translate-y-1/2" />
              <AsyncSelect
                cacheOptions
                defaultOptions={true}
                loadOptions={(query) =>
                  query.length >= minChars
                    ? loadOptions(query)
                    : loadDefaultOptions()
                }
                noOptionsMessage={({ inputValue }) =>
                  inputValue.length < minChars
                    ? `Digite pelo menos ${minChars} caracteres`
                    : emptyMessage
                }
                loadingMessage={() => loadingMessage}
                placeholder={placeholder}
                classNames={
                  (isMulti ? multiClassNames : classNames) as typeof classNames
                }
                // O tipo do componente fixa "um só"; com vários, o valor é a
                // lista de opções
                isMulti={isMulti as false}
                isClearable={false}
                unstyled
                // O menu sai da área com rolagem da janela (DialogBody), que o
                // cortava embaixo; fica por cima da janela (z-50) e recebe o
                // clique, que o Radix bloqueia fora dela. Rolar a tela por
                // trás fecha o menu, para ele não ficar solto
                menuPortalTarget={
                  typeof document === 'undefined' ? undefined : document.body
                }
                menuPosition="fixed"
                styles={{
                  menuPortal: (base) => ({
                    ...base,
                    zIndex: 60,
                    pointerEvents: 'auto',
                  }),
                }}
                closeMenuOnScroll={(event) =>
                  !(
                    event.target instanceof Element &&
                    event.target.closest('.async-select-menu')
                  )
                }
                components={{
                  DropdownIndicator: () => (
                    <ChevronDown
                      aria-hidden
                      size={ICON_SIZE.md}
                      className="text-gray-700"
                    />
                  ),
                }}
                onChange={(newValue) => {
                  field.onChange(newValue)
                  if (!isMulti) handleChange(newValue as SelectOption | null)
                }}
                value={field.value}
                onBlur={field.onBlur}
                name={field.name}
              />
            </div>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

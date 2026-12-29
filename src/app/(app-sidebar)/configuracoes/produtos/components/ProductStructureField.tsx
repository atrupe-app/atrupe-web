'use client'

// A estrutura do produto (EP-1 a EP-3, área 03, 17/11/2026; back de
// 18/11/2026): a primeira pergunta do cadastro. Ela define os blocos que o
// cadastro abre. Não é o tipo de produto (cartão de visita) nem o setor (o
// setor é da gestão da produção). Pode ser trocada depois: o bloco que some
// fica guardado e volta se a estrutura voltar.

import { useFormContext } from 'react-hook-form'
import {
  IconBox,
  IconCalendarEvent,
  IconFileText,
  IconPrinter,
  IconTruckDelivery,
  type Icon as TablerIcon,
} from '@tabler/icons-react'

import { InfoHint } from '@/components/common/InfoHint'
import { ICON_SIZE } from '@/components/ui/icon'
import { cn } from '@/lib/utils'

import type { NewProductsFormType, ProductStructure } from './schema'

type Option = {
  value: ProductStructure
  label: string
  description: string
  Icon: TablerIcon
}

const OPTIONS: Option[] = [
  {
    value: 'STANDARD',
    label: 'Padrão',
    description: 'Medida, material e serviço. Serviço por hora também.',
    Icon: IconBox,
  },
  {
    value: 'SHEET',
    label: 'Gráfica',
    // Gráfica rápida e offset numa opção só, chamada só de "Gráfica" (Maicol,
    // 25/11/2026, Lista Lite 24/11, item 2): o offset não tinha nada próprio
    // (tiragem, cores e chapas nunca foram feitos) e abria os mesmos blocos
    description: 'Papel, sangria e folhas de acerto: gráfica rápida ou offset.',
    Icon: IconFileText,
  },
  {
    value: 'OFFSET',
    label: 'Offset',
    description: 'Impresso em folha, com tiragem, cores e chapas.',
    Icon: IconPrinter,
  },
  {
    value: 'RENTAL',
    label: 'Locação',
    description: 'Vendido por período, com reserva e dados do ponto.',
    Icon: IconCalendarEvent,
  },
  {
    value: 'OUTSOURCED',
    label: 'Terceirizado',
    description: 'Comprado pronto de um fornecedor e revendido.',
    Icon: IconTruckDelivery,
  },
]

// Na empresa que trabalha com gráfica, a primeira pergunta é como o produto
// é vendido (Maicol, 20/12/2026): havia dois jeitos de criar o produto na
// mesma tela, o de preço único e o de formato, papel e cores. Os tipos
// O impresso chama "Produto de gráfica" e o comum continua "Padrão" (Maicol,
// 20/12/2026, depois de testar "Preço único" e "Papel e cores")
const BY_SALE: Partial<
  Record<ProductStructure, { label: string; description: string }>
> = {
  SHEET: {
    label: 'Produto de gráfica',
    description:
      'Formato, papel e cores, com a tabela de preços de cada combinação.',
  },
}

// No PRO o Produto de gráfica é o impresso da aba Composição (19/12/2026)
const SHEET_BY_COMPOSITION = {
  description:
    'Formato, papel e cores, com a tabela de preços e o custo pela impressora.',
}

const isSheet = (value: ProductStructure) =>
  value === 'SHEET' || value === 'OFFSET'

// O que fica guardado quando a troca esconde um bloco (EP-3). Em JSX para a
// biblioteca de idiomas (IN-7)
function KeptNotice({
  from,
  to,
}: {
  from: ProductStructure
  to: ProductStructure
}) {
  if (from === to) return null
  if (from === 'OUTSOURCED')
    return (
      <p className="text-xs text-gray">
        O fornecedor e o custo do terceirizado ficam guardados. Se o produto
        voltar a ser terceirizado, eles voltam.
      </p>
    )
  if (isSheet(from) && !isSheet(to))
    return (
      <p className="text-xs text-gray">
        A sangria, as folhas de acerto e o papel das variações ficam guardados.
        Se o produto voltar a ser impresso em folha, eles voltam.
      </p>
    )
  if (from === 'RENTAL')
    return (
      <p className="text-xs text-gray">
        Os dias do período e os dados do ponto ficam guardados. Se o produto
        voltar a ser de locação, eles voltam.
      </p>
    )
  return null
}

export function ProductStructureField({
  saved,
  sheetAvailable,
  rentalAvailable,
  offsetAvailable = false,
  printByComposition = false,
}: {
  // No PRO o tipo Gráfica é o impresso da aba Composição (19/12/2026)
  printByComposition?: boolean
  // A estrutura gravada, na edição: avisa o que fica guardado na troca
  saved?: ProductStructure
  // Gráfica e offset abrem a configuração de Papéis do plano
  sheetAvailable: boolean
  // A locação é do LITE em diante, para a empresa que ligou em O que a
  // empresa faz (área 14, 28/11/2026)
  rentalAvailable: boolean
  // A offset é do PRO, para a empresa que ligou a Gráfica offset em O que a
  // empresa faz (28/11/2026)
  offsetAvailable?: boolean
}) {
  const { watch, setValue } = useFormContext<NewProductsFormType>()
  const current = watch('structure') || 'STANDARD'

  const options = OPTIONS.filter(
    (option) =>
      // O offset só aparece para a empresa que ligou a Gráfica offset
      // (28/11/2026) e no produto que já foi gravado como offset
      (option.value !== 'OFFSET' || offsetAvailable || saved === 'OFFSET') &&
      (rentalAvailable || option.value !== 'RENTAL' || saved === 'RENTAL') &&
      (sheetAvailable ||
        (option.value !== 'SHEET' && option.value !== 'OFFSET') ||
        option.value === saved),
  )

  return (
    <fieldset className="w-full space-y-3">
      <legend className="mb-3 flex items-center gap-1.5">
        <span className="type-card-title">Tipo de produto</span>
        <InfoHint title="Tipo de produto">
          {sheetAvailable ? (
            <p>
              Escolha como este produto é vendido: o cadastro abre só os campos
              do tipo. O Padrão tem um valor só, por unidade, m², metro ou hora.
              O Produto de gráfica pede formato, papel e cores, e o preço vem da
              tabela. A Locação pede os dias do período; o Terceirizado pede
              fornecedor e custo.
            </p>
          ) : (
            <p>
              Cada tipo tem a sua estrutura: o cadastro abre só os campos dele.
              A Locação pede os dias do período; o Terceirizado pede fornecedor
              e custo. A maioria dos produtos da comunicação visual é Padrão.
            </p>
          )}
          <p>
            Dá para trocar o tipo quando quiser: o que o tipo antigo tinha fica
            guardado e volta se ele voltar. Os orçamentos já feitos não mudam.
          </p>
        </InfoHint>
      </legend>
      <div
        role="radiogroup"
        aria-label="Tipo de produto"
        className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5"
      >
        {options.map(({ value, label: plain, description: text, Icon }) => {
          const checked = current === value
          const bySale = sheetAvailable ? BY_SALE[value] : undefined
          const label = bySale?.label ?? plain
          const description =
            value === 'SHEET' && printByComposition
              ? SHEET_BY_COMPOSITION.description
              : (bySale?.description ?? text)
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={label}
              aria-describedby={`estrutura-${value}`}
              onClick={() =>
                setValue('structure', value, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              className={cn(
                'flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors',
                'border-gray-200 bg-white hover:bg-gray-50',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                checked && 'border-brand-500 bg-brand-50 hover:bg-brand-50',
              )}
            >
              <span className="flex w-full items-center gap-1.5">
                <Icon
                  aria-hidden
                  size={ICON_SIZE.sm}
                  className={cn(
                    'shrink-0',
                    checked ? 'text-brand-600' : 'text-gray-500',
                  )}
                />
                <span className="text-sm font-medium text-gray-800">
                  {label}
                </span>
              </span>
              <span id={`estrutura-${value}`} className="text-xs text-gray">
                {description}
              </span>
            </button>
          )
        })}
      </div>
      {saved && <KeptNotice from={saved} to={current} />}
    </fieldset>
  )
}

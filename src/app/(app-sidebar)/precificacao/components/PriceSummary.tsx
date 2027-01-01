'use client'

// O resumo de precificação sem os campos (Maicol, 01/01/2027). Preço variável
// ou fixo é da base: máquina, material e mão de obra. O produto e o processo
// vendem pela composição ou por um preço tabelado, então aqui só se vê do
// que o preço é feito (custo, encargos e lucro), no mesmo desenho do quadro
// "Editar precificação".

import { useQuery } from '@tanstack/react-query'

// Components
import { PriceBoard } from './PriceBoard'

// Actions
import { getPricingParameters } from '@/actions/pricing'

interface Props {
  // Em centavos, na mesma medida os dois (por unidade ou do item inteiro)
  cost: number | null
  price: number | null
}

const noop = () => {}

export function PriceSummary({ cost, price }: Props) {
  // A mesma consulta do quadro: os encargos da Precificação
  const { data } = useQuery({
    queryKey: ['pricing-parameters'],
    queryFn: () => getPricingParameters(),
  })

  return (
    <PriceBoard
      summaryOnly
      form={{
        rule: 'FIXED',
        margin: '',
        price: price ? String(price / 100) : '',
      }}
      onChange={noop}
      cost={cost}
      parameters={data?.data || undefined}
      unit=""
      volume=""
      onVolumeChange={noop}
    />
  )
}

'use client'

// As explicações dos campos do patrimônio (Maicol, 18/12/2026): o (i) ao lado
// de cada campo menos óbvio, no cadastro rápido, na edição e nas janelas de
// configuração, custo e venda. Ficam num lugar só para as duas telas do
// cadastro dizerem a mesma coisa.
//
// O texto instrui o que informar e como chegar ao número; não conta como o
// sistema calcula (Maicol, 18/12/2026: a explicação não entrega a regra).

import { InfoHint } from '@/components/common/InfoHint'

export function PhotoHint() {
  return (
    <InfoHint title="Foto do patrimônio">
      <p>
        Ajuda a reconhecer o equipamento na lista e na produção. É opcional.
      </p>
    </InfoHint>
  )
}

export function KindHint() {
  return (
    <InfoHint title="Agrupamento">
      <p>
        Escolha o tipo do bem: máquinas e equipamentos, móveis e utensílios ou
        veículos e frota.
      </p>
      <p>Serve para organizar a lista de patrimônios.</p>
    </InfoHint>
  )
}

export function SectorHint() {
  return (
    <InfoHint title="Setor">
      <p>Escolha o setor da empresa onde o bem é usado.</p>
    </InfoHint>
  )
}

export function AcquisitionDateHint() {
  return (
    <InfoHint title="Data da aquisição">
      <p>Informe quando a empresa comprou o bem.</p>
      <p>Se não souber o dia exato, use uma data aproximada.</p>
    </InfoHint>
  )
}

export function AcquisitionValueHint() {
  return (
    <InfoHint title="Valor da aquisição">
      <p>Informe quanto a empresa pagou pelo bem.</p>
      <p>Se não tiver a nota, use um valor aproximado.</p>
    </InfoHint>
  )
}

export function UsefulLifeHint() {
  return (
    <InfoHint title="Vida útil">
      <p>
        Informe por quantos meses a empresa espera usar o bem antes de trocar.
      </p>
      <p>Se não souber, mantenha os 60 meses e revise depois.</p>
    </InfoHint>
  )
}

export function ResidualHint() {
  return (
    <InfoHint title="Valor residual">
      <p>
        Informe quanto o bem ainda deve valer quando for trocado, em % do valor
        pago.
      </p>
      <p>Se não souber, mantenha os 30% e revise depois.</p>
    </InfoHint>
  )
}

export function DepreciationHint() {
  return (
    <InfoHint title="Depreciação mensal">
      <p>
        Valor calculado pelo sistema com os dados acima. Não precisa preencher.
      </p>
    </InfoHint>
  )
}

export function UnitHint() {
  return (
    <InfoHint title="Unidade">
      <p>Escolha a unidade em que o bem trabalha: hora, m², km ou unidade.</p>
      <p>Exemplo: impressora em m², veículo em km.</p>
    </InfoHint>
  )
}

export function VolumeHint() {
  return (
    <InfoHint title="Volume mensal previsto">
      <p>
        Informe quanto o bem costuma produzir num mês normal, na unidade
        escolhida. Use a média real, não a capacidade máxima.
      </p>
      <p>
        Não precisa ser exato: comece com um número aproximado e corrija depois,
        comparando com o que foi produzido de verdade.
      </p>
    </InfoHint>
  )
}

export function GroupHint() {
  return (
    <InfoHint title="Grupo de bens equivalentes">
      <p>
        Use quando a empresa tem bens iguais, como duas impressoras do mesmo
        modelo ou as motos da entrega: escolha o grupo deste bem.
      </p>
      <p>Se o bem é único, deixe sem grupo.</p>
    </InfoHint>
  )
}

export function InconsistencyHint() {
  return (
    <InfoHint title="Inconsistência">
      <p>
        Falta alguma informação neste cadastro. Confira se estão preenchidos:
      </p>
      <ul className="list-disc space-y-1 pl-4">
        <li>a vida útil;</li>
        <li>o valor residual, abaixo de 100%;</li>
        <li>
          o volume mensal previsto, se o detalhe de custos estiver ligado;
        </li>
        <li>o tempo por unidade, nas configurações produtivas.</li>
      </ul>
    </InfoHint>
  )
}

export function SetupAbbreviationHint() {
  return (
    <InfoHint title="Abreviatura">
      <p>
        Um nome curto da configuração, que aparece junto do nome na lista.
        Exemplo: 4pas.
      </p>
    </InfoHint>
  )
}

export function SetupTimeHint() {
  return (
    <InfoHint title="Tempo por unidade">
      <p>
        Informe quanto tempo a máquina leva, em média, para produzir uma unidade
        nesta configuração.
      </p>
      <p>Um número aproximado serve para começar; dá para corrigir depois.</p>
    </InfoHint>
  )
}

export function SetupVolumeHint() {
  return (
    <InfoHint title="Volume mensal previsto">
      <p>
        Informe quanto a máquina costuma produzir por mês nesta configuração.
        Use a média real, não a capacidade máxima.
      </p>
      <p>
        Não precisa ser exato: comece com um número aproximado e corrija depois.
      </p>
    </InfoHint>
  )
}

export function CostNatureHint() {
  return (
    <InfoHint title="Natureza">
      <p>
        Escolha a natureza do plano de contas em que esse gasto costuma ser
        lançado no financeiro.
      </p>
    </InfoHint>
  )
}

export function CostYieldHint({ fixed }: { fixed: boolean }) {
  return fixed ? (
    <InfoHint title="A cada quantos meses">
      <p>Informe de quantos em quantos meses esse custo se repete.</p>
      <p>Exemplo: um seguro pago uma vez por ano, 12.</p>
    </InfoHint>
  ) : (
    <InfoHint title="Rendimento">
      <p>Informe quanto o valor rende, na unidade do bem.</p>
      <p>Exemplo: um galão de tinta que imprime 100 m², 100.</p>
    </InfoHint>
  )
}

export function CostAccountHint() {
  return (
    <InfoHint title="Categoria">
      <p>
        Escolha a categoria do financeiro em que esse gasto costuma ser lançado.
      </p>
    </InfoHint>
  )
}

export function SaleAccountHint() {
  return (
    <InfoHint title="Conta do plano de contas">
      <p>
        Escolha a conta de receita em que a venda do bem será lançada no
        financeiro.
      </p>
    </InfoHint>
  )
}

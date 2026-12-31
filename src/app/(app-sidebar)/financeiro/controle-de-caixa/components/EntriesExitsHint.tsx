'use client'

// O que "Entradas" e "Saídas" do caixa somam (Maicol, 31/12/2026): os dois
// números não batem com o "Recebido" e o "Pago" do Fluxo financeiro, e a tela
// não dizia por quê. A explicação fica no (i), ao lado do título.

import { InfoHint } from '@/components/common/InfoHint'

export function EntriesExitsHint() {
  return (
    <InfoHint title="O que entra em Entradas e Saídas">
      <p>
        Somam tudo o que mexeu no saldo da conta: recebimentos, pagamentos,
        transferências entre contas, estornos e ajustes.
      </p>
      <p>
        Por isso podem ser diferentes do Recebido e do Pago do Fluxo financeiro,
        que contam só as contas a receber e a pagar.
      </p>
    </InfoHint>
  )
}

// O valor de uma parcela do financeiro (Maicol, 31/12/2026): o acréscimo
// faz parte dele. A venda de R$ 1.000 com R$ 50 de acréscimo é de R$ 1.050,
// e é esse o valor que as listas mostram e que a baixa recebe.
//
// O servidor manda o valor e o acréscimo separados, e em dois formatos: as
// listas mandam `value` e `paidValue`; os detalhes do título mandam `amount`
// e `paidAmount`. Em centavos.

type InstallmentValues = {
  value?: number | null
  amount?: number | null
  additionalFee?: number | null
  paidValue?: number | null
  paidAmount?: number | null
}

/** O valor da parcela, com o acréscimo. */
export const installmentTotal = (installment?: InstallmentValues | null) =>
  (installment?.value || installment?.amount || 0) +
  (installment?.additionalFee || 0)

/** O que já foi recebido ou pago da parcela. */
export const installmentPaid = (installment?: InstallmentValues | null) =>
  installment?.paidValue || installment?.paidAmount || 0

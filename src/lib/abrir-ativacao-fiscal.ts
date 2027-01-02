/**
 * O pedido de abrir o formulário de ativação da Nota Fiscal assim que o painel
 * carregar. Quem pede é a aba Nota Fiscal da empresa; quem atende é a faixa do
 * painel (FiscalOnboardingBanner).
 *
 * O formulário não abre na própria janela da empresa porque a ativação grava
 * razão social, CNPJ, CNAE, inscrições e endereço: o "Salvar" daquela janela,
 * aberta com os dados de antes, desfaria isso.
 *
 * Fica na aba do navegador (sessionStorage): some quando ela fecha.
 */
const CHAVE = 'abrir-ativacao-fiscal'

export function pedirAtivacaoFiscal() {
  try {
    sessionStorage.setItem(CHAVE, 'true')
  } catch {
    // Sem armazenamento, a faixa do painel continua a um clique
  }
}

/** Diz se há um pedido e já o retira, para abrir uma vez só. */
export function atenderPedidoDeAtivacaoFiscal(): boolean {
  try {
    const pedido = sessionStorage.getItem(CHAVE) === 'true'
    if (pedido) sessionStorage.removeItem(CHAVE)
    return pedido
  } catch {
    return false
  }
}

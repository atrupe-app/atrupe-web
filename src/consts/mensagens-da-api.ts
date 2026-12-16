/**
 * As mensagens que a API devolve e a tela mostra como vieram. Ficam aqui para
 * a biblioteca de idiomas ter a tradução delas (es, en) desde já: hoje a API
 * responde em português, e quando ela passar a devolver o código do erro, ou
 * o idioma do usuário chegar a ela, a tradução já existe (ver LIGACAO.md,
 * "Textos que vêm da API"). Mensagem nova ou alterada na API entra aqui
 * também, com o mesmo texto.
 *
 * `{permissao}` e `{permissoes}` são o nome da permissão na tela de Cargos.
 */
export const MENSAGENS_DA_API: { message: string }[] = [
  // O acabamento acrescentado ao item (15/12/2026); `{produto}` é o nome dele
  { message: 'Escolha a variação de {produto}' },
  { message: 'Variação não encontrada neste produto' },
  { message: 'Variação não encontrada' },
  // A tabela de preço por quantidade e a regra da gráfica (15/12/2026)
  { message: 'Esta variação está sem preço e não fica à venda' },
  { message: 'A mesma variação veio duas vezes' },
  { message: 'Com variações, a tabela é de cada variação' },
  { message: 'Identificador inválido.' },
  { message: 'Usuário não encontrado.' },
  { message: 'Produto não encontrado.' },
  { message: 'Importação não encontrada.' },
  { message: 'Arquivo não encontrado. Envie o arquivo de novo.' },
  { message: 'Cliente não encontrado.' },
  { message: 'Orçamento não encontrado.' },
  { message: 'Já existe uma série de venda com este código.' },
  { message: 'Empresa não identificada.' },
  { message: 'Tipo de data inválido. Use vencimento ou pagamento.' },
  { message: 'Solicitação de ativação fiscal não encontrada.' },
  { message: 'Empresa não encontrada.' },
  { message: 'Plano não encontrado.' },
  { message: 'Fornecedor não encontrado.' },
  { message: 'A empresa não tem forma de pagamento cadastrada.' },
  { message: 'Não foi possível atualizar a etapa de produção.' },
  { message: 'Agendamento de entrega não encontrado.' },
  {
    message:
      'Não foi possível atualizar o agendamento de entrega e a situação da ordem.',
  },
  { message: 'Não foi possível concluir o agendamento de entrega.' },
  { message: 'Não foi possível criar a série de venda.' },
  { message: 'Não foi possível carregar as séries de venda.' },
  { message: 'Série de venda não encontrada.' },
  { message: 'Não foi possível atualizar a série de venda.' },
  { message: 'Não foi possível processar o documento dos termos.' },
  { message: 'Contrato não encontrado.' },
  { message: 'Não foi possível registrar o aceite do contrato.' },
  { message: 'Já existe um contrato com esta versão.' },
  { message: 'Este usuário ainda não aceitou nenhum contrato.' },
  { message: 'Não foi possível carregar o contrato aceito.' },
  { message: 'Não foi possível carregar os cargos.' },
  { message: 'Não foi possível atualizar o cargo.' },
  { message: 'Padrões de limite de crédito não encontrados.' },
  { message: 'Modelo não encontrado.' },
  { message: 'Já existe uma folha com este nome para alguns colaboradores.' },
  { message: 'Empresa inválida.' },
  { message: 'Já existe uma folha com esta referência.' },
  { message: 'Colaborador inválido.' },
  { message: 'Despesa fixa não encontrada.' },
  { message: 'Não foi possível carregar o fluxo financeiro.' },
  { message: 'Não foi possível carregar as contas bancárias.' },
  { message: 'Não foi possível atualizar a conta bancária.' },
  { message: 'Informe o tipo.' },
  { message: 'Tipo inválido.' },
  { message: 'Não foi possível carregar a condição de pagamento.' },
  { message: 'Não foi possível excluir a forma de pagamento.' },
  { message: 'Não foi possível importar os produtos.' },
  { message: 'Não foi possível carregar os fornecedores.' },
  { message: 'Arquivo não encontrado.' },
  { message: 'Tipo de importação inválido.' },
  { message: 'A importação precisa ser validada antes de processar.' },
  { message: 'Não autorizado.' },
  { message: 'Não foi possível carregar os vendedores.' },
  {
    message:
      'Este orçamento é de outro vendedor. Para abrir, seu cargo precisa da permissão "Vendas › Vendas de outros Vendedores" (Visualiza). Quem administra a conta libera em Configurações › Empresa e sistema › Colaboradores e usuários › Cargos.',
  },
  {
    message:
      'Este orçamento é de outro vendedor. Para alterar, seu cargo precisa da permissão "Vendas › Vendas de outros Vendedores" (Edita). Quem administra a conta libera em Configurações › Empresa e sistema › Colaboradores e usuários › Cargos.',
  },
  {
    message:
      'Você só pode criar orçamento no seu nome. Para criar no nome de outro vendedor, seu cargo precisa da permissão "Vendas › Vendas de outros Vendedores" (Edita). Quem administra a conta libera em Configurações › Empresa e sistema › Colaboradores e usuários › Cargos.',
  },
  {
    message:
      'Você não está no Perfil de vendedor, por isso seu nome não aparece na lista. Para criar orçamento, quem administra a conta inclui você em Configurações › Vendas › Perfil de vendedor. Para criar no nome de outro vendedor, seu cargo precisa da permissão "Vendas › Vendas de outros Vendedores" (Edita).',
  },
  { message: 'Você não tem permissão para esta ação.' },
  {
    message:
      'Seu usuário está sem cargo, e por isso sem permissões. Quem administra a conta define o cargo em Configurações › Empresa e sistema › Colaboradores e usuários.',
  },
  {
    message:
      'Seu cargo não tem a permissão {permissao}. Quem administra a conta libera em Configurações › Empresa e sistema › Colaboradores e usuários › Cargos.',
  },
  {
    message:
      'Seu cargo não tem nenhuma destas permissões: {permissoes}. Quem administra a conta libera em Configurações › Empresa e sistema › Colaboradores e usuários › Cargos.',
  },
]

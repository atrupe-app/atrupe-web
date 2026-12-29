// A composição do LITE (as etapas de cobrança: "Adicionar outra unidade de
// venda" no cadastro do produto) está OCULTA em todo o sistema, por decisão do
// Maicol em 20/12/2026: os complementos fazem o mesmo papel e a composição
// confundia. É um teste: nada foi apagado.
//
// O que continua valendo com o botão oculto:
// - o produto que já tem mais de uma unidade de venda mostra todas, edita e
//   vende como antes;
// - só não se acrescenta unidade de venda nova.
//
// Para voltar: troque para true.
//
// Se a decisão for abandonar de vez, o que sai junto (para não ficar lixo):
// - este arquivo e o uso dele em produtos/components/NewProduct.tsx (o botão
//   e a função handleAppendProductItems);
// - a regra das etapas de cobrança na área 9 §4.16 do OpenSpec (26/11/2026),
//   que precisa ser reescrita em cima dos complementos;
// - a conversão das unidades de venda em etapas na subida para o PRO
//   (flow-conversion, no servidor), depois de conferir que nenhum cliente
//   ainda tem produto com mais de uma unidade de venda.
export const SHOW_CHARGE_STAGES = false

// O "+" da Agenda de entrega ("Também passa por": acrescentar um setor livre
// ao pedido já aprovado) está OCULTO por decisão do Maicol em 21/12/2026: o
// pedido passa pelos setores que estão no produto e nos complementos dele,
// e por mais nenhum. Nada foi apagado; o ícone livre que algum pedido já
// tem continua aparecendo e pode ser retirado.
//
// Para voltar: troque para true.
//
// Se a decisão for abandonar de vez, o que sai junto:
// - agenda-de-entrega/components/DeliveryScheduleTable/Stages/AddStage.tsx
//   e o uso dele em DeliveryScheduleData.tsx;
// - a rota POST /sale/production-stage/schedule/:scheduleId/stage no
//   servidor, e o "Tirar do pedido" do ícone livre (StageStatus.tsx);
// - o trecho do ícone livre na área 9 §4.16 do OpenSpec (26/11/2026).
export const SHOW_FREE_STAGE = false

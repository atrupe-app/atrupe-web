# Caixa de aviso da versão nova: sugestão de tópicos (07/12/2026)

Sugestão do Maicol para os cartões da caixa "O Atrupe evoluiu", que o administrador de uma empresa START na versão antiga vê ao entrar. Os cartões são o cadastro da novidade em **Super Admin › Sistema › Novidades**: não há mudança de código aqui.

O aceite e a gravação do contrato ficam com o Bruno (ver o fim deste arquivo).

## Por que trocar

Os tópicos foram conferidos em 07/12/2026 com duas contas START, uma na versão antiga (app.atrupe.com.br) e uma na nova (beta.atrupe.com.br).

| Tópico de hoje | Problema |
|---|---|
| Sete relatórios | A versão antiga já tem os sete. |
| Importação por planilha | A versão antiga já tem as mesmas seis importações. |
| Agenda de entrega: "o que falta faturar" | Faturar na entrega é do LITE. No START a agenda tem Entrega e Finalizados. |
| Assistente IA, ajuda em cada tela e Academy | A Academy já existe na versão antiga. O assistente não apareceu na conta START do beta em 07/12; o motivo não foi apurado. |

Faltavam o novo design com a cor da marca, a sugestão de categoria no financeiro, os arquivos na O.S. e a comissão.

## Tópicos sugeridos

Oito cartões, para fechar a grade de duas colunas.

| # | Tipo | Título (até 80) | Texto |
|---|---|---|---|
| 1 | Novo | Novo visual, com a cor da sua marca | Telas mais limpas, tema claro ou escuro, e a cor e o logotipo da sua empresa no sistema e nas propostas |
| 2 | Novo | Painel de entrada com meta de vendas | Ao entrar, você vê o que recebeu, o que vence, as entregas do dia e quanto falta para a meta do mês |
| 3 | Novo | Agenda de entrega | O que entregar hoje, na semana e o que está atrasado, numa tela só |
| 4 | Novo | Terceirizado no orçamento | O serviço do fornecedor entra na venda com preço sugerido e já gera a conta a pagar |
| 5 | Novo | Financeiro que sugere a categoria | Ao lançar uma despesa ou receita, a categoria já vem sugerida pelo que a sua empresa costuma usar |
| 6 | Novo | Arquivos na ordem de serviço | A arte e os arquivos do trabalho ficam guardados na própria O.S., com 1 GB incluído |
| 7 | Melhoria | Comissão do seu jeito | Calcule pelo valor vendido ou pelo valor recebido, e veja a conversão por vendedor e por origem de contato |
| 8 | Novo | Novos planos: Lite, Pro, Elite e Full | Sua empresa evolui dentro do mesmo sistema: nada se perde, só entram mais recursos |

O título ("O Atrupe evoluiu.") e o resumo do cabeçalho ficam como estão.

Se o assistente de IA estiver ligado para o START na versão nova, ele pode entrar no lugar do cartão 7 ou como nono cartão.

## O aceite (com o Bruno)

Pedido do Maicol: ao aceitar, o contrato daquela conta fica na versão 1.2.

Como conferir: aceitar com uma conta de teste e abrir **Configurações › Empresa e sistema › Assinatura**. O bloco "Contrato" (rota `/contract/accepted`) tem de mostrar a versão 1.2, a data e quem aceitou.

Do lado das telas, o aceite envia só `POST /release-notes/:id/accept`; quem grava o contrato na conta é o servidor. Isso não foi testado aqui.

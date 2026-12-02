# Revisão do PRO — 28/10/2026

Conta **admin.e2e-pro@teste.atrupe.com.br** (empresa "[TESTE] Comunicação Visual Pro (e2e)", plano PRO), API de dev (`dev.atrupe.com.br`), front local da branch `correcoes-homolog-2026-10-22`. Tudo foi cadastrado **pela tela**, com Playwright, para testar os formulários junto. Onde a tela não deixou corrigir um valor, a correção foi pela API e está marcada.

## 1. Base cadastrada para a revisão

Ordem do PRO: folha → despesas → patrimônios → distribuição → precificação → materiais → processos → composição → orçamento.

| Área | O que ficou cadastrado |
|---|---|
| Colaboradores | Ricardo Alves e Fernanda Costa (Impressão, Impressor, CLT, R$ 2.800 e R$ 2.400), Marcos Lima (CNC, Operador CNC, CLT, R$ 3.200), Paulo Souza (Instalação, Instalador, MEI, R$ 3.500) |
| Mão de obra | Carga: Ricardo 160 h, Fernanda 140 h, Marcos 150 h, Paulo 120 h. Custo do setor: Impressão R$ 7.765,34 (R$ 25,88/h), CNC R$ 4.778,66 (R$ 31,86/h), Instalação R$ 3.500,00 (R$ 29,17/h) |
| Despesas administrativas | As 14 contas no critério manual, somando **R$ 8.020,00/mês** (aluguel R$ 3.500, energia R$ 1.200, contabilidade R$ 650, marketing R$ 500…) |
| Patrimônios | Impressora Roland VG3-640 (R$ 95.000, 1.200 m²/mês), Laminadora a frio 1,6 m (R$ 9.000), Plotter de recorte Summa (R$ 18.000), Router CNC 1325 (R$ 120.000), Fiat Fiorino da instalação (R$ 75.000, 2021: já depreciada, "Revisão necessária") |
| Configurações produtivas | Roland 4 passes (3 min/m², 700 m²/mês) e 8 passes (6 min/m², 500 m²/mês); Laminação; Recorte de vinil; Corte de chapas; Deslocamento |
| Custos dos bens | Manutenção preventiva, cabeça de impressão, tinta (R$ 1.800 rende 600 m²), lâminas (R$ 120 rendem 40 h), fresas (R$ 450 rendem 150 h), spindle, combustível (R$ 1.100 rendem 2.200 km), seguro e IPVA. **Os rendimentos dos quatro custos variáveis foram corrigidos pela API** (ver achado 2) |
| Distribuição | Administrativo: Impressão 50 %, CNC 30 %, Instalação 20 %. Custo total: Impressão R$ 13.198,67, CNC R$ 8.584,66, Instalação R$ 5.104,00 |
| Precificação | Tributação 6 %, comissão 3 %, custo financeiro 2 %, margem 25 % → markup 1,56. Preço sugerido aplicado em mão de obra (3 setores), máquinas (6 configurações) e materiais (9) |
| Materiais | Lona frontlight 440 g, Vinil adesivo branco brilho, Filme de laminação brilho, Chapa PVC 3 mm, ACM 3 mm branco, Ilhós, Bastão de madeira, Fita dupla face VHB, Parafuso com bucha (subcategorias corrigidas pela API, ver achado 5) |
| Processos | Impressão digital 4 passes (máquina + mão de obra, mínimo de 10 min), Laminação brilho, Acabamento de banner (ilhós por perímetro, bastão por largura), Recorte de vinil, Corte CNC de chapas, Instalação de placas e fachadas (2 pessoas, fita por perímetro, 30 km de Fiorino) |
| Produtos compostos e liberados | Banner, Lona Impressa com Bainha e Ilhós, Adesivo Brilho Impresso, Adesivo Recorte, Painel ACM |
| Orçamento | **#1-T1 — Clínica Sorriso**, "Comunicação visual da recepção", em digitação: Banner 2 × 1 m, 4 adesivos 1 × 0,5 m e Painel ACM 3 × 1 m, total R$ 1.600,00. Resultado previsto: custo R$ 675,62, resultado R$ 828,38 (51,8 %) |

Base de custos › Resumo: **R$ 27.824,83/mês** = despesas R$ 8.020,00 + mão de obra R$ 16.044,00 + custos dos bens R$ 937,50 + depreciação (sem a Fiorino, já depreciada).

## 2. Achados

### Corrigido no front nesta revisão

1. **Editar colaborador não salvava** (`8a4f40e0`). O colaborador nasce sem endereço, a edição exigia CEP válido e o "Salvar" não fazia nada; o erro aparecia só no rodapé do formulário. Sem isso, não dava para informar salário e contratação, e a mão de obra do PRO ficava zerada. **No homolog continua quebrado até o front ser publicado.**

### Para corrigir no front (a decidir)

2. ~~**Custos e configurações do patrimônio não se editam nem se excluem pela tela.**~~ **Resolvido em 28/10** (`249896c6`), na janela única do patrimônio. A API tem as rotas (`PATCH/DELETE /asset/:id/cost/:costId` e `/setup/:setupId`). Quem errar o rendimento da tinta (R$ 1.800 "a cada 1 m²" vira R$ 2.160.000/mês) não tem como consertar.
3. ~~**Precificação › Materiais não tem "Aplicar preço sugerido" em lote**~~ **Resolvido em 28/10** (`b06db062`, depende do patch 18 do backend).; Mão de obra e Máquinas têm. Precificar material é um a um.
4. ~~**Tempo fracionado aparece mal formatado:**~~ **Resolvido em 28/10** ("1,5 min"). 1,5 min por m² vira "00:1.5 por m²" na configuração do bem.
5. **Material novo nasce no setor "Administração".** O esperado é o Almoxarifado ou o setor produtivo. As subcategorias são poucas (Lonas, Vinis, Chapas, Perfis, Tintas, Acabamentos, Brindes): ilhós, fita e parafuso só cabem em "Acabamentos".
6. ~~**Distribuição lista Administração e Comercial entre os setores produtivos.**~~ **Decidido em 28/10: são administrativos.** Causa: o cadastro de empresa não grava a natureza, que nasce produtiva; vale para toda empresa criada desde 12/10. Patch 19 do backend, com migração que acerta as existentes. No cadastro esses setores estão como administrativos, mas com natureza "produtiva" (dado da empresa de teste; conferir se o seed de empresa nova faz o mesmo).
7. **Produto composto "Em edição" entra no orçamento como produto simples, sem aviso.** A API recusa a composição ("Este produto não está liberado para venda") e a tela segue com o preço de catálogo, sem custo. O vendedor não percebe; a tela de composição também não lembra de liberar.
8. ~~**Detalhamento do item com ponto decimal:**~~ **Resolvido em 28/10** (`b06db062`): padrão "4 un · 1 × 0,5 m" no orçamento, na OS e no PDF, registrado em `design.md` §7. "1x0.5" em vez de "1 × 0,5".
9. ~~**Tela de produtos chama um recurso da nota fiscal**~~ **Chamada corrigida em 28/10** (`b06db062`). Decisão do Maicol: cada produto tem a sua configuração fiscal, e isso é recurso do START (IP-24); falta decidir como (ver §4). numa empresa sem o módulo; a API recusa ("O recurso Nota Fiscal é um módulo contratado à parte"). Não aparece para o usuário, mas é chamada à toa.
10. **Relatório de produtos dá erro de hidratação no modo de desenvolvimento**, ligado ao botão de impressão no cabeçalho (sem ele, o erro some; trocar o botão pelo "Exportar" dos outros relatórios não resolveu). A tela aparece normal; investigar antes de confiar no PDF e no Excel desse relatório.
11. ~~**Editar colaborador não mostra aviso de sucesso**~~ **Resolvido em 28/10** (`b06db062`). (a janela só fecha).
12. ~~**Resumo da precificação mostrava "Máquinas 3 · com preço 0 · pendentes 0"** antes das configurações produtivas: contava os grupos de veículos (Caminhões, Carros, Motos) sem custo. O contador não bate com a lista. **Resolvido em 28/10** (`b06db062`): a API já mandava "sem custo" e a tela descartava; o cartão mostra a linha "Sem custo".

### Para o Bruno (backend)

13. **[Corrigido pelo Bruno em 29/10/2026, `e798e218`: a composição usa as peças da linha, como a simulação da tela, inclusive na edição.]** **A composição do item ignora a quantidade das linhas de medida.** Quatro adesivos de 1 × 0,5 m (2 m²) saíram com o custo de uma peça: 0,54 m² de vinil, R$ 19,90 e "90,1 % de margem"; o certo é R$ 56,88 (a simulação do produto acerta). Em `quotation-items.service.ts`, `compositionFor` monta a medida com `data.quantity` (a quantidade do produto, 1) e só a largura e a altura de `items[0]`; a quantidade de cada linha de medida (`items[].quantity`) fica de fora, e linhas com medidas diferentes também. O resultado previsto e a margem do orçamento ficam errados sempre que o vendedor usa a quantidade dentro da medida.
14. **[Resolvido: o patch 11 está no homolog desde 28/10.]** **`/sale/follow-up/*` ainda não existe no homolog** (patch 11): o front chama o resumo e as configurações em todas as telas e recebe 404. Esperado até aplicar o patch.

### Dado de teste sobrando

15. Cinco processos inativos "E2E Ilhós …" de testes automatizados antigos na conta e2e-pro.

## 3. O que fica para a revisão do Maicol

- Conferir as telas com a base acima: Base de custos (Resumo, Mão de obra, Patrimônios, Distribuição, Por setor, Comparativo), Precificação (todas as abas), Processos, composição dos cinco produtos e o resultado do orçamento #1-T1.
- Decidir os achados 2 a 12 (o que corrigir agora) e mandar o 13 ao Bruno no próximo pacote.
- A composição deve usar a quantidade mínima do produto como mínimo da linha de material quando a linha não tiver mínimo (decisão de 27/10, ainda não construída).

## 4. Em aberto depois de 28/10

- **Achado 7, o produto composto "Em edição".** Proposta do Maicol: o produto já vem do START sendo produto; o PRO acrescenta a composição e a base de custos, e falta um jeito de confirmar que a composição está completa e correta para o custo dela valer. Proposta em discussão (ver a conversa de 28/10); muda o IP-14.
- **Achado 9, dados fiscais no START.** Hoje a aba fiscal do produto exige o módulo de Nota Fiscal (front e backend, `@RequiresFeature('nota_fiscal')` em `fiscal/product`) e a permissão `nota_fiscal:config`. **Decidido em 29/10 (IP-24 revisto no backlog):** a emissão usa a configuração genérica da empresa e a do produto quando existir (já é assim); **a aba do produto abre só com o módulo fiscal contratado**, como está. Encerrado.
- **Achado 5, setor e subcategorias do material.** Sem resposta ainda.
- **Achado 10, relatório de produtos.** Investigar.

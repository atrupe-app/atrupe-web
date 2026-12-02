## Context

Plano completo, simulação e laboratório em `references/whitelabel/index.html`
(fora do Git). Este arquivo guarda só as decisões que a implementação precisa.

## Decisions

- **Gravar só as entradas, não os tons.** O tema gravado é
  `{ engine, brand, accent, background }`. Os tons são função determinística
  dessas entradas e da versão do motor; `engine: 1` garante que uma melhoria
  futura não mude a cor de quem já configurou (a versão nova só vale ao salvar
  de novo).
- **Três travas de contraste (WCAG 2 AA, 4,5:1 para texto).** (1) Botão: o 500
  é a cor da marca; se o branco não passa, escurece quando a perda é pequena e,
  quando seria grande (amarelo, limão), mantém a cor e troca o texto do botão
  para escuro. (2) `text-brand-700` sobre `bg-brand-50` e o 600 no branco ≥ 4,5:1.
  (3) Escuro: a primária iluminada ≥ 4,5:1 com a tinta do botão e ≥ 3:1 contra o
  cartão. APCA fica fora: não é norma e a biblioteca de referência tem licença
  restrita.
- **Aplicação no servidor.** O layout raiz, que já chama `auth()`, escreve o
  `<style>`; o tema chega com a página, sem piscar o laranja. O hex é validado
  por regex antes de virar CSS, nunca texto livre.
- **Fundos em CSS puro** (`radial-gradient`): sem imagem, sem JavaScript, sem
  canvas. Quatro tipos: `marca` (padrão, é a receita de hoje), `solido`, `malha`,
  `padrao`.
- **Cores de significado nunca mudam.** Marca parecida com sucesso ou alerta
  (ΔE < 25) só gera aviso na pré-visualização.
- **Licenças:** só bibliotecas que permitem uso comercial sem pagamento
  (Apache-2.0, MIT). A extração de cor do logo é código próprio, sem biblioteca. Descartadas `trianglify` (GPL-3) e `apca-w3` (licença
  restrita).

## Interações com outras mudanças

- `cores-e-contraste` converte os tokens para canais `r g b` (task 1.1). O motor
  deve emitir no formato que estiver vigente; o formato é uma única função de
  saída em `src/lib/theme/`, para a troca ser de um lugar só.
- `tema-claro-escuro` define os valores escuros que o motor gera por empresa.

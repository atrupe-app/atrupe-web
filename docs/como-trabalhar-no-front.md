# Como trabalhar no front do Atrupe

Guia de entrada para quem vai mexer no código das telas. Escrito em 28/10/2026, quando começou a revisão do PRO e do ELITE; atualizado em 25/11/2026 para a rodada de ajustes de layout com o Maycon.

## 1. O repositório

O código do front está em `Atrupe-Sistemas/atrupe-front` (Next.js 14, React Query, React Hook Form, Zod, Tailwind, Radix). As regras de negócio ficam num repositório interno (`atrupe-regras`); **você não precisa dele**. O que serve para a rodada de layout está copiado em **`docs/maycon/`**: a lista da rodada (`maycon-2026-11-24.md`), os padrões de tela (`design.md`), as telas prontas para o visual (`telas-para-o-visual.md`) e a base da conta e2e-pro (`revisao-pro-2026-10-28.md`).

Existe também o repositório do Bruno (`BrunoSantanaDeveloper/atrupe-web`), que é o que vai para o homolog e a produção. **Nunca envie nada para lá.** O Bruno traz o nosso trabalho por merge. No clone, ele aparece como o remoto `upstream`, com o envio desligado.

## 2. Instalar e rodar

Precisa do Node 22 (o `package.json` pede 22.x) e do acesso ao repositório (o Maicol convida pelo GitHub).

```bash
git clone https://github.com/Atrupe-Sistemas/atrupe-front.git
cd atrupe-front
git checkout maycon-2026-11-25

npm install
cp .env.example .env.local
```

No `.env.local`:

- `API_URL=https://dev.atrupe.com.br` (a API de desenvolvimento, a mesma do homolog);
- `AUTH_SECRET`: gere o seu com `openssl rand -base64 32`;
- descomente `NEXT_PUBLIC_DEMO_DATA=on` e `NEXT_PUBLIC_REVIEW_MARKS=on`. Algumas telas novas ainda usam dados de exemplo, e as marcas mostram o que está em revisão. Detalhe no README, em "Telas em implantação".

```bash
npm run dev    # http://localhost:3000
```

A primeira abertura de cada tela demora uns 15 segundos no modo de desenvolvimento. Depois fica rápido.

**`.env.local` nunca vai para o Git.** Senhas e chaves chegam por um canal privado, nunca por chat nem em commit.

## 3. Contas de teste

O Maicol manda o e-mail e a senha por um canal privado.

- **`admin.e2e-pro@teste.atrupe.com.br`** tem a base que o Maicol montou para a revisão do PRO: colaboradores, despesas, patrimônios, processos, cinco produtos compostos e o orçamento #1-T1 da Clínica Sorriso. O que tem lá está descrito em `docs/maycon/revisao-pro-2026-10-28.md`. **Use essa conta.** A e2e-full não tem o #1-T1 nem a Letra Caixa com custo. **Não apague nem altere essa base.** Se precisar criar um dado para testar, ponha `[Maycon]` no começo do nome.
- **Nunca use "gerar senha"** do painel numa conta `e2e`: ela é dos testes automáticos, e a senha nova derruba a CI.

## 4. Como o trabalho se divide

O Maicol revisa **tela a tela**: primeiro a lógica e a organização, depois o visual. Para não mexer os dois na mesma tela ao mesmo tempo:

1. O Maicol revisa a organização da tela (o que vem antes, o que é aba, o que é consulta) e a põe em `docs/maycon/telas-para-o-visual.md`.
2. Você trabalha o visual dessa tela.
3. Se no visual aparecer algo de organização ou de regra, escreva a dúvida como comentário no pull request ou mande ao Maicol. Não mude a regra pelo visual.

**Componentes compartilhados** (`src/components/ui/`, `src/components/common/`) aparecem no sistema inteiro. Uma mudança ali muda todas as telas. Combine antes e teste em mais de uma tela.

## 5. Branch, commit e pull request

**Rodada de 24/11/2026: ajustes de layout.** O ponto de partida é a branch **`maycon-2026-11-25`** (a `maycon-2026-11-24` ficou para trás). Ela tem o sistema como o Bruno vai ter depois dos próximos pacotes: o `dev` dele de 24/11, mais o pacote de 25/11 (front 109 a 122): os gerenciadores em lista, o coletivo com a coluna "Na tarefa" e a Lista Lite 24/11. A lista do que fazer está em **`docs/maycon/maycon-2026-11-24.md`**.

```bash
git fetch origin
git checkout maycon-2026-11-25
git pull
git checkout -b maycon-<item>     # ex.: maycon-cores-por-setor
```

- **Um pull request por item da lista, para `maycon-2026-11-25`.** Nunca para outra branch nem para o repositório do Bruno.
- O Maicol revisa cada pull request. O que ele aprovar entra no próximo pacote do Bruno, que leva ao homolog.
- **Ajustes leves, só de tela.** Se o ajuste pedir mudança no back (rota nova, campo novo), pare e anote como comentário no pull request.
- **O homolog está atrás do código.** A branch já tem telas cujo back o Bruno ainda vai publicar: compras, solicitações e lotes; armazenamento; a frente de caixa com NFC-e e quem opera; os blocos novos do gerenciador. Nelas o homolog pode dar erro ou vir vazio. **Não é erro de visual: não tente corrigir.** Para os itens desta rodada (composição, orçamento, cores por setor), o homolog já responde.
- Commits no padrão `tipo(área): o que mudou`, em português. Exemplos: `style(composição): …`, `fix(orçamentos): …`.
- O commit roda o `eslint --fix` nos arquivos alterados (husky e lint-staged).

## 6. Regras que a tela precisa seguir

Leia antes de começar:

- **`design.md`** (na raiz do front): o visual, com tokens, componentes e layout, extraído do Figma.
- **`docs/maycon/design.md`**: os padrões de código e de tela. As seções 17, 18 e 19 são as decisões mais recentes:
  - **§18:** medidas dos componentes, um ícone por ação (Tabler) e termos únicos;
  - **§19:** cadastro, montagem e complementos separados. É o princípio da revisão do PRO e do ELITE.
- **`CLAUDE.md`**: a regra das traduções, explicada abaixo.

Pontos que mais aparecem na revisão:

- Nenhuma cor em hexadecimal: só os tokens do Tailwind.
- Dinheiro sempre pelo formatador (`useMoney` / `formatMoney`), sem escrever "R$" na tela.
- Número com vírgula: "1 × 0,5 m", nunca "1x0.5".
- Botão de ícone com `aria-label`; janela com `DialogTitle`.
- Testar em 390 px de largura.

## 7. Traduções (regra IN-7)

O sistema tem português, espanhol e inglês em `src/i18n/`. **Toda mudança de texto na tela atualiza as traduções, no mesmo commit:**

```bash
node scripts/i18n/check.mjs      # lista os textos novos sem tradução
```

Se aparecer algum, traduza em `src/i18n/traducoes.json` seguindo `src/i18n/glossario.md` e rode `node scripts/i18n/build.mjs`. Com uma `ANTHROPIC_API_KEY`, o `node scripts/i18n/translate.mjs` faz isso sozinho. Se um termo mudar de sentido, atualize também a linha dele no glossário.

## 8. Antes de abrir o pull request

```bash
npx tsc --noEmit -p .
npx eslint <arquivos alterados>
node scripts/i18n/check.mjs
```

Abra a tela no navegador, com a conta de teste, e confira:

- os quatro estados: carregando, vazio, com dados e sem permissão;
- a largura de 390 px;
- o tema escuro.

**Todo ajuste visual (espaçamento, cor, layout, texto) só está pronto depois de conferido na tela real**, com um print do navegador da tela alterada, na conta de teste. Editar o código e não olhar o resultado não conta. Quem ajusta confere; quem revisa também confere. Se o servidor for o de produção (`npm run build` + `npm start`), refaça o build antes de olhar, senão a tela mostra a versão antiga.

## Link para conferir

Por enquanto os pull requests não geram link próprio na Vercel. Confira rodando local (`npm run dev`), que usa a mesma API do homolog. O link do homolog do Bruno mostra o último pacote dele, não a sua branch.

# Regras para quem desenvolve no front do Atrupe

## Idioma: toda mudança de texto atualiza as traduções (IN-7, 07/10/2026)

O Atrupe tem uma biblioteca de idiomas em `src/i18n/` (português, espanhol e inglês). Ela precisa acompanhar o sistema. Por isso, **em toda tarefa que cria uma tela ou um recurso, ou que muda um texto ou um termo do sistema**, antes de terminar:

1. Rode `node scripts/i18n/check.mjs`. Ele lista os textos novos ou alterados sem tradução.
2. Se houver algum, rode `node scripts/i18n/translate.mjs` (tradução automática com o glossário; precisa de `ANTHROPIC_API_KEY`). Sem a chave, traduza você mesmo em `src/i18n/traducoes.json`, seguindo `src/i18n/glossario.md`, e rode `node scripts/i18n/build.mjs`.
3. Se o termo mudou de sentido (ex.: "Orçamento" passou a se chamar outra coisa), atualize também a linha do termo em `src/i18n/glossario.md`, nos três idiomas.
4. Commite as traduções **no mesmo commit** da mudança de tela.

Não traduza: o fiscal brasileiro (NF-e, CFOP…), o painel do Super Admin, a vitrine (`/sandbox`), contratos e termos, e o que o cliente digita. A extração já marca esses textos.

Depois que a biblioteca for ligada às telas (ver `src/i18n/LIGACAO.md`), tela nova não leva texto escrito direto: usa a chave da mensagem.

## Como uma mudança chega ao homolog (28/12/2026)

Este repositório é público. Tudo o que entra nele fica visível para qualquer pessoa.

O homolog é publicado pelo `dev`. Quem colabora leva o trabalho ao `dev` por PR, e o merge publica o homolog sozinho.

1. **Crie uma branch a partir do `dev` atualizado:** `git fetch origin` e `git switch -c <assunto> origin/dev`.
2. **Antes de abrir o PR, rode as mesmas checagens da CI:**
   - Tipos: `node node_modules/typescript/bin/tsc --noEmit`.
   - ESLint só nos arquivos alterados: `node node_modules/eslint/bin/eslint.js <arquivos>`. Nunca `npm run lint`, que roda com `--fix`.
   - Traduções: `node scripts/i18n/check.mjs --strict` (seção acima).
3. **Abra o PR para o `dev`:** `gh pr create --base dev`. As checagens obrigatórias são:
   - `checagens`: ESLint nos arquivos do PR e traduções;
   - `fronteira / fronteira`: o `next build`, que checa os tipos, e a suíte da fronteira do mock.
4. **Com tudo verde, faça o merge:** `gh pr merge <número> --merge --delete-branch`.
   - Se o PR mexe num arquivo listado em `.github/CODEOWNERS`, o merge espera a aprovação do dono da conta.
5. **Acompanhe a publicação.** O merge dispara o "Deploy Homolog to Vercel" e o "Playwright E2E Tests", que roda no homolog.
   - Veja com `gh run list --branch dev --limit 2`.
   - Se o e2e falhar, corrija com outro PR.
   - Mudança que depende do back: o PR do back entra antes.
   - O endereço do homolog do front muda a cada deploy. Para pegar o do último: `gh api "repos/atrupe-app/atrupe-web/deployments?environment=homolog&per_page=1" --jq '.[0].statuses_url' | xargs gh api --jq '.[0].environment_url'`. A API do homolog é `https://dev.atrupe.com.br`.

## O que quem colabora não faz

- **`main` e `beta` só avançam pelo dono da conta.** O GitHub recusa o push de qualquer outra conta.
- **Não abra PR para o `main` nem para o `beta`.**
- **Nada fora do repositório e da sua máquina.** O deploy é só da CI. Isso quer dizer:
  - nada da CLI da Vercel (`vercel`);
  - nada de `ssh`;
  - nada de chamar a API da produção ou do beta com dados reais.
- **Segredos:** não leia, não crie e não commite arquivos `.env*` com valores.
- **Arquivos do `.github/CODEOWNERS`:** workflows, `next.config.mjs`, `src/middleware.ts`, `vercel.json` e as checagens só mudam combinando antes com o dono da conta.

## Para o Claude de quem colabora

Copie `.github/claude/settings.colaborador.json` para `.claude/settings.local.json` neste repositório. Esse arquivo recusa os comandos acima antes de rodar.

O GitHub recusa de qualquer forma o que esta conta não pode fazer. O arquivo só evita a tentativa.

Quem colabora pode não ser da área técnica. No fim de cada mudança, diga em poucas palavras o que mudou e mande o endereço do homolog para testar. Avise e mande o link do PR para o dono da conta quando:
- o PR esperar a aprovação dele (arquivo do `CODEOWNERS`);
- a mudança pedir uma variável de ambiente ou um segredo novo;
- for preciso acertar dados no banco do homolog.

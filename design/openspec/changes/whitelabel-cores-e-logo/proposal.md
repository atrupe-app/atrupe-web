# Whitelabel: cores e logo por empresa

## Why

Cada empresa deveria ver o sistema com a sua marca. Hoje o logo claro, o escuro
e o favicon já são gravados por empresa, mas a cor é a laranja da Atrupe para
todas. A cor da marca passa toda por 11 variáveis (`--brand-25…900`), usadas em
179 arquivos; só `bank-card.tsx` tem o laranja escrito direto. O fundo da área
de trabalho (`.app-ground`) e o tom das sombras também estão escritos direto no
CSS. Evidência: simulação com 4 empresas fictícias na tela real, em que mudaram
16 de 510 variáveis CSS e fontes, raios e alturas ficaram idênticos.

## What Changes

- **Fundação:** o fundo da área de trabalho, o tom das sombras, o laranja do
  cartão vibrante e o texto sobre a marca passam a ler variáveis, com os valores
  atuais como padrão. Sem efeito visual.
- **Motor de tema** em TypeScript puro (`src/lib/theme/`): da cor da marca e da
  cor de apoio gera 11 tons no claro e 11 no escuro em OKLCH, com três travas de
  contraste (botão, texto da marca, tema escuro), os fundos e o CSS.
- **Aplicação no layout raiz:** lê `session.company.theme` e escreve um `<style>`
  no `<head>`. Sem tema, nada é escrito e vale o laranja.
- **Campo "Cor da marca"** em Personalização (primeiro passo): 8 cores prontas,
  hex, pré-visualização ao vivo, avisos (cor clara, cor de significado) e
  botão "Redefinir" com confirmação (cor, logotipos e favicon). Extração do logo, fundos e cor de apoio ficam
  para depois.
- **Persistência:** envia `personalization.theme` no `PATCH /company/:id`; depende
  de o backend aceitar o campo.

Não muda: tipografia, componentes (raio, altura, espaçamento), neutros, cores de
significado (sucesso, alerta, erro), cores de setor, layout, ícones, movimento
e PDFs.

## Impact

`globals.css`, `bank-card.tsx`, `src/lib/theme/**`, `app/layout.tsx`,
`lib/auth.ts`, `nextAuthProvider.tsx`, `CompanyInfo/Steps/Step3`, `src/i18n/`,
`schema.ts`, `docs/backend/pendencias.md`. No motor, `culori` (MIT). Referência: `references/whitelabel/`
(fora do Git).

## Visual

Fundação, motor e aplicação não mudam nada para quem não tem tema; o antes e o
depois idênticos são conferidos por captura (claro, escuro, 390 px). O campo
"Cor da marca" é novo e leva o antes e depois próprio (claro, escuro e 390 px,
com o código real, sem cor escolhida: só o campo novo muda). Prints locais em
`references/whitelabel/` (fora do Git).

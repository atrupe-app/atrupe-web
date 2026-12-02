## 1. Fundação: o fixo vira variável

- [x] 1.1 `globals.css`: `--ground-1…3` (fundo da área de trabalho), `--shadow-tint`,
      `--brand-vivid`, com os valores atuais como padrão no claro e no escuro
- [x] 1.2 `.app-ground`, `.app-glass` e as sombras do claro leem as variáveis
- [x] 1.3 Texto sobre a marca no claro lê `--on-primary` (hoje branco)
- [x] 1.4 `bank-card.tsx`: o laranja escrito direto passa a `--brand-vivid`
- [x] 1.5 Antes e depois: sem efeito visual (claro, escuro, 390 px, mesmos pixels)

## 2. Motor de tema

- [x] 2.1 `src/lib/theme/`: paleta de 11 tons claro e escuro em OKLCH, as três
      travas de contraste, fundos e saída em CSS
- [x] 2.2 Testes das travas para 20 cores difíceis (amarelos, cianos, quase
      pretos, quase brancos) em `e2e/theme/`
- [x] 2.3 Conferência: o motor refaz a escala laranja de hoje a partir de
      `#EF4123` (ΔE2000 por tom)

## 3. Aplicação no layout

- [x] 3.1 `lib/auth.ts` e `nextAuthProvider.tsx`: `session.company.theme`
      opcional
- [x] 3.2 `app/layout.tsx`: escreve o `<style>` do tema; sem tema, nada é escrito
- [x] 3.3 Antes e depois sem tema salvo: sem efeito visual

## 4. Campo "Cor da marca" (primeiro passo: só a cor, com o tema atual)

Escopo reduzido: sem extração de cor do logo, sem escolha de fundo, sem cor de
apoio e sem logo escuro automático; o fundo segue o `marca` e a cor de apoio é a
automática. Quem já edita os dados da empresa troca a cor, sem restrição de plano.

- [x] 4.1 Campo no topo da aba Personalização: 8 cores prontas (a primeira é a
      "Cor padrão") e hex
- [x] 4.2 Pré-visualização ao vivo no sistema todo; cancelar desfaz
- [x] 4.3 Avisos: cor clara (texto do botão escuro) e cor parecida com sucesso,
      alerta ou erro
- [x] 4.4 Texto e contorno na cor da marca (`text-brand-*`, botão de contorno)
      passam na trava de contraste sobre o branco, também com amarelo
- [x] 4.5 Traduções pt/es/en no mesmo commit da tela
- [x] 4.6 Antes e depois: aba nova, claro, escuro e 390 px
- [x] 4.7 Botão "Redefinir", com confirmação: tira a cor, os logotipos e o
      favicon (os textos da proposta ficam); vale ao Salvar

## 5. Persistência

- [x] 5.1 `schema.ts` e `NewCompanyInfo.tsx`: enviar `personalization.theme`
- [x] 5.2 `docs/backend/pendencias.md`: pedido do campo `theme` ao backend
      (hex `^#[0-9A-F]{6}$`, `background` na lista, `engine` inteiro)

## 6. Adiado (próximos passos; a mudança segue aberta)

- [x] 6.1 Extração das cores do logo, no navegador (agrupador próprio em
      `src/lib/theme/extract.ts`, sem biblioteca: o pacote do Material não
      carrega no teste e o logo é de poucas cores chapadas)
- [x] 6.2 Fundo: Padrão, mesh Aurora gerado da cor e cinco cinzas (Neutro,
      Agrupado, Papel, Ardósia e Cinza da marca), também com a cor padrão
- [ ] 6.3 Cor de apoio manual
- [ ] 6.4 Gerar logo escuro
- [ ] 6.5 Backend aceitar `personalization.theme` (até lá a cor vale só no
      navegador que salvou, por cookie; ver `docs/backend/pendencias.md`).
      Quando aceitar: apagar `src/lib/theme/saved.ts` e o desvio de salvar sem
      a cor em `NewCompanyInfo.tsx`

A pesquisa e as simulações estão em `references/whitelabel/` (fora do Git).

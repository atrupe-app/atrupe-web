## Purpose

Permite que cada empresa use a sua cor e o seu logo no Atrupe, sem mudar
tipografia, componentes, neutros nem as cores de significado.

## ADDED Requirements

### Requirement: Sem tema, o sistema é igual ao de hoje
Uma empresa sem tema gravado MUST ver o sistema exatamente como hoje, com a
laranja da Atrupe, e nenhum estilo de tema pode ser escrito na página.

#### Scenario: Empresa sem tema
- **WHEN** a empresa não tem `theme` gravado
- **THEN** a página não recebe `<style>` de tema e as telas ficam idênticas às de hoje

### Requirement: Contraste mínimo garantido
Qualquer cor de marca MUST gerar uma paleta legível: texto de marca sobre fundo
de marca claro e texto no branco com contraste mínimo de 4,5:1, nos temas claro
e escuro.

#### Scenario: Marca amarela
- **WHEN** a empresa escolhe um amarelo em que o texto branco não passa de 4,5:1
- **THEN** o botão mantém a cor da marca e o texto do botão passa a ser escuro

### Requirement: Cores de significado fixas
As cores de sucesso, alerta e erro MUST NOT mudar com o tema da empresa.

#### Scenario: Marca verde parecida com sucesso
- **WHEN** a cor da marca fica a menos de 25 de ΔE da cor de sucesso
- **THEN** a pré-visualização avisa a semelhança e a cor de sucesso continua a mesma

### Requirement: Tema sem piscar
O tema MUST chegar com a página, escrito no servidor, sem exibir a laranja da
Atrupe antes de aplicar a cor da empresa.

#### Scenario: Carregar a página com tema gravado
- **WHEN** uma pessoa de uma empresa com tema abre qualquer tela
- **THEN** a primeira renderização já usa a cor da empresa

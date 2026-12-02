# design.md — Padrões de interface do Atrupe Web

Referência para criar **telas e funcionalidades novas** (PRO, ELITE, FULL) dentro do mesmo desenho do sistema que já está em produção. Levantado a partir do código em `src/` em 21/09/2026.

Regra geral: **o padrão é o que o código já faz**, não o que seria ideal do zero. Quando este documento aponta uma inconsistência do código atual, ele diz explicitamente o que seguir daqui para frente.

---

## 1. Como usar este documento

- Antes de desenhar uma tela nova, identifique de qual **tipo** ela é (seção 5): listagem, detalhe, relatório/painel, formulário ou configuração. Cada tipo já tem uma anatomia pronta.
- Monte a tela com os componentes do catálogo (seção 6). Só crie componente novo quando nenhum existente resolver — e então ele nasce em `src/components/ui/` com `cva`, como os outros.
- Antes de dar a tela por pronta, passe pelo checklist (seção 15).
- Protótipos aprovados no canvas de design são traduzidos para estes componentes; o protótipo define o conteúdo e a hierarquia, este documento define a forma.

---

## 2. Base técnica

| Item | O que é usado |
|---|---|
| Framework | Next.js 14, App Router, React 18, TypeScript |
| Estilo | Tailwind CSS 3 + tokens em `src/app/globals.css` |
| Componentes | shadcn/ui sobre Radix UI, variantes com `class-variance-authority` |
| Ícones | `@tabler/icons-react` (padrão); `lucide-react` aparece em casos pontuais |
| Formulários | `react-hook-form` + `zod` via `@hookform/resolvers` |
| Dados | `@tanstack/react-query` + Server Actions em `src/actions/` |
| Estado global | `zustand` (`src/store/`) |
| Avisos | `sonner` (toast) — 207 arquivos usam; `use-toast` é legado, não usar |
| Gráficos | `recharts` via `src/components/ui/chart.tsx` |
| Tabelas em Excel | `xlsx` via `src/lib/export-excel` |
| Fonte | **Inter** (`next/font/google`), carregada em `src/app/layout.tsx` |

Configuração do shadcn em `components.json`: `style: default`, `rsc: true`, alias `@/components` e `@/lib/utils`.

---

## 3. Tokens: cor, tipografia, sombra, raio

Os tokens vêm do Untitled UI, exportados do Figma para `src/app/globals.css` (`:root`) e mapeados em `tailwind.config.ts`. **Use sempre a classe do token, nunca o hexadecimal.**

### 3.1 Escalas de cor

Cada família vai de `25` a `900`. As famílias são: `brand`, `gray`, `error`, `warning`, `success`, `blue`, `blue-light`, `blue-gray`, `indigo`, `purple`, `pink`, `orange`, `rose`.

Sem sufixo, a classe aponta para o tom 500: `bg-brand` = `--brand-500`.

| Papel | Token | Valor |
|---|---|---|
| Marca (ação primária) | `brand-500` | verde `rgb(9,146,96)` |
| Marca escura (hover) | `brand-700` | `rgb(8,93,64)` |
| Fundo de área | `gray-100` | `rgb(242,244,247)` |
| Fundo de cartão | `white` | — |
| Borda padrão | `gray-200` / `gray-300` | a borda default do Tailwind é `--gray-500` |
| Texto principal | `gray-900` | aplicado no `body` |
| Texto secundário | `gray` (500) | usado como `text-gray` |
| Erro / destrutivo | `error-500` | `rgb(240,68,56)` |
| Atenção | `warning-500` | `rgb(247,144,9)` |
| Sucesso | `success-500` | `rgb(18,183,106)` |
| Logo | `logo` | `#EF4123` — só a marca |

Para gráficos existem tokens próprios: `--chart-brand`, `--chart-blue`, `--chart-rose`, `--chart-orange`, `--chart-success`, `--chart-indigo`.

### 3.2 Tipografia

Escala em `tailwind.config.ts`:

`display-2xl` 72 · `display-xl` 60 · `display-lg` 48 · `display-md` 36 · `display-sm` 30 · `display-xs` 24 · `xl` 20 · `lg` 18 · `md` 16 · `sm` 14 · `xs` 12.

Na prática, dentro da aplicação:

| Elemento | Classe |
|---|---|
| Título da página (Topbar) | `text-lg font-semibold text-gray-800` |
| Título de cartão / seção | `text-base font-semibold` (ou `text-lg font-medium` em cabeçalho de tabela) |
| Texto de tabela e formulário | `text-sm` |
| Texto de apoio | `text-sm text-gray` |
| Rótulo pequeno / badge | `text-xs font-medium` |

As famílias `font-text-md-semibold` e afins existem no config por causa do export do Figma, mas **não são usadas nas telas**; não introduza.

### 3.3 Sombra, raio e espaçamento

- Sombras: `shadow-xs`, `shadow-sm`, `shadow-md`, `shadow-lg`, `shadow-xl`, `shadow-2xl`, `shadow-3xl`. Cartões usam `shadow-sm` ou nenhuma; modais e popovers usam `shadow-lg` para cima.
- Raio: `rounded-lg` é o padrão de botão, input e cartão. `rounded-full` em badge, avatar e botão redondo.
- Espaçamento vertical entre blocos de uma página: `space-y-5`. Dentro de formulários: `space-y-6`. Entre botões de um grupo: `gap-2` ou `gap-3`.
- Altura de controles: botão e input têm **40px** (`h-10`) no tamanho padrão (decisão de 05/10/2026, ver D-3 da revisão de layout).

---

## 4. Estrutura de arquivos de uma tela

Rota dentro do grupo `(app-sidebar)`, que já entrega cabeçalho, sidebar, alertas de plano e o widget de IA:

```
src/app/(app-sidebar)/<modulo>/<recurso>/
├── page.tsx              # Server Component: metadata + PermissionGate + componente client
├── types.ts              # tipos da tela
├── components/
│   ├── <Recurso>.tsx     # 'use client' — orquestra Topbar, Card, estados
│   ├── <Recurso>Table/
│   │   ├── <Recurso>Data.tsx     # tabela + paginação
│   │   └── <Recurso>Filter.tsx   # filtros da listagem
│   └── New<Recurso>/
│       ├── index.tsx     # modal + botão gatilho
│       ├── <Recurso>Form.tsx
│       └── schema.ts     # zod
└── [id]/                 # detalhe, quando existir
    ├── layout.tsx        # Topbar com abas do registro
    └── <aba>/page.tsx
```

`page.tsx` segue este formato — inclusive o `export function metadata()` (sem `async`), que é o padrão adotado no projeto:

```tsx
import { Clients } from './components/Clients'
import { PermissionGate } from '@/components/common/PermissionGate'
import type { SearchParamsType } from '@/types/coreTypes'

export function metadata() {
  return { title: 'Clientes' }
}

export default function ClientsPage({ searchParams }: SearchParamsType) {
  return (
    <PermissionGate
      permissions={['register:client:view']}
      fallback={<div className="p-4">Você não tem permissão para visualizar a página de clientes.</div>}
    >
      <Clients searchParams={{ ...searchParams, status: searchParams.status || 'regularizados' }} />
    </PermissionGate>
  )
}
```

**Ordem dos imports** com comentários de bloco, como em todo o projeto:

```
// React / Next
// UI            (src/components/ui)
// Components    (src/components/common e locais)
// Types
// Actions
// Hooks / Store / Consts
// Third-party
// Icons
```

O `<main>` do layout já aplica `bg-gray-100` e o respiro lateral; a tela **não** repete fundo nem container.

---

## 5. Anatomia por tipo de tela

### 5.1 Listagem (o tipo mais comum)

Referência viva: `src/app/(app-sidebar)/cadastros/clientes/components/Clients.tsx`.

```
<div className="space-y-5">
  <Topbar title tabs activeTab paramName primaryCta />
  <Card>
     ├── se está carregando → <Skeleton className="h-[calc(100vh-150px)]" />
     ├── se a base está vazia → <ListDataTotalEmpty ... cta />
     ├── se a aba está vazia → <ListDataStatusEmpty ... />
     └── senão:
         <TableFiltersHeader>  (filtros + busca, vira o CardHeader)
         <CardContent><Table …/></CardContent>
         <CardFooter><TablePagination /></CardFooter>
  </Card>
  <Modais (novo / editar / buscar)>
</div>
```

Regras do tipo:

- **Abas** são estado na URL (`?status=...`), não `useState`. `Topbar` monta as abas a partir de `TabNavType[]` com `count` por aba, vindo de um endpoint de totais.
- **Ações de topo** entram em `primaryCta`, na ordem: exportar → atalhos (ícone) → buscar → **criar** (último, o único sólido). Cada uma dentro do seu `PermissionGate`.
- **Cabeçalho da tabela**: `<TableRow className="bg-gray-50">` com larguras em porcentagem (`w-[34%]`), somando 100.
- **Coluna de ações**: última, alinhada à direita (`flex justify-end gap-1`), com `ActionButton` (ícone + tooltip). Ver → `IconSearch` (lupa); editar e lançar ajuste → `IconPencil`; excluir → `IconTrash` com `variant="errorGhost"`; concluir ou fechar → `IconCircleCheck`; imprimir → `IconPrinter`; reabrir → `IconArrowBackUp`; reativar → `IconRestore`.
  *Decidido em 26/09/2026:* o padrão de "ver" é a **lupa**, que é o que financeiro, agenda de entrega e ordem de serviço já usam. Clientes, Fornecedores e duas telas do administrador ainda usam `IconEye` (olho) — troca registrada como ALT-24.
- **Seleção múltipla**: quando existir, a barra de ação em massa aparece acima da tabela, com fundo `bg-error-50 border-error-100` se a ação for destrutiva.
- Célula vazia mostra `-`, nunca em branco.
- Paginação por `?page=`, componente `TablePagination`.

### 5.2 Detalhe de um registro

Referência: `src/app/(app-sidebar)/cadastros/clientes/[id]/layout.tsx`.

- `layout.tsx` é `'use client'`, busca o registro e monta o `Topbar` com `previousPage`, `badge` de status e as abas do registro.
- Cada aba é uma rota filha (`/dados`, `/financeiro`, `/orcamentos`), e **cada aba só aparece se o usuário tiver a permissão do conteúdo dela**.
- Abas que dependem de plano (`usePlanFeatures`) são omitidas, não desabilitadas.

### 5.3 Relatório / painel

Referência: `src/app/(app-sidebar)/relatorios/resultado-por-setor/`.

```
<div className="space-y-5">
  <Topbar title primaryCta={<botões de exportar / imprimir>} />
  <FiltersBar />        →  <Card className="hidden lg:block"><CardHeader com selects /></Card>
  <grid de cartões>     →  grid responsivo de <Card className="p-6">
  <tabela ou gráfico>
</div>
```

- Filtros de período usam `SelectBasic` + `DateRangePickerBasic`, com o estado na URL (`period`, `startDate`, `endDate`) via `src/lib/filter-utils`.
- Todo relatório com dinheiro exige também a permissão `values:values:view` (seção 9).
- Impressão/PDF usa `@react-pdf/renderer` em `components/print/`; exportação em Excel usa `ExportDataButton` com um array `ExportColumn[]`.

### 5.4 Formulário

Padrão do sistema: **cadastro e edição acontecem em modal**, não em página separada. Página inteira só para fluxos longos com muitas etapas.

```tsx
<Dialog open={open} onOpenChange={handleToggleModal}>
  <DialogContent className="sm:max-w-[855px]">
    <DialogHeader>
      <div className="flex items-center gap-4">
        <FeaturedIcon variant="neutralOutline" Icon={IconPlus} />
        <DialogTitle>{editMode ? 'Editar cliente' : 'Novo cliente'}</DialogTitle>
        <DialogDescription className="sr-only" />
      </div>
    </DialogHeader>
    <DialogBody className="h-[calc(100vh-200px)]">
      <FormProvider {...form}>
        <form id="new-client-form" onSubmit={handleFormSubmit} noValidate className="space-y-6">
          {/* campos */}
        </form>
      </FormProvider>
    </DialogBody>
    <DialogFooter className="flex sm:justify-between">
      <CheckboxBasic name="inserir-outro" label="Inserir outro depois deste" … />
      <div className="space-x-2">
        <DialogClose asChild><Button type="button" variant="outline">Cancelar</Button></DialogClose>
        <Button type="submit" form="new-client-form" disabled={isSubmitting}>
          {isSubmitting ? 'Cadastrando...' : 'Cadastrar cliente'}
        </Button>
      </div>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

- Largura: `sm:max-w-[500px]` para formulários simples, `sm:max-w-[855px]` para formulários com abas.
- O botão de submit fica **fora** do `<form>` e o alcança por `form="id"` — é o que permite o corpo rolar sem perder o rodapé.
- Campos vêm de `src/components/common/form/`: `FormInput`, `FormSelect`, `FormAsyncSelect`, `FormCurrencyInput`, `FormBrlInput`, `FormDatePickerInput`, `FormCheckbox`, `FormSwitch`, `FormTextarea`, `FormRadio`, `FormToggleCard`, `ImageUpload`, `FileUpload`. Cada um já cuida de `FormItem/FormLabel/FormControl/FormMessage`.
- Validação com `zod` em `schema.ts`, mensagens em português, `mode` do `useForm` conforme o caso; o botão troca de rótulo enquanto envia (`Cadastrando...`, `Atualizando...`).
- Em cadastro novo, o checkbox **"Inserir outro depois deste"** mantém o modal aberto — comportamento esperado por quem cadastra em série.

### 5.5 Configuração

Página com blocos `Card` empilhados, cada bloco com `CardHeader` (título + descrição) e o conteúdo dentro; salvar por bloco, não um botão único no fim da página.

**Básico à vista, avançado guardado (decidido em 17/11/2026).** Configurações, cadastros e permissões mostram primeiro **o principal**, o que todo cliente precisa para trabalhar. As regras e opções mais específicas ficam numa seção **"Configurações avançadas"** (ou "Permissões avançadas"), numa sanfona que começa **fechada**, como em "Configurações avançadas de venda" no cadastro de produto (`ProductFormAccordion`). Motivo: o cliente quer fazer o básico rápido; muitas opções juntas confundem. Quem tem interesse abre a seção; quem não tem, nem precisa saber dela. A sanfona abre sozinha quando o registro já usa algo de dentro dela (como o produto terceirizado). Os padrões de fábrica das opções avançadas são os seguros.

**Explicação atrás do (i) (decidido em 18/11/2026).** Texto que explica **para que serve ou como funciona** não fica sempre à vista: vai para o **(i)** cinza (`InfoHint`, `src/components/common/InfoHint.tsx`) ao lado do título ou do campo, que abre a explicação ao clicar. Com o espaço do balão, o texto pode explicar melhor (exemplo, o que acontece na venda). O **(!)** laranja (`RiskHint`) continua só para a opção que abre uma brecha. **Fica à vista:** aviso e erro (o que bloqueia diz o caminho), valor calculado ou em uso ("Vazio: vale a do setor, 2 mm"), estado da tela ("Salve o produto para…", tela vazia), o resumo do que há dentro de uma sanfona e as confirmações dos diálogos. Piloto: cadastro do produto (18/11).

---

## 6. Catálogo de componentes

### 6.1 `Button` (`src/components/ui/button.tsx`)

Duas famílias convivem no código: as **legadas** (`default`, `outline`, `light`, `ghost`, `neutralOutline`, `error`…) e as **novas do Figma** (`primary`, `secondary`, `destructive` e suas variações). A contagem de uso mostra as legadas dominando (`neutralOutline` em 346 lugares, `primary` quase ausente).

**Regra para telas novas:** use a família legada, que é a linguagem visual em produção:

| Papel | Variante | Observação |
|---|---|---|
| Ação primária da tela | `default` | verde de marca, uma por tela |
| Ação secundária | `neutralOutline` | o botão mais comum do sistema |
| Ação terciária / ícone em tabela | `neutralGhost` | |
| Cancelar em modal | `outline` | |
| Excluir / cancelar documento | `error` ou `errorGhost` | sempre com confirmação |
| Confirmar algo positivo | `success` | uso pontual |

Tamanhos: `default` (h-10, 40 px) para ação de topo e ao lado de campos, `md` (h-10, mesma altura, mantido por compatibilidade), `sm` (h-8) dentro de linhas, `icon`/`iconMd`/`iconSm` para botões de ícone.

Props úteis: `LeftIcon`, `RightIcon`, `isLoading` (troca o ícone da direita por spinner e desabilita), `asChild` para virar `<Link>`.

Não crie botão com `<div onClick>`: `Button` e `Link` já cobrem os casos e mantêm foco e teclado.

### 6.2 `Badge` — status

Status sempre por badge com a prop `status` (bolinha) e variante `*Light`, mapeados num objeto em `src/consts/`:

```ts
export const clientStatusObj: { [key: string]: BadgeType } = {
  PROSPECT: { text: 'Pré-Cadastro', variant: 'warningLight' },
  ACTIVE:   { text: 'Regularizado', variant: 'successLight' },
  INACTIVE: { text: 'Inativo',      variant: 'neutralLight' },
}
```

Convenção de cor: **verde** concluído/ativo · **amarelo** aguardando/parcial · **vermelho** cancelado/rejeitado/vencido · **cinza** inativo/rascunho · **azul** informativo.

Todo status novo entra num objeto desses em `src/consts/`, nunca inline na tela.

### 6.3 `FeaturedIcon`

Ícone em círculo/quadrado usado em cabeçalho de modal, estado vazio e diálogo de confirmação. Variantes seguem o mesmo vocabulário (`neutralOutline`, `borderedLight`, `warningBorderedLight`, `errorBorderedLight`…), tamanhos `sm`…`xl`, `rounded` para círculo.

### 6.4 Estados vazios

| Componente | Quando |
|---|---|
| `ListDataTotalEmpty` | a empresa nunca cadastrou nada — traz CTA de criar |
| `ListDataStatusEmpty` | a aba/status está vazio, mas há registros em outras |
| `FilteredDataEmpty` | busca ou filtro não retornou nada — traz "Refazer busca" |
| `EmptyState` (`ui/empty-state.tsx`) | blocos menores dentro de uma tela |

Texto: título curto no que falta ("Nenhum material criado"), descrição dizendo o próximo passo ("Cadastre seu primeiro material").

### 6.5 Carregamento

- Lista inteira: `<Skeleton className="h-[calc(100vh-150px)]" />`.
- Tabela: `TableSkeleton`.
- Trecho pequeno: `Skeleton` do tamanho do conteúdo.
- Botão em envio: `isLoading`.
- Não use spinner de tela cheia.

### 6.6 Avisos e confirmações

- **Toast** (`sonner`): `toast.success('Cliente excluído com sucesso')`, `toast.error(res.message || 'Erro ao excluir')`. Toda ação que muda dado termina em toast.
- **Confirmação destrutiva**: `useAlertDialog` (zustand), que já está montado no layout raiz:

```ts
openAlertDialog({
  title: 'Excluir cliente',
  description: 'Tem certeza que deseja excluir? Esta ação não poderá ser desfeita.',
  confirmLabel: 'Excluir',
  cancelLabel: 'Cancelar',
  iconVariant: 'error',
  confirmVariant: 'error',
  onConfirm: async () => { /* ... */ },
})
```

- **Faixa de aviso no topo do sistema**: `AlertBanner` (`warning` | `error` | `info` | `success`) — é o que `TrialExpiredAlert` e `PartialBlockAlert` usam.

### 6.7 Outros componentes prontos

`Tabs`, `Accordion`, `Popover`, `HoverCard`, `Tooltip`, `Sheet`, `Drawer`, `Command`, `Separator`, `Progress`/`ProgressCircle`, `Slider`, `Switch`, `ToggleGroup`, `ButtonGroup`, `BadgeGroup`, `AvatarLabel`, `ResourceCard`, `ListItem`, `BankCard`, `FileUploader`, `VideoPlayer`, `StatusTag` (fases de produção), `DataTableCard`/`DataTableHeader`/`DataTableSortHead`/`DataTableFooter`, `CellText`/`CellUser`/`CellPayment`/`CellProgress`/`CellTrend` e afins em `table-cells.tsx`.

### 6.8 Rateio e distribuição: barra com ajuste manual (padrão decidido em 29/09/2026)

**Todo rateio do sistema usa o mesmo desenho:** uma tabela em que cada linha tem uma **barra** (`Slider`) para o ajuste rápido e **campos para o ajuste fino**, digitados à mão. Vale para:

- a **Distribuição** do total administrativo (Base de custos, BC-5);
- o **rateio de cada item** de custo administrativo, como o aluguel (BC-8);
- o **rateio manual** entre os equipamentos do setor (BC-3.1);
- a **carga horária** de cada colaborador na Mão de obra, que forma o custo-hora do setor.

Regras:

- **a barra anda em inteiros, o campo aceita fração** (revisto em 29/09/2026). A barra se move de 1 em 1 (1%, 1 h) para o ajuste rápido. O campo aceita o número quebrado que o arredondamento manual produz: **valor com centavos**, **percentual com duas casas** e **horas com minutos** (h:mm, como no IP-33). Com inteiros no campo, um valor arredondado à mão (R$ 3.250 de um total de R$ 9.870 = 32,93%) apareceria como 33% e a soma não fecharia;
- **percentual e valor são editáveis os dois**, quando o rateio tem um total em dinheiro. Mudar um recalcula o outro e move a barra. O que o usuário **digitou é o que vale**: se ele arredondou o valor para R$ 3.250,00, o sistema guarda esse valor e mostra o percentual resultante (32,93%), sem recalcular o valor por cima;
- **o fechamento é conferido pelo valor, em centavos**, e não pelo percentual exibido — percentuais arredondados podem somar 99,99% ou 100,01% com o valor fechando certo. A diferença de até 1 centavo é tolerada (§7);
- **rodapé com o fechamento:** total distribuído, e **"Faltam X"** ou **"Passou X"** em percentual e em valor. Onde o rateio pode ficar abaixo de 100% (BC-5, BC-8), o que falta é mostrado como sobra, não como erro;
- **o limite da barra não limita o campo** quando o limite é só de desenho (a carga horária pode passar de 220 h, se for o caso). Onde o limite é regra (100% de um rateio), o campo avisa.

O `DistributionData` (Distribuição) e o `WorkloadModal` (Mão de obra) já têm barra e campo lado a lado, mas os campos só aceitam inteiros. **Falta:** campos com fração (percentual com duas casas, horas com minutos), o campo de valor em reais na Distribuição e o rodapé com "Faltam / Passou".

### 6.9 Fluxo de etapas: `FlowCanvas` (padrão decidido em 30/09/2026, construído em 01/10/2026)

Toda composição que é um **caminho com dependência** — a composição do produto (área 8, FL-1 a FL-5), o item montado no orçamento (ORC-11) e, depois, o roteiro da produção — usa o mesmo componente, `src/components/common/FlowCanvas/FlowCanvas.tsx`:

- **o sistema posiciona as caixas** (`flow-layout.ts`): coluna pela profundidade da dependência, linha pela posição de quem a etapa depende. Nada de arrastar nem desenhar linha;
- **cada caixa** tem o ícone do setor (`sectorIconByName`, `src/consts/sectors.ts`), o nome, um subtítulo curto e, opcionalmente, um badge. O custo **nunca** vai no subtítulo: quem usa decide o que mostra (no orçamento, o preço de venda);
- **tudo parte de "o que vem depois?"**: um "+" sempre visível depois de cada caixa, um "+" menor no meio de cada ligação, "+ novo caminho" fora das caixas e o menu `⋯` da caixa (ligar a…, desligar, trocar, remover). Quem consome o componente entrega essas ações por `onAddAfter`, `onInsertBetween`, `onAddPath` e `menu`;
- **selecionar uma caixa** (`onSelect`) abre o detalhe **fora do desenho**, embaixo. O desenho não cresce para dentro;
- **caminho solto** (FL-12) fica tracejado em âmbar com o aviso embaixo. Aviso, não bloqueio;
- **parte que abre** (IP-9): `expandedPartId`/`onTogglePart` mostram o fluxo de dentro num painel azul, só leitura, até três níveis;
- em tela estreita o desenho **rola na horizontal** dentro do card; `readOnly` desenha sem "+" nem menu (sem permissão de edição, relatório).

**Na composição do produto (decidido em 03/10/2026):** a tela principal é a **lista de etapas**, na ordem da produção, cada uma aberta com os recursos e o **ícone do setor em destaque** (`FeaturedIcon variant="light"`), e uma linha **"Nova etapa depois de X"** (botão tracejado de largura inteira) embaixo de cada etapa — a nova entra depois da anterior, numa linha contínua. O canvas fica num card **"Fluxo de produção"**, **abaixo das etapas e recolhido por padrão**, com o resumo em uma linha ("Serralheria → Impressão · uma linha, na ordem das etapas"); "Ver e alterar o fluxo" abre o desenho para dividir, juntar ou religar.

O diálogo "o que vem depois?" (`NextStepDialog`, na composição do produto) é o par do canvas: processo cadastrado com os usuais primeiro (FL-7), etapa montada aqui, ou parte.

### 6.10 Ícones e cores dos tipos de recurso (decidido em 03/10/2026; cores em 24 e 26/11/2026)

Máquina, material, mão de obra e terceirizado aparecem em botão, tabela de linhas, resumo por recurso, lista de processos, relatório da composição e detalhe da tarefa. O ícone e a cor de cada tipo vêm de **um lugar só**, `src/components/common/ResourceKindIcon.tsx`:
- `ResourceKindSwatch`: o quadrado sólido na cor do tipo, com o ícone branco.
- `ResourceKindTile`: o quadrado com o nome do tipo no tooltip, para a tabela da composição.
- `ResourceKindLabel`: o quadrado com o texto.
- `resourceKindIcon[kind]`: o quadrado no `LeftIcon` do `Button`.
- `ResourceKindIcon`: só o desenho, na cor do texto.

Nenhuma tela escolhe ícone ou cor de recurso por conta própria. A ordem é sempre Máquina, Material, Mão de obra, Terceirizado (`RESOURCE_KIND_ORDER`).

| Tipo | Ícone | Cor do quadrado | Origem do ícone |
|---|---|---|---|
| Máquina | `IconTool` — **provisório** | marinho `#0F3072` | sem ícone decidido; trocar quando houver um na biblioteca |
| Material | `IconPackages` | terra `#543601` | o mesmo do menu Materiais |
| Mão de obra | `IconUsers` | petróleo `#033E3E` | o mesmo da Base de custos |
| Terceirizado | `IconOutsourced` (CustomIcons) | roxo `#531182` | o mesmo do setor Terceirizado |

**O tipo se reconhece pela cor, como o Maicol pediu (24/11), sem competir com a cor do setor (26/11).**
- A cor por tipo da rodada de 24/11 repetia cores de setor: Material tinha a mesma cor de Terceirizado, e Terceirizado a de Criação.
- Agora os dois sistemas se separam pelo tratamento:
  - o tipo é sempre um **quadrado sólido com o ícone branco**;
  - o setor é sempre **véu e contorno** (cabeçalho tingido, chip com borda, marco da rota).
- As cores dos tipos são escuras e ficam perceptivelmente longe de toda cor padrão de setor, do verde da marca e entre si (ΔE OKLab ≥ 0,088). O ícone branco passa de 11:1.

### 6.11 Um papel por cor (crítica de layout de 25/11/2026; marca em 26/11/2026)

**Fundação de 26/11/2026:** a fonte do sistema é a **Archivo** e a cor da marca é o **laranja do site atrupe.com.br**, material já aprovado pelo Maicol. O verde deixou de ser a marca e ficou só para dinheiro e positivo; o erro passou a carmim, longe do laranja.


| Cor | Papel | Onde |
|---|---|---|
| Cor do setor | a única cor categórica: de que setor é a etapa | marco da rota, cabeçalho tingido e borda da etapa, chip do setor, barra de custo por setor, ponto do setor nas escolhas do orçamento |
| Laranja da marca (`#EF4123`, o do site atrupe.com.br; botão em `#DC340A`) | ação e foco | botão principal, item ativo do menu, foco |
| Carmim (`#D53465`) | erro e confirmação de exclusão | a lixeira da linha é neutra; o vermelho aparece no diálogo de confirmação |
| Âmbar | aviso | "mínimo aplicado", processo inativo |
| Cor do tipo de recurso | o tipo, sempre num quadrado sólido | tabela da composição, botões Acrescentar, selos de recurso |
| Verde | dinheiro que entra, positivo | valor recebido, margem positiva |
| Neutro | todo o resto | preço de venda, dependência entre etapas |

A paleta de setores (`src/consts/sectors.ts`) foi refeita em OKLCH: os setores que viram etapa de produção têm matizes espaçados, contraste de texto ≥ 4,5:1 sobre branco e diferença perceptível entre si; nenhum é vermelho nem o verde da marca. Os administrativos ficam numa família neutra.

Regra do provisório: ícone sem par na biblioteca entra **em vermelho** até ser substituído, para ficar visível na revisão em vez de passar como definitivo. Exceção desde 25/11/2026: o ícone da máquina fica na cor do texto, como os outros tipos, porque o vermelho se confundiria com erro; ele continua provisório.

### 6.11.1 Camadas, elevação e cantos (Fluent 2, 26/11/2026)

Inspiração: Fluent 2 (fluent2.microsoft.design), sobre a marca do site.

| Camada | Material | Onde | Implementação |
|---|---|---|---|
| Fundo | gradiente da marca (papel do Mica) | atrás do menu e da área de trabalho | `.app-ground` no `(app-sidebar)/layout.tsx` |
| Menu lateral | translúcido à frente do fundo | `SidebarComponent` | `.app-glass`; a diferença se ajusta por `--menu-opacidade` (66% claro, 60% escuro) |
| Cartão | sólido, contorno fino, sombra nível 4 | `ui/card.tsx` | `rounded-lg shadow-sm` |
| Passageiras | vidro fosco (Acrylic) | menus, listas de seleção, popovers | `.app-acrylic`, `rounded-xl shadow-lg` |
| Atrás do modal | véu preto a 40% (Smoke) | dialog, alert-dialog, sheet | `bg-black/40` |

**Elevação (revisada em 26/11/2026 com a página de elevação do Fluent 2):**
- **Rampa de sombras:** `shadow-xs/sm/md/lg/xl/2xl` são os níveis 2, 4, 8, 16, 28 e 64.
  - Cada nível soma uma sombra difusa e uma direcional (deslocada para baixo, metade do desfoque).
  - No claro: 12% e 14% nos níveis baixos e 20% e 24% nos altos, tingidas do marinho `#021A2A`.
  - No escuro: 24% e 28% nos baixos, e 20% e 28% nos altos, com a difusa de 2 px.
- **Uso:**
  - Cartão com contorno: 2. O 4 é para o cartão sem contorno.
  - Cartão clicável no hover, dica (tooltip) e aviso (toast): 8.
  - Menu, lista de seleção, popover e cartão de passar o mouse: 16.
  - Modal, confirmação e painel lateral: 64.

**Cantos:** 4 px nos controles (botão, campo, seleção, tooltip); 8 px nos cartões; 12 px nos menus, popovers e modais.

**Tipos:** a escala do Fluent 2 com a Archivo: 12/16, 14/20, 16/22, 20/26, 24/32, 28/36, 32/40, 40/52 e 68/92 (`tailwind.config.ts`; os nomes `xs`…`display-2xl` apontam para o degrau mais próximo). Título de página e números de destaque em 700, como os títulos do site.

**Controles (Fluent 2 completo, 26/11/2026):**

| Peça | Regra | Onde |
|---|---|---|
| Neutros | rampa do Fluent: fundos `#FFFFFF`/`#FAFAFA`/`#F5F5F5`, contornos `#E0E0E0`/`#D1D1D1`, textos `#242424`/`#424242`/`#616161`/`#707070`; no escuro, cartão `#292929` e camada `#303030` | `globals.css` (`--gray-*`, `--surface*`) |
| Véus | hover e seleção são a tinta do texto a 4% e 7% sobre o que estiver atrás, e por isso valem nos dois temas | `--fill-hover`, `--fill-selected`; classes `bg-fill-hover`, `bg-fill-selected` |
| Botão | altura 32 (`sm` 28, `lg` 40), contorno de 1 px, foco com anel duplo escuro | `ui/button.tsx` |
| Campo | altura 32, contorno de 1 px com a borda de baixo mais escura; no foco, sublinhado de 2 px na cor da marca | `input`, `input-uncontrolled`, `select`, `textarea`, datas, `AsyncSelect`, `DurationInput` |
| Caixa de seleção | cheia na cor da marca, canto de 2 px | `ui/checkbox.tsx` |
| Menu lateral | módulo com ícone duotone (Phosphor, cinza; na cor da marca quando aberto ou com a tela atual), texto em semibold, chevron cinza à direita e uma linha fina entre módulos; subitens recuados até o texto do módulo, sem ícone; o selecionado com fundo `brand-50` e texto `brand-700` | `SidebarComponent`, `nav-duo-icons.ts`, `.nav-item`, `DuoIcon` |
| Abas | texto com um traço de 3 px embaixo (cinza no hover, marca na ativa) | `.fluent-tab` |
| Tabela | cabeçalho na mesma superfície, só com o contorno embaixo, texto em `gray-700`; cabeçalho de 48 px, células com 16 px de respiro (vertical e entre colunas) e 24 px na primeira e na última coluna, alinhadas ao conteúdo do cartão; véu no hover | `ui/table.tsx` |
| Período | grupo de botões alternáveis (ToggleButton), não etiquetas | `DashboardPeriodFilter` |

**Títulos:** página em Large Title (40/52, 700), objeto (orçamento, produto) em Title 1 (32/40, 700) e seção em Title 3 (24/32, 600), em `typography-roles.ts`.

**Movimento (Fluent 2, revisto em 27/11/2026):** a escala inteira do Fluent em `globals.css`, com os mesmos nomes nas classes do Tailwind:
- **Durações:** `duration-ultra-fast` 50, `faster` 100, `fast` 150, `normal` 200, `gentle` 250, `slow` 300, `slower` 400, `ultra-slow` 500 ms.
- **Curvas:** `ease-decelerate-max|mid|min`, `ease-accelerate-max|mid|min`, `ease-easy-ease`, `ease-easy-ease-max`. A transição sem classe usa `fast` com `easy-ease`.

As classes antigas (`duration-base`, `duration-200`, `ease-out`, `ease-in-out`) saíram; não use números nem curvas soltas. As regras:
- **Entrar desacelera, sair acelera e é mais curto.**
  - Diálogos: escala e fade, entram em 250 ms e saem em 200 ms.
  - Gaveta: desliza da borda, entra em 300 ms e sai em 200 ms.
  - Menus e caixas suspensas: deslizam 8 px do gatilho e entram em 200 ms; saem só com fade, em 100 ms.
  - Dica: 4 px, entra em 150 ms.
- **Tamanho e distância mandam no tempo.** O que é grande ou anda mais demora mais.
- **Troca de tela é "top level": um fade de 200 ms**, sem deslizar a página (`animate-page-in`).
- **Mudança de estado é easy-ease e rápida.** Hover e cor levam de 100 a 150 ms; chevrons giram em 200 ms com `easy-ease-max`. Linear só em rotação contínua (spinner).
- **Elevação:** o cartão clicável sobe no hover (`shadow-md`) e afunda ao ser apertado (`shadow-xs`, 100 ms).

Onde o movimento diferencia o sistema, sempre com função:
- **Os números se desenham ao chegar.** A barra cresce do zero (`animate-grow-x`, 400 ms, decelerate-max). A linha se traça da esquerda (`animate-draw-line`, 500 ms), e o ponto do período atual chega por último. Na troca de período, a barra anda até o valor novo, em vez de pular.
- **O que abre dentro da tela se revela de perto** (`animate-reveal`, 4 px e 200 ms): o item aberto do orçamento e a etapa reaberta da composição. As etapas do item chegam na ordem da produção, 30 ms uma depois da outra.
- **O que deu certo comemora de leve:** no aviso de sucesso, o círculo aparece e o ✓ se desenha.

Quem pede menos movimento no sistema operacional vê tudo pronto, sem animação (`globals.css`, `prefers-reduced-motion`); só o spinner continua.

**Respiro (26/11/2026):** a densidade de informação pede ar. A área de trabalho tem 32 px à esquerda e 24 px no topo e à direita (`(app-sidebar)/layout.tsx`); o título da página ganha 8 px a mais antes do conteúdo (`Topbar`); a tabela segue a linha acima.

**Micrográficos (26/11/2026):** `src/components/common/charts/micro.tsx`, com vitrine em `/sandbox/micrograficos`. Dão forma a um número sem virar um gráfico inteiro, e só com dados que a tela já recebe. Componentes:
- `Sparkline`: linha cinza, período atual na cor do papel, dica no mouse e nas setas do teclado. Some quando não há forma (um ponto só ou tudo zero).
- `MeterBar`: razão contra um limite, com trilho do mesmo tom e um traço opcional de referência.
- `StackMeter`: um todo em partes, fino, com traço de limite.

Onde estão:
- **Painel:** sparkline das vendas aprovadas (mesma consulta do gráfico de evolução); quanto do que vence no período já foi recebido, pago ou está vencido.
- **Controle de caixa:** saldo dos últimos 14 dias de cada conta, junto do saldo (só com "Mostrar totais").
- **Estoque:** saldo contra o mínimo, com o mínimo como traço e a barra até o dobro dele.
- **DFC:** coluna "Tendência" com os meses de cada linha.
- **Orçamento:** no aviso de crédito, o já usado, esta venda e o traço do limite.
- **Colaboradores e usuários:** uma vaga por quadrado, até 30 vagas; acima disso, o medidor.

**Entrada (login, cadastro, senha, convite), 26/11/2026:** duas colunas em `(auth)/layout.tsx`. A imagem fica à esquerda, ocupando o que sobra, e o formulário à direita, na largura de `formWidth` (por padrão `clamp(440px, 36vw, 600px)`), sobre a superfície do sistema, que acompanha o tema. A imagem, o recorte (`imagePosition`), as duas frases e a largura ficam em `src/config/auth-brand.ts`: outra empresa troca a marca ali, sem mexer no layout. A imagem não leva texto. No celular fica só o formulário. Os links da entrada usam `brand-700`, e o título do cartão é de seção, alinhado à esquerda.

**Painel em bento grid (26/11/2026):**
- "Resumo financeiro" e "Resumo de vendas" são títulos de grupo, com a ação do grupo à direita (`KpiGroupHeader`). Cada indicador é um cartão próprio (`KpiCard`).
- Em cada grupo, um cartão de destaque ocupa duas linhas. No financeiro é o saldo, à esquerda, com receita e despesa em barras; em vendas são as aprovadas, à direita, com a sparkline maior.
- Orçamentos e Acompanhamento de hoje também são grupos, lado a lado, com um cartão por número em grade 2 × 2. Os cartões do acompanhamento levam à lista, e o ícone acende quando há atraso.
- Os gráficos ficam no grupo "Desempenho".
- Evolução de vendas e Vendas por vendedor ficam empilhadas à esquerda, e Melhores clientes vai no cartão alto à direita.

**Linhas no escuro (26/11/2026):** `border-gray-50…300` e `divide-gray-100/200` usam `--line-*` no tema escuro, que são tons mais claros que o cartão (`#292929`). Assim a linha tem a mesma diferença visível do claro. Antes, o cinza da escala colava no fundo, e o cinza 100 era mais escuro que o cartão, então a linha sumia. Os fundos continuam com a escala comum.

**Profundidade nos títulos grandes (26/11/2026):** título de página e de objeto com sombra interna e a luz vindo do canto superior esquerdo: cada letra escurece por dentro nas bordas de cima e da esquerda. É um filtro SVG, `components/common/TitleInsetFilter.tsx` (`#title-inset`), montado no layout raiz e aplicado por `.type-page-title` e `.type-object-title`. Só no tema claro, onde o título usa `gray-800` para a sombra aparecer; no escuro, o título fica sem efeito.

**Estado nos hubs de configuração (26/11/2026):** os itens com cadastro mostram, ao lado do nome, quanto já existe ("16 setores", "3 contas") em verde, ou "Não configurado" em âmbar. A contagem vem das rotas que as telas de cada item já usam (`configuracoes/components/useSettingStatus.ts`). Por enquanto: Setores, Colaboradores, Bancos e contas, Plano de contas, Despesas fixas, Séries de venda, Perfil de vendedor e Origens de contato.

**Mensagens na linguagem da oficina (26/11/2026):**
- O aviso de sucesso diz só o que aconteceu, sem "com sucesso" ("Item salvo").
- O erro diz o que não deu certo e o que fazer: "Não deu para salvar. Tente de novo." e "Algo deu errado. Tente de novo.", no lugar de "Ocorreu um erro".
- Busca sem resultado: "Nada encontrado".
- Termos do negócio e nomes de tela não mudam.

**Modelos de página por tipo de tela (26/11/2026):** cada tipo de tela tem a sua composição, e nem tudo é tabela.

| Tipo | Modelo | Exemplo |
|---|---|---|
| Painel | Bento: títulos de grupo e um cartão por indicador, com um destaque de duas linhas por grupo | Painel |
| Lista | Cabeçalho, filtros numa linha e tabela; no celular, a linha resume as colunas escondidas | Orçamentos, Clientes, Despesas fixas |
| Objeto (detalhe) | Título do objeto, ações em cartões no topo e seções recolhíveis; o item abre com as etapas | Orçamento #1-T1 |
| Composição | Rota: cada etapa é um marco na cor do setor, ligado ao seguinte | Composição do produto |
| Hub | Lista de linhas na ordem em que as telas se configuram (há uma sequência lógica), cada uma com ícone, nome, estado e o botão à direita | Configurações |
| Entrada | Imagem e formulário em duas colunas, com a marca configurável | Login, cadastro, senha |

**Uma ação de destaque por tela:** a cor da marca vai só na ação principal do cabeçalho. Os hubs de configuração e importação usam o botão secundário em cada linha, e o botão de buscar da tabela também é secundário. Despesa não é erro: "Nova despesa fixa" usa a cor da marca, e o carmim fica para o que apaga ou cancela.

### 6.12 Tempo: `DurationInput` (decidido em 03/10/2026)

Todo campo de tempo da composição (tempo da mão de obra, tempo mínimo, preparo, campo tempo da venda) usa `src/components/common/DurationInput.tsx`: **relógio** (`IconClock`) à esquerda e valor em **h:mm** ("0:10", "1:30"); aceita só minutos ("45") e reescreve em h:mm ao sair do campo. O estado guarda **minutos**; `null` é "sem valor". Nunca rotular tempo como "(min)" ao lado de outro "(min)": o rótulo é "Tempo (h:mm)" e "Tempo mínimo (h:mm)". **Mão de obra não tem perda**: o campo "Perda (%)" some quando o recurso é tempo.

### 6.13 Modal de precificação do recurso (alinhado ao Figma em 03/10/2026)

`src/app/(app-sidebar)/precificacao/components/EditPriceModal.tsx` é o modal único de preço de material, variação, máquina, mão de obra e produto (PR-2, DC-6). Desenho: dois **cartões de regra** lado a lado (Preço variável com `IconPercentage`, Preço fixo com `IconCurrencyReal`), `FeaturedIcon size="sm" rounded` à esquerda e marcador `IconCircleCheckFilled`/`IconCircle` à direita; o selecionado usa `border-brand bg-success-25`. Campos: Setor e Unidade comercial desabilitados, Média de venda com a unidade como sufixo, Lucro (%) e Preço de venda (R$) — no variável o lucro é digitado e o preço calculado, no fixo o inverso. À direita, **Resumo de precificação** com percentual e valor por linha, nas cores: preço `text-blue-600`, custo `text-warning-600`, tributação, custo financeiro e comissão `text-error-700`, lucro `text-success-700` (vermelho se negativo); e **Estimativa do mês** (custo e venda × média de venda). Rodapé: Cancelar `outline` e Salvar com `RightIcon={IconCircleCheck}`. Nunca mostra "markup" (DC-13).

O diretório `src/app/sandbox/` tem uma página de demonstração por componente novo (status-tags, table-cells, resource-cards, inputs, modal…). Use como vitrine, mas confira o componente no código antes de copiar: parte do sandbox foi escrita direto do Figma e usa hexadecimais.

---

## 7. Dinheiro, números e unidades

- **Todo valor monetário trafega em centavos (inteiro).** `formatCurrencyToBrl(value)` divide por 100 e formata em `pt-BR`. Nunca faça `toFixed(2)` direto no valor.
- Entrada de valor: `FormCurrencyInput` / `FormBrlInput` (`react-number-format`); conversões por `parseCurrencyToCent`, `brlToFloat`, `floatToBrl`.
- Comparações de fechamento de conta usam tolerância de 1 centavo — o `> 1` que aparece no código é R$ 0,01, não R$ 1,00.
- Medidas: milímetros internamente, com `metersToMillimeters`, `millimetersToMeters`, `calculateAreaFromMillimeters`.
- **Medida na tela (28/10/2026):** vírgula decimal, até três casas e sem zeros à direita; o sinal de multiplicação é `×` com espaço dos dois lados; a unidade vem uma vez, no fim; quantidade e medida separadas por ` · `. Exemplos: "4 un · 1 × 0,5 m", "2 un · 3 m", "1 × 0,5 m". Nunca "1x0.5" nem "1 x 0,5m". Na lista do orçamento, na OS e no PDF o texto sai de `generateFormattedQuantityDetails`; número solto, de `formatMeasureNumber` (`src/lib/quotation-display-utils.ts`).
- Quantidade sem valor conhecido mostra `-`; **valor não calculado nunca é exibido como R$ 0,00**.
- Percentual com uma casa, valor com duas.
- Colunas numéricas alinhadas à direita; texto à esquerda.

---

## 8. Dados: busca, criação e invalidação

Server Actions genéricas em `src/actions/_cruds.ts`. **Use as versões novas** — `getData`, `getItem`, `createItemNew`, `updateItemNew`, `putItemNew`, `deleteItemNew`, `deleteWithBody`. As versões `getDataOld`, `getItemOld`, `createItem`, `updateItem`, `deleteItem` estão marcadas no próprio arquivo como "não usar mais" e só continuam por causa de telas antigas.

Leitura com react-query:

```ts
const { data, isLoading } = useQuery({
  staleTime: Infinity,
  queryKey: ['material-list', searchParams],
  queryFn: () => getData({ route: '/material', filters }),
})
```

- `queryKey` no padrão `['<recurso>-list', searchParams]`, `['<recurso>', id]`, `['<recurso>-totals']`.
- Depois de gravar, invalide **a lista e os totais** (as abas mostram contagem):

```ts
queryClient.invalidateQueries({ queryKey: ['material-list'] })
queryClient.invalidateQueries({ queryKey: ['materials-totals'] })
```

- As actions devolvem `{ success, data, message }`; trate `success === false` com `toast.error(res.message)`.
- Filtro, aba, busca e página vivem na **URL**, não em estado local — isso mantém o link compartilhável e o botão voltar funcionando.

---

## 9. Permissões e planos

**Permissão** no formato `<área>:<recurso>:<ação>` (`register:client:view`, `sale:quotation:edit`), catalogadas em `src/consts/permissions.ts`. `usePermissions` já implementa duas regras: administrador tem tudo, e `edit`/`create`/`delete` implicam `view`.

Aplicação em três níveis, todos obrigatórios:

1. **Rota** — `PermissionGate` no `page.tsx`, com `fallback` explicando a restrição.
2. **Ação** — cada botão que cria, edita, exclui ou exporta dentro do seu `PermissionGate`.
3. **Menu** — o item em `src/consts/nav.ts` recebe `permission` (e `requireAllPermissions` quando precisar de todas).

**O plano de cada permissão (17/11/2026).** Na tela de cargos, a permissão liberada por um plano acima do START leva uma etiqueta com o nome do plano (Lite, Pro, Elite, Full), lida do mapa público chave → plano (`usePlanCatalog`). A cada plano novo entram permissões novas, e a etiqueta diz de onde cada uma veio. Permissão nova de tela com plano entra em `PERMISSION_FEATURES` (cargos › Permissions) com a mesma chave do menu.

**Permissões principais e avançadas (17/11/2026).** Na tela de cargos, as permissões por módulo (ver, criar, editar, excluir) ficam à vista; as permissões específicas de uma ação sensível (ex.: **Liberar sem pagamento**, **Cancelar venda paga**) ficam em **"Permissões avançadas"**, sanfona fechada (ver 5.5), com o padrão de fábrica seguro (só o administrador).

**Valores monetários** dependem de `values:values:view` **somada** à permissão do módulo. Toda tela nova que mostre custo, preço ou margem precisa respeitar isso.

- **Em tela de cadastro** (materiais, processos, contas), o cadastro continua acessível e só o número fica oculto: use o formatador `useMoney` (`src/hooks/useMoney.ts`), que mostra "••••••" para quem não tem a permissão.
- **Exceção — a frente de caixa** (decidido em 26/09/2026): o operador de caixa vê os valores do caixa com a permissão da própria tela (`financial:pdv:view`), porque recebe dinheiro o dia todo; custo, relatórios e fluxo financeiro continuam exigindo `values:values:view`. O **controle de caixa**, que mostra o saldo das contas da empresa, exige.

**Plano contratado** é outra dimensão: `usePlanFeatures` lê `session.company.plan.features`.

- Trecho de tela: `<FeatureGate features={['product_composition']}>`.
- Tela inteira: `UpgradeFallback` (cadeado + "Fazer Upgrade" para `/assinatura`).
- Menu: `requiredModule` no item de `nav.ts`.
- Nomes de feature ficam em `src/consts/features.ts`; recurso novo do PRO/ELITE/FULL entra lá antes de ser usado.

Regra de produto: recurso fora do plano **não some da vida do usuário sem explicação** — ou o item não aparece no menu, ou a tela aparece com o `UpgradeFallback`. O que não se faz é mostrar o botão e falhar no clique.

---

## 10. Texto e microcopy

> Regras completas, com a análise do texto que já está em produção, em [copy-e-tom-de-voz.md](copy-e-tom-de-voz.md). O resumo abaixo é o mínimo.

- Tudo em **pt-BR**, com acentuação correta, inclusive rótulos de coluna e mensagens de erro.
- Título de página: substantivo no plural ("Patrimônios", "Materiais", "Base de custos").
- Botão: verbo + objeto ("Novo material", "Salvar edição", "Excluir selecionados"). Enquanto envia: gerúndio ("Cadastrando...").
- Confirmação destrutiva diz o efeito: "Esta ação não poderá ser desfeita."
- **Excluir × inativar**: o sistema só oferece *excluir* para o que não tem histórico; registro com histórico é *inativado*. O rótulo precisa refletir o que de fato acontece.
- Erro de campo explica o que fazer, não a regra técnica.

---

## 11. Responsividade

- Breakpoint de corte é `lg` (1024px). A sidebar vira `MobileHeader`/`MobileSidebar` abaixo dele.
- Barras de filtro de relatório hoje usam `hidden lg:block` — no celular o relatório abre no período padrão. Ao criar tela nova, prefira **mover o filtro para um `Sheet`** a escondê-lo; se esconder, registre a pendência.
- Tabela larga rola horizontalmente (o `Table` já vem embrulhado em `overflow-auto`); não encolha a fonte abaixo de `text-sm`.
- Alvo de toque mínimo de 40px — é a altura padrão de botão e input, mantenha.
- `Topbar` já quebra em duas linhas com `flex-wrap`; CTAs no celular ocupam a linha inteira.

---

## 12. Acessibilidade

- Botão de ícone sempre com `aria-label` (o `ActionButton` faz isso a partir do `tooltip`).
- `DialogTitle` obrigatório; quando não houver descrição, use `<DialogDescription className="sr-only" />` — Radix reclama sem isso.
- Campo sempre com `<Label htmlFor>`; os componentes `Form*` já ligam label, controle e mensagem de erro.
- Não use cor como único sinal: status leva texto junto do badge.
- Ordem de foco segue a ordem do DOM; nada de `tabIndex` positivo.

---

## 13. Registro de uma tela nova

1. Criar a rota em `src/app/(app-sidebar)/<modulo>/<recurso>/`.
2. Adicionar as permissões em `src/consts/permissions.ts` (elas alimentam a matriz de Cargos em Configurações).
3. Adicionar a feature do plano em `src/consts/features.ts`, se o recurso for de PRO/ELITE/FULL.
4. Registrar no menu em `src/consts/nav.ts`, com `icon`, `title`, `path`, `permission` e `requiredModule`.
5. Criar os objetos de status em `src/consts/`.
6. Conferir os quatro estados da tela: carregando, vazia, com dado, sem permissão.

---

## 14. Inconsistências conhecidas do código (não propagar)

Levantadas no próprio código; **telas novas não devem repetir**:

1. **Hexadecimais no lugar de tokens** em `ui/data-table.tsx`, `ui/input.tsx`, `ui/status-tag.tsx` e várias páginas do sandbox (`#eaecf0`, `#101828`, `#667085`). Use `border-gray-200`, `text-gray-900`, `text-gray`.
2. **Duas famílias de variantes** em `Button` e `Badge` (legada × "new Figma DS"). Enquanto não houver migração decidida, siga a legada (seção 6.1) e não misture as duas na mesma tela.
3. **`getDataOld` e irmãos** ainda em uso em telas antigas; em tela nova, só as versões novas.
4. **`use-toast`** (Radix) coexistindo com `sonner`; use `sonner`.
5. **Fontes `font-text-*`** do export do Figma sem uso real; ignore.
6. **Filtros escondidos no celular** (`hidden lg:block`): padrão herdado, não o desejado.

Cada um desses vale como candidato a item da lista de pendências; anote no pull request e o Maicol registra.

---

## 14.1 Segurança

Toda tela nova segue também o [seguranca.md](seguranca.md): **cálculo no servidor** (SEG-1), **listagem com limite** (SEG-2), **exportação com permissão e marca de origem** (SEG-3) e **permissão própria nas telas de método** — composição, base de custos, precificação e configurações produtivas (SEG-6).

## 14.2 Idioma e país

Regra de construção adotada em 23/09/2026, junto com a área 10 ([idioma-e-pais.md](regras-de-negocio/areas/10-idioma-e-pais.md)). O sistema atende só o Brasil e **não há projeto de internacionalização em andamento** — o que existe é a intenção. Por isso a regra não é traduzir nada agora; é **não criar dívida nova** enquanto as telas do PRO, ELITE e FULL são construídas.

**O que a tela nova faz:**

- **valor em dinheiro** sai por `formatMoney` (`src/lib/utils.ts`), que lê moeda e formato da configuração de país. Nunca escrever `"R$"` no meio do texto nem `Intl.NumberFormat('pt-BR', …)` direto;
- **documento da empresa e do cliente** usa o rótulo da configuração (`companyDocumentLabel`, `personDocumentLabel`), em vez de escrever "CNPJ" na tela quando o campo é genérico. Onde a regra brasileira é o assunto — validação de CNPJ, nota fiscal —, escrever normalmente: é regra do país mesmo;
- **módulo que só existe por causa da legislação** (nota fiscal, encargos da folha, busca por CEP) fica atrás de `currentCountry().modules`, do mesmo jeito que um recurso de plano fica atrás do `FeatureGate`;
- **nada de condição por país espalhada.** Se aparecer a necessidade de `if (país === 'BR')`, o certo é acrescentar um campo à configuração de país e ler esse campo.

**O que a tela nova não precisa fazer:** extrair texto para arquivo de tradução. Isso só faz sentido quando o mecanismo de idioma entrar, e vale para o sistema inteiro de uma vez.

## 15. Checklist antes de dar a tela por pronta

- [ ] Tipo de tela identificado e anatomia da seção 5 seguida.
- [ ] Nenhum hexadecimal: só tokens do Tailwind.
- [ ] `PermissionGate` na rota **e** em cada ação; `values:values:view` onde há dinheiro.
- [ ] `FeatureGate` ou `UpgradeFallback` se o recurso é de plano superior; feature declarada em `features.ts`.
- [ ] Item de menu com permissão e módulo.
- [ ] Quatro estados cobertos: carregando (skeleton), vazio (qual dos três), com dado, sem permissão.
- [ ] Filtro, aba, busca e página na URL.
- [ ] Valores em centavos, formatados por `formatMoney`, sem `"R$"` escrito na tela; "não calculado" ≠ "R$ 0,00" (§14.2).
- [ ] Módulo que existe por causa da legislação atrás de `currentCountry().modules` (§14.2).
- [ ] Ação destrutiva com `useAlertDialog` e toast de resultado.
- [ ] Invalidação de lista **e** totais depois de gravar.
- [ ] Textos em pt-BR acentuados; botões verbo + objeto.
- [ ] Botão de ícone com `aria-label`; modal com `DialogTitle`.
- [ ] Totais de dinheiro fora da tela principal, atrás de "Mostrar totais", compactos (§17.1); abas no `Topbar` com estado na URL (§17.2).
- [ ] Testado em 390px de largura.
- [ ] Regras de segurança do [seguranca.md](seguranca.md) atendidas: cálculo no servidor, listagem com limite, exportação marcada e permissão da tela de método.
- [ ] PRO, ELITE e completo: cadastro, montagem e complementos separados; consulta fora das abas; ferramenta fora da montagem (§19).

---

## 17. Padrões consolidados na revisão de 01/10/2026

Revisão de todas as telas novas (PRO, ELITE, FULL e LITE) contra este documento e contra as regras de cada área. O que se repetia em mais de uma tela virou padrão; o que estava fora do padrão foi corrigido no mesmo dia.

### 17.0 Funções semelhantes, telas iguais (orientação do time, 01/10/2026)

O sistema tem muitos recursos; o que faz ele caber na cabeça é a **unidade gráfica e de lógica**: duas funções parecidas se parecem na tela e se comportam igual, e quando possível **são o mesmo componente**. O time pediu que isso seja levado em conta em tudo, sem tratar como regra fechada: cada par abaixo pode ser revisto, mas a direção é esta.

| Par | O que é igual | Onde |
|---|---|---|
| **Produto ↔ Processo** | lista com abas no `Topbar`; linha com o ícone da composição e o lápis; diálogo em abas (**Produto/Processo · Composição · Uso ou Dados fiscais**), mesmo cabeçalho, mesmo rodapé (Inativar à esquerda, Fechar/Salvar à direita); criar salva e **reabre na Composição**; a tabela de linhas (recurso, consumo, cálculo, custo, venda) e os diálogos de linha, opções e regras são **os mesmos arquivos** | `produtos/components/NewProduct.tsx`, `processos/components/NewProcess.tsx` (`ProcessDialog`), `ProcessEditor` por seção |
| **Baixa no Fluxo ↔ Receber no caixa ↔ Cobrar na venda rápida** | o mesmo formulário (forma, banco, conta, valor, valor recebido, saldo), um componente (`PaymentSplit`). O caixa **não tem data**: o recebimento é agora, no caixa aberto; e dinheiro **não escolhe banco nem conta**: vai para a gaveta e, no fechamento, para a conta Caixa | `frente-de-caixa/components/PaymentSplit.tsx` |
| **Fechar a frente de caixa ↔ Fechar o dia da conta** | a mesma conferência (esperado · contado · diferença, tolerância, quebra) e o mesmo campo de observação, obrigatório quando a diferença fica fora da tolerância; um componente | `financeiro/_components/cash/CashCountCheck.tsx` |
| **Sangria/Suprimento ↔ Nova despesa/Nova receita** | cabeçalho com ícone destacado (vermelho sai, verde entra), origem e destino, motivo | `CashDialogs.tsx`, `CashDayDialogs.tsx` (`Shell` com ícone) |
| **Diálogos do financeiro** | todos com o cabeçalho do Fluxo financeiro: `FeaturedIcon` + título + descrição; `MoneyInput` único | idem |

O que ainda **não** é o mesmo componente, e está na lista para discutir (backlog §0): sangria/suprimento × transferência entre contas; ajuste do controle de caixa × nova receita/despesa; abrir caixa (frente × conta).

### 17.1 Totais escondidos por padrão (financeiro e qualquer tela com saldo)

Decidido pelo time em 30/09/2026 para o financeiro e aplicado em **Fluxo financeiro, Controle de caixa, Contas bancárias e Frente de caixa**: cartões grandes de valor **não ficam na tela principal**. O total aparece atrás do botão **"Mostrar totais"** (`IconEye`/`IconEyeOff`, `ActionButton size="iconMd" variant="neutralOutline"`, no `secondaryCta` do `Topbar`) e, quando aparece, é **compacto** (`text-sm`, sem cartão). Na frente de caixa os valores só aparecem no fechamento. O botão fica atrás de `values:values:view`.

**Onde não vale:** as telas de método (Base de custos, Precificação, Composição do produto), em que o número é o conteúdo da tela e já exige a permissão de valores. O contador de uma lista (quantas ordens, quantos itens) também não é total de dinheiro.

### 17.2 Abas no `Topbar`, com contagem e estado na URL

Toda lista com abas usa `Topbar tabs` (`TabNavType[]`, com `count`) e `paramName`, nunca uma fileira de `Button` com `useState`. Aplicado em 01/10/2026 na **Frente de caixa** (`?aba=`) e no **Controle de caixa** (`?status=`). Dentro de um diálogo ou de um painel (a escolha "Entrada / Saída" do ajuste, o filtro por setor do painel de acrescentar), o `Tabs` ou os botões locais continuam valendo: ali o estado é do diálogo.

### 17.3 Ordenação e ícones de ação do financeiro

- **Ordenação** de uma lista por data: o mesmo botão do Fluxo financeiro (`IconSortAscending`/`IconSortDescending`), com `?sort=asc|desc` na URL (`updateFilterParam`).
- **Ícones por ação**, iguais em todas as telas do financeiro (`src/consts/receivables.ts`): polegar para baixo = previsto / a receber; polegar para cima = realizado / receber o restante; ciclo (`IconRefreshDot`) = parcelas e faturar; lixeira = cancelar; lupa = detalhe; balão = observações; relógio = histórico.
- **Formulário de recebimento**: `PaymentSplit` é um componente só (caixa e venda rápida), e "faturar para o cliente" usa os campos do lançamento a receber do Fluxo financeiro.

### 17.4 Fluxo de etapas

Ver §6.9: `FlowCanvas` é o desenho de qualquer composição com dependência. A composição do produto e o item montado no orçamento usam o mesmo componente e o mesmo diálogo "o que vem depois?".

### 17.5 Dinheiro

`formatCurrencyToBrl` passou a delegar para `formatMoney` (moeda e formato da configuração de país). As 117 chamadas nas telas novas continuam válidas; em tela nova, chame `formatMoney` direto, ou `useMoney` quando o valor depende da permissão. O prefixo de moeda nos campos de entrada (`startAdornment`) continua escrito, até a configuração de país expor o símbolo.

### 17.6 Mapa das telas novas e o que cada uma usa

| Tela | Rota | Tipo (§5) | Gate de rota | Estado na URL |
|---|---|---|---|---|
| Base de custos (7 abas) | `/base-de-custos/*` | relatório/painel | `layout.tsx`: `cost:base:view` + `values:values:view` + `cost_base` | aba por rota, `?mes=` |
| Precificação (5 abas) | `/precificacao/*` | listagem | `layout.tsx`: `cost:pricing:view` + `values:values:view` | aba por rota, `?status=` |
| Patrimônios, grupos, detalhe | `/configuracoes/empresa-e-sistema/patrimonios` | listagem + detalhe | `page.tsx` | `?status=` |
| Materiais | `/configuracoes/produtos/materiais` | listagem | `page.tsx` | `?status=`, `?search=` |
| Processos | `/configuracoes/produtos/processos` | listagem + diálogo em abas (Processo · Composição · Uso), igual ao produto | `page.tsx` + `cost_base` | `?status=` |
| Processo, página | `/configuracoes/produtos/processos/[id]` | detalhe (método), o mesmo editor da aba | `page.tsx` + `cost_base` | — |
| Produto (diálogo Novo/Editar) | `/configuracoes/produtos` | formulário em abas: Produto · **Composição** (PRO+, `cost_base`) · Dados fiscais | `page.tsx`; aba por feature | — |
| Composição do produto | `/configuracoes/produtos/[id]/composicao` | detalhe (método) | `page.tsx` + `product_composition` | `?variacao=` | (a mesma composição, em página, para o método) |
| Orçamento: composição, resultado, proposta | `/vendas/orcamentos/[id]/composicao`, `/resultado` | detalhe | `page.tsx`; resultado exige `cost:pricing:view` | — |
| Frente de caixa | `/financeiro/frente-de-caixa` | listagem | `page.tsx` + `pdv_screen` | `?aba=`, `?sort=` |
| Controle de caixa | `/financeiro/controle-de-caixa` | listagem | `page.tsx` + `cash_control` | `?status=`, `?conta=`, `?sort=` |
| Contas bancárias | `/configuracoes/financeiro/contas-bancarias` | listagem | `page.tsx` | — |
| Venda rápida (configuração) | `/configuracoes/vendas/venda-rapida` | configuração | `page.tsx` | — |
| Estoque, entrada de nota | `/estoque`, `/estoque/entrada-de-nota` | listagem | `page.tsx` + feature | `?status=` |
| Produção: gerenciador, projetos, ficha, produtividade | `/producao/*` | painel + detalhe | `page.tsx` + feature | `?gerenciador=`, `?status=` |
| Vitrines | `/sandbox/*` | — | sessão | — |

**Ainda em vermelho (decidido e não construído):** Agenda de entrega como quadro (PCP-7) e a entrada automática de notas (ALT-20, depende da Migrate). A importação de lista de materiais (IMP-1) foi construída em 01/10/2026.

---

## 16. Manutenção deste documento

Este arquivo descreve o que o código faz hoje. Quando uma decisão mudar o padrão — por exemplo, migrar para as variantes novas de botão, ou trocar o comportamento do filtro no celular —, a mudança entra primeiro como decisão (o Maicol registra) e só depois é refletida aqui, com a data. Padrão sem decisão registrada não vira regra.

---

## 18. Padrões fixados na revisão de layout de 03/10/2026

Revisão visual de todas as telas contra o [`design.md` da raiz](../design.md) (tokens e componentes do Figma). O inventário completo, o que mudou por área e as decisões a revisar estão em [revisao-layout-2026-10-03.md](revisao-layout-2026-10-03.md). O que segue é o que passou a valer; onde contradiz um trecho anterior deste documento, vale esta seção.

### 18.1 Medidas dos componentes compartilhados

| Componente | Medida fixada | Onde |
|---|---|---|
| Botão | alturas `sm` 32 · `default` **40** (era 44; igualado ao campo em 05/10/2026) · `lg` 56; raio 8; texto Semibold 14 em todos os tamanhos; primária `default` (Brand/500, hover 700), neutra `neutralOutline` (borda 2 px Gray/300, texto Gray/500), perigo `error`; botão de ícone `icon` 40 × 40 | `ui/button.tsx` |
| Campo (input, select, textarea, datepicker, selects assíncronos) | altura **40 px**; borda Gray/300; sombra `xs`; texto 14 Gray/900; placeholder Gray/400; foco **borda Brand/300 + anel 4 px Brand/50**; erro borda Error/300 + anel Error/100 | `ui/input.tsx`, `ui/select.tsx`, `ui/textarea.tsx`, `common/date-picker.tsx`, `common/form/*` |
| Rótulo / dica / erro | rótulo Medium 14 Gray/700; dica 12 Gray/500; erro 12 Error/500; gap de 6 px entre rótulo, campo e dica (`FormItem space-y-1.5`) | `ui/label.tsx`, `ui/form.tsx` |
| Abas segmentadas (`Tabs variant="pill"`) | container Gray/200, padding 4, gap 4, raio 8; aba 34 px, raio 4, Medium 14; ativa branca com `shadow-sm-strong` e texto Gray/700 | `ui/tabs.tsx` |
| Abas sublinhadas (`Tabs` padrão) | só **dentro de card**; texto Semibold 14 (era 13) e tokens no lugar dos hexadecimais | `ui/tabs.tsx` |
| Badge | raio pílula; texto Medium 12 em todos os tamanhos (o `sm` deixou os 10 px); ponto de 8 px | `ui/badge.tsx` |
| Card | borda Gray/200, **raio 12** (`rounded-xl` é o padrão; não repetir na tela); cabeçalho `CardHeader` padrão `py-5 px-6`; conteúdo de tabela `p-0`, de formulário `p-6` | `ui/card.tsx` |
| Modal | corpo branco, sombra `xl`, raio 12; cabeçalho Gray/100 com borda inferior Gray/300 e padding 24, **sempre** com `FeaturedIcon variant="neutralOutline"` (40 px) + `DialogTitle`; rodapé com borda superior, padding 24, botões à direita com gap 16: `neutralOutline` (Cancelar) + primária; X do Tabler | `ui/dialog.tsx` |
| Tabela | cabeçalho Gray/50 com texto 12 Gray/500 (já vem do `TableHeader`); linha com borda Gray/100; célula `py-4 px-6` | `ui/table.tsx` |
| Paginação | Anterior/Próximo nas pontas (`neutralOutline`), números 40 × 40, ativa Brand/50 + Brand/700 | `ui/pagination.tsx` |
| Estado vazio | ícone circular `borderedLight` de 64 px, título Semibold 16, texto Gray/500 | `common/TableEmptyState.tsx` |
| Ícone de destaque | 40 px, raio 10 (`rounded-10`) | `ui/featured-icon.tsx` |
| Página | título Semibold 18 Gray/900 no `Topbar`; corpo com padding 20 no topo; blocos separados por `space-y-5` | `common/Topbar.tsx`, `(app-sidebar)/layout.tsx` |

Tokens acrescentados ao Tailwind: `shadow-xs` … `shadow-3xl` e `shadow-sm-strong` (valores do Figma), `rounded-10`, `gray-60`.

### 18.2 Uma ação, um ícone (Tabler)

| Ação | Ícone | Observação |
|---|---|---|
| Ver / detalhe | `IconSearch` | clientes, fornecedores e admin deixam o olho |
| Editar (renomear, lançar ajuste) | `IconPencil` | sai `IconEdit`, `IconUserEdit` |
| Excluir / remover | `IconTrash` com `variant="errorGhost"` | sai `IconTrashX`, `IconMinus`, lucide `Trash2` |
| Novo / adicionar | `IconPlus` | um só, no botão e no cabeçalho do diálogo; sai `IconCirclePlus`, `IconSquarePlus`, `IconFolderPlus`, `IconCalendarPlus` |
| Duplicar | `IconCopy` | sai `IconCopyPlus` |
| Concluir / finalizar / aprovar | `IconCircleCheck` | sai `IconProgressCheck` |
| Salvar (submit de modal) | `IconCircleCheck` à direita | o mesmo ícone de concluir: aceito, porque "Salvar" é sempre texto |
| Imprimir (qualquer via) | `IconPrinter` | também nos botões de confirmação "Imprimir" |
| Observações | `IconMessage` | no botão e no cabeçalho do diálogo |
| Histórico | `IconHistory` | **substitui o "relógio" do §17.3**: o código inteiro já usava `IconHistory` |
| Parcelas / faturar | `IconRefreshDot` | sai `IconMoneybag` |
| Baixa / receber | `IconThumbDown` previsto · `IconThumbUp` realizado | via `src/consts/receivables.ts` (§17.3) |
| Reabrir | `IconArrowBackUp` | sai `IconRestore` em "Reabrir folha" |
| Reativar / ativar | `IconRestore` | sai `IconPlayerPlay`, `IconPower`, `IconCirclePlus` "Ativar" |
| Inativar / cancelar documento | `IconBan` | em listagem e detalhe (venda, OS, NF, projeto); no financeiro, cancelar lançamento continua lixeira (§17.3) |
| Fechar (X de modal) | `IconX` | só o X do canto e "Limpar seleção" |
| Voltar | `IconArrowLeft` | nunca `IconArrowBackUp` |
| Buscar | `IconSearch` | campo e botão; sai lucide `Search` |
| Exportar | `IconDownload` | |
| Ordenar | `IconSortAscending` / `IconSortDescending` | |
| Mostrar / ocultar totais | `IconEye` / `IconEyeOff` | |
| Recolher / expandir | `IconChevronRight` fechado / `IconChevronDown` aberto | |
| Tamanho | 20 px em botão de ação de tabela (`ActionButton`), 24 px em botão com texto e na sidebar, 16 px em chevrons | |

Biblioteca única: `@tabler/icons-react` (+ `CustomIcons.tsx`). As telas de negócio não importam mais `lucide-react`; os `ui/*` do shadcn que ainda importam (`select`, `command`, `calendar`…) ficam para uma rodada própria.

### 18.3 Termos únicos

| Caso | Termo | Em vez de |
|---|---|---|
| Gatilho e título do modal de criação | **Novo / Nova X** | Adicionar X, Criar X, Acrescentar X |
| Submit do modal de criação | **Cadastrar X** (entidade de cadastro) ou **Salvar** | Criar X |
| Submit de edição | **Salvar** | Salvar edição, Salvar alterações, Salvar Configuração |
| Enquanto envia | **Salvando...** / **Cadastrando...** | Criando..., Aguarde... |
| Recusar formulário ou confirmação | **Cancelar** (`neutralOutline`) | Voltar |
| Voltar | só quando volta de fato a uma etapa (wizard) | |
| Fechar | só em diálogo de leitura ou de resultado (importação, detalhe, relatório) | |
| Adicionar | só linha dentro de um formulário já aberto (endereço, responsável, parcela, item) | |
| Lançar | só no financeiro (movimentação, ajuste, folha, despesa fixa) | |
| Coluna / filtro de estado do registro | **Status** | Situação |
| Fase do fluxo de venda | **Fase atual** | |
| Preço do que se vende | **Preço de venda** | Valor de venda, P.V., Venda |
| Precificação | **Preço praticado** / **Preço sugerido** / **Custo** | |
| Estado vazio (nunca houve) | **Nenhum(a) X cadastrado(a)** | Sem X cadastrados, Nenhum X criado |
| Estado vazio (aba) | **Nenhum(a) X para o status: Y** | com o status Y, Sem X para o status |
| Estado vazio (busca) | **Nada encontrado** | X não encontrado |
| Títulos de página, menu, modal, cartão e rótulo | **caixa de frase** | Title Case ("Ordens de Serviço", "Razão Social") |
| E-mail | **E-mail** | Email |
| Toast de sucesso | **objeto + particípio**, sem "!" e sem "com sucesso" | "Sucesso!" |

### 18.4 Lógica por tipo de tela

- **Listagem:** `Topbar` (título, subtítulo, ajuda, até três ações; **uma só sólida**, a de criar) → **abas segmentadas** do próprio `Topbar` quando há filtro de status (`TabNavType[]`, estado na URL; nunca fileira de `Button` nem `Tabs` solto) → um só `Card` com `TableFiltersHeader` (rótulo acima do campo) → `Table` → `CardFooter` com `TablePagination`. Ação em lote é secundária (`neutralOutline`).
- **Detalhe:** `Topbar` com `previousPage`, `supportText` e `badge`; abas do registro como **segmentadas** logo abaixo (`Tabs variant="pill"` com `Link`); cards de ação (`CustomButton`) na linha seguinte quando houver; cards de seção com `CardHeader` de ícone de destaque.
- **Formulário em modal:** cabeçalho com ícone de destaque, corpo com `<form id>`, rodapé `neutralOutline` + primária com `form="id"`. Ação destrutiva no rodapé em `errorOutline`, nunca sólida.
- **Configuração:** `Topbar` + cards empilhados com `CardHeader`, salvar por bloco.
- **Telas de método** (Base de custos, Precificação, Composição): abas de rota segmentadas abaixo do `Topbar`; filtros de segundo nível (status, período) como **abas sublinhadas dentro do card**.
- **Painel / relatório:** `Topbar` com imprimir/exportar; filtros em card; grade de `Card p-6`.

## 19. Cadastro, montagem e complementos separados (revisão do PRO, 28/10/2026)

Decidido pelo Maicol ao revisar o processo, para valer em toda tela do PRO, ELITE e completo, aplicada **tela a tela** conforme a revisão chega nela. O LITE fica como está.

**A ordem é a de quem cadastra.** Primeiro o que a coisa é (cadastro), depois como ela é montada (composição, configurações, regras). Só então o que é consulta ou ferramenta. Misturar dado que se edita com informação que se lê obriga a pessoa a filtrar a tela o tempo todo.

1. **Cadastro e montagem são abas ou cards de edição.** Cada aba tem uma natureza só: ou se edita, ou se consulta. Uma aba que junta lista de leitura com configuração (a antiga aba Uso do processo: "Usado em" + etapas antes e depois) é dividida.
2. **Consulta não é aba.** "Usado em", histórico e contagens viram uma linha no cabeçalho ("Usado em 4 produtos · ver lista"), com a lista ao clicar.
3. **A consequência de editar fica junto da edição.** O aviso "Mudar a montagem muda N produtos" continua na composição: não é consulta, é o que acontece ao mexer.
4. **Ferramenta fica perto do que ela confere, mas fora dela.** A Simulação abre numa janela própria pelo botão "Simular" ao lado das abas da montagem, e não no meio da composição.
5. **Número calculado diz de onde vem.** Se a tabela da montagem mostra quantidade, custo ou venda, diz em que medida estão ("calculados em 1 unidade · 1 × 1 m").
6. **Pares com o mesmo tipo de nome.** "Etapas anteriores" e "Etapas seguintes", não uma frase de um lado e um nome do outro.
7. **Lista de escolha mostra o escolhido.** Em vez de todos os itens com uma caixa de marcar cada, a lista mostra só os marcados e um "+ Acrescentar" com busca pelo trecho digitado (sem a busca aproximada letra por letra).

8. **Um registro, um lugar.** O lápis da lista abre o registro inteiro, em abas: cadastro e montagem juntos. Não há uma segunda entrada (lupa, página de detalhe) com outra parte da edição. A lupa fica só onde existe um detalhe que é só leitura, como a venda e o cliente. Ações do registro (vender, inativar) vão para o rodapé da janela. *(28/10/2026, no patrimônio)*

Aplicada em: diálogo do processo (Processo | Composição | Etapas) e janela do patrimônio (Patrimônio | Configurações produtivas | Custos | Leituras). Próximas candidatas: composição do produto (a Simulação ainda fica no topo, e a lista tem a página e o lápis), a página da composição do processo, que repete o diálogo, e a precificação.

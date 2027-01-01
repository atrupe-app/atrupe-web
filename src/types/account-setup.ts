// A configuração inicial conduzida pelo assistente (31/12/2026): o progresso
// que a API confere nos dados da conta e as respostas de cada passo.

export type SetupStep =
  | 'business'
  | 'prices'
  | 'company'
  | 'logo'
  | 'quotation'
  | 'live'

interface StepState {
  done: boolean
  // Deixado para depois; o passo pronto nunca vem assim
  skipped: boolean
}

export interface SetupQuotation {
  id: string
  // Como o sistema mostra: "1-T1", o número e o código da série
  reference: string
  client: string | null
  series: string | null
  training: boolean
  items: number
  // Centavos; nulo para quem não vê valores
  value: number | null
}

export interface SetupSteps {
  business: StepState & { sectors: number; products: number }
  prices: StepState & {
    priced: number
    // Os que seguem com o preço de fábrica
    pending: number
  }
  company: StepState & { name: string | null; withoutCnpj: boolean }
  logo: StepState
  quotation: StepState & {
    // Nulo também quando o treino foi apagado: o passo continua pronto
    quotation: SetupQuotation | null
  }
  live: StepState & { series: string | null }
}

// Quem nunca abriu a conversa, ou já a encerrou, recebe os passos nulos
export interface SetupProgress {
  open: boolean
  closed: boolean
  done: number
  total: number
  next: SetupStep | null
  steps: SetupSteps | null
}

// --- O que a empresa faz ------------------------------------------------------

export type SetupOption =
  | 'banner'
  | 'cartao'
  | 'placa'
  | 'brinde'
  | 'corte'
  | 'rotulo'
  | 'roupa'
  | 'display'
  | 'instala'
  | 'arte'
  | 'painel'
  | 'outra'

export interface SetupBaseProduct {
  code: string
  name: string
  group: string
  unit: string
  // Já está no cadastro da conta
  added: boolean
}

export interface SetupSector {
  id: string
  name: string
  // O nome de fábrica: a empresa pode ter renomeado o setor
  base: string
  active: boolean
  products: SetupBaseProduct[]
}

export interface SetupBusiness {
  options: { key: SetupOption; codes: string[]; applied: boolean }[]
  sectors: SetupSector[]
}

// --- Preços -------------------------------------------------------------------

export interface SetupProduct {
  id: string
  name: string
  code: string | null
  sector: string
  group: string
  unitKind: string
  unit: string
  // Centavos por `quantity` unidades: 1000 é o milheiro
  quantity: number
  price: number
  // Segue com o preço de fábrica
  pending: boolean
}

export interface SetupPriceRow {
  // O trecho que a pessoa disse
  text: string
  productId: string
  name: string
  unit: string
  price: number
  quantity: number
  // SAME_AS: o preço do brilho serviu ao fosco; SIMILAR: há outros parecidos;
  // UNIT: a unidade dita não é a do cadastro
  doubt: 'SAME_AS' | 'SIMILAR' | 'UNIT' | null
  sameAs?: string
  candidates: { id: string; name: string; unit: string }[]
}

export interface SetupPriceMatch {
  rows: SetupPriceRow[]
  // O que não tem par no cadastro
  unmatched: { text: string; price: number }[]
}

// --- Começar a valer ------------------------------------------------------------

export interface SetupTraining {
  // A série em que os próximos orçamentos saem; nula se só houver a de treino
  series: string | null
  quotations: number
  value: number | null
  orders: number
  financial: number
  // Com cliente de verdade no treino, a opção marcada é guardar
  suggestion: 'keep' | 'delete'
}

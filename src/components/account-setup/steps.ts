// Os seis passos da configuração inicial (31/12/2026): a ordem, os textos e
// onde cada um se faz. A tela de boas-vindas, o cartão do painel, o balão e a
// lista do assistente leem daqui.

import { WELCOME_PAGE } from '@/config/routes'
import type { SetupProgress, SetupStep } from '@/types/account-setup'

interface StepInfo {
  step: SetupStep
  // O passo no endereço: /boas-vindas?passo=precos
  param: string
  // O nome na lista de passos
  title: string
  // Depois de "Próximo passo:"
  label: string
  // Embaixo do próximo passo, no painel
  description: string
  // O mesmo no celular, quando muda
  subtitle?: string
  // O balão ao lado do botão
  heading: string
  caption: string
  // Na lista do assistente, enquanto não está pronto
  text: string
  // Com a IA desligada, onde o texto fala em gravar ou colar
  plain?: { description: string; text: string }
  // "Fazer pela tela"
  path: string
}

export const SETUP_STEPS: StepInfo[] = [
  {
    step: 'business',
    param: 'faz',
    title: 'O que a empresa faz',
    label: 'o que a sua empresa faz',
    description: 'Marque o que você vende, e os produtos entram no cadastro.',
    heading: 'Conte o que a sua empresa faz',
    caption: 'É o primeiro passo. Leva um minuto.',
    text: 'Marque o que você vende, e os produtos entram no cadastro.',
    path: '/configuracoes/empresa-e-sistema/setores',
  },
  {
    step: 'prices',
    param: 'precos',
    title: 'Preços dos mais vendidos',
    label: 'os preços dos mais vendidos',
    description: 'Fale, escreva ou envie a tabela. Uns cinco já bastam.',
    heading: 'Faltam os preços dos mais vendidos',
    caption: 'É o próximo passo. Leva uns dois minutos.',
    text: 'Fale, escreva ou envie a tabela de preços.',
    plain: {
      description: 'Digite os preços dos que mais saem. Uns cinco já bastam.',
      text: 'Digite os preços dos que mais saem.',
    },
    path: '/configuracoes/produtos',
  },
  {
    step: 'company',
    param: 'empresa',
    title: 'Dados da empresa',
    label: 'os dados da empresa',
    description: 'Com o CNPJ, o nome e o endereço já vêm prontos.',
    heading: 'Faltam os dados da empresa',
    caption: 'É o próximo passo. Leva um minuto.',
    text: 'Com o CNPJ, o nome e o endereço já vêm prontos.',
    path: '/configuracoes/empresa-e-sistema',
  },
  {
    step: 'logo',
    param: 'logo',
    title: 'Logo na proposta',
    label: 'a sua logo na proposta',
    description: 'Envie a imagem e veja na hora como a proposta fica.',
    subtitle: 'Tire uma foto ou escolha a imagem.',
    heading: 'Falta a sua logo na proposta',
    caption: 'É o próximo passo. Leva um minuto.',
    text: 'Envie a imagem e veja a proposta na hora.',
    path: '/configuracoes/empresa-e-sistema',
  },
  {
    step: 'quotation',
    param: 'orcamento',
    title: 'Primeiro orçamento',
    label: 'o primeiro orçamento',
    description:
      'Cole um pedido que um cliente já mandou, grave ou envie uma foto.',
    heading: 'Falta o primeiro orçamento',
    caption: 'É o próximo passo. Leva uns dois minutos.',
    text: 'Cole um pedido, grave ou envie uma foto.',
    plain: {
      description: 'Monte um com os seus produtos e veja como a proposta fica.',
      text: 'Monte um com os seus produtos e veja como a proposta fica.',
    },
    path: '/vendas/orcamentos',
  },
  {
    step: 'live',
    param: 'valer',
    title: 'Começar a valer',
    label: 'começar a valer',
    description: 'Os próximos orçamentos deixam de ser treino.',
    heading: 'Falta começar a valer',
    caption: 'É o último passo. Leva um minuto.',
    text: 'Os próximos orçamentos deixam de ser treino.',
    path: '/configuracoes/vendas/series-de-venda',
  },
]

/** As cinco perguntas; "Começar a valer" é o último passo, depois delas. */
export const QUESTIONS: SetupStep[] = [
  'business',
  'prices',
  'company',
  'logo',
  'quotation',
]

export const stepInfo = (step: SetupStep) =>
  SETUP_STEPS.find((item) => item.step === step) as StepInfo

/** O endereço que abre a conversa num passo. */
export const welcomePath = (step?: SetupStep, extra?: string) =>
  step
    ? `${WELCOME_PAGE}?passo=${stepInfo(step).param}${extra ? `&${extra}` : ''}`
    : WELCOME_PAGE

/** Em andamento: aberta e com passo por fazer. */
export const isSetupRunning = (setup: SetupProgress | null) =>
  !!setup?.open && !!setup.steps && setup.done < setup.total

import type {
  MotivoDaAnalise,
  ReasonDaAnalise,
} from '@/types/protecao-cadastro'

/** A chave do react-query da lista e das telas de cada conta. */
export const CONTAS_EM_ANALISE_KEY = 'contas-em-analise'

export const MOTIVO_LABEL: Record<MotivoDaAnalise, string> = {
  AUTOMATION: 'Navegador automatizado',
  DUPLICATE_PHONE: 'Celular repetido',
  SHARED_IP: 'IP repetido',
  BLOCKED_DOMAIN: 'Domínio bloqueado',
  TOUR: 'Passeio pelas telas',
  MANUAL: 'Bloqueio manual',
}

export const ETAPA_LABEL: Record<ReasonDaAnalise['stage'], string> = {
  SIGNUP: 'no cadastro',
  LOGIN: 'no login',
  NAVIGATION: 'no uso',
  MANUAL: 'pelo Super Admin',
}

/** O celular como foi guardado (só dígitos, sem o 55), com a máscara. */
export function formatarCelular(digits: string | null): string {
  if (!digits) return '-'
  if (digits.length === 11)
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
  if (digits.length === 10)
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  return digits
}

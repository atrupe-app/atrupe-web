// O último acesso da empresa nas listas de contas do Super Admin (Maicol,
// 17/12/2026): o tempo decorrido em dias e horas.

const HORA = 60 * 60 * 1000

const plural = (n: number, um: string, varios: string) =>
  `${n} ${n === 1 ? um : varios}`

/**
 * "há 3 dias e 4 horas"; com menos de um dia, só as horas ("há 5 horas");
 * com menos de uma hora, "há menos de 1 hora". Data inválida dá texto vazio.
 */
export function tempoDesde(quando: string | Date, agora: Date = new Date()) {
  const inicio = new Date(quando).getTime()
  if (Number.isNaN(inicio)) return ''
  const horasTotais = Math.floor(Math.max(0, agora.getTime() - inicio) / HORA)
  if (horasTotais < 1) return 'há menos de 1 hora'
  const dias = Math.floor(horasTotais / 24)
  const horas = horasTotais % 24
  if (dias === 0) return `há ${plural(horas, 'hora', 'horas')}`
  if (horas === 0) return `há ${plural(dias, 'dia', 'dias')}`
  return `há ${plural(dias, 'dia', 'dias')} e ${plural(horas, 'hora', 'horas')}`
}

/** As ordens das listas de contas; sem escolha, vale a data de criação. */
export const ORDENS_DAS_CONTAS = [
  { value: 'default', label: 'Data de criação' },
  { value: 'name', label: 'Nome da conta' },
  { value: 'updated_at', label: 'Últimas alterações' },
  { value: 'last_access_desc', label: 'Último acesso: mais recente primeiro' },
  { value: 'last_access_asc', label: 'Último acesso: mais antigo primeiro' },
]

/** A ordem escolhida, como o campo "Ordenar por" marca. */
export function ordemMarcada(sort?: string) {
  // O endereço antigo, com a data de criação escolhida à mão.
  if (!sort || sort === 'created_at') return 'default'
  return sort
}

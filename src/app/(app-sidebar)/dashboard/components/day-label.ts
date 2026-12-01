// "2026-12-02" → "qua" (ou "Hoje"); "02/12" para a data curta
const weekDay = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'short',
  timeZone: 'UTC',
})

export const shortDate = (key: string) => {
  const [, month, day] = key.split('-')
  return `${day}/${month}`
}

export const dayLabel = (key: string, today: string) => {
  if (key === today) return 'Hoje'
  const name = weekDay.format(new Date(`${key}T00:00:00Z`)).replace('.', '')
  return name.charAt(0).toUpperCase() + name.slice(1)
}

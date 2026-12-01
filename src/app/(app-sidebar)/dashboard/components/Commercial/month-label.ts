// "2026-10" → "out/2026"
export const monthLabel = (month: string) => {
  const [year, number] = month.split('-').map(Number)
  const name = new Intl.DateTimeFormat('pt-BR', {
    month: 'short',
    timeZone: 'UTC',
  })
    .format(new Date(Date.UTC(year, number - 1, 1)))
    .replace('.', '')
  return `${name}/${year}`
}

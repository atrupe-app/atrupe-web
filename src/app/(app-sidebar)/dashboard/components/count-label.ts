// "1 cliente", "2 clientes": o número com a palavra no singular ou no plural
export const countLabel = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`

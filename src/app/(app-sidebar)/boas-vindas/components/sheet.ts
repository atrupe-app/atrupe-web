// A planilha de preços lida no navegador (31/12/2026): acha a coluna do nome e
// a do preço, em qualquer ordem e com ou sem cabeçalho, e devolve as linhas
// com o preço em centavos. O arquivo não sobe: só o nome e o preço vão à API.

export interface SheetRow {
  name: string
  price: number
}

export const SHEET_ACCEPT =
  '.xlsx,.xls,.csv,.ods,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv'

export const SHEET_MAX_BYTES = 5 * 1024 * 1024
const MAX_ROWS = 500
const MAX_NAME = 200
const MAX_CENTS = 100_000_000
// Onde procurar o cabeçalho: planilha de cliente começa com logo e título
const HEADER_ROWS = 15

const NAME_HEADER = /produto|servi[cç]o|descri|item|nome|material/i
const PRICE_HEADER = /pre[cç]o|valor|venda|r\$|unit/i
const NOT_PRICE_HEADER = /custo|c[oó]digo|qtd|quant|estoque|margem|%/i

/** "R$ 1.234,50", "70", "70.5" e 70 viram centavos; o resto é nulo. */
export function centsOf(cell: unknown): number | null {
  let value: number
  if (typeof cell === 'number') value = cell
  else if (typeof cell === 'string') {
    const text = cell.replace(/r\$|\s|\u00a0/gi, '')
    if (!/^\d[\d.,]*$/.test(text)) return null
    value = Number(
      text.includes(',')
        ? text.replace(/\./g, '').replace(',', '.')
        : // "1.234" é milhar; "70.5" e "70.50" são reais e centavos
          /^\d{1,3}(\.\d{3})+$/.test(text)
          ? text.replace(/\./g, '')
          : text,
    )
  } else return null
  const cents = Math.round(value * 100)
  return Number.isFinite(cents) && cents > 0 && cents <= MAX_CENTS
    ? cents
    : null
}

const isName = (cell: unknown): cell is string =>
  typeof cell === 'string' &&
  /[A-Za-zÀ-ÿ]{2,}/.test(cell) &&
  centsOf(cell) === null

/** A coluna com mais células que servem; o cabeçalho certo desempata. */
function bestColumn(
  rows: unknown[][],
  fits: (cell: unknown) => boolean,
  header: RegExp,
  refused?: RegExp,
) {
  const width = Math.max(0, ...rows.map((row) => row.length))
  let best = -1
  let bestScore = 0
  for (let column = 0; column < width; column++) {
    const titles = rows
      .slice(0, HEADER_ROWS)
      .map((row) => row[column])
      .filter((cell): cell is string => typeof cell === 'string')
    const count = rows.filter((row) => fits(row[column])).length
    if (!count) continue
    const named = titles.some(
      (title) => title.length < 40 && header.test(title),
    )
    const wrong =
      !!refused &&
      titles.some((title) => title.length < 40 && refused.test(title))
    const score = count * (named ? 3 : 1) * (wrong ? 0.2 : 1)
    if (score > bestScore) {
      best = column
      bestScore = score
    }
  }
  return best
}

/** As linhas com nome e preço de uma folha da planilha. */
export function pricesFromRows(rows: unknown[][]): SheetRow[] {
  const name = bestColumn(rows, isName, NAME_HEADER)
  const price = bestColumn(
    rows,
    (cell) => centsOf(cell) !== null,
    PRICE_HEADER,
    NOT_PRICE_HEADER,
  )
  if (name < 0 || price < 0 || name === price) return []
  return rows
    .flatMap((row) => {
      const cents = centsOf(row[price])
      return isName(row[name]) && cents !== null
        ? [{ name: row[name].trim().slice(0, MAX_NAME), price: cents }]
        : []
    })
    .slice(0, MAX_ROWS)
}

/** O texto do CSV: UTF-8 ou, no que o Excel antigo salva, Windows-1252. */
function decode(content: ArrayBuffer) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(content)
  } catch {
    return new TextDecoder('windows-1252').decode(content)
  }
}

/** A folha com mais preços do arquivo; vazio quando nenhuma serve. */
export async function readPriceSheet(file: File): Promise<SheetRow[]> {
  const XLSX = await import('xlsx')
  const content = await file.arrayBuffer()
  // No CSV as células ficam como texto: a biblioteca leria "70,00" como 7.000
  const book = /\.csv$/i.test(file.name)
    ? XLSX.read(decode(content), { type: 'string', raw: true })
    : XLSX.read(content, { type: 'array' })
  return book.SheetNames.map((sheet) =>
    pricesFromRows(
      XLSX.utils.sheet_to_json<unknown[]>(book.Sheets[sheet], {
        header: 1,
        raw: true,
        defval: null,
      }),
    ),
  ).reduce<SheetRow[]>(
    (best, rows) => (rows.length > best.length ? rows : best),
    [],
  )
}

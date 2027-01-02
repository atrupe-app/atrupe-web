// Os nomes que a consulta do CNPJ devolve em maiúsculas e sem acento
// ("GRAFICA EXEMPLO LTDA"), do jeito que saem numa proposta.

const LOWER = new Set(
  'a à ao aos as às com da das de do dos e em na nas no nos o os ou para por'.split(
    ' ',
  ),
)
// Siglas de empresa e números romanos (Rua João XXIII) seguem em maiúsculas
const UPPER =
  /^(ME|MEI|EPP|EIRELI|SA|S\/A|S\.A\.?|SS|(?=[IVXL]{2})(XL|L?X{0,3})(IX|IV|V?I{0,3}))$/
// Sem vogal, mas é abreviação de palavra, e não sigla
const SHORT = new Set(['DR', 'SR', 'JR', 'STO', 'LTDA'])

/** "GRAFICA DO JOAO LTDA ME" vira "Grafica do Joao Ltda ME". */
export function tidyName(text: string | null | undefined) {
  const clean = (text ?? '').replace(/\s+/g, ' ').trim()
  // Quem já escreveu com minúsculas sabe como quer
  if (!clean || clean !== clean.toUpperCase()) return clean
  return clean
    .split(' ')
    .map((word, index) => {
      const lower = word.toLowerCase()
      if (index && LOWER.has(lower)) return lower
      if (UPPER.test(word)) return word
      // "JM", "BR": sem vogal, é sigla
      if (/^[^AEIOUÁÉÍÓÚÂÊÔÃÕÀ\d]{2,4}$/.test(word) && !SHORT.has(word)) {
        return word
      }
      return lower.replace(
        /(^|[-/('’.&])([a-zà-ÿ])/g,
        (_, before: string, letter: string) => before + letter.toUpperCase(),
      )
    })
    .join(' ')
}

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/**
 * O mesmo nome com os acentos que faltavam: "Sao Paulo", da Receita, com o
 * "São Paulo" dos Correios. Nome diferente fica como estava.
 */
export const withAccents = (text: string, reference?: string | null) =>
  reference && plain(reference) === plain(text) ? reference : text

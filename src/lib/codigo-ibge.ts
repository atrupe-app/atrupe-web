/**
 * Conferência do código IBGE do município no cadastro fiscal.
 *
 * O campo é preenchido sozinho pela busca do CEP, mas continua editável, e o
 * valor errado só aparecia muito depois: o emissor de notas recusa o cadastro
 * e a ativação do módulo fiscal fica pendente sem o cliente saber por quê.
 */

/** Os dois primeiros dígitos do código IBGE do município são os da UF. */
export const UF_PREFIXO_IBGE: Record<string, string> = {
  RO: '11',
  AC: '12',
  AM: '13',
  RR: '14',
  PA: '15',
  AP: '16',
  TO: '17',
  MA: '21',
  PI: '22',
  CE: '23',
  RN: '24',
  PB: '25',
  PE: '26',
  AL: '27',
  SE: '28',
  BA: '29',
  MG: '31',
  ES: '32',
  RJ: '33',
  SP: '35',
  PR: '41',
  SC: '42',
  RS: '43',
  MS: '50',
  MT: '51',
  GO: '52',
  DF: '53',
}

const digitos = (valor?: string | null) => (valor || '').replace(/\D/g, '')

/**
 * Devolve true quando o código serve, ou o texto do erro para o formulário.
 */
export function validarCodigoIbge(
  codigoIbge?: string | null,
  uf?: string | null,
  cep?: string | null,
): true | string {
  const ibge = digitos(codigoIbge)
  const cepLimpo = digitos(cep)
  const prefixo = UF_PREFIXO_IBGE[(uf || '').trim().toUpperCase()]

  if (!ibge) {
    return 'Informe o código IBGE do município. Ele é preenchido sozinho quando o CEP é digitado.'
  }

  if (cepLimpo && ibge === cepLimpo) {
    return 'Este é o CEP, não o código IBGE do município. O código IBGE tem 7 dígitos.'
  }

  if (ibge.length !== 7) {
    return `O código IBGE do município tem 7 dígitos, e este tem ${ibge.length}.`
  }

  if (prefixo && !ibge.startsWith(prefixo)) {
    return `Este código não pertence a ${(uf || '').toUpperCase()}, cujos municípios começam com ${prefixo}.`
  }

  return true
}

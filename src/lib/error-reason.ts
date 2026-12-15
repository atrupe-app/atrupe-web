/**
 * O motivo de uma gravação que falhou, do servidor até o aviso da tela.
 *
 * Uma server action que lança erro chega ao navegador sem a mensagem (o Next
 * a esconde em produção), e por isso os avisos diziam só "Algo deu errado.
 * Tente de novo.". As gravações antigas (`createItem`, `updateItem`,
 * `deleteItem`) passam a devolver o motivo como dado, e `comMotivo` volta a
 * lançar o erro já no navegador, com a mensagem da API (Maicol, 15/12/2026).
 */

/** Como a gravação devolve a falha, em vez de lançar. */
export type Falha = { __falha: string }

/** O erro que carrega o motivo que a API deu. */
export class ApiReasonError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ApiReasonError'
  }
}

const isFalha = (value: unknown): value is Falha =>
  !!value &&
  typeof value === 'object' &&
  typeof (value as Falha).__falha === 'string'

/** A gravação `segura` lançando de novo, com o motivo, onde foi chamada. */
export function comMotivo<A extends unknown[], R>(
  segura: (...args: A) => Promise<R | Falha>,
): (...args: A) => Promise<R> {
  return async (...args) => {
    const result = await segura(...args)
    if (isFalha(result)) throw new ApiReasonError(result.__falha)
    return result
  }
}

/**
 * O texto do aviso: o motivo da API quando o erro o traz, ou o texto padrão
 * de quem chama. Erro técnico (rede, o texto que o Next põe no lugar) fica
 * com o padrão.
 */
export function errorReason(error: unknown, fallback: string): string {
  return error instanceof Error &&
    error.name === 'ApiReasonError' &&
    error.message
    ? error.message
    : fallback
}

/* eslint-disable  @typescript-eslint/no-explicit-any */
'use server'

// As funções de acesso à API. As telas importam de _cruds.ts, que manda as
// leituras do navegador pela rota /api/leitura (B1, 03/12/2026).

// Lib Imports
import apiInstance from '@/lib/api'
import {
  FORBIDDEN_MESSAGE,
  extractApiErrorMessage,
  isGenericForbidden,
  parsePlanError,
} from '@/lib/api-error-message'
import type { Falha } from '@/lib/error-reason'
import { anotarRecusa } from '@/lib/recusa-de-leitura.server'
import { defaultRoutes } from './routes'

const defaultRoute = defaultRoutes()

/** Um motivo da recusa da aprovação pelo crédito (centavos). */
export type CreditRefusalIssue = {
  code: 'CLIENT_BLOCKED' | 'CONDITION_NOT_ALLOWED' | 'CREDIT_LIMIT_EXCEEDED'
  limit?: number
  used?: number
  requested?: number
  excess?: number
  suggestedDownPayment?: number
  fullPayment?: boolean
}

const getEmbeddedError = (payload: any) => {
  const statusCode = Number(
    payload?.statusCode || payload?.userMessage?.statusCode,
  )

  if (!Number.isFinite(statusCode) || statusCode < 400) return null

  return {
    status: statusCode,
    code: statusCode,
    message: extractApiErrorMessage(payload),
  }
}

// LISTAR ❌ Não usar mais (TODO: Excluir este depois de refatorar onde é usado)
export const getDataOld = async ({
  route,
  filters,
  perPage,
  customPath,
}: {
  route?: string
  filters?: { [key: string]: string | boolean | undefined }
  perPage?: string
  customPath?: string
}) => {
  try {
    const api = await apiInstance()

    const params = filters
      ? Object.fromEntries(
          Object.entries(filters).filter(
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            ([_, value]) =>
              value !== null && value !== '' && value !== undefined,
          ),
        )
      : {}

    if (perPage) params.limit = perPage

    const url = ((route && defaultRoute[route]) || '') + (customPath || '')

    if (!url) console.error('Rota principal não definida ou não existe:', route)

    const res = await api.get(url, { params })

    return res.data
  } catch (error: any) {
    // Re-throw Next.js redirect errors (ex: redirect('/logout') no interceptor)
    if (error?.digest?.startsWith?.('NEXT_REDIRECT')) throw error
    anotarRecusa(error?.response?.data)
    console.error(
      `Erro em getDataOld [${route}]:`,
      error?.response?.status,
      error?.message,
    )
    return null
  }
}

// LISTAR (usar sempre este em vez de getDataOld)
export const getData = async ({
  route,
  filters,
  perPage,
}: {
  route: string
  filters?: { [key: string]: string | boolean | undefined }
  perPage?: string
}) => {
  const api = await apiInstance()

  const params = filters
    ? Object.fromEntries(
        Object.entries(filters).filter(
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          ([_, value]) => value !== null && value !== '' && value !== undefined,
        ),
      )
    : {}

  if (perPage) params.limit = perPage

  // const res = await api.get(route, { params })

  // return res.data

  try {
    const res = await api.get(route, { params })

    return {
      success: true,
      message: 'Dados carregados',
      page: res.data.page,
      lastPage: res.data.lastPage || res.data.totalPages,
      total: res.data.total,
      // Os totais do filtro inteiro, quando a lista manda (ex.: despesas fixas)
      summary: res.data.summary,
      data: res.data.data || res.data,
    }
  } catch (error: any) {
    if (error?.digest?.startsWith?.('NEXT_REDIRECT')) throw error
    const userMessage = error?.response?.data?.userMessage
    const responseData = error?.response?.data
    const responseMessage = isGenericForbidden(responseData)
      ? FORBIDDEN_MESSAGE
      : userMessage?.message ||
        userMessage ||
        responseData?.message ||
        responseData?.data?.message ||
        responseData?.data?.error ||
        error?.message

    return {
      success: false,
      code:
        userMessage?.statusCode ||
        responseData?.statusCode ||
        error?.response?.status ||
        'unknown',
      message: Array.isArray(responseMessage)
        ? responseMessage[0]
        : responseMessage || 'Erro desconhecido.',
      planError: parsePlanError(responseData),
    }
  }
}

// BUSCAR POR ID ❌ Não usar mais (TODO: Excluir este depois de refatorar onde é usado)
export const getItemOld = async ({
  route,
  id,
}: {
  route: string
  id: string | number
}) => {
  try {
    const api = await apiInstance()

    const url = `${defaultRoute[route]}/${id}`

    const res = await api.get(url)

    return res.data
  } catch (error: any) {
    if (error?.digest?.startsWith?.('NEXT_REDIRECT')) throw error
    anotarRecusa(error?.response?.data)
    console.error(
      `Erro em getItemOld [${route}/${id}]:`,
      error?.response?.status,
      error?.message,
    )
    return null
  }
}

// BUSCAR POR ID (usar sempre este em vez de getItemOld)
export const getItem = async ({
  route,
  params,
}: {
  route: string
  params?: { [key: string]: string | boolean | undefined }
}) => {
  const api = await apiInstance()

  try {
    const res = await api.get(route, { params })

    return {
      success: true,
      message: 'Item encontrado',
      data: res.data,
    }
  } catch (error: any) {
    if (error?.digest?.startsWith?.('NEXT_REDIRECT')) throw error
    const payload = error?.response?.data
    const userMessage = payload?.userMessage

    return {
      success: false,
      code: userMessage?.statusCode || 'unknown',
      message: extractApiErrorMessage(payload),
      planError: parsePlanError(payload),
    }
  }
}

/**
 * O motivo que a API deu para a falha, ou vazio quando ela não disse (rede,
 * erro interno): o aviso da tela fica então com o texto padrão.
 */
const motivoDaFalha = (error: any): string => {
  const payload = error?.response?.data
  if (!payload) return ''
  const message = extractApiErrorMessage(payload)
  return message === 'Erro desconhecido.' ? '' : message
}

/**
 * Roda a gravação antiga e devolve a falha como dado. Lançada, a mensagem não
 * chegaria ao navegador (ver lib/error-reason.ts).
 */
async function segura<T>(gravar: () => Promise<T>): Promise<T | Falha> {
  try {
    return await gravar()
  } catch (error: any) {
    if (error?.digest?.startsWith?.('NEXT_REDIRECT')) throw error
    console.error('Gravação recusada:', error?.response?.status, error?.message)
    return { __falha: motivoDaFalha(error) }
  }
}

export const createItemSeguro = async (
  args: Parameters<typeof createItem>[0],
) => segura(() => createItem(args))

export const updateItemSeguro = async (
  route: string,
  id: string | number,
  data: unknown,
) => segura(() => updateItem(route, id, data))

export const deleteItemSeguro = async (route: string, id?: string | number) =>
  segura(() => deleteItem(route, id))

// CRIAR ❌ Não usar mais (TODO: Excluir este depois de refatorar onde é usado)
export const createItem = async ({
  route,
  data,
  customPath,
}: {
  route?: string
  data?: unknown
  customPath?: string
}) => {
  const api = await apiInstance()

  const url = ((route && defaultRoute[route]) || '') + (customPath || '')

  try {
    const res = await api.post(url, data)

    return res.data
  } catch (error: any) {
    if (error?.digest?.startsWith?.('NEXT_REDIRECT')) throw error
    const rawData = error.response?.data
    const extractedMsg = isGenericForbidden(rawData)
      ? FORBIDDEN_MESSAGE
      : rawData?.message ||
        rawData?.data?.message ||
        rawData?.userMessage?.message ||
        error.message ||
        'Erro ao processar requisição'

    const finalMsg = Array.isArray(extractedMsg)
      ? extractedMsg[0]
      : extractedMsg
    // A resposta vai junto: é dela que sai o motivo do aviso (segura)
    throw Object.assign(
      new Error(
        typeof finalMsg === 'string' ? finalMsg : JSON.stringify(finalMsg),
      ),
      { response: error.response },
    )
  }
}

// CRIAR NOVO (usar sempre este em vez de createItem)
export const createItemNew = async ({
  route,
  data,
  headers,
}: {
  route: string
  data?: unknown
  headers?: Record<string, string>
}) => {
  const api = await apiInstance()

  try {
    const res = await api.post(route, data, { headers })
    const embeddedError = getEmbeddedError(res.data)

    if (embeddedError) {
      return {
        success: false,
        ...embeddedError,
      }
    }

    return {
      success: true,
      message: 'Item criado',
      data: res.data,
    }
  } catch (error: any) {
    if (error?.digest?.startsWith?.('NEXT_REDIRECT')) throw error
    const payload = error?.response?.data
    const userMessage = payload?.userMessage
    const status = error?.response?.status
    const code =
      userMessage?.statusCode ||
      payload?.statusCode ||
      (typeof status === 'number' ? status : 'unknown')

    return {
      success: false,
      status,
      code,
      message: extractApiErrorMessage(payload) || 'Erro desconhecido.',
      planError: parsePlanError(payload),
      // A recusa que aponta os itens (aprovar com produto inativo, PAD-7)
      items: Array.isArray(userMessage?.items)
        ? (userMessage.items as { itemId: string; name: string }[])
        : undefined,
      // O código da recusa de negócio, quando a API manda (CREDIT_CHECK na
      // aprovação pelo crédito do cliente)
      errorCode:
        typeof userMessage?.code === 'string' ? userMessage.code : undefined,
      // Os motivos da recusa pelo crédito, com os valores do limite e a
      // entrada sugerida (PA-2, 12/11/2026)
      issues: Array.isArray(userMessage?.issues)
        ? (userMessage.issues as CreditRefusalIssue[])
        : undefined,
    }
  }
}

// EDITAR ❌ Não usar mais (TODO: Excluir este depois de refatorar onde é usado)
export const updateItem = async (
  route: string,
  id: string | number,
  data: unknown,
) => {
  const api = await apiInstance()

  const url = `${defaultRoute[route]}/${id}`

  try {
    const res = await api.patch(url, data)
    return res.data
  } catch (error) {
    // Propagando o erro para que possa ser tratado pelos handlers de erro
    console.error(`Erro ao atualizar item na rota ${url}:`)
    throw error
  }
}

// SUBSTITUIR (PUT) — para endpoints de upsert, onde o corpo descreve o
// estado final do recurso e a chave vai na rota.
export const putItemNew = async ({
  route,
  data,
}: {
  route: string
  data?: unknown
}) => {
  const api = await apiInstance()

  try {
    const res = await api.put(route, data)

    return {
      success: true,
      message: 'Item salvo',
      data: res.data,
    }
  } catch (error: any) {
    if (error?.digest?.startsWith?.('NEXT_REDIRECT')) throw error
    const payload = error?.response?.data

    return {
      success: false,
      // O corpo de erro não tem `message` na raiz: lendo só `data.message`,
      // todo erro virava "Não foi possível salvar o item.".
      message: payload
        ? extractApiErrorMessage(payload)
        : 'Não foi possível salvar o item.',
      planError: parsePlanError(payload),
      data: null,
    }
  }
}

// EDITAR NOVO (usar sempre este em vez de updateItem)
export const updateItemNew = async ({
  route,
  data,
}: {
  route: string
  data: unknown
}) => {
  const api = await apiInstance()

  try {
    const res = await api.patch(route, data)

    return {
      success: true,
      message: 'Item atualizado',
      data: res.data,
    }
  } catch (error: any) {
    if (error?.digest?.startsWith?.('NEXT_REDIRECT')) throw error
    const payload = error?.response?.data
    const userMessage = payload?.userMessage

    return {
      success: false,
      code: userMessage?.statusCode || payload?.statusCode || 500,
      // O 400 do class-validator traz `message` como array; sem extrair, o
      // toast mostrava "Erro desconhecido." ou o array cru.
      message: extractApiErrorMessage(payload),
      planError: parsePlanError(payload),
    }
  }
}

// EXCLUIR ❌ Não usar mais (TODO: Excluir este depois de refatorar onde é usado)
export const deleteItem = async (route: string, id?: string | number) => {
  const api = await apiInstance()

  const url = `${defaultRoute[route]}/${id}`

  const res = await api.delete(url)

  return res.data
}

// EXCLUIR NOVO (usar sempre este em vez de deleteItem)
export const deleteItemNew = async ({
  route,
  params,
}: {
  route: string
  params?: unknown
}) => {
  const api = await apiInstance()

  // const url = `${defaultRoute[route]}/${id}`

  try {
    const res = await api.delete(route, { params })

    return {
      success: true,
      message: 'Item excluído',
      data: res.data,
    }
  } catch (error: any) {
    if (error?.digest?.startsWith?.('NEXT_REDIRECT')) throw error
    const payload = error?.response?.data
    const userMessage = payload?.userMessage

    return {
      success: false,
      // O 403 de plano não traz `statusCode` em `userMessage`: sem o status
      // HTTP, voltava como 500.
      code:
        userMessage?.statusCode ||
        payload?.statusCode ||
        error?.response?.status ||
        500,
      message: extractApiErrorMessage(payload),
      planError: parsePlanError(payload),
    }
  }
}

// EXCLUIR COM BODY (usar quando precisa enviar dados no corpo da requisição)
export const deleteWithBody = async ({
  route,
  data,
}: {
  route: string
  data: unknown
}) => {
  const api = await apiInstance()

  try {
    const res = await api.delete(route, { data })

    return {
      success: true,
      message: 'Item excluído',
      data: res.data,
    }
  } catch (error: any) {
    if (error?.digest?.startsWith?.('NEXT_REDIRECT')) throw error
    const payload = error?.response?.data
    const userMessage = payload?.userMessage

    return {
      success: false,
      // O 403 de plano não traz `statusCode` em `userMessage`: sem o status
      // HTTP, voltava como 500.
      code:
        userMessage?.statusCode ||
        payload?.statusCode ||
        error?.response?.status ||
        500,
      message: extractApiErrorMessage(payload),
      planError: parsePlanError(payload),
    }
  }
}

/**
 * O envio de arquivo com o motivo da falha: lançado, o erro chegava à tela
 * sem o texto, ou em inglês (29/12/2026).
 */
export const uploadFileSeguro = async (route: string, data: FormData) => {
  try {
    return await uploadFile(route, data)
  } catch (error: any) {
    if (error?.digest?.startsWith?.('NEXT_REDIRECT')) throw error
    const status = error?.response?.status
    return {
      __falha:
        status === 413
          ? 'O arquivo é maior do que o sistema aceita. Envie um menor.'
          : status === 401
            ? 'Sua sessão terminou. Entre de novo e repita o envio.'
            : 'Não foi possível enviar o arquivo agora. Tente de novo.',
    } satisfies Falha
  }
}

const uploadFile = async (route: string, data: FormData) => {
  const api = await apiInstance()

  // Convert file to plain object before appending
  // const plainFile = new Blob([file], { type: file.type })

  try {
    const response = await api.post(route, data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })

    return response.data
  } catch (error: any) {
    if (error?.digest?.startsWith?.('NEXT_REDIRECT')) throw error
    console.error('Error:', error?.response?.data ?? error?.message ?? error)
    throw error
  }
}

// export const uploadFile = async (
//   route: string,
//   data: FormData,
//   customPath?: string,
// ) => {
//   const api = await apiInstance()

//   // Convert file to plain object before appending
//   // const plainFile = new Blob([file], { type: file.type })

//   const url = ((route && defaultRoute[route]) || '') + (customPath || '')

//   try {
//     const response = await api.post(url, data, {
//       headers: {
//         'Content-Type': 'multipart/form-data',
//       },
//     })

//     return response.data
//   } catch (error: any) {
//     const caughtError =
//       error.response?.data?.data?.message ||
//       error.response?.data?.message ||
//       error.message ||
//       error
//     console.error('Error:', caughtError)
//     throw new Error(caughtError)
//   }
// }

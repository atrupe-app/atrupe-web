// Third-party
import axios, { AxiosError } from 'axios'

// Libs
import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { channelFromCode } from '@/config/channels'
import { cabecalhosDoNavegador } from '@/lib/navegador.server'

const apiUrl = process.env.API_URL

// Função auxiliar para verificar se deve encerrar a sessão
const shouldEndSession = (error: AxiosError | Error): boolean => {
  // Erro 401 - Unauthorized
  if ('response' in error && error.response?.status === 401) {
    // Não fazer logout se for erro de validação de senha (ex: delete-account)
    const url = error.config?.url || ''
    const message =
      (error.response?.data as Record<string, unknown>)?.message || ''

    // Se for um endpoint que valida senha de admin, não fazer logout
    if (
      url.includes('delete-account') ||
      url.includes('data-reset') ||
      url.includes('extend-trial') ||
      url.includes('assign-manual') ||
      String(message).includes('Senha do administrador')
    ) {
      return false
    }

    return true
  }

  // Erro de conexão - ECONNREFUSED
  if ('code' in error && error.code === 'ECONNREFUSED') {
    return true
  }

  // Erro genérico sem resposta (provavelmente conexão)
  if (!('response' in error) && 'code' in error && error.code) {
    return true
  }

  return false
}

export default async function apiInstance() {
  const session = await auth()
  const token = session?.accessToken || null
  const sessionId = session?.sessionId || null

  const devEnv = process.env.NODE_ENV === 'development'

  const api = axios.create({
    baseURL: apiUrl,
    headers: {
      common: {
        'Content-Type': 'application/json',
        Authorization: token || '',
        'x-session-id': sessionId || '',
        'ngrok-skip-browser-warning': 'any',
        ...cabecalhosDoNavegador(),
      },
    },
  })

  api.interceptors.request.use((request) => {
    const { method, baseURL, url, params, data } = request

    if (devEnv && process.env.SHOW_API_REQUEST_LOG === 'true') {
      console.log('🛑 Requisição:', {
        method,
        url: `${baseURL}${url}`,
        params,
        // headers: request.headers,
        data,
      })
    }

    return request
  })

  api.interceptors.response.use(
    (response) => {
      if (devEnv && process.env.SHOW_API_RESPONSE_LOG === 'true') {
        console.log('🛑 Resposta:', JSON.stringify(response.data, null, 2))
      }

      return response
    },
    async (error) => {
      if (devEnv && process.env.SHOW_API_ERROR_LOG === 'true') {
        const message =
          error.response?.data?.userMessage?.message ||
          error.response?.data?.message ||
          error.response?.data?.data?.message ||
          error.response?.data?.data?.error ||
          error.response?.data?.data ||
          error.response?.data ||
          'Unknown error'

        console.log('🛑 Erro:', {
          status: error.response?.status + ' - ' + error.response?.statusText,
          message,
        })
      }

      // A empresa passou para a outra versão do Atrupe (a beta ou a de
      // sempre): a sessão acaba aqui e o login aponta a versão certa.
      const channel =
        error.response?.status === 409
          ? channelFromCode(error.response?.data?.userMessage?.code)
          : null
      if (channel) {
        redirect(`/logout?versao=${channel}`)
      }

      // A conta de teste foi bloqueada para análise: a sessão acaba e a tela
      // seguinte leva ao suporte.
      if (
        error.response?.status === 403 &&
        error.response?.data?.userMessage?.code === 'ACCOUNT_UNDER_REVIEW'
      ) {
        redirect('/logout?motivo=analise')
      }

      // Verificar se deve encerrar a sessão
      if (shouldEndSession(error)) {
        redirect('/logout')
      }

      return Promise.reject(error)
    },
  )

  return api
}

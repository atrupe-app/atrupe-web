// Third-party
import axios, { AxiosError } from 'axios'

// Libs
import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { channelFromCode } from '@/config/channels'
import { clientSignatureHeaders } from '@/lib/client-signature'
import { cabecalhosDoNavegador } from '@/lib/navegador.server'
import { permissionDeniedMessage } from '@/lib/permission-denied'

const apiUrl = process.env.API_URL

// 401 da senha gerencial do painel de planos: é a senha digitada que falta ou
// está errada, não a sessão. O painel mostra o erro no diálogo.
const PASSWORD_ERROR_CODES = ['PASSWORD_REQUIRED', 'INVALID_PASSWORD']

// Função auxiliar para verificar se deve encerrar a sessão
const shouldEndSession = (error: AxiosError | Error): boolean => {
  // Erro 401 - Unauthorized
  if ('response' in error && error.response?.status === 401) {
    // Não fazer logout se for erro de validação de senha (ex: delete-account)
    const url = error.config?.url || ''
    // O filtro de exceção do backend devolve o erro em `userMessage` (texto,
    // ou objeto com `code` e `message`), e não na raiz: lendo só a raiz, a
    // mensagem nunca batia, e a senha errada encerrava a sessão.
    const data = error.response?.data as Record<string, unknown> | undefined
    const userMessage = data?.userMessage
    const body =
      userMessage && typeof userMessage === 'object'
        ? (userMessage as Record<string, unknown>)
        : {}
    const code = String(body.code || '')
    const message =
      (typeof userMessage === 'string' ? userMessage : body.message) ||
      data?.message ||
      ''

    // Se for um endpoint que valida senha de admin, não fazer logout
    if (
      url.includes('delete-account') ||
      url.includes('data-reset') ||
      url.includes('extend-trial') ||
      url.includes('assign-manual') ||
      PASSWORD_ERROR_CODES.includes(code) ||
      String(message).includes('Senha do administrador') ||
      // Editar cliente, Alterar status e Endereço Asaas, em Gerenciar contas,
      // respondem 401 "Senha incorreta" na API em produção; a versão nova da
      // API passa a dizer "Senha do administrador incorreta."
      String(message).includes('Senha incorreta')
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

/** A API respondeu que o acesso está bloqueado por atividade suspeita. */
const isSuspiciousActivity = (error: AxiosError | Error): boolean => {
  if (!('response' in error) || error.response?.status !== 423) return false
  const data = error.response?.data as Record<string, unknown> | undefined
  const userMessage = data?.userMessage as Record<string, unknown> | undefined
  return (userMessage?.code ?? data?.code) === 'SUSPICIOUS_ACTIVITY'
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

  // A assinatura do sistema (lib/client-signature.ts): sem ela a API vê a
  // chamada como automação
  const signature = await clientSignatureHeaders(token)

  api.interceptors.request.use((request) => {
    const { method, baseURL, url, params, data } = request
    for (const [name, value] of Object.entries(signature)) {
      request.headers.set(name, value)
    }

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

      // Bloqueado por atividade suspeita (SEG-4): a sessão cai, e a tela do
      // bloqueio diz o motivo e leva ao suporte
      if (isSuspiciousActivity(error)) {
        redirect('/logout?bloqueado=1')
      }

      // A conta de teste foi bloqueada para análise: a sessão acaba e a tela
      // seguinte leva ao suporte.
      if (
        error.response?.status === 403 &&
        error.response?.data?.userMessage?.code === 'ACCOUNT_UNDER_REVIEW'
      ) {
        redirect('/logout?motivo=analise')
      }

      // Recusa por permissão: o aviso diz qual permissão falta ao cargo e
      // onde liberar. Trocado aqui, vale para toda tela que lê a mensagem.
      const denied = error.response?.data?.userMessage
      if (
        error.response?.status === 403 &&
        denied &&
        typeof denied === 'object'
      ) {
        const message = permissionDeniedMessage(denied)
        if (message) denied.message = message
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

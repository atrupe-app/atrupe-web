// Third-party Imports
import axios from 'axios'
import NextAuth, { CredentialsSignin, type User } from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import Google from 'next-auth/providers/google'
import MicrosoftEntraID from 'next-auth/providers/microsoft-entra-id'
import type { Provider } from 'next-auth/providers'
import { UAParser } from 'ua-parser-js'
import { parseCompanyTheme, type CompanyTheme } from '@/lib/theme/types'
import type { BillingSituation } from '@/types/checkout'
import { type Channel, channelFromCode } from '@/config/channels'
import { clientSignatureHeaders } from '@/lib/client-signature'
import { chaveDeAutomacaoOk } from '@/lib/chave-de-automacao.server'
import {
  COOKIE_DA_ORIGEM,
  COOKIE_DO_VALE,
  VALE_MAX_AGE_SECONDS,
  provedoresAtivos,
} from '@/lib/provedores-de-entrada'

/**
 * Login de quem transferiu o ambiente. O código chega à tela de login no
 * resultado do signIn, que mostra o motivo no lugar de "dados inválidos".
 */
class AccessTransferred extends CredentialsSignin {
  code = 'access_transferred'
}

/**
 * A empresa está na outra versão do Atrupe (a beta ou a de sempre). A tela de
 * login mostra o motivo e o botão para a versão certa (ver config/channels).
 */
class WrongChannel extends CredentialsSignin {
  constructor(channel: Channel) {
    super()
    this.code = `wrong_channel_${channel}`
  }
}

/** Bloqueado por atividade suspeita (seguranca.md, SEG-4). */
class SuspiciousActivity extends CredentialsSignin {
  code = 'suspicious_activity'
}

/**
 * A conta de teste está bloqueada para análise (proteção do cadastro,
 * 09/12/2026). A tela de login leva à página com o contato do suporte.
 */
class AccountUnderReview extends CredentialsSignin {
  code = 'account_under_review'
}

/** A verificação contra robôs (Cloudflare Turnstile) não confirmou a pessoa. */
class TurnstileFailed extends CredentialsSignin {
  code = 'turnstile_failed'
}

/**
 * Confere o token do Turnstile com a chave secreta. Sem a chave, a
 * verificação está desligada. Se a Cloudflare não responder, o login segue:
 * uma queda dela não pode tirar todo mundo do sistema.
 */
async function turnstileOk(token: unknown, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim()
  if (!secret) return true
  if (typeof token !== 'string' || !token.trim()) return false
  try {
    const body = new URLSearchParams({
      secret,
      response: token.trim(),
      ...(ip ? { remoteip: ip } : {}),
    })
    const res = await axios.post(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      body.toString(),
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 8000,
      },
    )
    return res.data?.success === true
  } catch (error) {
    console.error('[auth] Turnstile sem resposta; o login segue:', error)
    return true
  }
}

/** Folga para o relógio da Vercel e o do backend não baterem ao segundo. */
const BACKEND_TOKEN_MARGIN_MS = 60 * 1000

/**
 * O access_token do backend vale 4h a partir do login (24h com "Continuar
 * conectado") e não é renovado. A sessão do NextAuth, sim: cada consulta do
 * navegador a reassina.
 * Sem esta checagem a sessão seguia aberta com um token que o backend já
 * recusava, toda chamada voltava 401 e o redirect para /logout entrava em
 * laço. Lê o `exp` do token sem validar a assinatura, que é do backend.
 */
function backendTokenExpired(accessToken: unknown): boolean {
  if (typeof accessToken !== 'string') return false
  const payload = accessToken.replace(/^Bearer\s+/i, '').split('.')[1]
  if (!payload) return false
  try {
    const { exp } = JSON.parse(
      atob(payload.replace(/-/g, '+').replace(/_/g, '/')),
    )
    return (
      typeof exp === 'number' &&
      Date.now() >= exp * 1000 - BACKEND_TOKEN_MARGIN_MS
    )
  } catch {
    return false
  }
}

interface LoginResponse {
  id: string
  name: string
  email: string
  avatar: string
  role: string
  employeeId: string
  isAdmin: boolean
  isSystemAdmin: boolean
  /** O nível do Super Admin: Dono ou Equipe (03/12/2026) */
  systemRole?: 'OWNER' | 'STAFF'
  access_token: string
  sessionId: string
  permissions: string[]
  company: {
    id: string
    name: string
    legalName: string
    logo: string
    logoDark?: string | null
    favicon: string
    /** Tema de marca (whitelabel); o backend ainda pode não enviar */
    theme?: unknown
    subscription: string
    subscriptionActive: boolean
    trialEndsAt: string
    blockLevel: string
    features: string[]
    limits: Record<string, number>
    billing?: BillingSituation | null
    isOwner?: boolean
  } | null
}

/** A resposta do login do backend, no formato que vai para o token da sessão. */
function buildUser(authData: LoginResponse) {
  const token = `Bearer ${authData.access_token}`
  const company = authData.company
  return {
    id: authData.id,
    name: authData.name,
    email: authData.email,
    avatar: authData.avatar,
    role: authData.role,
    employeeId: authData.employeeId,
    isAdmin: authData.isAdmin,
    isSystemAdmin: authData.isSystemAdmin,
    systemRole: authData.systemRole ?? null,
    companyId: company?.id ?? null,
    companyLogo: company?.logo ?? null,
    companyLogoDark: company?.logoDark ?? null,
    companyFavicon: company?.favicon ?? null,
    companyTheme: parseCompanyTheme(company?.theme),
    companyName: company?.name ?? null,
    companyLegalName: company?.legalName ?? null,
    accessToken: token,
    sessionId: authData.sessionId,
    subscription: company?.subscription ?? 'FULL',
    subscriptionActive: company?.subscriptionActive ?? false,
    trialEndsAt: company?.trialEndsAt ?? null,
    blockLevel: company?.blockLevel ?? 'NONE',
    permissions: authData.permissions ?? [],
    features: company?.features ?? [],
    limits: company?.limits ?? {},
    billing: company?.billing ?? null,
    isOwner: company?.isOwner ?? false,
  }
}

/** Os provedores do Auth.js e o nome de cada um na API. */
const PROVEDOR_NA_API: Record<string, 'GOOGLE' | 'MICROSOFT'> = {
  google: 'GOOGLE',
  'microsoft-entra-id': 'MICROSOFT',
}

/**
 * "Continuar com Google" e "Continuar com Microsoft" (17/12/2026). Os
 * provedores só entram na lista com o ID e a chave secreta no ambiente; sem
 * eles, os botões seguem com "Em breve". Só o comprovante de quem a pessoa é
 * (openid, perfil e e-mail): nada de e-mails, contatos, agenda ou arquivos.
 */
function provedoresDeEntrada(): Provider[] {
  const ativos = provedoresAtivos()
  const lista: Provider[] = []
  if (ativos.google) {
    lista.push(
      Google({
        authorization: { params: { scope: 'openid email profile' } },
      }),
    )
  }
  if (ativos.microsoft) {
    lista.push(
      MicrosoftEntraID({
        authorization: { params: { scope: 'openid profile email' } },
        // Sem a foto: buscá-la pediria a permissão de ler o perfil no Graph
        profile: (profile) => ({
          id: profile.sub,
          name: profile.name,
          email: profile.email,
        }),
      }),
    )
  }
  return lista
}

/**
 * Leva à API o comprovante que o provedor acabou de entregar. A API o confere
 * por inteiro e responde como o login: a sessão, o vale para abrir a conta
 * (e-mail sem conta) ou a recusa, com os mesmos códigos do login com senha.
 * Devolve o usuário da sessão ou o endereço para onde a pessoa vai.
 */
async function entrarPeloProvedor(
  provider: 'GOOGLE' | 'MICROSOFT',
  idToken: string,
): Promise<{ user: ReturnType<typeof buildUser> } | { redirect: string }> {
  // Carregado só aqui: este arquivo também chega a telas do navegador (pelo
  // middleware), onde o next/headers não pode ser importado
  const { cookies, headers: requestHeaders } = await import('next/headers')
  const headers = requestHeaders()
  const jar = cookies()
  const userIp =
    headers.get('x-real-ip') ||
    (headers.get('x-forwarded-for') ?? '').split(',')[0].trim() ||
    ''
  // De qual tela veio o clique: o e-mail sem conta abre o cadastro direto só
  // para quem clicou no cadastro
  const origem = jar.get(COOKIE_DA_ORIGEM)?.value
  jar.delete(COOKIE_DA_ORIGEM)

  try {
    const res = await axios.post<
      | ({ entered: true } & LoginResponse)
      | { entered: false; signup: string; name: string; email: string }
    >(
      `${process.env.API_URL}/auth/provider`,
      { provider, idToken },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-user-ip': userIp,
          'x-user-agent': headers.get('user-agent') || '',
          'x-device-info': JSON.stringify(
            new UAParser(headers.get('user-agent') || '').getResult(),
          ),
        },
      },
    )
    if (res.data.entered) return { user: buildUser(res.data) }

    // O vale fica num cookie que o navegador não lê por script, só pelo
    // tempo da etapa "Dados da sua empresa"
    jar.set(COOKIE_DO_VALE, res.data.signup, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: VALE_MAX_AGE_SECONDS,
    })
    return {
      redirect:
        origem === 'cadastro'
          ? '/cadastro/dados-da-empresa'
          : '/login?provedor=sem-conta',
    }
  } catch (error: unknown) {
    const response = (
      error as {
        response?: {
          status?: number
          data?: { userMessage?: { code?: string } }
        }
      }
    )?.response
    const status = response?.status
    const code = response?.data?.userMessage?.code

    if (code === 'ACCESS_TRANSFERRED') {
      return { redirect: '/login?provedor=transferido' }
    }
    if (code === 'PROVIDER_EMAIL_NOT_VERIFIED') {
      return { redirect: '/login?provedor=email-nao-verificado' }
    }
    if (code === 'PROVIDER_ONLY_OWNER') {
      return { redirect: '/login?provedor=colaborador' }
    }
    if (code === 'ACCOUNT_UNDER_REVIEW')
      return { redirect: '/conta-em-analise' }
    if (status === 423) return { redirect: '/acesso-bloqueado' }
    const channel = channelFromCode(code)
    if (status === 409 && channel) {
      return { redirect: `/login?versao=${channel}` }
    }
    // O e-mail que não abre teste (temporário, lista negra, já de um cliente)
    if (status === 400 || status === 409) {
      return { redirect: '/login?provedor=recusado' }
    }
    if (status !== 401 && status !== 403) {
      console.error('[auth] Entrada pelo provedor falhou:', {
        status,
        message: (error as { message?: string })?.message,
      })
      return { redirect: '/login?provedor=erro' }
    }
    return { redirect: '/login?provedor=invalido' }
  }
}

declare module 'next-auth' {
  interface Session {
    user: User & {
      userId: string
      role: string
      avatar: string
      permissions: string[]
      employeeId: string
      isAdmin: boolean | undefined
      isSystemAdmin: boolean | undefined
      systemRole?: 'OWNER' | 'STAFF' | null
    }
    company: {
      id: string
      name: string
      legalName: string
      logo: string
      /** Logo da empresa para o tema escuro (letras claras); vazio sem ela */
      logoDark: string
      favicon: string
      /** Tema de marca da empresa (whitelabel); null = o laranja da Atrupe */
      theme: CompanyTheme | null
      features: string[]
      blockLevel: 'NONE' | 'PARTIAL' | 'FULL'
      plan: {
        name: 'TRIAL' | 'START' | 'LITE' | 'PRO' | 'ELITE' | 'FULL'
        active: boolean
        trialEndsAt: string
        features: string[]
        limits: { [key: string]: number }
      }
      /** Situação da cobrança: alimenta a faixa de pagamento pendente/atrasado. */
      billing: BillingSituation | null
      /** Quem está logado é o titular da conta. */
      isOwner: boolean
    }
    accessToken: string
    sessionId: string
    error?: string
  }
}

export const {
  handlers: { GET, POST },
  signOut,
  auth,
} = NextAuth({
  session: {
    strategy: 'jwt',
    // O teto é o de "Continuar conectado" (24 horas). Quem manda de fato é
    // o token do backend: 4 horas, ou 24 com a caixa marcada no login
    maxAge: 60 * 60 * 24,
  },
  providers: [
    Credentials({
      credentials: {
        username: { label: 'E-mail' },
        password: { label: 'Senha', type: 'password' },
        remember: { label: 'Continuar conectado' },
        // A verificação contra robôs e o navigator.webdriver do navegador.
        turnstileToken: {},
        automation: {},
        // A chave de acesso para automação, no lugar da verificação.
        automationKey: {},
        // O ingresso de quem vem do endereço de sempre (/entrar-no-beta).
        ticket: {},
      },
      authorize: async (credentials, request) => {
        const headers = request.headers
        const parser = new UAParser(headers.get('user-agent') || '')
        const userIp =
          headers.get('x-real-ip') ||
          (headers.get('x-forwarded-for') ?? '').split(',')[0].trim() ||
          ''

        // Com o ingresso, a senha e a verificação contra robôs já foram
        // feitas no endereço de sempre: a API confere o ingresso, que não
        // serve para testar senhas.
        const ticket =
          typeof credentials.ticket === 'string' ? credentials.ticket : ''

        // Com a chave de acesso para automação (os nossos testes e o acesso
        // ao Super Admin por programa), a conta da lista entra sem a
        // verificação contra robôs. A senha continua obrigatória.
        const byKey = chaveDeAutomacaoOk(
          credentials.automationKey,
          credentials.username,
        )
        if (byKey) {
          console.warn(
            `[auth] login com a chave de automação: ${String(credentials.username)}`,
          )
        }

        if (
          !ticket &&
          !byKey &&
          !(await turnstileOk(credentials.turnstileToken, userIp))
        ) {
          throw new TurnstileFailed()
        }

        // Instância axios sem interceptores para não chamar redirect() durante o login.
        // Sem timeout explícito: o backend pode demorar 20-30s em logins que
        // disparam sync com Asaas (empresas em TRIAL ou bloqueadas).
        const api = axios.create({
          baseURL: process.env.API_URL,
          headers: {
            'Content-Type': 'application/json',
            'x-user-ip': userIp,
            // O navegador de quem entra: a análise das contas de teste
            // reconhece por ele (e pelo navigator.webdriver) o acesso por robô.
            'x-user-agent': headers.get('user-agent') || '',
            'x-automation': credentials.automation === '1' ? '1' : '',
            'x-device-info': JSON.stringify(parser.getResult()),
          },
        })

        try {
          const res = ticket
            ? await api.post<LoginResponse>('/auth/beta-handoff/enter', {
                ticket,
              })
            : await api.post<LoginResponse>('/auth/login', {
                username: credentials.username,
                password: credentials.password,
                remember: credentials.remember === 'true',
              })
          return buildUser(res.data)
        } catch (firstError: unknown) {
          const axiosError = firstError as {
            response?: {
              status?: number
              data?: { userMessage?: { code?: string } }
            }
            code?: string
            message?: string
          }
          const status = axiosError?.response?.status
          const code = axiosError?.code

          // Quem transferiu o ambiente é informado do motivo, e não recebe
          // o mesmo "dados inválidos" de uma senha errada. O backend só diz
          // isso com a senha certa.
          if (
            status === 401 &&
            axiosError?.response?.data?.userMessage?.code ===
              'ACCESS_TRANSFERRED'
          ) {
            throw new AccessTransferred()
          }

          // A empresa está na outra versão: a API só diz isso com a senha
          // certa, e o login leva a pessoa para lá.
          const channel = channelFromCode(
            axiosError?.response?.data?.userMessage?.code,
          )
          if (status === 409 && channel) {
            throw new WrongChannel(channel)
          }

          // Bloqueado por atividade suspeita: a tela do bloqueio leva ao
          // suporte
          if (status === 423) {
            throw new SuspiciousActivity()
          }

          // A conta de teste está bloqueada para análise: a API só diz isso
          // com a senha certa.
          if (
            status === 403 &&
            axiosError?.response?.data?.userMessage?.code ===
              'ACCOUNT_UNDER_REVIEW'
          ) {
            throw new AccountUnderReview()
          }

          // Credenciais inválidas: retorna null imediatamente
          if (status === 401 || status === 403) {
            return null
          }

          // O ingresso vale uma vez: o que falhou volta ao login com a senha
          if (ticket) return null

          // Rate limit (429): retentar dentro da janela só piora. Retorna null.
          if (status === 429) {
            console.error('[auth] Login bloqueado por rate limit (429)')
            return null
          }

          // Timeout: o backend ainda está processando (ex: sync Asaas demorado).
          // Não retenta pois a segunda tentativa também ficaria aguardando.
          if (code === 'ECONNABORTED') {
            console.error('[auth] Login timeout — backend demorou demais:', {
              message: axiosError?.message,
            })
            return null
          }

          // Erro de conectividade (ECONNREFUSED, rede): tenta uma vez mais após 800ms
          console.error(
            '[auth] Erro de conectividade no login, retentando...',
            {
              code,
              status,
              message: axiosError?.message,
            },
          )

          await new Promise((resolve) => setTimeout(resolve, 800))

          try {
            const res = await api.post<LoginResponse>('/auth/login', {
              username: credentials.username,
              password: credentials.password,
              remember: credentials.remember === 'true',
            })
            return buildUser(res.data)
          } catch {
            return null
          }
        }
      },
    }),
    ...provedoresDeEntrada(),
  ],
  pages: {
    signIn: '/login',
    // Quem cancela na janela do Google ou da Microsoft, ou volta dela com
    // erro, cai no login (que devolve ao cadastro quem veio de lá), e não na
    // página de erro em inglês do Auth.js
    error: '/login',
  },
  events: {
    // Registra a saída no monitor de atividade do backend. Roda em todo
    // signOut (tela de logout, troca de conta). Com o token vencido o backend
    // responderia 401, então nem chama.
    async signOut(message) {
      const token = 'token' in message ? message.token : null
      if (!token?.accessToken || !token.sessionId) return
      if (backendTokenExpired(token.accessToken)) return

      await axios
        .post(`${process.env.API_URL}/activity-monitor/logout`, undefined, {
          headers: {
            Authorization: String(token.accessToken),
            'x-session-id': String(token.sessionId),
            ...(await clientSignatureHeaders(String(token.accessToken))),
          },
          timeout: 5000,
        })
        .catch((error) => {
          console.error('Erro ao registrar logout no backend:', error?.message)
        })
    },
  },
  callbacks: {
    /**
     * A volta do Google ou da Microsoft: a API confere o comprovante e diz se
     * a pessoa entra. O usuário da sessão vai guardado na conta do provedor,
     * que o `jwt` abaixo recebe em seguida; qualquer outro desfecho é um
     * endereço (o cadastro, ou o login com o motivo).
     */
    async signIn({ account }) {
      const provider = account ? PROVEDOR_NA_API[account.provider] : undefined
      if (!account || !provider) return true
      if (typeof account.id_token !== 'string') return '/login?provedor=erro'
      const entrada = await entrarPeloProvedor(provider, account.id_token)
      if ('redirect' in entrada) return entrada.redirect
      ;(account as { atrupeUser?: unknown }).atrupeUser = entrada.user
      return true
    },
    jwt({ token, user, account, trigger, session }) {
      // Entrada pelo provedor: a sessão é a da API, e não o perfil do Google
      // ou da Microsoft (que traria o nome e o identificador de lá)
      const atrupeUser = (
        account as { atrupeUser?: ReturnType<typeof buildUser> } | null
      )?.atrupeUser
      if (atrupeUser) {
        return {
          ...atrupeUser,
          name: atrupeUser.name,
          email: atrupeUser.email,
          sub: atrupeUser.id,
        }
      }
      // Um provedor sem a sessão da API nunca abre sessão
      if (account && PROVEDOR_NA_API[account.provider]) return null

      // Se há um usuário (primeiro login), use os dados do usuário
      if (user) {
        return { ...user, ...token }
      }

      // Token do backend vencido: null encerra a sessão, e o middleware manda
      // para o login em vez de abrir páginas cujas chamadas voltam 401.
      if (backendTokenExpired(token.accessToken)) {
        return null
      }

      // Se é um update trigger, atualize os dados do token
      if (trigger === 'update' && session) {
        try {
          // Atualizar dados da empresa se fornecidos
          if (session.company) {
            if (typeof session.company.name !== 'undefined') {
              token.companyName = session.company.name
            }
            if (typeof session.company.legalName !== 'undefined') {
              token.companyLegalName = session.company.legalName
            }
            if (typeof session.company.logo !== 'undefined') {
              token.companyLogo = session.company.logo
            }
            if (typeof session.company.logoDark !== 'undefined') {
              token.companyLogoDark = session.company.logoDark
            }
            if (typeof session.company.favicon !== 'undefined') {
              token.companyFavicon = session.company.favicon
            }
            if (typeof session.company.theme !== 'undefined') {
              token.companyTheme = parseCompanyTheme(session.company.theme)
            }
            // Verificar se plan existe antes de acessar suas propriedades
            if (session.company.plan) {
              if (typeof session.company.plan.name !== 'undefined') {
                token.subscription = session.company.plan.name
              }
              if (typeof session.company.plan.features !== 'undefined') {
                token.features = session.company.plan.features
              }
              if (typeof session.company.plan.active !== 'undefined') {
                token.subscriptionActive = session.company.plan.active
              }
              if (typeof session.company.plan.limits !== 'undefined') {
                token.limits = session.company.plan.limits
              }
              if (typeof session.company.plan.trialEndsAt !== 'undefined') {
                token.trialEndsAt = session.company.plan.trialEndsAt
              }
            }
            if (typeof session.company.blockLevel !== 'undefined') {
              token.blockLevel = session.company.blockLevel
            }
            if (typeof session.company.billing !== 'undefined') {
              token.billing = session.company.billing
            }
            if (typeof session.company.isOwner !== 'undefined') {
              token.isOwner = session.company.isOwner
            }
          }

          if (session.user) {
            if (typeof session.user.avatar !== 'undefined') {
              token.avatar = session.user.avatar
            }
            if (typeof session.user.name !== 'undefined') {
              token.name = session.user.name
            }
            // Atualizar permissões se fornecidas
            if (typeof session.user.permissions !== 'undefined') {
              token.permissions = session.user.permissions
            }
          }
        } catch (error) {
          // Em caso de erro, logar mas não quebrar a sessão
          console.error('Erro ao atualizar sessão:', error)
        }
      }

      return token
    },
    session({ session, token }) {
      const sessionData = {
        user: {
          userId: token.id || '',
          name: token.name || '',
          email: token.email || '',
          role: token.role || '',
          avatar: token.avatar || '',
          employeeId: token.employeeId || '',
          isAdmin: token.isAdmin,
          isSystemAdmin: token.isSystemAdmin,
          systemRole: token.systemRole ?? null,
          permissions: token.permissions || [],
        },
        company: {
          id: token.companyId || '',
          name: token.companyName || '',
          legalName: token.companyLegalName || '',
          logo: token.companyLogo || '',
          logoDark: token.companyLogoDark || '',
          favicon: token.companyFavicon || '',
          theme: parseCompanyTheme(token.companyTheme),
          blockLevel:
            (token.blockLevel as 'NONE' | 'PARTIAL' | 'FULL') || 'NONE',
          plan: {
            name: token.subscription || 'TRIAL',
            active: token.subscriptionActive || false,
            trialEndsAt: token.trialEndsAt || '',
            features: token.features || [],
            limits: token.limits || {},
          },
          billing: (token.billing as BillingSituation | null) ?? null,
          isOwner: !!token.isOwner,
        },
        expires: session.expires,
        accessToken: token.accessToken || '',
        sessionId: token.sessionId || '',
        error: token.error as string | undefined,
      }

      return sessionData
    },
  },
})

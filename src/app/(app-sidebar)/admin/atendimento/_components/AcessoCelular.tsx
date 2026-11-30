'use client'

// O atendimento no celular (Maicol, 30/11/2026). O app do Chatwoot entra com
// e-mail e senha, e a pessoa nasce no painel sem senha conhecida, porque a
// entrada pelo Atrupe é pelo login único. Aqui ela cria a senha do app; a API
// grava no Chatwoot e liga os avisos no celular dela. A senha não fica
// guardada no Atrupe.

import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'

import { Linha } from './RetornoDaMeta'
import { Alert, Button, Loading, Stack, Text, TextField } from './primitives'

type Acesso = { endereco: string; email: string }

// O login que a equipe divide: a senha do app vale para todos que o usam
const USUARIO_COMPARTILHADO = 'sistema@atrupe.com.br'

async function chamar<T>(init?: RequestInit): Promise<T> {
  const res = await fetch('/api/atendimento/celular', {
    credentials: 'same-origin',
    ...init,
  })
  const body = (await res.json().catch(() => null)) as
    | (T & { message?: string })
    | null
  if (!res.ok || !body) {
    throw new Error(
      body?.message ?? 'Não deu para falar com o atendimento agora.',
    )
  }
  return body
}

export function AcessoCelular() {
  const { data: session } = useSession()
  const [acesso, setAcesso] = useState<Acesso | null>(null)
  const [senha, setSenha] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [criada, setCriada] = useState<{ avisos: boolean } | null>(null)

  useEffect(() => {
    chamar<Acesso>()
      .then(setAcesso)
      .catch((error) => setErro((error as Error).message))
  }, [])

  async function criar() {
    setErro(null)
    setCriada(null)
    setSalvando(true)
    try {
      const feito = await chamar<Acesso & { avisos: boolean }>({
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ senha }),
      })
      setAcesso({ endereco: feito.endereco, email: feito.email })
      setCriada({ avisos: feito.avisos })
      setSenha('')
    } catch (error) {
      setErro((error as Error).message)
    } finally {
      setSalvando(false)
    }
  }

  if (!acesso) {
    return erro ? <Alert tone="danger">{erro}</Alert> : <Loading />
  }

  const compartilhado =
    session?.user?.email?.toLowerCase() === USUARIO_COMPARTILHADO

  return (
    <Stack>
      <Text>
        Para ver as conversas e ser avisado no celular, use o aplicativo
        Chatwoot, da Play Store ou da App Store. O aviso chega quando o robô
        passa a conversa para a equipe, quando uma conversa é atribuída a você e
        quando chega mensagem nova nas suas conversas. A conversa que ainda está
        com o robô aparece no app, mas não avisa.
      </Text>
      <ol className="list-decimal space-y-2 pl-5 text-sm text-gray-700">
        <li>Crie abaixo a sua senha do app.</li>
        <li>Instale o aplicativo Chatwoot no celular.</li>
        <li>
          Na tela de entrada do app, antes de entrar, troque o endereço da
          instalação por este:
          <div className="mt-2">
            <Linha rotulo="Endereço" valor={acesso.endereco} />
          </div>
        </li>
        <li>
          Entre com o e-mail <strong>{acesso.email}</strong> e a senha que você
          criou. Não use a opção de login via SSO do app.
        </li>
        <li>Aceite as notificações quando o app pedir.</li>
      </ol>
      <div className="max-w-sm">
        <TextField
          label="Senha do app"
          value={senha}
          onChange={setSenha}
          secret
          hint="Pelo menos 8 caracteres, com letra maiúscula, letra minúscula, número e símbolo. Criar de novo troca a senha anterior."
        />
      </div>
      {compartilhado ? (
        <Text tone="muted">
          Este login é dividido pela equipe: a senha do app vale para todos que
          entram com ele.
        </Text>
      ) : null}
      <div>
        <Button onClick={criar} disabled={salvando || !senha}>
          {salvando ? 'Criando...' : 'Criar senha do app'}
        </Button>
      </div>
      {criada ? (
        <Alert tone={criada.avisos ? 'success' : 'warning'}>
          {criada.avisos
            ? 'Senha criada e avisos ligados. Já dá para entrar no app.'
            : 'Senha criada, mas os avisos não foram ligados. Depois de entrar no app, abra Configurações, Notificações, e ligue os avisos.'}
        </Alert>
      ) : null}
      {erro ? <Alert tone="danger">{erro}</Alert> : null}
    </Stack>
  )
}

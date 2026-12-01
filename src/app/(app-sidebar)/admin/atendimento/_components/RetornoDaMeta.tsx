'use client'

// O retorno que a Meta pede ao cadastrar o WhatsApp oficial: a URL e o token
// de verificação da caixa. Antes só apareciam uma vez, logo depois de
// conectar; agora ficam no bloco do número, com Copiar e a opção de gerar
// outro token (Maicol, 29/11/2026). Vem da API do Atrupe, fora do kit.

import { useState } from 'react'

import { Alert, Button, Stack, Text } from './primitives'

export type MetaWebhook = {
  callbackUrl: string | null
  verifyToken: string | null
}

async function gerarNovoToken(inboxId: number) {
  const res = await fetch('/api/atendimento/whatsapp', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ acao: 'novo_token', inbox_id: inboxId }),
  })
  const body = (await res.json().catch(() => null)) as {
    message?: string
    metaWebhook?: MetaWebhook
  } | null
  if (!res.ok || !body?.metaWebhook) {
    throw new Error(body?.message ?? 'Não deu para gerar o token agora.')
  }
  return body.metaWebhook
}

// Também usada no bloco do atendimento no celular (AcessoCelular)
export function Linha({ rotulo, valor }: { rotulo: string; valor: string }) {
  const [copiado, setCopiado] = useState(false)

  async function copiar() {
    try {
      await navigator.clipboard.writeText(valor)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      setCopiado(false)
    }
  }

  return (
    <Stack direction="row" gap={8}>
      <p className="text-sm">
        {rotulo}: <span className="break-all font-mono">{valor}</span>
      </p>
      <Button variant="secondary" onClick={copiar}>
        {copiado ? 'Copiado' : 'Copiar'}
      </Button>
    </Stack>
  )
}

export function RetornoDaMeta({
  inboxId,
  inicial,
}: {
  inboxId: number
  inicial: MetaWebhook | null | undefined
}) {
  const [retorno, setRetorno] = useState(inicial ?? null)
  const [confirmar, setConfirmar] = useState(false)
  const [gerando, setGerando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  if (!retorno?.verifyToken) return null

  async function gerar() {
    setErro(null)
    setGerando(true)
    try {
      setRetorno(await gerarNovoToken(inboxId))
      setConfirmar(false)
    } catch (error) {
      setErro((error as Error).message)
    } finally {
      setGerando(false)
    }
  }

  return (
    <Stack gap={8}>
      <Text tone="muted">
        Retorno cadastrado no app da Meta, em WhatsApp, Configuração:
      </Text>
      {retorno.callbackUrl ? (
        <Linha rotulo="URL de retorno" valor={retorno.callbackUrl} />
      ) : null}
      <Linha rotulo="Token de verificação" valor={retorno.verifyToken} />
      {confirmar ? (
        <Alert tone="warning">
          <Stack gap={8}>
            <Text>
              O token atual deixa de valer. O cadastro que já existe na Meta
              continua funcionando; o token novo só é pedido se o retorno for
              cadastrado de novo.
            </Text>
            <Stack direction="row" gap={8}>
              <Button onClick={gerar} disabled={gerando}>
                {gerando ? 'Gerando...' : 'Gerar novo token'}
              </Button>
              <Button
                variant="secondary"
                onClick={() => setConfirmar(false)}
                disabled={gerando}
              >
                Voltar
              </Button>
            </Stack>
          </Stack>
        </Alert>
      ) : (
        <div>
          <Button variant="secondary" onClick={() => setConfirmar(true)}>
            Gerar novo token
          </Button>
        </div>
      )}
      {erro ? <Alert tone="danger">{erro}</Alert> : null}
    </Stack>
  )
}

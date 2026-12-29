'use client'

// O aviso à equipe no WhatsApp (pedido de 09/12/2026): quando o robô passa uma
// conversa para uma pessoa, os números cadastrados aqui recebem uma mensagem
// pelo número oficial do atendimento, com quem escreveu, o assunto e o link da
// conversa no painel. Sem resposta em 30 minutos, sai um lembrete. A mensagem
// usa um modelo que a Meta aprova uma vez, pedido por esta tela.

import { useEffect, useState } from 'react'

import { Alert, Button, Loading, Stack, Text, TextField } from './primitives'

type Situacao =
  | 'aprovado'
  | 'em_analise'
  | 'recusado'
  | 'pausado'
  | 'nao_encontrado'

type Numero = { nome: string; numero: string; legivel: string | null }

type Resultado = {
  numero: string
  legivel: string | null
  ok: boolean
  erro?: string
}

type Envio = {
  em: string
  tipo: 'aviso' | 'lembrete' | 'teste'
  conversa: number | null
  resultados: Resultado[]
}

type Dados = {
  numeros: Numero[]
  oficial: boolean
  modelo: {
    nome: string
    texto: string
    situacao: Situacao | null
    problema: string | null
  }
  lembreteAposMin: number
  relatorio: boolean
  ultimo: Envio | null
}

type Linha = { id: number; nome: string; numero: string }

const MAX_NUMEROS = 10

async function chamar<T>(init?: RequestInit): Promise<T> {
  const res = await fetch('/api/atendimento/avisos', {
    credentials: 'same-origin',
    ...init,
    headers: init?.body ? { 'content-type': 'application/json' } : undefined,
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

function quando(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

let proximoId = 0
const linhaDe = (item?: {
  nome: string
  numero: string
  legivel?: string | null
}): Linha => ({
  id: ++proximoId,
  nome: item?.nome ?? '',
  numero: item?.legivel ?? item?.numero ?? '',
})

function SituacaoDoModelo({
  dados,
  pedindo,
  onPedir,
}: {
  dados: Dados
  pedindo: boolean
  onPedir: () => void
}) {
  const { situacao, problema } = dados.modelo
  if (!dados.oficial) return null
  if (situacao === 'aprovado') {
    return (
      <Alert tone="success">
        O modelo da mensagem está aprovado pela Meta. Os avisos já saem.
      </Alert>
    )
  }
  if (situacao === 'em_analise') {
    return (
      <Alert>
        A Meta está analisando o modelo da mensagem. Em geral leva alguns
        minutos, e os avisos começam a sair quando ela aprovar.
      </Alert>
    )
  }
  if (situacao === 'recusado') {
    return (
      <Alert tone="danger">
        A Meta recusou o modelo da mensagem. Veja o motivo no WhatsApp Manager,
        em Modelos de mensagem.
      </Alert>
    )
  }
  if (situacao === 'pausado') {
    return (
      <Alert tone="warning">
        A Meta pausou ou desativou o modelo da mensagem. Veja o motivo no
        WhatsApp Manager, em Modelos de mensagem.
      </Alert>
    )
  }
  if (situacao === 'nao_encontrado') {
    return (
      <Stack gap={8}>
        <Alert tone="warning">
          Falta pedir à Meta o modelo da mensagem. Os avisos só saem depois que
          ela aprovar.
        </Alert>
        <div>
          <Button onClick={onPedir} disabled={pedindo}>
            {pedindo ? 'Pedindo...' : 'Pedir o modelo à Meta'}
          </Button>
        </div>
      </Stack>
    )
  }
  return problema ? (
    <Alert tone="warning">
      Não deu para ver o modelo na Meta agora. {problema}
    </Alert>
  ) : null
}

function UltimoEnvio({ envio }: { envio: Envio }) {
  const aceitos = envio.resultados.filter((item) => item.ok).length
  const falhas = envio.resultados.filter((item) => !item.ok)
  return (
    <Stack gap={4}>
      <Text tone="muted">
        Último envio ({envio.tipo}
        {envio.conversa ? `, conversa ${envio.conversa}` : ''}) em{' '}
        {quando(envio.em)}: {aceitos} de {envio.resultados.length} aceito(s)
        pela Meta.
      </Text>
      {falhas.map((item) => (
        <Text key={item.numero} tone="danger">
          {item.legivel ?? item.numero}: {item.erro}
        </Text>
      ))}
    </Stack>
  )
}

export function AvisosEquipe() {
  const [dados, setDados] = useState<Dados | null>(null)
  const [linhas, setLinhas] = useState<Linha[]>([])
  const [salvando, setSalvando] = useState(false)
  const [testando, setTestando] = useState(false)
  const [pedindo, setPedindo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [feito, setFeito] = useState<string | null>(null)

  async function carregar() {
    const lido = await chamar<Dados>()
    setDados(lido)
    setLinhas(lido.numeros.length ? lido.numeros.map(linhaDe) : [linhaDe()])
  }

  useEffect(() => {
    carregar().catch((error) => setErro((error as Error).message))
  }, [])

  function mudar(id: number, campo: 'nome' | 'numero', valor: string) {
    setLinhas((atual) =>
      atual.map((linha) =>
        linha.id === id ? { ...linha, [campo]: valor } : linha,
      ),
    )
  }

  async function salvar() {
    setErro(null)
    setFeito(null)
    setSalvando(true)
    try {
      const numeros = linhas
        .filter((linha) => linha.numero.trim())
        .map(({ nome, numero }) => ({ nome, numero }))
      const salvo = await chamar<{ numeros: Numero[] }>({
        method: 'PUT',
        body: JSON.stringify({ numeros }),
      })
      setDados((atual) =>
        atual ? { ...atual, numeros: salvo.numeros } : atual,
      )
      setLinhas(salvo.numeros.length ? salvo.numeros.map(linhaDe) : [linhaDe()])
      setFeito(
        salvo.numeros.length
          ? 'Números salvos.'
          : 'Lista vazia salva: ninguém é avisado.',
      )
    } catch (error) {
      setErro((error as Error).message)
    } finally {
      setSalvando(false)
    }
  }

  async function testar() {
    setErro(null)
    setFeito(null)
    setTestando(true)
    try {
      const { ultimo } = await chamar<{ ultimo: Envio }>({
        method: 'POST',
        body: JSON.stringify({ acao: 'teste' }),
      })
      setDados((atual) => (atual ? { ...atual, ultimo } : atual))
      const aceitos = ultimo.resultados.filter((item) => item.ok).length
      if (aceitos === ultimo.resultados.length) {
        setFeito('Teste enviado. Confira se a mensagem chegou em cada celular.')
      }
    } catch (error) {
      setErro((error as Error).message)
    } finally {
      setTestando(false)
    }
  }

  async function pedirModelo() {
    setErro(null)
    setFeito(null)
    setPedindo(true)
    try {
      const { situacao } = await chamar<{ situacao: Situacao }>({
        method: 'POST',
        body: JSON.stringify({ acao: 'pedir_modelo' }),
      })
      setDados((atual) =>
        atual ? { ...atual, modelo: { ...atual.modelo, situacao } } : atual,
      )
    } catch (error) {
      setErro((error as Error).message)
    } finally {
      setPedindo(false)
    }
  }

  if (!dados) {
    return erro ? <Alert tone="danger">{erro}</Alert> : <Loading />
  }

  const salvos = dados.numeros.length

  return (
    <Stack>
      <Text>
        Quando o robô passa uma conversa para uma pessoa da equipe, os números
        abaixo recebem um aviso no WhatsApp com quem escreveu, o assunto e o
        link da conversa no painel. Se ninguém responder em{' '}
        {dados.lembreteAposMin} minutos, sai um lembrete. Os avisos saem a
        qualquer hora, pelo número oficial do atendimento.
      </Text>
      {!dados.oficial ? (
        <Alert tone="warning">
          O aviso sai pelo número oficial do atendimento, que não está ligado.
          Conecte o número oficial nesta tela.
        </Alert>
      ) : null}
      {!dados.relatorio ? (
        <Alert tone="warning">
          Na tela do robô, a opção &quot;Registrar o que o robô passou para a
          equipe&quot; está desligada. Sem ela, o robô não conta ao sistema
          quando passa uma conversa, e o aviso não sai.
        </Alert>
      ) : null}
      <SituacaoDoModelo dados={dados} pedindo={pedindo} onPedir={pedirModelo} />
      <details className="text-sm text-gray-700">
        <summary className="cursor-pointer">Ver o texto do aviso</summary>
        <pre className="mt-2 whitespace-pre-wrap rounded-md bg-gray-50 p-3 font-sans">
          {dados.modelo.texto}
        </pre>
        <p className="mt-1 text-gray-500">
          {'{{1}}'} é quem escreveu, {'{{2}}'} o assunto e {'{{3}}'} o link da
          conversa.
        </p>
      </details>

      <Stack gap={12}>
        {linhas.map((linha) => (
          <div
            key={linha.id}
            className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]"
          >
            <TextField
              label="Nome (opcional)"
              value={linha.nome}
              onChange={(valor) => mudar(linha.id, 'nome', valor)}
            />
            <TextField
              label="WhatsApp com DDD"
              value={linha.numero}
              placeholder="(47) 99262-1081"
              onChange={(valor) => mudar(linha.id, 'numero', valor)}
            />
            <div className="pb-0.5">
              <Button
                variant="secondary"
                onClick={() =>
                  setLinhas((atual) =>
                    atual.length > 1
                      ? atual.filter((item) => item.id !== linha.id)
                      : [linhaDe()],
                  )
                }
              >
                Tirar
              </Button>
            </div>
          </div>
        ))}
      </Stack>
      <Text tone="muted">
        Número de fora do Brasil: escreva com o + e o código do país.
      </Text>
      <Stack direction="row" gap={8}>
        <Button
          variant="secondary"
          onClick={() => setLinhas((atual) => [...atual, linhaDe()])}
          disabled={linhas.length >= MAX_NUMEROS}
        >
          Acrescentar número
        </Button>
        <Button onClick={salvar} disabled={salvando}>
          {salvando ? 'Salvando...' : 'Salvar números'}
        </Button>
        <Button
          variant="secondary"
          onClick={testar}
          disabled={testando || !salvos || !dados.oficial}
        >
          {testando ? 'Mandando...' : 'Mandar um teste'}
        </Button>
      </Stack>
      {dados.ultimo ? <UltimoEnvio envio={dados.ultimo} /> : null}
      {feito ? <Alert tone="success">{feito}</Alert> : null}
      {erro ? <Alert tone="danger">{erro}</Alert> : null}
    </Stack>
  )
}

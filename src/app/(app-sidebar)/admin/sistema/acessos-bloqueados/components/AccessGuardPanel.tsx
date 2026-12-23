'use client'

// Bloqueio por acesso automatizado (seguranca.md, SEG-4, 02/12/2026). Desde
// 12/12/2026 o bloqueio é da empresa inteira e cada bloqueio mostra os
// indícios do cadastro. Desde 14/12/2026 não existe bloqueio definitivo: o
// Super Admin libera sempre, e quem não deve voltar vai para a lista negra.
// Quatro partes: os bloqueios (com o desbloqueio, que é só do Super Admin), a
// lista negra, os sinais vistos nos últimos 7 dias, bloqueando ou só
// observando, e o modo de cada sinal com os números. Os sinais vistos mostram
// se um número pegaria cliente de verdade.

import { useState } from 'react'
import { toast } from 'sonner'
import { IconBan, IconDeviceFloppy, IconLockOpen } from '@tabler/icons-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { SelectBasic } from '@/components/common/form/FormSelect'
import { useRouter } from '@/hooks/useRouter'
import { formatToLocaleDateTime } from '@/lib/formatDate'
import {
  addToAccessBlacklist,
  releaseAccessBlock,
  removeFromAccessBlacklist,
  saveAccessConfig,
  type AccessBlacklistRow,
  type AccessBlockRow,
  type AccessGuardConfig,
  type AccessMode,
  type AccessSignal,
  type AccessSignalRow,
} from '@/actions/accessGuard'

const SIGNAL_NAMES: Record<AccessSignal, string> = {
  AUTOMATED_BROWSER: 'Navegador controlado por programa',
  TRAP: 'Armadilha',
  SCREEN_TRAP: 'Armadilha na tela',
  NO_CLIENT_SIGNATURE: 'Fora do sistema',
  FAST_PAGING: 'Páginas rápidas demais',
  VOLUME: 'Requisições por minuto',
  PAGE_ABOVE_LIMIT: 'Registros por página',
  MANY_MODULES: 'Vários módulos em sequência',
  MANY_EXPORTS: 'Exportações em sequência',
}

const SIGNAL_HELP: Record<AccessSignal, string> = {
  AUTOMATED_BROWSER:
    'O navegador se declara controlado por programa (robô ou agente de IA abrindo as telas). As contas dos testes automáticos ficam de fora pela configuração ACCESS_GUARD_EXEMPT_USERS da API.',
  TRAP: 'Uma rota que nenhuma tela chama. Uma pessoa usando o sistema nunca dispara.',
  SCREEN_TRAP:
    'Uma tela que nenhum menu abre. O link fica escondido de quem olha a tela e de quem usa leitor de tela: quem chega é o assistente de IA que lê o texto da página, mesmo no navegador da própria pessoa. Nasce observando: passe para "Bloquear" depois de ver, nos sinais, que ele pega o assistente e que ninguém cai nela sem querer.',
  NO_CLIENT_SIGNATURE:
    'A chamada à API não passou pelo site. Só vale com o segredo CLIENT_SIGNATURE_SECRET igual no site e na API.',
  FAST_PAGING:
    'Páginas de listagem (da 2ª em diante) pedidas em sequência. O próprio sistema busca até 50 páginas seguidas ao carregar materiais, papéis e processos: o número precisa ficar acima disso.',
  VOLUME:
    'Requisições da mesma pessoa em um minuto, em qualquer tela. Passar rápido pelas telas chega a 300.',
  PAGE_ABOVE_LIMIT:
    'Pedir mais registros por página do que as telas mostram. Algumas listas de seleção ainda pedem a lista inteira: deixe observando até elas serem trocadas por busca.',
  MANY_MODULES:
    'Listagens de módulos diferentes (clientes, produtos, financeiro…) em pouco tempo. Uma tela só já lista 3 ou mais: o número precisa ficar bem acima disso.',
  MANY_EXPORTS: 'Exportações da mesma pessoa em pouco tempo.',
}

const MODE_OPTIONS: { value: AccessMode; label: string }[] = [
  { value: 'block', label: 'Bloquear' },
  { value: 'observe', label: 'Só observar' },
  { value: 'off', label: 'Desligado' },
]

const SIGNAL_ORDER: AccessSignal[] = [
  'AUTOMATED_BROWSER',
  'TRAP',
  'SCREEN_TRAP',
  'NO_CLIENT_SIGNATURE',
  'FAST_PAGING',
  'VOLUME',
  'PAGE_ABOVE_LIMIT',
  'MANY_MODULES',
  'MANY_EXPORTS',
]

/** No bloqueio da empresa, o nome é o de quem disparou o sinal. */
const whoOf = (row: {
  userId: string | null
  companyId: string | null
  userName: string | null
  companyName: string | null
}) =>
  row.companyId && !row.userId
    ? (row.companyName ?? 'Empresa inteira')
    : (row.userName ?? 'Usuário')

interface Props {
  blocks: AccessBlockRow[]
  blacklist: AccessBlacklistRow[]
  signals: AccessSignalRow[]
  config: AccessGuardConfig | null
  error: string | null
}

export function AccessGuardPanel({
  blocks,
  blacklist,
  signals,
  config,
  error,
}: Props) {
  const active = blocks.filter((block) => !block.releasedAt)
  const released = blocks.filter((block) => block.releasedAt)

  return (
    <div className="space-y-5">
      {error ? (
        <p className="rounded-lg border border-warning-300 bg-warning-50 px-4 py-3 text-sm text-warning-700">
          {error}
        </p>
      ) : null}
      <BlocksCard active={active} released={released} />
      <BlacklistCard entries={blacklist} />
      <SignalsCard signals={signals} />
      {config ? <ConfigCard initial={config} /> : null}
    </div>
  )
}

function BlocksCard({
  active,
  released,
}: {
  active: AccessBlockRow[]
  released: AccessBlockRow[]
}) {
  const [releasing, setReleasing] = useState<AccessBlockRow | null>(null)
  const [listing, setListing] = useState<AccessBlockRow | null>(null)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Bloqueados agora</CardTitle>
        <CardDescription>
          As empresas que um sinal de robô ou IA bloqueou. O bloqueio vale para
          todos os usuários da empresa: as sessões caem na hora, a tela leva ao
          suporte no WhatsApp, e os administradores da conta e os Super Admins
          recebem um e-mail. A pessoa se justifica e o Super Admin libera: não
          existe bloqueio definitivo, e cada bloqueio e cada liberação ficam
          registrados. Quem não deve voltar vai para a lista negra. Os indícios
          do cadastro são só informação.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 p-6 pt-0">
        {active.length === 0 ? (
          <p className="text-sm text-gray-600">Ninguém bloqueado.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Empresa</TableHead>
                <TableHead>Quem disparou</TableHead>
                <TableHead>Motivo</TableHead>
                <TableHead>Quando</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {active.map((block) => (
                <TableRow key={block.id}>
                  <TableCell>
                    <p className="font-medium text-gray-900">
                      {block.companyName ?? '—'}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {block.blacklistId ? (
                        <Badge variant="errorLight" size="sm">
                          Lista negra
                        </Badge>
                      ) : null}
                      {(block.companyBlocks ?? 1) > 1 ? (
                        <Badge variant="amber" size="sm">
                          {block.companyBlocks}º bloqueio
                        </Badge>
                      ) : null}
                    </div>
                    <SignupHints block={block} />
                  </TableCell>
                  <TableCell>
                    <p className="text-gray-900">{block.userName ?? '—'}</p>
                    {block.userEmail ? (
                      <p className="text-xs text-gray-500">{block.userEmail}</p>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <p className="text-gray-900">{block.signalLabel}</p>
                    <p className="text-xs text-gray-500">{block.detail}</p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatToLocaleDateTime(block.createdAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap justify-end gap-2">
                      {block.companyId && !block.blacklistId ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          LeftIcon={IconBan}
                          onClick={() => setListing(block)}
                        >
                          Lista negra
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        LeftIcon={IconLockOpen}
                        onClick={() => setReleasing(block)}
                      >
                        Desbloquear
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        {released.length ? (
          <details className="text-sm text-gray-600">
            <summary className="cursor-pointer">
              Desbloqueados ({released.length})
            </summary>
            <ul className="mt-2 space-y-1">
              {released.map((block) => (
                <li key={block.id}>
                  {block.companyName ?? '—'} · {block.userName ?? '—'} ·{' '}
                  {block.signalLabel}
                  {block.blacklistId ? ' · na lista negra' : ''} · desbloqueado
                  em {formatToLocaleDateTime(block.releasedAt ?? '')}
                  {block.releaseNote ? ` (${block.releaseNote})` : ''}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </CardContent>
      <ReleaseDialog block={releasing} onClose={() => setReleasing(null)} />
      <BlacklistDialog block={listing} onClose={() => setListing(null)} />
    </Card>
  )
}

/** Lista negra (14/12/2026): a empresa que o Super Admin decide que não volta. */
function BlacklistCard({ entries }: { entries: AccessBlacklistRow[] }) {
  const router = useRouter()
  const [removing, setRemoving] = useState<string | null>(null)

  async function handleRemove(entry: AccessBlacklistRow) {
    setRemoving(entry.id)
    const result = await removeFromAccessBlacklist(entry.id)
    setRemoving(null)
    if (!result.success) {
      toast.error(result.message)
      return
    }
    toast.success(`${entry.companyName ?? 'Empresa'} saiu da lista negra.`)
    router.refresh()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Lista negra</CardTitle>
        <CardDescription>
          As empresas que não voltam. Enquanto a empresa estiver na lista,
          ninguém dela acessa, mesmo depois de desbloqueada, e um cadastro novo
          com o mesmo e-mail ou o mesmo celular é recusado. Para pôr uma empresa
          na lista, use o botão &quot;Lista negra&quot; no bloqueio dela. A
          entrada e a saída ficam registradas.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-6 pt-0">
        {entries.length === 0 ? (
          <p className="text-sm text-gray-600">Ninguém na lista negra.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Empresa</TableHead>
                <TableHead>Quem pôs</TableHead>
                <TableHead>Motivo</TableHead>
                <TableHead>Quando</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="font-medium text-gray-900">
                    {entry.companyName ?? '—'}
                  </TableCell>
                  <TableCell>{entry.createdByName ?? '—'}</TableCell>
                  <TableCell>{entry.note ?? '—'}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatToLocaleDateTime(entry.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      isLoading={removing === entry.id}
                      onClick={() => handleRemove(entry)}
                    >
                      Tirar da lista
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

function BlacklistDialog({
  block,
  onClose,
}: {
  block: AccessBlockRow | null
  onClose: () => void
}) {
  const router = useRouter()
  const [note, setNote] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  async function handleAdd() {
    if (!block?.companyId) return
    setIsSaving(true)
    const result = await addToAccessBlacklist(block.companyId, note.trim())
    setIsSaving(false)
    if (!result.success) {
      toast.error(result.message)
      return
    }
    toast.success(`${block.companyName ?? 'Empresa'} está na lista negra.`)
    setNote('')
    onClose()
    router.refresh()
  }

  return (
    <Dialog open={!!block} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Pôr {block?.companyName ?? 'a empresa'} na lista negra
          </DialogTitle>
          <DialogDescription>
            Ninguém da empresa acessa enquanto ela estiver na lista, mesmo que o
            bloqueio seja liberado, e o e-mail e o celular do cadastro dela não
            abrem outro teste. Você pode tirar a empresa da lista depois.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-2">
          <Label htmlFor="blacklist-note">Motivo (opcional)</Label>
          <Textarea
            id="blacklist-note"
            maxLength={300}
            rows={3}
            placeholder="Ex.: usou assistente de IA para copiar as telas"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="button"
            variant="error"
            LeftIcon={IconBan}
            isLoading={isSaving}
            onClick={handleAdd}
          >
            Pôr na lista negra
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Celular, domínio ou conexão do cadastro vistos em outra empresa bloqueada. */
function SignupHints({ block }: { block: AccessBlockRow }) {
  const hints = block.signupHints ?? []
  if (!hints.length) return null
  return (
    <ul className="mt-2 space-y-0.5 text-xs text-warning-700">
      {hints.map((hint) => (
        <li key={`${hint.kind}-${hint.companyId}`}>
          {hint.label} ({hint.value}) de {hint.companyName ?? 'outra empresa'},
          bloqueada
          {hint.blockedAt
            ? ` em ${formatToLocaleDateTime(hint.blockedAt)}`
            : ''}
        </li>
      ))}
    </ul>
  )
}

function ReleaseDialog({
  block,
  onClose,
}: {
  block: AccessBlockRow | null
  onClose: () => void
}) {
  const router = useRouter()
  const [note, setNote] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  async function handleRelease() {
    if (!block) return
    setIsSaving(true)
    const result = await releaseAccessBlock(block.id, note.trim())
    setIsSaving(false)
    if (!result.success) {
      toast.error(result.message)
      return
    }
    toast.success(`${whoOf(block)} desbloqueado.`)
    setNote('')
    onClose()
    router.refresh()
  }

  return (
    <Dialog open={!!block} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Desbloquear {block ? whoOf(block) : ''}</DialogTitle>
          <DialogDescription>
            {block?.signalLabel}: {block?.detail}. Todos os usuários da empresa
            voltam a entrar na hora
            {block?.blacklistId
              ? ', mas só depois que a empresa sair da lista negra'
              : ''}
            . A liberação fica registrada.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-2">
          <Label htmlFor="release-note">Motivo do desbloqueio (opcional)</Label>
          <Textarea
            id="release-note"
            maxLength={300}
            rows={3}
            placeholder="Ex.: conferido com o cliente, era uma integração dele"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="button"
            LeftIcon={IconLockOpen}
            isLoading={isSaving}
            onClick={handleRelease}
          >
            Desbloquear
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function SignalsCard({ signals }: { signals: AccessSignalRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sinais dos últimos 7 dias</CardTitle>
        <CardDescription>
          Cada sinal visto, bloqueando ou só observando. O mesmo sinal da mesma
          pessoa aparece no máximo uma vez a cada 10 minutos. Antes de passar um
          sinal para &quot;Bloquear&quot;, confira aqui se ele pegaria gente
          usando o sistema normalmente.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-6 pt-0">
        {signals.length === 0 ? (
          <p className="text-sm text-gray-600">
            Nenhum sinal nos últimos 7 dias.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Quando</TableHead>
                <TableHead>Sinal</TableHead>
                <TableHead>Quem</TableHead>
                <TableHead>O que foi visto</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {signals.map((signal) => (
                <TableRow key={signal.id}>
                  <TableCell className="whitespace-nowrap">
                    {formatToLocaleDateTime(signal.createdAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      <span>
                        {SIGNAL_NAMES[signal.signal] ?? signal.signal}
                      </span>
                      <Badge
                        variant={
                          signal.mode === 'block'
                            ? 'errorLight'
                            : 'neutralLight'
                        }
                      >
                        {signal.mode === 'block' ? 'Bloqueou' : 'Observado'}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <p>{signal.userName ?? '—'}</p>
                    <p className="text-xs text-gray-500">
                      {signal.companyName ?? ''}
                    </p>
                  </TableCell>
                  <TableCell className="text-sm text-gray-700">
                    {signal.detail}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

// A faixa de cada número é a mesma que o servidor aceita: fora dela, o
// salvar é recusado com o nome do campo (21/12/2026)
const NUMBER_FIELDS: {
  key: keyof Omit<AccessGuardConfig, 'modes'>
  label: string
  min: number
  max: number
}[] = [
  {
    key: 'pagingCount',
    label: 'Páginas rápidas: quantas páginas',
    min: 2,
    max: 1000,
  },
  {
    key: 'pagingSeconds',
    label: 'Páginas rápidas: em quantos segundos',
    min: 1,
    max: 600,
  },
  { key: 'perMinute', label: 'Requisições por minuto', min: 30, max: 100000 },
  {
    key: 'pageLimit',
    label: 'Registros por página, no máximo',
    min: 10,
    max: 100000,
  },
  {
    key: 'modulesCount',
    label: 'Vários módulos: quantos módulos',
    min: 2,
    max: 100,
  },
  {
    key: 'modulesSeconds',
    label: 'Vários módulos: em quantos segundos',
    min: 5,
    max: 3600,
  },
  {
    key: 'exportsCount',
    label: 'Exportações: mais de quantas',
    min: 1,
    max: 1000,
  },
  {
    key: 'exportsMinutes',
    label: 'Exportações: em quantos minutos',
    min: 1,
    max: 1440,
  },
]

const asNumber = (value: number) => value.toLocaleString('pt-BR')

function ConfigCard({ initial }: { initial: AccessGuardConfig }) {
  const router = useRouter()
  const [config, setConfig] = useState(initial)
  const [isSaving, setIsSaving] = useState(false)

  async function handleSave() {
    setIsSaving(true)
    const result = await saveAccessConfig(config)
    setIsSaving(false)
    if (!result.success) {
      toast.error(result.message)
      return
    }
    setConfig(result.data)
    toast.success('Configuração dos sinais salva.')
    router.refresh()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sinais e números</CardTitle>
        <CardDescription>
          A armadilha já nasce bloqueando. Os outros sinais nascem observando:
          passe para &quot;Bloquear&quot; depois de conferir os sinais vistos. A
          mudança vale em até 1 minuto, sem publicar versão.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6 p-6 pt-0">
        <div className="space-y-3">
          {SIGNAL_ORDER.map((signal) => (
            <div
              key={signal}
              className="grid gap-3 border-b border-gray-100 pb-3 sm:grid-cols-[minmax(0,1fr)_200px] sm:items-center"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-900">
                  {SIGNAL_NAMES[signal]}
                </p>
                <p className="text-sm text-gray-600">{SIGNAL_HELP[signal]}</p>
              </div>
              <SelectBasic
                name={`mode-${signal}`}
                label={`Modo: ${SIGNAL_NAMES[signal]}`}
                hideLabel
                options={MODE_OPTIONS}
                value={config.modes[signal]}
                onChange={(value) =>
                  setConfig((current) => ({
                    ...current,
                    modes: { ...current.modes, [signal]: value as AccessMode },
                  }))
                }
              />
            </div>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {NUMBER_FIELDS.map(({ key, label, min, max }) => (
            <div key={key} className="flex flex-col gap-2">
              <Label htmlFor={`number-${key}`}>{label}</Label>
              <Input
                id={`number-${key}`}
                type="number"
                min={min}
                max={max}
                aria-describedby={`range-${key}`}
                value={config[key]}
                onChange={(event) =>
                  setConfig((current) => ({
                    ...current,
                    [key]: Number(event.target.value),
                  }))
                }
              />
              <p id={`range-${key}`} className="text-xs text-gray-500">
                De {asNumber(min)} a {asNumber(max)}
              </p>
            </div>
          ))}
        </div>
        <div className="flex justify-end">
          <Button
            type="button"
            LeftIcon={IconDeviceFloppy}
            isLoading={isSaving}
            onClick={handleSave}
          >
            Salvar
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

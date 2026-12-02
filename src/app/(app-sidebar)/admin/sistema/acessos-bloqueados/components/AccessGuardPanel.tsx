'use client'

// Bloqueio por acesso automatizado (seguranca.md, SEG-4, 02/12/2026).
// Três partes: os bloqueios (com o desbloqueio, que é só do Super Admin), os
// sinais vistos nos últimos 7 dias, bloqueando ou só observando, e o modo de
// cada sinal com os números. Um sinal novo começa observando: os sinais vistos
// mostram se o número pegaria cliente de verdade antes de ligar o bloqueio.

import { useState } from 'react'
import { toast } from 'sonner'
import { IconDeviceFloppy, IconLockOpen } from '@tabler/icons-react'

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
  releaseAccessBlock,
  saveAccessConfig,
  type AccessBlockRow,
  type AccessGuardConfig,
  type AccessMode,
  type AccessSignal,
  type AccessSignalRow,
} from '@/actions/accessGuard'

const SIGNAL_NAMES: Record<AccessSignal, string> = {
  TRAP: 'Armadilha',
  NO_CLIENT_SIGNATURE: 'Fora do sistema',
  FAST_PAGING: 'Páginas rápidas demais',
  VOLUME: 'Requisições por minuto',
  PAGE_ABOVE_LIMIT: 'Registros por página',
  MANY_MODULES: 'Vários módulos em sequência',
  MANY_EXPORTS: 'Exportações em sequência',
}

const SIGNAL_HELP: Record<AccessSignal, string> = {
  TRAP: 'Uma rota que nenhuma tela chama. Uma pessoa usando o sistema nunca dispara.',
  NO_CLIENT_SIGNATURE:
    'A chamada à API não passou pelo site. Só vale com o segredo CLIENT_SIGNATURE_SECRET igual no site e na API.',
  FAST_PAGING: 'Páginas de listagem (da 2ª em diante) pedidas em sequência.',
  VOLUME: 'Requisições da mesma pessoa em um minuto, em qualquer tela.',
  PAGE_ABOVE_LIMIT:
    'Pedir mais registros por página do que as telas mostram. Algumas listas de seleção ainda pedem a lista inteira: deixe observando até elas serem trocadas por busca.',
  MANY_MODULES:
    'Listagens de módulos diferentes (clientes, produtos, financeiro…) em pouco tempo.',
  MANY_EXPORTS: 'Exportações da mesma pessoa em pouco tempo.',
}

const MODE_OPTIONS: { value: AccessMode; label: string }[] = [
  { value: 'block', label: 'Bloquear' },
  { value: 'observe', label: 'Só observar' },
  { value: 'off', label: 'Desligado' },
]

const SIGNAL_ORDER: AccessSignal[] = [
  'TRAP',
  'NO_CLIENT_SIGNATURE',
  'FAST_PAGING',
  'VOLUME',
  'PAGE_ABOVE_LIMIT',
  'MANY_MODULES',
  'MANY_EXPORTS',
]

const whoOf = (row: { userName: string | null; companyName: string | null }) =>
  row.userName ?? 'Empresa inteira'

interface Props {
  blocks: AccessBlockRow[]
  signals: AccessSignalRow[]
  config: AccessGuardConfig | null
  error: string | null
}

export function AccessGuardPanel({ blocks, signals, config, error }: Props) {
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

  return (
    <Card>
      <CardHeader>
        <CardTitle>Bloqueados agora</CardTitle>
        <CardDescription>
          Quem um sinal de robô ou IA bloqueou. A sessão cai na hora, o login é
          recusado com &quot;atividade suspeita&quot;, e os administradores da
          conta e os Super Admins recebem um e-mail. Se outro usuário da mesma
          empresa repetir, a empresa inteira é bloqueada. Só o Super Admin
          desbloqueia.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 p-6 pt-0">
        {active.length === 0 ? (
          <p className="text-sm text-gray-600">Ninguém bloqueado.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Quem</TableHead>
                <TableHead>Empresa</TableHead>
                <TableHead>Motivo</TableHead>
                <TableHead>Quando</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {active.map((block) => (
                <TableRow key={block.id}>
                  <TableCell>
                    <p className="font-medium text-gray-900">{whoOf(block)}</p>
                    {block.userEmail ? (
                      <p className="text-xs text-gray-500">{block.userEmail}</p>
                    ) : null}
                  </TableCell>
                  <TableCell>{block.companyName ?? '—'}</TableCell>
                  <TableCell>
                    <p className="text-gray-900">{block.signalLabel}</p>
                    <p className="text-xs text-gray-500">{block.detail}</p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatToLocaleDateTime(block.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      LeftIcon={IconLockOpen}
                      onClick={() => setReleasing(block)}
                    >
                      Desbloquear
                    </Button>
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
                  {whoOf(block)} · {block.companyName ?? '—'} ·{' '}
                  {block.signalLabel} · desbloqueado em{' '}
                  {formatToLocaleDateTime(block.releasedAt ?? '')}
                  {block.releaseNote ? ` (${block.releaseNote})` : ''}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </CardContent>
      <ReleaseDialog block={releasing} onClose={() => setReleasing(null)} />
    </Card>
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
            {block?.signalLabel}: {block?.detail}. A pessoa volta a entrar na
            hora. Se o mesmo sinal acontecer de novo, ela é bloqueada de novo.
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

const NUMBER_FIELDS: {
  key: keyof Omit<AccessGuardConfig, 'modes'>
  label: string
}[] = [
  { key: 'pagingCount', label: 'Páginas rápidas: quantas páginas' },
  { key: 'pagingSeconds', label: 'Páginas rápidas: em quantos segundos' },
  { key: 'perMinute', label: 'Requisições por minuto' },
  { key: 'pageLimit', label: 'Registros por página, no máximo' },
  { key: 'modulesCount', label: 'Vários módulos: quantos módulos' },
  { key: 'modulesSeconds', label: 'Vários módulos: em quantos segundos' },
  { key: 'exportsCount', label: 'Exportações: mais de quantas' },
  { key: 'exportsMinutes', label: 'Exportações: em quantos minutos' },
]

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
          {NUMBER_FIELDS.map(({ key, label }) => (
            <div key={key} className="flex flex-col gap-2">
              <Label htmlFor={`number-${key}`}>{label}</Label>
              <Input
                id={`number-${key}`}
                type="number"
                min={1}
                value={config[key]}
                onChange={(event) =>
                  setConfig((current) => ({
                    ...current,
                    [key]: Number(event.target.value),
                  }))
                }
              />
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

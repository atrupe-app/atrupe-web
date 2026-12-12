'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'

// UI
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input-uncontrolled'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'

// Actions
import {
  lerRegrasDoCadastro,
  salvarRegrasDoCadastro,
} from '@/actions/protecao-cadastro'

// Types
import type { RegrasDoCadastro } from '@/types/protecao-cadastro'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

type Listas = {
  allowedEmails: string
  blockedEmailDomains: string
  exemptEmailDomains: string
}

const REGRAS: {
  key: keyof RegrasDoCadastro['rules']
  label: string
  help: string
}[] = [
  {
    key: 'automation',
    label: 'Navegador automatizado',
    help: 'Robôs e agentes de IA (navigator.webdriver, Playwright, Puppeteer, Selenium, curl...), no cadastro, no login e no uso.',
  },
  {
    key: 'duplicatePhone',
    label: 'Celular repetido',
    help: 'O celular do cadastro já é de outro usuário do Atrupe.',
  },
  {
    key: 'sharedIp',
    label: 'IP repetido',
    help: 'Outro teste foi aberto do mesmo IP nos últimos dias (abaixo).',
  },
  {
    key: 'blockedDomain',
    label: 'Domínio bloqueado',
    help: 'O domínio do e-mail está na lista de domínios bloqueados (abaixo).',
  },
  {
    key: 'tour',
    label: 'Passeio pelas telas',
    help: 'Muitas telas diferentes em pouco tempo, quase sem cadastrar nada.',
  },
]

const paraTexto = (lista: string[]) => lista.join('\n')
const paraLista = (texto: string) =>
  texto
    .split(/[\n,;]+/)
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)

/** As regras da proteção do cadastro, que valem na hora (sem deploy). */
export function RulesDialog({ open, onOpenChange }: Props) {
  const [regras, setRegras] = useState<RegrasDoCadastro | null>(null)
  const [listas, setListas] = useState<Listas | null>(null)
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (!open) return
    setRegras(null)
    lerRegrasDoCadastro().then((result) => {
      if (!result.success || !result.data) {
        toast.error(result.message ?? 'Não foi possível ler as regras.')
        onOpenChange(false)
        return
      }
      setRegras(result.data)
      setListas({
        allowedEmails: paraTexto(result.data.allowedEmails),
        blockedEmailDomains: paraTexto(result.data.blockedEmailDomains),
        exemptEmailDomains: paraTexto(result.data.exemptEmailDomains),
      })
    })
  }, [open, onOpenChange])

  const numero = (
    campo: keyof RegrasDoCadastro['tour'],
    valor: string,
  ): void => {
    if (!regras) return
    setRegras({
      ...regras,
      tour: { ...regras.tour, [campo]: Number(valor.replace(/\D/g, '')) || 0 },
    })
  }

  const salvar = async () => {
    if (!regras || !listas) return
    setSalvando(true)
    const result = await salvarRegrasDoCadastro({
      ...regras,
      allowedEmails: paraLista(listas.allowedEmails),
      blockedEmailDomains: paraLista(listas.blockedEmailDomains),
      exemptEmailDomains: paraLista(listas.exemptEmailDomains),
    })
    setSalvando(false)
    if (!result.success) {
      toast.error(result.message ?? 'Não foi possível salvar as regras.')
      return
    }
    toast.success('Regras salvas. Já valem para os próximos cadastros.')
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Regras do cadastro de teste</DialogTitle>
          <DialogDescription>
            Valem na hora. Só contas de teste com até 30 dias são analisadas, e
            a conta liberada pelo suporte não é bloqueada de novo por elas.
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
          {!regras || !listas ? (
            <div className="space-y-3">
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-6 w-11/12" />
              <Skeleton className="h-6 w-10/12" />
            </div>
          ) : (
            <div className="space-y-6">
              <section className="space-y-3">
                <Toggle
                  id="corporate"
                  label="Barrar e-mails temporários"
                  help="Recusa as caixas descartáveis (Mailinator, YOPmail e parecidas). O e-mail pessoal (Gmail, Hotmail, Outlook) abre o teste normalmente. Os e-mails liberados abaixo passam."
                  checked={regras.corporateEmailRequired}
                  onChange={(value) =>
                    setRegras({ ...regras, corporateEmailRequired: value })
                  }
                />
                <Toggle
                  id="block"
                  label="Bloquear na primeira suspeita"
                  help="Desligado, nenhuma regra abaixo bloqueia. As telas abertas continuam registradas."
                  checked={regras.blockOnSuspicion}
                  onChange={(value) =>
                    setRegras({ ...regras, blockOnSuspicion: value })
                  }
                />
              </section>

              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-gray-800">
                  Sinais de suspeita
                </h3>
                {REGRAS.map((regra) => (
                  <Toggle
                    key={regra.key}
                    id={`rule-${regra.key}`}
                    label={regra.label}
                    help={regra.help}
                    checked={regras.rules[regra.key]}
                    disabled={!regras.blockOnSuspicion}
                    onChange={(value) =>
                      setRegras({
                        ...regras,
                        rules: { ...regras.rules, [regra.key]: value },
                      })
                    }
                  />
                ))}
              </section>

              <section className="grid gap-4 sm:grid-cols-4">
                <NumberField
                  id="window"
                  label="Janela do passeio (min)"
                  value={regras.tour.windowMinutes}
                  onChange={(v) => numero('windowMinutes', v)}
                />
                <NumberField
                  id="screens"
                  label="Telas na janela (mín.)"
                  value={regras.tour.minScreens}
                  onChange={(v) => numero('minScreens', v)}
                />
                <NumberField
                  id="writes"
                  label="Cadastros na janela (máx.)"
                  value={regras.tour.maxWrites}
                  onChange={(v) => numero('maxWrites', v)}
                />
                <NumberField
                  id="ipdays"
                  label="IP repetido (dias)"
                  value={regras.sharedIpDays}
                  onChange={(v) =>
                    setRegras({
                      ...regras,
                      sharedIpDays: Number(v.replace(/\D/g, '')) || 0,
                    })
                  }
                />
              </section>

              <section className="grid gap-4 sm:grid-cols-3">
                <ListField
                  id="allowed"
                  label="E-mails liberados"
                  help="Passam pela regra dos e-mails temporários. Um por linha."
                  value={listas.allowedEmails}
                  onChange={(v) => setListas({ ...listas, allowedEmails: v })}
                />
                <ListField
                  id="blocked"
                  label="Domínios bloqueados"
                  help="O cadastro com eles entra bloqueado. Um por linha."
                  value={listas.blockedEmailDomains}
                  onChange={(v) =>
                    setListas({ ...listas, blockedEmailDomains: v })
                  }
                />
                <ListField
                  id="exempt"
                  label="Domínios isentos"
                  help="Nunca analisados (a Atrupe e os testes automáticos). Um por linha."
                  value={listas.exemptEmailDomains}
                  onChange={(v) =>
                    setListas({ ...listas, exemptEmailDomains: v })
                  }
                />
              </section>
            </div>
          )}
        </DialogBody>

        <DialogFooter className="mt-4 gap-2">
          <Button variant="neutralOutline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={salvar} isLoading={salvando} disabled={!regras}>
            Salvar regras
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Toggle({
  id,
  label,
  help,
  checked,
  disabled,
  onChange,
}: {
  id: string
  label: string
  help: string
  checked: boolean
  disabled?: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className="flex items-start gap-3">
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
      />
      <div>
        <Label htmlFor={id} className="text-sm font-medium text-gray-800">
          {label}
        </Label>
        <p className="text-xs text-gray-500">{help}</p>
      </div>
    </div>
  )
}

function NumberField({
  id,
  label,
  value,
  onChange,
}: {
  id: string
  label: string
  value: number
  onChange: (value: string) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-xs text-gray-700">
        {label}
      </Label>
      <Input
        id={id}
        inputMode="numeric"
        value={String(value)}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}

function ListField({
  id,
  label,
  help,
  value,
  onChange,
}: {
  id: string
  label: string
  help: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-sm font-medium text-gray-800">
        {label}
      </Label>
      <Textarea
        id={id}
        rows={6}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <p className="text-xs text-gray-500">{help}</p>
    </div>
  )
}

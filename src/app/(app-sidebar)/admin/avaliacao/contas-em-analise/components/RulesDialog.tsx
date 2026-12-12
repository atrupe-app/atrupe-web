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
  exemptEmailDomains: string
}

const paraTexto = (lista: string[]) => lista.join('\n')
const paraLista = (texto: string) =>
  texto
    .split(/[\n,;]+/)
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)

/**
 * As regras da proteção do cadastro, que valem na hora (sem deploy). A análise
 * automática das contas em teste (passeio, celular e conexão repetidos,
 * domínios bloqueados) saiu em 12/12/2026: a leitura automatizada é barrada
 * para todas as contas em Sistema > Acessos bloqueados (SEG-4).
 */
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
        exemptEmailDomains: paraTexto(result.data.exemptEmailDomains),
      })
    })
  }, [open, onOpenChange])

  const salvar = async () => {
    if (!regras || !listas) return
    setSalvando(true)
    const result = await salvarRegrasDoCadastro({
      ...regras,
      allowedEmails: paraLista(listas.allowedEmails),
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
            Valem na hora. O robô ou agente de IA que abre as telas é barrado
            para todas as contas em Sistema &gt; Acessos bloqueados; aqui fica
            só o e-mail do cadastro.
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
              </section>

              <section className="grid gap-4 sm:grid-cols-2">
                <ListField
                  id="allowed"
                  label="E-mails liberados"
                  help="Passam pela regra dos e-mails temporários. Um por linha."
                  value={listas.allowedEmails}
                  onChange={(v) => setListas({ ...listas, allowedEmails: v })}
                />
                <ListField
                  id="exempt"
                  label="Domínios isentos"
                  help="Não passam pela regra do e-mail (a Atrupe e os testes automáticos). Um por linha."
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

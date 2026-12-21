'use client'

// O cadastro da frente de caixa (FC-15): cada frente tem a sua conferência
// do fechamento (FC-7), a tolerância da quebra, o arredondamento no balcão
// em valor ou em percentual (FC-18) e a conta da gaveta. Criar e mudar exige
// "Configurar frente de caixa", que só o administrador tem por padrão.

// React
import { InfoHint } from '@/components/common/InfoHint'
import { useEffect, useMemo, useState } from 'react'

// UI
import {
  Dialog,
  DialogBody,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogDescription,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { SelectBasic } from '@/components/common/form/FormSelect'
import { MoneyInput } from '../../_components/cash/CashCountCheck'
import { AccountCompanySelect } from '@/components/common/form/global-inputs/AccountCompanySelect'

// Types
import type { CashFrontValues } from '../types'

// Actions
import { getCashFronts, saveCashFront } from '@/actions/cash-front'
import { getBankAccounts } from '@/actions/cash-accounts'
import { getData } from '@/actions/_cruds'

// Hooks
import { useCompany } from '@/hooks/queries/useCompany'

// Third-party
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'

// Icons
import { IconPlus } from '@tabler/icons-react'

const NEW = 'nova'

// A frente sem conta própria usa a padrão da forma
const DEFAULT_ACCOUNT = 'padrao'

const blank: CashFrontValues = {
  name: '',
  isDefault: false,
  isActive: true,
  blindCount: false,
  shortageTolerance: null,
  roundingType: 'VALUE',
  roundingLimit: 100,
  drawerAccountId: null,
  pixAccountId: null,
  cardAccountId: null,
  userIds: [],
  subCompanyId: null,
}

export function CashFrontSettingsDialog({
  open,
  onDone,
  onOpenChange,
  usage,
}: {
  open: boolean
  onDone: () => void
  onOpenChange: (open: boolean) => void
  /**
   * "Usar frente de caixa" (Maicol, 18/12/2026): liga-se aqui dentro, em
   * Configurações › Financeiro. Na tela do caixa a janela vem sem a chave.
   */
  usage?: {
    enabled: boolean
    saving: boolean
    onChange: (enabled: boolean) => void
  }
}) {
  const on = usage ? usage.enabled : true
  const queryClient = useQueryClient()
  const [selected, setSelected] = useState('')
  const [form, setForm] = useState(blank)
  const [saving, setSaving] = useState(false)

  const { data: frontsRes } = useQuery({
    enabled: open && on,
    queryKey: ['cash-fronts'],
    queryFn: () => getCashFronts(),
  })
  const { data: accountsRes } = useQuery({
    enabled: open && on,
    staleTime: Infinity,
    queryKey: ['bank-accounts'],
    queryFn: () => getBankAccounts(),
  })
  // Quem pode operar a frente: os colaboradores com usuário (item 2)
  const { data: employeesRes } = useQuery({
    enabled: open && on,
    staleTime: 60_000,
    queryKey: ['cash-front-users'],
    queryFn: () =>
      getData({ route: '/employee/list', filters: { limit: '200' } }),
  })
  const users = (
    (employeesRes?.data || []) as {
      userId?: string | null
      name?: string | null
      isActive?: boolean
      user?: { name?: string | null } | null
    }[]
  )
    .filter((employee) => employee.userId && employee.isActive !== false)
    .map((employee) => ({
      id: employee.userId as string,
      name: employee.name || employee.user?.name || 'Sem nome',
    }))
  const fronts = useMemo(() => frontsRes?.data || [], [frontsRes])
  // A principal vem primeiro: é a empresa da frente sem empresa escolhida
  const { data: companies } = useCompany()
  const principalId = companies?.[0]?.id
  // A gaveta é sempre uma conta Caixa (caixa físico)
  const drawers = (accountsRes?.data || []).filter(
    (account) => account.isActive && account.kind === 'CASH',
  )
  // O PIX e o cartão vão para um banco ou uma operadora (CX-2)
  const receivingAccounts = [
    { value: DEFAULT_ACCOUNT, label: 'A padrão da forma' },
    ...(accountsRes?.data || [])
      .filter((account) => account.isActive && account.kind !== 'CASH')
      .map((account) => ({ value: account.id, label: account.name })),
  ]

  useEffect(() => {
    if (open && !selected && fronts.length) setSelected(fronts[0].id)
  }, [open, selected, fronts])

  useEffect(() => {
    if (selected === NEW) return setForm({ ...blank, name: '' })
    const front = fronts.find((item) => item.id === selected)
    if (front) {
      setForm({
        name: front.name,
        isDefault: front.isDefault,
        isActive: front.isActive,
        blindCount: front.blindCount,
        shortageTolerance: front.shortageTolerance,
        roundingType: front.roundingType,
        roundingLimit: front.roundingLimit,
        drawerAccountId: front.drawerAccountId,
        pixAccountId: front.pixAccountId,
        cardAccountId: front.cardAccountId,
        userIds: front.userIds ?? [],
        subCompanyId: front.subCompanyId ?? null,
      })
    }
  }, [selected, fronts])

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((current) => ({ ...current, [key]: value }))

  const save = async () => {
    setSaving(true)
    const res = await saveCashFront(
      selected === NEW ? undefined : selected,
      form,
    )
    setSaving(false)

    if (!res.success) return toast.error(res.message)

    toast.success('Frente de caixa salva')
    if (res.data?.id) setSelected(res.data.id)
    await queryClient.invalidateQueries({ queryKey: ['cash-fronts'] })
    onDone()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Configurar frente de caixa</DialogTitle>
          <DialogDescription>
            Cada frente tem a sua conferência do fechamento, a tolerância da
            quebra, o arredondamento no balcão e a gaveta.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">
          {usage ? (
            <label className="flex cursor-pointer items-start gap-3 rounded-md border p-3">
              <Switch
                className="mt-0.5"
                checked={usage.enabled}
                disabled={usage.saving}
                onCheckedChange={usage.onChange}
                aria-label="Usar frente de caixa"
              />
              <span className="space-y-1">
                <span className="block text-sm font-medium">
                  Usar frente de caixa
                </span>
                <span className="block text-sm text-muted-foreground">
                  Ligue se a sua empresa recebe as vendas no balcão. Ligada, a
                  frente de caixa aparece no menu do Financeiro e nas vendas.
                </span>
              </span>
            </label>
          ) : null}
          {on ? (
            <>
              <div className="flex items-end gap-2">
                <SelectBasic
                  name="front"
                  label="Frente de caixa"
                  value={selected}
                  onChange={setSelected}
                  options={[
                    ...fronts.map((front) => ({
                      value: front.id,
                      label: `${front.name}${front.isDefault ? ' (padrão)' : ''}${front.isActive ? '' : ' · inativa'}`,
                    })),
                    ...(selected === NEW
                      ? [{ value: NEW, label: 'Nova frente de caixa' }]
                      : []),
                  ]}
                />
                <Button
                  type="button"
                  variant="neutralOutline"
                  LeftIcon={IconPlus}
                  onClick={() => setSelected(NEW)}
                >
                  Nova
                </Button>
              </div>

              <div className="space-y-2">
                <Label htmlFor="front-name">Nome</Label>
                <Input
                  id="front-name"
                  value={form.name}
                  placeholder="Ex.: Caixa 1, Balcão"
                  onChange={(event) => set('name', event.target.value)}
                />
              </div>

              {/* A empresa (CNPJ) da frente (LL-7): só na conta com duas ou
              mais; vazia, a principal */}
              <div className="space-y-2">
                <AccountCompanySelect
                  className="w-full"
                  value={form.subCompanyId || principalId}
                  onChange={(value) =>
                    set('subCompanyId', value === principalId ? null : value)
                  }
                />
                {(companies?.length ?? 0) > 1 && (
                  <p className="text-sm text-gray">
                    A venda rápida recebida nesta frente e a NFC-e dela saem por
                    esta empresa.
                  </p>
                )}
              </div>

              {/* Quem abre e movimenta esta frente (Lista Lite 19/11, item 2).
              Ninguém marcado: todos com a permissão da frente de caixa */}
              <div className="space-y-2">
                <Label>Quem opera esta frente</Label>
                <p className="text-sm text-gray">
                  Só quem estiver marcado abre e movimenta esta frente. Sem
                  ninguém marcado, vale para todos com acesso à frente de caixa.
                  O administrador abre qualquer uma.
                </p>
                <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto rounded-lg border p-3 sm:grid-cols-2">
                  {users.length ? (
                    users.map((user) => (
                      <label
                        key={user.id}
                        className="flex items-center gap-2 text-sm"
                      >
                        <Checkbox
                          checked={form.userIds.includes(user.id)}
                          onCheckedChange={(checked) =>
                            set(
                              'userIds',
                              checked
                                ? [...form.userIds, user.id]
                                : form.userIds.filter((id) => id !== user.id),
                            )
                          }
                        />
                        {user.name}
                      </label>
                    ))
                  ) : (
                    <p className="text-sm text-gray">
                      Nenhum usuário encontrado.
                    </p>
                  )}
                </div>
              </div>

              <SelectBasic
                name="blind"
                labelSuffix={
                  <InfoHint title="Conferência do fechamento">
                    <p>
                      Escolha se quem fecha o caixa vê o valor esperado antes de
                      contar, ou se conta primeiro sem ver (contagem às cegas).
                    </p>
                  </InfoHint>
                }
                label="Conferência do fechamento"
                value={form.blindCount ? 'blind' : 'simple'}
                onChange={(value) => set('blindCount', value === 'blind')}
                options={[
                  { value: 'simple', label: 'Conferência simples (padrão)' },
                  { value: 'blind', label: 'Contagem às cegas' },
                ]}
              />

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <Checkbox
                    checked={form.shortageTolerance !== null}
                    onCheckedChange={(checked) =>
                      set('shortageTolerance', checked ? 50 : null)
                    }
                  />
                  Tolerância da quebra
                </label>
                {form.shortageTolerance !== null && (
                  <MoneyInput
                    id="tolerance"
                    label="Diferença que aparece mas não é lançada como quebra"
                    value={form.shortageTolerance}
                    onChange={(value) => set('shortageTolerance', value)}
                  />
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <SelectBasic
                  name="rounding"
                  labelSuffix={
                    <InfoHint title="Arredondamento no balcão">
                      <p>
                        Escolha até quanto o operador pode arredondar o troco a
                        favor do cliente: em reais ou em porcentagem da venda.
                      </p>
                    </InfoHint>
                  }
                  label="Arredondamento no balcão"
                  value={form.roundingType}
                  onChange={(value) => {
                    set('roundingType', value as 'VALUE' | 'PERCENT')
                    set('roundingLimit', value === 'PERCENT' ? 500 : 100)
                  }}
                  options={[
                    { value: 'VALUE', label: 'Em valor' },
                    { value: 'PERCENT', label: 'Em percentual da venda' },
                  ]}
                />
                {form.roundingType === 'VALUE' ? (
                  <MoneyInput
                    id="rounding-value"
                    label="Até"
                    value={form.roundingLimit}
                    onChange={(value) => set('roundingLimit', value)}
                  />
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="rounding-percent">Até (%)</Label>
                    <Input
                      id="rounding-percent"
                      type="number"
                      min={0}
                      max={100}
                      step="0.1"
                      value={form.roundingLimit / 100}
                      onChange={(event) =>
                        set(
                          'roundingLimit',
                          Math.round(Number(event.target.value || 0) * 100),
                        )
                      }
                    />
                  </div>
                )}
              </div>

              <SelectBasic
                name="drawer"
                labelSuffix={
                  <InfoHint title="Gaveta">
                    <p>
                      Escolha a conta Caixa que recebe o dinheiro desta frente.
                      Se ainda não existe, cadastre em Configurações ›
                      Financeiro › Contas bancárias.
                    </p>
                  </InfoHint>
                }
                label="Gaveta (conta Caixa)"
                value={form.drawerAccountId || ''}
                onChange={(value) => set('drawerAccountId', value || null)}
                options={drawers.map((account) => ({
                  value: account.id,
                  label: account.name,
                }))}
              />

              <div className="space-y-2">
                <div className="grid gap-4 sm:grid-cols-2">
                  <SelectBasic
                    name="pix-account"
                    label="Conta do PIX"
                    value={form.pixAccountId || DEFAULT_ACCOUNT}
                    onChange={(value) =>
                      set(
                        'pixAccountId',
                        value === DEFAULT_ACCOUNT ? null : value || null,
                      )
                    }
                    options={receivingAccounts}
                  />
                  <SelectBasic
                    name="card-account"
                    label="Conta do cartão"
                    value={form.cardAccountId || DEFAULT_ACCOUNT}
                    onChange={(value) =>
                      set(
                        'cardAccountId',
                        value === DEFAULT_ACCOUNT ? null : value || null,
                      )
                    }
                    options={receivingAccounts}
                  />
                </div>
                <div className="flex items-center gap-1.5 text-xs text-gray">
                  Como funciona
                  <InfoHint title="Contas de recebimento">
                    <p>
                      Quando o operador não escolhe a conta, o PIX e o cartão
                      recebidos nesta frente de caixa caem nas contas escolhidas
                      aqui.
                    </p>
                    <p>
                      Sem conta escolhida, vale a conta padrão da forma de
                      pagamento, em Configurações › Financeiro › Contas
                      bancárias.
                    </p>
                  </InfoHint>
                </div>
              </div>

              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={form.isDefault}
                    onCheckedChange={(checked) => set('isDefault', !!checked)}
                  />
                  Frente padrão
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={form.isActive}
                    onCheckedChange={(checked) => set('isActive', !!checked)}
                  />
                  Ativa
                </label>
              </div>
            </>
          ) : null}
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Fechar
          </Button>
          {on ? (
            <Button
              type="button"
              isLoading={saving}
              disabled={!form.name.trim()}
              onClick={save}
            >
              Salvar
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

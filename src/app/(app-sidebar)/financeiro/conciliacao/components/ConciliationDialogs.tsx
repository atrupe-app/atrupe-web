'use client'

// Os gestos da conciliação sobre a linha do extrato que sobrou (CX-6):
// lançar no sistema com o plano de contas, casar à mão com um lançamento,
// liquidar o cartão com o depósito da operadora e lançar a transferência
// entre as contas da empresa.

// React
import { useEffect, useState } from 'react'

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
import { SelectBasic } from '@/components/common/form/FormSelect'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { MoneyInput } from '../../_components/cash/CashCountCheck'

// Types
import type { BankAccount } from '../../controle-de-caixa/types'

// Actions
import {
  matchLine,
  settleLine,
  getOpenInstallments,
  type OpenInstallment,
  liquidateCard,
  transferLine,
  createFromLine,
  type StatementLine,
  type SystemEntry,
} from '@/actions/conciliation'
import { getCategorySuggestion } from '@/actions/category-suggestion'

// Hooks
import { useTransactionNature } from '@/hooks/queries/useTransactionNature'
import { useTransactionCategory } from '@/hooks/queries/useTransactionCategory'

// Third-party
import { toast } from 'sonner'
import { useQuery } from '@tanstack/react-query'

// Utils
import { formatCurrencyToBrl } from '@/lib/utils'
import { InfoHint } from '@/components/common/InfoHint'

const money = (cents: number) => formatCurrencyToBrl(cents)
const brDate = (day: string) => day.split('-').reverse().join('/')

type Base = {
  line?: StatementLine
  onDone: () => void
  onOpenChange: (open: boolean) => void
}

function Shell({
  open,
  title,
  description,
  onOpenChange,
  children,
  footer,
}: {
  open: boolean
  title: string
  description: string
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
  footer: React.ReactNode
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">{children}</DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          {footer}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const describe = (line?: StatementLine) =>
  line
    ? `${brDate(line.date)} · ${line.memo || 'sem descrição'} · ${money(line.amount)}`
    : ''

/** A linha só no extrato vira lançamento; falta só o plano de contas (CX-6.6). */
export function CreateFromLineDialog({ line, onDone, onOpenChange }: Base) {
  const [natureId, setNatureId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const { data: natures } = useTransactionNature(
    (line?.amount ?? 0) > 0 ? 'receivable' : 'payable',
  )
  const { data: categories } = useTransactionCategory({ natureId })

  // Quantos lançamentos parecidos indicaram a categoria (AC-4): zero, a
  // pessoa escolhe
  const [similar, setSimilar] = useState(0)
  // A categoria que a empresa já deu a este texto (CX-7) vale primeiro
  const remembered = !!line?.suggestedCategory

  useEffect(() => {
    if (!line) return
    setNatureId('')
    setCategoryId('')
    setSimilar(0)
    setDescription(line.memo)
    if (line.suggestedCategory) {
      setNatureId(line.suggestedCategory.natureId)
      setCategoryId(line.suggestedCategory.categoryId)
      return
    }
    // A tarifa ou os juros do mês passado já dizem a categoria deste mês
    let current = true
    getCategorySuggestion({
      type: line.amount > 0 ? 'receivable' : 'payable',
      description: line.memo,
    }).then((result) => {
      if (!current || !result?.suggestion) return
      setNatureId(result.suggestion.natureId)
      setCategoryId(result.suggestion.subCategoryId ?? '')
      setSimilar(result.similar)
    })
    return () => {
      current = false
    }
  }, [line])

  const save = async () => {
    if (!line) return
    setSaving(true)
    const res = await createFromLine(line.id, {
      natureId,
      categoryId,
      description,
    })
    setSaving(false)
    if (!res.success) return toast.error(res.message)
    toast.success('Lançamento criado e conciliado')
    onDone()
    onOpenChange(false)
  }

  return (
    <Shell
      open={!!line}
      onOpenChange={onOpenChange}
      title="Lançar no sistema"
      description={`${describe(line)}. Valor, data e conta já vêm do extrato: complete o plano de contas.`}
      footer={
        <Button
          type="button"
          isLoading={saving}
          disabled={!categoryId}
          onClick={save}
        >
          Lançar
        </Button>
      }
    >
      <div className="space-y-2">
        <Label htmlFor="line-description">Descrição</Label>
        <Input
          id="line-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectBasic
          name="line-nature"
          label="Natureza"
          placeholder="Escolha a natureza"
          options={(Array.isArray(natures) ? natures : []).map(
            (item: { id: string; description: string }) => ({
              value: item.id,
              label: item.description,
            }),
          )}
          value={natureId}
          onChange={(value) => {
            setNatureId(value)
            setCategoryId('')
          }}
        />
        <SelectBasic
          name="line-category"
          label="Categoria"
          placeholder={
            natureId ? 'Escolha a categoria' : 'Escolha a natureza antes'
          }
          options={(Array.isArray(categories) ? categories : []).map(
            (item: { id: string; description: string }) => ({
              value: item.id,
              label: item.description,
            }),
          )}
          value={categoryId}
          onChange={setCategoryId}
        />
        {remembered && (
          <p className="text-xs text-gray">
            {line?.suggestedCategory?.guessed
              ? 'Categoria sugerida pelo nome da loja. Confira e troque se não for.'
              : 'Categoria lembrada do mesmo texto em outra conciliação. Troque se não for.'}
          </p>
        )}
        {!remembered && similar > 0 && (
          <p className="text-xs text-gray">
            Natureza e categoria preenchidas pelo histórico ({similar}{' '}
            parecidos). Troque se não for.
          </p>
        )}
      </div>
    </Shell>
  )
}

/**
 * Casa à mão (CX-6) com um lançamento do mesmo valor que ainda não casou, ou
 * com uma conta em aberto do fluxo (11/12/2026): a pagar para o débito, a
 * receber para o crédito, buscada pela descrição, pela pessoa ou pelo valor.
 * A conta em aberto é baixada na data e no banco do extrato. O valor que vale
 * é o do extrato: se a conta tem outro valor, a diferença (juros, multa,
 * desconto) é lançada à parte, com natureza e categoria, como na baixa.
 *
 * Dois destinos a mais para a diferença (Maicol, 31/12/2026); o caminho de
 * cima continua sendo o padrão:
 * - "Pagar mais de uma conta": o extrato é maior que a conta (o PIX de
 *   R$ 300 que paga duas contas de R$ 150). A pessoa marca as outras contas e
 *   o mesmo lançamento baixa todas;
 * - "Ficou devendo": o extrato é menor (R$ 80 de uma conta de R$ 100). A
 *   conta é baixada pelo que foi pago e o resto continua em aberto.
 */
export function MatchLineDialog({
  line,
  candidates,
  onDone,
  onOpenChange,
}: Base & { candidates: SystemEntry[] }) {
  const [targetId, setTargetId] = useState('')
  // As contas em aberto marcadas, na ordem em que foram marcadas
  const [picked, setPicked] = useState<OpenInstallment[]>([])
  // "Pagar mais de uma conta": a lista aceita mais de uma marcada
  const [multi, setMulti] = useState(false)
  // "Ficou devendo": o que falta continua em aberto, sem virar desconto
  const [owing, setOwing] = useState(false)
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [natureId, setNatureId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [saving, setSaving] = useState(false)
  const options = candidates.filter((entry) => entry.amount === line?.amount)

  useEffect(() => {
    if (!line) return
    setTargetId('')
    setPicked([])
    setMulti(false)
    setOwing(false)
    setSearch('')
    setQuery('')
  }, [line])

  // A busca espera a pessoa parar de digitar
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  const { data: openRes, isFetching } = useQuery({
    queryKey: ['conciliation-open', line?.id, query],
    queryFn: () => getOpenInstallments(line!.id, query),
    enabled: !!line,
  })
  const openItems = openRes?.data?.items ?? []
  // As marcadas continuam à vista quando a busca muda
  const shownItems = [
    ...picked.filter((item) => !openItems.some((row) => row.id === item.id)),
    ...openItems,
  ]

  const kind = picked[0]?.kind
  const lineValue = Math.abs(line?.amount ?? 0)
  const total = picked.reduce((sum, item) => sum + item.amount, 0)
  // O extrato menos as contas marcadas: positivo, sobrou; negativo, faltou
  const difference = picked.length ? lineValue - total : 0
  const owingOn = owing && difference < 0
  // Quando fica devendo, a última conta marcada recebe só o que sobrou
  const last = picked[picked.length - 1]
  const lastPaid = last ? last.amount + difference : 0
  // A diferença é despesa quando saiu a mais (a pagar) ou entrou a menos (a
  // receber); receita no contrário, como na baixa
  const differenceType =
    (kind === 'payable') === difference > 0 ? 'payable' : 'receivable'
  const { data: natures } = useTransactionNature(differenceType)
  const { data: categories } = useTransactionCategory({ natureId })

  // A diferença já vem identificada (juros ou desconto), com a natureza e a
  // categoria da empresa: ninguém precisa preencher, só troca se for outra
  // coisa (31/12/2026). Com mais de uma conta, vale a diferença da soma
  const side = difference > 0 ? 'more' : 'less'
  const suggestion =
    difference === 0
      ? null
      : (openRes?.data?.suggestions?.[side] ??
        (picked.length === 1 ? picked[0].differenceSuggestion : null) ??
        null)
  const differenceLabel =
    difference === 0
      ? null
      : (openRes?.data?.labels?.[side] ??
        (picked.length === 1 ? picked[0].differenceLabel : null) ??
        null)
  const pickedKey = picked.map((item) => item.id).join(',')
  useEffect(() => {
    setNatureId(suggestion?.natureId ?? '')
    setCategoryId(suggestion?.categoryId ?? '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickedKey, side])

  const choose = (item: OpenInstallment) => {
    setTargetId('')
    setOwing(false)
    setPicked((current) => {
      const marked = current.some((row) => row.id === item.id)
      if (multi) {
        return marked
          ? current.filter((row) => row.id !== item.id)
          : [...current, item]
      }
      return marked ? [] : [item]
    })
  }

  const save = async () => {
    if (!line) return
    setSaving(true)
    const res = picked.length
      ? await settleLine(line.id, {
          kind: picked[0].kind,
          installmentId: picked[0].id,
          ...(picked.length > 1
            ? { extraInstallmentIds: picked.slice(1).map((item) => item.id) }
            : {}),
          ...(owingOn
            ? { owing: true }
            : difference !== 0
              ? {
                  differenceNatureId: natureId,
                  differenceCategoryId: categoryId,
                }
              : {}),
        })
      : await matchLine(line.id, targetId)
    setSaving(false)
    if (!res.success) return toast.error(res.message)
    const done =
      picked.length > 1
        ? `${picked.length} contas baixadas com o valor do extrato`
        : 'Conta baixada com o valor do extrato'
    toast.success(
      !picked.length
        ? 'Linha casada'
        : owingOn
          ? `${done} · ${money(-difference)} continuam em aberto`
          : difference !== 0
            ? differenceLabel
              ? `${done} · ${differenceLabel}: ${money(Math.abs(difference))}`
              : `${done} · diferença de ${money(Math.abs(difference))}`
            : picked.length > 1
              ? `${picked.length} contas baixadas e conciliadas`
              : 'Conta baixada e conciliada',
    )
    onDone()
    onOpenChange(false)
  }

  const ready = picked.length
    ? difference === 0 || (owingOn ? lastPaid > 0 : !!categoryId)
    : !!targetId

  return (
    <Shell
      open={!!line}
      onOpenChange={onOpenChange}
      title="Casar com um lançamento"
      description={describe(line)}
      footer={
        <Button
          type="button"
          isLoading={saving}
          disabled={!ready}
          onClick={save}
        >
          {picked.length ? 'Baixar e casar' : 'Casar'}
        </Button>
      }
    >
      {options.length > 0 && (
        <SelectBasic
          name="line-target"
          labelSuffix={
            <InfoHint title="Lançamento do sistema">
              <p>
                Escolha o lançamento que já existe no sistema e corresponde a
                esta linha do extrato.
              </p>
            </InfoHint>
          }
          label="Lançamento do sistema, do mesmo valor"
          value={targetId}
          onChange={(value) => {
            setTargetId(value)
            setPicked([])
            setOwing(false)
          }}
          options={options.map((entry) => ({
            value: entry.id,
            label: `${brDate(entry.day)} · ${entry.description}`,
          }))}
        />
      )}
      <div className="space-y-2">
        <Label htmlFor="line-open-search">
          {(line?.amount ?? 0) < 0
            ? 'Conta a pagar em aberto'
            : 'Conta a receber em aberto'}
        </Label>
        <Input
          id="line-open-search"
          placeholder="Busque pela descrição, pela pessoa ou pelo valor"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {multi && (
          <p className="text-sm text-gray-600">
            {`Marque as contas que este lançamento paga. Marcadas: ${picked.length}, somando ${money(total)} de ${money(lineValue)} do extrato.`}
          </p>
        )}
        <div className="max-h-56 space-y-1 overflow-y-auto">
          {shownItems.map((item) => {
            const marked = picked.some((row) => row.id === item.id)
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={marked}
                onClick={() => choose(item)}
                className={`flex w-full items-center justify-between gap-3 rounded-md border px-3 py-2 text-left text-sm ${
                  marked
                    ? 'border-primary bg-primary/5'
                    : 'border-transparent hover:bg-gray-50'
                }`}
              >
                <span className="min-w-0">
                  <span className="block truncate">
                    {item.description || 'Sem descrição'}
                    {item.installment !== '1/1' ? ` · ${item.installment}` : ''}
                  </span>
                  <span className="block truncate text-xs text-gray">
                    Vence {brDate(item.dueDate)}
                    {item.party ? ` · ${item.party}` : ''}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block">{money(item.amount)}</span>
                  <span className="block text-xs text-gray">
                    {item.difference === 0
                      ? 'Mesmo valor'
                      : item.differenceLabel
                        ? `${item.differenceLabel}: ${money(Math.abs(item.difference))}`
                        : `Diferença de ${money(Math.abs(item.difference))}`}
                  </span>
                </span>
              </button>
            )
          })}
          {!shownItems.length && !isFetching && (
            <p className="text-sm text-gray">
              {query
                ? 'Nenhuma conta em aberto com esta busca.'
                : 'Nenhuma conta em aberto. Lance a linha no sistema ou ignore-a.'}
            </p>
          )}
        </div>
      </div>
      {picked.length > 0 && difference !== 0 && (
        <div className="space-y-3 rounded-md border p-3">
          <p className="text-sm">
            {picked.length === 1
              ? `O extrato tem ${money(lineValue)} e a conta, ${money(total)}.`
              : `O extrato tem ${money(lineValue)} e as ${picked.length} contas marcadas somam ${money(total)}.`}
          </p>
          {difference > 0 && !multi && (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm text-gray-600">
                Este lançamento paga outras contas também?
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setMulti(true)}
              >
                Pagar mais de uma conta
              </Button>
            </div>
          )}
          {difference < 0 && (
            <RadioGroup
              value={owingOn ? 'owing' : 'difference'}
              onValueChange={(value) => setOwing(value === 'owing')}
              className="space-y-2"
            >
              <div className="flex items-start gap-2">
                <RadioGroupItem value="difference" id="line-less-difference" />
                <Label
                  htmlFor="line-less-difference"
                  className="font-normal leading-snug text-gray-700"
                >
                  {`Lançar a diferença: a conta é baixada inteira e os ${money(-difference)} entram à parte, como desconto.`}
                </Label>
              </div>
              <div className="flex items-start gap-2">
                <RadioGroupItem value="owing" id="line-less-owing" />
                <Label
                  htmlFor="line-less-owing"
                  className="font-normal leading-snug text-gray-700"
                >
                  {picked.length === 1
                    ? `Ficou devendo: a conta é baixada por ${money(Math.max(lastPaid, 0))} e os ${money(-difference)} continuam em aberto, com o mesmo vencimento.`
                    : `Ficou devendo: a última conta marcada é baixada por ${money(Math.max(lastPaid, 0))} e os ${money(-difference)} continuam em aberto, com o mesmo vencimento.`}
                </Label>
              </div>
            </RadioGroup>
          )}
          {owingOn && lastPaid <= 0 && (
            <p className="text-sm font-medium text-error-700">
              O extrato não chega à última conta marcada. Desmarque-a.
            </p>
          )}
          {!owingOn && (
            <>
              <p className="text-sm">
                {picked.length === 1
                  ? `A conta é baixada e a diferença de ${money(Math.abs(difference))} é lançada à parte.`
                  : `As contas são baixadas e a diferença de ${money(Math.abs(difference))} é lançada à parte.`}{' '}
                {differenceType === 'payable'
                  ? 'Ela entra como despesa (juros, multa, tarifa ou desconto).'
                  : 'Ela entra como receita (juros, multa, tarifa ou desconto).'}
              </p>
              {suggestion ? (
                <p className="text-sm font-medium">
                  Identificada como {suggestion.label}, em {suggestion.nature} ›{' '}
                  {suggestion.category}. Se for outra coisa, troque abaixo.
                </p>
              ) : differenceLabel ? (
                <p className="text-sm font-medium">
                  Parece ser {differenceLabel}. Escolha abaixo onde lançar.
                </p>
              ) : null}
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectBasic
                  name="line-difference-nature"
                  labelSuffix={
                    <InfoHint title="Natureza da diferença">
                      <p>
                        Quando o valor do extrato é diferente do título, escolha
                        onde lançar a diferença: juros, multa, tarifa do banco
                        ou desconto.
                      </p>
                    </InfoHint>
                  }
                  label="Natureza da diferença"
                  placeholder="Escolha a natureza"
                  options={(Array.isArray(natures) ? natures : []).map(
                    (item: { id: string; description: string }) => ({
                      value: item.id,
                      label: item.description,
                    }),
                  )}
                  value={natureId}
                  onChange={(value) => {
                    setNatureId(value)
                    setCategoryId('')
                  }}
                />
                <SelectBasic
                  name="line-difference-category"
                  label="Categoria da diferença"
                  placeholder={
                    natureId
                      ? 'Escolha a categoria'
                      : 'Escolha a natureza antes'
                  }
                  options={(Array.isArray(categories) ? categories : []).map(
                    (item: { id: string; description: string }) => ({
                      value: item.id,
                      label: item.description,
                    }),
                  )}
                  value={categoryId}
                  onChange={setCategoryId}
                />
              </div>
            </>
          )}
        </div>
      )}
    </Shell>
  )
}

/**
 * O depósito da operadora liquida as vendas no cartão (CX-6.7, FC-10): a
 * operadora baixa o valor das vendas, a conta recebe o depósito e a
 * diferença vai para a taxa de cartão.
 */
export function LiquidateCardDialog({
  line,
  cards,
  onDone,
  onOpenChange,
}: Base & { cards: BankAccount[] }) {
  const [cardId, setCardId] = useState('')
  const [gross, setGross] = useState(0)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!line) return
    setCardId(cards[0]?.id || '')
    setGross(line.amount)
  }, [line, cards])

  const fee = Math.max(0, gross - (line?.amount ?? 0))

  const save = async () => {
    if (!line) return
    setSaving(true)
    const res = await liquidateCard(line.id, { cardAccountId: cardId, gross })
    setSaving(false)
    if (!res.success) return toast.error(res.message)
    toast.success(`Cartão liquidado · taxa de ${money(fee)}`)
    onDone()
    onOpenChange(false)
  }

  return (
    <Shell
      open={!!line}
      onOpenChange={onOpenChange}
      title="Liquidar o cartão"
      description={`${describe(line)}. Informe o valor das vendas que este depósito paga: a diferença vai para a taxa de cartão.`}
      footer={
        <Button
          type="button"
          isLoading={saving}
          disabled={!cardId || gross < (line?.amount ?? 0)}
          onClick={save}
        >
          Liquidar
        </Button>
      }
    >
      <SelectBasic
        name="line-card"
        label="Operadora"
        value={cardId}
        onChange={setCardId}
        options={cards.map((account) => ({
          value: account.id,
          label: `${account.name} · ${money(account.balance)} a receber`,
        }))}
      />
      <MoneyInput
        id="line-gross"
        labelSuffix={
          <InfoHint title="Valor das vendas">
            <p>
              Informe o total das vendas no cartão que este depósito está
              pagando, antes da taxa. O valor está no extrato da operadora.
            </p>
          </InfoHint>
        }
        label="Valor das vendas"
        value={gross}
        onChange={setGross}
      />
      <p className="text-sm text-gray">Taxa de cartão: {money(fee)}</p>
    </Shell>
  )
}

/**
 * O PIX de um banco para outro da mesma empresa (11/12/2026): não é receita
 * nem despesa. Vira a transferência do controle de caixa; se o extrato da
 * outra conta já foi importado, a linha de lá casa junto.
 */
export function TransferLineDialog({
  line,
  accounts,
  preferredId,
  onDone,
  onOpenChange,
}: Base & {
  accounts: BankAccount[]
  // No cartão de crédito, a conta que paga a fatura já vem escolhida (CX-7)
  preferredId?: string | null
}) {
  const [otherId, setOtherId] = useState('')
  const [saving, setSaving] = useState(false)
  const incoming = (line?.amount ?? 0) > 0

  useEffect(() => {
    if (!line) return
    setOtherId(
      (preferredId && accounts.some((account) => account.id === preferredId)
        ? preferredId
        : accounts[0]?.id) || '',
    )
  }, [line, accounts, preferredId])

  const save = async () => {
    if (!line) return
    setSaving(true)
    const res = await transferLine(line.id, { accountId: otherId })
    setSaving(false)
    if (!res.success) return toast.error(res.message)
    const result = res.data as {
      pairLineId?: string | null
      reused?: boolean
    } | null
    const paired = !!result?.pairLineId
    toast.success(
      // A transferência já estava no sistema (feita no Controle de caixa, ou
      // de um casamento desfeito): a linha casa com ela, sem lançar outra
      result?.reused
        ? 'Esta transferência já estava lançada · a linha foi conciliada com ela'
        : paired
          ? 'Transferência lançada · a linha do extrato da outra conta também foi conciliada'
          : 'Transferência lançada',
    )
    onDone()
    onOpenChange(false)
  }

  return (
    <Shell
      open={!!line}
      onOpenChange={onOpenChange}
      title="Transferência entre contas"
      description={`${describe(line)}. É dinheiro entre as contas da empresa: não entra como receita nem como despesa.`}
      footer={
        <Button
          type="button"
          isLoading={saving}
          disabled={!otherId}
          onClick={save}
        >
          Lançar a transferência
        </Button>
      }
    >
      <SelectBasic
        name="line-transfer-account"
        label={incoming ? 'Veio da conta' : 'Foi para a conta'}
        value={otherId}
        onChange={setOtherId}
        options={accounts.map((account) => ({
          value: account.id,
          label: account.name,
        }))}
      />
    </Shell>
  )
}

/**
 * A fatura do cartão em PDF com senha (CX-7): a senha só abre o arquivo,
 * vai com a importação e não fica guardada.
 */
export function InvoicePasswordDialog({
  fileName,
  wrong,
  importing,
  onSubmit,
  onOpenChange,
}: {
  fileName?: string
  wrong: boolean
  importing: boolean
  onSubmit: (password: string) => void
  onOpenChange: (open: boolean) => void
}) {
  const [password, setPassword] = useState('')

  useEffect(() => {
    if (fileName) setPassword('')
  }, [fileName, wrong])

  return (
    <Shell
      open={!!fileName}
      onOpenChange={onOpenChange}
      title="Senha da fatura"
      description={`${fileName ?? ''}: o banco protege a fatura com senha. Ela só abre o arquivo e não fica guardada no sistema.`}
      footer={
        <Button
          type="button"
          isLoading={importing}
          disabled={!password.trim()}
          onClick={() => onSubmit(password.trim())}
        >
          Importar a fatura
        </Button>
      }
    >
      <div className="space-y-2">
        <Label htmlFor="invoice-password">Senha do PDF</Label>
        <Input
          id="invoice-password"
          type="password"
          autoComplete="off"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && password.trim()) {
              onSubmit(password.trim())
            }
          }}
        />
        {wrong ? (
          <p className="text-sm text-error-600">
            A senha não conferiu. Tente de novo.
          </p>
        ) : (
          <p className="text-xs text-gray">
            Costuma ser parte do CPF ou do CNPJ do titular, como o banco
            informa.
          </p>
        )}
      </div>
    </Shell>
  )
}

'use client'

// A conciliação com o extrato (CX-6, LITE): o extrato em OFX que todo banco
// exporta casa com os lançamentos da conta pelo valor e pela data. Até 3
// dias úteis e com par único o sistema reconhece (✅); acima disso, sugere.
// Nada é baixado sozinho: a parcela vira realizada quando a pessoa confirma
// (revisão de 17/11/2026). O que sobra fica em duas listas: no extrato e não no
// sistema (vira lançamento aqui), e no sistema e não no extrato (o que não
// caiu). O depósito da operadora liquida o cartão, com a diferença na taxa.
// No cartão de crédito da empresa (CX-7), a fatura em PDF entra do mesmo
// jeito: o pagamento é a transferência da conta que paga, e a categoria dada
// a um texto fica lembrada para as próximas faturas.

// React
import { useEffect, useMemo, useRef, useState } from 'react'

// UI
import {
  Table,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

// Components
import { Topbar } from '@/components/common/Topbar'
import { ActionButton } from '@/components/common/ActionButton'
import { PermissionGate } from '@/components/common/PermissionGate'
import { CompositionDonut } from '@/components/common/charts/CompositionDonut'
import { SelectBasic } from '@/components/common/form/FormSelect'
import {
  CreateFromLineDialog,
  LiquidateCardDialog,
  TransferLineDialog,
  MatchLineDialog,
  InvoicePasswordDialog,
} from './ConciliationDialogs'

// Actions
import {
  ignoreLine,
  confirmAllLines,
  confirmLine,
  unmatchLine,
  importStatement,
  getConciliation,
  createSuggestedLines,
  type StatementLine,
  type StatementLineStatus,
} from '@/actions/conciliation'
import { getBankAccounts } from '@/actions/cash-accounts'

// Third-party
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'

// Icons
import {
  IconCheck,
  IconX,
  IconLink,
  IconPlus,
  IconEyeOff,
  IconCreditCard,
  IconArrowsExchange,
  IconArrowBackUp,
  IconFileImport,
} from '@tabler/icons-react'

// Utils
import { formatCurrencyToBrl } from '@/lib/utils'

const money = (cents: number) => formatCurrencyToBrl(cents)
const brDate = (day: string) => day.split('-').reverse().join('/')

const statusBadge: Record<
  StatementLineStatus,
  {
    text: string
    variant:
      | 'successLight'
      | 'warningLight'
      | 'errorLight'
      | 'neutralLight'
      | 'blueLight'
  }
> = {
  MATCHED: { text: 'Casada', variant: 'successLight' },
  SUGGESTED: { text: 'Sugestão', variant: 'warningLight' },
  UNMATCHED: { text: 'Só no extrato', variant: 'errorLight' },
  CREATED: { text: 'Lançada', variant: 'blueLight' },
  IGNORED: { text: 'Ignorada', variant: 'neutralLight' },
}

type Dialog =
  | { kind: 'create'; line: StatementLine }
  | { kind: 'match'; line: StatementLine }
  | { kind: 'liquidate'; line: StatementLine }
  | { kind: 'transfer'; line: StatementLine }

// Num objeto de mensagens, para a extração de textos achar (IN-7)
const spentLabels = {
  none: { label: 'Sem categoria' },
  others: { label: 'Outras categorias' },
}

export function Conciliation() {
  const queryClient = useQueryClient()
  const fileInput = useRef<HTMLInputElement>(null)
  const [accountId, setAccountId] = useState('')
  // No cartão de crédito: a fatura escolhida (a última, sem escolha) e as
  // linhas da fatura já conferida, que ficam recolhidas (25/12/2026)
  const [invoiceId, setInvoiceId] = useState('')
  const [showChecked, setShowChecked] = useState(false)
  const chooseAccount = (id: string) => {
    setAccountId(id)
    setInvoiceId('')
    setShowChecked(false)
  }
  const [importing, setImporting] = useState(false)
  const [dialog, setDialog] = useState<Dialog>()
  // A fatura em PDF que pediu a senha (CX-7)
  const [locked, setLocked] = useState<{ file: File; wrong: boolean }>()

  const { data: accountsRes } = useQuery({
    staleTime: Infinity,
    queryKey: ['bank-accounts'],
    queryFn: () => getBankAccounts(),
  })
  // O extrato é de banco (ou da gaveta, se exportar OFX); a operadora se
  // concilia pelo extrato do banco em que o depósito cai. O cartão de
  // crédito se concilia pela fatura (CX-7)
  const accounts = (accountsRes?.data || []).filter(
    (account) => account.isActive && account.kind !== 'CARD',
  )
  const isCredit =
    accounts.find((account) => account.id === accountId)?.kind === 'CREDIT'
  // A outra ponta da transferência entre as contas da empresa (11/12/2026)
  const otherAccounts = useMemo(
    () => accounts.filter((account) => account.id !== accountId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [accountsRes, accountId],
  )
  // As operadoras que depositam nesta conta vêm primeiro: a liquidação já
  // abre com a certa (conta onde cai, 12/11/2026)
  const cards = (accountsRes?.data || [])
    .filter((account) => account.isActive && account.kind === 'CARD')
    .sort(
      (a, b) =>
        Number(b.settlementAccountId === accountId) -
        Number(a.settlementAccountId === accountId),
    )

  useEffect(() => {
    if (!accountId && accounts.length) {
      setAccountId(
        accounts.find((account) => account.kind === 'BANK')?.id ||
          accounts[0].id,
      )
    }
  }, [accountId, accounts])

  const { data, isLoading } = useQuery({
    enabled: !!accountId,
    queryKey: ['conciliation', accountId, invoiceId],
    queryFn: () =>
      getConciliation({
        bankAccountId: accountId,
        invoiceId: invoiceId || undefined,
      }),
  })
  const view = data?.data

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['conciliation'] }),
      queryClient.invalidateQueries({ queryKey: ['bank-accounts'] }),
    ])

  const upload = async (file: File, password?: string) => {
    const form = new FormData()
    form.append('file', file)
    form.append('bankAccountId', accountId)
    if (password) form.append('password', password)
    setImporting(true)
    const res = await importStatement(form)
    setImporting(false)
    // A fatura com senha: pede e manda de novo, sem guardar (CX-7)
    if (
      res.errorCode === 'PDF_PASSWORD' ||
      res.errorCode === 'PDF_PASSWORD_WRONG'
    ) {
      return setLocked({ file, wrong: res.errorCode === 'PDF_PASSWORD_WRONG' })
    }
    setLocked(undefined)
    if (!res.success || !res.data) return toast.error(res.message)
    const { imported, duplicates, matched, suggested, unmatched } = res.data
    toast.success(
      `${imported} linha(s) importada(s): ${matched} casada(s), ${suggested} a confirmar, ${unmatched} sobrando${duplicates ? ` · ${duplicates} já importada(s)` : ''}`,
    )
    if (res.data.openingSet && res.data.invoice) {
      toast.info(
        `Saldo inicial do cartão: ${money(-res.data.invoice.previousBalance)}, o da fatura anterior`,
      )
    }
    await refresh()
  }

  const act = async (
    run: () => Promise<{ success: boolean; message: string }>,
    done: string,
  ) => {
    const res = await run()
    if (!res.success) return toast.error(res.message)
    toast.success(done)
    await refresh()
  }

  const lines = Array.isArray(view?.lines) ? view.lines : []
  const systemOnly = Array.isArray(view?.systemOnly) ? view.systemOnly : []
  const pending = lines.filter((line) => line.status === 'UNMATCHED').length
  const suggested = lines.filter((line) => line.status === 'SUGGESTED').length
  // As linhas que sobraram e já têm a categoria ou a transferência
  // lembrada (CX-7)
  const remembered = lines.filter(
    (line) =>
      line.status === 'UNMATCHED' &&
      // A sugerida pelo nome da loja não entra: ela precisa ser conferida
      ((!!line.suggestedCategory && !line.suggestedCategory.guessed) ||
        !!line.suggestedTransfer),
  )
  const [creatingRemembered, setCreatingRemembered] = useState(false)
  const createRemembered = async () => {
    setCreatingRemembered(true)
    const res = await createSuggestedLines(
      accountId,
      remembered.map((line) => line.id),
    )
    setCreatingRemembered(false)
    if (!res.success) return toast.error(res.message)
    toast.success(res.message)
    await refresh()
  }
  const invoices = view?.credit?.invoices ?? []
  const invoice =
    invoices.find((item) => item.id === view?.credit?.shownInvoiceId) ??
    invoices[0]
  // Conferida: todas as linhas da fatura já foram casadas, lançadas ou
  // ignoradas. A última conferida chama a próxima
  const checked = !!invoice && !!invoice.lineCount && !invoice.openCount
  const isLastInvoice = !!invoice && invoice.id === invoices[0]?.id
  const collapsed = !!view?.credit && checked && !showChecked
  // Onde a fatura foi gasta (25/12/2026): as cinco maiores categorias e o
  // resto somado, no mesmo gráfico da composição do custo
  const spent = view?.credit?.byCategory ?? []
  const spentRest = spent.slice(5).reduce((sum, item) => sum + item.value, 0)
  const spentParts = [
    ...spent.slice(0, 5).map((item) => ({
      name: item.name ?? spentLabels.none.label,
      value: item.value,
    })),
    ...(spentRest
      ? [{ name: spentLabels.others.label, value: spentRest }]
      : []),
  ]
  const [confirmingAll, setConfirmingAll] = useState(false)
  const confirmAll = async () => {
    setConfirmingAll(true)
    // Só as sugestões que estão na tela: as de outros períodos ficam
    const res = await confirmAllLines(
      accountId,
      lines
        .filter((line) => line.status === 'SUGGESTED')
        .map((line) => line.id),
    )
    setConfirmingAll(false)
    if (!res.success) return toast.error(res.message)
    toast.success(res.message)
    await refresh()
  }

  return (
    <TooltipProvider>
      <div className="space-y-5">
        <Topbar
          title="Conciliação bancária"
          supportText="Importe o extrato em OFX, ou a fatura do cartão de crédito em PDF, e confira o que passou pela conta"
          primaryCta={
            <PermissionGate permissions={['financial:cash_control:edit']}>
              <input
                ref={fileInput}
                type="file"
                accept={
                  isCredit
                    ? '.pdf,.PDF,application/pdf,.ofx,.OFX'
                    : '.ofx,.OFX,application/x-ofx'
                }
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) upload(file)
                  event.target.value = ''
                }}
              />
              <Button
                LeftIcon={IconFileImport}
                isLoading={importing}
                disabled={!accountId}
                onClick={() => fileInput.current?.click()}
              >
                {isCredit ? 'Importar fatura' : 'Importar extrato OFX'}
              </Button>
            </PermissionGate>
          }
        />

        <Card className="p-4">
          <div className="flex flex-wrap items-end gap-4">
            <SelectBasic
              name="conciliation-account"
              label="Conta"
              className="w-full max-w-[320px]"
              value={accountId}
              onChange={chooseAccount}
              options={accounts.map((account) => ({
                value: account.id,
                label:
                  account.kind === 'CREDIT'
                    ? `${account.name} · cartão de crédito`
                    : account.name,
              }))}
            />
            {/* As faturas já importadas do cartão: consultar uma anterior */}
            {view?.credit && invoices.length > 1 && (
              <SelectBasic
                name="conciliation-invoice"
                label="Fatura"
                className="w-full max-w-[320px]"
                value={invoice?.id || ''}
                onChange={(id) => {
                  setInvoiceId(id === invoices[0]?.id ? '' : id)
                  setShowChecked(false)
                }}
                options={invoices.map((item) => ({
                  value: item.id || '',
                  label: `Fechamento ${brDate(item.closingDate)} · ${money(item.total)}`,
                }))}
              />
            )}
            {view && (
              <p className="pb-2 text-sm text-gray">
                {brDate(view.from)} a {brDate(view.to)}
                {pending && !view.credit
                  ? ` · ${pending} linha(s) só no extrato`
                  : ''}
              </p>
            )}
          </div>
          {/* A fatura do cartão de crédito como o banco imprime (CX-7) */}
          {view?.credit && (
            <div className="mt-4 border-t border-gray-200 pt-4">
              {invoice ? (
                <div className="grid gap-4 text-sm sm:grid-cols-3 lg:grid-cols-6">
                  <div className="flex flex-wrap items-center gap-3 sm:col-span-3 lg:col-span-6">
                    {checked ? (
                      <Badge variant="successLight">Fatura conferida</Badge>
                    ) : (
                      <Badge variant="warningLight">
                        {invoice.openCount ?? 0} linha(s) a conferir
                      </Badge>
                    )}
                    {typeof view.credit.debt === 'number' && (
                      <p className="text-gray">
                        Saldo devedor do cartão hoje:{' '}
                        <span className="font-semibold text-gray-800">
                          {money(view.credit.debt)}
                        </span>
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-gray">Fechamento</p>
                    <p className="font-medium">{brDate(invoice.closingDate)}</p>
                  </div>
                  <div>
                    <p className="text-gray">Vencimento</p>
                    <p className="font-medium">{brDate(invoice.dueDate)}</p>
                  </div>
                  <div>
                    <p className="text-gray">Fatura anterior</p>
                    <p className="font-medium">
                      {money(invoice.previousBalance)}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray">Pagamentos e créditos</p>
                    <p className="font-medium">{money(invoice.payments)}</p>
                  </div>
                  <div>
                    <p className="text-gray">Despesas</p>
                    <p className="font-medium">{money(invoice.charges)}</p>
                  </div>
                  <div>
                    <p className="text-gray">Total da fatura</p>
                    <p className="font-semibold text-gray-800">
                      {money(invoice.total)}
                    </p>
                  </div>
                  <p className="text-xs text-gray sm:col-span-3 lg:col-span-6">
                    A soma das linhas conferiu com o resumo do banco.
                    {invoice.nextClosingDate
                      ? ` Próximo fechamento previsto: ${brDate(invoice.nextClosingDate)}.`
                      : ''}
                    {view.credit.payingAccount
                      ? ` A fatura é paga pela conta ${view.credit.payingAccount.name}: a linha do pagamento é uma transferência dela para o cartão.`
                      : ' Informe a conta que paga a fatura no cadastro do cartão.'}
                    {` No fluxo financeiro por data de pagamento, as compras desta fatura contam no vencimento, ${brDate(invoice.dueDate)}.`}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-gray">
                  Importe a fatura do cartão em PDF. Por enquanto, o sistema lê
                  a fatura do Santander.
                </p>
              )}
            </div>
          )}
        </Card>

        {isLoading ? (
          <Skeleton className="h-[320px]" />
        ) : (
          <>
            {spentParts.length > 1 && (
              <Card className="p-5">
                <p className="mb-3 text-sm font-medium text-gray-700">
                  Compras da fatura por categoria
                </p>
                <CompositionDonut parts={spentParts} side />
              </Card>
            )}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-3">
                <CardTitle>{isCredit ? 'Fatura' : 'Extrato'}</CardTitle>
                <div className="flex flex-wrap justify-end gap-2">
                  {/* Lançar de uma vez as lembradas: categoria ou transferência (CX-7) */}
                  {remembered.length > 1 && (
                    <PermissionGate
                      permissions={['financial:cash_control:edit']}
                    >
                      <Button
                        type="button"
                        size="sm"
                        variant="neutralOutline"
                        isLoading={creatingRemembered}
                        onClick={createRemembered}
                      >
                        Lançar as {remembered.length} lembradas
                      </Button>
                    </PermissionGate>
                  )}
                  {/* Confirmar os reconhecidos de uma vez (AC-3) */}
                  {suggested > 1 && (
                    <PermissionGate
                      permissions={['financial:cash_control:edit']}
                    >
                      <Button
                        type="button"
                        size="sm"
                        variant="neutralOutline"
                        isLoading={confirmingAll}
                        onClick={confirmAll}
                      >
                        Confirmar as {suggested} sugestões
                      </Button>
                    </PermissionGate>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {collapsed && invoice ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
                    <p className="text-sm text-gray-800">
                      As {invoice.lineCount} linhas desta fatura já foram
                      conferidas.
                      {isLastInvoice && invoice.nextClosingDate
                        ? ` A próxima fecha por volta de ${brDate(invoice.nextClosingDate)}.`
                        : ''}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="neutralOutline"
                        onClick={() => setShowChecked(true)}
                      >
                        Ver as linhas
                      </Button>
                      {isLastInvoice && (
                        <PermissionGate
                          permissions={['financial:cash_control:edit']}
                        >
                          <Button
                            type="button"
                            size="sm"
                            LeftIcon={IconFileImport}
                            isLoading={importing}
                            onClick={() => fileInput.current?.click()}
                          >
                            Importar a próxima fatura
                          </Button>
                        </PermissionGate>
                      )}
                    </div>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gray-50">
                        <TableHead>Data</TableHead>
                        <TableHead className="w-full">Descrição</TableHead>
                        <TableHead numeric>Valor</TableHead>
                        <TableHead>Situação</TableHead>
                        <TableHead />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lines.map((line) => (
                        <TableRow key={line.id}>
                          <TableCell>{brDate(line.date)}</TableCell>
                          <TableCell>
                            <p className="font-medium">{line.memo || '—'}</p>
                            {line.matchedWith && (
                              <p className="text-sm text-gray">
                                {line.status === 'SUGGESTED'
                                  ? 'Sugestão: '
                                  : 'Casou com: '}
                                {line.matchedWith}
                                {line.reason === 'AUTO' && (
                                  <span>
                                    {' '}
                                    · reconhecida pelo valor e pela data;
                                    confirme para dar baixa
                                  </span>
                                )}
                                {line.reason === 'MEMORY' && (
                                  <span> · reconhecida pelo histórico</span>
                                )}
                                {line.reason === 'NAME' && (
                                  <span> · reconhecida pelo nome</span>
                                )}
                              </p>
                            )}
                            {line.status === 'UNMATCHED' &&
                              line.suggestedCategory && (
                                <p className="text-sm text-gray">
                                  {line.suggestedCategory.guessed
                                    ? 'Categoria sugerida: '
                                    : 'Categoria lembrada: '}
                                  {line.suggestedCategory.name}
                                </p>
                              )}
                            {line.status === 'UNMATCHED' &&
                              !line.suggestedCategory &&
                              line.suggestedTransfer && (
                                <p className="text-sm text-gray">
                                  Transferência lembrada: conta{' '}
                                  {line.suggestedTransfer.name}
                                </p>
                              )}
                          </TableCell>
                          <TableCell
                            numeric
                            className={
                              line.amount < 0
                                ? 'text-error-600'
                                : 'text-success-600'
                            }
                          >
                            {money(line.amount)}
                          </TableCell>
                          <TableCell>
                            <Badge
                              status
                              variant={statusBadge[line.status].variant}
                            >
                              {statusBadge[line.status].text}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <PermissionGate
                              permissions={['financial:cash_control:edit']}
                            >
                              <div className="flex justify-end gap-1">
                                {line.status === 'SUGGESTED' && (
                                  <>
                                    <ActionButton
                                      Icon={IconCheck}
                                      variant="successGhost"
                                      tooltip="Confirmar o casamento"
                                      onClick={() =>
                                        act(
                                          () => confirmLine(line.id),
                                          'Casamento confirmado',
                                        )
                                      }
                                    />
                                    <ActionButton
                                      Icon={IconX}
                                      variant="neutralGhost"
                                      tooltip="Recusar a sugestão"
                                      onClick={() =>
                                        act(
                                          () => unmatchLine(line.id),
                                          'Sugestão recusada',
                                        )
                                      }
                                    />
                                  </>
                                )}
                                {line.status === 'UNMATCHED' && (
                                  <>
                                    <ActionButton
                                      Icon={IconLink}
                                      variant="neutralGhost"
                                      tooltip="Casar com um lançamento"
                                      onClick={() =>
                                        setDialog({ kind: 'match', line })
                                      }
                                    />
                                    <ActionButton
                                      Icon={IconPlus}
                                      variant="neutralGhost"
                                      tooltip="Lançar no sistema"
                                      onClick={() =>
                                        setDialog({ kind: 'create', line })
                                      }
                                    />
                                    {accounts.length > 1 && (
                                      <ActionButton
                                        Icon={IconArrowsExchange}
                                        variant="neutralGhost"
                                        tooltip="Transferência entre contas da empresa"
                                        onClick={() =>
                                          setDialog({ kind: 'transfer', line })
                                        }
                                      />
                                    )}
                                    {line.amount > 0 && cards.length > 0 && (
                                      <ActionButton
                                        Icon={IconCreditCard}
                                        variant="neutralGhost"
                                        tooltip="Liquidar o cartão com este depósito"
                                        onClick={() =>
                                          setDialog({ kind: 'liquidate', line })
                                        }
                                      />
                                    )}
                                    <ActionButton
                                      Icon={IconEyeOff}
                                      variant="neutralGhost"
                                      tooltip="Ignorar esta linha"
                                      onClick={() =>
                                        act(
                                          () => ignoreLine(line.id),
                                          'Linha ignorada',
                                        )
                                      }
                                    />
                                  </>
                                )}
                                {(line.status === 'MATCHED' ||
                                  line.status === 'IGNORED') && (
                                  <ActionButton
                                    Icon={IconArrowBackUp}
                                    variant="neutralGhost"
                                    tooltip="Desfazer"
                                    onClick={() =>
                                      act(
                                        () => unmatchLine(line.id),
                                        'Conciliação desfeita',
                                      )
                                    }
                                  />
                                )}
                              </div>
                            </PermissionGate>
                          </TableCell>
                        </TableRow>
                      ))}
                      {!lines.length && (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className="py-8 text-center text-sm text-gray"
                          >
                            {isCredit
                              ? 'Nenhuma linha de fatura no período. Importe a fatura do cartão em PDF.'
                              : 'Nenhuma linha de extrato no período. Importe o OFX que o banco exporta.'}
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>No sistema e não no extrato</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50">
                      <TableHead>Data</TableHead>
                      <TableHead className="w-full">Lançamento</TableHead>
                      <TableHead numeric>Valor</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {systemOnly.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell>{brDate(entry.day)}</TableCell>
                        <TableCell>{entry.description}</TableCell>
                        <TableCell
                          numeric
                          className={
                            entry.amount < 0
                              ? 'text-error-600'
                              : 'text-success-600'
                          }
                        >
                          {money(entry.amount)}
                        </TableCell>
                      </TableRow>
                    ))}
                    {!systemOnly.length && (
                      <TableRow>
                        <TableCell
                          colSpan={3}
                          className="py-8 text-center text-sm text-gray"
                        >
                          Tudo o que o sistema tem no período está no extrato.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        )}

        <CreateFromLineDialog
          line={dialog?.kind === 'create' ? dialog.line : undefined}
          onDone={refresh}
          onOpenChange={() => setDialog(undefined)}
        />
        <MatchLineDialog
          line={dialog?.kind === 'match' ? dialog.line : undefined}
          candidates={systemOnly}
          onDone={refresh}
          onOpenChange={() => setDialog(undefined)}
        />
        <LiquidateCardDialog
          line={dialog?.kind === 'liquidate' ? dialog.line : undefined}
          cards={cards}
          onDone={refresh}
          onOpenChange={() => setDialog(undefined)}
        />
        <TransferLineDialog
          line={dialog?.kind === 'transfer' ? dialog.line : undefined}
          accounts={otherAccounts}
          preferredId={
            (dialog?.kind === 'transfer'
              ? dialog.line.suggestedTransfer?.accountId
              : null) ?? view?.credit?.payingAccount?.id
          }
          onDone={refresh}
          onOpenChange={() => setDialog(undefined)}
        />
        <InvoicePasswordDialog
          fileName={locked?.file.name}
          wrong={!!locked?.wrong}
          importing={importing}
          onSubmit={(password) => locked && upload(locked.file, password)}
          onOpenChange={(open) => !open && setLocked(undefined)}
        />
      </div>
    </TooltipProvider>
  )
}

'use client'

// Os preços dos mais vendidos (31/12/2026). A pessoa fala, escreve, manda a
// foto da tabela ou a planilha, e confere a lista antes de aplicar. Sem a IA
// na conta, o passo é a lista para digitar.

import { useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  IconCamera,
  IconFileSpreadsheet,
  IconMicrophone,
  IconPencil,
  IconPhoto,
  IconX,
} from '@tabler/icons-react'
import { toast } from 'sonner'

import {
  applySetupPrices,
  readSetupPrices,
  readSetupSheet,
} from '@/actions/account-setup'
import { AI_IMAGE_ACCEPT } from '@/components/ai/ai-media'
import {
  recorderErrorMessage,
  useAiRecorder,
} from '@/components/ai/useAiRecorder'
import { useAiTranscription } from '@/components/ai/useAiTranscription'
import { stepInfo } from '@/components/account-setup/steps'
import { BrlInput } from '@/components/common/BrlInput'
import { SelectBasic } from '@/components/common/form/FormSelect'
import { Button } from '@/components/ui/button'
import { Icon, type IconComponentType } from '@/components/ui/icon'
import { Skeleton } from '@/components/ui/skeleton'
import { useAiAccess } from '@/hooks/useAiAccess'
import { useMoney } from '@/hooks/useMoney'
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'
import { useRouter } from '@/hooks/useRouter'
import type { SetupPriceMatch, SetupPriceRow } from '@/types/account-setup'
import {
  Answer,
  Composer,
  DoneLine,
  Panel,
  Question,
  ReviewCard,
  Say,
  StepError,
  WayButton,
} from './pieces'
import { PriceList, type PriceItem } from './PriceList'
import { PRICE_FIELD, PriceHead, PriceLine } from './PriceTable'
import { Recording } from './Recording'
import { readPriceSheet, SHEET_ACCEPT, SHEET_MAX_BYTES } from './sheet'
import { Shell } from './Shell'
import { SoldBy, plural, unitName } from './units'
import { useSetupProducts } from './use-products'
import { useWelcome } from './welcome-context'

const MAX_TEXT = 4000

type Source = 'audio' | 'text' | 'photo' | 'sheet'

const SOURCE_ICON: Record<Source, IconComponentType | undefined> = {
  audio: IconMicrophone,
  text: undefined,
  photo: IconPhoto,
  sheet: IconFileSpreadsheet,
}

/** As linhas novas corrigem as que já estavam na lista. */
const merge = (current: SetupPriceRow[], incoming: SetupPriceRow[]) => [
  ...current.map(
    (row) => incoming.find((item) => item.productId === row.productId) ?? row,
  ),
  ...incoming.filter(
    (item) => !current.some((row) => row.productId === item.productId),
  ),
]

export function PricesStep() {
  const { ai, phone, steps, note, finish, skip, skipping, go } = useWelcome()
  const review = useSearchParams().get('lista') === '1'
  const router = useRouter()
  const { notifyActionError } = usePlanErrorToast()
  const { refetch: refetchAccess, setQuotaExceeded } = useAiAccess()

  const [answer, setAnswer] = useState<{ source: Source; text: string } | null>(
    null,
  )
  const [rows, setRows] = useState<SetupPriceRow[] | null>(null)
  const [unmatched, setUnmatched] = useState<SetupPriceMatch['unmatched']>([])
  const [reading, setReading] = useState(false)
  const [applying, setApplying] = useState(false)
  const [text, setText] = useState('')
  // No celular, o campo só aparece depois de "Escrever"
  const [writing, setWriting] = useState(false)
  const field = useRef<HTMLTextAreaElement>(null)
  const photo = useRef<HTMLInputElement>(null)
  const sheet = useRef<HTMLInputElement>(null)

  const { busy: transcribing, transcribe } = useAiTranscription('prices')
  const recorder = useAiRecorder((file) => readMedia(file, 'audio'))
  const recording = recorder.status !== 'idle'
  const busy = reading || transcribing

  const { data, isLoading, refetch } = useSetupProducts()

  // O que a API entendeu: entra na lista que a pessoa confere
  function receive(match: SetupPriceMatch) {
    setUnmatched((current) =>
      rows ? [...current, ...match.unmatched] : match.unmatched,
    )
    if (match.rows.length)
      setRows((current) => merge(current ?? [], match.rows))
  }

  async function readText(spoken: string, source: Source = 'text') {
    // Com a lista na tela, o texto corrige ou acrescenta
    if (!rows) setAnswer({ source, text: spoken })
    setText('')
    setReading(true)
    const res = await readSetupPrices(spoken.slice(0, MAX_TEXT))
    setReading(false)
    if (!res.success) {
      if (res.status === 429) setQuotaExceeded()
      notifyActionError(res)
      // O que a pessoa disse volta ao campo, para não se perder
      if (!rows) setAnswer(null)
      setText(spoken)
      setWriting(true)
      return
    }
    refetchAccess()
    receive(res.data)
  }

  async function readMedia(file: File, source: 'audio' | 'photo') {
    if (source === 'photo') setAnswer({ source, text: file.name })
    const transcription = await transcribe(file)
    if (transcription) await readText(transcription.text, source)
    else if (!rows) setAnswer(null)
  }

  async function readSheetFile(file: File) {
    if (file.size > SHEET_MAX_BYTES) {
      toast.error('A planilha passa de 5 MB. Deixe só o nome e o preço.')
      return
    }
    setReading(true)
    const prices = await readPriceSheet(file).catch(() => [])
    if (!prices.length) {
      setReading(false)
      toast.error(
        'Não achei preços na planilha. Ela precisa de uma coluna com o nome do produto e outra com o preço.',
      )
      return
    }
    const res = await readSetupSheet(prices)
    setReading(false)
    if (!res.success) return notifyActionError(res)
    setAnswer({ source: 'sheet', text: file.name })
    receive(res.data)
  }

  const record = async () => {
    setWriting(false)
    try {
      await recorder.start()
    } catch (error) {
      toast.error(recorderErrorMessage(error))
    }
  }

  const write = () => {
    recorder.cancel()
    setWriting(true)
    // No celular, o campo aparece agora
    window.setTimeout(() => field.current?.focus(), 0)
  }

  const restart = () => {
    const spoken = answer?.source === 'audio'
    setRows(null)
    setUnmatched([])
    setAnswer(null)
    setText('')
    if (spoken) record()
  }

  const apply = async (items: PriceItem[]) => {
    setApplying(true)
    const res = await applySetupPrices(items)
    setApplying(false)
    if (!res.success) return notifyActionError(res)
    finish(
      res.data,
      <>{plural(items.length, 'produto', 'produtos')} com o seu preço</>,
    )
  }

  const files = (
    <>
      <input
        ref={photo}
        type="file"
        accept={AI_IMAGE_ACCEPT}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) readMedia(file, 'photo')
        }}
      />
      <input
        ref={sheet}
        type="file"
        accept={SHEET_ACCEPT}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) readSheetFile(file)
        }}
      />
    </>
  )

  const composer = (
    <Composer
      fieldRef={field}
      value={text}
      onChange={setText}
      onSend={(spoken) => readText(spoken)}
      busy={busy}
      disabled={applying || recording}
      maxLength={MAX_TEXT}
      placeholder={
        rows
          ? 'Para corrigir ou acrescentar, escreva aqui'
          : 'Ou escreva os preços aqui'
      }
    >
      <Button
        type="button"
        variant="neutralOutline"
        size="iconMd"
        disabled={busy || applying || recording}
        aria-label="Responder por áudio"
        title="Responder por áudio"
        onClick={record}
      >
        <Icon icon={IconMicrophone} />
      </Button>
    </Composer>
  )

  // ── A lista que a pessoa confere ──────────────────────────────────────
  if (rows) {
    return (
      <Shell
        label="Pergunta 2 de 5"
        current="prices"
        screen="lista"
        foot={
          ai &&
          (phone && recording ? <Recording recorder={recorder} /> : composer)
        }
      >
        {answer && (
          <Answer icon={SOURCE_ICON[answer.source]}>{answer.text}</Answer>
        )}
        <PricesCard
          rows={rows}
          unmatched={unmatched}
          others={
            data
              ? data.filter(
                  (product) =>
                    product.pending &&
                    !rows.some((row) => row.productId === product.id),
                ).length
              : Math.max(steps.prices.pending - rows.length, 0)
          }
          spoken={answer?.source === 'audio'}
          applying={applying}
          onChange={setRows}
          onApply={apply}
          onRestart={restart}
        />
        {!phone && recording && <Recording recorder={recorder} />}
        {reading && <ReadingPrices />}
        {files}
      </Shell>
    )
  }

  if (isLoading || !data) {
    return (
      <Shell label="Pergunta 2 de 5" current="prices">
        {note && <DoneLine>{note}</DoneLine>}
        <Question title="Quais são os que mais saem, e por quanto?" />
        {isLoading ? (
          <Skeleton aria-label="Carregando" className="h-28 w-full" />
        ) : (
          <StepError
            message="Não consegui carregar os produtos agora."
            onRetry={refetch}
          />
        )}
      </Shell>
    )
  }

  // Sem produto não há o que ter preço
  if (!data.length) {
    const empty = !steps.business.products
    return (
      <Shell label="Pergunta 2 de 5" current="prices">
        {note && <DoneLine>{note}</DoneLine>}
        {empty ? (
          <Question
            title="Antes dos preços, preciso dos produtos."
            text="Marque o que a sua empresa faz, e eles entram no cadastro."
          />
        ) : (
          <Question
            title="Os seus produtos têm mais de um preço."
            text="Eles variam por tamanho, acabamento ou quantidade, e você acerta na tela de Produtos."
          />
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            className="max-lg:h-11"
            onClick={() =>
              empty ? go('business') : router.push(stepInfo('prices').path)
            }
          >
            {empty ? 'Escolher o que a empresa faz' : 'Abrir Produtos'}
          </Button>
          <Button
            type="button"
            variant="neutralGhost"
            className="max-lg:h-11"
            isLoading={skipping}
            onClick={() => skip('prices')}
          >
            Pular por agora
          </Button>
        </div>
      </Shell>
    )
  }

  // ── A lista para digitar ──────────────────────────────────────────────
  if (!ai || review) {
    return (
      <>
        <PriceList
          products={data}
          review={review}
          applying={applying || reading}
          onApply={apply}
          onSheet={() => sheet.current?.click()}
        />
        {files}
      </>
    )
  }

  // ── A pergunta ────────────────────────────────────────────────────────
  const notFound = unmatched.length > 0 && !busy && (
    <Say>
      <strong className="font-semibold">
        Não encontrei esses produtos no cadastro.
      </strong>{' '}
      Diga o nome como ele aparece em Produtos, ou cadastre depois.
    </Say>
  )
  const skipButton = (
    <Button
      type="button"
      variant="neutralGhost"
      className="max-lg:h-11 max-lg:w-full"
      isLoading={skipping}
      onClick={() => skip('prices')}
    >
      Pular por agora
    </Button>
  )

  if (phone) {
    return (
      <Shell
        label="Pergunta 2 de 5"
        current="prices"
        foot={
          recording ? (
            <Recording recorder={recorder} />
          ) : writing ? (
            composer
          ) : (
            <div className="space-y-2">
              <Button
                type="button"
                LeftIcon={IconMicrophone}
                className="h-12 w-full text-base"
                isLoading={busy}
                onClick={record}
              >
                Falar os preços
              </Button>
              {skipButton}
            </div>
          )
        }
      >
        {note && <DoneLine>{note}</DoneLine>}
        <Question
          title="Quais são os que mais saem, e por quanto?"
          text="Fale do jeito que você fala com o cliente. Uns cinco já bastam para começar."
        />
        <Panel className="px-4 py-3.5">
          <p className="text-pretty text-sm text-gray-700">
            Por exemplo: “Banner sai a 70 o metro, adesivo recortado a 90, e o
            milheiro do cartão 4 por 4 é 120.”
          </p>
        </Panel>
        <div className="flex gap-2.5">
          <WayButton
            icon={IconPencil}
            title="Escrever"
            text="Do jeito que vier"
            active={writing}
            disabled={busy}
            onClick={write}
          />
          <WayButton
            icon={IconCamera}
            title="Foto"
            text="Mesmo no papel"
            disabled={busy || recording}
            onClick={() => photo.current?.click()}
          />
          <WayButton
            icon={IconFileSpreadsheet}
            title="Planilha"
            text="Com nome e preço"
            disabled={busy || recording}
            onClick={() => sheet.current?.click()}
          />
        </div>
        {answer && (
          <Answer icon={SOURCE_ICON[answer.source]}>{answer.text}</Answer>
        )}
        {busy && <ReadingPrices />}
        {notFound}
        {files}
      </Shell>
    )
  }

  return (
    <Shell label="Pergunta 2 de 5" current="prices" foot={composer}>
      {note && <DoneLine>{note}</DoneLine>}
      <Question
        title="Quais são os que mais saem, e por quanto?"
        text="Fale do jeito que você fala com o cliente. Uns cinco já bastam para começar."
      />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <WayButton
          icon={IconMicrophone}
          title="Falar"
          text={
            recorder.status === 'recording'
              ? 'Gravando agora'
              : recording
                ? 'Abrindo o microfone'
                : 'Como fala com o cliente'
          }
          active={recording}
          disabled={busy}
          onClick={recording ? recorder.stop : record}
        />
        <WayButton
          icon={IconPencil}
          title="Escrever"
          text="Do jeito que vier"
          disabled={busy}
          onClick={write}
        />
        <WayButton
          icon={IconCamera}
          title="Foto da tabela"
          text="Mesmo no papel"
          disabled={busy || recording}
          onClick={() => photo.current?.click()}
        />
        <WayButton
          icon={IconFileSpreadsheet}
          title="Planilha"
          text="Com nome e preço"
          disabled={busy || recording}
          onClick={() => sheet.current?.click()}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="min-w-0 flex-[1_1_320px] text-pretty text-sm text-gray-600">
          Por exemplo: banner sai a 70 o metro, adesivo recortado a 90, e o
          milheiro do cartão 4 por 4 é 120.
        </p>
        {skipButton}
      </div>
      {recording && <Recording recorder={recorder} />}
      {answer && (
        <Answer icon={SOURCE_ICON[answer.source]}>{answer.text}</Answer>
      )}
      {busy && <ReadingPrices />}
      {notFound}
      {files}
    </Shell>
  )
}

function ReadingPrices() {
  return (
    <div
      role="status"
      className="space-y-2 rounded-lg border border-brand-200 bg-brand-25 p-3"
    >
      <p className="text-sm font-medium text-brand-700">Lendo os preços</p>
      <Skeleton className="h-10 w-full" />
    </div>
  )
}

function PricesCard({
  rows,
  unmatched,
  others,
  spoken,
  applying,
  onChange,
  onApply,
  onRestart,
}: {
  rows: SetupPriceRow[]
  unmatched: SetupPriceMatch['unmatched']
  // Os que seguem com o preço de fábrica
  others: number
  spoken: boolean
  applying: boolean
  onChange: (rows: SetupPriceRow[]) => void
  onApply: (items: PriceItem[]) => void
  onRestart: () => void
}) {
  const money = useMoney()

  const change = (row: SetupPriceRow, next: Partial<SetupPriceRow>) =>
    onChange(
      rows
        // Trocar para um produto que já estava na lista fica com esta linha
        .filter(
          (item) =>
            item.productId === row.productId ||
            item.productId !== next.productId,
        )
        .map((item) =>
          item.productId === row.productId ? { ...item, ...next } : item,
        ),
    )

  const apply = () => {
    const empty = rows.find((row) => !row.price)
    if (empty) {
      toast.error(`Falta o preço de ${empty.name}.`)
      return
    }
    onApply(
      rows.map(({ productId, price, quantity }) => ({
        productId,
        price,
        quantity,
      })),
    )
  }

  return (
    <ReviewCard
      title={`Entendi ${plural(rows.length, 'preço', 'preços')}`}
      confirmLabel="Aplicar"
      onConfirm={apply}
      confirming={applying}
      disabled={!rows.length}
      cancelLabel={spoken ? 'Gravar de novo' : 'Responder de novo'}
      onCancel={onRestart}
    >
      <Panel className="overflow-hidden">
        <PriceHead removable />
        <ul className="divide-y divide-gray-100">
          {rows.map((row) => (
            <PriceLine
              key={row.productId}
              product={
                <span className="flex flex-col gap-0.5">
                  {row.doubt === 'SIMILAR' && row.candidates.length > 1 ? (
                    <SelectBasic
                      name={`produto-${row.productId}`}
                      label="Produto"
                      hideLabel
                      disabled={applying}
                      options={row.candidates.map((item) => ({
                        value: item.id,
                        label: item.name,
                      }))}
                      value={row.productId}
                      onChange={(id) => {
                        const chosen = row.candidates.find(
                          (item) => item.id === id,
                        )
                        if (!chosen || id === row.productId) return
                        change(row, {
                          productId: chosen.id,
                          name: chosen.name,
                          unit: chosen.unit,
                          quantity: chosen.unit === 'un' ? row.quantity : 1,
                        })
                      }}
                    />
                  ) : (
                    <span className="text-sm font-medium text-gray-800">
                      {row.name}
                    </span>
                  )}
                  {row.doubt === 'SAME_AS' && row.sameAs && (
                    <span className="text-xs text-warning-700">
                      Usei o mesmo preço do {row.sameAs}. Está certo?
                    </span>
                  )}
                  {row.doubt === 'SIMILAR' && (
                    <span className="text-xs text-warning-700">
                      Há outros parecidos. É este mesmo?
                    </span>
                  )}
                  {row.doubt === 'UNIT' && (
                    <span className="text-xs text-warning-700">
                      No cadastro ele é vendido por {unitName(row.unit)}. O
                      preço é esse?
                    </span>
                  )}
                </span>
              }
              soldBy={
                <SoldBy
                  id={`venda-${row.productId}`}
                  product={row.name}
                  unit={row.unit}
                  quantity={row.quantity}
                  disabled={applying}
                  onChange={(quantity) => change(row, { quantity })}
                />
              }
              price={
                <BrlInput
                  aria-label={`Preço de ${row.name}`}
                  className={PRICE_FIELD}
                  value={row.price}
                  disabled={applying}
                  onChange={(price) => change(row, { price })}
                />
              }
              action={
                <Button
                  type="button"
                  variant="neutralGhost"
                  size="iconSm"
                  disabled={applying}
                  aria-label={`Tirar ${row.name} da lista`}
                  title="Tirar da lista"
                  onClick={() =>
                    onChange(
                      rows.filter((item) => item.productId !== row.productId),
                    )
                  }
                >
                  <Icon icon={IconX} size="sm" />
                </Button>
              }
            />
          ))}
        </ul>
        {!rows.length && (
          <p className="px-4 py-6 text-center text-sm text-gray-600">
            A lista ficou vazia. Responda de novo ou escreva mais preços.
          </p>
        )}
      </Panel>
      {unmatched.length > 0 && (
        <p className="text-xs text-warning-700">
          Não encontrei no cadastro:{' '}
          {unmatched
            .map(({ text, price }) => `${text} (${money(price)})`)
            .join(', ')}
          . Dá para cadastrar depois, em Produtos.
        </p>
      )}
      {others > 0 && (
        <p className="text-xs text-gray-600">
          {others === 1
            ? 'O outro produto continua com R$ 100,00 e fica numa lista para você conferir depois.'
            : `Os outros ${others} continuam com R$ 100,00 e ficam numa lista para você conferir depois.`}
        </p>
      )}
    </ReviewCard>
  )
}

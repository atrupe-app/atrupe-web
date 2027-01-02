'use client'

// "O que a sua empresa faz?" (31/12/2026): as respostas marcadas viram
// setores e produtos da lista pronta do Atrupe. Este passo funciona em
// qualquer conta: a IA só transcreve a resposta falada, onde está ligada.

import { useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  IconArrowRight,
  IconCheck,
  IconChevronDown,
  IconChevronUp,
  IconDots,
  IconMicrophone,
  IconTag,
} from '@tabler/icons-react'

import { getItem } from '@/actions/_cruds'
import { applySetupBusiness, readSetupBusiness } from '@/actions/account-setup'
import {
  IconClothing,
  IconCnc,
  IconCreation,
  IconFastPrinting,
  IconInstallation,
  IconMetalwork,
  IconPrint,
  IconRental,
  IconSerigraphy,
  IconWoodwork,
} from '@/assets/icons/pictogramas'
import { stepInfo } from '@/components/account-setup/steps'
import { AiMediaInput } from '@/components/ai/AiMediaInput'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Icon, type IconComponentType } from '@/components/ui/icon'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { sectorIconByName } from '@/consts/sectors'
import { ACCOUNT_SETUP_KEY } from '@/hooks/useAccountSetup'
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'
import { useRouter } from '@/hooks/useRouter'
import { cn } from '@/lib/utils'
import type {
  SetupBaseProduct,
  SetupBusiness,
  SetupOption,
  SetupSector,
} from '@/types/account-setup'
import {
  Answer,
  Composer,
  Panel,
  Question,
  ReviewCard,
  Say,
  StepError,
} from './pieces'
import { Shell } from './Shell'
import { useSideChat } from './SideChat'
import { plural, unitName } from './units'
import { useWelcome } from './welcome-context'

const OPTIONS: { key: SetupOption; label: string; icon: IconComponentType }[] =
  [
    { key: 'banner', label: 'Banners, lonas e adesivos', icon: IconPrint },
    {
      key: 'cartao',
      label: 'Cartões, panfletos e impressos',
      icon: IconFastPrinting,
    },
    {
      key: 'placa',
      label: 'Placas, fachadas e letreiros',
      icon: IconMetalwork,
    },
    {
      key: 'brinde',
      label: 'Canecas, camisetas e brindes',
      icon: IconSerigraphy,
    },
    { key: 'corte', label: 'Corte a laser, router e 3D', icon: IconCnc },
    { key: 'rotulo', label: 'Rótulos e embalagens', icon: IconTag },
    { key: 'roupa', label: 'Uniformes e confecção', icon: IconClothing },
    {
      key: 'display',
      label: 'Displays, balcões e estandes',
      icon: IconWoodwork,
    },
    { key: 'instala', label: 'Instalação no cliente', icon: IconInstallation },
    { key: 'arte', label: 'Criação de arte', icon: IconCreation },
    {
      key: 'painel',
      label: 'Outdoor e painéis para locação',
      icon: IconRental,
    },
    { key: 'outra', label: 'Outra coisa', icon: IconDots },
  ]

const MAX_TEXT = 1000

interface Spoken {
  text: string
  icon?: IconComponentType
}

interface PlanRow {
  sector: SetupSector
  // Os produtos das respostas que ainda não estão no cadastro
  products: SetupBaseProduct[]
}

/** Os setores a ligar e os produtos a trazer pelas respostas marcadas. */
function planOf(business: SetupBusiness, answers: SetupOption[]): PlanRow[] {
  const codes = new Set(
    business.options
      .filter((option) => answers.includes(option.key))
      .flatMap((option) => option.codes),
  )
  return business.sectors.flatMap((sector) => {
    const listed = sector.products.filter(({ code }) => codes.has(code))
    const products = listed.filter(({ added }) => !added)
    return listed.length && (products.length || !sector.active)
      ? [{ sector, products }]
      : []
  })
}

/** O tipo do produto é a primeira palavra do nome: lona, banner, faixa. */
const kindOf = ({ name }: SetupBaseProduct) =>
  name.toLowerCase().split(/[\s-]/)[0]

/** "Banner com bastão e cordão" vira "Banner"; "Panfleto A5", "Panfleto". */
const shortName = ({ name }: SetupBaseProduct) =>
  name.replace(/\s+(?:[(—].*|(?:com|em|para|\S*\d)(?:\s.*)?)$/, '')

/**
 * "Lona impressa, banner, faixa e mais 25": um de cada tipo, e só a sigla
 * fica em maiúscula.
 */
function examplesOf(products: SetupBaseProduct[]) {
  const shown = products
    .filter(
      (product, index) =>
        products.findIndex((other) => kindOf(other) === kindOf(product)) ===
        index,
    )
    .slice(0, 3)
  const names = shown
    .map(shortName)
    .map((name, index) =>
      index && !/^\S*[A-ZÀ-Þ]{2}/.test(name)
        ? name.charAt(0).toLowerCase() + name.slice(1)
        : name,
    )
    .join(', ')
  const others = products.length - shown.length
  return others > 0 ? `${names} e mais ${others}` : names
}

export function BusinessStep() {
  const { ai, phone, finish, skip, skipping } = useWelcome()
  const { notifyActionError } = usePlanErrorToast()
  const router = useRouter()
  const field = useRef<HTMLTextAreaElement>(null)
  const { thread, foot } = useSideChat()

  const [mode, setMode] = useState<'pick' | 'tell' | 'card'>('pick')
  const [answers, setAnswers] = useState<SetupOption[]>([])
  const [text, setText] = useState('')
  // A resposta escrita ou falada, no lugar das opções marcadas
  const [said, setSaid] = useState<Spoken | null>(null)
  const [reading, setReading] = useState(false)
  const [notFound, setNotFound] = useState(false)
  // Os códigos que ficam, por setor; o setor desmarcado sai daqui
  const [picked, setPicked] = useState<Record<string, string[]>>({})
  const [applying, setApplying] = useState(false)

  const { data, isLoading, refetch } = useQuery({
    queryKey: [ACCOUNT_SETUP_KEY, 'business'],
    queryFn: async () => {
      const res = await getItem({ route: '/account-setup/business' })
      return res.success && Array.isArray(res.data?.options)
        ? (res.data as SetupBusiness)
        : null
    },
    refetchInterval: false,
    refetchOnWindowFocus: false,
    retry: false,
  })

  const applied = (data?.options ?? [])
    .filter((option) => option.applied && option.key !== 'outra')
    .map((option) => option.key)
  // A resposta só aparece quando a conta tem o setor dela
  const offered = OPTIONS.filter(
    ({ key }) =>
      key === 'outra' ||
      data?.options.some((option) => option.key === key && option.codes.length),
  )
  const plan = data ? planOf(data, answers) : []
  const productCount = plan.reduce((sum, row) => sum + row.products.length, 0)
  const onlyOther = answers.length === 1 && answers[0] === 'outra'

  const toggle = (key: SetupOption) => {
    setNotFound(false)
    setAnswers((current) =>
      current.includes(key)
        ? current.filter((item) => item !== key)
        : [...current, key],
    )
  }

  const review = (keys: SetupOption[], spoken: Spoken | null) => {
    if (!data) return
    setAnswers(keys)
    setSaid(spoken)
    setPicked(
      Object.fromEntries(
        planOf(data, keys).map(({ sector, products }) => [
          sector.id,
          products.map(({ code }) => code),
        ]),
      ),
    )
    setMode('card')
  }

  const next = () => {
    if (!onlyOther) return review(answers, null)
    if (phone) return setMode('tell')
    field.current?.focus()
  }

  const readText = async (spoken: string, icon?: IconComponentType) => {
    setReading(true)
    setNotFound(false)
    const res = await readSetupBusiness(spoken.slice(0, MAX_TEXT))
    setReading(false)
    if (!res.success) {
      // O que a pessoa disse vai para o campo, para não se perder
      setText(spoken)
      return notifyActionError(res)
    }
    const found = res.data.options.filter(
      (key) =>
        !applied.includes(key) && offered.some((option) => option.key === key),
    )
    if (!data || !planOf(data, found).length) {
      setText(spoken)
      setNotFound(true)
      setMode('pick')
      return
    }
    setText('')
    review(found, { text: spoken, icon })
  }

  const apply = async () => {
    const chosen = Object.entries(picked)
    const products = chosen.reduce((sum, [, codes]) => sum + codes.length, 0)
    const enabled = plan.filter(
      ({ sector }) => picked[sector.id] && !sector.active,
    ).length
    setApplying(true)
    const res = await applySetupBusiness({
      options: answers,
      sectors: chosen.map(([id, codes]) => ({ id, codes })),
    })
    setApplying(false)
    if (!res.success) return notifyActionError(res)
    finish(
      res.data,
      <>
        {enabled
          ? `${plural(enabled, 'setor ligado', 'setores ligados')} e ${plural(products, 'produto', 'produtos')} no cadastro`
          : `${plural(products, 'produto', 'produtos')} no cadastro`}
      </>,
    )
  }

  if (isLoading || !data) {
    return (
      <Shell label="Pergunta 1 de 5" current="business">
        <Question
          title="O que a sua empresa faz?"
          text="Marque tudo o que você vende. Eu ligo os setores certos e trago os produtos."
        />
        {isLoading ? (
          <div
            aria-label="Carregando"
            className="grid grid-cols-2 gap-3 lg:grid-cols-3"
          >
            {OPTIONS.map(({ key }) => (
              <Skeleton key={key} className="h-16 max-lg:h-[90px]" />
            ))}
          </div>
        ) : (
          <StepError
            message="Não consegui carregar as opções agora."
            onRetry={refetch}
          />
        )}
      </Shell>
    )
  }

  // Setores criados à mão não têm a lista pronta de produtos
  if (offered.length === 1) {
    return (
      <Shell label="Pergunta 1 de 5" current="business">
        <Question
          title="O que a sua empresa faz?"
          text="Os setores desta conta não têm a lista pronta do Atrupe. Ligue os seus em Setores e cadastre os produtos por lá."
        />
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            onClick={() => router.push(stepInfo('business').path)}
          >
            Abrir Setores
          </Button>
          <Button
            type="button"
            variant="neutralGhost"
            isLoading={skipping}
            onClick={() => skip('business')}
          >
            Pular por agora
          </Button>
        </div>
      </Shell>
    )
  }

  if (mode === 'card') {
    return (
      <Shell
        label="Pergunta 1 de 5"
        current="business"
        screen={mode}
        foot={foot}
      >
        <Answer icon={said?.icon}>
          {said?.text ??
            OPTIONS.filter(({ key }) => answers.includes(key))
              .map(({ label }) => label)
              .join(' · ')}
        </Answer>
        <SectorsCard
          plan={plan}
          picked={picked}
          other={answers.includes('outra')}
          applying={applying}
          onChange={setPicked}
          onApply={apply}
          onBack={() => setMode('pick')}
        />
        {thread}
      </Shell>
    )
  }

  if (mode === 'tell') {
    return (
      <Shell
        label="Pergunta 1 de 5"
        current="business"
        screen={mode}
        foot={
          <div className="flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="neutralGhost"
              className="h-11"
              onClick={() => setMode('pick')}
            >
              Voltar às opções
            </Button>
            <Button
              type="button"
              className="h-11 px-4"
              isLoading={reading}
              disabled={text.trim().length < 2}
              onClick={() => readText(text.trim())}
            >
              Continuar
            </Button>
          </div>
        }
      >
        <Question
          title="Conte o que a sua empresa faz"
          text="Escreva do jeito que você fala com o cliente."
        />
        <Textarea
          autoFocus
          rows={5}
          value={text}
          maxLength={MAX_TEXT}
          aria-label="O que a sua empresa faz"
          placeholder="Faço banner, adesivo e cartão de visita"
          onChange={(event) => setText(event.target.value)}
        />
      </Shell>
    )
  }

  const count = (
    <span className="text-base font-semibold text-gray-800 max-lg:text-sm">
      {productCount ? (
        `${plural(plan.length, 'setor', 'setores')} e ${plural(productCount, 'produto', 'produtos')}`
      ) : plan.length ? (
        plural(plan.length, 'setor', 'setores')
      ) : onlyOther ? (
        <>
          {phone
            ? 'Você conta na próxima tela'
            : 'Conte o que é no campo abaixo'}
        </>
      ) : (
        <>
          {answers.length
            ? 'Isso já está no cadastro'
            : 'Marque pelo menos uma opção'}
        </>
      )}
    </span>
  )
  const canGo = plan.length > 0 || onlyOther
  const missing = notFound && (
    <Say>
      <strong className="font-semibold">
        Não achei nada novo na lista pronta do Atrupe.
      </strong>{' '}
      Marque o que mais se parece. O que não estiver nas opções, você cadastra
      depois em Setores.
    </Say>
  )

  return (
    <Shell
      label="Pergunta 1 de 5"
      current="business"
      screen={mode}
      foot={
        phone ? (
          <div className="flex items-center justify-between gap-3">
            {count}
            <Button
              type="button"
              className="h-11 px-4"
              disabled={!canGo}
              onClick={next}
            >
              Continuar
            </Button>
          </div>
        ) : (
          <Composer
            fieldRef={field}
            value={text}
            onChange={setText}
            onSend={(spoken) => spoken.length > 1 && readText(spoken)}
            busy={reading}
            maxLength={MAX_TEXT}
            placeholder="Ou conte com as suas palavras: faço banner, adesivo e cartão de visita"
          >
            {ai && (
              <AiMediaInput
                purpose="chat"
                compact
                reply
                disabled={reading}
                onText={(heard) => readText(heard.text, IconMicrophone)}
              />
            )}
          </Composer>
        )
      }
    >
      <Question
        title="O que a sua empresa faz?"
        text={
          phone
            ? 'Marque tudo o que você vende.'
            : 'Marque tudo o que você vende. Eu ligo os setores certos e trago os produtos.'
        }
      />
      {phone && missing}
      <div
        role="group"
        aria-label="O que a sua empresa faz"
        className="grid grid-cols-2 gap-2.5 lg:grid-cols-3 lg:gap-3"
      >
        {offered.map(({ key, label, icon }) => (
          <OptionButton
            key={key}
            label={label}
            icon={icon}
            on={applied.includes(key) || answers.includes(key)}
            locked={applied.includes(key)}
            onClick={() => toggle(key)}
          />
        ))}
      </div>
      {!phone && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 pt-1">
          <span className="flex min-w-0 flex-col">
            {count}
            <span className="text-xs text-gray-600">
              {applied.length
                ? 'O que já está marcado entrou no cadastro. Para tirar um produto, use a tela de Produtos.'
                : 'Na próxima tela você vê a lista e tira o que não vende.'}
            </span>
          </span>
          <Button
            type="button"
            size="lg"
            RightIcon={IconArrowRight}
            disabled={!canGo}
            onClick={next}
          >
            Continuar
          </Button>
        </div>
      )}
      {!phone && missing}
    </Shell>
  )
}

function OptionButton({
  label,
  icon: Glyph,
  on,
  locked,
  onClick,
}: {
  label: string
  icon: IconComponentType
  on: boolean
  // Já aplicada: tirar um produto é na tela de Produtos
  locked: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={locked}
      title={locked ? 'Já está no cadastro' : undefined}
      onClick={onClick}
      className={cn(
        'relative flex min-h-16 items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-1 disabled:cursor-default max-lg:min-h-[90px] max-lg:flex-col max-lg:items-start max-lg:gap-1.5',
        on
          ? 'border-brand-500 bg-brand-50 text-brand-600'
          : 'border-gray-200 bg-white text-gray-700 hover:border-gray-400',
      )}
    >
      <Glyph size={28} stroke={1.5} aria-hidden={true} className="shrink-0" />
      <span className="text-balance text-gray-800">{label}</span>
      {on && (
        <span
          aria-hidden="true"
          className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full border-2 border-white bg-brand-500 text-white"
        >
          {/* eslint-disable-next-line no-restricted-syntax -- marca de controle no canto do quadro, menor que a escala */}
          <IconCheck size={12} stroke={3} />
        </span>
      )}
    </button>
  )
}

/** Os setores e os produtos, para tirar o que a empresa não vende. */
function SectorsCard({
  plan,
  picked,
  other,
  applying,
  onChange,
  onApply,
  onBack,
}: {
  plan: PlanRow[]
  picked: Record<string, string[]>
  // "Outra coisa" também estava marcada
  other: boolean
  applying: boolean
  onChange: (picked: Record<string, string[]>) => void
  onApply: () => void
  onBack: () => void
}) {
  const [open, setOpen] = useState<string | null>(null)

  const sectors = plan.filter(
    ({ sector }) => picked[sector.id] && !sector.active,
  ).length
  const products = Object.values(picked).reduce(
    (sum, codes) => sum + codes.length,
    0,
  )
  const { title } = !sectors
    ? { title: `Trazer ${plural(products, 'produto', 'produtos')}` }
    : products
      ? {
          title: `Ligar ${plural(sectors, 'setor', 'setores')} e trazer ${plural(products, 'produto', 'produtos')}`,
        }
      : { title: `Ligar ${plural(sectors, 'setor', 'setores')}` }

  const put = (id: string, codes: string[] | null) =>
    onChange(
      Object.fromEntries([
        ...Object.entries(picked).filter(([key]) => key !== id),
        ...(codes ? [[id, codes] as const] : []),
      ]),
    )

  return (
    <ReviewCard
      title={title}
      confirmLabel="Aplicar"
      onConfirm={onApply}
      confirming={applying}
      disabled={!Object.keys(picked).length}
      cancelLabel="Mudar a resposta"
      onCancel={onBack}
    >
      <Panel className="divide-y divide-gray-100 overflow-hidden">
        {plan.map(({ sector, products: rows }) => {
          const codes = picked[sector.id]
          const opened = open === sector.id
          return (
            <div key={sector.id}>
              <div className="flex min-h-[52px] items-center gap-3 px-3 py-1.5">
                <Checkbox
                  id={`setor-${sector.id}`}
                  aria-label={sector.name}
                  disabled={applying}
                  checked={
                    !codes
                      ? false
                      : codes.length === rows.length || 'indeterminate'
                  }
                  onCheckedChange={() =>
                    put(
                      sector.id,
                      codes?.length === rows.length && codes
                        ? null
                        : rows.map(({ code }) => code),
                    )
                  }
                />
                <Icon
                  icon={sectorIconByName(sector.base)}
                  size="lg"
                  className="text-gray-700"
                />
                <label
                  htmlFor={`setor-${sector.id}`}
                  className="flex min-w-0 flex-1 flex-col"
                >
                  <span className="text-sm font-semibold text-gray-800">
                    {sector.name}
                  </span>
                  <span className="text-xs text-gray-600">
                    {opened ? (
                      'Tire o que a sua empresa não vende'
                    ) : rows.length ? (
                      examplesOf(rows)
                    ) : (
                      <>Os produtos dele já estão no cadastro</>
                    )}
                  </span>
                </label>
                {rows.length > 0 && (
                  <>
                    <span className="whitespace-nowrap text-sm text-gray-700 max-sm:hidden">
                      {plural(codes?.length ?? 0, 'produto', 'produtos')}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="neutralGhost"
                      RightIcon={opened ? IconChevronUp : IconChevronDown}
                      aria-expanded={opened}
                      aria-controls={`lista-${sector.id}`}
                      onClick={() => setOpen(opened ? null : sector.id)}
                    >
                      {opened ? 'Fechar' : 'Ver a lista'}
                    </Button>
                  </>
                )}
              </div>
              {opened && (
                <ul id={`lista-${sector.id}`} className="pb-2 pl-10 pr-3">
                  {rows.map(({ code, name, unit }) => (
                    <li key={code}>
                      <label className="flex min-h-[26px] items-center gap-2 text-sm text-gray-800 max-lg:min-h-10">
                        <Checkbox
                          checked={!!codes?.includes(code)}
                          disabled={applying}
                          onCheckedChange={(on) => {
                            const kept = (codes ?? []).filter(
                              (item) => item !== code,
                            )
                            const now = on === true ? [...kept, code] : kept
                            put(sector.id, now.length ? now : null)
                          }}
                        />
                        <span>{name}</span>
                        <span className="text-xs text-gray-600">
                          {unitName(unit)}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        })}
      </Panel>
      {products > 0 && (
        <p className="text-xs text-gray-600">
          Eles entram com R$ 100,00, só para não ficarem sem preço. Os que mais
          saem a gente acerta agora.
        </p>
      )}
      {other && (
        <p className="text-xs text-gray-600">
          O que não estiver nesta lista, você cadastra depois em Produtos.
        </p>
      )}
    </ReviewCard>
  )
}

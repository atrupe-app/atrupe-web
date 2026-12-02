'use client'

import { useEffect, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import {
  IconAlertTriangle,
  IconChevronDown,
  IconColorPicker,
} from '@tabler/icons-react'

import { cn } from '@/lib/utils'
import { ICON_SIZE } from '@/lib/icon-sizes'
import {
  ATRUPE_BRAND,
  BRAND_PRESETS,
  THEME_ENGINE_VERSION,
  brandWarnings,
  colorsFromImageUrl,
  type BrandWarning,
  type CompanyTheme,
} from '@/lib/theme'

import { CompanyFormType } from '../../schema'
import { LoadingMessage } from '@/components/ui/spinner'
import { BrandGradientField } from './BrandGradientField'

const HEX = /^#[0-9A-Fa-f]{6}$/

const WARNING_TEXT: Record<BrandWarning, string> = {
  light: 'Cor clara: o texto dos botões fica escuro para continuar legível.',
  error:
    'Parecida com o vermelho de erro. Alertas de erro podem se confundir com a sua marca.',
  success:
    'Parecida com o verde de sucesso. Confirmações podem se confundir com a sua marca.',
  warning:
    'Parecida com o laranja de alerta. Avisos podem se confundir com a sua marca.',
}

/** Cor da marca da empresa: cores prontas, hex e cores sugeridas pelo logotipo. */
export function BrandColorField({ principal = true }: { principal?: boolean }) {
  const { watch, setValue } = useFormContext<CompanyFormType>()
  const theme = watch('personalization.theme')
  const current = theme?.brand ?? ATRUPE_BRAND
  // Sugestão a partir do logotipo; sem ele, do favicon e, por fim, do
  // logotipo do tema escuro (o branco das letras não conta como cor)
  const logoUrl =
    watch('personalization.logoUrl') ||
    watch('personalization.favIconUrl') ||
    watch('personalization.logoDarkUrl')
  const logo = useLogoColors(logoUrl)
  const warnings = theme ? brandWarnings(theme.brand) : []

  const defaultTheme: CompanyTheme = {
    engine: THEME_ENGINE_VERSION,
    brand: ATRUPE_BRAND,
    accent: null,
    background: 'marca',
  }

  const choose = (hex: string) => {
    const brand = hex.toUpperCase()
    // A cor padrão do sistema não grava tema
    const next: CompanyTheme | null =
      brand === ATRUPE_BRAND
        ? null
        : {
            engine: THEME_ENGINE_VERSION,
            brand,
            accent: null,
            background: 'marca',
          }
    setValue('personalization.theme', next, { shouldDirty: true })
  }

  // Com cores sugeridas pelo logotipo, elas vêm primeiro e as cores prontas
  // ficam em "Outras cores". Abre sozinho quando a cor salva é uma das prontas
  const suggested = logo.colors
  const hasSuggestions = suggested.length > 0
  const collapsible = hasSuggestions || logo.status === 'loading'
  const [othersOpen, setOthersOpen] = useState(false)
  // Cor escolhida fora das sugeridas (pronta ou digitada): fica à vista
  const otherChosen =
    !!theme && !suggested.some((c) => c.toUpperCase() === theme.brand)
  const showOthers = othersOpen || otherChosen

  // Cores prontas e o código (hex)
  const others = (
    <div id="outras-cores" className="flex flex-wrap items-center gap-3">
      <div
        role="radiogroup"
        aria-label="Cores prontas"
        className="flex flex-wrap items-center gap-3"
      >
        {BRAND_PRESETS.map((p) => (
          <Swatch
            key={p.hex}
            hex={p.hex}
            label={p.name}
            selected={p.hex === current.toUpperCase()}
            onPick={choose}
          />
        ))}
      </div>
      <span className="h-7 w-px bg-gray-300 mx-1 max-sm:hidden" />
      <HexInput value={current} onValid={choose} />
      <ScreenColorPicker value={current} onPick={choose} />
    </div>
  )

  return (
    <div className="w-full flex flex-col">
      <p className="text-md font-semibold text-gray-700 pb-1">Cor da marca</p>
      <span className="text-sm text-gray-500 pb-5">
        {principal
          ? 'Aplicada nos botões, no menu e nos destaques da plataforma, e na faixa do cabeçalho das propostas desta empresa. Fundo, textos e cores de aviso continuam iguais.'
          : 'Aparece na faixa do cabeçalho das propostas desta empresa, ao lado do logo. A cor do sistema é a da empresa principal.'}
      </span>
      {hasSuggestions && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-gray-600">
            Cores sugeridas com base no seu logotipo
          </span>
          <div
            role="radiogroup"
            aria-label="Cores sugeridas com base no seu logotipo"
            className="flex flex-wrap items-center gap-3"
          >
            {suggested.map((c) => (
              <Swatch
                key={c}
                hex={c}
                label={`Usar a cor ${c} do logotipo`}
                selected={c.toUpperCase() === current.toUpperCase()}
                onPick={choose}
              />
            ))}
          </div>
        </div>
      )}
      {logo.status === 'loading' && (
        <LoadingMessage>Lendo as cores do seu logotipo…</LoadingMessage>
      )}
      {!collapsible && others}
      {logo.status === 'falhou' && (
        <p className="mt-4 text-sm text-gray-500" role="status">
          Não deu para ler as cores do logotipo. Escolha uma das cores prontas
          ou digite o hex.
        </p>
      )}
      {logo.status === 'sem-cor' && (
        <p className="mt-4 text-sm text-gray-500">
          O seu logotipo não tem cor (é preto, branco ou cinza). Escolha uma das
          cores prontas ou digite o hex.
        </p>
      )}
      {collapsible && (
        <div className="mt-4 flex flex-col gap-3">
          <button
            type="button"
            aria-expanded={showOthers}
            aria-controls="outras-cores"
            onClick={() => setOthersOpen((o) => !o)}
            disabled={otherChosen}
            className="flex w-fit items-center gap-1 text-sm font-semibold text-gray-600 hover:text-gray-900 disabled:cursor-default disabled:hover:text-gray-600"
          >
            Outras cores
            <IconChevronDown
              size={ICON_SIZE.sm}
              className={cn(
                'transition-transform duration-fast',
                showOthers && 'rotate-180',
              )}
            />
          </button>
          {showOthers && others}
        </div>
      )}
      {warnings.length > 0 && (
        <ul className="mt-4 flex flex-col gap-2" aria-live="polite">
          {warnings.map((w) => (
            <li
              key={w}
              className="flex items-start gap-2 rounded-lg border border-warning-200 bg-warning-50 px-3 py-2.5 text-sm text-warning-700"
            >
              <IconAlertTriangle
                size={ICON_SIZE.sm}
                className="mt-0.5 shrink-0"
              />
              <span>{WARNING_TEXT[w]}</span>
            </li>
          ))}
        </ul>
      )}
      {/* Fundo: sugerido a partir da cor (a padrão também); padrão com fundo
          padrão não grava tema. Só na principal: é o fundo do sistema, e o
          documento das outras empresas leva só a cor */}
      {principal && (
        <BrandGradientField
          theme={theme ?? defaultTheme}
          onPick={(background) => {
            const base = theme ?? defaultTheme
            const next = { ...base, background }
            setValue(
              'personalization.theme',
              next.brand === ATRUPE_BRAND && background === 'marca'
                ? null
                : next,
              { shouldDirty: true },
            )
          }}
        />
      )}
    </div>
  )
}

type LogoStatus = 'sem-logo' | 'loading' | 'ok' | 'sem-cor' | 'falhou'

/** Cores do logotipo enviado e o estado da leitura. */
function useLogoColors(logoUrl: string | null | undefined) {
  const [state, setState] = useState<{ status: LogoStatus; colors: string[] }>({
    status: 'sem-logo',
    colors: [],
  })
  useEffect(() => {
    if (!logoUrl) {
      setState({ status: 'sem-logo', colors: [] })
      return
    }
    setState({ status: 'loading', colors: [] })
    let cancelled = false
    colorsFromImageUrl(logoUrl)
      .then((colors) => {
        if (!cancelled)
          setState({ status: colors.length ? 'ok' : 'sem-cor', colors })
      })
      // Logotipo que não abre (formato, rede): sem sugestão, valem as prontas
      .catch(() => !cancelled && setState({ status: 'falhou', colors: [] }))
    return () => {
      cancelled = true
    }
  }, [logoUrl])
  return state
}

function Swatch({
  hex,
  label,
  selected,
  onPick,
}: {
  hex: string
  label: string
  selected: boolean
  onPick: (hex: string) => void
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={label}
      title={label}
      onClick={() => onPick(hex)}
      style={{ backgroundColor: hex }}
      className={cn(
        'size-8 rounded-full ring-offset-2 ring-offset-white dark:ring-offset-gray-100 shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900',
        selected && 'ring-2 ring-gray-900',
      )}
    />
  )
}

function HexInput({
  value,
  onValid,
}: {
  value: string
  onValid: (hex: string) => void
}) {
  return (
    <div className="relative w-[150px]">
      <span
        aria-hidden
        className="absolute left-2.5 top-1/2 size-5 -translate-y-1/2 rounded-md shadow-[inset_0_0_0_1px_rgba(0,0,0,.1)]"
        style={{ backgroundColor: HEX.test(value) ? value : undefined }}
      />
      <input
        // `key` refaz o campo quando a cor muda por fora (cor pronta, padrão)
        key={value}
        defaultValue={value}
        aria-label="Cor em hexadecimal"
        maxLength={7}
        spellCheck={false}
        onChange={(e) => {
          const v = e.target.value.trim()
          const withHash = v.startsWith('#') ? v : `#${v}`
          if (HEX.test(withHash)) onValid(withHash)
        }}
        className="h-10 w-full rounded-lg border border-gray-300 bg-transparent pl-9 pr-3 text-sm tabular-nums text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900"
      />
    </div>
  )
}

// EyeDropper ainda não está nos tipos do TypeScript (Chrome e Edge; Safari e
// Firefox não têm)
interface EyeDropperApi {
  open: () => Promise<{ sRGBHex: string }>
}
declare global {
  interface Window {
    EyeDropper?: new () => EyeDropperApi
  }
}

const TRIGGER =
  'flex size-10 shrink-0 items-center justify-center rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900'

/** `#rrggbb` ou `rgb(r, g, b)` (versões antigas do EyeDropper) em `#RRGGBB`. */
function toHex(color: string): string | null {
  if (HEX.test(color)) return color.toUpperCase()
  const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
  if (!m) return null
  return `#${m
    .slice(1, 4)
    .map((v) => Number(v).toString(16).padStart(2, '0'))
    .join('')}`.toUpperCase()
}

/**
 * Conta-gotas: pega a cor de qualquer ponto da tela (os logotipos logo abaixo,
 * outra janela). Sem o EyeDropper do navegador, abre o seletor de cores do
 * sistema, que no macOS também tem conta-gotas.
 */
function ScreenColorPicker({
  value,
  onPick,
}: {
  value: string
  onPick: (hex: string) => void
}) {
  const [hasEyeDropper, setHasEyeDropper] = useState(false)
  // Só no navegador: no servidor não há `window`
  useEffect(() => setHasEyeDropper(typeof window.EyeDropper === 'function'), [])

  if (hasEyeDropper)
    return (
      <button
        type="button"
        aria-label="Pegar uma cor da tela"
        title="Pegar uma cor da tela"
        className={TRIGGER}
        onClick={async () => {
          try {
            const Dropper = window.EyeDropper!
            const { sRGBHex } = await new Dropper().open()
            const hex = toHex(sRGBHex)
            if (hex) onPick(hex)
          } catch {
            // Esc ou clique fora: nada muda
          }
        }}
      >
        <IconColorPicker size={ICON_SIZE.md} />
      </button>
    )

  return (
    <label
      title="Pegar uma cor da tela"
      className={cn(TRIGGER, 'relative cursor-pointer')}
    >
      <IconColorPicker size={ICON_SIZE.md} aria-hidden />
      <input
        type="color"
        aria-label="Pegar uma cor da tela"
        value={value.toLowerCase()}
        onChange={(e) => onPick(e.target.value)}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
    </label>
  )
}

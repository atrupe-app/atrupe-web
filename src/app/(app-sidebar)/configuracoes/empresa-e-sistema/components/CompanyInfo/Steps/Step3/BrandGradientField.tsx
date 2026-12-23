'use client'

import { cn } from '@/lib/utils'
import {
  findBackground,
  suggestBackgrounds,
  type CompanyTheme,
  type ThemeBackground,
} from '@/lib/theme'

const TILE =
  'relative h-10 w-16 overflow-hidden rounded-lg ring-offset-2 ring-offset-white dark:ring-offset-gray-100 shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900'

/**
 * Fundo da área de trabalho, sugerido a partir da cor da marca já escolhida
 * (segundo filtro: a cor filtra os gradientes; sem cor escolhida, vale a
 * padrão). "Padrão" é o fundo de hoje, com o brilho na cor da marca.
 */
export function BrandGradientField({
  theme,
  onPick,
}: {
  theme: CompanyTheme
  onPick: (background: ThemeBackground) => void
}) {
  // Os cinco cinzas (o Padrão vem antes, à parte)
  const suggested = suggestBackgrounds(theme.brand, theme.background)
  // Um fundo salvo fora das sugestões continua à vista
  const saved = findBackground(theme.background, theme.brand)
  const options =
    saved && !suggested.some((g) => g.id === saved.id)
      ? [saved, ...suggested]
      : suggested

  return (
    <div className="mt-6 flex flex-col">
      <p className="text-md font-semibold text-gray-700 pb-1">Fundo</p>
      <span className="text-sm text-gray-500 pb-4">
        Um fundo colorido a partir da cor escolhida e cinzas neutros, quentes e
        frios. Os textos continuam legíveis nos temas claro e escuro.
      </span>
      <div
        role="radiogroup"
        aria-label="Fundo"
        className="flex flex-wrap items-start gap-3"
      >
        {/* Os cinzas são sutis de propósito: o nome embaixo é o que os separa */}
        <label className="flex flex-col items-center gap-1.5">
          <button
            type="button"
            role="radio"
            aria-checked={!saved}
            aria-label="Fundo padrão"
            title="Fundo padrão"
            onClick={() => onPick('marca')}
            className={cn(
              TILE,
              'bg-gray-100',
              !saved && 'ring-2 ring-gray-900',
            )}
          />
          <span
            aria-hidden
            className={cn(
              'text-xs',
              !saved ? 'font-semibold text-gray-900' : 'text-gray-500',
            )}
          >
            Padrão
          </span>
        </label>
        {options.map((g) => {
          const selected = g.id === theme.background
          return (
            <label key={g.id} className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={`Fundo ${g.name}`}
                title={g.name}
                onClick={() => onPick(g.id as ThemeBackground)}
                className={cn(TILE, selected && 'ring-2 ring-gray-900')}
              >
                {/* A amostra segue o tema da tela: a versão clara ou a escura */}
                <span
                  aria-hidden
                  className="absolute inset-0 dark:hidden"
                  style={{ backgroundImage: g.light }}
                />
                <span
                  aria-hidden
                  className="absolute inset-0 hidden dark:block"
                  style={{ backgroundImage: g.dark }}
                />
              </button>
              <span
                aria-hidden
                className={cn(
                  'text-xs',
                  selected ? 'font-semibold text-gray-900' : 'text-gray-500',
                )}
              >
                {g.name}
              </span>
            </label>
          )
        })}
      </div>
    </div>
  )
}

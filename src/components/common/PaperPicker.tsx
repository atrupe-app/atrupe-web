'use client'

// A caixa de escolher papéis, com várias marcações de uma vez (Maicol,
// 19/12/2026: "nessa caixinha eu devo conseguir marcar vários papéis de uma
// vez"). Abre a lista com uma caixinha por papel e, no alto de cada formato
// com mais de um papel, "Todos os papéis A4". Quem usa recebe os ids
// marcados e acrescenta todos ao fechar a lista.

import { useState } from 'react'
import { IconChevronDown } from '@tabler/icons-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { ICON_SIZE } from '@/components/ui/icon'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { sheetFormatObj } from '@/consts/papers'
import { cn } from '@/lib/utils'
import type { SheetFormat } from '@/app/(app-sidebar)/cadastros/papeis/types'

const FORMAT_ORDER: SheetFormat[] = ['A4', 'A3', 'SRA3', 'A3_PLUS', 'CUSTOM']

type Paper = { id: string; name: string; sheetFormat?: string | null }

const formatOf = (paper: Paper) =>
  ((paper.sheetFormat as SheetFormat) || 'CUSTOM') as SheetFormat

export function PaperPicker({
  id,
  label,
  papers,
  value,
  onChange,
  onClose,
  disabled,
}: {
  id: string
  label?: string
  // Os papéis que ainda podem ser acrescentados
  papers: Paper[]
  // Os ids marcados
  value: string[]
  onChange: (ids: string[]) => void
  // Ao fechar a lista: quem usa pode acrescentar os marcados sem outro clique
  onClose?: () => void
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const marked = new Set(value)
  const toggle = (ids: string[], on: boolean) => {
    const next = new Set(value)
    for (const paperId of ids) {
      if (on) next.add(paperId)
      else next.delete(paperId)
    }
    onChange(papers.filter((paper) => next.has(paper.id)).map((p) => p.id))
  }
  const groups = FORMAT_ORDER.map((format) => ({
    format,
    list: papers
      .filter((paper) => formatOf(paper) === format)
      .sort((x, y) => x.name.localeCompare(y.name)),
  })).filter((group) => group.list.length > 0)
  const count = value.length

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
      )}
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) onClose?.()
        }}
      >
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            disabled={disabled}
            aria-haspopup="listbox"
            aria-expanded={open}
            className={cn(
              'flex h-[var(--campo-h)] w-full items-center justify-between gap-2 rounded border border-gray-300 border-b-gray-600 bg-white px-2.5 text-left text-[length:var(--campo-texto)]',
              'focus-visible:outline-none focus-visible:border-b-brand-500 disabled:cursor-not-allowed disabled:opacity-50',
              count ? 'text-gray-900' : 'text-gray-500',
            )}
          >
            <span className="truncate">
              {count === 0
                ? 'Escolha os papéis'
                : count === 1
                  ? '1 papel marcado'
                  : `${count} papéis marcados`}
            </span>
            <IconChevronDown
              aria-hidden
              size={ICON_SIZE.sm}
              className="shrink-0 text-gray-500"
            />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="max-h-[320px] w-[var(--radix-popover-trigger-width)] min-w-[280px] overflow-y-auto p-1"
        >
          <div role="listbox" aria-multiselectable aria-label="Papéis">
            {groups.map((group) => {
              const ids = group.list.map((paper) => paper.id)
              const all = ids.every((paperId) => marked.has(paperId))
              return (
                <div key={group.format} className="py-1">
                  {group.list.length > 1 && (
                    <label className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50">
                      <Checkbox
                        checked={all}
                        onCheckedChange={(on) => toggle(ids, !!on)}
                      />
                      {`Todos os papéis ${sheetFormatObj[group.format].text}`}
                    </label>
                  )}
                  {group.list.map((paper) => (
                    <label
                      key={paper.id}
                      className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm text-gray-800 hover:bg-gray-50"
                    >
                      <Checkbox
                        checked={marked.has(paper.id)}
                        onCheckedChange={(on) => toggle([paper.id], !!on)}
                      />
                      {paper.name}
                    </label>
                  ))}
                </div>
              )
            })}
          </div>
          {/* O Salvar fecha a lista; os marcados entram ao fechar */}
          {onClose && (
            <div className="sticky bottom-0 flex justify-end border-t border-gray-200 bg-white p-2">
              <Button
                type="button"
                size="sm"
                disabled={count === 0}
                onClick={() => {
                  setOpen(false)
                  onClose()
                }}
              >
                Salvar
              </Button>
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  )
}

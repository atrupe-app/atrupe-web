'use client'

// Busca global (crítica do sistema, 26/11/2026: não havia busca nem ⌘K).
// Abre com ⌘K / Ctrl+K de qualquer tela ou pelo campo do menu e lista as telas
// que o usuário pode abrir, agrupadas como no menu: a mesma navegação já
// filtrada por permissão e plano. Buscar registros (clientes, orçamentos) fica
// para quando houver a API.

import { useEffect, useState, type ComponentProps } from 'react'
import { useRouter } from 'next/navigation'

// UI
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { DialogTitle } from '@/components/ui/dialog'
import { IconSearch } from '@tabler/icons-react'
import { ICON_SIZE } from '@/components/ui/icon'
import { cn } from '@/lib/utils'
import { IconComponent } from '@/components/common/Icon'

// Busca por trecho do nome da tela ou do módulo, sem acento: a busca
// aproximada letra a letra do cmdk trazia telas sem relação ("proc" achava
// "Venda rápida"). O nome da tela pesa mais que o do módulo
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

const byText = (_value: string, search: string, keywords?: string[]) => {
  const term = plain(search.trim())
  if (!term) return 1
  const [title = '', ...groups] = (keywords || []).map(plain)
  if (title.startsWith(term)) return 1
  if (title.includes(term)) return 0.8
  if (groups.some((group) => group.includes(term))) return 0.4
  return 0
}

type Entry = {
  title: string
  path?: string
  query?: string
  icon?: ComponentProps<typeof IconComponent>['icon']
  children?: Entry[]
}

export function GlobalSearch({
  items,
  collapsed,
}: {
  items: Entry[]
  collapsed?: boolean
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // O preenchimento automático do Chrome dispara o keydown sem `key`
      if (
        event.key?.toLowerCase() === 'k' &&
        (event.metaKey || event.ctrlKey)
      ) {
        event.preventDefault()
        setOpen((current) => !current)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const go = (entry: Entry) => {
    setOpen(false)
    router.push(`${entry.path}${entry.query || ''}`)
  }

  // Um grupo por módulo; módulo sem subitens entra no grupo "Atalhos"
  const singles = items.filter((item) => !item.children?.length && item.path)
  const groups = items.filter((item) => item.children?.length)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Buscar telas (⌘K)"
        className={cn(
          'flex h-9 w-full items-center gap-2 rounded border border-gray-200 bg-white/60 px-3 text-sm text-gray-500 transition-colors hover:border-gray-300 hover:text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300',
          collapsed && 'justify-center px-0',
        )}
      >
        <IconSearch size={ICON_SIZE.sm} aria-hidden="true" />
        {!collapsed && (
          <>
            <span className="flex-1 text-left">Buscar</span>
            <kbd className="rounded border border-gray-200 px-1.5 text-xs text-gray-500">
              ⌘K
            </kbd>
          </>
        )}
      </button>
      <CommandDialog open={open} onOpenChange={setOpen} filter={byText}>
        <DialogTitle className="sr-only">Buscar telas</DialogTitle>
        <CommandInput placeholder="Buscar telas e ações…" />
        <CommandList>
          <CommandEmpty>Nada encontrado.</CommandEmpty>
          {singles.length > 0 && (
            <CommandGroup heading="Atalhos">
              {singles.map((entry) => (
                <SearchItem key={entry.path} entry={entry} onPick={go} />
              ))}
            </CommandGroup>
          )}
          {groups.map((group) => (
            <CommandGroup key={group.title} heading={group.title}>
              {group.children
                ?.filter((child) => child.path)
                .map((child) => (
                  <SearchItem
                    key={`${child.path}${child.query || ''}`}
                    entry={child}
                    keywords={[group.title]}
                    onPick={go}
                  />
                ))}
            </CommandGroup>
          ))}
        </CommandList>
      </CommandDialog>
    </>
  )
}

function SearchItem({
  entry,
  keywords,
  onPick,
}: {
  entry: Entry
  keywords?: string[]
  onPick: (entry: Entry) => void
}) {
  return (
    <CommandItem
      value={`${entry.path}${entry.query || ''}`}
      keywords={[entry.title, ...(keywords || [])]}
      onSelect={() => onPick(entry)}
    >
      {entry.icon && (
        <IconComponent
          icon={entry.icon}
          size="sm"
          className="mr-2 shrink-0 text-gray-500"
        />
      )}
      {entry.title}
    </CommandItem>
  )
}

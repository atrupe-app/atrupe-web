'use client'

// A biblioteca de papéis (Maicol, 23/12/2026): os papéis prontos que o
// Atrupe oferece, numa lista para marcar, como os produtos do setor na
// primeira ativação. Só os marcados entram no cadastro; o que a empresa já
// tem (pelo nome) aparece como "Já cadastrado" e não se marca. O papel
// importado é um papel comum: edita e inativa como qualquer outro.

import { useMemo, useState } from 'react'

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'

import {
  getPaperLibrary,
  importPaperLibrary,
  type LibraryPaper,
} from '@/actions/papers'
import { mmSize, sheetFormatObj, SHEET_FORMAT_ORDER } from '@/consts/papers'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { IconBooks } from '@tabler/icons-react'

export function PaperLibraryDialog({
  variant = 'neutralOutline',
  startOpen = false,
  onClose,
}: {
  variant?: 'neutralOutline' | 'primary'
  /** Abre sozinha, sem o botão (ao ativar o setor Gráfica Rápida). */
  startOpen?: boolean
  onClose?: () => void
}) {
  const [open, setOpen] = useState(startOpen)
  const [selected, setSelected] = useState<string[] | null>(null)
  const [saving, setSaving] = useState(false)
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    enabled: open,
    queryKey: ['paper-library'],
    queryFn: () => getPaperLibrary(),
  })
  const papers: LibraryPaper[] = useMemo(() => data?.data ?? [], [data])
  const free = papers.filter((paper) => !paper.taken).map((paper) => paper.code)
  // Abre com tudo o que a empresa ainda não tem marcado
  const marked = selected ?? free

  // Por formato, na ordem do cadastro (A4, A3... personalizado no fim)
  const groups = useMemo(
    () =>
      SHEET_FORMAT_ORDER.map((format) => {
        const list = papers.filter((paper) => paper.sheetFormat === format)
        const sizes = Array.from(
          new Set(
            list.map((paper) => mmSize(paper.sheetWidth, paper.sheetHeight)),
          ),
        )
        const name =
          format === 'CUSTOM'
            ? `Outros tamanhos (${sizes.join(', ')})`
            : `${sheetFormatObj[format].text} (${sizes[0]})`
        return { format, name, papers: list }
      }).filter((group) => group.papers.length),
    [papers],
  )

  const toggle = (codes: string[], checked: boolean) =>
    setSelected(
      checked
        ? Array.from(new Set([...marked, ...codes]))
        : marked.filter((code) => !codes.includes(code)),
    )

  const handleOpenChange = (value: boolean) => {
    if (saving) return
    setOpen(value)
    if (!value) {
      setSelected(null)
      onClose?.()
    }
  }

  const confirm = async () => {
    setSaving(true)
    const res = await importPaperLibrary(marked)
    setSaving(false)
    if (!res.success) {
      toast.error(res.message || 'Não foi possível importar os papéis')
      return
    }
    toast.success(
      res.created === 1
        ? '1 papel importado'
        : `${res.created} papéis importados`,
    )
    queryClient.invalidateQueries({ queryKey: ['papers'] })
    queryClient.invalidateQueries({ queryKey: ['paper-library'] })
    setOpen(false)
    setSelected(null)
    onClose?.()
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!startOpen && (
        <Button
          type="button"
          variant={variant}
          LeftIcon={IconBooks}
          onClick={() => setOpen(true)}
        >
          Importar da biblioteca
        </Button>
      )}
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Biblioteca de papéis</DialogTitle>
          <DialogDescription>
            {startOpen
              ? 'Quer também os papéis da gráfica rápida? Marque os que a sua empresa usa: eles entram em Cadastros › Papéis e você pode editar depois.'
              : 'Papéis prontos, com gramatura e folha. Marque os que a sua empresa usa: eles entram no seu cadastro e você pode editar depois.'}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="flex max-h-[60vh] flex-col gap-5 overflow-y-auto">
          {isLoading ? (
            <p className="text-sm text-gray-600">Carregando a biblioteca...</p>
          ) : !papers.length ? (
            <p className="text-sm text-gray-600">
              {data?.message || 'A biblioteca está vazia.'}
            </p>
          ) : (
            groups.map((group) => {
              const codes = group.papers
                .filter((paper) => !paper.taken)
                .map((paper) => paper.code)
              const count = codes.filter((code) => marked.includes(code))
              return (
                <fieldset key={group.format} className="space-y-1.5">
                  <legend className="w-full">
                    <label className="flex cursor-pointer items-center gap-2 border-b border-gray-200 pb-2 text-sm font-semibold text-gray-800">
                      <Checkbox
                        disabled={!codes.length}
                        checked={
                          codes.length && count.length === codes.length
                            ? true
                            : count.length
                              ? 'indeterminate'
                              : false
                        }
                        onCheckedChange={(value) =>
                          toggle(codes, value === true)
                        }
                      />
                      <span>{group.name}</span>
                      <span className="ml-auto text-xs font-normal text-gray">
                        {codes.length
                          ? `${count.length} de ${codes.length}`
                          : 'Todos cadastrados'}
                      </span>
                    </label>
                  </legend>
                  <div className="flex flex-col">
                    {group.papers.map((paper) => (
                      <label
                        key={paper.code}
                        className={
                          paper.taken
                            ? 'flex items-center gap-2 py-1 text-sm text-gray'
                            : 'flex cursor-pointer items-center gap-2 py-1 text-sm'
                        }
                      >
                        <Checkbox
                          disabled={paper.taken}
                          checked={paper.taken || marked.includes(paper.code)}
                          onCheckedChange={(value) =>
                            toggle([paper.code], value === true)
                          }
                        />
                        <span className="min-w-0 truncate">{paper.name}</span>
                        <span className="shrink-0 text-xs text-gray">
                          {paper.taken
                            ? 'Já cadastrado'
                            : `${paper.grammage} g/m²`}
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )
            })
          )}
        </DialogBody>

        <DialogFooter>
          <Button
            type="button"
            variant="neutralGhost"
            onClick={() => handleOpenChange(false)}
            disabled={saving}
          >
            {startOpen ? 'Agora não' : 'Cancelar'}
          </Button>
          <Button
            type="button"
            onClick={confirm}
            disabled={saving || !marked.length}
          >
            {marked.length === 1
              ? 'Importar 1 papel'
              : `Importar ${marked.length} papéis`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

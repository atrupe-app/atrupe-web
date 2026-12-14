'use client'

// Gera as variações do impresso de uma vez (gráfica rápida, 13/12/2026): a
// pessoa marca os papéis e as cores que vende, e cada combinação vira uma
// variação com o nome montado ("Couché 250 g · 4x4"). Criar 16 variações à
// mão, uma por uma, era o que travava o cadastro. Depois é só digitar os
// preços na lista. A combinação que já existe não é criada de novo.

import { useState } from 'react'

// UI
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

// Icons
import { IconStack2 } from '@tabler/icons-react'

import { PRINT_COLORS } from '@/app/(app-sidebar)/vendas/orcamentos/components/QuotationItems/PaperColorsPicker'

type Created = {
  name: string
  unitPrice: number | null
  paper: { id: string; name: string }
  colors: string
}

interface Props {
  papers: { id: string; name: string }[]
  existing: { paper?: { id: string } | null; colors?: string | null }[]
  onGenerate: (rows: Created[]) => void
}

const toggle = (list: string[], value: string) =>
  list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value]

export function VariationsGenerator({ papers, existing, onGenerate }: Props) {
  const [open, setOpen] = useState(false)
  const [paperIds, setPaperIds] = useState<string[]>([])
  const [colors, setColors] = useState<string[]>([])

  const taken = new Set(
    existing.map((row) => `${row.paper?.id ?? ''}|${row.colors ?? ''}`),
  )
  const created: Created[] = papers
    .filter((paper) => paperIds.includes(paper.id))
    .flatMap((paper) =>
      PRINT_COLORS.filter((item) => colors.includes(item.value))
        .filter((item) => !taken.has(`${paper.id}|${item.value}`))
        .map((item) => ({
          name: `${paper.name} · ${item.value}`,
          unitPrice: null,
          paper: { id: paper.id, name: paper.name },
          colors: item.value,
        })),
    )

  const generate = () => {
    onGenerate(created)
    setOpen(false)
    setPaperIds([])
    setColors([])
  }

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="neutralOutline"
        LeftIcon={IconStack2}
        onClick={() => setOpen(true)}
      >
        Gerar por papel e cores
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Gerar variações por papel e cores</DialogTitle>
            <DialogDescription>
              Marque os papéis e as cores em que este produto é vendido. Cada
              combinação vira uma variação, e depois você digita o preço de cada
              uma.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-5">
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-700">Papéis</p>
              {papers.length === 0 ? (
                <p className="text-sm text-gray">
                  Cadastre os papéis em Cadastros › Papéis.
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {papers.map((paper) => (
                    <label
                      key={paper.id}
                      className="flex items-center gap-2 text-sm text-gray-800"
                    >
                      <Checkbox
                        checked={paperIds.includes(paper.id)}
                        onCheckedChange={() =>
                          setPaperIds((current) => toggle(current, paper.id))
                        }
                      />
                      <span>{paper.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-700">Cores</p>
              <div className="grid gap-2">
                {PRINT_COLORS.map((item) => (
                  <label
                    key={item.value}
                    className="flex items-center gap-2 text-sm text-gray-800"
                  >
                    <Checkbox
                      checked={colors.includes(item.value)}
                      onCheckedChange={() =>
                        setColors((current) => toggle(current, item.value))
                      }
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              disabled={created.length === 0}
              onClick={generate}
            >
              {created.length === 1
                ? 'Gerar 1 variação'
                : `Gerar ${created.length} variações`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

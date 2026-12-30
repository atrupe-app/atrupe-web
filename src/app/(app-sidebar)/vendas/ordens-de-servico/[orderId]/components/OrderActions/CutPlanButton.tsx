'use client'

// O plano de corte (CP-20; Maicol, 28/11/2026): as peças que a produção
// corta em cada item montado pela composição: 2 de 2100 mm e 1 de 800 mm.
// Sai da fórmula que cada material já tem na composição (por altura, por
// largura, por perímetro, por área). O material sem medida de peça aparece
// com o total. Só no plano com a composição do produto.

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { IconRuler2 } from '@tabler/icons-react'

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
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { CustomButton } from '@/components/common/CustomButton'
import { getItem } from '@/actions/_cruds'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { FEATURES } from '@/consts/features'

type Piece = {
  stage: string
  material: string
  pieces: number | null
  width: number | null
  height: number | null
  total: number | null
  unit: string
}

type CutPlan = {
  items: { id: string; name: string; quantity: number; pieces: Piece[] }[]
}

const number = (value: number) =>
  value.toLocaleString('pt-BR', { maximumFractionDigits: 3 })

// A medida da peça, em milímetros
const sizeOf = (piece: Piece) =>
  piece.width && piece.height
    ? `${number(piece.width)} × ${number(piece.height)} mm`
    : `${number((piece.width || piece.height) as number)} mm`

export function CutPlanButton({ quotationId }: { quotationId?: string }) {
  const { hasFeature } = usePlanFeatures()
  const [open, setOpen] = useState(false)
  const { data, isLoading } = useQuery({
    enabled: open && !!quotationId,
    queryKey: ['cut-plan', quotationId],
    queryFn: async () => {
      const res = await getItem({
        route: `/sale/quotation/${quotationId}/cut-plan`,
      })
      return res.success ? (res.data as CutPlan) : { items: [] }
    },
  })
  // Só com a base de custos (PRO): o plano sai dos materiais da composição,
  // que o LITE não tem; lá o botão abria vazio (Maicol, 29/12/2026)
  if (!quotationId || !hasFeature(FEATURES.COSTS.COST_BASE)) {
    return null
  }
  // Só as listas: um corpo de outro formato não derruba a janela
  const items = (Array.isArray(data?.items) ? data.items : []).map((item) => ({
    ...item,
    pieces: Array.isArray(item.pieces) ? item.pieces : [],
  }))

  return (
    <>
      <CustomButton
        icon={IconRuler2}
        title="Plano de corte"
        onClick={() => setOpen(true)}
      />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Plano de corte</DialogTitle>
            <DialogDescription>
              As peças de cada item, pela composição do produto.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="max-h-[65vh] space-y-6 overflow-y-auto">
            {isLoading ? (
              <Skeleton className="h-40 w-full" />
            ) : !items.length ? (
              <p className="text-sm text-gray">
                Nenhum item desta ordem tem material na composição.
              </p>
            ) : (
              items.map((item) => (
                <section key={item.id} className="space-y-2">
                  <p className="text-sm font-medium text-gray-900">
                    {item.quantity > 1 ? `${item.quantity} × ` : ''}
                    {item.name}
                  </p>
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gray-50">
                        <TableHead>Material</TableHead>
                        <TableHead>Etapa</TableHead>
                        <TableHead numeric>Peças</TableHead>
                        <TableHead>Medida de cada peça</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {item.pieces.map((piece, index) => (
                        <TableRow key={index}>
                          <TableCell className="font-medium">
                            {piece.material}
                          </TableCell>
                          <TableCell>{piece.stage || '-'}</TableCell>
                          <TableCell numeric>
                            {piece.pieces !== null ? number(piece.pieces) : '-'}
                          </TableCell>
                          <TableCell>
                            {piece.pieces !== null ? (
                              sizeOf(piece)
                            ) : (
                              <span className="text-gray">
                                {piece.total !== null
                                  ? `Total: ${number(piece.total)} ${piece.unit}`
                                  : 'Sem medida de peça'}
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </section>
              ))
            )}
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="neutralOutline"
              onClick={() => setOpen(false)}
            >
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

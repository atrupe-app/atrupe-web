'use client'

// A tabela de preços do produto de gráfica rápida, aberta pela lista de
// produtos (Maicol, 20/12/2026: "na tabela eu seguiria a mesma lógica,
// produto e preço, e a caneta pra editar o valor por quantidade"). É a mesma
// tabela do cadastro: um bloco por formato, uma linha por papel, o preço de
// cada cor, e o lápis da linha abre o preço por quantidade daquele papel.
// Para acrescentar papel, formato ou cor, o caminho é o cadastro do produto.

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ProductVariations } from './ProductVariations'

export function PrintTableDialog({
  open,
  onOpenChange,
  productId,
  productName,
  unitKind,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  productId: string
  productName: string
  unitKind: string
}) {
  // O botão Salvar (Maicol, 21/12/2026): os preços já são gravados ao sair
  // do campo, mas a janela precisa de um salvar à vista
  const saveRef = useRef<(() => Promise<boolean>) | null>(null)
  const [saving, setSaving] = useState(false)
  const save = async () => {
    setSaving(true)
    const ok = (await saveRef.current?.()) ?? true
    setSaving(false)
    if (!ok) return
    toast.success('Tabela de preços salva')
    onOpenChange(false)
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[min(1280px,95vw)]">
        <DialogHeader>
          <DialogTitle>Tabela de preços</DialogTitle>
          <DialogDescription>
            {productName}: o preço de venda de cada papel e cor. O lápis da
            linha abre o preço por quantidade daquele papel.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="scrollbar-visible max-h-[calc(100dvh-260px)] overflow-y-auto">
          <ProductVariations
            productId={productId}
            unitKind={unitKind}
            printGrid
            tableOnly
            saveRef={saveRef}
          />
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Fechar
          </Button>
          <Button type="button" isLoading={saving} onClick={save}>
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

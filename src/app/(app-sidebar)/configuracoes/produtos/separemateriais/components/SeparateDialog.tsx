'use client'

// A confirmação de Separar materiais, nos dois sentidos: passar para
// Materiais e voltar para Produtos. Diz o que muda antes de gravar.

// React
import { useState } from 'react'

// UI
import {
  Dialog,
  DialogBody,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

// Components
import { CheckboxField } from '@/components/common/checkbox-field'

// Types
import type { SeparateProduct, SeparateSkipped } from '../types'

// Actions
import {
  moveBackToProducts,
  moveToMaterials,
} from '@/actions/separate-materials'

// Hooks / Consts
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'
import { SKIP_LABEL } from '../reasons'

// Third-party
import { toast } from 'sonner'
import { useQueryClient } from '@tanstack/react-query'

// Quem não mudou de lugar, com o motivo. Além de três, só a quantidade
const skippedText = (skipped: SeparateSkipped[]) => {
  const names = skipped
    .slice(0, 3)
    .map(({ name, reason }) => `${name} (${SKIP_LABEL[reason]})`)
    .join(', ')
  return skipped.length > 3
    ? `Não mudaram: ${names} e mais ${skipped.length - 3}`
    : `Não mudaram: ${names}`
}

interface Props {
  separated: boolean
  /** Os marcados na hora do clique: a lista muda por baixo ao gravar */
  products: SeparateProduct[]
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Depois de gravar todos */
  onDone: () => void
}

export function SeparateDialog({
  separated,
  products,
  open,
  onOpenChange,
  onDone,
}: Props) {
  const queryClient = useQueryClient()
  const { notifyActionError } = usePlanErrorToast()
  const [directSale, setDirectSale] = useState(false)
  const [saving, setSaving] = useState(false)

  const count = products.length
  const known = products.filter((product) => product.material).length
  const quoted = products.filter((product) => product.openQuotations > 0).length

  const save = async () => {
    const productIds = products.map((product) => product.id)
    setSaving(true)
    try {
      const res = separated
        ? await moveBackToProducts({ productIds })
        : await moveToMaterials({ productIds, directSale })
      // Mudam as duas listas daqui, Produtos, Materiais e as buscas de item
      await queryClient.invalidateQueries()

      const { done, kept, skipped } = res.data
      const description = [
        kept > 0 &&
          (kept === 1
            ? '1 material já está em uso e continua em Materiais'
            : `${kept} materiais já estão em uso e continuam em Materiais`),
        skipped.length > 0 && skippedText(skipped),
      ]
        .filter(Boolean)
        .join('. ')
      if (done > 0) {
        toast.success(
          separated
            ? done === 1
              ? '1 produto voltou para Produtos'
              : `${done} produtos voltaram para Produtos`
            : done === 1
              ? '1 produto passou para Materiais'
              : `${done} produtos passaram para Materiais`,
          { description },
        )
      } else if (res.success) {
        toast.warning('Nenhum produto mudou de lugar', { description })
      }

      if (res.success) {
        setDirectSale(false)
        onDone()
      } else {
        notifyActionError(res)
      }
      // Se parou no meio, o que falta continua marcado na lista
      if (res.success || done > 0) onOpenChange(false)
    } catch {
      notifyActionError(null)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => !saving && onOpenChange(value)}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {separated
              ? count === 1
                ? 'Voltar 1 item para Produtos?'
                : `Voltar ${count} itens para Produtos?`
              : count === 1
                ? 'Passar 1 produto para Materiais?'
                : `Passar ${count} produtos para Materiais?`}
          </DialogTitle>
          <DialogDescription>
            {separated
              ? 'O produto volta a ficar ativo. O material fica inativo, a não ser que já esteja numa composição, num orçamento ou no estoque.'
              : 'O cadastro sai de Produtos e entra em Materiais com o mesmo nome, setor, unidade e preço de venda. Os orçamentos e as ordens de serviço já feitos não mudam.'}
          </DialogDescription>
        </DialogHeader>
        {!separated && (
          <DialogBody className="space-y-4">
            <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
              <li>
                O material entra sem custo. Preencha em Materiais, um por um ou
                com Importar lista.
              </li>
              {known > 0 && (
                <li>
                  {known === 1
                    ? '1 já está em Materiais com o mesmo nome e unidade. Fica um cadastro só.'
                    : `${known} já estão em Materiais com o mesmo nome e unidade. Fica um cadastro só de cada.`}
                </li>
              )}
            </ul>
            {quoted > 0 && (
              <p className="rounded-lg border border-warning-200 bg-warning-25 px-3 py-2 text-sm text-gray-800">
                {quoted === 1
                  ? '1 está em orçamento aberto. Para aprovar esse orçamento, será preciso trocar ou retirar o item.'
                  : `${quoted} estão em orçamentos abertos. Para aprovar esses orçamentos, será preciso trocar ou retirar os itens.`}
              </p>
            )}
            <CheckboxField
              label="Venda direta"
              hint="Além de entrar em composições, o material aparece na busca de itens do orçamento."
              checked={directSale}
              onCheckedChange={(value) => setDirectSale(value === true)}
            />
          </DialogBody>
        )}
        <DialogFooter>
          <Button
            type="button"
            variant="neutralOutline"
            disabled={saving}
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button type="button" isLoading={saving} onClick={save}>
            {separated ? 'Voltar para Produtos' : 'Passar para Materiais'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

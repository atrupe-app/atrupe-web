'use client'

// A impressão do produto na gráfica rápida (LITE, 12/11/2026), com Papéis no
// plano: a sangria por lado (GR-1.1) e as folhas de acerto que o orçamento
// usa para contar as folhas. Vazias, valem as da empresa; a tela diz o valor
// em uso e de onde ele vem. O papel vem da variação. Grava por ação (botão
// Salvar), depois que o produto existe.

// React
import { InfoHint } from '@/components/common/InfoHint'
import { useEffect, useState } from 'react'

// UI
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PermissionGate } from '@/components/common/PermissionGate'

// Third-party
import { useQuery, useQueryClient } from '@tanstack/react-query'

// Actions
import { getPrintSettings, savePrintSettings } from '@/actions/print'

const EDIT = ['product_settings:products:edit']

const numberOrNull = (value: string) =>
  value.trim() === '' ? null : Number(value.replace(',', '.'))

export function ProductPrintSettings({ productId }: { productId: string }) {
  const queryClient = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ['print-settings', productId],
    queryFn: () => getPrintSettings(productId),
  })
  const settings = data?.data

  const [bleed, setBleed] = useState('')
  const [setup, setSetup] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!settings) return
    setBleed(settings.bleedMm === null ? '' : String(settings.bleedMm))
    setSetup(settings.setupSheets === null ? '' : String(settings.setupSheets))
  }, [settings])

  if (isLoading || !settings) return null

  const companyBleed = settings.company.bleedMm
  const companySetup = settings.company.setupSheets
  const bleedHint =
    bleed.trim() === ''
      ? companyBleed !== null
        ? `Vazio: vale a da empresa, ${companyBleed} mm por lado.`
        : 'Vazio: vale o padrão do sistema, 2 mm por lado.'
      : `Vale ${bleed} mm por lado, deste produto.`
  const setupHint =
    setup.trim() === ''
      ? companySetup
        ? `Vazio: vale a da empresa, ${companySetup} por trabalho.`
        : 'Vazio: nenhuma.'
      : `${setup} por trabalho, deste produto.`

  const handleSave = async () => {
    setSaving(true)
    const res = await savePrintSettings(productId, {
      bleedMm: numberOrNull(bleed),
      setupSheets: numberOrNull(setup),
    })
    setSaving(false)
    if (!res.success) {
      toast.error(res.message)
      return
    }
    toast.success('Impressão do produto salva')
    queryClient.invalidateQueries({ queryKey: ['print-settings', productId] })
  }

  return (
    <div className="w-full space-y-4 rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex items-center gap-1.5">
        <h4 className="type-card-title">Impressão</h4>
        <InfoHint title="Impressão">
          <p>
            É como o orçamento conta quantas folhas este produto gasta. Ele vê
            quantas peças cabem na folha do papel, já com a sangria, e soma as
            folhas de acerto.
          </p>
          <p>
            <b>Sangria:</b> a margem que a peça ganha de cada lado para o corte
            não deixar filete branco.
          </p>
          <p>
            <b>Folhas de acerto:</b> as que a máquina gasta para acertar cor e
            posição, a cada trabalho.
          </p>
          <p>
            O papel vem da variação do produto. Deixe o campo vazio para usar o
            padrão da empresa, em Configurações › Empresa e sistema.
          </p>
        </InfoHint>
      </div>

      <div className="flex flex-wrap items-start gap-3">
        <div className="flex flex-[1_0_160px] flex-col gap-1.5">
          <label htmlFor="print-bleed" className="text-sm font-medium">
            Sangria por lado (mm)
          </label>
          <Input
            id="print-bleed"
            type="number"
            min={0}
            max={20}
            step="0.5"
            placeholder={String(companyBleed ?? 2)}
            value={bleed}
            onChange={(event) => setBleed(event.target.value)}
          />
          <p className="text-xs text-gray">{bleedHint}</p>
        </div>
        <div className="flex flex-[1_0_160px] flex-col gap-1.5">
          <label htmlFor="print-setup" className="text-sm font-medium">
            Folhas de acerto
          </label>
          <Input
            id="print-setup"
            type="number"
            min={0}
            step="1"
            placeholder={String(companySetup ?? 0)}
            value={setup}
            onChange={(event) => setSetup(event.target.value)}
          />
          <p className="text-xs text-gray">{setupHint}</p>
        </div>
      </div>

      <PermissionGate permissions={EDIT}>
        <div className="flex justify-end">
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            isLoading={saving}
            disabled={saving}
          >
            Salvar impressão
          </Button>
        </div>
      </PermissionGate>
    </div>
  )
}

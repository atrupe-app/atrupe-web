'use client'

// React
import { InfoHint } from '@/components/common/InfoHint'
import { useEffect, useState } from 'react'

// UI
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Card,
  CardHeader,
  CardTitle,
  CardFooter,
  CardContent,
} from '@/components/ui/card'

// Components
import { Topbar } from '@/components/common/Topbar'
import { SelectBasic } from '@/components/common/form/FormSelect'
import { AsyncSelectBasic } from '@/components/common/form/AsyncSelectBasic'
import { PermissionGate } from '@/components/common/PermissionGate'

// Actions
import {
  getQuickSaleOptions,
  getQuickSaleSettings,
  updateQuickSaleSettings,
} from '@/actions/quick-sale'

// Third-party
import { toast } from 'sonner'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

// A venda rápida pula o modal de novo orçamento (VR-1). O que o vendedor
// deixaria de preencher a cada venda é definido aqui, uma vez.
export function QuickSaleSettingsForm() {
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    staleTime: Infinity,
    queryKey: ['quick-sale-settings'],
    queryFn: () => getQuickSaleSettings(),
  })

  const settings = data?.data

  // Desligada até a empresa configurar e ligar (11/12/2026)
  const [enabled, setEnabled] = useState(false)
  // O cliente padrão é um cliente de verdade, não um nome digitado: criar o
  // orçamento exige clientId (ALT-22)
  const [client, setClient] = useState<{ value: string; label: string } | null>(
    null,
  )
  const [description, setDescription] = useState('')
  const [seriesId, setSeriesId] = useState('')
  const [serviceTypeId, setServiceTypeId] = useState('')
  const [responsibleId, setResponsibleId] = useState('none')
  const [downPaymentRequired, setDownPaymentRequired] = useState(false)
  const [downPaymentPercent, setDownPaymentPercent] = useState(50)

  // O responsável é um contato do cliente padrão: as opções seguem o cliente
  const { data: optionsData } = useQuery({
    staleTime: Infinity,
    queryKey: ['quick-sale-options', client?.value ?? ''],
    queryFn: () => getQuickSaleOptions(client?.value),
  })
  const options = optionsData?.data

  useEffect(() => {
    if (!settings) return

    setEnabled(settings.enabled)
    setClient(
      settings.clientId
        ? { value: settings.clientId, label: settings.clientName }
        : null,
    )
    setDescription(settings.description)
    setSeriesId(settings.seriesId)
    setServiceTypeId(settings.serviceTypeId)
    setResponsibleId(settings.responsibleId || 'none')
    setDownPaymentRequired(settings.downPaymentRequired)
    setDownPaymentPercent(settings.downPaymentPercent)
  }, [settings])

  const { mutate: save, isPending } = useMutation({
    mutationFn: () =>
      updateQuickSaleSettings({
        enabled,
        clientId: client?.value || '',
        clientName: client?.label || '',
        description,
        seriesId,
        serviceTypeId,
        responsibleId: responsibleId === 'none' ? null : responsibleId,
        downPaymentRequired,
        downPaymentPercent,
      }),
    onSuccess: (response) => {
      if (!response.success) return toast.error(response.message)

      toast.success('Venda rápida atualizada')
      queryClient.invalidateQueries({ queryKey: ['quick-sale-settings'] })
    },
    onError: () => toast.error('Não deu para salvar. Tente de novo.'),
  })

  const topbar = (
    <Topbar
      title="Venda rápida"
      previousPage="/configuracoes/vendas"
      supportText="A venda de balcão, sem cadastro e sem perguntas"
    />
  )

  // O Topbar é fixo e aparece já; embaixo, os cartões no formato da tela
  if (isLoading)
    return (
      <div className="space-y-5">
        {topbar}
        <Card>
          <CardContent className="flex items-start justify-between gap-4 px-6 py-5">
            <div className="w-full max-w-2xl space-y-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-full" />
            </div>
            <Skeleton className="h-6 w-11 rounded-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-64" />
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 px-6 pb-6 md:grid-cols-2">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-10 w-full" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    )

  return (
    <div className="space-y-5">
      {topbar}

      <Card>
        <CardContent className="flex flex-wrap items-start justify-between gap-4 px-6 py-5">
          <div className="max-w-2xl">
            <div className="flex items-center gap-1.5">
              <p className="font-medium">Usar venda rápida</p>
              <InfoHint title="Venda rápida">
                <p>Ligada, a venda rápida aparece no menu de Vendas.</p>
                <p>
                  O vendedor não passa pelo cadastro do orçamento: cai direto na
                  escolha do item. Serve para a venda pequena de balcão: uma
                  cópia, um par de impressões.
                </p>
              </InfoHint>
            </div>
          </div>
          <PermissionGate permissions={['sales_settings:series:edit']}>
            <Switch
              checked={enabled}
              onCheckedChange={setEnabled}
              aria-label="Usar venda rápida"
            />
          </PermissionGate>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-1.5">
            <CardTitle>O que o sistema preenche sozinho</CardTitle>
            <InfoHint title="O que o sistema preenche sozinho">
              <p>
                São os campos do modal de novo orçamento. Definidos aqui uma
                vez, eles deixam de ser perguntados a cada venda.
              </p>
            </InfoHint>
          </div>
        </CardHeader>
        <CardContent className="px-6 pb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <AsyncSelectBasic
                route="/client"
                width="w-full"
                value={client}
                onChange={(value) => {
                  setClient(value)
                  // O responsável era contato do cliente anterior
                  setResponsibleId('none')
                }}
                minChars={1}
                label="Cliente padrão"
                placeholder="Busque o cliente da venda de balcão"
              />
              <div className="flex items-center gap-1.5 text-xs text-gray">
                Sobre o cliente padrão
                <InfoHint title="Cliente padrão">
                  <p>
                    Toda venda rápida nasce neste cliente. Costuma ser a própria
                    empresa ou um cliente genérico, como &quot;Consumidor&quot;:
                    crie uma vez em Cadastros e escolha aqui.
                  </p>
                  <p>
                    Se a venda precisar de nota ou de parcelamento, o vendedor
                    troca o cliente na própria venda.
                  </p>
                </InfoHint>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="quick-description"
                className="text-sm font-medium"
              >
                Descrição do serviço
              </label>
              <Input
                id="quick-description"
                value={description}
                placeholder="Deixe vazio para os itens descreverem a venda"
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>

            <SelectBasic
              name="series"
              label="Série"
              value={seriesId}
              onChange={setSeriesId}
              options={options?.series || []}
            />

            <SelectBasic
              name="serviceType"
              label="Atendimento"
              value={serviceTypeId}
              onChange={setServiceTypeId}
              options={options?.serviceTypes || []}
            />

            <div className="space-y-1.5">
              <p className="text-sm font-medium">Vendedor</p>
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-600">
                Sempre o usuário que está usando o sistema
              </div>
            </div>

            <SelectBasic
              name="responsible"
              label="Responsável"
              value={responsibleId}
              onChange={setResponsibleId}
              options={options?.users || []}
            />
          </div>
        </CardContent>
        <CardFooter className="justify-between flex-wrap gap-3">
          <div className="flex items-center gap-1.5 text-xs text-gray">
            Sobre a venda rápida
            <InfoHint title="O que é a venda rápida">
              <p>
                A venda rápida é um orçamento comum, marcado como rápido: segue
                o mesmo caminho de aprovação, ordem de serviço e financeiro.
              </p>
            </InfoHint>
          </div>
          <PermissionGate permissions={['sales_settings:series:edit']}>
            <Button isLoading={isPending} onClick={() => save()}>
              Salvar
            </Button>
          </PermissionGate>
        </CardFooter>
      </Card>

      {/* O caminho do recebimento (cobrar na hora ou enviar ao caixa) saiu
          daqui em 26/10/2026: é da série de venda, pelo tipo "Faturar na
          frente de caixa" (VR-5). Fica só o sinal (FC-17) */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-1.5">
            <CardTitle>Sinal na retirada</CardTitle>
            <InfoHint title="Sinal na retirada">
              <p>
                Vale para a venda enviada à frente de caixa, quando o cliente
                paga agora e busca depois. Onde a venda é recebida é definido
                pela série de venda, em Configurações › Vendas › Séries de
                venda.
              </p>
            </InfoHint>
          </div>
        </CardHeader>
        <CardContent className="px-6 pb-6 space-y-4">
          <div className="space-y-4 rounded-lg border border-gray-200 p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="max-w-2xl">
                <div className="flex items-center gap-1.5">
                  <p className="font-medium">Entrada obrigatória (sinal)</p>
                  <InfoHint title="Entrada obrigatória (sinal)">
                    <p>
                      Quando o cliente deixa o trabalho para buscar depois, o
                      caixa só libera com a entrada mínima paga. O restante é
                      cobrado na retirada. Quem tem permissão pode dispensar o
                      sinal caso a caso.
                    </p>
                  </InfoHint>
                </div>
              </div>
              <PermissionGate permissions={['sales_settings:series:edit']}>
                <Switch
                  checked={downPaymentRequired}
                  onCheckedChange={setDownPaymentRequired}
                  aria-label="Entrada obrigatória"
                />
              </PermissionGate>
            </div>
            {downPaymentRequired && (
              <div className="w-full max-w-[200px] space-y-1.5">
                <label
                  htmlFor="quick-down-payment"
                  className="text-sm font-medium"
                >
                  Percentual do sinal
                </label>
                <Input
                  id="quick-down-payment"
                  type="number"
                  min={1}
                  max={100}
                  step="1"
                  endAdornment={<span className="text-sm">%</span>}
                  value={downPaymentPercent}
                  onChange={(event) =>
                    setDownPaymentPercent(Number(event.target.value) || 0)
                  }
                />
              </div>
            )}
          </div>
        </CardContent>
        <CardFooter className="justify-end">
          <PermissionGate permissions={['sales_settings:series:edit']}>
            <Button isLoading={isPending} onClick={() => save()}>
              Salvar
            </Button>
          </PermissionGate>
        </CardFooter>
      </Card>
    </div>
  )
}

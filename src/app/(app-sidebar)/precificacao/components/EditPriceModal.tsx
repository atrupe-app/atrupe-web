'use client'

// O modal de precificação do recurso (PR-2, PR-4), no desenho do Figma
// "Editar precificação": preço variável (informa o lucro, calcula o preço)
// ou preço fixo (informa o preço, calcula o lucro); o resumo decompõe o preço
// em custo, tributação, custo financeiro, comissão e lucro, em % e em R$; a
// estimativa do mês multiplica custo e preço pela média de venda. Não mostra
// "markup" (DC-13). Alinhado ao design.md em 03/10/2026.
//
// A conta daqui é só simulação: quem calcula e grava é a API. Mão de obra e
// máquinas gravam em /pricing/item; material e produto gravam no próprio
// cadastro, por `onSave`.

// React / Next
import { useEffect, useRef, useState } from 'react'

// UI
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogDescription,
} from '@/components/ui/dialog'

// Types
import type { PriceRule, PricingGroup, PricingItem } from '../types'
import { chargesOf, marginPercentOf, priceFormOf } from '../price'

// Components
import { PriceBoard } from './PriceBoard'

// Actions
import { updateItemPrice, getPricingParameters } from '@/actions/pricing'

// Hooks / Store / Consts
import { ProductPriceTiers } from '@/app/(app-sidebar)/configuracoes/produtos/components/ProductPriceTiers'

// Third-party
import { toast } from 'sonner'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

// Icons
import { IconCircleCheck } from '@tabler/icons-react'
import { cn } from '@/lib/utils'

export type PriceEditHandle = {
  dirty: boolean
  save: () => Promise<boolean>
}

interface Props {
  // Desenha o quadro dentro da tela, sem a janela (a seção Precificação do
  // patrimônio)
  inline?: boolean
  // O volume do mês já conhecido (a carga de produção da configuração): a
  // estimativa do mês abre preenchida
  initialVolume?: number
  // Dentro de outra tela que tem o Salvar dela (o patrimônio): o quadro não
  // mostra botão próprio e entrega o que mudou e como gravar
  onInlineHandle?: (handle: PriceEditHandle | null) => void
  // Onde desenhar a "Estimativa do mês", quando a tela em volta a quer
  // noutro lugar
  estimateSlot?: HTMLElement | null
  group: PricingGroup
  item?: PricingItem
  open: boolean
  onOpenChange: () => void
  // Quem grava o preço, quando não é a rota da Precificação (mão de obra e
  // máquinas): o material e o produto gravam no cadastro. Devolve
  // { success, message }. No preço variável vai também o lucro informado, em
  // décimos de ponto (300 = 30,0 %): o servidor refaz a conta com ele
  onSave?: (values: {
    rule: PriceRule
    price: number
    desiredMargin?: number
  }) => Promise<{ success: boolean; message: string }>
  // No produto, a tabela por faixa de quantidade (FQ-1) fica aqui, junto do
  // preço (orientação do time, 03/10/2026)
  priceTiers?: { productId: string; unitKind: string }
  // Dentro de um quadro que já tem a moldura dele (o produto e o processo):
  // sem a borda própria, e com as colunas pela largura do lugar
  bare?: boolean
}

export function EditPriceModal({
  group,
  item,
  open,
  onOpenChange,
  onSave,
  priceTiers,
  inline,
  initialVolume,
  onInlineHandle,
  estimateSlot,
  bare,
}: Props) {
  const queryClient = useQueryClient()
  const [rule, setRule] = useState<PriceRule>('VARIABLE')
  // Em texto, para a pessoa digitar com vírgula
  const [price, setPrice] = useState('')
  const [profit, setProfit] = useState('')
  const [volume, setVolume] = useState('')
  // O que o quadro abriu mostrando, para saber se a pessoa mudou algo; e o
  // "usar o preço sugerido" do item que ainda não tem preço
  const initial = useRef({
    rule: 'VARIABLE' as PriceRule,
    price: '',
    profit: '',
  })
  const [accepted, setAccepted] = useState(false)

  // Só os parâmetros (a rota aceita também quem edita produto), e só com o
  // modal aberto: fechado, ele continua montado nas listas
  const { data: parametersData, isLoading: isLoadingParameters } = useQuery({
    staleTime: Infinity,
    enabled: open,
    queryKey: ['pricing-parameters'],
    queryFn: () => getPricingParameters(),
  })
  const parameters = parametersData?.data || undefined
  const parametersError =
    parametersData && !parametersData.success ? parametersData.message : ''

  // A leitura que falhou não fica guardada: quando este modal fecha, ela sai
  // do cache, e a próxima abertura tenta de novo. Só no fechamento do
  // próprio modal: a tela de materiais monta dois, e o que está fechado não
  // pode apagar a leitura do que está aberto
  const wasOpen = useRef(false)
  useEffect(() => {
    if (wasOpen.current && !open && parametersError) {
      queryClient.resetQueries({ queryKey: ['pricing-parameters'] })
    }
    wasOpen.current = open
  }, [open, parametersError, queryClient])

  const cost = item?.cost ?? null
  // Encargos em décimos de ponto: tributação + custo financeiro + comissão
  // (PR-4)
  const chargesTenths = chargesOf(parameters)

  // Ao abrir: a regra e o preço do item; o lucro é o gravado no preço
  // variável, senão o que o preço praticado deixa, ou a margem desejada da
  // empresa quando ainda não há preço
  useEffect(() => {
    // Espera os parâmetros: sem eles o lucro sairia errado e seria trocado
    // depois, por cima do que a pessoa já tivesse digitado
    if (!item || !open || isLoadingParameters) return
    // Sem preço ainda, abre no variável: já mostra o preço sugerido pela
    // margem da empresa, em vez de um formulário vazio
    setRule(item.price ? item.rule : 'VARIABLE')
    setPrice(item.price ? (item.price / 100).toFixed(2) : '')
    const currentProfit =
      item.rule === 'VARIABLE' && typeof item.profit === 'number'
        ? item.profit / 10
        : item.price && item.cost !== null
          ? marginPercentOf(item.price, item.cost, chargesTenths)
          : parameters
            ? parameters.desiredMargin / 10
            : 0
    setProfit(currentProfit.toFixed(1))
    initial.current = {
      rule: item.price ? item.rule : 'VARIABLE',
      price: item.price ? (item.price / 100).toFixed(2) : '',
      profit: currentProfit.toFixed(1),
    }
    setAccepted(false)
    setVolume(initialVolume ? String(initialVolume) : '')
  }, [
    item,
    open,
    chargesTenths,
    parameters,
    isLoadingParameters,
    initialVolume,
  ])

  // A mesma conta do quadro, para saber o que gravar
  const result = priceFormOf({ rule, price, margin: profit }, cost, parameters)
  const effectivePrice = result.price
  const profitTenths = result.marginTenths

  // A rota da Precificação só grava com custo ("Este item ainda não tem
  // custo calculado."); no cadastro quem decide é o `onSave`
  const needsCost = !onSave && cost === null
  const variableProblem = result.problem

  const invalidate = (...keys: string[]) =>
    keys.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }))

  const { mutate, mutateAsync, isPending } = useMutation({
    mutationFn: () =>
      onSave
        ? onSave({
            rule,
            price: effectivePrice || 0,
            ...(rule === 'VARIABLE' ? { desiredMargin: profitTenths } : {}),
          })
        : updateItemPrice({
            group,
            id: item?.id || '',
            rule,
            price: effectivePrice || 0,
            // No variável quem manda é o lucro; o preço vai para conferência
            ...(rule === 'VARIABLE' ? { profit: profitTenths } : {}),
          }),
    onSuccess: (response) => {
      if (!response.success) {
        // "O preço mudou; abra o item de novo": o custo ou os parâmetros
        // desta tela ficaram velhos. Relê os dois para a próxima abertura
        invalidate('pricing-parameters', 'pricing-items', 'pricing-summary')
        return toast.error(response.message || 'Erro ao salvar o preço')
      }
      toast.success('Preço salvo')
      invalidate('pricing-items', 'pricing-summary')
      // O preço é gravado no cadastro (DC-6): a hora do setor aparece na mão
      // de obra da base de custos, e o da configuração, no detalhe do bem
      if (group === 'labor') invalidate('labor-sectors')
      if (group === 'machines') invalidate('asset', 'asset-groups')
      onOpenChange()
    },
    onError: () => toast.error('Erro ao salvar o preço'),
  })

  const body = (
    <>
      {/* Sem os parâmetros a simulação segue sem encargos, como era antes
              de eles existirem: quem confere o preço é o servidor, ao salvar */}
      {parametersError && (
        <p className="mb-5 rounded-lg border border-warning-200 bg-warning-50 p-3 text-sm text-warning-800">
          {`Não foi possível ler os parâmetros da precificação (${parametersError}). A simulação abaixo está sem os encargos; o preço é conferido ao salvar.`}
        </p>
      )}
      {isLoadingParameters && (
        <Skeleton className="h-[320px] w-full rounded-lg" />
      )}
      {!isLoadingParameters && (
        <PriceBoard
          form={{ rule, price, margin: profit }}
          onChange={(form) => {
            setRule(form.rule)
            setPrice(form.price)
            setProfit(form.margin)
          }}
          cost={cost}
          parameters={parameters}
          // Dentro de outra tela o setor já está no cadastro: não repete
          // (Maicol, 24/12/2026)
          sector={inline ? undefined : item?.sector || '-'}
          unit={item?.unit || ''}
          volume={volume}
          onVolumeChange={setVolume}
          needsCost={needsCost}
          estimateSlot={estimateSlot}
          fit={bare}
        />
      )}
      {priceTiers && (
        <div className="mt-6 border-t border-gray-100 pt-5">
          <ProductPriceTiers
            productId={priceTiers.productId}
            unitKind={priceTiers.unitKind}
            basePriceCents={effectivePrice || 0}
          />
        </div>
      )}
    </>
  )
  const canSave =
    !isLoadingParameters &&
    !!effectivePrice &&
    !needsCost &&
    !variableProblem &&
    !(rule === 'VARIABLE' && cost === null)
  const dirty =
    accepted ||
    rule !== initial.current.rule ||
    (rule === 'VARIABLE'
      ? profit !== initial.current.profit
      : price !== initial.current.price)
  useEffect(() => {
    if (!onInlineHandle) return
    onInlineHandle({
      dirty: dirty && canSave,
      save: async () => {
        try {
          const response = await mutateAsync()
          return !!response.success
        } catch {
          return false
        }
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onInlineHandle, dirty, canSave, rule, price, profit])
  useEffect(() => () => onInlineHandle?.(null), [onInlineHandle])

  const saveButton = (
    <Button
      type="button"
      RightIcon={IconCircleCheck}
      isLoading={isPending}
      disabled={
        isLoadingParameters ||
        !effectivePrice ||
        needsCost ||
        !!variableProblem ||
        (rule === 'VARIABLE' && cost === null)
      }
      onClick={() => mutate()}
    >
      Salvar
    </Button>
  )

  // Dentro de outra tela (a seção Precificação do patrimônio, 24/12/2026): o
  // mesmo quadro, sem a janela em volta
  if (inline) {
    return (
      <div
        className={cn(!bare && 'rounded-lg border border-gray-200 bg-white')}
      >
        <div className={cn(!bare && 'p-5')}>{body}</div>
        {onInlineHandle ? (
          // O preço é gravado pelo Salvar da tela em volta. O item ainda sem
          // preço mostra a sugestão: só grava se a pessoa aceitar ou mexer
          item?.price === null &&
          canSave && (
            <div
              className={cn(
                'flex flex-wrap items-center justify-end gap-3 border-t border-gray-100 py-3',
                bare ? 'mt-5' : 'px-5',
              )}
            >
              <p className="text-sm text-gray">
                {dirty
                  ? 'Este preço será gravado ao salvar.'
                  : 'Ainda sem preço gravado: o valor acima é a sugestão.'}
              </p>
              {!dirty && (
                <Button
                  size="sm"
                  type="button"
                  variant="outline"
                  onClick={() => setAccepted(true)}
                >
                  Usar o preço sugerido
                </Button>
              )}
            </div>
          )
        ) : (
          <div className="flex justify-end border-t border-gray-100 px-5 py-3">
            {saveButton}
          </div>
        )}
      </div>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[960px]">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <div>
              <DialogTitle>Editar precificação</DialogTitle>
              <DialogDescription>
                {item?.name}
                {item?.code ? ` · ${item.code}` : ''}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <DialogBody>{body}</DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="neutralOutline">
              Cancelar
            </Button>
          </DialogClose>
          {saveButton}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

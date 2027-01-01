'use client'

import { HelpButton } from '@/components/common/HelpButton'
import { useSearchParams } from 'next/navigation'
import { useRouter } from '@/hooks/useRouter'
import { useRascunhoAvulso } from '@/components/common/fiscal/useRascunhoAvulso'
import { useState, useEffect, useCallback } from 'react'

// Hooks
import { useAlertDialog } from '@/store/useAlertDialog'

// UI
import { toast } from 'sonner'
import {
  Accordion,
  AccordionItem,
  AccordionContent,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Skeleton } from '@/components/ui/skeleton'
import { TooltipProvider } from '@/components/ui/tooltip'
import { FeaturedIcon } from '@/components/ui/featured-icon'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'

import { cn } from '@/lib/utils'

// Components - reuse from order-based form
import { InvoiceRecipientSection } from '../../../[orderId]/components/InvoiceRecipientSection'
import { InvoiceRecipientEditDialog } from '../../../[orderId]/components/InvoiceRecipientEditDialog'
import { InvoiceItems } from '../../../[orderId]/components/InvoiceItems'
import { InvoicePayment } from '../../../[orderId]/components/InvoicePayment'
import { InvoiceTransport } from '../../../[orderId]/components/InvoiceTransport'
import { InvoiceTotalsSection } from '../../../[orderId]/components/InvoiceTotalsSection'
import { InvoiceDownloadAuth } from '../../../[orderId]/components/InvoiceDownloadAuth'
import { InvoiceEmissionConfigSection } from '../../../components/InvoiceEmissionConfigSection'
import {
  InvoiceDeliveryAddressSection,
  type ClientAddressItem,
} from '../../../[orderId]/components/InvoiceDeliveryAddressSection'

// Standalone-specific components
import {
  ClientSelect,
  clientToNfeRecipient,
  getConsumidorFinalFromClient,
} from '../../components/ClientSelect'
import {
  getCountryNameByBacen,
  getBacenCodeByName,
} from '@/consts/country-codes'

// Icons
import {
  IconMessage,
  IconAlertTriangle,
  IconAlertTriangleFilled,
  IconArrowLeft,
  IconX,
  IconSend,
  IconFileTypePdf,
  IconBan,
  IconFilePlus,
  IconEdit,
} from '@tabler/icons-react'
import { ICON_SIZE } from '@/components/ui/icon'

// Actions
import { createItemNew, getItem } from '@/actions/_cruds'
import { totaisDosItensNaNota } from '@/lib/nota-fiscal-valores'

// Components - shared
import { CustomButton } from '@/components/common/CustomButton'
import { NfePreviewDialog } from '@/components/common/fiscal/preview/NfePreviewDialog'
import type { NfePreview } from '@/types/fiscal/nfe-preview'
import { Badge } from '@/components/ui/badge'

// Types
import type {
  NfePrepareResponse,
  NfePrepareItem,
  NfePrepareDestinatario,
  NfePrepareEntrega,
} from '@/types/fiscal/nfe-prepare'
import type { ClientData } from '../../components/ClientSelect'

/**
 * Busca o endereço principal do cliente. Necessário porque GET /client não
 * traz os endereços — o ClientSelect entrega o cliente sem endereço.
 */
async function fetchPrimaryClientAddress(
  clientId: string,
): Promise<ClientAddressItem | null> {
  try {
    const result = await getItem({ route: `/address/client/${clientId}` })
    const addresses = result?.data as ClientAddressItem[] | undefined
    return addresses?.[0] || null
  } catch {
    // Endereço é opcional aqui — segue com o que veio do ClientSelect
    return null
  }
}

export function StandaloneNfeForm() {
  const alertDialog = useAlertDialog()
  const [isLoading, setIsLoading] = useState(true)
  const [isEmitting, setIsEmitting] = useState(false)
  const [isPreviewing, setIsPreviewing] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previa, setPrevia] = useState<NfePreview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<NfePrepareResponse | null>(null)
  const [selectedClient, setSelectedClient] = useState<ClientData | null>(null)
  const [isRecipientEditOpen, setIsRecipientEditOpen] = useState(false)

  /**
   * Rascunho: a tela não gravava nada e sair dela perdia tudo. Aqui o estado
   * editável mora quase todo em `data` — é a nota preparada, que a tela vai
   * alterando —, então o retrato é ele mais o cliente escolhido.
   *
   * O modo (devolução, complementar, reemissão) fica de fora: vem da URL e é
   * ela que manda ao retomar.
   */
  const montarEstadoDaTela = useCallback(
    () => ({ data, selectedClient }),
    [data, selectedClient],
  )

  const { estadoRetomado, salvoEm, descartar } = useRascunhoAvulso({
    docType: 'NFE',
    montarEstado: montarEstadoDaTela,
    descricao: data?.destinatario?.razaoSocial || undefined,
    total: data?.items?.reduce(
      (soma, item) => soma + item.quantity * item.unitValue,
      0,
    ),
    temConteudo: !isLoading && !!data,
  })

  useEffect(() => {
    if (!estadoRetomado?.data) return
    setData(estadoRetomado.data)
    setSelectedClient(estadoRetomado.selectedClient ?? null)
  }, [estadoRetomado])

  const router = useRouter()
  const searchParams = useSearchParams()
  const devolutionOf = searchParams.get('devolutionOf')
  const complementaryOf = searchParams.get('complementaryOf')
  const reissueOf = searchParams.get('reissueOf')
  const defaultFinality = searchParams.get('defaultFinality')
  const isDevolution = !!devolutionOf || defaultFinality === '4'
  const isComplementary = !!complementaryOf || defaultFinality === '2'
  const isReissue = !!reissueOf

  // Fetch emitter defaults on mount
  const fetchData = useCallback(
    async (clientId?: string) => {
      setIsLoading(true)
      setError(null)

      try {
        let route: string
        if (devolutionOf) {
          route = `/fiscal/nfe/${devolutionOf}/prepare-devolution`
        } else if (complementaryOf) {
          route = `/fiscal/nfe/${complementaryOf}/prepare-complementary`
        } else if (reissueOf) {
          route = `/fiscal/nfe/${reissueOf}/prepare-reissue`
        } else if (clientId) {
          route = `/fiscal/nfe/prepare-standalone?clientId=${clientId}`
        } else {
          route = '/fiscal/nfe/prepare-standalone'
        }

        const result = await getItem({ route })

        if (!result.success) {
          throw new Error(result.message || 'Erro ao carregar dados da NF-e')
        }

        const preparedData: NfePrepareResponse = {
          ...result.data,
          emissao: {
            ...result.data.emissao,
            finalidade: defaultFinality
              ? Number(defaultFinality)
              : result.data.emissao.finalidade,
            ...(defaultFinality === '4' ? { tipo: 0 } : {}),
          },
          // O backend devolve o país como código BACEN (ou como nome, quando vem do XML
          // de uma NF-e já emitida). O formulário trabalha sempre com o nome — normaliza aqui.
          ...(result.data.destinatario
            ? {
                destinatario: {
                  ...result.data.destinatario,
                  pais: getCountryNameByBacen(result.data.destinatario.pais),
                },
              }
            : {}),
          volumes: result.data.volumes || [],
          duplicatas: result.data.duplicatas || [],
          autXml: result.data.autXml || [],
        }

        setData(preparedData)

        if (preparedData.destinatario) {
          const countryFriendlyName = preparedData.destinatario.pais

          if (
            preparedData.destinatario.cnpjCpf ||
            preparedData.destinatario.idEstrangeiro
          ) {
            setSelectedClient({
              id: preparedData.clientId || '',
              name: preparedData.destinatario.razaoSocial,
              cnpjCpf: preparedData.destinatario.cnpjCpf,
              email: preparedData.destinatario.email,
              phone: preparedData.destinatario.telefone,
              address: preparedData.destinatario.endereco,
              addressNumber: preparedData.destinatario.numero,
              complement: preparedData.destinatario.complemento,
              neighborhood: preparedData.destinatario.bairro,
              city: preparedData.destinatario.cidade,
              state: preparedData.destinatario.estado,
              cep: preparedData.destinatario.cep,
              ie: preparedData.destinatario.ie,
              indicadorIE: preparedData.destinatario.indIEDest,
              country: countryFriendlyName,
              idEstrangeiro: preparedData.destinatario.idEstrangeiro,
            })
          } else {
            setSelectedClient(null)
          }
        } else {
          setSelectedClient(null)
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Não deu para carregar. Tente de novo.'
        setError(message)
        toast.error(message)
      } finally {
        setIsLoading(false)
      }
    },
    [devolutionOf, complementaryOf, reissueOf, defaultFinality],
  )

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Handle client selection
  const handleClientSelect = useCallback(
    async (client: ClientData | null) => {
      setSelectedClient(client)

      if (!client) {
        // Clear recipient — re-fetch without clientId
        fetchData()
        return
      }

      // GET /client não retorna endereços, então o ClientSelect entrega o
      // cliente sem endereço; completamos com o primeiro endereço cadastrado.
      let resolvedClient = client
      if (!client.address) {
        const primaryAddress = await fetchPrimaryClientAddress(client.id)
        if (primaryAddress) {
          resolvedClient = {
            ...client,
            address: primaryAddress.street,
            addressNumber: primaryAddress.number,
            complement: primaryAddress.complement,
            neighborhood: primaryAddress.neighborhood,
            city: primaryAddress.city,
            state: primaryAddress.state,
            cep: primaryAddress.zipcode,
          }
          setSelectedClient(resolvedClient)
        }
      }

      // Use clientToNfeRecipient to map client data directly into destinatario
      if (data) {
        const recipient = clientToNfeRecipient(resolvedClient)
        const countryFriendlyName = resolvedClient.country || 'Brasil'
        const updatedDestinatario: NfePrepareDestinatario = {
          razaoSocial: recipient.destNome,
          cnpjCpf: recipient.destCnpjCpf,
          ie: recipient.destIe,
          indIEDest: resolvedClient.indicadorIE ?? 9,
          email: recipient.destEmail,
          telefone: resolvedClient.phone || '',
          cep: recipient.destCep,
          estado: recipient.destUf,
          cidade: recipient.destMunicipio,
          bairro: recipient.destBairro,
          endereco: recipient.destEndereco,
          numero: recipient.destNumero,
          complemento: recipient.destComplemento,
          pais: countryFriendlyName,
          idEstrangeiro: recipient.destIdEstrangeiro,
        }

        setData({
          ...data,
          destinatario: updatedDestinatario,
          clientId: resolvedClient.id,
          emissao: {
            ...data.emissao,
            consumidorFinal: getConsumidorFinalFromClient(resolvedClient),
          },
        })
      }
    },
    [data, fetchData],
  )

  // Recalculate totais from current items whenever data changes
  const computedTotais = data
    ? (() => {
        const productItems = data.items.filter((item) => !item.isService)
        // Itens arredondados como vão ao XML: a soma crua podia diferir um
        // centavo do vNF.
        const { valorProdutos, valorDesconto } =
          totaisDosItensNaNota(productItems)
        const valorFrete = productItems.reduce(
          (sum, item) => sum + item.freight,
          0,
        )
        const valorSeguro = productItems.reduce(
          (sum, item) => sum + item.insurance,
          0,
        )
        const valorNota =
          valorProdutos - valorDesconto + valorFrete + valorSeguro
        return {
          ...data.totais,
          valorProdutos: Number(valorProdutos.toFixed(2)),
          valorDesconto: Number(valorDesconto.toFixed(2)),
          valorFrete: Number(valorFrete.toFixed(2)),
          valorSeguro: Number(valorSeguro.toFixed(2)),
          valorNota: Number(valorNota.toFixed(2)),
        }
      })()
    : null

  // Handle add product from ProductSelector
  const handleAddProduct = (item: NfePrepareItem) => {
    if (!data) return

    setData({
      ...data,
      items: [...data.items, item],
    })
    toast.success(`Produto "${item.description}" adicionado`)
  }

  // Handle remove item
  const handleRemoveItem = (itemNumber: number) => {
    if (!data) return

    const newItems = data.items
      .filter((item) => item.itemNumber !== itemNumber)
      .map((item, idx) => ({
        ...item,
        itemNumber: idx + 1,
      }))

    setData({
      ...data,
      items: newItems,
    })
  }

  // Handle recipient update
  const handleRecipientSave = (
    updatedDestinatario: NfePrepareResponse['destinatario'],
    _options?: { updateClient: boolean },
  ) => {
    if (!data) return

    setData({ ...data, destinatario: updatedDestinatario })
    toast.success('Destinatário atualizado')
  }

  // Handlers for Delivery Address (Local de Entrega)
  const handleEntregaToggle = (enabled: boolean) => {
    if (!data) return
    if (enabled) {
      const defaultEntrega = data.clientAddresses?.[0]
        ? {
            cnpjCpf: data.destinatario.cnpjCpf,
            endereco: data.clientAddresses[0].street || '',
            numero: data.clientAddresses[0].number || 'S/N',
            complemento: data.clientAddresses[0].complement || '',
            bairro: data.clientAddresses[0].neighborhood || '',
            cidade: data.clientAddresses[0].city || '',
            estado: data.clientAddresses[0].state || '',
            cep: data.clientAddresses[0].zipcode || '',
          }
        : {
            cnpjCpf: data.destinatario.cnpjCpf,
            endereco: '',
            numero: 'S/N',
            complemento: '',
            bairro: '',
            cidade: '',
            estado: '',
            cep: '',
          }
      setData({
        ...data,
        entrega: defaultEntrega,
        selectedAddressId: data.clientAddresses?.[0]?.id || null,
      })
      toast.success('Local de entrega habilitado')
    } else {
      setData({
        ...data,
        entrega: null,
        selectedAddressId: null,
      })
      toast.info('Local de entrega desabilitado')
    }
  }

  const handleEntregaAddressSelect = (address: ClientAddressItem | null) => {
    if (!data) return
    if (!address) {
      setData({
        ...data,
        selectedAddressId: null,
        entrega: {
          cnpjCpf: data.destinatario.cnpjCpf,
          endereco: '',
          numero: 'S/N',
          complemento: '',
          bairro: '',
          cidade: '',
          estado: '',
          cep: '',
        },
      })
      return
    }
    setData({
      ...data,
      selectedAddressId: address.id,
      entrega: {
        cnpjCpf: data.destinatario.cnpjCpf,
        endereco: address.street || '',
        numero: address.number || 'S/N',
        complemento: address.complement || '',
        bairro: address.neighborhood || '',
        cidade: address.city || '',
        estado: address.state || '',
        cep: address.zipcode || '',
      },
    })
    toast.success(
      `Local de entrega alterado para "${address.label || 'Principal'}"`,
    )
  }

  const handleEntregaChange = (updatedEntrega: NfePrepareEntrega) => {
    if (!data) return
    setData({
      ...data,
      entrega: updatedEntrega,
    })
  }

  /** Pré-checagens comuns a emitir e pré-visualizar. */
  const validarAntesDeEnviar = (): { referencedKey: string } | null => {
    if (!data) return null

    const referencedKey = (data.emissao.nfeReferenciada || '').replace(
      /\D/g,
      '',
    )
    if (referencedKey.length > 0 && referencedKey.length !== 44) {
      toast.error('A NF-e referenciada deve conter uma chave com 44 digitos.')
      return null
    }

    if (data.items.length === 0) {
      toast.error('Adicione pelo menos um item antes de emitir a NF-e.')
      return null
    }

    const invalidItems = data.items.filter((item) => item.needsConfiguration)
    if (invalidItems.length > 0) {
      const itemNames = invalidItems.map((i) => i.description).join(', ')
      toast.error(
        `Existem produtos que precisam de configuração fiscal: ${itemNames}`,
      )
      return null
    }

    const dest = data.destinatario
    const isForeign =
      dest.pais && dest.pais !== 'Brasil' && dest.pais !== '1058'
    if (
      !dest.endereco ||
      !dest.numero ||
      (!isForeign &&
        (!dest.bairro || !dest.cep || !dest.cidade || !dest.estado)) ||
      (isForeign && (!dest.cidade || !dest.estado))
    ) {
      toast.error(
        'O destinatário selecionado não possui um endereço completo cadastrado. Edite os dados do destinatário antes de emitir.',
      )
      return null
    }

    return { referencedKey }
  }

  /**
   * Corpo da emissão. A pré-visualização manda EXATAMENTE este objeto, para o
   * que o usuário confere ser o que será transmitido.
   */
  const montarPayload = (referencedKey: string) => {
    if (!data) return null
    return {
      operationNature: data.emissao.operationNature,
      tipo: data.emissao.tipo,
      finalidade: data.emissao.finalidade,
      consumidorFinal: data.emissao.consumidorFinal,
      presencaConsumidor: data.emissao.presencaConsumidor,
      dataSaida: data.emissao.dataSaida,
      nfeReferenciada: referencedKey || null,
      // Reemissao de nota rejeitada: sem este id o backend nao tem como saber
      // que e a mesma nota e cria uma linha nova a cada tentativa.
      reissueOfNfeId: reissueOf || null,
      additionalInfo: data.informacoesComplementares,
      destCnpjCpf: data.destinatario.cnpjCpf || null,
      destNome: data.destinatario.razaoSocial,
      destIe: data.destinatario.ie,
      destEmail: data.destinatario.email,
      destEndereco: data.destinatario.endereco,
      destNumero: data.destinatario.numero,
      destComplemento: data.destinatario.complemento,
      destBairro: data.destinatario.bairro,
      destCep: data.destinatario.cep,
      destMunicipio: data.destinatario.cidade,
      destUf: data.destinatario.estado,
      destPais: getBacenCodeByName(data.destinatario.pais),
      destIndIEDest: data.destinatario.indIEDest ?? 9,
      destIdEstrangeiro: data.destinatario.idEstrangeiro || null,
      ...(data.entrega
        ? {
            entregaCnpjCpf: data.entrega.cnpjCpf || null,
            entregaEndereco: data.entrega.endereco,
            entregaNumero: data.entrega.numero,
            entregaComplemento: data.entrega.complemento || null,
            entregaBairro: data.entrega.bairro,
            entregaCep: data.entrega.cep,
            entregaMunicipio: data.entrega.cidade,
            entregaUf: data.entrega.estado,
          }
        : {}),
      items: data.items.map((item) => ({
        productId: item.productId,
        // Codigo cadastrado do produto: e ele que vira o cProd do XML e
        // aparece como "COD. PROD." no DANFE. Sem enviar, saia o UUID.
        productCode: item.productCode,
        quantity: item.quantity,
        unitValue: item.unitValue,
        discount: item.discount,
        description: item.description,
        ncm: item.ncm,
        cfop: item.cfop ? Number(item.cfop) : undefined,
        uCom: item.uCom,
        ean: item.ean,
        ceantrib: item.ceantrib,
        cstIcms: item.cstIcms,
        cstPis: item.cstPis,
        cstCofins: item.cstCofins,
        cstIpi: item.cstIpi,
        freight: item.freight,
        insurance: item.insurance,
      })),
      transportadora: data.transportadora,
      volumes: data.volumes,
      pagamento: {
        forma: data.pagamento?.forma,
        valor: data.pagamento?.valor,
      },
      duplicatas: data.duplicatas,
      autXml: data.autXml,
      modalidadeFrete: data.emissao.modalidadeFrete,
    }
  }

  const handlePreview = async () => {
    const validacao = validarAntesDeEnviar()
    if (!validacao) return

    const payload = montarPayload(validacao.referencedKey)
    if (!payload) return

    setIsPreviewing(true)
    try {
      const result = await createItemNew({
        route: '/fiscal/nfe/preview',
        data: payload,
      })

      if (!result.success) {
        throw new Error(
          result.message || 'Não foi possível gerar a pré-visualização',
        )
      }

      setPrevia(result.data as NfePreview)
      setPreviewOpen(true)
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar a pré-visualização',
      )
    } finally {
      setIsPreviewing(false)
    }
  }

  // Handle emit
  const handleEmit = async () => {
    const validacao = validarAntesDeEnviar()
    if (!validacao) return

    const payload = montarPayload(validacao.referencedKey)
    if (!payload) return

    setIsEmitting(true)

    try {
      const result = await createItemNew({
        route: '/fiscal/nfe/emit-full',
        data: payload,
      })

      if (!result.success) {
        throw new Error(result.message || 'Erro ao emitir NF-e')
      }

      setPreviewOpen(false)
      // O que virou nota não pode continuar aparecendo como em digitação.
      await descartar()
      toast.success('NF-e emitida')
      router.push('/nota-fiscal/emitir?tab=gestao')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao emitir NF-e'
      alertDialog.open({
        title: 'Erro na emissão da NF-e',
        description: message,
        Icon: IconBan,
        iconTone: 'error',
        confirmLabel: 'Entendi',
        cancelLabel: '',
        onConfirm: () => {},
      })
    } finally {
      setIsEmitting(false)
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <TooltipProvider>
        <div className="space-y-6 pb-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Skeleton className="h-8 w-8" />
              <Skeleton className="h-6 w-64" />
            </div>
          </div>
          <div className="space-y-4">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        </div>
      </TooltipProvider>
    )
  }

  // Note: We no longer show a full-page error state.
  // The ClientSelect is always visible so the user can select a client
  // even when the prepare-standalone API fails. Data-dependent sections
  // are conditionally rendered below.

  return (
    <TooltipProvider>
      <div className="space-y-6 pb-10">
        {/* Header */}
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="iconSm"
                className="text-gray-500 hover:text-gray-700"
                onClick={() => router.push('/nota-fiscal/emitir')}
                aria-label="Voltar para emissão avulsa"
              >
                <IconArrowLeft aria-hidden size={ICON_SIZE.sm} />
              </Button>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="type-page-title">
                  {isDevolution
                    ? 'NF-e de Devolução'
                    : isComplementary
                      ? 'NF-e Complementar'
                      : 'Nota Fiscal Avulsa - NF-e'}
                </h1>
                {isDevolution && (
                  <Badge variant="warningLight" className="ml-2">
                    Devolução
                  </Badge>
                )}
                {isComplementary && (
                  <Badge variant="blueLight" className="ml-2">
                    Complementar
                  </Badge>
                )}
                {!isDevolution && !isComplementary && (
                  <Badge variant="blueLight" className="ml-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
                    Em digitação
                  </Badge>
                )}
              </div>
            </div>
            <HelpButton />
          </div>

          {/* Action Bar */}
          <div className="flex justify-between items-center">
            <CustomButton
              icon={IconX}
              title="Cancelar digitação"
              iconTone="error"
              onClick={() => router.push('/nota-fiscal/emitir')}
            />
            <div className="flex items-center gap-2">
              <CustomButton
                icon={IconFileTypePdf}
                title="Pré-visualizar"
                iconTone="neutral"
                onClick={handlePreview}
                disabled={isEmitting || isPreviewing || !data}
                isLoading={isPreviewing}
              />
              <CustomButton
                icon={IconSend}
                title="Emitir NF-e"
                iconTone="brand"
                onClick={handleEmit}
                disabled={isEmitting || !data}
                isLoading={isEmitting}
              />
            </div>
          </div>

          <NfePreviewDialog
            open={previewOpen}
            onOpenChange={setPreviewOpen}
            previa={previa}
            isEmitting={isEmitting}
            onEmit={handleEmit}
          />
        </div>

        {/* Alert Area */}
        {isDevolution && data?.originalNfeNumero && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 transition-all animate-in fade-in slide-in-from-top-2">
            <p className="text-blue-800 text-sm font-medium flex items-center gap-2">
              <IconArrowLeft aria-hidden size={ICON_SIZE.sm} />
              Devolução referente à NF-e nº {data.originalNfeNumero}
              {data.originalNfeChave &&
                ` — chave: ${data.originalNfeChave.slice(0, 8)}...`}
            </p>
          </div>
        )}

        {isComplementary && data?.originalNfeNumero && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 transition-all animate-in fade-in slide-in-from-top-2">
            <p className="text-blue-800 text-sm font-medium flex items-center gap-2">
              <IconFilePlus aria-hidden size={ICON_SIZE.sm} />
              Complementar à NF-e nº {data.originalNfeNumero}
              {data.originalNfeChave &&
                ` — chave: ${data.originalNfeChave.slice(0, 8)}...`}
            </p>
            <p className="text-blue-600 text-xs mt-1">
              Adicione apenas os itens com a diferença de valor ou quantidade em
              relação à NF original.
            </p>
          </div>
        )}

        {isReissue && data?.originalNfeNumero && (
          <div className="bg-warning-50 border border-warning-200 rounded-lg p-3 transition-all animate-in fade-in slide-in-from-top-2">
            <p className="text-warning-800 text-sm font-medium flex items-center gap-2">
              <IconEdit aria-hidden size={ICON_SIZE.sm} />
              Corrigindo NF-e Rejeitada nº {data.originalNfeNumero}
            </p>
            {data.motivoRejeicao && (
              <p className="text-warning-700 text-xs mt-2 p-2 bg-white/60 border border-warning-200 rounded">
                <strong className="type-eyebrow block mb-0.5">
                  Motivo da Rejeição SEFAZ:
                </strong>
                {data.motivoRejeicao}
              </p>
            )}
          </div>
        )}

        {/* Sinal de que o rascunho está guardado: sem isso a gravação

            automática é invisível e ninguém confia nela. */}

        {salvoEm && (
          <p className="text-xs text-gray-500 text-right">
            Rascunho salvo às{' '}
            {salvoEm.toLocaleTimeString('pt-BR', {
              hour: '2-digit',

              minute: '2-digit',
            })}
          </p>
        )}

        {data?.emissao.ambiente === 'HOMOLOGACAO' && (
          <div className="bg-warning-50 border border-warning-200 rounded-lg p-3 text-center transition-all animate-in fade-in slide-in-from-top-2">
            <p className="text-warning-800 font-medium text-sm flex items-center justify-center gap-2">
              <IconAlertTriangleFilled
                aria-hidden
                size={ICON_SIZE.md}
                className="text-warning-500"
              />
              Atenção! O emissor está em ambiente de homologação, a nota emitida
              não terá valor fiscal.
            </p>
          </div>
        )}

        {/* Error banner — non-fatal, form still renders */}
        {error && (
          <Card className="border-error-200 bg-error-50">
            <CardContent className="flex items-center gap-4 py-6">
              <FeaturedIcon tone="error" Icon={IconAlertTriangle} />
              <div>
                <p className="font-semibold text-error-700">
                  Erro ao carregar dados
                </p>
                <p className="text-sm text-error-600">{error}</p>
              </div>
              <Button
                variant="neutralOutline"
                onClick={() => fetchData()}
                className="ml-auto"
              >
                Tentar novamente
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Form Sections */}
        <div className="space-y-6">
          {/* Client Selection — always visible */}
          <Card className="border-none shadow-sm overflow-hidden">
            <CardContent className="p-6">
              <ClientSelect
                onSelect={handleClientSelect}
                selectedClient={selectedClient}
                label="Cliente / Destinatário"
                placeholder="Selecione o destinatário da NF-e..."
              />
            </CardContent>
          </Card>

          {/* Data-dependent sections — only rendered when prepare data is available */}
          {data && (
            <>
              {/* Emission Config */}
              <InvoiceEmissionConfigSection data={data} onUpdate={setData} />

              {/* Recipient */}
              <InvoiceRecipientSection
                destinatario={data.destinatario}
                onEditClick={() => setIsRecipientEditOpen(true)}
              />

              <InvoiceDeliveryAddressSection
                entrega={data.entrega || null}
                clientId={data.clientId}
                selectedAddressId={data.selectedAddressId}
                pais={data.destinatario.pais}
                destinatarioAddress={data.destinatario}
                onEntregaToggle={handleEntregaToggle}
                onAddressSelect={handleEntregaAddressSelect}
                onEntregaChange={handleEntregaChange}
              />

              {/* Items */}
              <InvoiceItems
                data={data}
                onUpdate={setData}
                onAddProduct={handleAddProduct}
                onRemoveItem={handleRemoveItem}
              />

              {/* Transport */}
              <InvoiceTransport data={data} onUpdate={setData} />

              {/* Payment */}
              <InvoicePayment
                data={data}
                onUpdate={setData}
                computedValorNota={
                  computedTotais?.valorNota ?? data.totais?.valorNota ?? 0
                }
              />

              {/* Download Auth */}
              <InvoiceDownloadAuth data={data} onUpdate={setData} />

              {/* Info Complementar */}
              <Card className="border-none shadow-sm overflow-hidden">
                <Accordion type="single" collapsible>
                  <AccordionItem value="info" className="p-0 m-0 border-0">
                    <CardHeader className="flex flex-row items-center justify-between py-4 bg-white border-b border-gray-100">
                      <div className="flex gap-3 items-center">
                        <FeaturedIcon tone="neutral" Icon={IconMessage} />
                        <CardTitle>Informações complementares</CardTitle>
                      </div>
                      <AccordionTrigger
                        className={cn(
                          buttonVariants({
                            variant: 'neutralLight',
                            size: 'icon',
                          }),
                          'mr-0 [&>svg]:text-gray [&>svg]:size-5',
                        )}
                      />
                    </CardHeader>
                    <AccordionContent>
                      <CardContent className="p-6">
                        <Textarea
                          value={data.informacoesComplementares}
                          onChange={(e) =>
                            setData({
                              ...data,
                              informacoesComplementares: e.target.value,
                            })
                          }
                          placeholder="Texto que aparecerá no campo de informações adicionais da NF-e (ex.: dados fiscais, condições especiais, etc.)"
                          rows={4}
                          className="resize-none text-sm text-gray-700"
                        />
                      </CardContent>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </Card>

              {/* Totals */}
              <InvoiceTotalsSection totais={computedTotais ?? data.totais} />
            </>
          )}
        </div>
      </div>

      {/* Recipient Edit Dialog */}
      {data && (
        <InvoiceRecipientEditDialog
          open={isRecipientEditOpen}
          onOpenChange={setIsRecipientEditOpen}
          destinatario={data.destinatario}
          clientId={data.clientId}
          onSave={handleRecipientSave}
        />
      )}
    </TooltipProvider>
  )
}

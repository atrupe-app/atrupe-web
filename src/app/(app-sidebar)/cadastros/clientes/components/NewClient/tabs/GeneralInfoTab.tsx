import { FormInput } from '@/components/common/form/FormInput'
import { FormSelect } from '@/components/common/form/FormSelect'
import { FormTextarea } from '@/components/common/form/FormTextarea'
import { NewClientFormType } from '../schema'
import { maskCpf, maskCnpj, isValidCpfCnpj, MaskPhoneNumber } from '@/lib/utils'
import { useFormContext } from 'react-hook-form'

import { useCategoryOptions } from '@/hooks/queries/useCategoryOptions'
import { useMemo, useCallback, useRef, useState } from 'react'
import type { MutableRefObject } from 'react'
import { useDocumentSearch } from '@/hooks/useDocumentSearch'
import { FormCheckbox } from '@/components/common/form/FormCheckbox'
import { FormDatePickerInput } from '@/components/common/form/FormDatePickerInput'
import { Button } from '@/components/ui/button'
import { IconRefresh } from '@tabler/icons-react'
import { toast } from 'sonner'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { RegularizadoMark } from '../RegularizadoMark'
import { RecipientFiscalFields } from '@/components/common/fiscal/RecipientFiscalFields'
import { SelectSellerField } from '@/components/common/form/global-inputs/SellersSelectField'

/**
 * O último documento consultado e o que a consulta preencheu (UX-2). Fica no
 * formulário, e não na aba: a aba desmonta ao trocar para outra, e o registro
 * se perderia no caminho.
 */
export type DocumentLookup = {
  document: string
  values: Record<string, string | Date>
}

/** O que a consulta pelo documento fez em cada campo (CL-3). */
type RefreshResult = { updated: string[]; same: string[]; missing: string[] }

interface Props {
  type: 'PERSON' | 'COMPANY'
  context?: 'client' | 'supplier'
  lookupRef?: MutableRefObject<DocumentLookup | null>
}

export function GeneralInfoTab({ type, context = 'client', lookupRef }: Props) {
  const { setValue, watch, getValues } = useFormContext<NewClientFormType>()
  const { searchByDocument } = useDocumentSearch()
  const { canManageClientResponsible, hasFiscalModule } = usePlanFeatures()
  const showResponsible = context === 'client' && canManageClientResponsible()
  // As marcas de "obrigatório para regularizado" são do cliente (ALT-4)
  const mark = context === 'client' ? <RegularizadoMark /> : null
  const phoneMark =
    context === 'client' ? (
      <RegularizadoMark hint="Telefone ou celular: pelo menos um dos dois, para o cliente regularizado." />
    ) : null
  // A razão social não entra na regra do regularizado, mas a NF-e e a NFS-e
  // de pessoa jurídica pedem (Lista Lite 19/11, item 9)
  const corporateNameMark =
    context === 'client' && hasFiscalModule() ? (
      <RegularizadoMark hint="Para emitir NF-e e NFS-e de pessoa jurídica. Não impede o cliente regularizado." />
    ) : null
  const fiscalMark =
    context === 'client' && hasFiscalModule() ? (
      <RegularizadoMark hint="Para emitir NF-e: a inscrição estadual quando o cliente é contribuinte do ICMS. Não impede o cliente regularizado." />
    ) : null

  const primaryCountry = watch('addresses.0.country')
  const isForeign = !!(primaryCountry && primaryCountry !== 'Brasil')

  const { data: categoryData } = useCategoryOptions(
    context === 'supplier' ? 'SUPPLIER' : 'CLIENT',
  )

  const categoryOptions = useMemo(() => categoryData || [], [categoryData])

  type FieldName = Parameters<typeof setValue>[0]

  // O último documento consultado e o que a consulta preencheu: trocar o
  // documento limpa o que veio da consulta anterior (UX-2). Vem do formulário;
  // sem ele, vale enquanto a aba estiver montada
  const ownLookup = useRef<DocumentLookup | null>(null)
  const lastLookup = lookupRef ?? ownLookup

  const handleDocumentChange = useCallback(
    async (document: string, documentType: 'CPF' | 'CNPJ') => {
      const cleanDocument = document.replace(/[.\-/]/g, '')

      // Only search when document is complete
      const isComplete =
        (documentType === 'CPF' && cleanDocument.length === 11) ||
        (documentType === 'CNPJ' && cleanDocument.length === 14)

      if (!isComplete) return

      // EC-14: documento inválido não consulta. Antes, um CPF digitado errado
      // trazia e gravava os dados de outra pessoa — o cadastro era salvo com o
      // nome de um terceiro.
      if (!isValidCpfCnpj(cleanDocument)) return

      // UX-2: com outro documento, o que a consulta anterior preencheu e o
      // usuário não mexeu sai. Sem isso, trocar o CNPJ da empresa A pelo da B
      // deixava o cadastro com o CNPJ de B e o nome e o endereço de A. O que
      // o usuário digitou ou editou fica (EC-14)
      const previous = lastLookup.current
      if (previous && previous.document !== cleanDocument) {
        for (const [field, value] of Object.entries(previous.values)) {
          const name = field as FieldName
          const current = getValues(name)
          if (value instanceof Date) {
            if (
              current instanceof Date &&
              current.getTime() === value.getTime()
            ) {
              setValue('general.birthdate', undefined)
            }
          } else if (current === value) {
            setValue(name, '' as never)
          }
        }
        lastLookup.current = null
      }

      const searchData = await searchByDocument(cleanDocument)

      if (searchData) {
        // EC-14: a consulta não apaga mais o que o usuário digitou. Só
        // preenche o que estiver vazio.
        const filled: Record<string, string | Date> = {}
        const fillIfEmpty = (field: FieldName, value?: string | null) => {
          if (!value) return
          if (getValues(field)) return

          setValue(field, value)
          filled[field] = value
        }

        fillIfEmpty('general.name', searchData.name)
        fillIfEmpty('general.phone', searchData.phone)
        fillIfEmpty('general.rg', searchData.rg)

        if (searchData.birthdate && !getValues('general.birthdate')) {
          const date = new Date(
            searchData.birthdate.split('T')[0] + 'T12:00:00',
          )
          setValue('general.birthdate', date)
          filled['general.birthdate'] = date
        }

        if (documentType === 'CNPJ') {
          fillIfEmpty('general.corporateName', searchData.corporateName)
        }

        if (searchData.address) {
          fillIfEmpty('addresses.0.street', searchData.address.street)
          fillIfEmpty('addresses.0.number', searchData.address.number)
          fillIfEmpty('addresses.0.complement', searchData.address.complement)
          fillIfEmpty('addresses.0.city', searchData.address.city)
          fillIfEmpty('addresses.0.state', searchData.address.state)
          fillIfEmpty('addresses.0.zipcode', searchData.address.zipcode)
          fillIfEmpty(
            'addresses.0.neighborhood',
            searchData.address.neighborhood,
          )
        }

        // A mesma consulta de novo soma ao que já tinha vindo dela
        const keep =
          lastLookup.current?.document === cleanDocument
            ? lastLookup.current.values
            : {}
        lastLookup.current = {
          document: cleanDocument,
          values: { ...keep, ...filled },
        }
      }
    },
    [setValue, getValues, searchByDocument, lastLookup],
  )

  const [isRefreshing, setIsRefreshing] = useState(false)
  const [refreshResult, setRefreshResult] = useState<RefreshResult | null>(null)

  const currentDocument =
    type === 'PERSON'
      ? watch('general.cpf')?.replace(/[.\-/]/g, '') || ''
      : watch('general.cnpj')?.replace(/[.\-/]/g, '') || ''

  const hasDocument =
    type === 'PERSON'
      ? currentDocument.length === 11
      : currentDocument.length === 14

  const handleRefreshOfficialData = useCallback(async () => {
    if (!hasDocument || !currentDocument) return

    setIsRefreshing(true)
    try {
      const freshData = await searchByDocument(currentDocument)
      if (!freshData) {
        toast.error('Não foi possível obter dados oficiais.')
        return
      }

      // CL-3: a consulta atualiza o que mudou, não mexe no que ela não
      // trouxe, e o resultado fica na tela, campo a campo
      const fields: [string, FieldName, string | null | undefined][] = [
        ['Nome', 'general.name', freshData.name],
        ...(type === 'COMPANY'
          ? ([
              [
                'Razão social',
                'general.corporateName',
                freshData.corporateName,
              ],
            ] as [string, FieldName, string | null | undefined][])
          : []),
        ['Telefone', 'general.phone', freshData.phone],
        ['Rua', 'addresses.0.street', freshData.address?.street],
        ['Número', 'addresses.0.number', freshData.address?.number],
        ['Bairro', 'addresses.0.neighborhood', freshData.address?.neighborhood],
        ['Cidade', 'addresses.0.city', freshData.address?.city],
        ['UF', 'addresses.0.state', freshData.address?.state],
        ['CEP', 'addresses.0.zipcode', freshData.address?.zipcode],
      ]
      const result: RefreshResult = { updated: [], same: [], missing: [] }
      for (const [label, field, value] of fields) {
        if (!value) {
          result.missing.push(label)
        } else if (value === getValues(field)) {
          result.same.push(label)
        } else {
          setValue(field, value as never, { shouldDirty: true })
          result.updated.push(label)
        }
      }
      setRefreshResult(result)
    } catch {
      toast.error('Erro ao buscar dados oficiais.')
    } finally {
      setIsRefreshing(false)
    }
  }, [
    hasDocument,
    currentDocument,
    searchByDocument,
    setValue,
    getValues,
    type,
  ])

  return (
    <div className="space-y-4">
      {hasDocument && (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="neutralOutline"
            size="sm"
            onClick={handleRefreshOfficialData}
            disabled={isRefreshing}
            isLoading={isRefreshing}
            LeftIcon={IconRefresh}
          >
            Atualizar cadastro
          </Button>
        </div>
      )}
      {refreshResult && (
        <div
          role="status"
          className="space-y-1 rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700"
        >
          <p className="font-medium text-gray-900">
            {refreshResult.updated.length
              ? 'A consulta pelo documento atualizou o cadastro. Salve para gravar.'
              : 'A consulta pelo documento não trouxe nada diferente.'}
          </p>
          {!!refreshResult.updated.length && (
            <p>Atualizado: {refreshResult.updated.join(', ')}.</p>
          )}
          {!!refreshResult.same.length && (
            <p>Já estava igual: {refreshResult.same.join(', ')}.</p>
          )}
          {!!refreshResult.missing.length && (
            <p>
              A consulta não trouxe, ficou como estava:{' '}
              {refreshResult.missing.join(', ')}.
            </p>
          )}
        </div>
      )}
      <div className="grid grid-cols-2 gap-4">
        {type === 'PERSON' && (
          <>
            <FormInput
              name="general.cpf"
              labelSuffix={mark}
              label={isForeign ? 'Identificação Estrangeiro' : 'CPF'}
              placeholder={isForeign ? 'Passaporte ou ID' : 'Digite aqui'}
              additionalOnChange={
                !isForeign
                  ? (value) => {
                      const maskedValue = maskCpf(String(value)) || ''
                      setValue('general.cpf', maskedValue)
                    }
                  : undefined
              }
              onBlur={
                !isForeign
                  ? (e) => {
                      handleDocumentChange(e.target.value, 'CPF')
                    }
                  : undefined
              }
              maxLength={isForeign ? 20 : 14}
            />
          </>
        )}
        {type === 'COMPANY' && (
          <>
            <FormInput
              name="general.cnpj"
              labelSuffix={mark}
              label={isForeign ? 'Identificação Estrangeiro' : 'CNPJ'}
              placeholder={isForeign ? 'ID Estrangeiro' : 'Digite aqui'}
              additionalOnChange={
                !isForeign
                  ? (value) => {
                      const maskedValue = maskCnpj(String(value)) || ''
                      setValue('general.cnpj', maskedValue)
                    }
                  : undefined
              }
              onBlur={
                !isForeign
                  ? (e) => {
                      handleDocumentChange(e.target.value, 'CNPJ')
                    }
                  : undefined
              }
              maxLength={isForeign ? 20 : 18}
            />
          </>
        )}
        {type === 'COMPANY' && (
          <>
            <FormInput
              name="general.corporateName"
              labelSuffix={corporateNameMark}
              label="Razão social"
              placeholder="Digite aqui"
              className="col-span-2"
            />
          </>
        )}
        <FormInput
          name="general.name"
          // O nome é o que impede salvar: leva o asterisco do obrigatório,
          // no lugar da marca do regularizado (18/12/2026)
          requiredMark
          label={type === 'PERSON' ? 'Nome' : 'Nome fantasia'}
          placeholder="Digite aqui"
          className="col-span-2"
        />

        {/* Campos fiscais (IE / Indicador IE) */}
        <RecipientFiscalFields
          namePrefix="general."
          fieldWidth="flex-[1_0_250px]"
          ieLabelSuffix={fiscalMark}
        />

        {type === 'PERSON' && (
          <>
            <FormDatePickerInput
              name="general.birthdate"
              label="Data de nascimento"
              placeholder="Selecione a data"
            />
            <FormInput name="general.rg" label="RG" />
          </>
        )}
        <FormInput
          name="general.email"
          label="E-mail"
          placeholder="Digite aqui"
          type="email"
        />

        {/* <FormInput name="general.activity" label="Atividade" /> */}

        <FormSelect
          name="general.categoryId"
          label="Grupo"
          options={categoryOptions}
        />

        {showResponsible && (
          <SelectSellerField<NewClientFormType>
            name="responsibleId"
            label="Responsável"
            placeholder="Selecione o responsável"
            width="col-span-1"
          />
        )}

        <FormInput
          name="general.phone"
          labelSuffix={phoneMark}
          label="Telefone"
          inputMode="tel"
          placeholder="Digite aqui"
          additionalOnChange={(value) => {
            setValue('general.phone', MaskPhoneNumber(value) || '')
          }}
          maxLength={15}
        />

        <FormInput
          name="general.mobile"
          labelSuffix={phoneMark}
          label="Celular"
          inputMode="tel"
          placeholder="Digite aqui"
          additionalOnChange={(value) => {
            setValue('general.mobile', MaskPhoneNumber(value) || '')
          }}
          maxLength={15}
        />

        <FormCheckbox
          name="general.isBranch"
          label="Filial (Não validar CPF / CNPJ)"
          className="my-4"
        />

        <div className="col-span-2">
          <FormTextarea
            name="general.notes"
            label="Observações gerais"
            placeholder="Digite aqui"
            className="col-span-2"
            rows={5}
          />
        </div>
      </div>
    </div>
  )
}

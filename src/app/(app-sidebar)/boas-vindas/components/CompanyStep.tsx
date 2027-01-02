'use client'

// Os dados da empresa pelo CNPJ (31/12/2026): a consulta pública traz a razão
// social e o endereço, e a pessoa confere antes de gravar. O número fica no
// campo e na consulta: nunca passa pela IA.

import { useState, type FormEvent, type ReactNode } from 'react'
import { IconSearch } from '@tabler/icons-react'
import { toast } from 'sonner'

import { getItem, getItemOld } from '@/actions/_cruds'
import type { ICompanyData } from '@/app/(app-sidebar)/configuracoes/empresa-e-sistema/components/CompanyInfo/schema'
import { SelectBasic } from '@/components/common/form/FormSelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  cn,
  isValidCnpj,
  maskCnpj,
  MaskPhoneNumber,
  maskZipCode,
} from '@/lib/utils'
import { tidyName, withAccents } from './names'
import { DoneLine, Panel, Question, ReviewCard, StepError } from './pieces'
import { Shell } from './Shell'
import { useSideChat } from './SideChat'
import { useSetupCompany } from './use-company'
import { useWelcome } from './welcome-context'

const STATES =
  'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'
    .split(' ')
    .map((value) => ({ value, label: value }))

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface Draft {
  cnpj: string
  legalName: string
  name: string
  zipcode: string
  street: string
  number: string
  complement: string
  neighborhood: string
  city: string
  state: string
  phone: string
  email: string
}

/** O que a consulta pública do CNPJ devolve. */
interface Lookup {
  name?: string
  legalName?: string
  phone?: string
  address?: Partial<
    Record<
      | 'street'
      | 'number'
      | 'complement'
      | 'city'
      | 'state'
      | 'zipcode'
      | 'neighborhood',
      string | number | null
    >
  >
}

/** 12.345.678/0001-95, enquanto a pessoa digita. */
const typeCnpj = (value: string) =>
  value
    .replace(/\D/g, '')
    .slice(0, 14)
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2')

const draftOf = (company: ICompanyData): Draft => ({
  cnpj: maskCnpj(company.general.cnpj),
  legalName: company.general.legalName ?? '',
  name: company.general.name ?? '',
  zipcode: maskZipCode(company.address?.zipcode),
  street: company.address?.street ?? '',
  number: company.address?.number ?? '',
  complement: company.address?.complement ?? '',
  neighborhood: company.address?.neighborhood ?? '',
  city: company.address?.city ?? '',
  state: company.address?.state ?? '',
  phone: MaskPhoneNumber(company.general.phone || company.general.mobile),
  email: company.general.email ?? '',
})

/** A consulta por cima do cadastro: nome fantasia e contato são da pessoa. */
async function lookUp(cnpj: string, current: Draft): Promise<Draft | null> {
  const digits = cnpj.replace(/\D/g, '')
  const res = await getItem({ route: `/company/check/${digits}` }).catch(
    () => null,
  )
  const found = res?.success ? (res.data as Lookup) : null
  if (!found?.legalName) return null

  const address = found.address ?? {}
  // O CEP numérico perde o zero da frente
  const zipcode = String(address.zipcode ?? '').replace(/\D/g, '')
  const fullZipcode = zipcode && zipcode.padStart(8, '0')
  // Os Correios têm os acentos que a Receita não guarda
  const postal = fullZipcode
    ? await getItemOld({ route: 'checkZipcodeRoute', id: fullZipcode }).catch(
        () => null,
      )
    : null
  const text = (value: unknown) => tidyName(String(value ?? ''))

  return {
    ...current,
    cnpj: maskCnpj(digits),
    legalName: text(found.legalName),
    name: current.name || text(found.name) || text(found.legalName),
    zipcode: maskZipCode(fullZipcode),
    street: withAccents(text(address.street), postal?.street),
    number: String(address.number ?? '').trim(),
    complement: text(address.complement),
    neighborhood: withAccents(text(address.neighborhood), postal?.neighborhood),
    city: withAccents(text(address.city), postal?.city),
    state: String(address.state ?? '')
      .trim()
      .toUpperCase(),
    phone: current.phone || MaskPhoneNumber(found.phone),
  }
}

export function CompanyStep() {
  const { steps, note, finish, skip, skipping } = useWelcome()
  const { company, isLoading, refetch, save } = useSetupCompany()

  // Nulos enquanto a pessoa não mexeu: vale o que está no cadastro
  const [typed, setTyped] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [editing, setEditing] = useState(false)
  // O que volta ao cancelar a correção; nulo na consulta que falhou
  const [before, setBefore] = useState<Draft | null>(null)
  const [searching, setSearching] = useState(false)
  const [applying, setApplying] = useState(false)
  const [failed, setFailed] = useState(false)

  const current = company ? draftOf(company) : null
  // Com o CNPJ no cadastro, os dados já aparecem para conferir
  const shown = draft ?? (current?.cnpj && typed === null ? current : null)
  const cnpj = typed ?? current?.cnpj ?? ''

  async function search(value: string) {
    if (!current || searching || applying) return
    if (value.replace(/\D/g, '').length !== 14) {
      toast.error('O CNPJ tem 14 números. Confira o que foi digitado.')
      return
    }
    if (!isValidCnpj(value)) {
      toast.error('CNPJ inválido. Confira os números.')
      return
    }
    // O que a pessoa já preencheu à mão não se perde na nova busca
    const base = (failed && draft) || current
    setTyped(maskCnpj(value))
    setDraft(null)
    setEditing(false)
    setSearching(true)
    const found = await lookUp(value, base)
    setSearching(false)
    setBefore(null)
    setDraft(found ?? { ...base, cnpj: maskCnpj(value) })
    setFailed(!found)
    setEditing(!found)
  }

  // Outro número pede outra busca; os dados preenchidos à mão ficam
  const type = (value: string) => {
    const next = typeCnpj(value)
    setTyped(next)
    if (failed && draft) {
      setDraft({ ...draft, cnpj: next })
      return
    }
    setDraft(null)
    setEditing(false)
  }

  // O CNPJ escrito no campo de baixo é a resposta deste passo
  const { thread, foot } = useSideChat({
    onText: (text) => {
      const digits = text.replace(/\D/g, '')
      if (digits.length < 11) return false
      search(digits)
      return true
    },
  })

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    search(cnpj)
  }

  const apply = async () => {
    if (!shown) return
    if (!isValidCnpj(shown.cnpj)) {
      toast.error('CNPJ inválido. Confira os números.')
      return
    }
    if (!shown.legalName.trim()) {
      toast.error('Falta a razão social.')
      return
    }
    if (shown.email.trim() && !EMAIL.test(shown.email.trim())) {
      toast.error('E-mail inválido. Confira o endereço.')
      return
    }
    setApplying(true)
    const { legalName, name, phone, email, ...rest } = shown
    const saved = await save({
      general: {
        cnpj: rest.cnpj,
        legalName: legalName.trim(),
        name: name.trim() || legalName.trim(),
        phone: phone.trim(),
        email: email.trim(),
      },
      address: {
        zipcode: rest.zipcode,
        state: rest.state,
        city: rest.city.trim(),
        neighborhood: rest.neighborhood.trim(),
        street: rest.street.trim(),
        number: rest.number.trim(),
        complement: rest.complement.trim(),
      },
    })
    if (saved) await finish(null, <>Os dados da empresa já saem na proposta</>)
    setApplying(false)
  }

  const question = (
    <Question
      title="Qual é o CNPJ da empresa?"
      text="Eu busco o nome e o endereço."
    />
  )

  if (isLoading || !current) {
    return (
      <Shell label="Pergunta 3 de 5" current="company">
        {note && <DoneLine>{note}</DoneLine>}
        {question}
        {isLoading ? (
          <Skeleton aria-label="Carregando" className="h-24 w-full" />
        ) : (
          <StepError
            message="Não consegui carregar os dados da empresa agora."
            onRetry={refetch}
          />
        )}
      </Shell>
    )
  }

  return (
    <Shell label="Pergunta 3 de 5" current="company" foot={foot}>
      {note && <DoneLine>{note}</DoneLine>}
      {question}
      <Panel className="space-y-2 px-4 py-3.5">
        <form
          onSubmit={submit}
          className="flex flex-wrap items-end gap-3 max-lg:flex-col max-lg:items-stretch"
        >
          <div className="w-[232px] space-y-1.5 max-lg:w-full">
            <Label htmlFor="cnpj-da-empresa">CNPJ</Label>
            <Input
              id="cnpj-da-empresa"
              inputMode="numeric"
              placeholder="00.000.000/0000-00"
              maxLength={18}
              disabled={searching || applying}
              value={cnpj}
              onChange={(event) => type(event.target.value)}
            />
          </div>
          <Button
            type="submit"
            size="lg"
            variant="neutralOutline"
            LeftIcon={IconSearch}
            isLoading={searching}
            disabled={applying || cnpj.replace(/\D/g, '').length < 14}
          >
            Buscar
          </Button>
          {!steps.company.done && (
            <Button
              type="button"
              size="lg"
              variant="neutralGhost"
              className="lg:ml-auto"
              isLoading={skipping}
              disabled={searching || applying}
              onClick={() => skip('company', true)}
            >
              Ainda não tenho CNPJ
            </Button>
          )}
        </form>
        <p className="text-xs text-gray-600">
          É a consulta pública do CNPJ. O número não passa pela IA.
        </p>
      </Panel>
      {searching && (
        <div role="status" className="space-y-2">
          <span className="sr-only">Buscando os dados da empresa</span>
          <Skeleton className="h-40 w-full" />
        </div>
      )}
      {shown && !searching && (
        <ReviewCard
          title="Os dados que saem na sua proposta"
          confirmLabel="Aplicar"
          onConfirm={apply}
          confirming={applying}
          cancelLabel={
            editing ? (before ? 'Cancelar' : 'Buscar de novo') : 'Corrigir'
          }
          onCancel={() => {
            if (!editing) {
              setBefore(shown)
              setDraft(shown)
              setEditing(true)
              return
            }
            setDraft(before)
            setBefore(null)
            setFailed(false)
            setEditing(false)
          }}
          quiet={!draft}
        >
          {failed && (
            <p role="status" className="text-sm text-warning-700">
              Não consegui os dados na consulta pública. Preencha o que você
              tiver à mão, ou confira o número e busque de novo.
            </p>
          )}
          <Panel className="px-4 py-3.5">
            {editing ? (
              <Fields value={shown} disabled={applying} onChange={setDraft} />
            ) : (
              <Facts
                value={shown}
                // O telefone e o e-mail são do cadastro, e não da consulta
                own={draft ? current : null}
              />
            )}
          </Panel>
        </ReviewCard>
      )}
      {thread}
    </Shell>
  )
}

function Facts({ value, own }: { value: Draft; own: Draft | null }) {
  const street = [
    value.street,
    value.number,
    value.complement,
    value.neighborhood,
  ]
    .filter(Boolean)
    .join(', ')
  const city = [value.city, value.state].filter(Boolean).join(', ')

  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      <Fact label="Razão social">{value.legalName}</Fact>
      <Fact label="Nome fantasia">{value.name}</Fact>
      <Fact label="Endereço">{street}</Fact>
      <Fact label="Cidade">{city}</Fact>
      <Fact label="Telefone" own={!!own?.phone && own.phone === value.phone}>
        {value.phone}
      </Fact>
      <Fact label="E-mail" own={!!own?.email && own.email === value.email}>
        {value.email}
      </Fact>
    </dl>
  )
}

function Fact({
  label,
  own,
  children,
}: {
  label: string
  own?: boolean
  children: ReactNode
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-gray-600">{label}</dt>
      <dd
        className={cn(
          'break-words text-sm',
          children ? 'font-medium text-gray-800' : 'text-gray-600',
        )}
      >
        {children || <>Não informado</>}
        {own && (
          <span className="text-xs font-normal text-gray-600">
            {' '}
            <span>do seu cadastro</span>
          </span>
        )}
      </dd>
    </div>
  )
}

function Fields({
  value,
  disabled,
  onChange,
}: {
  value: Draft
  disabled: boolean
  onChange: (value: Draft) => void
}) {
  const put = (change: Partial<Draft>) => onChange({ ...value, ...change })
  const field = (key: keyof Draft) => ({
    id: `empresa-${key}`,
    disabled,
    value: value[key],
  })

  return (
    <div className="grid gap-x-4 gap-y-3 sm:grid-cols-6">
      <Field label="Razão social" id="empresa-legalName" className="col-span-3">
        <Input
          {...field('legalName')}
          onChange={(event) => put({ legalName: event.target.value })}
        />
      </Field>
      <Field label="Nome fantasia" id="empresa-name" className="col-span-3">
        <Input
          {...field('name')}
          onChange={(event) => put({ name: event.target.value })}
        />
      </Field>
      <Field label="CEP" id="empresa-zipcode" className="col-span-2">
        <Input
          {...field('zipcode')}
          inputMode="numeric"
          placeholder="00000-000"
          maxLength={9}
          onChange={(event) =>
            put({ zipcode: maskZipCode(event.target.value) })
          }
        />
      </Field>
      <Field label="Rua" id="empresa-street" className="col-span-4">
        <Input
          {...field('street')}
          onChange={(event) => put({ street: event.target.value })}
        />
      </Field>
      <Field label="Número" id="empresa-number" className="col-span-2">
        <Input
          {...field('number')}
          onChange={(event) => put({ number: event.target.value })}
        />
      </Field>
      <Field label="Complemento" id="empresa-complement" className="col-span-2">
        <Input
          {...field('complement')}
          onChange={(event) => put({ complement: event.target.value })}
        />
      </Field>
      <Field label="Bairro" id="empresa-neighborhood" className="col-span-2">
        <Input
          {...field('neighborhood')}
          onChange={(event) => put({ neighborhood: event.target.value })}
        />
      </Field>
      <Field label="Cidade" id="empresa-city" className="col-span-4">
        <Input
          {...field('city')}
          onChange={(event) => put({ city: event.target.value })}
        />
      </Field>
      <div className="col-span-2 max-sm:col-span-full">
        <SelectBasic
          name="empresa-state"
          label="Estado"
          disabled={disabled}
          options={STATES}
          value={value.state}
          onChange={(state) => state && put({ state })}
        />
      </div>
      <Field label="Telefone" id="empresa-phone" className="col-span-3">
        <Input
          {...field('phone')}
          inputMode="tel"
          maxLength={15}
          onChange={(event) =>
            put({ phone: MaskPhoneNumber(event.target.value) })
          }
        />
      </Field>
      <Field label="E-mail" id="empresa-email" className="col-span-3">
        <Input
          {...field('email')}
          type="email"
          onChange={(event) => put({ email: event.target.value })}
        />
      </Field>
    </div>
  )
}

function Field({
  label,
  id,
  className,
  children,
}: {
  label: string
  id: string
  className: string
  children: ReactNode
}) {
  return (
    <div className={cn('space-y-2 max-sm:col-span-full', className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  )
}

'use client'

// Inativar o setor (Maicol, 29/12/2026).
//
// O setor hoje nasce vazio e ganha os produtos quando é ativado: por isso
// inativar deixou de levar tudo junto sem mostrar. A janela lista pelo nome
// os materiais e os produtos do setor, e cada um precisa de um destino: ser
// inativado junto ou mudar para outro setor (o produto, para um grupo do
// setor novo, que existe ou é criado aqui). Só com tudo decidido o botão
// libera. Os grupos do setor ficam inativos com ele, e os produtos de outros
// setores que passam por este continuam ativos e só perdem a etapa.

import { useState } from 'react'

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
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

type Destination = {
  id: string
  name: string
  groups: { id: string; name: string }[]
}

type ImpactMaterial = {
  id: string
  code: string
  name: string
  usedInProducts: number
  usedInProcesses: number
}

type ImpactProduct = {
  id: string
  code: string | null
  name: string
  group: string
}

export type InactivationImpact = {
  ownProducts: number
  passingProducts: number
  // As listas vêm do back novo: sem elas, a janela mostra só as contagens
  materials?: ImpactMaterial[]
  products?: ImpactProduct[]
  passing?: { id: string; name: string; sector: string }[]
  groups?: { id: string; name: string }[]
  destinations?: Destination[]
}

export type InactivationChoice = {
  materials: { id: string; sectorId?: string }[]
  products: {
    id: string
    sectorId?: string
    categoryId?: string
    newGroup?: string
  }[]
}

const INACTIVATE = 'inactivate'
const NEW_GROUP = 'new-group'

type ProductChoice = { destination?: string; group?: string; newGroup: string }

const sameName = (a: string, b: string) =>
  a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }) === 0

// O produto que muda de setor já vem com o grupo sugerido: o de mesmo nome
// no setor novo, ou um novo com o nome do grupo em que ele está
const choiceFor = (
  product: ImpactProduct,
  destination: string,
  destinations: Destination[],
): ProductChoice => {
  if (destination === INACTIVATE) return { destination, newGroup: '' }
  const groups = destinations.find((row) => row.id === destination)?.groups
  const same = groups?.find((group) => sameName(group.name, product.group))
  return {
    destination,
    group: same?.id ?? NEW_GROUP,
    newGroup: product.group,
  }
}

const productDecided = (choice?: ProductChoice) =>
  !!choice?.destination &&
  (choice.destination === INACTIVATE ||
    (choice.group === NEW_GROUP ? !!choice.newGroup.trim() : !!choice.group))

function DestinationSelect({
  value,
  destinations,
  placeholder,
  disabled,
  onChange,
}: {
  value?: string
  destinations: Destination[]
  placeholder: string
  disabled: boolean
  onChange: (value: string) => void
}) {
  return (
    <Select value={value ?? ''} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={INACTIVATE}>Inativar junto</SelectItem>
        {destinations.length > 0 && <SelectSeparator />}
        {destinations.map((destination) => (
          <SelectItem key={destination.id} value={destination.id}>
            Mudar para {destination.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="space-y-2">
      <h3 className="border-b border-gray-200 pb-2 text-sm font-semibold text-gray-800">
        {title}
      </h3>
      {children}
    </section>
  )
}

// Onde o material é usado: os produtos (com os que seguem um processo que o
// usa) ou, sem produto, os processos
const usageOf = (material: ImpactMaterial) => {
  if (material.usedInProducts === 1) return '1 produto'
  if (material.usedInProducts > 1) return `${material.usedInProducts} produtos`
  return material.usedInProcesses === 1
    ? '1 processo'
    : `${material.usedInProcesses} processos`
}

const ROW =
  'grid items-start gap-x-3 gap-y-1.5 py-1.5 sm:grid-cols-[minmax(0,1fr)_230px]'

export function InactivateSectorDialog({
  sectorName,
  impact,
  saving,
  onCancel,
  onConfirm,
}: {
  sectorName: string
  impact: InactivationImpact
  saving: boolean
  onCancel: () => void
  // Sem escolha, o setor é inativado pelo caminho antigo
  onConfirm: (choice?: InactivationChoice) => void
}) {
  const detailed = !!impact.materials && !!impact.products
  const materials = impact.materials ?? []
  const products = impact.products ?? []
  const passing = impact.passing ?? []
  const groups = impact.groups ?? []
  const destinations = impact.destinations ?? []

  const [materialChoice, setMaterialChoice] = useState<Record<string, string>>(
    {},
  )
  const [productChoice, setProductChoice] = useState<
    Record<string, ProductChoice>
  >({})

  const setProduct = (id: string, choice: ProductChoice) =>
    setProductChoice((current) => ({ ...current, [id]: choice }))

  const pending =
    materials.filter((material) => !materialChoice[material.id]).length +
    products.filter((product) => !productDecided(productChoice[product.id]))
      .length

  const confirm = () => {
    if (!detailed) return onConfirm()
    onConfirm({
      materials: materials.map((material) => ({
        id: material.id,
        ...(materialChoice[material.id] !== INACTIVATE
          ? { sectorId: materialChoice[material.id] }
          : {}),
      })),
      products: products.map((product) => {
        const choice = productChoice[product.id]
        if (!choice?.destination || choice.destination === INACTIVATE) {
          return { id: product.id }
        }
        return {
          id: product.id,
          sectorId: choice.destination,
          ...(choice.group === NEW_GROUP
            ? { newGroup: choice.newGroup.trim() }
            : { categoryId: choice.group }),
        }
      }),
    })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onCancel()}>
      <DialogContent className={detailed ? 'max-w-3xl' : 'max-w-lg'}>
        <DialogHeader>
          <DialogTitle>Inativar o setor {sectorName}?</DialogTitle>
          <DialogDescription>
            {materials.length + products.length > 0
              ? 'Escolha o que acontece com cada material e produto deste setor: inativar junto ou mudar para outro setor. O que foi vendido não muda.'
              : 'O que foi vendido não muda. Daqui para a frente:'}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="flex max-h-[60vh] flex-col gap-6 overflow-y-auto">
          {!detailed && (
            <ul className="list-disc space-y-2 pl-5 text-sm text-gray-700">
              {impact.ownProducts > 0 && (
                <li>
                  {impact.ownProducts} produtos deste setor ficam inativos. Se o
                  setor for ativado de novo, eles continuam inativos: reative em
                  Produtos os que quiser.
                </li>
              )}
              {impact.passingProducts > 0 && (
                <li>
                  {impact.passingProducts} produtos de outros setores passam por
                  este: eles continuam ativos e só perdem esta etapa.
                </li>
              )}
            </ul>
          )}

          {materials.length > 0 && (
            <Section title={`Materiais deste setor (${materials.length})`}>
              <div className={ROW}>
                <p className="self-center text-sm text-gray">
                  O material inativado sai da composição dos produtos e
                  processos que o usam. O que muda de setor continua neles.
                </p>
                <DestinationSelect
                  destinations={destinations}
                  placeholder="Aplicar a todos"
                  disabled={saving}
                  onChange={(value) =>
                    setMaterialChoice(
                      Object.fromEntries(
                        materials.map((material) => [material.id, value]),
                      ),
                    )
                  }
                />
              </div>
              <div className="divide-y divide-gray-100">
                {materials.map((material) => {
                  const used =
                    material.usedInProducts + material.usedInProcesses > 0
                  const leaving = materialChoice[material.id] === INACTIVATE
                  return (
                    <div key={material.id} className={ROW}>
                      <div className="min-w-0 text-sm">
                        <p className="truncate text-gray-900">
                          {material.name}{' '}
                          <span className="text-xs text-gray">
                            {material.code}
                          </span>
                        </p>
                        {used && (
                          <p
                            className={
                              leaving
                                ? 'text-xs font-medium text-warning-700'
                                : 'text-xs text-gray'
                            }
                          >
                            {leaving
                              ? 'Vai sair da composição:'
                              : 'Usado na composição:'}{' '}
                            {usageOf(material)}
                          </p>
                        )}
                      </div>
                      <DestinationSelect
                        value={materialChoice[material.id]}
                        destinations={destinations}
                        placeholder="Escolha o destino"
                        disabled={saving}
                        onChange={(value) =>
                          setMaterialChoice((current) => ({
                            ...current,
                            [material.id]: value,
                          }))
                        }
                      />
                    </div>
                  )
                })}
              </div>
            </Section>
          )}

          {products.length > 0 && (
            <Section title={`Produtos deste setor (${products.length})`}>
              <div className={ROW}>
                <p className="self-center text-sm text-gray">
                  O produto inativado continua inativo se o setor voltar. O que
                  muda de setor entra num grupo do setor novo.
                </p>
                <DestinationSelect
                  destinations={destinations}
                  placeholder="Aplicar a todos"
                  disabled={saving}
                  onChange={(value) =>
                    setProductChoice(
                      Object.fromEntries(
                        products.map((product) => [
                          product.id,
                          choiceFor(product, value, destinations),
                        ]),
                      ),
                    )
                  }
                />
              </div>
              <div className="divide-y divide-gray-100">
                {products.map((product) => {
                  const choice = productChoice[product.id]
                  const moving =
                    !!choice?.destination && choice.destination !== INACTIVATE
                  const destinationGroups =
                    destinations.find((row) => row.id === choice?.destination)
                      ?.groups ?? []
                  return (
                    <div key={product.id} className={ROW}>
                      <div className="min-w-0 text-sm">
                        <p className="truncate text-gray-900">
                          {product.name}{' '}
                          <span className="text-xs text-gray">
                            {product.code}
                          </span>
                        </p>
                        <p className="truncate text-xs text-gray">
                          Grupo: {product.group}
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        <DestinationSelect
                          value={choice?.destination}
                          destinations={destinations}
                          placeholder="Escolha o destino"
                          disabled={saving}
                          onChange={(value) =>
                            setProduct(
                              product.id,
                              choiceFor(product, value, destinations),
                            )
                          }
                        />
                        {moving && choice && (
                          <Select
                            value={choice.group ?? ''}
                            onValueChange={(group) =>
                              setProduct(product.id, { ...choice, group })
                            }
                            disabled={saving}
                          >
                            <SelectTrigger aria-label="Grupo no setor novo">
                              <SelectValue placeholder="Escolha o grupo" />
                            </SelectTrigger>
                            <SelectContent>
                              {destinationGroups.map((group) => (
                                <SelectItem key={group.id} value={group.id}>
                                  {group.name}
                                </SelectItem>
                              ))}
                              {destinationGroups.length > 0 && (
                                <SelectSeparator />
                              )}
                              <SelectItem value={NEW_GROUP}>
                                Criar um grupo novo
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                        {moving && choice?.group === NEW_GROUP && (
                          <Input
                            value={choice.newGroup}
                            maxLength={80}
                            placeholder="Nome do grupo novo"
                            aria-label="Nome do grupo novo"
                            disabled={saving}
                            onChange={(event) =>
                              setProduct(product.id, {
                                ...choice,
                                newGroup: event.target.value,
                              })
                            }
                          />
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </Section>
          )}

          {detailed && passing.length > 0 && (
            <Section
              title={`Produtos de outros setores que passam por este (${passing.length})`}
            >
              <p className="text-sm text-gray">
                Eles continuam ativos e só perdem esta etapa.
              </p>
              <ul className="text-sm text-gray-900">
                {passing.map((product) => (
                  <li key={product.id} className="truncate py-0.5">
                    {product.name}{' '}
                    <span className="text-xs text-gray">{product.sector}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {groups.length > 0 && (
            <Section title={`Grupos deste setor (${groups.length})`}>
              <p className="text-sm text-gray">
                Ficam inativos junto com o setor:{' '}
                <span className="text-gray-900">
                  {groups.map((group) => group.name).join(', ')}
                </span>
              </p>
            </Section>
          )}
        </DialogBody>

        <DialogFooter>
          {detailed && pending > 0 && (
            <p className="mr-auto self-center text-sm text-gray">
              Itens sem destino: {pending}
            </p>
          )}
          <Button
            type="button"
            variant="neutralGhost"
            onClick={onCancel}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={confirm}
            disabled={saving || (detailed && pending > 0)}
          >
            Inativar setor
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

'use client'

/* eslint-disable no-restricted-syntax -- é a miniatura de um papel: a letra segue a folha reduzida, não a escala da tela */

// O topo da proposta impressa com a logo, antes de gravar. É papel: as cores
// não mudam no tema escuro. A proposta de verdade sai do gerador de PDF
// (components/common/PrintQuotation); aqui basta a logo no lugar certo.

import type { ICompanyData } from '@/app/(app-sidebar)/configuracoes/empresa-e-sistema/components/CompanyInfo/schema'
import { useMoney } from '@/hooks/useMoney'
import { maskCnpj } from '@/lib/utils'
import type { SetupProduct } from '@/types/account-setup'

const VALIDITY_DAYS = 30

interface Line {
  name: string
  quantity: string
  total: number
}

const EXAMPLES: Line[] = [
  {
    name: 'Banner com bastão e cordão, 0,80 × 1,20 m',
    quantity: '2',
    total: 13440,
  },
  { name: 'Cartão de visita 4×4', quantity: '1.000', total: 12000 },
]

/** Dois produtos que já têm o preço da empresa, ou o exemplo. */
function linesOf(products: SetupProduct[]): Line[] {
  const priced = products
    .filter((product) => !product.pending && product.price > 0)
    .slice(0, 2)
    .map(({ name, unit, quantity, price }): Line => {
      if (unit === 'm²') {
        return {
          name: `${name}, 0,80 × 1,20 m`,
          quantity: '2',
          total: Math.round(price * 0.8 * 1.2 * 2),
        }
      }
      return { name, quantity: quantity.toLocaleString('pt-BR'), total: price }
    })
  return priced.length ? priced : EXAMPLES
}

export function ProposalPreview({
  logo,
  company,
  fallbackName,
  seller,
  products,
}: {
  logo: string
  company: ICompanyData | null
  // O nome da sessão, enquanto o cadastro carrega
  fallbackName: string
  seller: string
  products: SetupProduct[]
}) {
  const money = useMoney()
  const name = company?.general.name || fallbackName
  const address = company?.address
  const validity = new Date()
  validity.setDate(validity.getDate() + VALIDITY_DAYS)

  return (
    <div
      role="img"
      aria-label={`Topo da proposta impressa, com a logo da ${name}`}
      className="w-full max-w-[392px] flex-[999_1_300px] border border-b-0 border-[#EAECF0] bg-[#FFFFFF] text-[9px] leading-[13px] text-[#344054] shadow-sm"
    >
      <div className="flex items-center gap-4 bg-[#F2F4F7] px-5 py-3.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logo}
          alt=""
          className="max-h-12 max-w-[120px] shrink-0 object-contain"
        />
        <div className="flex min-w-0 flex-1 flex-col pl-2">
          <span className="text-[10px] font-bold text-[#101828]">{name}</span>
          {company?.general.cnpj && (
            <span>{maskCnpj(company.general.cnpj)}</span>
          )}
          {address?.street && (
            <span>
              {[address.street, address.number].filter(Boolean).join(', ')}
            </span>
          )}
          {address?.city && (
            <span>
              {[address.neighborhood, address.city, address.state]
                .filter(Boolean)
                .join(', ')}
            </span>
          )}
        </div>
      </div>
      <div className="flex justify-between gap-4 px-5 pb-2.5 pt-3.5">
        <div className="flex flex-col">
          <span>Destinado a</span>
          <span className="font-bold text-[#101828]">Cliente Exemplo</span>
        </div>
        <div className="flex flex-col text-right">
          <span className="font-bold text-[#101828]">Orçamento 1-T1</span>
          <span>Validade: {validity.toLocaleDateString('pt-BR')}</span>
          <span>Vendedor: {seller}</span>
        </div>
      </div>
      <div className="px-5 pb-3.5">
        <div className="grid grid-cols-[minmax(0,1fr)_48px_64px] border-b border-[#D0D5DD] pb-1 font-bold text-[#101828]">
          <span>Descrição</span>
          <span>Qtd.</span>
          <span className="text-right">Total</span>
        </div>
        {linesOf(products).map((line) => (
          <div
            key={line.name}
            className="grid grid-cols-[minmax(0,1fr)_48px_64px] border-b border-[#EAECF0] py-[5px]"
          >
            <span>{line.name}</span>
            <span>{line.quantity}</span>
            <span className="text-right">{money(line.total)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

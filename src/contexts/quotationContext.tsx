import { createContext, useContext, useState, ReactNode } from 'react'

export type ModalType =
  | 'productsList'
  | 'productDetail'
  | 'productDetailEdit'
  // O item montado na hora, quando não existe produto pronto (ORC-11)
  | 'composeItem'
  // O material de venda direta escolhido na busca (ORG-1)
  | 'materialItem'
  // O serviço terceirizado avulso como item (T-6)
  | 'outsourcedItem'
  | null

interface QuotationData {
  sectorId: string | null
  categoryId: string | null
  productId: string | null
  materialId: string | null
}

// O item que recebe o que for escolhido: com ele, a janela "Qual item deseja
// adicionar?" acrescenta dentro do item em vez de criar outro (Maicol,
// 21/12/2026)
export interface TargetItem {
  id: string
  name: string
}

interface QuotationContextType {
  modalType: ModalType
  targetItem: TargetItem | null
  // Abre a janela de escolha já apontada para o item
  openAddInto: (item: TargetItem) => void
  quotationData: QuotationData
  updateQuotationData: (data: Partial<QuotationData>) => void
  openChangeModal: (open: boolean, type?: ModalType) => void
}

const QuotationContext = createContext<QuotationContextType | undefined>(
  undefined,
)

export const QuotationProvider = ({ children }: { children: ReactNode }) => {
  const [modalType, setModalType] = useState<ModalType>(null)
  const [quotationData, setQuotationData] = useState<QuotationData>({
    sectorId: null,
    categoryId: null,
    productId: null,
    materialId: null,
  })

  const [targetItem, setTargetItem] = useState<TargetItem | null>(null)

  const openAddInto = (item: TargetItem) => {
    setTargetItem(item)
    setModalType('productsList')
  }

  const openChangeModal = (open: boolean, type?: ModalType) => {
    if (!open) {
      setModalType(null)
      // Fechou, o próximo "Adicionar item" volta a criar item novo
      setTargetItem(null)
    } else {
      setModalType(type || null)
    }
  }

  const updateQuotationData = (data: Partial<QuotationData>) => {
    setQuotationData((prev) => ({ ...prev, ...data }))
  }
  return (
    <QuotationContext.Provider
      value={{
        modalType,
        targetItem,
        openAddInto,
        quotationData,
        updateQuotationData,
        openChangeModal,
      }}
    >
      {children}
    </QuotationContext.Provider>
  )
}

export const useQuotation = (): QuotationContextType => {
  const context = useContext(QuotationContext)
  if (!context) {
    throw new Error('useQuotation must be used within a QuotationProvider')
  }
  return context
}

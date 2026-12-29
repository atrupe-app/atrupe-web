export type PaymentConditionsType = {
  id: string
  name: string
  // A operadora: o fornecedor que fica com a taxa desta forma
  feeSupplier?: { id: string; name: string } | null
  isActive: boolean
  acceptInstallments: boolean
  costType: 'PERCENT' | 'VALUE'
  minInstallments: number
  maxInstallments: number
  receivingType: string
  dayInterval: number
  installments: {
    id: string
    installment: number
    dueDate: Date
    operatorFeeRate: number
    operatorFeeTransfer: number
    paymentConditionId: string
  }[]
  paymentMethod: {
    id: string
    name: string
    // Tipo da forma: DIN, PIX, CRD, DEB, BOL, CHQ, DEP, LKP, PGM, PER
    code?: string
  }
  generateInvoice?: boolean
  invoiceType?: 'NFE' | 'NFSE' | 'NFCE'
  // para orçamento
  type: string
  billing: string
  discount: number
  discountType: string
  downPayment: number
  downPaymentType: string
  totalValue: number
  finalValue: number
  commission: {
    type: string
    supplierId: string
    transferMethod: string
    commissionType: string
    commissionValue: number
    totalCommision: number
  }
}

export type ListPaymentConditionsType = {
  paymentMethod: {
    id: string
    name: string
  }
  conditions: PaymentConditionsType[]
}

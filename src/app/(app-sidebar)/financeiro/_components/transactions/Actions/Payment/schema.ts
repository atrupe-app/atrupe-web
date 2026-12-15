// Third-party Imports
import { z } from 'zod'

export const schema = z.object({
  paidDate: z.date(),
  paymentConditionId: z.string().min(1, 'Campo obrigatório'),
  bankId: z.string().optional(), // não precisa mandar
  bankAccountId: z.string().min(1, 'Campo obrigatório'),
  totalValue: z.number().optional(), // não precisa mandar
  amount: z.number(),
  // Campos para diferença
  differenceNatureId: z.string().optional(),
  differenceCategoryId: z.string().optional(),
  // A operadora: o fornecedor que fica com a taxa do cartão (15/12/2026)
  feeSupplierId: z
    .object({ label: z.string(), value: z.string() })
    .nullable()
    .optional(),
})

export type FormType = z.infer<typeof schema>

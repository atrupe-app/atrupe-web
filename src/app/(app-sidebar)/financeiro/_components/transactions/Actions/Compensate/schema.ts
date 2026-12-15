// Third-party Imports
import { z } from 'zod'

export const schema = z.object({
  paidDate: z.date().optional().nullable(),
  compensateDate: z.date(),
  paymentConditionId: z.string().optional().nullable(),
  bankId: z.string().optional().nullable(),
  bankAccountId: z.string().optional().nullable(),
  totalValue: z.number().optional().nullable(),
  amount: z.number().optional().nullable(),
  // O que caiu na conta, quando a operadora descontou a taxa (15/12/2026)
  deposited: z.number().optional().nullable(),
  feeSupplierId: z
    .object({ label: z.string(), value: z.string() })
    .nullable()
    .optional(),
})

export type FormType = z.infer<typeof schema>

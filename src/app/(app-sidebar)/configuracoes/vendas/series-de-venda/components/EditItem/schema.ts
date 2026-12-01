import { z } from 'zod'

export const schema = z.object({
  code: z.string().min(1, 'Informe o código da série de venda'),
  description: z.string().min(1, 'Informe a descrição da série de venda'),
  title: z.string().min(1, 'Informe o título da série de venda'),
  currentBudgetNumber: z.coerce
    .number()
    .int('Informe um número inteiro')
    .min(0, 'O número do orçamento deve ser maior ou igual a zero')
    .optional(),
  proposalValidity: z.coerce
    .number()
    .min(1, 'Informe a validade da proposta')
    .max(999, 'A validade da proposta deve ser de no máximo 999 dias'),
  deliveryDeadline: z.coerce
    .number()
    .min(1, 'Informe o prazo de entrega')
    .max(999, 'O prazo de entrega deve ser de no máximo 999 dias'),
  billing: z.string().min(1, 'Informe o tipo de faturamento'),
  sendToProduction: z
    .string()
    .min(1, 'Informe o status de envio para produção'),
  productionStatus: z.string().min(1, 'Informe o status de produção'),
  isDefault: z.boolean().default(false),
  textBeforeItems: z.string().optional(),
  textAfterItems: z.string().optional(),
})

export type FormType = z.infer<typeof schema>

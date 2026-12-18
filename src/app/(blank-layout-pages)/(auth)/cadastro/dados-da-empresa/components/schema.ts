// Third-party Imports
import { z } from 'zod'

export const companyDataSchema = z.object({
  name: z.string().trim().min(1, 'Campo obrigatório'),
  company: z.string().trim().min(1, 'Campo obrigatório'),
  mobile: z.string().min(1, 'Campo obrigatório'),
  // O aceite dos Termos de Uso do teste gratuito, como no cadastro por e-mail
  terms: z
    .boolean()
    .refine((value) => value === true, 'Aceite os Termos de Uso para começar'),
})

export type CompanyDataType = z.infer<typeof companyDataSchema>

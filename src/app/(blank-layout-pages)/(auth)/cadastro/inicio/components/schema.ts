// Third-party Imports
import { z } from 'zod'

export const signupSchema = z.object({
  name: z.string().min(1, 'Campo obrigatório'),
  email: z
    .string()
    .min(1, 'Campo obrigatório')
    .email('Formato de e-mail inválido'),
  company: z.string().min(1, 'Campo obrigatório'),
  mobile: z.string().min(1, 'Campo obrigatório'),
  // O aceite dos Termos de Uso do teste gratuito (09/12/2026).
  terms: z
    .boolean()
    .refine((value) => value === true, 'Aceite os Termos de Uso para começar'),
  /** A versão dos Termos que a pessoa aceitou; vai no fim do cadastro. */
  termsVersion: z.number().optional(),
})

export type SignupType = z.infer<typeof signupSchema>

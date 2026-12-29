// lib/schema.ts
import { z } from 'zod'
import { isValidCnpj } from '@/lib/utils'
import { THEME_BACKGROUNDS, type ThemeBackground } from '@/lib/theme/types'

export const companySchema = z.object({
  general: z.object({
    legalName: z.string().min(1, 'Razão social é obrigatória'),
    name: z.string(),
    // O servidor recusa CNPJ inválido: o aviso sai no campo, antes de enviar
    cnpj: z.string().refine((value) => !value.trim() || isValidCnpj(value), {
      message: 'CNPJ inválido. Confira os números.',
    }),
    stateRegistration: z.string().optional(),
    municipalRegistration: z.string().optional(),
    email: z
      .string()
      .trim()
      .email('E-mail inválido')
      .optional()
      .or(z.literal('')),
    siteUrl: z.string().optional(),
    phone: z.string().min(1, 'Telefone é obrigatório'),
    mobile: z.string().optional(),
  }),
  address: z.object({
    zipcode: z.string(),
    state: z.string(),
    city: z.string(),
    neighborhood: z.string(),
    street: z.string(),
    number: z.string(),
    complement: z.string().optional(),
  }),
  // .url('URL do logo inválida')
  personalization: z
    .object({
      logoUrl: z.string().optional().nullable(),
      logoDarkUrl: z.string().optional().nullable(),
      // Cabeçalho personalizado dos documentos; vazio = a faixa automática
      headerImageUrl: z.string().optional().nullable(),
      favIconUrl: z.string().optional().nullable(),
      textsBeforeItems: z.string().optional(),
      textsAfterItems: z.string().optional(),
      // Cor da marca (whitelabel); sem tema vale o laranja da Atrupe
      theme: z
        .object({
          engine: z.number(),
          brand: z.string(),
          accent: z.string().nullable(),
          // Fundo do motor ou um cinza (`cz-`); o valor final passa por
          // parseCompanyTheme antes de virar CSS
          background: z.custom<ThemeBackground>(
            (v) =>
              typeof v === 'string' &&
              ((THEME_BACKGROUNDS as readonly string[]).includes(v) ||
                /^cz-[a-z]+$/.test(v)),
          ),
        })
        .nullable()
        .optional(),
    })
    .superRefine((p, ctx) => {
      // Marca própria vai completa (07/12/2026): quem personaliza a identidade
      // envia o logotipo e o símbolo. O menu recolhido e a aba do navegador
      // mostram o símbolo; sem ele a empresa apareceria com outra marca no meio
      const algumaImagem = Boolean(p.logoUrl || p.logoDarkUrl || p.favIconUrl)
      if (!algumaImagem) return
      if (!p.logoUrl) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['logoUrl'],
          message: 'Envie o logotipo junto com o símbolo.',
        })
      }
      if (!p.favIconUrl) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['favIconUrl'],
          message: 'Envie o símbolo junto com o logotipo.',
        })
      }
    }),
  socialNetworks: z.object({
    instagram: z.string().optional(),
    facebook: z.string().optional(),
    linkedin: z.string().optional(),
  }),
  fiscal: z.object({
    cnae: z.string().optional(),
    accessKey: z.string().optional(),
    certificateType: z
      .literal('A1')
      .or(z.literal('A3'))
      .or(z.literal(''))
      .optional(),
    certificateDescription: z.string().optional(),
    certificatePassword: z.string().optional(),
    certificate: z.string().optional(),
    certificateName: z.string().optional(),
    certificateLastUpload: z.string().optional(),
  }),
})
export type CompanyFormType = z.infer<typeof companySchema>

// Valores padrão
export const defaultValues: CompanyFormType = {
  general: {
    legalName: '',
    name: '',
    cnpj: '',
    stateRegistration: '',
    municipalRegistration: '',
    email: '',
    siteUrl: '',
    phone: '',
    mobile: '',
  },
  address: {
    zipcode: '',
    state: '',
    city: '',
    neighborhood: '',
    street: '',
    number: '',
    complement: '',
  },
  personalization: {
    logoUrl: '',
    logoDarkUrl: '',
    headerImageUrl: '',
    favIconUrl: '',
    textsBeforeItems: '',
    textsAfterItems: '',
    theme: null,
  },
  socialNetworks: {
    instagram: '',
    facebook: '',
    linkedin: '',
  },
  fiscal: {
    cnae: '',
    accessKey: '',
    certificateType: '',
    certificateDescription: '',
    certificatePassword: '',
    certificateLastUpload: '',
  },
}

// Definição de tipos para o endereço
interface Address {
  zipcode: string | null
  state: string | null
  city: string | null
  neighborhood: string | null
  street: string | null
  number: string | null
  complement: string | null
}

// Definição de tipos para a personalização
interface Personalization {
  logoUrl: string | null
  logoDarkUrl?: string | null
  headerImageUrl?: string | null
  favIconUrl: string | null
  textsBeforeItems: string | null
  textsAfterItems: string | null
  /** Tema de marca gravado; o backend pode devolver outra forma, valida-se ao ler */
  theme?: unknown
}

// Definição de tipos para redes sociais
interface SocialNetworks {
  instagram: string | null
  facebook: string | null
  linkedin: string | null
}

// Definição de tipos para as informações gerais
interface General {
  name: string
  legalName: string
  stateRegistration: string | null
  municipalRegistration: string | null
  cnpj: string
  email: string | null
  siteUrl: string | null
  phone: string | null
  mobile: string | null
}

// Definição de tipos para o fiscal
interface Fiscal {
  cnae: string | null
  accessKey: string | null
  certificateType: 'A1' | 'A3' | '' | null
  certificateDescription: string | null
  certificatePassword: string | null
  certificate: string | null
  certificateName: string | null
  certificateLastUpload: string | null
}

// Definição de tipos para cada item de dados
export interface ICompanyData {
  id: string
  principal?: boolean
  isActive: boolean
  general: General
  address: Address | null
  personalization: Personalization
  socialNetworks: SocialNetworks | null
  fiscal: Fiscal | null
}

// Definição de tipos para o objeto principal
export interface ICompanyResponse {
  total: number
  lastPage: number
  data: ICompanyData[]
}

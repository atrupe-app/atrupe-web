'use client'

import { useState } from 'react'
import { useRouter } from '@/hooks/useRouter'
import {
  IconRobot as Bot,
  IconDeviceFloppy as Save,
  IconX as Remove,
} from '@tabler/icons-react'
import { Icon } from '@/components/ui/icon'
import { toast } from 'sonner'

import {
  updateAiAccessSettings,
  type AiAccessMode,
} from '@/actions/systemSettings'
import { AsyncSelectBasic } from '@/components/common/form/AsyncSelectBasic'
import { RadioField } from '@/components/common/radio-field'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { RadioGroup } from '@/components/ui/radio-group'
import { Separator } from '@/components/ui/separator'

export interface AiAccessCompany {
  id: string
  name: string
  document?: string | null
  plan?: string | null
}

export interface AiProviderStatus {
  name: string
  configured: boolean
  model: string
  /** A chave do painel, a do servidor ou nenhuma. */
  source?: 'panel' | 'env' | null
}

const PROVIDER_NAMES: Record<string, string> = {
  anthropic: 'Anthropic',
  openai: 'OpenAI',
  gemini: 'Gemini',
  openrouter: 'OpenRouter',
}

/** O nome e o que separa duas contas com o mesmo nome. */
const companyLabel = (company: Record<string, unknown>) =>
  [company.name, company.document, company.plan ?? 'sem plano ativo']
    .filter(Boolean)
    .join(' · ')

export function AiAccessForm({
  initialMode,
  initialCompanies,
  providers = [],
  onlyBeta = false,
}: {
  initialMode: AiAccessMode
  initialCompanies: AiAccessCompany[]
  providers?: AiProviderStatus[]
  onlyBeta?: boolean
}) {
  const router = useRouter()
  const [mode, setMode] = useState<AiAccessMode>(initialMode)
  const [companies, setCompanies] = useState(
    initialCompanies.map((company) => ({
      id: company.id,
      label: companyLabel({ ...company }),
    })),
  )
  const [isSaving, setIsSaving] = useState(false)

  async function handleSave() {
    if (mode === 'selected' && !companies.length) {
      toast.error('Escolha ao menos uma conta.')
      return
    }
    setIsSaving(true)
    const toastId = toast.loading('Salvando configuração...')

    try {
      const response = await updateAiAccessSettings({
        mode,
        companyIds: companies.map((company) => company.id),
      })
      if (!response.success) {
        toast.error(response.message, { id: toastId })
        return
      }

      toast.success('Acesso ao Assistente IA atualizado.', { id: toastId })
      router.refresh()
    } catch {
      toast.error('Não foi possível atualizar o acesso ao Assistente IA.', {
        id: toastId,
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Icon icon={Bot} size="md" className="text-brand-600" />
          <CardTitle>Assistente IA</CardTitle>
        </div>
        <CardDescription>
          {onlyBeta
            ? 'Vale só para as empresas que estão no beta. Quem usa o endereço de sempre segue o interruptor de lá.'
            : 'Quem pode usar o assistente no Atrupe.'}
        </CardDescription>
      </CardHeader>
      <Separator />
      <CardContent className="flex flex-col gap-5 p-6">
        <RadioGroup
          value={mode}
          onValueChange={(value) => setMode(value as AiAccessMode)}
          aria-label="Quem usa o Assistente IA"
          className="gap-3"
        >
          <RadioField
            value="off"
            label="Desligado"
            hint="O assistente não aparece para ninguém."
          />
          <RadioField
            value="selected"
            label="Só para contas escolhidas"
            hint="Para validar com um cliente antes de liberar para todos."
          />
          <RadioField
            value="all"
            label={onlyBeta ? 'Todas as contas do beta' : 'Todas as contas'}
            hint="Aparece para quem tem o assistente no plano."
          />
        </RadioGroup>

        {mode === 'selected' && (
          <div className="flex max-w-xl flex-col gap-3">
            <AsyncSelectBasic
              route="/system-settings/ai-access/companies"
              label="Adicionar conta"
              placeholder="Busque pelo nome ou CNPJ"
              width="w-full"
              value={null}
              optionLabel={companyLabel}
              onChange={(option) => {
                if (!option) return
                setCompanies((current) =>
                  current.some((company) => company.id === option.value)
                    ? current
                    : [...current, { id: option.value, label: option.label }],
                )
              }}
            />
            {companies.length ? (
              <ul className="flex flex-col divide-y divide-gray-200 rounded border border-gray-200">
                {companies.map((company) => (
                  <li
                    key={company.id}
                    className="flex items-center justify-between gap-3 py-1 pl-3 pr-1 text-sm text-gray-900"
                  >
                    <span className="min-w-0 break-words">{company.label}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remover ${company.label}`}
                      onClick={() =>
                        setCompanies((current) =>
                          current.filter((item) => item.id !== company.id),
                        )
                      }
                    >
                      <Icon icon={Remove} size="sm" />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-500">Nenhuma conta escolhida.</p>
            )}
          </div>
        )}

        {providers.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-gray-700">
              Quem responde, na ordem
            </p>
            <ul className="flex flex-wrap gap-2">
              {providers.map((provider) => (
                <li key={provider.name}>
                  <Badge
                    variant={
                      provider.configured ? 'successLight' : 'neutralLight'
                    }
                    className="px-2.5 py-1"
                  >
                    {PROVIDER_NAMES[provider.name] ?? provider.name}:{' '}
                    {provider.configured ? provider.model : 'sem chave'}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex justify-end">
          <Button
            type="button"
            LeftIcon={Save}
            isLoading={isSaving}
            onClick={handleSave}
          >
            Salvar configuração
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

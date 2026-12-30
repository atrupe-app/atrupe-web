'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  IconKey as Key,
  IconDeviceFloppy as Save,
  IconTrash as Trash,
} from '@tabler/icons-react'
import { toast } from 'sonner'

import {
  updateAiProviderKey,
  type AiKeyProvider,
} from '@/actions/systemSettings'
import { FormInput } from '@/components/common/form/FormInput'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Form } from '@/components/ui/form'
import { Icon } from '@/components/ui/icon'
import { Separator } from '@/components/ui/separator'
import { useRouter } from '@/hooks/useRouter'
import type { AiProviderStatus } from './AiAccessForm'

const FIELDS: { name: AiKeyProvider; label: string; hint?: string }[] = [
  { name: 'anthropic', label: 'Anthropic' },
  { name: 'openai', label: 'OpenAI' },
  {
    name: 'gemini',
    label: 'Gemini',
    hint: 'Use a chave de um projeto com faturamento ativo: no plano gratuito, o Google pode usar os dados.',
  },
]

const schema = z.object({
  anthropic: z.string(),
  openai: z.string(),
  gemini: z.string(),
  password: z.string().min(1, 'Digite a sua senha.'),
})

type FormType = z.infer<typeof schema>

const EMPTY: FormType = { anthropic: '', openai: '', gemini: '', password: '' }

const situationOf = (provider?: AiProviderStatus) => {
  if (provider?.source === 'panel') return 'Configurada por esta tela.'
  if (provider?.source === 'env') return 'Configurada no servidor.'
  return 'Sem chave.'
}

/** As chaves dos provedores. A salva não volta à tela: só dá para trocar. */
export function AiProviderKeysForm({
  providers,
}: {
  providers: AiProviderStatus[]
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const form = useForm<FormType>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  })

  async function send(
    changes: { name: AiKeyProvider; label: string; apiKey: string | null }[],
    password: string,
  ) {
    setBusy(true)
    const toastId = toast.loading('Conferindo com o provedor...')
    const done: string[] = []
    const failed: string[] = []
    try {
      for (const { name, label, apiKey } of changes) {
        const response = await updateAiProviderKey(name, { apiKey, password })
        if (response.success) {
          done.push(label)
          form.setValue(name, '')
        } else {
          failed.push(`${label}: ${response.message}`)
          // A senha errada vale para todas: não insiste
          if (response.code === 401) break
        }
      }
    } catch {
      failed.push('Não foi possível salvar. Tente de novo.')
    }
    setBusy(false)
    if (failed.length) {
      toast.error(failed.join(' '), {
        id: toastId,
        description: done.length ? `Salvo: ${done.join(', ')}.` : undefined,
      })
    } else {
      toast.success(`Pronto: ${done.join(', ')}.`, { id: toastId })
      form.setValue('password', '')
    }
    if (done.length) router.refresh()
  }

  const onSubmit = async (data: FormType) => {
    const changes = FIELDS.filter(({ name }) => data[name].trim()).map(
      ({ name, label }) => ({ name, label, apiKey: data[name].trim() }),
    )
    if (!changes.length) {
      toast.error('Cole ao menos uma chave.')
      return
    }
    await send(changes, data.password)
  }

  async function remove(name: AiKeyProvider, label: string) {
    if (!(await form.trigger('password'))) return
    await send([{ name, label, apiKey: null }], form.getValues('password'))
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon icon={Key} className="text-primary" />
          Chaves do Assistente IA
        </CardTitle>
        <CardDescription>
          A chave é conferida no provedor, guardada cifrada e vale já na próxima
          pergunta. Depois de salva, ela não aparece mais aqui.
        </CardDescription>
      </CardHeader>
      <Separator />
      <CardContent className="p-6">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-5"
            autoComplete="off"
            noValidate
          >
            {FIELDS.map(({ name, label, hint }) => {
              const provider = providers.find((item) => item.name === name)
              return (
                <div key={name} className="flex max-w-xl flex-col gap-1">
                  <div className="flex items-end gap-2">
                    <FormInput
                      name={name}
                      label={label}
                      type="password"
                      autoComplete="new-password"
                      placeholder={
                        provider?.source
                          ? 'Cole outra chave para trocar'
                          : 'Cole a chave'
                      }
                      width="flex-1"
                    />
                    {provider?.source === 'panel' && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={busy}
                        aria-label={`Remover a chave: ${label}`}
                        onClick={() => remove(name, label)}
                      >
                        <Icon icon={Trash} size="sm" />
                      </Button>
                    )}
                  </div>
                  <p className="text-sm text-gray-500">
                    {[situationOf(provider), hint].filter(Boolean).join(' ')}
                  </p>
                </div>
              )
            })}

            <div className="max-w-xl">
              <FormInput
                name="password"
                label="Sua senha"
                type="password"
                autoComplete="new-password"
                placeholder="Para salvar ou remover uma chave"
                width="w-full"
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" LeftIcon={Save} isLoading={busy}>
                Salvar chaves
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}

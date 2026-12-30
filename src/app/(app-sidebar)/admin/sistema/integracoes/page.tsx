import { AsaasForm } from './components/AsaasForm'
import { AiAccessForm } from './components/AiAccessForm'
import { AiProviderKeysForm } from './components/AiProviderKeysForm'
import { AiUsageCard } from './components/AiUsageCard'
import { AiQualityCard } from './components/AiQualityCard'
import { getItem } from '@/actions/_cruds'
import { Topbar } from '@/components/common/Topbar'

export function metadata() {
  return {
    title: 'Integrações - Sistema',
  }
}

export default async function IntegracoesPage() {
  // O endpoint /system-settings/asaas retorna os dados
  const res = await getItem({ route: '/system-settings/asaas' })
  const config = res.success ? res.data : null
  const aiAccessRes = await getItem({ route: '/system-settings/ai-access' })
  // Sem a leitura, abre em desligado: salvar por engano não libera para todos
  const aiAccess = aiAccessRes.success ? aiAccessRes.data : null
  const aiProvidersRes = await getItem({ route: '/ai/providers' })
  const aiProviders = aiProvidersRes.success ? aiProvidersRes.data : []
  // No beta o interruptor é outro: o de sempre não muda
  const onlyBeta = aiAccess?.scope === 'beta'

  return (
    <div className="space-y-5">
      <Topbar title="Integrações do Sistema" label="Super Admin" />
      <div className="space-y-5">
        <AiAccessForm
          initialMode={aiAccess?.mode ?? (aiAccess?.enabled ? 'all' : 'off')}
          initialCompanies={aiAccess?.companies ?? []}
          providers={aiProviders}
          onlyBeta={onlyBeta}
        />
        <AiProviderKeysForm providers={aiProviders} />
        <AiUsageCard />
        <AiQualityCard />
        <AsaasForm initialData={config} />
      </div>
    </div>
  )
}

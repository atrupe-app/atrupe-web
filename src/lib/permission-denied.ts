import { permissionsData } from '@/consts/permissions'

/**
 * O aviso da recusa por permissão (403 PERMISSION_DENIED). A API manda as
 * chaves que faltam; aqui elas viram o nome que a tela de Cargos mostra, e o
 * aviso diz onde liberar. "Você não tem permissão para esta ação." não dizia
 * qual permissão, e o suporte tinha de descobrir no cargo do usuário
 * (Maicol, 15/12/2026).
 */

/** Os nomes das colunas da tela de Cargos. */
const ACTION_NAMES: Record<string, string> = {
  view: 'Visualiza',
  edit: 'Edita',
  create: 'Cria',
  delete: 'Exclui',
  export: 'Exporta',
}

const ROLES_PATH =
  'Configurações › Empresa e sistema › Colaboradores e usuários › Cargos'
const USERS_PATH =
  'Configurações › Empresa e sistema › Colaboradores e usuários'

// Chave que cargos antigos usam para o mesmo item da tela
const LEGACY_ITEMS: Record<string, string> = {
  'sale:other_sellers': 'sale:other_quotation',
}

/**
 * `sale:quotation:create` → `"Vendas › Orçamentos" (Cria)`. Chave fora do
 * catálogo da tela de Cargos devolve `null`.
 */
export function permissionName(key: string): string | null {
  const parts = String(key).split(':')
  if (parts.length < 2) return null
  const action = parts.length >= 3 ? parts[parts.length - 1] : ''
  const rawItem = parts.length >= 3 ? parts.slice(0, -1).join(':') : key
  const [sectionKey, itemKey] = (LEGACY_ITEMS[rawItem] ?? rawItem).split(':')

  const section = permissionsData.find((s) => s.key === sectionKey)
  const item = section?.items.find((i) => i.key === itemKey)
  if (!section || !item) return null

  const name =
    section.section === item.name
      ? `"${item.name}"`
      : `"${section.section} › ${item.name}"`
  const actionName = ACTION_NAMES[action]
  return actionName ? `${name} (${actionName})` : name
}

type DeniedBody = {
  code?: unknown
  permissions?: unknown
  noRole?: unknown
}

/**
 * O texto do aviso a partir do corpo da recusa; `null` quando não é a recusa
 * por permissão ou quando nenhuma chave é da tela de Cargos (fica a mensagem
 * que veio).
 */
export function permissionDeniedMessage(
  body: DeniedBody | null | undefined,
): string | null {
  if (!body || body.code !== 'PERMISSION_DENIED') return null

  if (body.noRole === true) {
    return `Seu usuário está sem cargo, e por isso sem permissões. Quem administra a conta define o cargo em ${USERS_PATH}.`
  }

  const keys = Array.isArray(body.permissions) ? body.permissions : []
  const names = Array.from(
    new Set(
      keys
        .map((key) => permissionName(String(key)))
        .filter((name): name is string => !!name),
    ),
  )
  if (!names.length) return null

  const missing =
    names.length === 1
      ? `Seu cargo não tem a permissão ${names[0]}.`
      : `Seu cargo não tem nenhuma destas permissões: ${names.join(' ou ')}.`
  return `${missing} Quem administra a conta libera em ${ROLES_PATH}.`
}

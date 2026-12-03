import { Topbar } from '@/components/common/Topbar'
import {
  fetchSystemAdminAudit,
  fetchSystemAdmins,
  type AuditFilters,
} from '@/actions/systemAdminAudit'
import { AuditPanel } from './components/AuditPanel'

export function metadata() {
  return {
    title: 'Registro do Super Admin - Sistema',
  }
}

// O registro do Super Admin (super-admin-atendimentos-e-usuarios.md §B,
// 03/12/2026): toda ação que muda algo, feita por um Super Admin, com quem,
// quando, o quê e em qual conta; e quem são os Super Admins, com o nível.
export default async function RegistroPage({
  searchParams,
}: {
  searchParams: AuditFilters
}) {
  const [audit, users] = await Promise.all([
    fetchSystemAdminAudit(searchParams),
    fetchSystemAdmins(),
  ])

  return (
    <div className="space-y-5">
      <Topbar
        title="Registro do Super Admin"
        label="Super Admin"
        classNames={{ title: 'text-white', label: 'bg-[#FF4201]' }}
      />
      <AuditPanel
        page={audit.success ? audit.data : null}
        users={users.success ? users.data : []}
        searchParams={searchParams}
        error={
          !audit.success
            ? 'O registro não carregou. Confira se a API já tem o registro do Super Admin.'
            : null
        }
      />
    </div>
  )
}

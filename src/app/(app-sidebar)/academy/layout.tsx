// Components
import { PlanLogo } from './_components/PlanLogo'
import TopActions from './_components/TopActions'
import { HelpButton } from '@/components/common/HelpButton'

export default function AcademyLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <div className="flex justify-between items-center gap-4 mb-4">
        <PlanLogo />
        <div className="flex items-center gap-4">
          <TopActions />
          <HelpButton />
        </div>
      </div>
      {children}
    </>
  )
}

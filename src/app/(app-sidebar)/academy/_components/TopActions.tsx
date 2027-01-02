'use client'

// Lib
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'

// Components
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'

// Assets
import atrupeAcademy from '@/assets/images/academy-logo.png'

export default function TopActions() {
  const [isAcademyEnabled, setIsAcademyEnabled] = useState(true)
  const { data: session } = useSession()

  useEffect(() => {
    if (!session?.user?.userId) return

    const academyPrefs = JSON.parse(
      localStorage.getItem('academyPreferences') || '{}',
    )
    const isEnabled = academyPrefs[session.user.userId] === true
    setIsAcademyEnabled(isEnabled)
  }, [session?.user?.userId])

  const handleToggleAcademy = (value: boolean) => {
    if (!session?.user?.userId) return

    const academyPrefs = JSON.parse(
      localStorage.getItem('academyPreferences') || '{}',
    )
    academyPrefs[session.user.userId] = value
    localStorage.setItem('academyPreferences', JSON.stringify(academyPrefs))
    setIsAcademyEnabled(value)
  }

  return (
    <>
      {/* O botão "Manual completo" saiu por enquanto (Maicol, 02/01/2027): o
          PDF era o do START antigo, em todos os planos */}
      <Label htmlFor="atrupe-academy">
        <div className="flex items-center gap-3 justify-start shadow bg-white px-6 py-4 rounded-lg border h-14">
          <Switch
            id="atrupe-academy"
            onCheckedChange={handleToggleAcademy}
            checked={isAcademyEnabled}
          />
          <Image src={atrupeAcademy} alt="Atrupe Academy" />
        </div>
      </Label>
    </>
  )
}

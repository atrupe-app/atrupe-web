// A tela-armadilha (SEG-4, 14/12/2026): nenhum menu leva a ela. Para quem
// chega, é uma página que não existe; o registro é feito pelo aviso de tela
// aberta (TrialWatch), que já roda no layout.

// Next
import Link from 'next/link'

// UI
import { Button } from '@/components/ui/button'
import { IconHome } from '@tabler/icons-react'

export function ScreenTrapPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="space-y-4 text-center">
        <p className="text-7xl font-semibold">404</p>
        <p className="text-3xl font-semibold">Página não encontrada</p>
        <Button type="button" asChild LeftIcon={IconHome}>
          <Link href="/">Voltar ao início</Link>
        </Button>
      </div>
    </div>
  )
}

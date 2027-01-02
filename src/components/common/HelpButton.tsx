'use client'

// A ajuda no alto de cada tela (Maicol, 01/01/2027): por enquanto, só o
// suporte no WhatsApp, que era o botão verde no canto de baixo. O vídeo e o
// PDF por tela saíram: o material é da versão antiga

// UI
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Icon } from '@/components/ui/icon'
import { Button } from '@/components/ui/button'

// Components
import { useSuporteWhatsApp } from '@/components/suporte/SuporteWhatsApp'

// Icon
import { IconHelpCircle, IconBrandWhatsapp } from '@tabler/icons-react'

export function HelpButton() {
  const suporte = useSuporteWhatsApp()
  // Sem número no atendimento, não há o que oferecer
  if (!suporte) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          size="iconMd"
          variant="neutralOutline"
          aria-label="Ajuda"
          title="Ajuda"
        >
          <Icon icon={IconHelpCircle} size="md" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <a
            href={suporte}
            target="_blank"
            rel="noopener noreferrer"
            className="cursor-pointer gap-2"
          >
            <Icon
              icon={IconBrandWhatsapp}
              size="md"
              className="text-success-600"
            />
            Falar com o suporte no WhatsApp
          </a>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

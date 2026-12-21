// O desenho do quadro ao lado do formulário de entrada, sem buscar nada: o
// login (AuthSidePanel) e a pré-visualização do Super Admin › Sistema › Tela
// de entrada mostram o mesmo quadro. Com aviso, o aviso; com imagem do Super
// Admin, ela; senão, o quadro padrão (EvolutionPanel, 11/12/2026).

// Next
import Image from 'next/image'

// Components
import { EvolutionPanel } from './EvolutionPanel'
import { LoginNoticeCard } from './LoginNoticeCard'

// Config
import { POSITION_CSS, type LoginPanelImage } from '@/lib/login-panel'

// Type Imports
import type { LoginNotice } from '@/config/login-notice'

interface Props {
  image: LoginPanelImage | null
  notice: LoginNotice | null
}

/** A imagem do Super Admin vai inteira: uma arte já vem com os textos dela. */
function PanelImage({
  image,
  sizes,
}: {
  image: LoginPanelImage
  sizes: string
}) {
  return (
    <Image
      src={image.url}
      alt={image.alt ?? ''}
      fill
      sizes={sizes}
      quality={90}
      className="object-cover"
      style={{ objectPosition: POSITION_CSS[image.position] }}
    />
  )
}

/**
 * O painel de 738×705, à esquerda do cartão. O aumento de 12% de 14/12/2026
 * saiu em 18/12/2026 (pedido do Maicol: a entrada inteira estava grande
 * demais); o cartão encolheu junto, e o painel segue passando dele em cima e
 * embaixo. Mudou a largura, mude o PANEL_WIDTH do FitToWidth.
 */
export function AuthSidePanelView({ image, notice }: Props) {
  return (
    <div className="relative h-[705px] w-[738px] shrink-0 overflow-hidden rounded-[30px] bg-gray-900">
      {notice ? (
        <LoginNoticeCard
          notice={notice}
          className="size-full justify-center rounded-none px-16 pr-36 shadow-none"
        />
      ) : image ? (
        <PanelImage image={image} sizes="738px" />
      ) : (
        <EvolutionPanel />
      )}
    </div>
  )
}

/**
 * No celular e em telas estreitas a entrada fica só com o cartão (18/12/2026):
 * a foto e a imagem do Super Admin não aparecem, porque cortadas numa faixa
 * perdem o texto da arte. O aviso do período continua, acima do cartão.
 */
export function AuthSidePanelCompact({ notice }: Props) {
  if (!notice) return null
  return <LoginNoticeCard notice={notice} className="p-5" />
}

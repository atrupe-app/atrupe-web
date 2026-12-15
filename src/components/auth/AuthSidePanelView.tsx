// O desenho do quadro ao lado do formulário de entrada, sem buscar nada: o
// login (AuthSidePanel) e a pré-visualização do Super Admin › Sistema › Tela
// de entrada mostram o mesmo quadro. Com aviso, o aviso; com imagem do Super
// Admin, ela; senão, o quadro padrão (EvolutionPanel, 11/12/2026).

// Next
import Image from 'next/image'

// Components
import { EvolutionCompact, EvolutionPanel } from './EvolutionPanel'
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
 * O painel de 738×705, à esquerda do cartão, mostrado 12% maior (14/12/2026):
 * o cartão ficou mais alto com a verificação contra robôs, e o painel já não
 * passava dele em cima e embaixo, como no desenho. O `zoom` aumenta o quadro
 * inteiro por igual (foto, textos, aviso ou a imagem do Super Admin), sem
 * mudar as medidas de dentro. Mudou o 1.12, mude o PANEL_ZOOM do FitToWidth.
 */
export function AuthSidePanelView({ image, notice }: Props) {
  return (
    <div className="relative h-[705px] w-[738px] shrink-0 overflow-hidden rounded-[30px] bg-gray-900 [zoom:1.12]">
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

/** O mesmo quadro, acima do cartão, no celular e em telas estreitas. */
export function AuthSidePanelCompact({ image, notice }: Props) {
  if (notice) return <LoginNoticeCard notice={notice} className="p-5" />
  if (image) {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-gray-900">
        <PanelImage image={image} sizes="464px" />
      </div>
    )
  }
  return <EvolutionCompact />
}

// O desenho do quadro ao lado do formulário de entrada, sem buscar nada: o
// login (AuthSidePanel) e a pré-visualização do Super Admin › Sistema › Tela
// de entrada mostram o mesmo quadro. Com aviso, o aviso; com imagem do Super
// Admin, ela; senão, a imagem padrão da marca.

// Next
import Image from 'next/image'

// Components
import { LoginNoticeCard } from './LoginNoticeCard'

// Config
import { AUTH_BRAND } from '@/config/auth-brand'
import { POSITION_CSS, type LoginPanelImage } from '@/lib/login-panel'

// Type Imports
import type { LoginNotice } from '@/config/login-notice'

interface Props {
  image: LoginPanelImage | null
  notice: LoginNotice | null
}

export function AuthSidePanelView({ image, notice }: Props) {
  if (notice) return <LoginNoticeCard notice={notice} />

  if (image) {
    // A imagem do Super Admin vai inteira, sem o degradê da imagem padrão:
    // uma arte de época já vem com as cores e os textos dela
    return (
      <div className="relative aspect-square w-full overflow-hidden rounded-3xl bg-gray-900 shadow-lg">
        <Image
          src={image.url}
          alt={image.alt || AUTH_BRAND.sideImageAlt}
          fill
          priority
          sizes="(min-width: 1024px) 420px, 100vw"
          quality={90}
          className="object-cover"
          style={{ objectPosition: POSITION_CSS[image.position] }}
        />
      </div>
    )
  }

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-3xl bg-gray-900 shadow-lg">
      <Image
        src={AUTH_BRAND.sideImage}
        alt={AUTH_BRAND.sideImageAlt}
        fill
        priority
        sizes="(min-width: 1024px) 420px, 100vw"
        quality={90}
        placeholder="blur"
        className="object-cover"
        style={{ objectPosition: AUTH_BRAND.sideImagePosition }}
      />
      {/* O pé da imagem na cor da marca, como no protótipo */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[38%] bg-[linear-gradient(to_bottom,rgba(181,59,23,0),#b53b17_88%)]"
      />
    </div>
  )
}

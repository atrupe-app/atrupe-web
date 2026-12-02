// O quadro ao lado do formulário de entrada: a imagem padrão da marca
// (AUTH_BRAND.sideImage) ou, quando houver um aviso no período, o aviso
// (src/config/login-notice.ts).

// Next
import Image from 'next/image'

// Components
import { LoginNoticeCard } from './LoginNoticeCard'

// Config
import { AUTH_BRAND } from '@/config/auth-brand'
import { activeLoginNotice } from '@/config/login-notice'

export function AuthSidePanel() {
  const notice = activeLoginNotice()
  if (notice) return <LoginNoticeCard notice={notice} />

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

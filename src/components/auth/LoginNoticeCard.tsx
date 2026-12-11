// O aviso ao lado do formulário de entrada; o conteúdo vem de
// src/config/login-notice.ts. Um cartão pequeno na cor da marca, no lugar da
// foto grande que ocupava metade da tela (pedido do Maicol, 30/11/2026).

// Next
import Image from 'next/image'

// Icon Imports
import { IconArrowUpRight } from '@tabler/icons-react'
import { ICON_SIZE } from '@/lib/icon-sizes'

// Lib
import { cn } from '@/lib/utils'

// Type Imports
import type { LoginNotice } from '@/config/login-notice'

export function LoginNoticeCard({
  notice,
  className,
}: {
  notice: LoginNotice
  className?: string
}) {
  return (
    <aside
      aria-label={notice.eyebrow || 'Aviso'}
      className={cn(
        'relative flex w-full flex-col gap-4 overflow-hidden rounded-3xl bg-[linear-gradient(150deg,#ef4123_0%,#c2361a_55%,#803e70_100%)] p-8 text-white shadow-lg',
        className,
      )}
    >
      {/* Brilho âmbar no canto, como no fundo padrão da Atrupe */}
      <span
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-[radial-gradient(circle,rgba(250,200,73,0.45),transparent_70%)]"
      />
      {notice.image ? (
        <Image
          src={notice.image}
          alt=""
          width={240}
          height={160}
          className="relative h-auto max-h-40 w-auto max-w-[240px] object-contain"
        />
      ) : notice.icon ? (
        <span aria-hidden className="relative text-5xl leading-none">
          {notice.icon}
        </span>
      ) : null}
      <div className="relative space-y-2">
        {notice.eyebrow ? (
          <p className="text-sm font-semibold text-[#fde3a7]">
            {notice.eyebrow}
          </p>
        ) : null}
        <p className="text-2xl font-semibold leading-tight tracking-tight">
          {notice.title}
        </p>
        <p className="text-base leading-relaxed text-white/85">{notice.text}</p>
      </div>
      {notice.link ? (
        <a
          href={notice.link.href}
          target="_blank"
          rel="noreferrer"
          className="relative inline-flex w-fit items-center gap-1 text-sm font-semibold text-white underline-offset-4 hover:underline"
        >
          {notice.link.label}
          <IconArrowUpRight size={ICON_SIZE.sm} aria-hidden />
        </a>
      ) : null}
    </aside>
  )
}

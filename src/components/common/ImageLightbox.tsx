'use client'

// A imagem ampliada (Maicol, 28/12/2026): ao clicar numa imagem do trabalho
// ela abre grande, com uma margem de 5% da tela de cada lado. Com mais de
// uma, as setas (e as do teclado) passam de uma para a outra.

import { useEffect } from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { IconChevronLeft, IconChevronRight, IconX } from '@tabler/icons-react'

import { Icon } from '@/components/ui/icon'

export type LightboxImage = { src: string; name: string }

export function ImageLightbox({
  images,
  index,
  onIndexChange,
}: {
  images: LightboxImage[]
  // A imagem aberta; null fecha
  index: number | null
  onIndexChange: (index: number | null) => void
}) {
  const open = index !== null && !!images[index]
  const many = images.length > 1

  useEffect(() => {
    if (!open || !many) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
      const step = event.key === 'ArrowRight' ? 1 : -1
      onIndexChange(((index ?? 0) + step + images.length) % images.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, many, index, images.length, onIndexChange])

  if (!open) return null
  const image = images[index]
  const move = (step: number) =>
    onIndexChange((index + step + images.length) % images.length)
  const round =
    'flex size-10 items-center justify-center rounded-full bg-white text-gray-800 shadow hover:bg-gray-50'

  return (
    <DialogPrimitive.Root
      open
      onOpenChange={(next) => !next && onIndexChange(null)}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          // O véu escuro é o próprio fundo: cobre também a janela de onde a
          // imagem foi aberta
          className="fixed inset-0 z-[60] outline-none"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.8)' }}
          // Clicar fora da imagem fecha
          onClick={() => onIndexChange(null)}
        >
          <DialogPrimitive.Title className="sr-only">
            {image.name}
          </DialogPrimitive.Title>
          {/* A margem de 5% da tela de cada lado */}
          <div className="absolute inset-x-[5vw] inset-y-[5vh] flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image.src}
              alt={image.name}
              className="size-full rounded-lg object-contain"
              onClick={(event) => event.stopPropagation()}
            />
          </div>
          <button
            type="button"
            aria-label="Fechar a imagem"
            title="Fechar"
            className={`absolute right-3 top-3 ${round}`}
            onClick={() => onIndexChange(null)}
          >
            <Icon icon={IconX} size="md" />
          </button>
          {many && (
            <>
              <button
                type="button"
                aria-label="Imagem anterior"
                title="Anterior"
                className={`absolute left-3 top-1/2 -translate-y-1/2 ${round}`}
                onClick={(event) => {
                  event.stopPropagation()
                  move(-1)
                }}
              >
                <Icon icon={IconChevronLeft} size="md" />
              </button>
              <button
                type="button"
                aria-label="Próxima imagem"
                title="Próxima"
                className={`absolute right-3 top-1/2 -translate-y-1/2 ${round}`}
                onClick={(event) => {
                  event.stopPropagation()
                  move(1)
                }}
              >
                <Icon icon={IconChevronRight} size="md" />
              </button>
              <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-white px-3 py-1 text-xs font-medium text-gray-800">
                {index + 1} de {images.length} · {image.name}
              </span>
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

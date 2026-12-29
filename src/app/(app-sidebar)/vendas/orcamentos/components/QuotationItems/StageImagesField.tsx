'use client'

// As imagens de produção de uma etapa do item (Maicol, 28/12/2026): o que
// aquele setor deve produzir. Mais de uma por etapa; o gerenciador de
// produção mostra a cada setor as da etapa dele. Clicar amplia.

import { useRef, useState } from 'react'
import { IconPhotoPlus, IconX } from '@tabler/icons-react'
import { toast } from 'sonner'

import { uploadFiles } from '@/actions/uploadFiles'
import { ImageLightbox } from '@/components/common/ImageLightbox'
import { Button } from '@/components/ui/button'
import { useImageCompression } from '@/hooks/use-image-compression'
import { errorReason } from '@/lib/error-reason'

export type StageImage = { blockId: string; url: string; name?: string }

// O teto por etapa: a tela continua leve e o orçamento também
const MAX_PER_STAGE = 10

export function StageImagesField({
  blockId,
  stageName,
  images,
  onChange,
}: {
  blockId: string
  stageName: string
  // Só as desta etapa
  images: StageImage[]
  onChange: (images: StageImage[]) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [sending, setSending] = useState(false)
  const [zoom, setZoom] = useState<number | null>(null)
  const { compressImage } = useImageCompression()

  const add = async (files: File[]) => {
    const room = MAX_PER_STAGE - images.length
    if (files.length > room)
      toast.warning(`Cada etapa leva até ${MAX_PER_STAGE} imagens.`)
    setSending(true)
    const added: StageImage[] = []
    try {
      for (const file of files.slice(0, Math.max(room, 0))) {
        // Reduz sozinha (até 1200 px), como as outras imagens do sistema
        const ready = await compressImage(file, 'large')
        const url = await uploadFiles({
          files: [ready],
          setProgresses: () => {},
        })
        if (typeof url !== 'string' || !url)
          throw new Error(`Não foi possível enviar ${file.name}.`)
        added.push({ blockId, url, name: file.name.replace(/\.[^.]+$/, '') })
      }
    } catch (error) {
      toast.error(
        errorReason(
          error,
          'Não foi possível enviar o arquivo agora. Tente de novo.',
        ),
      )
    } finally {
      setSending(false)
      if (added.length) onChange([...images, ...added])
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {images.map((image, position) => (
        <div key={image.url} className="group relative">
          <button
            type="button"
            className="cursor-zoom-in"
            title={`Ampliar: ${image.name || 'imagem'}`}
            aria-label={`Ampliar a imagem ${image.name || position + 1} de ${stageName}`}
            onClick={() => setZoom(position)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image.url}
              alt={image.name || `Imagem ${position + 1}`}
              className="aspect-[4/3] w-20 rounded-lg border border-gray-200 object-cover"
            />
          </button>
          <button
            type="button"
            aria-label={`Tirar a imagem ${image.name || position + 1} de ${stageName}`}
            title="Tirar a imagem"
            className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-error-600 text-white hover:bg-error-700"
            onClick={() => onChange(images.filter((item) => item !== image))}
          >
            {/* eslint-disable-next-line no-restricted-syntax -- marca de controle no canto da miniatura, menor que a escala */}
            <IconX className="size-3" aria-hidden />
          </button>
        </div>
      ))}
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        aria-label={`Imagens para a produção de ${stageName}`}
        onChange={(event) => {
          const files = Array.from(event.target.files || [])
          // O mesmo arquivo pode ser escolhido de novo
          event.target.value = ''
          if (files.length) add(files)
        }}
      />
      {images.length < MAX_PER_STAGE && (
        <Button
          type="button"
          size="sm"
          variant="neutralOutline"
          LeftIcon={IconPhotoPlus}
          isLoading={sending}
          onClick={() => input.current?.click()}
        >
          Adicionar imagens
        </Button>
      )}
      <ImageLightbox
        images={images.map((image, position) => ({
          src: image.url,
          name: image.name || `Imagem ${position + 1}`,
        }))}
        index={zoom}
        onIndexChange={setZoom}
      />
    </div>
  )
}

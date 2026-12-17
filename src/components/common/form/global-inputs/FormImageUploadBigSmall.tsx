'use client'

import { useState, useRef, useEffect } from 'react'
import Image from 'next/image'

// UI
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

// Form
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form'
import { useFormContext } from 'react-hook-form'
import type { Path, Control, FieldValues } from 'react-hook-form'

// Hooks and Libs
import {
  useImageCompression,
  type ImageSize,
  IMAGE_SIZE_SUGGESTION,
} from '@/hooks/use-image-compression'
import { useUploadFile } from '@/hooks/use-upload-file'
import { cn } from '@/lib/utils'

// Icons
import { IconCloudUpload, IconTrash } from '@tabler/icons-react'
import { ICON_SIZE } from '@/components/ui/icon'

// Omitted: import noImage from '@/assets/images/image-placeholder.svg'
// since it's not strictly needed if we don't use it in this layout

interface Props<T extends FieldValues> {
  control: Control<T>
  className?: string
  imageName: Path<T>
  sizeName: Path<T>
  maxSize?: number // in bytes
}

export function FormImageUploadBigSmall<T extends FieldValues>({
  control,
  className,
  imageName,
  sizeName,
}: Props<T>) {
  const [pendingSize, setPendingSize] = useState<ImageSize | null>(null)
  // Sem imagem: o tamanho só é perguntado depois do clique em adicionar
  const [choosing, setChoosing] = useState(false)
  const [uploadingFileName, setUploadingFileName] = useState<string | null>(
    null,
  )

  const fileInputRef = useRef<HTMLInputElement>(null)

  const {
    compressImage,
    isCompressing,
    error: compressionError,
  } = useImageCompression()

  const {
    handleUpload,
    isUploading,
    uploadedFiles,
    setUploadedFiles,
    progresses,
  } = useUploadFile()

  const { watch, setValue } = useFormContext()

  const currentImageUrl = watch(imageName as string)
  const currentImageSize = watch(sizeName as string)

  // Sync internal upload hook tracking state with form
  useEffect(() => {
    if (currentImageUrl && typeof currentImageUrl === 'string') {
      setUploadedFiles(currentImageUrl)
    } else {
      setUploadedFiles(undefined)
    }
  }, [currentImageUrl, setUploadedFiles])

  // Current image constraints
  const currentSize = (currentImageSize as ImageSize) || 'small'
  const previewUrl = uploadedFiles || null

  const handleUploadClick = (size: ImageSize) => {
    setPendingSize(size)
    fileInputRef.current?.click()
  }

  const handleRemoveImage = () => {
    setUploadedFiles(undefined)
    setValue(imageName as string, null, { shouldDirty: true })
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const sizeToUse = pendingSize || 'small'

      // Comprimir imagem baseado no tamanho selecionado
      const compressedFile = await compressImage(file, sizeToUse)
      setUploadingFileName(compressedFile.name)

      // Upload do arquivo comprimido e atualização the ambos os campos do Hook Form
      const res = await handleUpload([compressedFile])
      if (res && res.length > 0) {
        // Let's rely on how FormImageUpload uses it: return `res` which is a string URL or object
        const urlToSave =
          typeof res === 'string'
            ? res
            : (res as { url: string }[])[0]?.url || (res as unknown as string)

        setValue(imageName as string, urlToSave, {
          shouldDirty: true,
          shouldValidate: true,
        })
        setValue(sizeName as string, sizeToUse, {
          shouldDirty: true,
          shouldValidate: true,
        })
      }
    } catch {
      // O hook de compressão e upload reporta seus próprios erros no toast
    } finally {
      setPendingSize(null)
      setUploadingFileName(null)
      setChoosing(false)
    }

    // Limpar input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const isLoading = isCompressing || isUploading
  const uploadProgress = uploadingFileName
    ? progresses?.[uploadingFileName] || 0
    : 0

  return (
    <div className={cn('flex flex-col gap-6 w-full', className)}>
      <FormField
        control={control}
        name={imageName}
        render={() => (
          <FormItem className="w-full">
            <FormControl>
              <div className="w-full">
                {previewUrl || isLoading ? (
                  // A imagem ocupa o quadro; embaixo, só o tamanho e a lixeira.
                  <div className="flex w-full flex-col gap-2">
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-gray-300 bg-gray-50">
                      {previewUrl ? (
                        <Image
                          src={previewUrl}
                          alt="Imagem do produto"
                          fill
                          sizes="(min-width: 640px) 240px, 100vw"
                          loading="lazy"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full animate-pulse flex-col items-center justify-center gap-2 bg-brand-50">
                          <IconCloudUpload
                            aria-hidden
                            className="text-brand-500 opacity-50"
                          />
                          <p className="text-sm font-medium text-gray-700">
                            {isCompressing
                              ? 'Comprimindo imagem...'
                              : `Enviando... ${Math.floor(uploadProgress)}%`}
                          </p>
                        </div>
                      )}
                    </div>
                    {previewUrl && (
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="neutralLight">
                          {currentSize === 'small'
                            ? 'Imagem pequena'
                            : 'Imagem grande'}
                        </Badge>
                        <Button
                          type="button"
                          variant="neutralLight"
                          size="icon"
                          onClick={handleRemoveImage}
                          disabled={isLoading}
                        >
                          <IconTrash size={ICON_SIZE.md} aria-hidden="true" />
                          <span className="sr-only">Remover imagem</span>
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 w-full">
                    {/* Sem imagem, o quadro mostra só o convite; o tamanho
                        (pequena ou grande) é perguntado quando a pessoa vai
                        adicionar (Maicol, 17/12/2026) */}
                    {choosing || isLoading ? (
                      <div className="flex min-h-[196px] w-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-brand-300 bg-white p-3 text-center">
                        <p className="text-sm font-semibold text-brand-700">
                          Selecione o tamanho para adicionar arquivo
                        </p>
                        <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
                          <div className="flex flex-col items-center gap-1">
                            <Button
                              type="button"
                              variant="neutralOutline"
                              size="sm"
                              onClick={() => handleUploadClick('small')}
                              disabled={isLoading}
                              isLoading={
                                (isCompressing || isUploading) &&
                                pendingSize === 'small'
                              }
                            >
                              Imagem pequena
                            </Button>
                            <span className="text-xs font-medium text-gray-500">
                              {IMAGE_SIZE_SUGGESTION.small}
                            </span>
                          </div>
                          <div className="flex flex-col items-center gap-1">
                            <Button
                              type="button"
                              variant="neutralOutline"
                              size="sm"
                              onClick={() => handleUploadClick('large')}
                              disabled={isLoading}
                              isLoading={
                                (isCompressing || isUploading) &&
                                pendingSize === 'large'
                              }
                            >
                              Imagem grande
                            </Button>
                            <span className="text-xs font-medium text-gray-500">
                              {IMAGE_SIZE_SUGGESTION.large}
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setChoosing(true)}
                        className="group flex min-h-[196px] w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-brand-300 bg-white p-3 text-center hover:bg-brand-25"
                      >
                        <span className="text-sm font-semibold text-brand-700">
                          Adicionar imagem
                        </span>
                        <span className="text-xs text-gray-500">
                          PNG ou JPG - proporção 4:3
                        </span>
                      </button>
                    )}

                    {compressionError && (
                      <p className="text-xs text-red-500">{compressionError}</p>
                    )}
                  </div>
                )}
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Input hidden */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
        disabled={isLoading}
      />
    </div>
  )
}

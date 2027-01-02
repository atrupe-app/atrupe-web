import { useEffect, useState } from 'react'

// UI component Imports
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form'
import { FileUploader } from '@/components/ui/file-uploader'
import { useUploadFile } from '@/hooks/use-upload-file'
import {
  useImageCompression,
  type ImageSize,
  IMAGE_SIZE_SUGGESTION,
} from '@/hooks/use-image-compression'

// Lib Imports
import { cn } from '@/lib/utils'

// Type Imports
import type { Path, Control, FieldValues } from 'react-hook-form'

import { IconTrash } from '@tabler/icons-react'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { LOADING_OVERLAY, LoadingMessage } from '@/components/ui/spinner'

interface Props<T extends FieldValues> {
  control: Control<T>
  name: Path<T>
  className?: string
  maxHeight?: string
  /** A caixa de enviar ocupa a altura toda de quem a contém */
  fill?: boolean
  /** Só o convite e o formato, como no cadastro do produto: caixa pequena */
  compact?: boolean
  customHelpText?: string
  maxSize?: number
  /**
   * Reduz a imagem antes de enviar, como no cadastro de produtos: aceita até
   * 10 MB e o sistema deixa no tamanho certo. Sem isso, vale o maxSize, e
   * a foto acima dele é recusada
   */
  compress?: ImageSize
  /** Avisa quando o envio começa e termina, para a tela segurar o salvar */
  onBusyChange?: (busy: boolean) => void
}

/** O que a foto aceita: PDF e SVG não abrem como imagem no sistema. */
const ACCEPTED_IMAGES = {
  'image/png': [],
  'image/jpeg': [],
  'image/webp': [],
}

export function ProductImageUpload<T extends FieldValues>({
  name,
  control,
  className,
  maxHeight,
  fill,
  compact,
  customHelpText,
  maxSize = 1024 * 50, // 50KB
  compress,
  onBusyChange,
}: Props<T>) {
  const { handleUpload, isUploading, setUploadedFiles, uploadedFiles } =
    useUploadFile()
  const {
    compressImage,
    isCompressing,
    error: compressionError,
  } = useImageCompression()
  const { _formValues } = control
  // A imagem enviada aparece só depois de baixar: até lá, o aviso de carregando
  const [loadedSrc, setLoadedSrc] = useState<string>()

  useEffect(() => {
    const imageUrl = _formValues.imageUrl || _formValues.avatarUrl
    if (imageUrl !== undefined) {
      setUploadedFiles(imageUrl as unknown as string)
    }
    return () => {
      setUploadedFiles(undefined)
    }
  }, [_formValues, setUploadedFiles])

  const handleDelete = () => {
    setUploadedFiles(undefined)
    _formValues.imageUrl = ''
    _formValues.avatarUrl = ''
  }
  return (
    <div className="w-full h-full relative">
      {!uploadedFiles && (
        <FormField
          control={control}
          name={name}
          render={({ field }) => (
            <FormItem className={cn('w-full h-full', className)}>
              <FormControl className={cn('w-full !h-72', maxHeight)}>
                <FileUploader
                  multiple={false}
                  maxFileCount={1}
                  accept={ACCEPTED_IMAGES}
                  // Com a redução, quem recusa acima de 10 MB é o
                  // compressImage, com o tamanho da imagem e a sugestão
                  maxSize={compress ? Infinity : maxSize}
                  onUpload={async (files: File[]) => {
                    onBusyChange?.(true)
                    try {
                      let toSend = files
                      if (compress) {
                        try {
                          toSend = await Promise.all(
                            files.map((file) => compressImage(file, compress)),
                          )
                        } catch {
                          // O erro aparece abaixo da caixa (compressionError)
                          return
                        }
                      }
                      const res = await handleUpload(toSend)
                      if (res) field.onChange(res)
                    } finally {
                      onBusyChange?.(false)
                    }
                  }}
                  customHelpText={
                    customHelpText ??
                    (compress
                      ? `PNG ou JPG - proporção 4:3\n${IMAGE_SIZE_SUGGESTION[compress]}`
                      : undefined)
                  }
                  disabled={isUploading || isCompressing}
                  className={cn(className)}
                  fill={fill}
                  compact={compact}
                />
              </FormControl>
              <FormMessage />
              {compressionError && (
                <p className="text-xs text-error">{compressionError}</p>
              )}
            </FormItem>
          )}
        />
      )}
      {!uploadedFiles && (isUploading || isCompressing) && (
        <LoadingMessage className={LOADING_OVERLAY}>
          Enviando a imagem…
        </LoadingMessage>
      )}
      {uploadedFiles && uploadedFiles?.length > 0 && (
        <div className="w-full h-full">
          <div className="w-full h-full flex justify-between px-2 absolute top-3 mx-auto z-10">
            {/* <Badge className="rounded-md !px-3 " variant={'default'}>
              Alterar imagem
            </Badge> */}
            <div></div>
            <Button
              type="button"
              size="iconSm"
              variant="neutralLight"
              onClick={handleDelete}
              RightIcon={IconTrash}
            />
          </div>

          <Image
            src={(uploadedFiles as unknown as string) || ''}
            alt="Product"
            fill
            className="rounded-lg object-contain"
            onLoad={() => setLoadedSrc(uploadedFiles)}
            onError={() => setLoadedSrc(uploadedFiles)}
          />
          {loadedSrc !== uploadedFiles && (
            <LoadingMessage className={LOADING_OVERLAY}>
              Carregando a imagem…
            </LoadingMessage>
          )}
        </div>
      )}
    </div>
  )
}

import imageCompression from 'browser-image-compression'
import { useState, useCallback } from 'react'

export type ImageSize = 'small' | 'large' | 'header' | 'logo'

const COMPRESSION_CONFIG = {
  small: {
    maxSizeMB: 0.05, // ~50KB
    maxWidthOrHeight: 400,
    useWebWorker: true,
    initialQuality: 0.6,
  },
  large: {
    maxSizeMB: 0.5, // ~500KB
    maxWidthOrHeight: 1200,
    useWebWorker: true,
    initialQuality: 0.8,
  },
  // O logotipo e o símbolo da empresa: PNG guarda o fundo transparente
  logo: {
    maxSizeMB: 0.1, // ~100KB
    maxWidthOrHeight: 600,
    useWebWorker: true,
    initialQuality: 0.9,
  },
  // O cabeçalho dos documentos: a largura da folha A4 em 300 dpi
  header: {
    maxSizeMB: 0.5, // ~500KB
    maxWidthOrHeight: 2480,
    useWebWorker: true,
    initialQuality: 0.85,
  },
} as const

/**
 * O cabeçalho personalizado (23/12/2026) ocupa a largura da folha, 210 mm;
 * a altura sai da proporção da imagem e vale de 20 a 30 mm (25 sugerido).
 */
export const HEADER_HEIGHT_MM = { min: 20, max: 30, ideal: 25 } as const
const SHEET_WIDTH_MM = 210
const HEADER_WIDTH_PX = 2480
const pxFor = (mm: number) =>
  Math.round((HEADER_WIDTH_PX * mm) / SHEET_WIDTH_MM)

/** Abaixo desta largura, a imagem sai borrada na impressão. */
const HEADER_MIN_WIDTH_PX = 1240

/** A largura da imagem e a altura que ela terá no documento, em mm. */
async function headerMeasure(
  file: File,
): Promise<{ width: number; mm: number } | null> {
  try {
    const bitmap = await createImageBitmap(file)
    const measure = {
      width: bitmap.width,
      mm: (SHEET_WIDTH_MM * bitmap.height) / bitmap.width,
    }
    bitmap.close()
    return measure
  } catch {
    return null
  }
}

const MAX_INPUT_SIZE_MB = 10

// Sugestão mostrada ao usuário (dobro do tamanho final da compressão)
export const IMAGE_SIZE_SUGGESTION: Record<ImageSize, string> = {
  small: '200×150px · 100 KB',
  large: '540×405px · 1 MB',
  logo: '600 px de largura · 1 MB',
  header: `${HEADER_WIDTH_PX}×${pxFor(HEADER_HEIGHT_MM.ideal)}px (210 × ${HEADER_HEIGHT_MM.ideal} mm) · até 1 MB`,
}

const IMAGE_SIZE_LABEL: Record<ImageSize, string> = {
  small: 'pequena',
  large: 'grande',
  logo: 'da marca',
  header: 'do cabeçalho',
}

function formatMB(bytes: number): string {
  return (bytes / (1024 * 1024)).toLocaleString('pt-BR', {
    maximumFractionDigits: 1,
  })
}

export function useImageCompression() {
  const [isCompressing, setIsCompressing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const compressImage = useCallback(
    async (file: File, size: ImageSize): Promise<File> => {
      setError(null)

      // Validar tamanho máximo de entrada
      if (file.size > MAX_INPUT_SIZE_MB * 1024 * 1024) {
        const errorMsg = `Esta imagem tem ${formatMB(file.size)} MB e o máximo é ${MAX_INPUT_SIZE_MB} MB. Sugestão para a imagem ${IMAGE_SIZE_LABEL[size]}: ${IMAGE_SIZE_SUGGESTION[size]}.`
        setError(errorMsg)
        throw new Error(errorMsg)
      }

      // Verificar se é uma imagem
      if (!file.type.startsWith('image/')) {
        const errorMsg = 'Arquivo deve ser uma imagem'
        setError(errorMsg)
        throw new Error(errorMsg)
      }

      // O cabeçalho só entra entre 20 e 30 mm de altura: fora disso, o aviso
      // diz a altura que ficaria e a medida que serve
      if (size === 'header') {
        const measure = await headerMeasure(file)
        if (measure && measure.width < HEADER_MIN_WIDTH_PX) {
          const errorMsg = `Esta imagem tem ${measure.width} px de largura e sairia borrada na impressão. Use pelo menos ${HEADER_MIN_WIDTH_PX} px (o ideal é ${HEADER_WIDTH_PX} × ${pxFor(HEADER_HEIGHT_MM.ideal)} px).`
          setError(errorMsg)
          throw new Error(errorMsg)
        }
        const mm = measure?.mm ?? null
        if (
          mm !== null &&
          (mm < HEADER_HEIGHT_MM.min - 0.05 || mm > HEADER_HEIGHT_MM.max + 0.05)
        ) {
          const errorMsg = `Esta imagem ficaria com ${mm.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mm de altura no documento. Use de ${HEADER_HEIGHT_MM.min} a ${HEADER_HEIGHT_MM.max} mm: com ${HEADER_WIDTH_PX} px de largura, a altura vai de ${pxFor(HEADER_HEIGHT_MM.min)} a ${pxFor(HEADER_HEIGHT_MM.max)} px (o ideal é ${pxFor(HEADER_HEIGHT_MM.ideal)} px).`
          setError(errorMsg)
          throw new Error(errorMsg)
        }
      }

      setIsCompressing(true)

      try {
        // PDFs (react-pdf) só suportam PNG e JPG: converter outros formatos
        // (ex: WebP) na compressão. PNG é mantido para preservar transparência.
        const outputType =
          file.type === 'image/png' ||
          (size === 'logo' && file.type !== 'image/jpeg')
            ? 'image/png'
            : 'image/jpeg'

        const compressedFile = await imageCompression(file, {
          ...COMPRESSION_CONFIG[size],
          fileType: outputType,
        })

        // Retornar com o nome original mas extensão correta
        const extension = compressedFile.type.split('/')[1] || 'jpg'
        const baseName = file.name.replace(/\.[^/.]+$/, '')
        const newFileName = `${baseName}.${extension}`

        return new File([compressedFile], newFileName, {
          type: compressedFile.type,
        })
      } catch (err) {
        console.error('Erro ao reduzir a imagem:', err)
        const errorMsg =
          'Não foi possível ler esta imagem. Salve em PNG ou JPG e envie de novo.'
        setError(errorMsg)
        throw err
      } finally {
        setIsCompressing(false)
      }
    },
    [],
  )

  const getFileSizeFormatted = useCallback((bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }, [])

  return {
    compressImage,
    isCompressing,
    error,
    getFileSizeFormatted,
    maxInputSizeMB: MAX_INPUT_SIZE_MB,
  }
}

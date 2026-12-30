// O áudio e a foto do pedido no navegador (15/12/2026). O áudio gravado vira
// WAV mono de 16 kHz, porque o provedor não lê o WebM que o navegador grava.
// A foto é reduzida antes de subir. O servidor recusa arquivo acima de 4 MB e
// não guarda nada: devolve o texto para a pessoa conferir.

export const AI_MEDIA_MAX_BYTES = 4 * 1024 * 1024

// 2 minutos de WAV a 16 kHz, 16 bits, mono: 3,84 MB, abaixo do limite
export const AI_RECORD_MAX_SECONDS = 120

const TARGET_RATE = 16000
const IMAGE_MAX_SIDE = 1600

// O que o "Anexar" aceita: o áudio do WhatsApp chega como .ogg ou .opus
export const AI_AUDIO_ACCEPT =
  'audio/*,.ogg,.oga,.opus,.mp3,.m4a,.aac,.wav,.flac,.aif,.aiff'
export const AI_IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,.heic,.heif'

export const isImageFile = (file: File) =>
  file.type.startsWith('image/') ||
  /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)

/** "0:07 / 2:00" */
export const recordingTime = (seconds: number) => {
  const format = (value: number) =>
    `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`
  return `${format(seconds)} / ${format(AI_RECORD_MAX_SECONDS)}`
}

/** Junta o que o microfone gravou, reduz para 16 kHz e monta o WAV de 16 bits. */
export function encodeWav(chunks: Float32Array[], sampleRate: number): Blob {
  const length = chunks.reduce((sum, chunk) => sum + chunk.length, 0)
  const input = new Float32Array(length)
  let offset = 0
  for (const chunk of chunks) {
    input.set(chunk, offset)
    offset += chunk.length
  }

  const rate = Math.min(sampleRate, TARGET_RATE)
  const samples = downsample(input, sampleRate, rate)
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)
  const text = (at: number, value: string) => {
    for (let i = 0; i < value.length; i++) {
      view.setUint8(at + i, value.charCodeAt(i))
    }
  }

  text(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  text(8, 'WAVE')
  text(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) {
    const sample = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(
      44 + i * 2,
      sample < 0 ? sample * 0x8000 : sample * 0x7fff,
      true,
    )
  }
  return new Blob([buffer], { type: 'audio/wav' })
}

// A média de cada janela: basta para a voz e evita o chiado da decimação seca
function downsample(input: Float32Array, from: number, to: number) {
  if (from <= to) return input
  const ratio = from / to
  const output = new Float32Array(Math.floor(input.length / ratio))
  for (let i = 0; i < output.length; i++) {
    const start = Math.floor(i * ratio)
    const end = Math.min(Math.floor((i + 1) * ratio), input.length)
    let sum = 0
    for (let j = start; j < end; j++) sum += input[j]
    output[i] = end > start ? sum / (end - start) : 0
  }
  return output
}

/**
 * Reduz a foto para no máximo 1600 px no lado maior, em JPEG. O que o
 * navegador não abre (HEIC fora do Safari) vai como veio.
 */
export async function shrinkImage(file: File): Promise<File> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const scale = Math.min(
      1,
      IMAGE_MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight),
    )
    if (scale === 1 && file.type === 'image/jpeg') return file

    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.naturalWidth * scale)
    canvas.height = Math.round(image.naturalHeight * scale)
    const context = canvas.getContext('2d')
    if (!context) return file
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.85),
    )
    if (!blob) return file
    const name = file.name.replace(/\.[^.]+$/, '') || 'foto'
    return new File([blob], `${name}.jpg`, { type: 'image/jpeg' })
  } catch {
    return file
  } finally {
    URL.revokeObjectURL(url)
  }
}

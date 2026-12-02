// Cores prontas da escolha da cor da marca (o cinza serve à marca sem cor). Nenhuma dispara aviso de cor de
// significado; o amarelo dispara o de cor clara, de propósito (é o caso comum
// de gráfica e serve de exemplo).
export const BRAND_PRESETS = [
  { name: 'Cor padrão', hex: '#EF4123' },
  { name: 'Azul', hex: '#1D3F9E' },
  { name: 'Céu', hex: '#0284C7' },
  { name: 'Petróleo', hex: '#0F6E78' },
  { name: 'Floresta', hex: '#1B6B3A' },
  { name: 'Roxo', hex: '#6D28D9' },
  { name: 'Fúcsia', hex: '#A21CAF' },
  { name: 'Amarelo', hex: '#F7C600' },
  { name: 'Cinza', hex: '#52525B' },
] as const

/** A cor que vale sem tema salvo. */
export const ATRUPE_BRAND = BRAND_PRESETS[0].hex

// A foto na lista, em 4:3 como nas listas da produção; sem foto, o quadro
// vazio do item do orçamento, para os nomes ficarem alinhados

import { IconPhoto } from '@tabler/icons-react'
import { ICON_SIZE } from '@/components/ui/icon'

export function ItemPhoto({ url, name }: { url: string | null; name: string }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={name}
      className="aspect-[4/3] w-12 shrink-0 rounded-md border border-gray-200 object-cover"
    />
  ) : (
    <span
      aria-hidden
      className="grid aspect-[4/3] w-12 shrink-0 place-items-center rounded-md border border-gray-200 bg-gray-50 text-gray-300"
    >
      <IconPhoto size={ICON_SIZE.sm} />
    </span>
  )
}

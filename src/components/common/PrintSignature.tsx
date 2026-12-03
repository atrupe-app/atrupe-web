'use client'

import { useSession } from 'next-auth/react'
import {
  formatExportSignature,
  formatGeneratedAt,
} from '@/lib/export-signature'

interface Props {
  /** 'completa': conta, usuário e data (documentos internos); 'data': só a data (o que vai ao cliente). */
  modo?: 'completa' | 'data'
}

/**
 * A identificação de quem imprimiu (SEG-3, 03/12/2026), só na impressão:
 * entra no fim da área impressa das telas que usam window.print.
 */
export function PrintSignature({ modo = 'completa' }: Props) {
  const { data: session } = useSession()
  const line =
    modo === 'completa'
      ? formatExportSignature({
          company: session?.company?.name || '',
          user: session?.user?.name || session?.user?.email || '',
          date: new Date(),
        })
      : formatGeneratedAt()
  return <p className="hidden pt-4 text-xs text-gray-500 print:block">{line}</p>
}

'use client'

import { useSession } from 'next-auth/react'
import type { ExportSignature } from '@/lib/export-signature'

/** A identificação da exportação (SEG-3), lida da sessão, na hora de gerar. */
export function useExportSignature() {
  const { data: session } = useSession()
  return (): ExportSignature => ({
    company: session?.company?.name || '',
    user: session?.user?.name || session?.user?.email || '',
    date: new Date(),
  })
}

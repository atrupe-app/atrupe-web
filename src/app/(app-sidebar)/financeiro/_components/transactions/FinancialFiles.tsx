'use client'

// Os arquivos do lançamento (ARQ-1; Maicol, 27 e 28/11/2026): boleto, nota e
// comprovante de pagamento ou recebimento, com quem subiu e quando. É o
// mesmo armazenamento e o mesmo jeito dos arquivos da O.S. (até 20 MB por
// arquivo, dentro do espaço da empresa). Do LITE em diante. Vê quem vê o
// financeiro; acrescenta e apaga quem edita.

import { useCallback, useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { toast } from 'sonner'

import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { PermissionGate } from '@/components/common/PermissionGate'

import {
  formatBytes,
  deleteFinancialFile,
  fetchFinancialFiles,
  uploadFinancialFile,
  type FinancialFile,
  type ProductionStorage,
} from '@/lib/production-upload'

import { IconPaperclip, IconTrash } from '@tabler/icons-react'

const when = (value: string) =>
  new Date(value).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })

export function FinancialFiles({
  type,
  entryId,
  locked,
}: {
  type: 'payable' | 'receivable'
  entryId: string
  // O lançamento cancelado só mostra o que já tem
  locked?: boolean
}) {
  const { data: session } = useSession()
  const token = session?.accessToken
  const [files, setFiles] = useState<FinancialFile[]>([])
  const [storage, setStorage] = useState<ProductionStorage | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [chosen, setChosen] = useState<File[]>([])
  const [sending, setSending] = useState<string | null>(null)
  const [inputKey, setInputKey] = useState(0)
  const edit = [`financial:${type}:edit`, 'financial:flow:edit']

  const load = useCallback(async () => {
    const res = await fetchFinancialFiles(token, type, entryId)
    if (res) {
      setFiles(Array.isArray(res.files) ? res.files : [])
      setStorage(res.storage)
    }
    setLoaded(true)
  }, [token, type, entryId])

  useEffect(() => {
    if (token) load()
  }, [token, load])

  const send = async () => {
    for (let index = 0; index < chosen.length; index++) {
      setSending(`${index + 1} de ${chosen.length}`)
      const res = await uploadFinancialFile({
        token,
        kind: type,
        id: entryId,
        file: chosen[index],
        storage,
      })
      if (!res.success) {
        toast.error(res.message)
        break
      }
    }
    setSending(null)
    setChosen([])
    setInputKey((value) => value + 1)
    await load()
  }

  const remove = async (file: FinancialFile) => {
    const res = await deleteFinancialFile(token, type, entryId, file.id)
    if (!res.success) return toast.error(res.message)
    toast.success(res.message)
    await load()
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-gray-800">Arquivos</p>
      {!locked && (
        <PermissionGate permissions={edit}>
          <div className="flex flex-wrap items-end gap-3">
            <Input
              key={inputKey}
              type="file"
              multiple
              aria-label="Escolher arquivos"
              className="max-w-sm"
              onChange={(event) =>
                setChosen(Array.from(event.target.files || []))
              }
            />
            <Button
              type="button"
              variant="neutralOutline"
              LeftIcon={IconPaperclip}
              disabled={!chosen.length || !!sending}
              onClick={send}
            >
              {sending ? `Enviando ${sending}` : 'Acrescentar'}
            </Button>
            {storage && (
              <span className="text-xs text-gray">
                Até {formatBytes(storage.maxFileBytes)} por arquivo
              </span>
            )}
          </div>
        </PermissionGate>
      )}

      {loaded && !files.length && (
        <p className="text-sm text-gray">
          Nenhum arquivo. Guarde aqui o boleto, a nota e o comprovante.
        </p>
      )}

      {!!files.length && (
        <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
          {files.map((file) => (
            <li
              key={file.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-sm"
            >
              {file.url ? (
                <a
                  href={file.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-brand-700 hover:underline"
                >
                  {file.fileName}
                </a>
              ) : (
                <span className="font-medium">{file.fileName}</span>
              )}
              <span className="text-xs text-gray">
                {formatBytes(file.size)} · {file.uploadedBy},{' '}
                {when(file.uploadedAt)}
              </span>
              {!locked && (
                <PermissionGate permissions={edit}>
                  <button
                    type="button"
                    className="ml-auto text-gray hover:text-error-700"
                    onClick={() => remove(file)}
                  >
                    <Icon icon={IconTrash} size="sm" label="Apagar arquivo" />
                  </button>
                </PermissionGate>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

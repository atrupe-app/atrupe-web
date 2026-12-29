'use client'

import './globals.css'

interface GlobalErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

/**
 * A pane que escapa do `error.tsx`: erro na moldura do sistema (provedores,
 * avisos, diálogos). Sem este arquivo o navegador mostrava só "Application
 * error: a client-side exception has occurred", sem dizer o que quebrou nem
 * o que fazer (Maicol, 15/12/2026). Sem componentes do sistema: aqui a
 * moldura já caiu, e a tela não pode depender dela.
 */
export default function GlobalError({ error, reset }: GlobalErrorProps) {
  const detail = [error?.message, error?.digest && `código ${error.digest}`]
    .filter(Boolean)
    .join(' · ')

  return (
    <html lang="pt-BR">
      <body className="min-h-screen flex flex-col items-center justify-center gap-6 p-6 text-center">
        <h2 className="text-xl font-semibold">Esta tela encontrou um erro</h2>
        <p className="max-w-md text-sm text-gray-600">
          Recarregue a página. Se o erro voltar, envie ao suporte o texto abaixo
          e diga o que estava fazendo.
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-md border px-4 py-2 text-sm font-medium"
          >
            Recarregar
          </button>
          <a
            href="/"
            className="rounded-md border px-4 py-2 text-sm font-medium"
          >
            Voltar ao início
          </a>
        </div>
        <p className="max-w-xl break-words rounded-md bg-gray-100 px-3 py-2 font-mono text-xs text-gray-700">
          {detail || 'Erro sem descrição'}
        </p>
      </body>
    </html>
  )
}

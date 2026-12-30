'use client'

// A resposta do assistente em Markdown (15/12/2026): listas, negrito,
// tabelas e os links para os registros que a consulta devolveu. O link
// interno abre a tela no próprio sistema; o externo só abre para os
// endereços da lista (os vídeos da ajuda), e o resto fica como texto.

import type { ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'

const EXTERNAL_HOSTS = [
  'atrupe.com.br',
  'vimeo.com',
  'youtube.com',
  'youtu.be',
  'converteai.net',
]

const LINK_CLASS =
  'font-medium text-brand-700 underline underline-offset-2 hover:text-brand-800'

// Um caminho do próprio sistema: "/vendas/orcamentos/…", nunca "//outro.site"
// nem as rotas que não são tela (a API, a saída)
const isInternal = (href: string) =>
  /^\/(?![/\\])\S*$/.test(href) && !/^\/(api|logout)(\/|\?|$)/.test(href)

const isAllowedExternal = (href: string) => {
  try {
    const url = new URL(href)
    return (
      url.protocol === 'https:' &&
      EXTERNAL_HOSTS.some(
        (host) => url.hostname === host || url.hostname.endsWith('.' + host),
      )
    )
  } catch {
    return false
  }
}

export function AiMarkdown({
  content,
  onNavigate,
}: {
  content: string
  // Abre a tela do link interno (e fecha a janela do assistente)
  onNavigate: (href: string) => void
}) {
  const components: Components = {
    a: ({ href, children }) => {
      if (href && isInternal(href)) {
        return (
          <a
            href={href}
            className={LINK_CLASS}
            onClick={(event) => {
              // Ctrl/Cmd + clique abre em outra aba, como qualquer link
              if (
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              ) {
                return
              }
              event.preventDefault()
              onNavigate(href)
            }}
          >
            {children}
          </a>
        )
      }
      if (href && isAllowedExternal(href)) {
        return (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className={LINK_CLASS}
          >
            {children}
          </a>
        )
      }
      return <span>{children}</span>
    },
    p: ({ children }) => (
      <p className="my-2 first:mt-0 last:mb-0">{children}</p>
    ),
    ul: ({ children }) => (
      <ul className="my-2 list-disc space-y-1 pl-5 first:mt-0 last:mb-0">
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol className="my-2 list-decimal space-y-1 pl-5 first:mt-0 last:mb-0">
        {children}
      </ol>
    ),
    li: ({ children }) => <li className="pl-0.5">{children}</li>,
    strong: ({ children }) => (
      <strong className="font-semibold text-gray-900">{children}</strong>
    ),
    // O título vira uma linha em destaque: a janela é pequena
    h1: Heading,
    h2: Heading,
    h3: Heading,
    h4: Heading,
    h5: Heading,
    h6: Heading,
    blockquote: ({ children }) => (
      <blockquote className="my-2 border-l-2 border-gray-300 pl-3 text-gray-600">
        {children}
      </blockquote>
    ),
    code: ({ children }) => (
      <code className="rounded bg-gray-100 px-1 py-0.5 text-xs">
        {children}
      </code>
    ),
    pre: ({ children }) => (
      <pre className="my-2 overflow-x-auto whitespace-pre-wrap rounded-md bg-gray-100 p-2 text-xs">
        {children}
      </pre>
    ),
    hr: () => <hr className="my-3 border-gray-200" />,
    // overflow-auto, e não overflow-x-auto: o globals.css reserva o espaço da
    // barra em toda div, menos nessa classe, e a tabela não chegava à borda
    table: ({ children }) => (
      <div className="my-2 overflow-auto rounded-md border border-gray-200">
        <table className="w-full border-collapse text-left text-xs">
          {children}
        </table>
      </div>
    ),
    thead: ({ children }) => <thead className="bg-gray-50">{children}</thead>,
    // O `style` traz o alinhamento da coluna (os valores vêm à direita)
    th: ({ children, style }) => (
      <th
        style={style}
        className="border-b border-gray-200 px-2 py-1.5 font-semibold text-gray-700"
      >
        {children}
      </th>
    ),
    td: ({ children, style }) => (
      <td
        style={style}
        className="border-b border-gray-100 px-2 py-1.5 align-top"
      >
        {children}
      </td>
    ),
    // O modelo não mostra imagem
    img: () => null,
  }

  return (
    <div className="break-words">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  )
}

function Heading({ children }: { children?: ReactNode }) {
  return (
    <p className="my-2 font-semibold text-gray-900 first:mt-0 last:mb-0">
      {children}
    </p>
  )
}

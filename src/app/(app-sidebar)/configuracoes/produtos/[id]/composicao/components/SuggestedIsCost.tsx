// O aviso no lugar do botão "Usar preço sugerido" quando o sugerido não passa
// do custo (29/12/2026): usá-lo gravava uma venda sem margem.

import Link from 'next/link'

export function SuggestedIsCost() {
  return (
    <span className="text-xs text-warning-700">
      O sugerido não passa do custo. Preencha impostos e margem na Precificação
      ou o preço dos recursos.{' '}
      <Link
        href="/precificacao/resumo"
        className="font-semibold underline underline-offset-2"
      >
        Abrir a Precificação
      </Link>
    </span>
  )
}

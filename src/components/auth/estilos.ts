// As medidas do formulário de entrada (desenho de 11/12/2026, reduzidas em
// 18/12/2026): campos de 42 px e botão de 48 px, com cantos de 8 px. O resto do sistema segue os controles
// do Fluent (32 px, 4 px).

/** Campo de texto (FormInput/Input), com ou sem ícone. */
export const AUTH_FIELD =
  'h-[42px] rounded-lg border-b-gray-300 shadow-xs aria-[invalid=true]:border-b-error-300 has-[[aria-invalid=true]]:border-b-error-300 focus-visible:border-brand-300 focus-visible:shadow-[0_0_0_4px_var(--brand-100)] focus-within:border-brand-300 focus-within:shadow-[0_0_0_4px_var(--brand-100)]'

/** O botão principal do cartão, com a seta junto do texto. */
export const AUTH_BUTTON =
  'h-12 w-full rounded-lg px-6 text-base [&_svg]:ml-0 disabled-idle:!text-gray-500'

// Entrar com Google ou Microsoft, como no protótipo da entrada (ago/2026),
// no login e no cadastro. Ainda sem integração no servidor: os botões
// aparecem desativados, com "Em breve", para a tela já ter o lugar deles
// (01/12/2026). O divisor abaixo leva o texto de cada tela.

const GoogleMark = () => (
  <svg viewBox="0 0 18 18" aria-hidden className="size-[18px]">
    <path
      fill="#4285F4"
      d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z"
    />
    <path
      fill="#34A853"
      d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z"
    />
    <path
      fill="#FBBC05"
      d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z"
    />
    <path
      fill="#EA4335"
      d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z"
    />
  </svg>
)

const MicrosoftMark = () => (
  <svg viewBox="0 0 21 21" aria-hidden className="size-[18px]">
    <rect x="1" y="1" width="9" height="9" fill="#f25022" />
    <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
    <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
    <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
  </svg>
)

const PROVIDERS = [
  { id: 'google', label: 'Continuar com Google', Mark: GoogleMark },
  { id: 'microsoft', label: 'Continuar com Microsoft', Mark: MicrosoftMark },
]

export function SsoButtons({ divider }: { divider: string }) {
  return (
    <div className="mb-5 flex flex-col gap-2.5">
      {PROVIDERS.map(({ id, label, Mark }) => (
        <button
          key={id}
          type="button"
          disabled
          aria-describedby="sso-em-breve"
          className="flex h-[42px] w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-700 opacity-60 shadow-xs"
        >
          <span className="grayscale">
            <Mark />
          </span>
          {label}
          <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500">
            Em breve
          </span>
        </button>
      ))}
      <span id="sso-em-breve" className="sr-only">
        Entrar com Google ou Microsoft ainda não está disponível.
      </span>
      <div className="mt-3 flex items-center gap-3 text-xs text-gray-500 before:h-px before:flex-1 before:bg-gray-300 after:h-px after:flex-1 after:bg-gray-300">
        {divider}
      </div>
    </div>
  )
}

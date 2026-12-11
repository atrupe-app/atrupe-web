// O anúncio do beta na tela de login (desenho do Maicol, 09/12/2026): o
// painel escuro com o sino, ao lado do formulário, e a versão compacta acima
// do formulário no celular. O texto deste quadro é "Uma nova versão está
// disponível!", a pedido do usuário (11/12/2026); no resto do sistema segue a
// regra de 03/12/2026: "o beta", nunca "versão nova".

import { UpdateBell } from '@/components/common/ReleaseNotes/UpdateBell'
import { archivo } from '@/lib/fonts'
import { cn } from '@/lib/utils'

// Os dois brilhos verdes do painel, nas posições do desenho
const PANEL_GLOW = [
  'radial-gradient(circle at 120px 240px, rgb(9 146 96 / 0.35) 0, rgb(9 146 96 / 0.3) 150px, rgb(9 146 96 / 0.17) 270px, rgb(9 146 96 / 0.06) 380px, transparent 500px)',
  'radial-gradient(circle at 618px 645px, rgb(8 93 64 / 0.38) 0, rgb(8 93 64 / 0.32) 140px, rgb(8 93 64 / 0.2) 260px, rgb(8 93 64 / 0.07) 380px, transparent 500px)',
].join(', ')

const HIGHLIGHT =
  'bg-gradient-to-r from-[#38cf8f] to-[#a9f1cc] bg-clip-text text-transparent'

function NewsPill() {
  return (
    <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#38cf8f]/30 bg-[#099260]/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] text-[#38cf8f]">
      <span aria-hidden className="size-1.5 rounded-full bg-[#38cf8f]" />
      Novidade
    </span>
  )
}

/** O painel grande, à esquerda do formulário (a partir de 900 px). */
export function BetaNewsPanel() {
  return (
    <section
      aria-label="Novidade"
      className="relative isolate h-[705px] w-[738px] shrink-0 overflow-hidden rounded-[30px] bg-[#1b1818]"
      style={{ backgroundImage: PANEL_GLOW }}
    >
      <div className="relative flex h-full flex-col justify-center px-16">
        <div className="flex flex-col items-start gap-8">
          <UpdateBell size="lg" />
          <div className="flex flex-col gap-4">
            <NewsPill />
            <p
              className={cn(
                archivo.className,
                'text-[52px] font-semibold leading-[58px] tracking-[-0.01em] text-white',
              )}
            >
              Uma <span className={HIGHLIGHT}>nova versão</span>
              <br />
              está disponível!
            </p>
            <p className="text-lg text-[#e4dbdb]/70">
              Novos recursos esperam por você.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

/** O aviso compacto, acima do formulário, no celular e em telas estreitas. */
export function BetaNewsCompact({ className }: { className?: string }) {
  return (
    <aside
      aria-label="Novidade"
      className={cn(
        'relative isolate flex items-center gap-4 overflow-hidden rounded-2xl bg-[#1b1818] p-5',
        className,
      )}
    >
      <div
        aria-hidden
        className="absolute -left-16 top-1/2 -z-10 size-56 -translate-y-1/2 rounded-full bg-[#099260]/35 blur-[60px]"
      />
      <UpdateBell size="md" />
      <div className="flex min-w-0 flex-col gap-1.5">
        <NewsPill />
        <p
          className={cn(
            archivo.className,
            'text-lg font-semibold leading-6 text-white',
          )}
        >
          Uma <span className={HIGHLIGHT}>nova versão</span> está disponível!
        </p>
      </div>
    </aside>
  )
}

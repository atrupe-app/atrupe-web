// O quadro padrão da entrada (desenho de 11/12/2026, protótipo
// atrupe-sistema-entrega): a foto à direita e "Nossa evolução não para" à
// esquerda. É o que aparece quando o Super Admin não escolheu imagem nem
// aviso. O painel mede 738×705; a versão compacta vai acima do cartão, no
// celular e em telas estreitas.

// Next
import Image from 'next/image'

// Lib
import { cn } from '@/lib/utils'

// Imagens
import foto from '@public/img/entrada/slide-evolucao.webp'

// A cor da borda esquerda da foto, de cima a baixo: preenche o espaço que
// sobra à esquerda dela sem emenda
const BACKGROUND =
  'linear-gradient(180deg, #26222c 0%, #36252f 17%, #3f242f 33%, #3d252f 50%, #39252e 58%, #2a212d 75%, #22202c 83%, #191e2c 92%)'

const HIGHLIGHT =
  'bg-gradient-to-r from-[#ff8a6b] to-[#fcdcd3] bg-clip-text text-transparent'

// Os tamanhos em rem (48 e 18 px) são os do desenho: a escala do sistema para
// em 40 px. Os títulos seguem a fonte da marca; o resto da entrada usa a Inter
const TITLE =
  '[font-family:var(--font-archivo)] font-semibold tracking-[-0.01em] text-white'

function Eyebrow() {
  return (
    <span className="type-eyebrow inline-flex w-fit items-center gap-2 rounded-full border border-[#ff8a6b]/30 bg-[#dc340a]/15 px-3 py-1 tracking-[0.08em] text-[#ff8a6b]">
      <span aria-hidden className="size-1.5 rounded-full bg-[#ff8a6b]" />
      Evolução contínua
    </span>
  )
}

export function EvolutionPanel() {
  return (
    <section
      aria-label="Nossa evolução não para"
      className="relative isolate size-full overflow-hidden"
      style={{ backgroundImage: BACKGROUND }}
    >
      <Image
        src={foto}
        alt=""
        priority
        sizes="730px"
        quality={90}
        // A foto um pouco maior que o painel (13/12/2026): presa embaixo e à
        // direita, ela cresce para cima e para a esquerda
        className="absolute bottom-0 right-0 -z-10 h-[112%] w-auto max-w-none [mask-image:linear-gradient(to_right,transparent,#000_72px)]"
      />
      <div className="flex flex-col gap-4 px-16 pt-24">
        <Eyebrow />
        <p className={cn(TITLE, 'text-[3rem] leading-[54px]')}>
          Nossa evolução
          <br />
          <span className={HIGHLIGHT}>não para.</span>
        </p>
        <p className="max-w-[330px] text-[1.125rem] leading-[1.45] text-[#e4dbdb]/70">
          <strong className="font-semibold text-white">
            A sua também não.
          </strong>{' '}
          Conheça, explore e transforme nossos recursos em resultados.
        </p>
      </div>
    </section>
  )
}

export function EvolutionCompact() {
  return (
    <aside
      aria-label="Nossa evolução não para"
      className="relative isolate flex min-h-[112px] items-center overflow-hidden rounded-2xl p-5"
      style={{ backgroundImage: BACKGROUND }}
    >
      <Image
        src={foto}
        alt=""
        sizes="220px"
        className="absolute -top-2 right-0 -z-10 h-[220px] w-auto max-w-none [mask-image:linear-gradient(to_right,transparent,#000_45%)]"
      />
      <div className="flex min-w-0 flex-col gap-1.5 pr-24">
        <Eyebrow />
        <p className={cn(TITLE, 'text-[1.125rem] leading-6')}>
          Nossa evolução <span className={HIGHLIGHT}>não para.</span>
        </p>
      </div>
    </aside>
  )
}

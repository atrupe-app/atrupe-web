// Sombra interna dos títulos grandes (26/11/2026): a luz vem do canto
// superior esquerdo, então cada letra escurece por dentro nas bordas de cima
// e da esquerda. CSS não tem sombra interna em texto; o filtro SVG recorta a
// sombra pelo contorno de cada letra. Usado por .type-page-title e
// .type-object-title (globals.css), só no tema claro.

const Filter = ({ id, opacity }: { id: string; opacity: number }) => (
  <filter id={id} x="-5%" y="-10%" width="110%" height="120%">
    {/* O avesso da letra, deslocado para baixo e para a direita: a sombra
        fica só na beira de cima e da esquerda, por dentro */}
    <feComponentTransfer in="SourceAlpha" result="inverse">
      <feFuncA type="table" tableValues="1 0" />
    </feComponentTransfer>
    <feGaussianBlur in="inverse" stdDeviation="1.2" result="blur" />
    <feOffset in="blur" dx="2" dy="2" result="offset" />
    <feFlood floodColor="#000" floodOpacity={opacity} />
    <feComposite in2="offset" operator="in" result="shadow" />
    <feComposite in="shadow" in2="SourceAlpha" operator="in" result="inner" />
    <feMerge>
      <feMergeNode in="SourceGraphic" />
      <feMergeNode in="inner" />
    </feMerge>
  </filter>
)

export function TitleInsetFilter() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute h-0 w-0">
      <defs>
        <Filter id="title-inset" opacity={0.8} />
      </defs>
    </svg>
  )
}

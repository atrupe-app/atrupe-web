// Estado de carregamento de toda tela do menu: enquanto o servidor responde,
// o menu fica no lugar e a área de trabalho mostra a forma da página (título,
// indicadores e tabela). Sem isto, o clique num link deixava a tela anterior
// parada, sem nenhum sinal de que algo acontecia. O Skeleton só aparece depois
// de um atraso curto, então carga rápida não pisca
import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div role="status" aria-label="Carregando" className="space-y-6">
      <Skeleton className="h-10 w-64" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
      </div>
      <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
        <Skeleton className="h-9 w-full max-w-sm" />
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </div>
    </div>
  )
}

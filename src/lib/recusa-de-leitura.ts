import { toast } from 'sonner'

const CHAVE = 'atrupe:recusas-de-leitura'

/**
 * Avisa que parte da tela não carregou por falta de permissão do cargo. Uma
 * vez por permissão em cada sessão do navegador: a mesma tela pede a mesma
 * leitura várias vezes, e o aviso repetido atrapalharia quem trabalha com o
 * cargo restrito de propósito.
 */
export function avisarRecusaDeLeitura(motivo: string) {
  if (typeof window === 'undefined' || !motivo) return
  let vistos: string[] = []
  try {
    vistos = JSON.parse(sessionStorage.getItem(CHAVE) || '[]')
  } catch {
    vistos = []
  }
  if (vistos.includes(motivo)) return
  try {
    sessionStorage.setItem(CHAVE, JSON.stringify([...vistos, motivo]))
  } catch {
    // Sem sessionStorage (modo privado restrito): avisa mesmo assim
  }
  toast.warning('Parte desta tela pode aparecer vazia', {
    id: motivo,
    description: motivo,
    duration: 12000,
  })
}

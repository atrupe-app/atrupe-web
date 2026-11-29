// O kit do atendimento escreve o estado do número com a palavra que a Meta
// devolve ("Estado do número na Meta: PENDING."). O kit não se edita: a
// tradução é feita aqui, na tela que mostra o achado (Maicol, 28/11/2026).

const ESTADOS: Record<string, string> = {
  PENDING: 'pendente (a Meta ainda não liberou o número)',
  UNVERIFIED: 'não verificado',
  UNKNOWN: 'desconhecido',
  MIGRATED: 'migrado para outra conta',
  BANNED: 'banido',
  DELETED: 'excluído',
  DISCONNECTED: 'desconectado',
  RESTRICTED: 'restrito',
  RATE_LIMITED: 'com o envio limitado',
  FLAGGED: 'sinalizado',
}

// Só os achados em que o kit põe a palavra da Meta no texto
const COM_ESTADO = ['meta_estado', 'meta_numero_fora', 'meta_numero_limitado']

/** O texto do achado, com o estado da Meta em português. */
export function detalheDoAchado(item: { code: string; detail: string }) {
  if (!COM_ESTADO.includes(item.code)) return item.detail
  return item.detail.replace(
    /\b[A-Z][A-Z_]{3,}\b/g,
    (palavra) => ESTADOS[palavra] ?? palavra,
  )
}

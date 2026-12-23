// A afinidade do grupo de bens equivalentes (Maicol, 18/12/2026), na tela:
// o grupo só é oferecido ao bem que trabalha do mesmo jeito que os bens
// dele. É a mesma regra do servidor (asset/group-affinity.ts), que continua
// conferindo ao gravar.
//
// - Bem sem configuração produtiva só se agrupa com bem sem configuração
//   (veículos, vendidos pelo km do grupo).
// - Entre máquinas com configuração, os modos de uma parte precisam estar
//   todos entre os da outra: a impressora só preta entra no grupo das que
//   fazem colorido e preto.
// - O mesmo modo tem a mesma unidade em todas as máquinas.

export type AffinitySetup = { name: string; unit: string }
export type GroupMemberRef = {
  id: string
  name: string
  setups: AffinitySetup[]
}

const modeKey = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')

/** O bem pode entrar (ou ficar) neste grupo? */
export function hasGroupAffinity(
  entering: { id?: string | null; setups: AffinitySetup[] },
  members: GroupMemberRef[],
) {
  const rest = members.filter((member) => member.id !== entering.id)
  if (!rest.length) return true
  const groupModes = new Map<string, string>()
  rest.forEach((member) =>
    member.setups.forEach((setup) => {
      if (!groupModes.has(modeKey(setup.name))) {
        groupModes.set(modeKey(setup.name), setup.unit)
      }
    }),
  )
  if (!entering.setups.length) return groupModes.size === 0
  if (!groupModes.size) return false
  const own = new Map(
    entering.setups.map((setup) => [modeKey(setup.name), setup.unit] as const),
  )
  const ownKeys = Array.from(own.keys())
  const groupKeys = Array.from(groupModes.keys())
  if (
    ownKeys.some(
      (key) => groupModes.has(key) && groupModes.get(key) !== own.get(key),
    )
  ) {
    return false
  }
  return (
    ownKeys.every((key) => groupModes.has(key)) ||
    groupKeys.every((key) => own.has(key))
  )
}

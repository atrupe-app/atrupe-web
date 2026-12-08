'use server'

import { createItemNew } from './_cruds'
import { clientMeta } from './domain-call'

/**
 * O aceite da atualização pelo administrador (04/12/2026). O aceite é registro
 * jurídico: vai com o IP e o navegador de quem aceitou, e não com os do
 * servidor do front, como na contratação.
 */
export async function acceptReleaseNote(id: string) {
  return createItemNew({
    route: `/release-notes/${encodeURIComponent(id)}/accept`,
    data: {},
    headers: await clientMeta(),
  })
}

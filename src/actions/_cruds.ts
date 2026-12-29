// As funções de acesso à API usadas pelas telas. As gravações continuam
// server actions (_cruds-servidor.ts); as leituras, no navegador, vão pela
// rota GET /api/leitura, para os pedidos de uma tela saírem juntos (B1,
// 03/12/2026, ver lib/leitura-pela-rota.ts).

import { comMotivo } from '@/lib/error-reason'
import { pelaRota } from '@/lib/leitura-pela-rota'
import * as servidor from './_cruds-servidor'

export type { CreditRefusalIssue } from './_cruds-servidor'

export {
  createItemNew,
  deleteItemNew,
  deleteWithBody,
  putItemNew,
  updateItemNew,
} from './_cruds-servidor'

// As gravações antigas lançam erro: com `comMotivo`, o erro chega à tela com
// o motivo que a API deu (lib/error-reason.ts)
export const createItem = comMotivo(servidor.createItemSeguro)
export const updateItem = comMotivo(servidor.updateItemSeguro)
export const deleteItem = comMotivo(servidor.deleteItemSeguro)
export const uploadFile = comMotivo(servidor.uploadFileSeguro)

export const getDataOld = pelaRota('cruds.getDataOld', servidor.getDataOld)
export const getData = pelaRota('cruds.getData', servidor.getData)
export const getItemOld = pelaRota('cruds.getItemOld', servidor.getItemOld)
export const getItem = pelaRota('cruds.getItem', servidor.getItem)

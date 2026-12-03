// As funções de acesso à API usadas pelas telas. As gravações continuam
// server actions (_cruds-servidor.ts); as leituras, no navegador, vão pela
// rota GET /api/leitura, para os pedidos de uma tela saírem juntos (B1,
// 03/12/2026, ver lib/leitura-pela-rota.ts).

import { pelaRota } from '@/lib/leitura-pela-rota'
import * as servidor from './_cruds-servidor'

export type { CreditRefusalIssue } from './_cruds-servidor'

export {
  createItem,
  createItemNew,
  deleteItem,
  deleteItemNew,
  deleteWithBody,
  putItemNew,
  updateItem,
  updateItemNew,
  uploadFile,
} from './_cruds-servidor'

export const getDataOld = pelaRota('cruds.getDataOld', servidor.getDataOld)
export const getData = pelaRota('cruds.getData', servidor.getData)
export const getItemOld = pelaRota('cruds.getItemOld', servidor.getItemOld)
export const getItem = pelaRota('cruds.getItem', servidor.getItem)

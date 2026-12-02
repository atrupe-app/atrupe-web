// A marca da tela de entrada (login, cadastro, senha, convite), num lugar só
// (26/11/2026): a linha abaixo do logo, o site para onde o logo leva e a
// imagem padrão ao lado do formulário (01/12/2026). Um aviso de época, quando
// houver, entra no lugar da imagem: src/config/login-notice.ts.

import sideImage from '@public/img/auth-lateral.jpg'

export const AUTH_BRAND = {
  // Uma linha curta abaixo do logo
  tagline: 'Gestão para gráficas e comunicação visual',
  site: 'http://www.atrupe.com.br/',
  // Imagem padrão do quadro lateral (a do protótipo da entrada, ago/2026). O
  // quadro é quadrado: o recorte segue `sideImagePosition` (CSS
  // object-position) e o pé da imagem leva um degradê na cor da marca
  sideImage,
  sideImageAlt:
    'Criado por especialistas. Desenvolvido para transformar sua gestão.',
  sideImagePosition: '0% 18%',
}

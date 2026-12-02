import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  // O beta (beta.atrupe.com.br) sai como produção, mas fica fora dos
  // buscadores: as mesmas páginas estão em app.atrupe.com.br (02/12/2026)
  const isProduction =
    process.env.NEXT_PUBLIC_ENV === 'production' &&
    process.env.NEXT_PUBLIC_NOINDEX !== 'on'

  if (!isProduction) {
    return {
      rules: {
        userAgent: '*',
        disallow: '/',
      },
    }
  }

  return {
    rules: {
      userAgent: '*',
      allow: '/',
    },
  }
}

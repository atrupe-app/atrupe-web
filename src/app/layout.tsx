// Lib
import { auth } from '@/lib/auth'
import { parseThemeCookie, themeCookieName, themeCss } from '@/lib/theme'
import { cookies } from 'next/headers'
import { TitleInsetFilter } from '@/components/common/TitleInsetFilter'
import type { Metadata } from 'next'
import { Archivo } from 'next/font/google'
import Script from 'next/script'

// Components
import { Toaster } from '@/components/ui/sonner'
// import { TailwindIndicator } from '@/components/TailwindIndicator'
import { DevEnvAlert } from '@/components/DevEnvAlert'
import { GlobalAlertDialog } from '@/components/common/GlobalAlertDialog'
import { NavigationProgress } from '@/components/layout/NavigationProgress'

// Config
import { TRACKING } from '@/config/tracking'

// Styles
import './globals.css'
import Providers from '@/components/Providers'

// A fonte da marca é a Archivo, a mesma do site atrupe.com.br, aprovado pelo
// Maicol (fundação do redesenho, 26/11/2026). Variável em peso e largura: a
// largura (wdth) serve aos títulos e números de destaque
const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-archivo',
})

// Google Tag Manager ID (config central — peça #4)
const GTM_ID = TRACKING.gtmId

export async function generateMetadata(): Promise<Metadata> {
  const session = await auth()

  const companyFavicon = session?.company?.favicon || '/logo/logo.png'

  return {
    title: {
      default: 'Atrupe',
      template: '%s · Atrupe',
    },
    description: 'Sistema de gestão para comunicação visual',
    metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || ''),
    openGraph: {
      images: '/img/og.jpg',
    },
    icons: {
      icon: companyFavicon,
    },
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const session = await auth()
  // Tema de marca da empresa (whitelabel). Sem tema, nada é escrito e vale o
  // laranja da Atrupe. Escrito no servidor, com a página: sem piscar o laranja
  // Sem cor no backend, vale a salva neste navegador (cookie provisório,
  // src/lib/theme/saved.ts)
  const companyId = session?.company?.id
  const tema =
    session?.company?.theme ??
    (companyId
      ? parseThemeCookie(cookies().get(themeCookieName(companyId))?.value)
      : null)

  return (
    // suppressHydrationWarning: o next-themes põe a classe do tema no <html>
    // antes da hidratação (carregar sem piscar)
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        {tema && (
          // O CSS só leva hex validado e números (parseCompanyTheme + themeCss)
          <style
            id="tema-empresa"
            dangerouslySetInnerHTML={{ __html: themeCss(tema) }}
          />
        )}
        {/* Google Tag Manager */}
        <Script
          id="gtm-script"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
              new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
              'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','${GTM_ID}');
            `,
          }}
        />
      </head>
      <body
        className={`${archivo.className} ${archivo.variable} min-h-screen supports-[height:100dvh]:min-h-dvh flex flex-col`}
      >
        <TitleInsetFilter />
        {/* Google Tag Manager (noscript) */}
        <noscript
          dangerouslySetInnerHTML={{
            __html: `<iframe src="https://www.googletagmanager.com/ns.html?id=${GTM_ID}" height="0" width="0" style="display:none;visibility:hidden"></iframe>`,
          }}
        />
        <Providers session={session}>
          <NavigationProgress />
          <DevEnvAlert />
          {children}
          <Toaster />
          <GlobalAlertDialog />
          {/* <TailwindIndicator /> */}
        </Providers>
      </body>
    </html>
  )
}

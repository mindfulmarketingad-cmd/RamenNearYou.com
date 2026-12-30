import type { Metadata } from 'next'
import { Playfair_Display, DM_Sans } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import Script from 'next/script'
import { Toaster } from '@/components/ui/sonner'
import PassGateHost from '@/components/pass/pass-gate-host'
import { PlusProvider } from '@/components/plus/plus-provider'
import AnalyticsTracker from '@/components/analytics-tracker'
import { ThemeProvider } from '@/components/theme-provider'
import './globals.css'

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
})

export const metadata: Metadata = {
  metadataBase: new URL('https://www.ramennearyou.com'),
  title: {
    default: 'Find Ramen Near Me',
    template: '%s | Ramen Near You',
  },
  description:
    'Find Ramen Near Me by city, ZIP code, or your location. The closest shops come first, with rating, hours, and directions.',
  robots: { index: true, follow: true },
  keywords: ['ramen near me', 'ramen restaurants', 'best ramen', 'tonkotsu ramen', 'miso ramen', 'shoyu ramen', 'ramen near me Atlanta', 'local ramen'],
  openGraph: {
    title: 'Find Ramen Near Me',
    description: 'Find Ramen Near Me by city, ZIP code, or your location. The closest shops come first, with rating, hours, and directions.',
    type: 'website',
    url: 'https://www.ramennearyou.com',
    siteName: 'Ramen Near You',
    locale: 'en_US',
    images: [
      {
        url: '/images/hero-ramen.jpg',
        width: 1200,
        height: 630,
        alt: 'Ramen Near You — Find the Best Ramen Near You',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Find Ramen Near Me',
    description: 'Find Ramen Near Me by city, ZIP code, or your location. The closest shops come first, with rating, hours, and directions.',
    images: ['/images/hero-ramen.jpg'],
  },
  alternates: {
    canonical: 'https://www.ramennearyou.com',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    /* suppressHydrationWarning: next-themes writes the theme class onto
       <html> from an inline script before React hydrates, so server and client
       markup legitimately differ on this one element. */
    <html lang="en-US" suppressHydrationWarning className={`${playfair.variable} ${dmSans.variable} bg-surface`}>
      <head>
        {/* Google Consent Mode defaults.

            On ordering: React/Float hoists external `async` scripts (Crazy Egg,
            Next's own chunks) to the top of the rendered <head> and leaves
            inline scripts below them, and neither next/script's
            `beforeInteractive` nor plain source order overrides that. This
            block still wins in practice, because it executes while the parser
            is reading the head, whereas the tags above it are network fetches
            that execute on arrival. GA4 and the Ads tag are `afterInteractive`,
            so they are strictly later and never race at all.

            These have to be DENIED in the EEA, the UK and Switzerland. The
            consent signal a CMP produces is an *update* to these defaults, so
            defaulting everything to 'granted' declares consent the visitor
            never gave and lets tags fire in the window before the CMP has
            even asked.

            The CMP is Google's own (AdSense > Privacy & messaging, served from
            fundingchoicesmessages.google.com via the AdSense loader); it sends the
            update that unblocks GA4, the Ads conversion tag and AdSense.

            Region-scoped so it costs nothing elsewhere: US traffic (almost
            all of this site's) still gets fully personalised ads immediately,
            while EEA/UK/CH waits for the CMP to answer. `wait_for_update`
            holds tags briefly so they don't fire before that answer lands. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('consent', 'default', {
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied',
            analytics_storage: 'denied',
            wait_for_update: 500,
            region: [
              'AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU',
              'IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES',
              'SE','IS','LI','NO','GB','CH'
            ],
          });
          gtag('consent', 'default', {
            ad_storage: 'granted',
            ad_user_data: 'granted',
            ad_personalization: 'granted',
            analytics_storage: 'granted',
          });
        `,
          }}
        />
        <meta name="msvalidate.01" content="99617846F44D5C6A9420F9E39DE802A1" />
        {/* Crazy Egg */}
        <script type="text/javascript" src="//script.crazyegg.com/pages/scripts/0133/3789.js" async></script>
        <Script async src="https://www.googletagmanager.com/gtag/js?id=G-S6L1KWFRC8" strategy="afterInteractive" />
        <Script id="gtag-init" strategy="afterInteractive">{`
          gtag('js', new Date());
          gtag('config', 'G-S6L1KWFRC8');
        `}</Script>
        {/* Google Ads (gtag.js) */}
        <Script async src="https://www.googletagmanager.com/gtag/js?id=AW-18266125976" strategy="afterInteractive" />
        <Script id="gtag-aw-init" strategy="afterInteractive">{`
          gtag('js', new Date());
          gtag('config', 'AW-18266125976');
        `}</Script>
        {/* Google AdSense Auto ads. Free visitors load the same script URL as before.
            Plus visitors skip the script after the local unlock token is present. */}
        <meta name="google-adsense-account" content="ca-pub-9332749804326149" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(localStorage.getItem('rny-plus-token')){document.documentElement.classList.add('rny-plus');return;}}catch(e){}var s=document.createElement('script');s.async=true;s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9332749804326149';s.crossOrigin='anonymous';document.head.appendChild(s);})();`,
          }}
        />
        <noscript>
          <script
            async
            src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9332749804326149"
            crossOrigin="anonymous"
          ></script>
        </noscript>
      </head>
      <body className="font-sans text-base antialiased bg-surface text-ink">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
        <AnalyticsTracker />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[9999] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-contrast focus:text-white focus:text-sm focus:font-semibold"
        >
          Skip to main content
        </a>
        <PlusProvider>
        <div id="main-content">{children}</div>
        <PassGateHost />
        </PlusProvider>
        <Toaster position="bottom-center" />
        {process.env.NODE_ENV === 'production' && <Analytics />}
        </ThemeProvider>
        <script src="/directions.js" defer />
      </body>
    </html>
  )
}

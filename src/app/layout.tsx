import type { Metadata, Viewport } from 'next'
import '../styles/globals.css'
import { ThemeProvider } from '@/components/providers/ThemeProvider'
import { VisitTracker } from '@/components/providers/VisitTracker'
import { SITE_URL } from '@/lib/seo'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'دعيدر للحلول البرمجية | Daidar Solutions',
    template: '%s',
  },
  description:
    'دعيدر للحلول البرمجية — شريكك التقني لتطوير شغلك. نصمم مواقع إلكترونية، متاجر، أنظمة مخصصة وحلول SaaS احترافية.',
  keywords: [
    'دعيدر للحلول البرمجية',
    'Daidar Solutions',
    'تطوير مواقع',
    'متاجر إلكترونية',
    'أنظمة مخصصة',
    'SaaS',
    'web development',
    'custom systems',
    'e-commerce',
  ],
  authors: [{ name: 'Khaled Hesham' }],
  creator: 'Daidar Solutions',
  openGraph: {
    type: 'website',
    locale: 'ar_EG',
    alternateLocale: 'en_US',
    siteName: 'دعيدر للحلول البرمجية | Daidar Solutions',
    images: [
      {
        url: '/logo.png',
        width: 512,
        height: 512,
        alt: 'دعيدر للحلول البرمجية | Daidar Solutions',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/logo.png'],
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <meta name="business-profile-verification" content="R4BOvVcl4URSrl4yM7KVTsmb8Kqptmcj9f14pgp6paA" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const stored = localStorage.getItem('daidar-theme');
                if (stored === 'dark') {
                  document.documentElement.classList.add('dark');
                  document.documentElement.style.colorScheme = 'dark';
                } else {
                  document.documentElement.classList.remove('dark');
                  document.documentElement.style.colorScheme = 'light';
                }
              } catch (e) {}

              try {
                if (typeof MutationObserver !== 'undefined') {
                  const observer = new MutationObserver((mutations) => {
                    for (const m of mutations) {
                      for (const node of m.addedNodes) {
                        if (
                          node.nodeType === 1 &&
                          (node.id?.includes('dz-') ||
                           node.className?.toString?.().includes('dz-container') ||
                           node.id?.includes('acjicnehenlkmfnfpbjbpfnjegbelbpj'))
                        ) {
                          node.remove();
                        }
                      }
                    }
                  });
                  observer.observe(document.documentElement, { childList: true });
                  window.addEventListener('DOMContentLoaded', () => {
                    if (document.body) observer.observe(document.body, { childList: true });
                    setTimeout(() => observer.disconnect(), 8000);
                  }, { once: true });
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="font-arabic antialiased bg-[#f8fafc] dark:bg-[#0b1628] text-[#0f2744] dark:text-[#e8f0fb] transition-colors duration-200"
      >
        <ThemeProvider>
          <VisitTracker />
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}

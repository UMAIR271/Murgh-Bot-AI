import { Analytics } from '@vercel/analytics/next'
import type { Metadata } from 'next'
import { ServiceWorkerCleanup } from '@/components/sw-cleanup'
import './globals.css'

export const metadata: Metadata = {
  title: 'Murgh Bot - AI Poultry Health Assistant',
  description: 'AI-powered poultry disease diagnostics and farm management for Pakistani farmers. Get instant help in Urdu, Punjabi, and English.',
  keywords: ['poultry', 'chicken', 'murgh', 'farming', 'disease', 'veterinary', 'Pakistan', 'AI', 'chatbot'],
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="bg-background">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                if ('serviceWorker' in navigator) {
                  navigator.serviceWorker.getRegistrations().then(function (regs) {
                    regs.forEach(function (reg) { reg.unregister(); });
                  });
                }
                if ('caches' in window) {
                  caches.keys().then(function (keys) {
                    keys.forEach(function (key) { caches.delete(key); });
                  });
                }
              })();
            `,
          }}
        />
      </head>
      <body className="font-sans antialiased bg-background text-foreground">
        <ServiceWorkerCleanup />
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}

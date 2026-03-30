import type { Metadata } from 'next'
import { Toaster } from 'react-hot-toast'
import { InitProvider } from '@/components/InitProvider'
import './globals.css'

export const metadata: Metadata = {
  title: 'Thinq — Think out loud',
  description: 'A text-only social network. AI-powered.',
}

export const revalidate = 0

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;1,9..40,300&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-ink-50 text-ink-900 antialiased">
        <InitProvider>
          {children}
        </InitProvider>
        <Toaster position="bottom-center" toastOptions={{ style: { background: '#3d382f', color: '#f7f6f3', fontFamily: "'DM Sans', sans-serif", fontSize: '14px', borderRadius: '10px' } }} />
      </body>
    </html>
  )
}

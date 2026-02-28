import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'AIRSTRIKE - Crypto War Game',
  description: 'Drone strike simulator with military night vision aesthetic',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ScamShield AI | Digital fraud prevention',
  description: 'Check suspicious messages, screenshots, links and QR codes for evidence of digital fraud.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icons/shield-192.png', apple: '/icons/shield-192.png' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/', name: 'ScamShield AI', short_name: 'ScamShield',
    description: 'On-device scam checks for messages, links, screenshots and QR codes.',
    start_url: '/', scope: '/', display: 'standalone',
    background_color: '#0d1211', theme_color: '#0d1211',
    icons: [
      { src: '/icons/shield-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/shield-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/shield-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}

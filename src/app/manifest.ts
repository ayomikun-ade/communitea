import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'LetsRecap',
    short_name: 'LetsRecap',
    description: 'Turn your WhatsApp group chat export into a story your group will actually open.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0B0B12',
    theme_color: '#0B0B12',
    icons: [
      { src: '/icon.svg', type: 'image/svg+xml', sizes: 'any' },
      { src: '/brand/letsrecap-logo-512.png', type: 'image/png', sizes: '512x512' },
      {
        src: '/brand/letsrecap-logo-tile-cobalt-1024.png',
        type: 'image/png',
        sizes: '1024x1024',
        purpose: 'maskable',
      },
    ],
  };
}

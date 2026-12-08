import type { Metadata, Viewport } from 'next';
import { Archivo_Black, Inter, JetBrains_Mono, Space_Grotesk } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space' });
const archivoBlack = Archivo_Black({ subsets: ['latin'], weight: '400', variable: '--font-poster' });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

const SITE_DESCRIPTION =
  'Turn your WhatsApp group chat export into an interactive, shareable story. Your chat file is read in your browser and never uploaded.';

export const metadata: Metadata = {
  // Absolute base for preview-image URLs; without it they'd point at localhost off Vercel.
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: 'CommuniTea — Your WhatsApp group chat, spilled',
  description: SITE_DESCRIPTION,
  applicationName: 'CommuniTea',
  openGraph: {
    type: 'website',
    siteName: 'CommuniTea',
    title: 'CommuniTea — Your WhatsApp group chat, spilled',
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CommuniTea — Your WhatsApp group chat, spilled',
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: '#0B0B12',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} ${archivoBlack.variable} dark`}>
      <body className="min-h-screen bg-ink text-cream antialiased selection:bg-acid selection:text-ink">
        {children}
      </body>
    </html>
  );
}

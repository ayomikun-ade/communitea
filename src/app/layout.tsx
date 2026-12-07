import type { Metadata } from 'next';
import { Archivo_Black, Inter, JetBrains_Mono, Space_Grotesk } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space' });
const archivoBlack = Archivo_Black({ subsets: ['latin'], weight: '400', variable: '--font-poster' });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  title: 'CommuniTea — Your WhatsApp group chat, spilled',
  description:
    'Turn your WhatsApp group chat export into an interactive, shareable story deck. Parsed 100% locally in your browser.',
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

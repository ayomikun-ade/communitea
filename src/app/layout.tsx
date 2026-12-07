import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Space_Grotesk } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space' });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  title: 'CommuniTea — WhatsApp Group Chat Wrapped',
  description:
    'Turn your WhatsApp group chat export into an interactive, shareable Wrapped story deck. Parsed 100% locally in your browser.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} dark`}>
      <body className="min-h-screen bg-[#09090B] text-zinc-100 antialiased selection:bg-[#25D366]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}

import type { Metadata } from 'next';

// The studio shows a person's own chat: never index it.
export const metadata: Metadata = {
  title: 'Your recap — LetsRecap',
  robots: { index: false, follow: false },
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return children;
}

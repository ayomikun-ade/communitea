import type { Metadata } from 'next';
import Link from 'next/link';
import { A, LegalPage, List, Section } from '@/components/brand/LegalPage';
import { formatNaira, PRO_PASS_PRICE_KOBO } from '@/lib/payments/types';
import { MAX_ROASTS } from '@/lib/pro/limits';
import { contactHref, contactLabel, SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Terms and refunds — LetsRecap',
  description: 'The rules for using LetsRecap and buying a Pro Pass.',
  alternates: { canonical: '/terms' },
  openGraph: {
    title: 'Terms and refunds — LetsRecap',
    description: 'The rules for using LetsRecap and buying a Pro Pass.',
    url: '/terms',
    siteName: 'LetsRecap',
    images: '/opengraph-image',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Terms and refunds — LetsRecap',
    description: 'The rules for using LetsRecap and buying a Pro Pass.',
    images: '/twitter-image',
  },
};

export default function TermsPage() {
  const price = formatNaira(PRO_PASS_PRICE_KOBO);
  const contact = <A href={contactHref('LetsRecap support')}>{contactLabel()}</A>;
  return (
    <LegalPage
      title="Terms & refunds"
      intro={
        <>
          <strong>The short version:</strong> use {SITE.name} on chats you&apos;re part of, be kind
          with what you publish, and remember the roasts are jokes. A Pro Pass is a one-off {price}{' '}
          payment for one group chat. If you paid and Pro didn&apos;t work, you get your money back.
        </>
      }
    >
      <Section title="About these terms">
        <p>
          {SITE.name} is built and run by <A href={SITE.creator.url}>{SITE.creator.name}</A>, an
          individual developer in Nigeria (&ldquo;we&rdquo;, &ldquo;us&rdquo;). By using the site
          you agree to these terms and our{' '}
          <Link href="/privacy" className="font-semibold text-acid hover:underline">
            privacy policy
          </Link>
          .
        </p>
      </Section>

      <Section title="What LetsRecap does">
        <p>
          You give it a WhatsApp group chat export and it makes a story of slides about the chat:
          statistics, awards and a roast. The free version runs entirely in your browser. The Pro
          Pass adds an AI-written story, bonus slides, a shareable link and the story pack.
        </p>
      </Section>

      <Section title="Your content and how you use it">
        <List>
          <li>Only upload chats you are a member of.</li>
          <li>
            You are responsible for what you share. Don&apos;t use {SITE.name} to harass, shame or
            expose anyone, or to publish anything unlawful or anything you don&apos;t have the right
            to share.
          </li>
          <li>
            You keep all rights in your chat and your story. By publishing a link, you let us store
            and show that story to anyone with the link until it expires or you delete it.
          </li>
          <li>
            Stats are calculated from your export, but the roasts, awards and AI captions are jokes,
            not facts. AI can get things wrong.
          </li>
        </List>
      </Section>

      <Section title="The Pro Pass">
        <List>
          <li>
            Costs {price}, paid once through our payment provider, Crosspoint. It is not a
            subscription.
          </li>
          <li>
            Covers <strong>one group chat</strong>: it is tied to the first chat you use it with.
          </li>
          <li>
            Includes up to {MAX_ROASTS} AI roasts for that chat, shareable links and the story pack.
            AI tries that fail don&apos;t count towards the limit.
          </li>
          <li>
            Kept on the device you paid on. On another device, restore it with the payment reference
            from your receipt.
          </li>
        </List>
      </Section>

      <Section title="Refunds">
        <p>Pro is unlocked straight away, so payments are normally final. We will refund you if:</p>
        <List>
          <li>you were charged but Pro didn&apos;t unlock, and we can&apos;t fix it;</li>
          <li>the AI roast never worked for your chat, and we can&apos;t fix it; or</li>
          <li>you were charged more than once for the same pass.</li>
        </List>
        <p>
          Email {contact} within 14 days of paying, with your payment reference. Approved refunds go
          back to the original payment method; how long that takes depends on your bank. Nothing
          here affects your rights under consumer protection law.
        </p>
      </Section>

      <Section title="Shareable links">
        <p>
          A link can be opened by anyone who has it, and can&apos;t be made private. You can delete
          it at any time from the device you published it on. We may remove links that are reported
          as abusive or unlawful, or that break these terms. To report one, send it to {contact}.
        </p>
      </Section>

      <Section title="Availability and liability">
        <p>
          We work hard to keep {SITE.name} running, but it is provided &ldquo;as is&rdquo;, without
          guarantees that it will always be available or error-free. As far as the law allows, our
          total liability to you is limited to the amount you paid us in the last 12 months. Nothing
          in these terms limits liability that can&apos;t be limited by law.
        </p>
      </Section>

      <Section title="Changes and governing law">
        <p>
          We may update these terms; the date at the top shows when they last changed. These terms
          are governed by the laws of the Federal Republic of Nigeria.
        </p>
      </Section>

      <Section title="Contact">
        <p>Questions, refunds or takedown requests: {contact}.</p>
      </Section>
    </LegalPage>
  );
}

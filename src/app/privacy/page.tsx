import type { Metadata } from 'next';
import Link from 'next/link';
import { A, LegalPage, List, Section } from '@/components/brand/LegalPage';
import { contactHref, contactLabel, SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Privacy policy — LetsRecap',
  description: 'What LetsRecap does with your group chat, in plain English.',
  alternates: { canonical: '/privacy' },
  openGraph: {
    title: 'Privacy policy — LetsRecap',
    description: 'What LetsRecap does with your group chat, in plain English.',
    url: '/privacy',
    siteName: 'LetsRecap',
    images: '/opengraph-image',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Privacy policy — LetsRecap',
    description: 'What LetsRecap does with your group chat, in plain English.',
    images: '/twitter-image',
  },
};

export default function PrivacyPage() {
  const contact = <A href={contactHref('LetsRecap privacy')}>{contactLabel()}</A>;
  return (
    <LegalPage
      title="Privacy policy"
      intro={
        <>
          <strong>The short version:</strong> your chat file is read inside your browser and is
          never uploaded. The free story never leaves your device. Data only reaches our server when
          you use a Pro feature: the AI roast sends a sample of messages to an AI provider, and a
          shareable link stores the finished story until it expires or you delete it. No ads, no
          tracking cookies, and we never sell your data.
        </>
      }
    >
      <Section title="Who we are">
        <p>
          {SITE.name} is an independent project built and run by{' '}
          <A href={SITE.creator.url}>{SITE.creator.name}</A>, an individual developer in Nigeria
          (&ldquo;we&rdquo;, &ldquo;us&rdquo;). We are responsible for the personal data described
          here. You can reach us at {contact}.
        </p>
      </Section>

      <Section title="What stays on your device">
        <List>
          <li>
            <strong>Your chat file.</strong> The WhatsApp export (.txt or .zip) is opened and
            analysed by your browser. It is never sent to us or anyone else.
          </li>
          <li>
            <strong>Your story.</strong> The finished story, plus a small sample of messages used
            for the Pro AI roast, is saved in your browser&apos;s local storage so a refresh or the
            trip to the payment page doesn&apos;t lose it. &ldquo;Forget this chat&rdquo; in the
            studio deletes it.
          </li>
          <li>
            <strong>Pro Pass and links.</strong> Your payment reference and the delete keys for
            links you publish are saved in local storage on the device you used.
          </li>
        </List>
        <p>
          Before processing, you can replace everyone&apos;s names with aliases and strip links and
          phone numbers. We recommend it if you plan to publish a link.
        </p>
      </Section>

      <Section title="What reaches our server, and when">
        <p>Only these, and only when you choose them:</p>
        <List>
          <li>
            <strong>Buying a Pro Pass:</strong> your email address, the payment reference, the time
            you agreed to the data notice, the payment status and the number of AI roasts used. Card
            and bank details go straight to our payment provider; we never see them.
          </li>
          <li>
            <strong>The AI roast</strong> (Pro, only when you press &ldquo;Write my story&rdquo;):
            the group name, the chat&apos;s statistics, member names (or their aliases) and a sample
            of up to about 350 messages. We pass these to an AI provider to write the captions,
            awards and highlights, and don&apos;t keep them after the response comes back.
          </li>
          <li>
            <strong>A shareable link</strong> (Pro): the finished story, including names and any
            quoted messages, is stored so the link works. It stays until the expiry you pick (7
            days, 30 days, or never) or until you delete it. Anyone who has the link can view it.
          </li>
          <li>
            <strong>Technical data:</strong> your IP address is used to stop abuse (rate limiting)
            and is kept for minutes. Our host keeps short-lived server logs.
          </li>
        </List>
      </Section>

      <Section title="Who processes it for us">
        <List>
          <li>
            <strong>Vercel</strong> hosts the website and its server code.
          </li>
          <li>
            <strong>Neon</strong> stores Pro Pass records and published stories, in Frankfurt,
            Germany.
          </li>
          <li>
            <strong>Crosspoint</strong> processes payments.
          </li>
          <li>
            <strong>Anthropic (Claude API)</strong> writes the AI roast, with{' '}
            <strong>Google (Gemini API)</strong> and <strong>OpenAI</strong> as backups. We use
            their paid APIs, under which they do not use your data to train their models. They may
            keep it for a limited time to detect abuse, under their own terms.
          </li>
        </List>
        <p>
          Some of these providers process data outside Nigeria (in the EU and the US). We only use
          providers that protect data under their published terms.
        </p>
      </Section>

      <Section title="Other people in your chat">
        <p>
          A group chat contains other people&apos;s names and messages. Only upload chats you are a
          member of, think about the group before publishing a link, and use the alias option when
          in doubt. If you appear in a published story and want it taken down, contact us with the
          link and we will remove it.
        </p>
      </Section>

      <Section title="How long we keep things">
        <List>
          <li>Published stories: until they expire or are deleted.</li>
          <li>
            Pro Pass records (email, reference, dates): as long as we need them for support,
            refunds, disputes and accounting law.
          </li>
          <li>Rate-limit entries: a few minutes.</li>
          <li>AI requests: not stored by us.</li>
        </List>
      </Section>

      <Section title="Your rights">
        <p>
          Under the Nigeria Data Protection Act 2023 and similar laws, you can ask us to tell you
          what we hold about you, correct it, delete it, or stop using it. Contact {contact} and we
          will respond within 30 days. You can also complain to the Nigeria Data Protection
          Commission (NDPC), or your local data protection authority.
        </p>
      </Section>

      <Section title="Cookies and tracking">
        <p>
          We don&apos;t use advertising or tracking cookies and we don&apos;t run analytics that
          follow you around the web. The only browser storage we use is the local storage described
          above, which the app needs to work.
        </p>
      </Section>

      <Section title="Children">
        <p>
          {SITE.name} is not meant for children under 13. You must be 18 or older, or have a
          parent&apos;s permission, to buy a Pro Pass.
        </p>
      </Section>

      <Section title="Changes">
        <p>
          If we change how we handle data, we will update this page and the date at the top. See
          also our{' '}
          <Link href="/terms" className="font-semibold text-acid hover:underline">
            terms and refund policy
          </Link>
          .
        </p>
      </Section>
    </LegalPage>
  );
}

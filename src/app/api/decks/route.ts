import { NextResponse } from 'next/server';
import { rateLimited } from '@/lib/rate-limit';
import { BodyTooLargeError, readJson, TOO_LARGE } from '@/lib/http';
import { z } from 'zod';
import { DeckJSONSchema } from '@/lib/schema/deck';
import { deckStorage } from '@/lib/storage';
import { chatFingerprint } from '@/lib/pro/fingerprint';
import { CLAIM_ERRORS, passStore } from '@/lib/pro/pass-store';

const PublishDeckSchema = z.object({
  deck: DeckJSONSchema,
  ttl: z.enum(['7d', '30d', 'never']).default('30d'),
  // Hosted links are a Pro feature: the paid Pro Pass reference for this chat.
  passRef: z.string().min(4),
});

export async function POST(req: Request) {
  const limited = await rateLimited(req, 'publish');
  if (limited) return limited;

  try {
    const body = await readJson(req);
    const parsed = PublishDeckSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid deck payload', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const claim = await passStore.claim(parsed.data.passRef, chatFingerprint(parsed.data.deck.telemetry));
    if (claim !== 'ok') {
      return NextResponse.json({ error: CLAIM_ERRORS[claim] }, { status: 402 });
    }

    const saved = await deckStorage.save(parsed.data.deck, parsed.data.ttl);
    await deckStorage.markProUnlocked(saved.id);
    return NextResponse.json({
      id: saved.id,
      url: `/w/${saved.id}`,
      deleteToken: saved.deleteToken,
      expiresAt: saved.expiresAt,
    });
  } catch (err) {
    if (err instanceof BodyTooLargeError) return TOO_LARGE();
    return NextResponse.json({ error: 'Failed to publish deck' }, { status: 500 });
  }
}

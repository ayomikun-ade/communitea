import { NextResponse } from 'next/server';
import { z } from 'zod';
import { DeckJSONSchema } from '@/lib/schema/deck';
import { deckStorage } from '@/lib/storage/local-store';

const PublishDeckSchema = z.object({
  deck: DeckJSONSchema,
  ttl: z.enum(['7d', '30d', 'never']).default('30d'),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = PublishDeckSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid deck payload', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const saved = await deckStorage.save(parsed.data.deck, parsed.data.ttl);
    return NextResponse.json({
      id: saved.id,
      url: `/w/${saved.id}`,
      deleteToken: saved.deleteToken,
      expiresAt: saved.expiresAt,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to publish deck' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { deckStorage } from '@/lib/storage';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const record = await deckStorage.get(id);
  if (!record) {
    return NextResponse.json({ error: 'Deck not found or expired' }, { status: 404 });
  }
  return NextResponse.json({
    deck: record.deck,
    expiresAt: record.expiresAt,
    proUnlocked: record.proUnlocked,
  });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const url = new URL(req.url);
  // Header first; the ?token= form is still accepted from older pages.
  const token = req.headers.get('x-delete-token') ?? url.searchParams.get('token') ?? '';
  if (!token) {
    return NextResponse.json({ error: 'Missing delete token' }, { status: 401 });
  }

  const outcome = await deckStorage.delete(id, token);
  if (outcome === 'not_found') {
    return NextResponse.json({ error: 'Deck not found' }, { status: 404 });
  }
  if (outcome === 'unauthorized') {
    return NextResponse.json({ error: 'Invalid delete token' }, { status: 403 });
  }
  return NextResponse.json({ deleted: true });
}

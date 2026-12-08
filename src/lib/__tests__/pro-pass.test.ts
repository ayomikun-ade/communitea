import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { getDemoDeck } from '@/lib/demo/demos';
import { chatFingerprint } from '@/lib/pro/fingerprint';
import { createPassStore, MAX_ROASTS } from '@/lib/pro/pass-store';

describe('chatFingerprint', () => {
  it('is stable for a chat and ignores cosmetic edits', () => {
    const deck = getDemoDeck('the-backchannel')!;
    const renamed = { ...deck, meta: { ...deck.meta, groupName: 'Something Else' } };
    expect(chatFingerprint(deck.telemetry)).toBe(chatFingerprint(renamed.telemetry));
    expect(chatFingerprint(deck.telemetry)).toMatch(/^[0-9a-f]{16}$/);
  });

  it('differs between chats', () => {
    const a = getDemoDeck('the-backchannel')!;
    const b = getDemoDeck('lagos-tech-bros')!;
    expect(chatFingerprint(a.telemetry)).not.toBe(chatFingerprint(b.telemetry));
  });
});

describe('passStore', () => {
  const tempDirs: string[] = [];

  afterEach(async () => {
    await Promise.all(tempDirs.map((d) => fs.rm(d, { recursive: true, force: true })));
    tempDirs.length = 0;
  });

  async function freshStore() {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'communitea-passes-'));
    tempDirs.push(dir);
    return createPassStore(dir);
  }

  it('records consent, only works once paid, and binds to the first chat', async () => {
    const store = await freshStore();
    await store.recordCheckout('CTEA-NGN-ABC123', 'a@b.com', '2026-12-07T10:00:00.000Z');

    expect(await store.claim('CTEA-NGN-ABC123', 'chat-a')).toBe('not_paid');

    await store.markPaid('CTEA-NGN-ABC123');
    const record = await store.get('CTEA-NGN-ABC123');
    expect(record?.consentAt).toBe('2026-12-07T10:00:00.000Z');
    expect(record?.paidAt).toBeTruthy();

    expect(await store.claim('CTEA-NGN-ABC123', 'chat-a')).toBe('ok');
    expect(await store.claim('CTEA-NGN-ABC123', 'chat-a')).toBe('ok');
    expect(await store.claim('CTEA-NGN-ABC123', 'chat-b')).toBe('other_chat');
  });

  it('rejects unknown and malformed references', async () => {
    const store = await freshStore();
    expect(await store.claim('NOPE-1234', 'chat-a')).toBe('not_found');
    expect(await store.claim('../../etc/passwd', 'chat-a')).toBe('not_found');
    await store.markPaid('../evil');
    expect(await store.get('../evil')).toBeNull();
  });

  it('caps AI roasts per pass and gives back failed ones', async () => {
    const store = await freshStore();
    await store.markPaid('CTEA-NGN-ROAST1');
    for (let i = MAX_ROASTS - 1; i >= 0; i--) {
      expect(await store.useRoast('CTEA-NGN-ROAST1')).toBe(i);
    }
    expect(await store.useRoast('CTEA-NGN-ROAST1')).toBeNull();
    await store.refundRoast('CTEA-NGN-ROAST1');
    expect(await store.useRoast('CTEA-NGN-ROAST1')).toBe(0);
    expect(await store.useRoast('NOPE-1234')).toBeNull();
  });
});

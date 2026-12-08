import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { getDemoDeck } from '@/lib/demo/demos';
import { createLocalDeckStorage } from '@/lib/storage/local-store';

describe('localDeckStorage', () => {
  const tempDirs: string[] = [];

  afterEach(async () => {
    await Promise.all(tempDirs.map((d) => fs.rm(d, { recursive: true, force: true })));
    tempDirs.length = 0;
  });

  it('saves, reads, unlocks pro, and deletes with valid token only', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'communitea-decks-'));
    tempDirs.push(dir);
    const store = createLocalDeckStorage(dir);
    const demo = getDemoDeck('the-backchannel')!;

    const saved = await store.save(demo, '30d');
    expect(saved.id).toBeTruthy();
    expect(saved.deleteToken).toBeTruthy();
    expect(saved.expiresAt).not.toBeNull();

    const loaded = await store.get(saved.id);
    expect(loaded).not.toBeNull();
    expect(loaded?.deck.meta.id).toBe(saved.id);
    expect(loaded?.proUnlocked).toBe(false);

    const unlocked = await store.markProUnlocked(saved.id);
    expect(unlocked).toBe(true);
    const reloaded = await store.get(saved.id);
    expect(reloaded?.proUnlocked).toBe(true);

    const badDelete = await store.delete(saved.id, 'wrong-token');
    expect(badDelete).toBe('unauthorized');

    const goodDelete = await store.delete(saved.id, saved.deleteToken);
    expect(goodDelete).toBe('deleted');
    expect(await store.get(saved.id)).toBeNull();
  });
});

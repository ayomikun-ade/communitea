import { describe, expect, it } from 'vitest';
import { BodyTooLargeError, readJson } from '@/lib/http';

const post = (body: string, headers: Record<string, string> = {}) =>
  new Request('http://x/api', { method: 'POST', body, headers });

describe('readJson', () => {
  it('parses a normal body', async () => {
    expect(await readJson(post('{"a":1}'))).toEqual({ a: 1 });
  });
  it('refuses a body over the limit', async () => {
    await expect(
      readJson(post(JSON.stringify({ a: 'x'.repeat(200) })), 100)
    ).rejects.toBeInstanceOf(BodyTooLargeError);
  });
  it('refuses early when the declared length is too big', async () => {
    await expect(readJson(post('{}', { 'content-length': '5000000' }))).rejects.toBeInstanceOf(
      BodyTooLargeError
    );
  });
});

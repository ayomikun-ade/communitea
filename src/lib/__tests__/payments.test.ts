import { createHmac } from 'node:crypto';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { verifyStandardWebhookSignature } from '@/lib/payments/crosspoint';
import { createMockNgnPaymentProvider } from '@/lib/payments/mock-ngn';
import { formatNaira, PRO_PASS_PRICE_KOBO } from '@/lib/payments/types';

describe('Naira Pro Pass payments', () => {
  const tempDirs: string[] = [];

  afterEach(async () => {
    await Promise.all(tempDirs.map((d) => fs.rm(d, { recursive: true, force: true })));
    tempDirs.length = 0;
  });

  it('formats ₦1,000 and runs mock NGN initialize, verify, and webhook checks', async () => {
    expect(formatNaira(PRO_PASS_PRICE_KOBO)).toBe('₦1,000');

    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'communitea-pay-'));
    tempDirs.push(dir);
    const provider = createMockNgnPaymentProvider(dir);

    const init = await provider.initializeTransaction({
      email: 'dev@communitea.ng',
      amountKobo: PRO_PASS_PRICE_KOBO,
      metadata: { deckId: 'abc123' },
    });
    expect(init.currency).toBe('NGN');
    expect(init.reference).toMatch(/^CTEA-NGN-/);

    const verified = await provider.verifyTransaction(init.reference);
    expect(verified.verified).toBe(true);
    expect(verified.amountKobo).toBe(PRO_PASS_PRICE_KOBO);
    expect(verified.deckId).toBe('abc123');

    const badVerify = await provider.verifyTransaction('INVALID-REF');
    expect(badVerify.verified).toBe(false);

    const payload = JSON.stringify({ event: 'charge.success', data: { reference: init.reference } });
    const sig = createHmac('sha512', 'dev-ngn-webhook-secret').update(payload).digest('hex');
    expect(provider.verifyWebhook(payload, { legacySignature: sig })).toBe(true);
    expect(provider.verifyWebhook(payload, { legacySignature: 'bad-sig' })).toBe(false);
  });

  it('verifies Crosspoint Standard Webhooks HMAC-SHA256 signatures and rejects tampering/stale timestamps', () => {
    const rawSecret = Buffer.from('super-secret-crosspoint-key', 'utf8');
    const secret = `whsec_${rawSecret.toString('base64')}`;
    const webhookId = 'msg_12345';
    const now = 1_765_000_000;
    const webhookTimestamp = String(now);
    const rawBody = JSON.stringify({ type: 'order.paid', data: { reference: 'ref_001' } });

    const expectedB64 = createHmac('sha256', rawSecret)
      .update(`${webhookId}.${webhookTimestamp}.${rawBody}`)
      .digest('base64');

    const valid = verifyStandardWebhookSignature(
      rawBody,
      {
        webhookId,
        webhookTimestamp,
        webhookSignature: `v1,${expectedB64}`,
      },
      secret,
      now
    );
    expect(valid).toBe(true);

    // Tampered body fails
    const tampered = verifyStandardWebhookSignature(
      rawBody + ' ',
      {
        webhookId,
        webhookTimestamp,
        webhookSignature: `v1,${expectedB64}`,
      },
      secret,
      now
    );
    expect(tampered).toBe(false);

    // Stale timestamp (> 300s) fails
    const stale = verifyStandardWebhookSignature(
      rawBody,
      {
        webhookId,
        webhookTimestamp,
        webhookSignature: `v1,${expectedB64}`,
      },
      secret,
      now + 600
    );
    expect(stale).toBe(false);
  });
});

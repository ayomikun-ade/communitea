import { describe, expect, it } from 'vitest';
import { getDemoDeck } from '@/lib/demo/demos';
import { formatWhatsAppReceipt } from '@/lib/export/whatsapp-receipt';

describe('exports', () => {
  it('formats a WhatsApp text receipt', () => {
    const deck = getDemoDeck('the-backchannel');
    expect(deck).not.toBeNull();
    if (!deck) return;

    const receipt = formatWhatsAppReceipt(deck);
    expect(receipt).toContain('COMMUNITEA RECAP — THE BACKCHANNEL');
    expect(receipt).toContain('5,240');
    expect(receipt).toContain('Simi');
  });
});

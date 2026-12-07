import { describe, expect, it } from 'vitest';
import { getDemoDeck } from '@/lib/demo/demos';
import { generateStandaloneHtml } from '@/lib/export/html-exporter';
import { formatWhatsAppReceipt } from '@/lib/export/whatsapp-receipt';

describe('exports', () => {
  it('formats a WhatsApp text receipt and generates valid standalone HTML', () => {
    const deck = getDemoDeck('gossip-zone');
    expect(deck).not.toBeNull();
    if (!deck) return;

    const receipt = formatWhatsAppReceipt(deck);
    expect(receipt).toContain('COMMUNITEA WRAPPED — GOSSIP ZONE');
    expect(receipt).toContain('5,240');
    expect(receipt).toContain('truella.');

    const html = generateStandaloneHtml(deck);
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('GOSSIP ZONE');
    expect(html).toContain('CERTIFIED TEA FACTORY');
  });
});

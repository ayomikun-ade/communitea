import { describe, expect, it } from 'vitest';
import { applyPrivacyMask, parseWhatsAppChat } from '@/lib/parsers/whatsapp';

describe('parseWhatsAppChat', () => {
  it('parses iOS and Android formats with invisible Unicode chars and multiline messages', () => {
    const sample = [
      '\ufeff\u200e[18/06/2026, 21:05:10] \u200eVixs: Messages and calls are end-to-end encrypted.',
      '\u200e[18/06/2026, 9:06:12\u202fPM] truella.: omo see what happened',
      'at standup today 💀',
      '18/06/2026, 9:08 pm - Dami: <Media omitted>',
      '18/06/2026, 9:09 pm - truella.: sticker omitted',
      '18/06/2026, 9:10 pm - Kola: This message was deleted',
    ].join('\n');

    const res = parseWhatsAppChat(sample);
    expect(res.meta.detectedDateOrder).toBe('DMY');
    expect(res.meta.dateOrderAmbiguous).toBe(false);
    expect(res.messages).toHaveLength(4);
    expect(res.messages[0].text).toBe('omo see what happened\nat standup today 💀');
    expect(res.messages[0].hour).toBe(21);
    expect(res.messages[1].type).toBe('media');
    expect(res.messages[2].type).toBe('sticker');
    expect(res.messages[3].type).toBe('deleted');
  });

  it('auto-detects MDY when second position exceeds 12 and supports manual override', () => {
    const mdySample = [
      '[04/22/2026, 10:00:00 AM] Alice: Morning!',
      '[04/23/2026, 10:05:00 AM] Bob: Yo!',
    ].join('\n');

    const autoRes = parseWhatsAppChat(mdySample);
    expect(autoRes.meta.detectedDateOrder).toBe('MDY');
    expect(autoRes.messages[0].isoDate).toBe('2026-04-22');

    const ambiguousSample = '[04/05/2026, 10:00:00 AM] Alice: Ambiguous date';
    const ambRes = parseWhatsAppChat(ambiguousSample);
    expect(ambRes.meta.dateOrderAmbiguous).toBe(true);
    expect(ambRes.messages[0].isoDate).toBe('2026-05-04'); // defaults DMY

    const overrideRes = parseWhatsAppChat(ambiguousSample, { dateOrder: 'MDY' });
    expect(overrideRes.meta.dateOrderAmbiguous).toBe(false);
    expect(overrideRes.messages[0].isoDate).toBe('2026-04-05');
  });

  it('parses group renames, departures, and WhatsApp poll blocks', () => {
    const sample = [
      '20/06/2026, 14:00 - Vixs changed the subject from "Standup" to "GOSSIP ZONE"',
      '20/06/2026, 14:01 - Tobi left',
      '20/06/2026, 14:05 - truella.: POLL:',
      'Amala spot?',
      'OPTION: Yakoyo (4 votes)',
      'OPTION: White House (2 votes)',
    ].join('\n');

    const res = parseWhatsAppChat(sample);
    expect(res.renames).toHaveLength(1);
    expect(res.renames[0]).toEqual({
      date: '2026-06-20',
      actor: 'Vixs',
      from: 'Standup',
      to: 'GOSSIP ZONE',
    });
    expect(res.departedMembers).toEqual(['Tobi']);
    expect(res.polls).toHaveLength(1);
    expect(res.polls[0].totalVotes).toBe(6);
    expect(res.meta.inferredGroupName).toBe('GOSSIP ZONE');
  });

  it('applies privacy masking for URLs, phone numbers, and member aliases', () => {
    const sample = [
      '[20/06/2026, 14:00:00] truella.: call +234 801 234 5678 or check https://example.com',
      '[20/06/2026, 14:01:00] Vixs: bet',
    ].join('\n');

    const parsed = parseWhatsAppChat(sample);
    const masked = applyPrivacyMask(parsed, { aliasNames: true, stripPii: true });

    expect(masked.messages[0].sender).toBe('Tea Spiller #1');
    expect(masked.messages[1].sender).toBe('Tea Spiller #2');
    expect(masked.messages[0].text).toContain('[phone]');
    expect(masked.messages[0].text).toContain('[link]');
    expect(masked.messages[0].text).not.toContain('801');
  });
});

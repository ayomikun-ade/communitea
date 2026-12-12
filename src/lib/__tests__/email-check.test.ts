import { describe, expect, it } from 'vitest';
import { checkEmail } from '@/lib/email-check';

describe('checkEmail', () => {
  it('accepts normal addresses', () => {
    for (const e of ['ada@gmail.com', 'ada@company.ng', 'a.b+pro@yahoo.co.uk', 'x@mail.com']) {
      expect(checkEmail(e).ok).toBe(true);
    }
    expect(checkEmail('  Ada@GMAIL.com ')).toEqual({ ok: true, email: 'Ada@gmail.com' });
  });

  it('suggests a fix for provider typos', () => {
    expect(checkEmail('blahblah@gmail.cm')).toMatchObject({
      ok: false,
      suggestion: 'blahblah@gmail.com',
    });
    expect(checkEmail('ada@gmial.com')).toMatchObject({ suggestion: 'ada@gmail.com' });
    expect(checkEmail('ada@yahooo.com')).toMatchObject({ suggestion: 'ada@yahoo.com' });
    expect(checkEmail('ada@hotmial.com')).toMatchObject({ suggestion: 'ada@hotmail.com' });
    expect(checkEmail('ada@company.con')).toMatchObject({ suggestion: 'ada@company.com' });
  });

  it('leaves real domains that are near a provider alone', () => {
    for (const e of ['ada@hotmart.com', 'ada@email.com', 'ada@gmx.com', 'ada@acme.co']) {
      expect(checkEmail(e).ok).toBe(true);
    }
    expect(checkEmail('ada@gmail.co.uk')).toMatchObject({ suggestion: 'ada@gmail.com' });
  });

  it('rejects things that are not emails', () => {
    for (const e of [
      '',
      'ada',
      'ada@',
      'ada@gmail',
      'ada @gmail.com',
      'ada@@gmail.com',
      'a@b..com',
    ]) {
      expect(checkEmail(e).ok).toBe(false);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { compactCount } from './number';

describe('compactCount', () => {
  it('keeps small counts exact', () => {
    expect(compactCount(0)).toBe('0');
    expect(compactCount(9_999)).toBe('9,999');
  });
  it('shortens big counts without rounding up', () => {
    expect(compactCount(10_000)).toBe('10k');
    expect(compactCount(12_399)).toBe('12.3k');
    expect(compactCount(99_999)).toBe('99.9k');
    expect(compactCount(241_395)).toBe('241k');
    expect(compactCount(999_999)).toBe('999k');
    expect(compactCount(1_000_000)).toBe('1M');
    expect(compactCount(1_299_000)).toBe('1.2M');
  });
});

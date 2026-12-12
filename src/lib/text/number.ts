/**
 * Short form for big counts that share a row with other stats: 9,876 stays exact,
 * 241,395 becomes "241k", 12,345 becomes "12.3k", 1,234,567 becomes "1.2M".
 * Rounds down so a card never claims more messages than the chat has.
 */
export function compactCount(value: number): string {
  const v = Math.max(0, Math.floor(value));
  if (v < 10_000) return v.toLocaleString('en-US');
  const [div, unit] = v >= 1_000_000 ? [1_000_000, 'M'] : [1_000, 'k'];
  const scaled = v / div;
  const decimals = scaled < 100 ? 1 : 0;
  const factor = 10 ** decimals;
  const floored = Math.floor(scaled * factor) / factor;
  return `${floored.toFixed(decimals).replace(/\.0$/, '')}${unit}`;
}

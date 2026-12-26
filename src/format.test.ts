/** @author Guilherme Conte */
import { describe, expect, it } from 'vitest';
import { formatCount, formatDaysAgo } from './format';

describe('formatCount', () => {
  it.each([
    [0, '0 estrelas'],
    [1, '1 estrela'],
    [108234, '108.234 estrelas'],
  ])('formata %i', (count, expected) => {
    expect(formatCount(count, 'estrela', 'estrelas')).toBe(expected);
  });
});

describe('formatDaysAgo', () => {
  const now = new Date('2026-12-26T12:00:00Z');

  it.each([
    ['2026-12-26T11:00:00Z', 'hoje'],
    ['2026-12-26T12:00:05Z', 'hoje'],
    ['2026-12-25T11:00:00Z', 'ontem'],
    ['2026-12-16T12:00:00Z', 'há 10 dias'],
    ['2026-09-26T12:00:00Z', 'há 3 meses'],
    ['2025-12-20T12:00:00Z', 'há 1 ano'],
    ['2023-12-26T12:00:00Z', 'há 3 anos'],
  ])('descreve %s como %s', (date, expected) => {
    expect(formatDaysAgo(date, now)).toBe(expected);
  });
});

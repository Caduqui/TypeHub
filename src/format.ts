/** @author Guilherme Conte */
const LOCALE = 'pt-BR';
const DAY_IN_MS = 24 * 60 * 60 * 1000;

const numberFormat = new Intl.NumberFormat(LOCALE);
const dayFormat = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' });
// Sem 'auto', que devolveria “ano passado” e quebraria a frase “atualizado …”.
const longSpanFormat = new Intl.RelativeTimeFormat(LOCALE);

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

export function formatCount(count: number, singular: string, plural: string): string {
  return `${formatNumber(count)} ${count === 1 ? singular : plural}`;
}

export function formatDaysAgo(isoDate: string, now = new Date()): string {
  const days = Math.max(0, Math.floor((now.getTime() - Date.parse(isoDate)) / DAY_IN_MS));

  if (days < 30) return dayFormat.format(-days, 'day');
  if (days < 365) return longSpanFormat.format(-Math.floor(days / 30), 'month');
  return longSpanFormat.format(-Math.floor(days / 365), 'year');
}

import { formatActivityNumber } from '../Content/Activity.ts';

type CountFormat = 'minutes' | 'tenths';
export type CountPresentation = { format?: CountFormat; prefix?: string; suffix?: string };
export function formatCount(value: number | null, format?: string, prefix = '', suffix = '') {
  if (value === null) return '-';
  const display =
    format === 'minutes'
      ? String(Math.floor(value / 60)) + ' ч ' + String(value % 60) + ' мин'
      : format === 'tenths'
        ? (value / 10).toFixed(1).replace('.', ',')
        : formatActivityNumber(value);
  return prefix + display + suffix;
}

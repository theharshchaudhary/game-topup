import type { StoreSettings } from './types';

const SEPARATORS = { dot: '.', comma: ',', space: ' ', none: '' };

/** Mirrors Settings::money() on the server, so prices look the same on screen and in emails. */
export function moneyFormatter(general: StoreSettings['general']): (value: number) => string {
  return (value) => {
    const [whole, fraction] = value.toFixed(general.currencyDecimals).split('.');
    const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, SEPARATORS[general.thousandsSeparator]);
    const number = fraction ? grouped + SEPARATORS[general.decimalSeparator] + fraction : grouped;
    switch (general.currencyPosition) {
      case 'before':
        return general.currencySymbol + number;
      case 'after':
        return number + general.currencySymbol;
      case 'after-space':
        return `${number} ${general.currencySymbol}`;
      default:
        return `${general.currencySymbol} ${number}`;
    }
  };
}

export function feeLabel(method: { feeFlat: number; feePercent: number }, money: (value: number) => string): string {
  const parts = [];
  if (method.feePercent > 0) parts.push(`${method.feePercent}%`);
  if (method.feeFlat > 0) parts.push(money(method.feeFlat));
  return parts.join(' + ');
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

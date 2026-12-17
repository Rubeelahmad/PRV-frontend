// Display rules: day first (en-GB), 24-hour times, AED money, "—" for a missing value.
export const EMPTY = '—';

// Dates from the API are UTC midnight. Format them in the Dubai zone so that
// every laptop shows the same calendar day, whatever its own timezone is.
const TIME_ZONE = 'Asia/Dubai';

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: TIME_ZONE,
});

const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: TIME_ZONE,
});

const numberFormat = new Intl.NumberFormat('en-GB');

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return EMPTY;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? EMPTY : dateFormat.format(d);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return EMPTY;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? EMPTY : dateTimeFormat.format(d).replace(',', '');
}

export function formatPrice(value: number | null | undefined): string {
  return value == null ? EMPTY : `AED ${numberFormat.format(value)}`;
}

export function formatCount(value: number | null | undefined): string {
  return value == null ? EMPTY : numberFormat.format(value);
}

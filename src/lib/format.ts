// Display rules: day first (en-GB), AED money, "—" for a missing value.
// No time of day is shown on this screen; if one is added, use en-GB with hourCycle 'h23'.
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

const numberFormat = new Intl.NumberFormat('en-GB');

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return EMPTY;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? EMPTY : dateFormat.format(d);
}

export function formatPrice(value: number | null | undefined): string {
  return value == null ? EMPTY : `AED ${numberFormat.format(value)}`;
}

export function formatCount(value: number | null | undefined): string {
  return value == null ? EMPTY : numberFormat.format(value);
}

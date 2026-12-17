import { apiGet, type Listing, type ListingStatus } from './mockApi';
import { sanitizePage, sanitizeSearch } from './sanitize';

export type { Listing, ListingStatus };

// `agent` is NOT in openapi.json yet. We send it anyway, as asked for in HANDOFF.md.
export type SortKey = 'price' | 'beds' | 'listedAt' | 'agent' | 'updatedAt';
export type Order = 'asc' | 'desc';

export const PAGE_SIZE = 20;

export type ListingsQuery = {
  page: number;
  sort: SortKey;
  order: Order;
  q: string;
  statuses: ListingStatus[];
  beds: number[]; // NOT in openapi.json yet. Sent as asked for in HANDOFF.md
};

export type ListingsResponse = {
  data: Listing[];
  meta: { total: number; page: number; pageSize: number };
};

export type Stats = { draft: number; live: number; sold: number; total: number };

const STATUS_VALUES: ListingStatus[] = ['draft', 'live', 'sold'];

// The server is another team's. Check the shape of what it sends before the UI uses it.
// A wrong shape is treated like a failed request (toast + failed table), not a crash.
function isListing(x: unknown): x is Listing {
  const l = x as Listing;
  return (
    !!l &&
    typeof l.id === 'string' &&
    typeof l.reference === 'string' &&
    typeof l.title === 'string' &&
    typeof l.community === 'string' &&
    (l.price === null || typeof l.price === 'number') &&
    typeof l.beds === 'number' &&
    STATUS_VALUES.includes(l.status) &&
    typeof l.listedAt === 'string' &&
    (l.agent === null || (!!l.agent && typeof l.agent.displayName === 'string'))
  );
}

function isListingsResponse(x: unknown): x is ListingsResponse {
  const r = x as ListingsResponse;
  return (
    !!r &&
    Array.isArray(r.data) &&
    r.data.every(isListing) &&
    !!r.meta &&
    Number.isInteger(r.meta.total) &&
    r.meta.total >= 0
  );
}

function isStats(x: unknown): x is Stats {
  const s = x as Stats;
  return !!s && [s.draft, s.live, s.sold, s.total].every((n) => Number.isInteger(n) && n >= 0);
}

export async function fetchListings(query: ListingsQuery): Promise<ListingsResponse> {
  const res = await apiGet<unknown>('/crm/listings', {
    page: sanitizePage(query.page),
    pageSize: PAGE_SIZE,
    sort: query.sort,
    order: query.order,
    q: sanitizeSearch(query.q) || undefined,
    // Whole numbers from 1 to 10 only, comma-separated like `status`.
    beds: query.beds.filter((n) => Number.isInteger(n) && n >= 1 && n <= 10).join(',') || undefined,
    // Only known statuses are ever sent.
    status: query.statuses.filter((s) => STATUS_VALUES.includes(s)).join(',') || undefined,
  });
  if (!isListingsResponse(res)) throw new Error('Unexpected response shape from /crm/listings');
  return res;
}

// Stats only ever carry `q`. The API answers 400 to anything else
// (sort, order, page, status...), so never add to this object.
export async function fetchStats(q: string): Promise<Stats> {
  const res = await apiGet<unknown>('/crm/listings/stats', { q: sanitizeSearch(q) || undefined });
  if (!isStats(res)) throw new Error('Unexpected response shape from /crm/listings/stats');
  return res;
}

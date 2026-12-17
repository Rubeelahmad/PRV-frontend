import { apiGet, type Listing, type ListingStatus } from './mockApi';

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
};

export type ListingsResponse = {
  data: Listing[];
  meta: { total: number; page: number; pageSize: number };
};

export type Stats = { draft: number; live: number; sold: number; total: number };

export function fetchListings(query: ListingsQuery): Promise<ListingsResponse> {
  return apiGet<ListingsResponse>('/crm/listings', {
    page: query.page,
    pageSize: PAGE_SIZE,
    sort: query.sort,
    order: query.order,
    q: query.q.trim() || undefined,
    status: query.statuses.length ? query.statuses.join(',') : undefined,
  });
}

// Stats only ever carry `q`. The API answers 400 to anything else
// (sort, order, page, status...), so never add to this object.
export function fetchStats(q: string): Promise<Stats> {
  return apiGet<Stats>('/crm/listings/stats', { q: q.trim() || undefined });
}

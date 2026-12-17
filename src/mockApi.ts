// mockApi.ts: stands in for the Provident API. Paste it as it is and do not edit it.
export type ListingStatus = 'draft' | 'live' | 'sold';
export type Listing = {
  id: string;
  reference: string;
  title: string;
  community: string;
  price: number | null;
  beds: number;
  status: ListingStatus;
  listedAt: string; // ISO 8601, UTC
  updatedAt: string; // ISO 8601, UTC
  agent: { id: string; displayName: string } | null;
};

export class ApiError extends Error {
  statusCode: number;
  code: string;
  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

type Params = Record<string, string | number | undefined>;

const COMMUNITIES = ['Dubai Marina', 'JVC', 'Downtown', 'Palm Jumeirah', 'Business Bay'];
const AGENTS = [
  { id: 'u1', displayName: 'Sara Khan' },
  { id: 'u2', displayName: 'Omar Haddad' },
  { id: 'u3', displayName: 'Lina Petrova' },
  { id: 'u4', displayName: 'Ravi Menon' },
];
const STATUSES: ListingStatus[] = ['draft', 'live', 'sold'];

const DATA: Listing[] = Array.from({ length: 237 }, (_, i) => ({
  id: String(i + 1),
  reference: `PRV-${10000 + i}`,
  title: `${(i % 4) + 1}BR apartment ${i + 1}`,
  community: COMMUNITIES[i % COMMUNITIES.length],
  price: i % 17 === 0 ? null : 450_000 + ((i * 7919) % 60) * 85_000,
  beds: (i % 4) + 1,
  status: STATUSES[i % 3],
  listedAt: new Date(Date.UTC(2026, (i * 5) % 12, (i % 27) + 1)).toISOString(),
  updatedAt: new Date(Date.UTC(2026, 10, 1) + i * 7 * 3_600_000).toISOString(),
  agent: i % 23 === 0 ? null : AGENTS[i % AGENTS.length],
}));

const SORTABLE = ['price', 'beds', 'listedAt', 'updatedAt'] as const;
type SortKey = (typeof SORTABLE)[number];
const isSortKey = (k: string): k is SortKey => (SORTABLE as readonly string[]).includes(k);

function search(params: Params) {
  const q = String(params.q ?? '').trim().toLowerCase();
  return DATA.filter(
    (l) => !q || `${l.reference} ${l.title} ${l.community}`.toLowerCase().includes(q),
  );
}

export async function apiGet<T>(path: string, params: Params = {}): Promise<T> {
  await new Promise((r) => setTimeout(r, 200 + Math.random() * 1200));
  if (Math.random() < 0.1) throw new ApiError(500, 'INTERNAL', 'Internal server error');
  const sent = Object.keys(params).filter((k) => params[k] !== undefined && params[k] !== '');

  if (path === '/crm/listings') {
    const page = Number(params.page ?? 0);
    const pageSize = Number(params.pageSize ?? 20);
    if (pageSize > 50) throw new ApiError(400, 'VALIDATION', 'pageSize must be 50 or less');
    const statuses = String(params.status ?? '').split(',').filter(Boolean);
    const requested = String(params.sort ?? '');
    const key: SortKey = isSortKey(requested) ? requested : 'updatedAt';
    const dir = params.order === 'asc' ? 1 : -1;
    const rows = search(params)
      .filter((l) => !statuses.length || statuses.includes(l.status))
      .sort((a, b) => {
        const av = a[key];
        const bv = b[key];
        if (av == null && bv == null) return a.id.localeCompare(b.id);
        if (av == null) return 1;
        if (bv == null) return -1;
        return (av < bv ? -1 : av > bv ? 1 : 0) * dir || a.id.localeCompare(b.id);
      });
    const start = page * pageSize;
    return {
      data: rows.slice(start, start + pageSize),
      meta: { total: rows.length, page, pageSize },
    } as T;
  }

  if (path === '/crm/listings/stats') {
    const undeclared = sent.filter((k) => k !== 'q');
    if (undeclared.length) {
      throw new ApiError(400, 'VALIDATION', `Unknown parameter: ${undeclared.join(', ')}`);
    }
    const counts = { draft: 0, live: 0, sold: 0, total: 0 };
    for (const l of search(params)) {
      counts[l.status] += 1;
      counts.total += 1;
    }
    return counts as T;
  }

  throw new ApiError(404, 'NOT_FOUND', `No route for ${path}`);
}

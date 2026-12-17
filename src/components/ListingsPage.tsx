'use client';

import { useEffect, useState } from 'react';
import { fetchListings, PAGE_SIZE, type Listing, type ListingStatus, type SortKey } from '@/lib/api';
import { EMPTY, formatDate, formatPrice } from '@/lib/format';
import { MAX_SEARCH_LENGTH, sanitizeSearch } from '@/lib/sanitize';
import { loadSort, saveSort, type SortState } from '@/lib/sortStorage';
import { useReportError } from './ErrorToast';
import { StatCards } from './StatCards';

type Column = {
  label: string;
  sortKey?: SortKey; // present = the header is clickable
  align?: 'right';
  render: (l: Listing) => React.ReactNode;
};

const STATUS_STYLES: Record<ListingStatus, string> = {
  draft: 'bg-slate-100 text-slate-700 ring-slate-300',
  live: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  sold: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
};

const COLUMNS: Column[] = [
  { label: 'Reference', render: (l) => <span className="font-medium">{l.reference}</span> },
  { label: 'Title', render: (l) => l.title },
  { label: 'Community', render: (l) => l.community },
  { label: 'Price', sortKey: 'price', align: 'right', render: (l) => formatPrice(l.price) },
  { label: 'Beds', sortKey: 'beds', align: 'right', render: (l) => l.beds },
  { label: 'Listed on', sortKey: 'listedAt', render: (l) => formatDate(l.listedAt) },
  { label: 'Agent', sortKey: 'agent', render: (l) => l.agent?.displayName ?? EMPTY },
  {
    label: 'Status',
    render: (l) => (
      <span
        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${STATUS_STYLES[l.status]}`}
      >
        {l.status}
      </span>
    ),
  },
];

const STATUSES: { value: ListingStatus; label: string }[] = [
  { value: 'draft', label: 'Draft' },
  { value: 'live', label: 'Live' },
  { value: 'sold', label: 'Sold' },
];

const BEDS_OPTIONS = [1, 2, 3, 4];

type TableState = { kind: 'loading' | 'ready' | 'error'; rows: Listing[]; total: number };

const btn =
  'rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white';

export function ListingsPage() {
  const reportError = useReportError();
  // The remembered sort is read after mount, so the server HTML and the first
  // client render match (localStorage does not exist on the server).
  const [sort, setSort] = useState<SortState | null>(null);
  const [page, setPage] = useState(0);
  const [searchText, setSearchText] = useState(''); // what is typed
  const [q, setQ] = useState(''); // what is sent: typed text, 300 ms after typing stops
  const [statuses, setStatuses] = useState<ListingStatus[]>([]);
  const [beds, setBeds] = useState<number[]>([]);
  const [table, setTable] = useState<TableState>({ kind: 'loading', rows: [], total: 0 });
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    setSort(loadSort());
  }, []);

  useEffect(() => {
    const next = sanitizeSearch(searchText);
    if (next === q) return;
    const timer = setTimeout(() => {
      setQ(next);
      setPage(0); // a new search goes back to the first page
    }, 300);
    return () => clearTimeout(timer);
  }, [searchText, q]);

  useEffect(() => {
    if (!sort) return;
    // If the inputs change before the answer arrives, this run is stale:
    // its answer is dropped, so a slow old response can never replace a newer one.
    let stale = false;
    setTable((t) => ({ ...t, kind: 'loading' }));
    fetchListings({ page, sort: sort.sort, order: sort.order, q, statuses, beds })
      .then((res) => {
        if (stale) return;
        setTable({ kind: 'ready', rows: res.data, total: res.meta.total });
      })
      .catch((err) => {
        if (stale) return;
        reportError(err, 'listings');
        setTable({ kind: 'error', rows: [], total: 0 });
      });
    return () => {
      stale = true;
    };
  }, [page, sort, q, statuses, beds, reloadTick, reportError]);

  function onSort(key: SortKey) {
    if (!sort) return;
    const next: SortState =
      sort.sort === key
        ? { sort: key, order: sort.order === 'asc' ? 'desc' : 'asc' }
        : { sort: key, order: 'asc' };
    saveSort(next);
    setSort(next);
    setPage(0); // any change to sort goes back to the first page
  }

  function onStatuses(next: ListingStatus[]) {
    // Keep a fixed order so the same selection always sends the same string.
    setStatuses(STATUSES.map((s) => s.value).filter((v) => next.includes(v)));
    setPage(0); // any change to filters goes back to the first page
  }

  function toggleStatus(status: ListingStatus) {
    onStatuses(statuses.includes(status) ? statuses.filter((s) => s !== status) : [...statuses, status]);
  }

  function toggleBeds(n: number) {
    setBeds((current) => BEDS_OPTIONS.filter((b) => (b === n ? !current.includes(b) : current.includes(b))));
    setPage(0); // any change to filters goes back to the first page
  }

  function onCard(status: ListingStatus) {
    // Clicking the active card again clears the filter.
    onStatuses(statuses.length === 1 && statuses[0] === status ? [] : [status]);
  }

  const first = page * PAGE_SIZE + 1;
  const last = Math.min((page + 1) * PAGE_SIZE, table.total);
  const loading = table.kind === 'loading';

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Listings</h1>
        <p className="text-sm text-slate-500">Browse, search and filter every listing.</p>
      </header>

      <StatCards q={q} selected={statuses} onSelect={onCard} />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6">
        <input
          type="search"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search reference, title or community"
          aria-label="Search listings"
          maxLength={MAX_SEARCH_LENGTH}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 sm:max-w-sm"
        />
        <fieldset className="flex items-center gap-2">
          <legend className="sr-only">Filter by status</legend>
          <span aria-hidden className="text-sm text-slate-500">
            Status
          </span>
          {STATUSES.map((s) => {
            const on = statuses.includes(s.value);
            return (
              <button
                key={s.value}
                type="button"
                aria-pressed={on}
                onClick={() => toggleStatus(s.value)}
                className={`rounded-full border px-3 py-1 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  on
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </fieldset>
        <fieldset className="flex items-center gap-2">
          <legend className="sr-only">Filter by beds</legend>
          <span aria-hidden className="text-sm text-slate-500">
            Beds
          </span>
          {BEDS_OPTIONS.map((n) => {
            const on = beds.includes(n);
            return (
              <button
                key={n}
                type="button"
                aria-pressed={on}
                aria-label={`${n} ${n === 1 ? 'bed' : 'beds'}`}
                onClick={() => toggleBeds(n)}
                className={`h-8 w-8 rounded-full border text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  on
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {n}
              </button>
            );
          })}
        </fieldset>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                {COLUMNS.map((c) => {
                  const active = !!sort && sort.sort === c.sortKey;
                  return (
                    <th
                      key={c.label}
                      scope="col"
                      aria-sort={active ? (sort!.order === 'asc' ? 'ascending' : 'descending') : undefined}
                      className={`px-4 py-3 font-semibold ${c.align === 'right' ? 'text-right' : ''}`}
                    >
                      {c.sortKey ? (
                        <button
                          type="button"
                          onClick={() => onSort(c.sortKey!)}
                          className={`inline-flex items-center gap-1 uppercase tracking-wide hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                            active ? 'text-slate-900' : ''
                          }`}
                        >
                          {c.label}
                          <span aria-hidden className={active ? '' : 'opacity-30'}>
                            {active ? (sort!.order === 'asc' ? '▲' : '▼') : '↕'}
                          </span>
                        </button>
                      ) : (
                        c.label
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className={`divide-y divide-slate-100 ${loading && table.rows.length ? 'opacity-50' : ''}`}>
              {table.kind === 'error' ? (
                <tr>
                  <td colSpan={COLUMNS.length} className="px-4 py-16 text-center">
                    <p className="mb-3 text-slate-700">Listings could not be loaded.</p>
                    <button type="button" className={btn} onClick={() => setReloadTick((n) => n + 1)}>
                      Try again
                    </button>
                  </td>
                </tr>
              ) : table.kind === 'ready' && table.rows.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length} className="px-4 py-16 text-center text-slate-500">
                    No listings found.
                  </td>
                </tr>
              ) : table.rows.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length} className="px-4 py-16 text-center text-slate-400">
                    Loading listings…
                  </td>
                </tr>
              ) : (
                table.rows.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50">
                    {COLUMNS.map((c) => (
                      <td
                        key={c.label}
                        className={`whitespace-nowrap px-4 py-3 ${c.align === 'right' ? 'text-right tabular-nums' : ''}`}
                      >
                        {c.render(l)}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3">
          <p className="text-sm text-slate-500" aria-live="polite">
            {table.kind === 'ready' && table.total > 0 ? `Showing ${first}–${last} of ${table.total}` : ' '}
          </p>
          <div className="flex gap-2">
            <button type="button" className={btn} disabled={page === 0 || loading} onClick={() => setPage((p) => p - 1)}>
              Previous
            </button>
            <button
              type="button"
              className={btn}
              disabled={table.kind !== 'ready' || (page + 1) * PAGE_SIZE >= table.total}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

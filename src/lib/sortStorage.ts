import type { Order, SortKey } from '@/lib/api';

export type SortState = { sort: SortKey; order: Order };

export const DEFAULT_SORT: SortState = { sort: 'updatedAt', order: 'desc' };

const SORT_KEYS: SortKey[] = ['price', 'beds', 'listedAt', 'agent', 'updatedAt'];

// Sort is remembered per screen. The key names the screen.
const STORAGE_KEY = 'crm.listings.sort';

export function loadSort(): SortState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SORT;
    const parsed = JSON.parse(raw) as Partial<SortState>;
    // Never trust storage: a stale or edited value must not reach the API.
    if (
      parsed.sort &&
      SORT_KEYS.includes(parsed.sort) &&
      (parsed.order === 'asc' || parsed.order === 'desc')
    ) {
      return { sort: parsed.sort, order: parsed.order };
    }
  } catch {
    // Storage unavailable or corrupt: fall back to the default.
  }
  return DEFAULT_SORT;
}

export function saveSort(state: SortState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Not being able to remember the sort is not worth an error.
  }
}

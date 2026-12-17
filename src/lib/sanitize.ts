// Search text is typed by a person, so clean it before it goes anywhere near the API.
export const MAX_SEARCH_LENGTH = 100;

export function sanitizeSearch(raw: string): string {
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ') // control characters (tabs, newlines...) become spaces
    .replace(/\s+/g, ' ') // runs of whitespace become one space
    .trim()
    .slice(0, MAX_SEARCH_LENGTH);
}

// Page is a zero-based whole number, never negative.
export function sanitizePage(page: number): number {
  return Number.isFinite(page) ? Math.max(0, Math.floor(page)) : 0;
}

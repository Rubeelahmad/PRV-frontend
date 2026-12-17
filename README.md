# PRV-frontend: Provident CRM listings page (PRV-2417)

A listings screen for the Provident CRM: a server-driven table with sorting, paging,
search, a multi-status filter and live status counter cards.

Built with **Next.js (App Router)**, **React**, **TypeScript** and **Tailwind CSS**.
There are no UI component libraries.

## Features

- Listings table: Reference, Title, Community, Price, Beds, Listed on, Agent, Status
- 20 rows per page, Previous and Next, and a "Showing 21–40 of 237" summary
- Click a header to sort by Price, Beds, Listed on or Agent. Click again to flip the
  direction. An arrow marks the sorted column
- Search box that waits 300 ms after typing stops
- Multi-select Status filter (Draft, Live, Sold)
- Draft, Live and Sold counter cards for the current search. Clicking a card filters
  the table to that status, and clicking it again clears the filter
- Slow or failing API handled: the table and the cards load independently, and a slow
  old response can never replace a newer one

## Getting started

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. If that port is busy, Next prints the port it picked, or
run `npm run dev -- -p 3417`.

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | Run the TypeScript compiler without emitting files |

## There is no real backend

The server is not running. `src/lib/mockApi.ts` stands in for it: each call is delayed
200–1400 ms and about 10% of calls fail on purpose. It is provided by the interview
brief and must not be edited. Reload a few times to see the loading and error states.

The API contract is [`openapi.json`](openapi.json). It is the only source of truth about
the backend.

## Project structure

```
src/
  app/
    layout.tsx        Root layout, wraps the page in the error toast provider
    page.tsx          The listings route
    globals.css       Tailwind import
  components/
    ListingsPage.tsx  Table, sorting, paging, search and filter state
    StatCards.tsx     Draft / Live / Sold counter cards (own request, own state)
    ErrorToast.tsx    Top-right toast and the reportError hook
  lib/
    api.ts            Typed calls: fetchListings, fetchStats
    format.ts         en-GB dates, AED prices, "—" for missing values
    sortStorage.ts    Remembers the sort per screen in localStorage
    mockApi.ts        The mock server (do not edit)
openapi.json          API contract
HANDOFF.md            Request to the backend team (sort by agent)
CLAUDE.md             House rules for the team and for AI assistants
```

## How it works

**Everything is server-side.** Sort, search, filter and paging are query parameters
(`sort`, `order`, `q`, `status`, `page`, `pageSize`). The browser never sorts or filters
the rows it has loaded, because that would reorder 20 rows out of 237.

**Stale responses.** Each fetch effect sets a local `stale` flag in its cleanup. If the
inputs change before an answer arrives, the old answer is ignored.

**Independent requests.** The table and the counter cards fetch separately. If one fails,
the other keeps working.

**Stats only take `q`.** `fetchStats` sends the search text and nothing else. The API
answers 400 to any other parameter.

**Errors.** Every failure shows one toast, top right: "An error occurred, please try
again later". The detail is logged to the console only. A failed table says so inside
the table and never shows the "No listings found" empty state. Failed cards show "—".

**Remembered sort.** The sort is saved under `crm.listings.sort` and validated when read
back. It is loaded after the first render so the server HTML and the first client render
match.

**Validation and sanitising.** Search text has control characters removed, whitespace
collapsed and a 100-character limit (`src/lib/sanitize.ts`). Page numbers are clamped to
whole numbers of 0 or more, and only the known statuses (`draft`, `live`, `sold`) are
sent. The remembered sort is validated when read back. Every API response is
shape-checked in `src/lib/api.ts`, and a malformed answer is handled like a failed
request: one toast and the failed-table message, never a crash. React escapes all text,
and the app never uses `dangerouslySetInnerHTML`.

**Display rules.** Dates are day first (`en-GB`, shown in the Dubai timezone so every
laptop shows the same day). Prices read `AED 1,250,000`. Missing values show `—`. People
are shown by `displayName`.

## Decisions where the ticket was unclear

- The first click on a header sorts ascending and the second flips to descending. The
  default order (newest `updatedAt` first) has no visible column, so no arrow shows.
- Only the sort is remembered across refreshes. Search and filters are not.
- Clicking a card replaces any multi-select with that single status. The cards count the
  current search and ignore the status filter, so the numbers stay stable while you filter.
- The status filter is three toggle buttons rather than a dropdown, so selected statuses
  are always visible.

## Known limitation: Beds filter

Like the Agent sort, the contract has no beds filter. The page sends `beds=1,2` and
[`HANDOFF.md`](HANDOFF.md) asks the backend for it. Until then the buttons work but rows are not
filtered. Rows are never filtered in the browser.

## Known limitation: sorting by Agent

The contract only allows `price`, `beds`, `listedAt` and `updatedAt` for `sort`, and the
API silently ignores unknown keys. Sorting by agent therefore needs backend work, which
is written up in [`HANDOFF.md`](HANDOFF.md). The frontend already sends `sort=agent`.
Until the backend supports it, the Agent arrow shows but rows stay in newest-updated
order. This is deliberate: there is no browser-side workaround.

## House rules

The team's rules (API ownership, lists, errors, display, commits) are in
[`CLAUDE.md`](CLAUDE.md). Commits use the form `Area: what changed, in plain words`, and
files are staged by name.

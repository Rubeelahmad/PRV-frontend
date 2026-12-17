# PRV-frontend: Provident CRM listings page (PRV-2417)

A listings screen for the Provident CRM: a server-driven table with sorting, paging,
search, status and beds filters and live status counter cards.

Built with **Next.js (App Router)**, **React**, **TypeScript** and **Tailwind CSS**.
There are no UI component libraries.

## Features

- Listings table: Reference, Title, Community, Price, Beds, Listed on, Agent, Status
- 20 rows per page, Previous and Next, and a "Showing 21–40 of 237" summary
- Click a header to sort by Price, Beds, Listed on or Agent. Click again to flip the
  direction. An arrow marks the sorted column
- Search box that waits 300 ms after typing stops
- Multi-select Status filter (Draft, Live, Sold)
- Multi-select Beds filter (1, 2, 3, 4). **Needs a backend change before it filters rows:**
  see [What is waiting on the backend](#what-is-waiting-on-the-backend)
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
    ListingsPage.tsx  Table, sorting, paging, search, status and beds filters
    StatCards.tsx     Draft / Live / Sold counter cards (own request, own state)
    ErrorToast.tsx    Top-right toast and the reportError hook
  lib/
    api.ts            Typed calls (fetchListings, fetchStats) and response shape checks
    sanitize.ts       Search text and page number cleaning
    format.ts         en-GB dates, AED prices, "—" for missing values
    sortStorage.ts    Remembers the sort per screen in localStorage
    mockApi.ts        The mock server (do not edit)
openapi.json          API contract
HANDOFF.md            Requests to the backend team (sort by agent, filter by beds)
CLAUDE.md             House rules for the team and for AI assistants
```

## How it works

**Everything is server-side.** Sort, search, filter and paging are query parameters
(`sort`, `order`, `q`, `status`, `beds`, `page`, `pageSize`). The browser never sorts or filters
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
whole numbers of 0 or more, only the known statuses (`draft`, `live`, `sold`) are
sent, and beds are sent only as whole numbers from 1 to 10. The remembered sort is validated when read back. Every API response is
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
- The status and beds filters are rows of toggle buttons rather than dropdowns, so the
  selected values are always visible.
- Several beds can be picked at once and a listing matches any of them (like status).
  Picking none means no beds filter.
- The beds filter does not change the counter cards. Stats still take only `q`, and the
  cards describe the current search, not the filters.
- Any filter change (status, beds, a card click, search) returns to page 1.

## What is waiting on the backend

Two features are fully built in the UI but need the backend team before they affect the
rows. In both cases the contract cannot do what the ticket needs, so the page sends the
parameter it would like and [`HANDOFF.md`](HANDOFF.md) describes exactly what to build.
There is no browser-side workaround: rows are never sorted or filtered in the browser.

| Feature | What the page sends | Works today? | What you see until the backend ships |
|---|---|---|---|
| Sort by Agent | `sort=agent&order=asc\|desc` | Arrow, remembered sort, page reset: yes. Row order: no | The API ignores the key and returns newest `updatedAt` first |
| Filter by Beds | `beds=2,3` | Buttons, page reset: yes. Row filtering: no | The API ignores the parameter, so all bed counts stay visible |

Sorting by the **Beds column** is different and works today, because `beds` is already
an allowed `sort` key in the contract.

When the backend ships either one, no frontend change is needed, only a check that the
rows now behave. Add the new key to `openapi.json` at the same time.

## House rules

The team's rules (API ownership, lists, errors, display, commits) are in
[`CLAUDE.md`](CLAUDE.md). Commits use the form `Area: what changed, in plain words`, and
files are staged by name.

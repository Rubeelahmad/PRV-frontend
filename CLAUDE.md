# House rules: Provident CRM frontend

## The API belongs to another team
- You cannot see or change the backend. The contract (openapi.json) is the only truth about it.
- If the API cannot do what the ticket needs, do not work around it in the browser.
  Write a handoff for the backend team in HANDOFF.md, then build the frontend
  against what you asked for.
- A handoff names: the endpoint and method, the exact parameter or key you send, what the value means,
  the default direction, where empty values go, the tie-breaker, every screen that will use it,
  and what you need them to tell you back.

## Lists
- Sorting, filtering and paging happen on the server. Never sort or filter the rows you loaded:
  that reorders 20 rows out of thousands and lies about the rest.
- Every list endpoint silently ignores a sort key it does not know. It answers 200, newest updatedAt first.
  It never says the key was wrong.
- Sort is sent as `sort` + `order`, remembered per screen across refreshes,
  and any change to sort or filters goes back to the first page.
- Counter and stats calls never carry sort, order or paging.
- A list that failed to load must say so in the table. It must never show the empty state.

## Errors
- Show errors as a toast, top right, with one generic line: "An error occurred, please try again later".
- No inline error banners. No internal detail on screen (keys, codes, field names). Log the detail to the console.

## Display
- Dates are day first: 03/10/2026 is 3 October. Use en-GB. Times are 24-hour.
  Never call toLocaleDateString() without a locale: it uses the browser's, so US laptops show month first.
- Money: AED 1,250,000. A missing value shows —.
- People are shown by displayName.

## Commits
- Commit each finished piece of work. Not per edit, per finished piece.
- Stage files by name. Never `git add -A` or `git add .`.
- Message: "Area: what changed, in plain words", for example "Listings: sort by price and listed date".

## Project notes
- Stack: Next.js (App Router, `src/app`) + React + TypeScript + Tailwind CSS. No UI component libraries. `src/lib/mockApi.ts` stands in for the server: never edit it.
  Call `apiGet(path, params)` from it.
- Ticket: PRV-2417 listings page. Choices made where the ticket was unclear are written in README.md.

# Secret Santa: https://santa.mehulkundu.com

Secret Santa about knowing the person. No shop links, no ads.

One Cloudflare Worker (`src/`), a React app on shadcn/ui with the UI SDK base (`web/`), one D1 database (`schema.sql`).

    npm test                      # the draw
    npx wrangler d1 execute secret-santa --local --file=schema.sql
    npm run dev
    node e2e.mjs                  # full game against the dev server
    npm run deploy

Profiles are tap-to-choose; the categories and options live in `shared/prompts.js`.

No photos or file uploads.

The group can tap kind words about each other; only that person's Santa sees them, without names.

Rules that must stay true (one dated exception: on or after the reveal day, in India time, each player also sees who drew them): only a giver's own token ever returns their match; the organiser cannot see pairings.

## Season and limits

- Closes as 10 January 2027 starts (India time). The Worker serves one goodbye page and a cron deletes all data. Dates live in `shared/prompts.js`; the cron is in `wrangler.jsonc`.
- Free-plan guards (all per UTC day, counted by sampling 1 request in 10): at 85% of rows read, rows written or requests, new groups and joins pause; at 95% of rows written all saving pauses.
- The page is a static file, so only `/api/*` spends Worker requests. Saves are rate limited per address. Word taps are batched, and returning to the tab refreshes at most once a minute.

Not built: accounts or email (a lost personal link cannot be recovered), reminders.

## Run your own

Create a D1 database (`npx wrangler d1 create secret-santa`), put its id and your domain in `wrangler.jsonc`, then apply `schema.sql` with `--remote`.

Lost personal link (owner only; the same access shows who drew whom):

    npx wrangler d1 execute secret-santa --remote --command "SELECT g.title, p.name, 'https://santa.mehulkundu.com/#/p/' || p.token AS link FROM players p JOIN games g ON g.id = p.game_id WHERE p.name = 'NAME'"

# Secret Santa: design system rules

The app lives in `secret-santa/` (React + Tailwind 4 + shadcn on the UI SDK, one Worker). The look is **a paper letter on a snowy night sky**, with string lights at the top and pines and a snow globe at the foot. Keep that identity; do not restyle toward generic shadcn.

**These rules are enforced.** `scripts/check-design.mjs` runs inside every `vite build` (so `npm run build`, `npm run dev`, `npx vite build`) and in `npm test`. It fails the build and names the fix. If a line truly needs an exception, add a `design-ok: <reason>` comment on that line. Never weaken or skip the check; if a rule is wrong, change the rule in the script and here, in the same change.

## Where the system lives
- `web/src/index.css`: the ONLY place a colour, font family or layout size is written. Palette in `:root` (`--sky*`, `--paper*`, `--mist`, `--marigold`, `--ink`, `--post`, pines, bulbs); semantic vars (`--primary`, `--card`, `--muted-foreground`, …) point at them. Also `--radius`, `--shadow-sheet`, `--ease-out`, `--column`, `--gutter`, `--nav-h`, `--dock-h`, the `type-*` roles, `.letter` / `.candy`.
- `web/src/lib/shell.tsx`: **page structure.** `SiteShell`, `AppShell`, `Column`, `Panel`, `StickyActions`, `SectionNav`.
- `web/src/lib/shared.tsx`: content blocks: `Sheet` / `Surface` / `SHEET` (the one card), `PageTitle`, `Section`, `Row`, `Facts`, `Notice`, `Aside`, `Submit`, `Philosophy`.
- `web/src/lib/festive.tsx`: **the adapter for every vendor (React Bits) component.** The only file that imports `components/reactbits/*`.
- `web/src/components/ui/*`: shadcn parts, sized for this site (Button/Input `h-11 text-base`, Badge `h-6`, accordion triggers `text-base`). Never re-size per call site; fix the default. Button variants include `attention` (the one marigold button).

## Page structure (lib/shell.tsx)
Every screen is one of two shells. Pages only fill the column; they never set widths, gutters, min-height, `fixed`/`sticky` or the background.

```
SiteShell: home, join, closed            AppShell: a player's game (#/p/<token>)
┌────────────────────────────┐           ┌────────────────────────────┐
│ Lights                     │           │ Bar: group name ... action │ sticky
│ Wordmark · season line     │           ├────────────────────────────┤
│ [Notice]                   │           │ Column                     │
├────────────────────────────┤           │   Panel per tab:           │
│ Column                     │           │   Sheet / Sheet / Aside    │
│   PageTitle                │           │   (StickyActions in forms) │
│   Sheet / Sheet …          │           │                            │
├────────────────────────────┤           ├────────────────────────────┤
│ Footer: Globe · fine print │           │ SectionNav: bar on phones, │ fixed
│ Pines                      │           │ dock on wide screens       │
└────────────────────────────┘           └────────────────────────────┘
```
- **One left edge.** Everything (wordmark, titles, text, notices, sheets, footer copy) starts on the column's left edge. Nothing is centred except an object you hold: the snow globe, the chit, the gift (mark those lines `design-ok:`). The check rejects `text-center` / `self-center` elsewhere.
- **Keep the top tight.** The lights reserve a short strip (`h-36`); their canvas is taller and sits behind the page (`-z-10`), one strand on hooks, about one loop per 300px of width (more width = more loops, never a wider loop), the wordmark sits right under it, and content starts `pt-6` below the header. Don't add top padding or spacer blocks.
- **Column**: `--column` wide (36rem), `--gutter` padding, `gap-6` between blocks.
- **Inside a Sheet**: `gap-5` between parts (`Section`, `Row` both divide with `border-t pt-5`), `gap-3` within a part, `gap-2` between inline things (chips, a button row).
- **A new public page** goes inside `SiteShell` (route it in `main.tsx`). **A new player section** is a `Tab` plus a `Panel` in `player.tsx`, never new nav markup.
- **Blocks on the sky**: `PageTitle`, `Notice` (one per screen, marigold), `Aside` (quiet reminders), `Philosophy`. **Everything else is in a Sheet.**

## Two contexts, pick one per component
- **On the sky** (page background): `text-paper`, `text-mist`, `text-marigold`; borders `border-paper/10`. Never `text-foreground`.
- **On a sheet** (`Sheet`, `.letter`): `text-foreground` (ink), `text-muted-foreground`, `bg-card`, `border-border`.
Red (`--post` / `primary`) is the one action colour. Marigold is for glow, focus ring, the current nav item, `Notice`, and the `attention` button.

## Fonts
- **Serif (Lora)**: headings, titles, names, big reveal text: `h1`-`h4`, `CardTitle`, `type-display` / `type-title` / `type-heading` / `type-subhead`.
- **Sans (Inter Tight, the default)**: everything else: body, buttons, inputs, labels, badges, chips, nav, captions, toasts.
- **Handwriting (Caveat, `type-hand`)**: only for things a person would write by hand (the chit's name). Canvas code reads the family with `tok('hand')`. *(Pending the user's call on whether this exception stays.)*
- Family names appear only in `index.css`. A vendor component that brings its own font gets `font-[inherit]`.

## Scales (the check enforces these in pages and lib)
- Type roles: `type-display`, `type-title`, `type-heading`, `type-subhead`, `type-body`, `type-caption`, `type-hand`. No `text-sm`/`text-2xl`/`text-[…]`, no `leading-*`/`tracking-*`, no font weight next to a heading role (use `type-subhead` for a lighter heading).
- Radius: `rounded-lg` for sheets, buttons, inputs, banners, dialogs, toasts; `rounded-full` for chips and badges. Nothing else.
- Colour: tokens only (`bg-card`, `text-mist`, `bg-sky-deep/90`, `var(--x)`, `tok('x')`). No hex, no `rgb()`, no Tailwind palette colours (`white`, `black`, `gray-*`, …).
- Motion: `var(--ease-out)`; respect `prefers-reduced-motion`. Motion answers a tap; do not add ambient animation. Exception (the user's call): the snow glints in the treeline twinkle, still under reduced motion.

## Adding or adapting a component (React Bits, shadcn registry, anything)
1. Decide its context (sky or sheet) and which shell slot or block it lives in.
2. Drop the vendor file in `components/reactbits/` (or `ui/`). Do not import it from a page: the check fails.
3. Restyle in this order: **props** → **CSS variables** it exposes → **edit the vendored file** (swap literals for `var(--…)`, `rounded-lg`, `type-*`, keep a short comment).
4. Wrap it in `lib/festive.tsx` with the site's defaults baked in (colours via `tok()`, since canvas/three.js need literals). Pages import only the wrapper.
5. Its chrome (buttons, fonts, shadows) must match `Button`, our two fonts and `--shadow-sheet`. Prefer our `Button`/`Input` for controls.
6. Lazy-load anything heavy (three.js, canvas). Provide a reduced-motion / no-WebGL fallback.
7. `npx vite build` (runs the check), `npm test`, then look at it at 375px and desktop against a demo state (`seed-demo.mjs`, links in `.demo-links.json`).

## One dev server, ever
- The only dev server is `npm run dev` on **http://localhost:8787** (one wrangler/workerd). It holds the local D1 database lock, so a second `wrangler dev` crashes with SQLITE_BUSY.
- Never start another (no `preview_start` that spawns, no `wrangler dev`, no `vite` dev). `.claude/launch.json` only attaches to 8787. If it is down, ask the user to start it.
- After editing, run `npx vite build` in `secret-santa/` (the server serves `dist/` and reloads the worker itself), then reload the tab.
- Do not delete `.wrangler/state` (the local database and demo data).

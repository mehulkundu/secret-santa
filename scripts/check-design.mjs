// Design-system check. Runs inside every `vite build` (see vite.config.ts) and in `npm test`.
// It fails on drift the eye misses: stray colours, ad hoc sizes, vendor components imported directly,
// pages doing the shell's job. Each message names the fix. One line can opt out with a comment
// containing `design-ok: <reason>`; never disable the whole check.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = join(import.meta.dirname, '..', 'web', 'src');

const COLOURS = 'white|black|gray|grey|zinc|slate|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky-\\d|blue|indigo|violet|purple|fuchsia|pink|rose';
// A class token, allowing variant prefixes like `sm:` or `hover:` and the `!` modifier.
const cls = (body) => new RegExp(`(?<![\\w-])(?:[\\w-]+:)*!?(?:${body})(?![\\w-])`);

const RULES = [
  // [scope, pattern, message]
  ['app', /#[0-9a-f]{3,8}\b(?!\/)/i, 'hex colour: add it to the palette in index.css and use the token (bg-…, text-…, var(--…), tok())'],
  ['app', /\b(rgba?|hsla?)\(/, 'raw colour function: use a token from index.css'],
  ['app', cls(`(?:text|bg|border|divide|ring|fill|stroke|from|via|to|outline|shadow)-(?:${COLOURS})(?:-\\d+)?(?:\\/\\d+)?`), 'Tailwind palette colour: use paper / mist / marigold / ink / post / sky / card / muted-foreground'],
  ['app', cls('text-(?:xs|sm|base|lg|[2-9]?xl|\\[[^\\]]+\\])'), 'raw text size: use type-display / type-title / type-heading / type-subhead / type-body / type-caption'],
  ['app', cls('(?:leading|tracking)-[\\w.[\\]-]+'), 'raw leading/tracking: the type-* role sets it'],
  ['app', cls('rounded(?:-[tblr]{1,2})?-(?:xs|sm|md|xl|2xl|3xl|4xl|none|\\[[^\\]]+\\])'), 'off-scale radius: rounded-lg (sheets, buttons, inputs, banners) or rounded-full (chips, badges)'],
  ['app', cls('max-w-(?:xl|[2-7]xl|screen-\\w+)'), 'page width: the shell owns the column (lib/shell.tsx Column)'],
  ['app', cls('min-h-(?:dvh|screen|svh)|fixed|sticky'), 'page frame: the shell owns min-height and fixed/sticky bars (lib/shell.tsx)'],
  ['app', cls('text-center|justify-items-center|self-center'), 'centred text or block: everything sits on the column\'s one left edge (only an object you hold, like the chit or gift, may be centred: mark it design-ok)'],
  ['app', cls('font-(?:hand|mono|\\[[^\\]]+\\])'), 'font: use font-serif/font-sans, or type-hand for handwriting'],
  ['ui', cls('rounded(?:-[tblr]{1,2})?-(?:xl|2xl|3xl|4xl|md|xs|\\[[^\\]]+\\])'), 'off-scale radius in a primitive: rounded-lg or rounded-full'],
  ['ui', cls(`(?:text|bg|border|ring)-(?:${COLOURS})(?:-\\d+)?(?:\\/\\d+)?`), 'Tailwind palette colour in a primitive: use a semantic token (card, foreground, muted, …)'],
  ['all', /['"`](?:Lora|Inter Tight|Caveat)(?: Variable)?['"`,]/, 'font family name: families live only in index.css (canvas code reads them with tok())'],
  ['all', /['"`][^'"`]*components\/reactbits\//, 'vendor import (static or lazy): wrap it in lib/festive.tsx and import the wrapper'],
  ['all', /(?<![\w-])(?:[\w-]+:)*(?:bg|text|border|from|via|to|fill)-pine(?:-light|-deep)?(?![\w-])|var\(--pine(?:-light|-deep)?\)/, 'removed token: the background is the night sky now (sky / sky-light / sky-deep)'],
];

// A type role sets size, weight, leading and tracking; a utility for the same thing on the same element fights it.
const ROLE = /(?<![\w-])type-(display|title|heading|subhead|hand)(?![\w-])/;
const FIGHTS_ROLE = cls('font-(?:thin|light|normal|medium|semibold|bold|extrabold|black)');

function scopeOf(rel) {
  if (rel === 'index.css') return null;
  if (rel.startsWith('components/reactbits/')) return 'vendor'; // vendored code: only the 'all' rules
  if (rel === 'lib/festive.tsx') return 'vendor'; // the adapter may hold literals for canvas art
  if (rel.startsWith('components/ui/')) return 'ui';
  return 'app';
}

function* files(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* files(p);
    else if (/\.(tsx?|css)$/.test(e.name)) yield p;
  }
}

export function checkDesign(root = ROOT) {
  const errors = [];
  for (const file of files(root)) {
    const rel = relative(root, file).split('\\').join('/');
    const scope = scopeOf(rel);
    if (!scope) continue;
    readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      if (line.includes('design-ok:')) return;
      const at = `web/src/${rel}:${i + 1}`;
      // The adapter may import vendors; shell.tsx may frame the page.
      for (const [where, re, msg] of RULES) {
        if (where !== 'all' && where !== scope) continue;
        if (msg.startsWith('vendor import') && (rel === 'lib/festive.tsx' || rel.startsWith('components/reactbits/'))) continue;
        if (rel === 'lib/shell.tsx' && /page (width|frame)/.test(msg)) continue;
        if (re.test(line)) errors.push(`${at}  ${msg}\n    ${line.trim().slice(0, 140)}`);
      }
      if (scope === 'app') {
        for (const str of line.match(/(["'`])(?:(?!\1).)*\1/g) ?? []) {
          if (ROLE.test(str) && FIGHTS_ROLE.test(str)) errors.push(`${at}  font weight next to a type-* role: the role sets the weight; pick another role or drop the weight\n    ${str.slice(0, 140)}`);
        }
      }
    });
  }
  return errors;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const errors = checkDesign();
  if (errors.length) {
    console.error(`Design check failed (${errors.length}). See CLAUDE.md, "Design system rules".\n\n${errors.join('\n')}`);
    process.exit(1);
  }
  console.log('design ok');
}

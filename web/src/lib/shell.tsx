// THE PAGE STRUCTURE. Every screen is one of two shells; pages only fill the column.
// Pages never set widths, gutters, min-height, sticky/fixed positioning or the page background:
// that all lives here, and scripts/check-design.mjs fails the build if a page tries.
//
//  SiteShell (public: home, join, closed)        AppShell (a player's game: #/p/<token>)
//  ┌──────────────────────────────┐              ┌──────────────────────────────┐
//  │ Lights                       │              │ Bar: title ......... action   │ sticky
//  │ Wordmark · season line       │              ├──────────────────────────────┤
//  │ [Notice]                     │              │ Column                       │
//  ├──────────────────────────────┤              │   one panel per tab:         │
//  │ Column                       │              │   Sheet / Sheet / Aside      │
//  │   PageTitle                  │              │                              │
//  │   Sheet / Sheet …            │              │                              │
//  ├──────────────────────────────┤              ├──────────────────────────────┤
//  │ Footer: Globe · fine print   │              │ SectionNav (bar / dock)      │ fixed
//  │ Pines                        │              └──────────────────────────────┘
//  └──────────────────────────────┘
//
// Rhythm inside the Column: gap-6 between blocks (sheets, titles, asides). Inside a Sheet: gap-5
// between parts, gap-3 within a part, gap-2 between inline things (chips, buttons in a row).
import { type ComponentType, type ReactNode } from 'react';
import { GiftIcon, HomeIcon } from 'lucide-react';
import { Globe, Lights, NavDock, Pines, Wordmark } from '@/lib/festive';

/** The one content column: fixed width, one gutter, one rhythm. */
// The gap is a prop, not a className: two gap utilities on one element fight, and the wrong one can win.
export function Column({ children, className = '', gap = 'gap-6' }: { children: ReactNode; className?: string; gap?: 'gap-0' | 'gap-1' | 'gap-6' }) {
  return <div className={`mx-auto flex w-full max-w-(--column) flex-col ${gap} px-(--gutter) ${className}`}>{children}</div>;
}

/** Public pages: a lit-up night with the wordmark on top and the snow globe and pines at the foot. */
// Everything sits on the column's one left edge. Nothing is centred except an object you hold
// (the snow globe, the chit, the gift); the design check rejects centred text everywhere else.
export function SiteShell({ notice, footer, season = true, children }: {
  notice?: ReactNode; footer?: ReactNode; season?: boolean; children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Lights />
      {/* The header lets clicks through to the lights behind it, except on the wordmark link. */}
      <header className="pointer-events-none"><Column gap="gap-1">
        <a href="#/" className="pointer-events-auto type-heading flex items-center gap-2 self-start text-marigold">
          <GiftIcon aria-hidden className="size-5" />
          <Wordmark text="Secret Santa" />
        </a>
        {season && <p className="type-caption text-mist">Open until 9 January 2027</p>}
      </Column></header>
      {notice && <Column className="pt-4">{notice}</Column>}
      <main className="flex flex-1 flex-col pt-6 pb-10">
        <Column>{children}</Column>
      </main>
      {footer && (
        <footer className="pb-4">
          <Column gap="gap-0" className="type-caption text-mist"><Globe />{footer}</Column>
        </footer>
      )}
      <Pines />
    </div>
  );
}

/** A player's game: a sticky bar with the group's name, one column of panels, and the section nav. */
export function AppShell({ title, action, nav, children }: { title: ReactNode; action?: ReactNode; nav?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 bg-sky-deep/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-(--column) items-center gap-3 px-(--gutter) py-3">
          <h1 className="type-heading min-w-0 flex-1 truncate">{title}</h1>
          {action}
        </div>
      </header>
      {/* Bottom padding keeps the last sheet clear of the fixed nav bar / dock. */}
      <main className="flex flex-1 flex-col pt-3 pb-[calc(var(--nav-h)+3rem)] md:pb-[calc(var(--dock-h)+2rem)]"><Column>{children}</Column></main>
      {nav}
    </div>
  );
}

/** A form's save bar that stays in view above the section nav while the sheet scrolls. Use inside a Sheet. */
export function StickyActions({ children }: { children: ReactNode }) {
  return (
    // Wide screens: the dock floats with a gap under it. The ::after fills that gap with card colour so the form
    // can't show through; the Sheet must be `overflow-clip` so the fill is cut off when the bar isn't stuck.
    <div className="sticky bottom-[calc(var(--nav-h)+env(safe-area-inset-bottom))] -mx-(--card-spacing) flex flex-col gap-2 border-t bg-card px-(--card-spacing) py-3 md:bottom-(--dock-h) md:after:absolute md:after:inset-x-0 md:after:top-full md:after:h-(--dock-h) md:after:bg-card">
      {children}
    </div>
  );
}

/** One tab's content. Kept mounted, only hidden, so unsaved picks and notes survive a tab switch. */
export function Panel({ hidden, children }: { hidden: boolean; children: ReactNode }) {
  return <div hidden={hidden} className="flex flex-col gap-6">{children}</div>;
}

export type Tab = { key: string; label: string; icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }> };

/** Section navigation. Phones get a bar on the sky; wide screens get the floating dock.
 *  Current section is marigold, the rest mist. Add a tab by adding to `tabs`, nothing else. */
export function SectionNav({ tabs, current, onPick, wide }: { tabs: Tab[]; current: string; onPick: (key: string) => void; wide: boolean }) {
  const home: Tab = { key: '', label: 'Home', icon: HomeIcon };
  if (wide) {
    return <NavDock items={[home, ...tabs].map(({ key, label, icon: Icon }) => ({
      label, icon: <Icon />, current: !!key && key === current,
      onClick: () => (key ? onPick(key) : void (location.hash = '#/')),
    }))} />;
  }
  const item = 'flex h-(--nav-h) flex-1 flex-col items-center justify-center gap-1 type-caption font-semibold transition-colors';
  return (
    <nav aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-paper/10 bg-sky-deep/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <div className="mx-auto flex max-w-(--column)">
        <a href="#/" className={`${item} text-mist`}><HomeIcon aria-hidden className="size-5" />Home</a>
        {tabs.map(({ key, label, icon: Icon }) => (
          <button key={key} type="button" aria-current={current === key ? 'page' : undefined} onClick={() => onPick(key)}
            className={`${item} ${current === key ? 'text-marigold' : 'text-mist'}`}>
            <Icon aria-hidden className="size-5" />{label}
          </button>
        ))}
      </div>
    </nav>
  );
}

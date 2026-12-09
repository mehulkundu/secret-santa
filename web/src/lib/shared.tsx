import { useEffect as useStatusEffect, useState as useStatusState } from 'react';
import { useEffect, useState, type ReactNode } from 'react';
import { EMOJI } from '../../../shared/prompts.js';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { day, rupees, type Game } from '@/lib/api';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { toast } from '@/components/ui/toast';

/** The one card surface: a sheet of letter paper. Only things you can tap get a glow (see GroupCard). */
export const SHEET = 'letter relative isolate flex flex-col gap-(--card-spacing) bg-card py-(--card-spacing) type-body text-card-foreground [--card-spacing:--spacing(6)]';
export function Surface({ className = '', ...rest }: React.ComponentProps<'div'>) {
  return (
    <div className={`${SHEET} ${className}`} {...rest} />
  );
}

/** One letter-paper card: the only kind of surface in the app. */
export function Sheet({ title, description, festive, className = '', children }: {
  title?: ReactNode; description?: ReactNode; festive?: boolean; className?: string; children?: ReactNode;
}) {
  return (
    <Surface className={`${festive ? 'candy' : ''} ${className}`}>
      {title && (
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
      )}
      {children && <CardContent className="flex flex-col gap-5">{children}</CardContent>}
    </Surface>
  );
}

export function PageTitle({ title, children, small }: { title: string; children?: ReactNode; small?: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <h1 className={`break-words ${small ? 'type-heading' : 'type-display'}`}>{title}</h1>
      {children && <div className="flex max-w-md flex-col gap-2 text-mist text-pretty">{children}</div>}
    </div>
  );
}

/** Runs an action once, shows a spinner meanwhile and says what went wrong. */
export function useBusy() {
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try { await fn(); } catch (e) { toast.error((e as Error).message); }
    setBusy(false);
  };
  return [busy, run] as const;
}

export function Submit({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <Button type="submit" disabled={busy} className="w-full">
      {busy && <Spinner data-icon="inline-start" />}
      {children}
    </Button>
  );
}

export const Emoji = ({ of, avatar }: { of: string; avatar?: boolean }) => {
  const icon = (EMOJI as Record<string, string>)[of];
  if (!icon) return null;
  return avatar
    ? <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-muted type-subhead">{icon}</span>
    : <span aria-hidden>{icon}</span>;
};

const THREE = [
  ['Time', 'You spent some of yours on it.'],
  ['Effort', 'You went to some trouble for it.'],
  ['Thought', 'You had them in mind when you got it.'],
];

/** The idea the whole site stands on. Set straight on the sky, not in a box: it is a statement, not a form. */
export function Philosophy() {
  return (
    <section className="flex flex-col gap-5">
      <h2 className="type-subhead text-mist">A good gift is three things</h2>
      <dl className="grid grid-cols-3 divide-x divide-paper/15">
        {THREE.map(([name, line]) => (
          <div key={name} className="flex flex-col gap-2 px-3 first:pl-0 last:pr-0">
            <dt className="type-heading text-marigold">{name}</dt>
            <dd className="type-caption text-mist text-pretty">{line}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Catch up when someone comes back to the tab: others may have joined or drawn. */
export function useOnReturn(fn: () => void) {
  useEffect(() => {
    // Phones fire this on every app switch, and each reload spends a request.
    let last = Date.now();
    const back = () => {
      if (document.visibilityState !== 'visible' || Date.now() - last < 60_000) return;
      last = Date.now();
      fn();
    };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [fn]);
}

// Asked once per visit: has the site hit today's free limit?
let status: Promise<boolean> | undefined;
export function useFull(ask = true) {
  const [full, setFull] = useStatusState(false);
  useStatusEffect(() => {
    if (!ask) return;
    status ??= fetch('/api/status').then((r) => r.json() as Promise<{ full?: boolean }>).then((d) => !!d.full, () => false);
    status.then(setFull);
  }, [ask]);
  return ask && full;
}

/** A label on the left, its content on the right: how every card lists things. */
export function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <section className="grid gap-2 border-t pt-5 sm:grid-cols-[5.5rem_1fr] sm:gap-3">
      <h3 className="type-caption font-sans text-muted-foreground sm:pt-1">{label}</h3>
      <div>{children}</div>
    </section>
  );
}

/** A titled part of a card, divided from the one above. `action` is one small button on the title's right. */
export function Section({ title, action, children }: { title: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t pt-5 first:border-0 first:pt-0">
      <div className="flex items-center justify-between gap-3">
        <h3 className="type-heading">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/** The single attention banner, on the sky: marigold, ink text. One per screen at most. */
export function Notice({ children, live = 'alert' }: { children: ReactNode; live?: 'alert' | 'status' }) {
  return <p role={live} className="rounded-lg bg-marigold px-4 py-3 font-semibold text-ink">{children}</p>;
}

/** A quiet note on the sky, outside any letter: reminders and asides, never facts or forms. */
export function Aside({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <aside className="type-caption flex flex-col gap-2 rounded-lg border border-paper/10 p-4 text-mist">
      <p className="font-semibold text-paper">{title}</p>
      {children}
    </aside>
  );
}

/** The two facts everyone needs: the least to spend, and the day. */
export function Facts({ game }: { game: Game }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Badge variant="secondary">💰 At least {rupees(game.minBudget)}</Badge>
      {game.date && <Badge variant="secondary">🎅 Reveal {day(game.date)}</Badge>}
    </div>
  );
}

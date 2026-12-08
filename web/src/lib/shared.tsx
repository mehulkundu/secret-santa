import { useEffect as useStatusEffect, useState as useStatusState } from 'react';
import { useEffect, useState, type ReactNode } from 'react';
import { EMOJI } from '../../../shared/prompts.js';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { toast } from '@/components/ui/toast';

/** One letter-paper card: the only kind of surface in the app. */
export function Sheet({ title, description, festive, className = '', children }: {
  title?: ReactNode; description?: ReactNode; festive?: boolean; className?: string; children?: ReactNode;
}) {
  return (
    <Card className={`relative overflow-visible shadow-xl ${festive ? 'candy' : ''} ${className}`}>
      {title && (
        <CardHeader>
          <CardTitle className="text-xl font-semibold">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
      )}
      {children && <CardContent className="flex flex-col gap-5">{children}</CardContent>}
    </Card>
  );
}

export function PageTitle({ title, children, small }: { title: string; children?: ReactNode; small?: boolean }) {
  return (
    <div className="flex flex-col gap-3 text-center">
      <h1 className={`font-semibold text-balance break-words ${small ? 'text-xl' : 'text-4xl leading-tight sm:text-5xl'}`}>{title}</h1>
      {children && <div className="mx-auto flex max-w-md flex-col gap-2 text-mist text-pretty">{children}</div>}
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
    <Button type="submit" disabled={busy} className="h-11 w-full text-base">
      {busy && <Spinner data-icon="inline-start" />}
      {children}
    </Button>
  );
}

export const Emoji = ({ of }: { of: string }) => {
  const icon = (EMOJI as Record<string, string>)[of];
  return icon ? <span aria-hidden>{icon}</span> : null;
};

const THREE = [
  ['⏳', 'Time', 'You spent some of yours on it.'],
  ['🛠️', 'Effort', 'You went to some trouble for it.'],
  ['💭', 'Thought', 'You had them in mind when you got it.'],
];

/** The idea the whole site stands on. */
export function Philosophy() {
  return (
    <Sheet title="A good gift is three things">
      <ul className="grid gap-4 sm:grid-cols-3">
        {THREE.map(([icon, name, line]) => (
          <li key={name} className="flex items-center gap-3 sm:flex-col sm:text-center">
            <span aria-hidden className="text-3xl">{icon}</span>
            <span>
              <strong className="block text-lg font-semibold">{name}</strong>
              <span className="text-muted-foreground">{line}</span>
            </span>
          </li>
        ))}
      </ul>
    </Sheet>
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

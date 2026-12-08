import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { PlusIcon } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { LAST_DAY } from '../../../shared/prompts.js';
import { api, countdown, day, myGroups, remember, rupees, saved, tomorrow, type Mine } from '@/lib/api';
import { PageTitle, Philosophy, Sheet, Submit, useBusy, useFull, useOnReturn } from '@/lib/shared';
import { Loading } from './states';

const STEPS = [
  'You start a group and send one invite link to your people.',
  'Everyone taps what sounds like them. No essays needed.',
  'You draw. Each person secretly gets one name, and nobody else can see it, you included.',
  'They read that person’s page and think of a gift.',
];

// What this person should do next. Lower comes first on the screen.
function status(g: Mine) {
  if (g.revealed) return { order: 1, badge: '🎅 Santas revealed', todo: 'See who your Secret Santa was.' };
  if (g.drawn && !g.opened) return { order: 0, badge: '🔔 Open your chit', todo: 'The names are drawn. See who you’re gifting!' };
  if (!g.drawn && !g.ready) return { order: 1, badge: '✍️ Finish your page', todo: 'You’re not in the draw until you do.' };
  if (!g.drawn) return { order: 2, badge: '⏳ Waiting for the draw', todo: g.organiser ? 'Draw the names once everyone has joined.' : 'Your organiser draws the names.' };
  return { order: 3, badge: '🎁 Chit opened', todo: 'Time to think about their gift.' };
}

function GroupCard({ g }: { g: Mine }) {
  const s = status(g);
  return (
    <a href={`#/p/${g.token}`} className="block rounded-xl">
      <Card className={`gap-3 shadow-xl transition-transform hover:-translate-y-0.5 ${s.order === 0 ? 'ring-4 ring-marigold' : ''}`}>
        <CardHeader>
          <CardTitle className="text-2xl font-semibold break-words">{g.title}</CardTitle>
          <p className="text-muted-foreground">You’re {g.name}{g.organiser && ', the organiser'}</p>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <AvatarGroup>
              {g.names.slice(0, 5).map((n) => (
                <Avatar key={n}><AvatarFallback>{n.slice(0, 1).toUpperCase()}</AvatarFallback></Avatar>
              ))}
              {g.names.length > 5 && <AvatarGroupCount>+{g.names.length - 5}</AvatarGroupCount>}
            </AvatarGroup>
            <span>{g.names.length} joined</span>
          </div>
          <p className="text-muted-foreground">
            💰 At least {rupees(g.minBudget)}
            {g.date && <><br />📅 {day(g.date)}, {countdown(g.date).toLowerCase()}</>}
          </p>
          <div className="flex flex-col items-start gap-1 border-t pt-3">
            <Badge variant={s.order < 2 ? 'default' : 'secondary'} className="h-auto px-3 py-1 text-sm">{s.badge}</Badge>
            <span>{s.todo}</span>
          </div>
        </CardContent>
      </Card>
    </a>
  );
}

function StartForm() {
  const [busy, run] = useBusy();
  const full = useFull();
  const start = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    run(async () => {
      const { token } = await api<{ token: string }>('/api/games', { method: 'POST', body });
      remember(token, body.title);
      location.hash = `#/p/${token}`;
    });
  };
  if (full) return null; // the banner at the top says why
  return (
    <Sheet title="Start a group" festive>
      <form onSubmit={start}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="title">Group name</FieldLabel>
            <Input id="title" name="title" required maxLength={60} placeholder="Design team, the cousins, Flat 302" />
          </Field>
          <Field>
            <FieldLabel htmlFor="name">Your name</FieldLabel>
            <Input id="name" name="name" required maxLength={40} autoComplete="given-name" />
          </Field>
          <Field>
            <FieldLabel htmlFor="minBudget">Minimum spend per gift (₹)</FieldLabel>
            <Input id="minBudget" name="minBudget" type="number" inputMode="numeric" min={1} max={10000000} step={1} required defaultValue="500" />
            <FieldDescription>There is no upper limit.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="date">Reveal day</FieldLabel>
            <Input id="date" name="date" type="date" min={tomorrow()} max={LAST_DAY} required />
            <FieldDescription>You swap gifts, and everyone finds out who their Santa was. Latest 9 January: the site closes on the 10th.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="note">A line for your people (optional)</FieldLabel>
            <Textarea id="note" name="note" maxLength={280} placeholder="Handmade is very welcome" />
          </Field>
          <Submit busy={busy}>Start the group</Submit>
        </FieldGroup>
      </form>
    </Sheet>
  );
}

export function Home() {
  const [groups, setGroups] = useState<Mine[] | undefined>(() => (Object.keys(saved()).length ? undefined : []));
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);
  const full = useFull();
  const load = useCallback(() => {
    myGroups().then((g) => { setGroups(g); setError(''); }, (e) => { setError(e.message); setGroups((old) => old ?? []); });
  }, []);
  useEffect(load, [load]);
  useOnReturn(load);

  if (!groups) return <Loading />;
  const sorted = [...groups].sort((a, b) => status(a).order - status(b).order);

  return (
    <>
      {sorted.length ? (
        <>
          <PageTitle title="Your groups" />
          {sorted.map((g) => <GroupCard key={g.token} g={g} />)}
          {starting || full ? <StartForm /> : (
            <Button variant="outline" className="h-11 text-base" onClick={() => setStarting(true)}>
              <PlusIcon data-icon="inline-start" />Start another group
            </Button>
          )}
          <Philosophy />
        </>
      ) : (
        <>
          <PageTitle title="Give something only you would have thought of">
            <p>A Secret Santa where you get to know the person whose name you draw. No product lists, no shop links, no ads.</p>
          </PageTitle>
          {error && <Sheet title="Couldn’t load your groups" description={error} />}
          <Philosophy />
          <StartForm />
          <section className="flex flex-col gap-3 px-2">
            <h2 className="text-xl font-semibold">How it goes</h2>
            <ol className="flex list-decimal flex-col gap-2 pl-5 text-mist">
              {STEPS.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </section>
        </>
      )}
    </>
  );
}

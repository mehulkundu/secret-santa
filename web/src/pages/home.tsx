import { useCallback, useEffect, useState } from 'react';
import { PlusIcon, Share2Icon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { LAST_DAY } from '../../../shared/prompts.js';
import { api, countdown, day, link, myGroups, remember, rupees, saved, sendInvite, tomorrow, type Mine } from '@/lib/api';
import { PageTitle, Philosophy, SHEET, Sheet, Submit, useBusy, useFull, useOnReturn } from '@/lib/shared';
import { GlowCard, Step, Steps } from '@/lib/festive';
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
    <a href={`#/p/${g.token}`} className="block rounded-lg">
      <GlowCard className={`${SHEET} transition-transform hover:-translate-y-0.5 ${s.order === 0 ? 'ring-4 ring-marigold' : ''}`}>
        <CardHeader>
          <CardTitle className="break-words">{g.title}</CardTitle>
          <p className="text-muted-foreground">You’re {g.name}{g.organiser && ', the organiser'}</p>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {g.names.slice(0, 3).map((n) => <Badge key={n} variant="outline" className="max-w-full break-all">{n}</Badge>)}
            {g.names.length > 3 && <Badge variant="secondary">+{g.names.length - 3} {g.names.length - 3 === 1 ? 'other' : 'others'}</Badge>}
          </div>
          <p className="text-muted-foreground">
            💰 At least {rupees(g.minBudget)}
            {g.date && <><br />📅 {day(g.date)}, {countdown(g.date).toLowerCase()}</>}
          </p>
          <div className="flex flex-col items-start gap-1 border-t pt-3">
            <Badge variant={s.order < 2 ? 'default' : 'secondary'} >{s.badge}</Badge>
            <span>{s.todo}</span>
          </div>
        </CardContent>
      </GlowCard>
    </a>
  );
}

/** Starting a group is the onboarding: three short steps, one thing to decide on each. */
function StartForm() {
  const [busy, run] = useBusy();
  const full = useFull();
  const [step, setStep] = useState(1);
  const [v, setV] = useState({ title: '', name: '', minBudget: '500', date: '' });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((o) => ({ ...o, [k]: e.target.value }));
  const ok = [v.title.trim() && v.name.trim(), Number(v.minBudget) >= 1 && v.date, true];
  // The group is made when step 2 is done, so step 3 has a real invite link to share.
  const [made, setMade] = useState<{ token: string; code: string }>();
  const create = () => run(async () => {
    const g = await api<{ token: string; code: string }>('/api/games', { method: 'POST', body: v });
    remember(g.token, v.title);
    setMade(g);
    setStep(3);
  });
  const invite = made && link(`j/${made.code}`);
  if (full) return null; // the banner at the top says why
  return (
    <section id="start" className="flex scroll-mt-24 flex-col gap-3">
      <h2 className="type-subhead text-mist">Start a group</h2>
      <div className="candy letter">
        <Steps step={step} onStepChange={setStep}
          linear disableStepIndicators={!!made} completeButtonText="Continue"
          onFinalStepCompleted={() => { location.hash = `#/p/${made!.token}`; }}
          footerClassName="border-t"
          backButtonProps={{ className: made ? 'invisible' : '' }}
          nextButtonProps={{
            disabled: busy || !ok[step - 1],
            onClick: (e) => { if (step === 2 && !made) { e.preventDefault(); create(); } },
          }}>
          <Step title="Group" description="Who’s playing">
            <FieldGroup className="py-4">
              <Field>
                <FieldLabel htmlFor="title">Group name</FieldLabel>
                <Input id="title" required maxLength={60} value={v.title} onChange={set('title')} placeholder="Design team, the cousins, Flat 302" />
              </Field>
              <Field>
                <FieldLabel htmlFor="name">Your name</FieldLabel>
                <Input id="name" required maxLength={40} autoComplete="given-name" value={v.name} onChange={set('name')} />
                <FieldDescription>You’ll get one invite link to send to your people.</FieldDescription>
              </Field>
            </FieldGroup>
          </Step>
          <Step title="Gift" description="Spend and day">
            <FieldGroup className="py-4">
              <Field>
                <FieldLabel htmlFor="minBudget">Minimum spend per gift (₹)</FieldLabel>
                <Input id="minBudget" type="number" inputMode="numeric" min={1} max={10000000} step={1} required value={v.minBudget} onChange={set('minBudget')} />
                <FieldDescription>There is no upper limit.</FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="date">Reveal day</FieldLabel>
                <Input id="date" type="date" min={tomorrow()} max={LAST_DAY} required value={v.date} onChange={set('date')} />
                <FieldDescription>You swap gifts, and everyone finds out who their Santa was. Latest 9 January: the site closes on the 10th.</FieldDescription>
              </Field>
            </FieldGroup>
          </Step>
          <Step title="Share" description="Send the link">
            <FieldGroup className="py-4">
              <Field>
                <FieldLabel htmlFor="invite">Invite link</FieldLabel>
                <Input id="invite" readOnly value={invite ?? ''} onFocus={(e) => e.target.select()} />
                <FieldDescription>Send it to everyone who’s playing. It’s also on your group page.</FieldDescription>
              </Field>
              <Button variant="outline" className="self-start" onClick={() => sendInvite({ code: made!.code, title: v.title.trim(), minBudget: Number(v.minBudget), date: v.date })}>
                <Share2Icon data-icon="inline-start" />Share invite link
              </Button>
            </FieldGroup>
          </Step>
        </Steps>
      </div>
    </section>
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
            <Button variant="outline" onClick={() => setStarting(true)}>
              <PlusIcon data-icon="inline-start" />Start another group
            </Button>
          )}
          <Philosophy />
        </>
      ) : (
        <>
          <div className="flex flex-col gap-8">
            <PageTitle title="Give something only you would have thought of">
              <p>A Secret Santa where you get to know the person whose name you draw. No product lists, no shop links, no ads.</p>
            </PageTitle>
            <Philosophy />
          </div>
          {error && <Sheet title="Couldn’t load your groups" description={error} />}
          <StartForm />
        </>
      )}
    </>
  );
}

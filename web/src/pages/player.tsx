import { LAST_DAY } from '../../../shared/prompts.js';
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { RefreshCwIcon, Share2Icon, XIcon } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toast';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from '@/components/ui/item';
import { api, day, forget, link, remember, share, terms, today, tomorrow, type Data } from '@/lib/api';
import { PageTitle, Sheet, useBusy, useOnReturn } from '@/lib/shared';
import Chit from './chit';
import { ProfileForm } from './profile';
import { Recipient } from './recipient';
import { Words } from './words';
import { Failed, Loading } from './states';

function Confirm({ trigger, title, description, action, onConfirm }: {
  trigger: React.ReactElement; title: string; description: string; action: string; onConfirm: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={trigger} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={() => { setOpen(false); onConfirm(); }}>{action}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const Fold = ({ title, children }: { title: string; children: ReactNode }) => (
  <Sheet className="py-0">
    <Accordion>
      <AccordionItem value="fold">
        <AccordionTrigger className="py-4 text-base">{title}</AccordionTrigger>
        <AccordionContent>{children}</AccordionContent>
      </AccordionItem>
    </Accordion>
  </Sheet>
);

function Group({ data, token, reload }: { data: Data; token: string; reload: () => Promise<unknown> }) {
  const { game, me, players } = data;
  const [busy, run] = useBusy();
  const waiting = players.filter((p) => !p.ready);
  const canDraw = players.length >= 3 && waiting.length === 0;

  return (
    <Sheet title={`Who’s in (${players.length})`}>
      <ItemGroup>
        {players.map((p) => (
          <Item key={p.id} variant="outline" size="sm">
            <ItemMedia><Avatar><AvatarFallback>{p.name.slice(0, 1).toUpperCase()}</AvatarFallback></Avatar></ItemMedia>
            <ItemContent>
              <ItemTitle className="break-all">{p.name}</ItemTitle>
              {p.organiser && <ItemDescription>Organiser</ItemDescription>}
            </ItemContent>
            <ItemActions>
              <Badge variant={p.ready ? 'secondary' : 'outline'}>{p.ready ? 'Ready' : 'Choosing'}</Badge>
              {me.organiser && !p.organiser && (
                <Confirm
                  trigger={<Button variant="ghost" size="icon-sm" aria-label={`Remove ${p.name}`}><XIcon /></Button>}
                  title={`Remove ${p.name}?`} description="They can join again with the invite link." action="Remove"
                  onConfirm={() => run(async () => { await api(`/api/players/${p.id}`, { method: 'DELETE', token }); await reload(); })}
                />
              )}
            </ItemActions>
          </Item>
        ))}
      </ItemGroup>
      <div className="flex gap-2">
        <Button variant={!me.ready || (me.organiser && canDraw) ? 'outline' : 'default'} className="h-11 flex-1 text-base"
          onClick={() => share(link(`j/${game.code}`), `Join our Secret Santa: ${game.title}`)}>
          <Share2Icon data-icon="inline-start" />Share invite link
        </Button>
        <Button variant="ghost" className="size-11" aria-label="Refresh list" disabled={busy} onClick={() => run(reload)}>
          <RefreshCwIcon />
        </Button>
      </div>
      {me.organiser ? (
        <div className="flex flex-col gap-3 border-t pt-5">
          <h3 className="font-semibold">The draw</h3>
          <p>{players.length < 3 ? 'You need at least 3 people.'
            : waiting.length ? `Waiting on ${waiting.map((p) => p.name).join(', ')}.`
              : 'Everyone is ready. Once you draw, nobody else can join.'}</p>
          <Confirm
            trigger={<Button disabled={!canDraw || busy} variant={canDraw ? 'default' : 'outline'} className="h-11 text-base">Draw the names</Button>}
            title={`Draw names for ${players.length} people?`} description="This cannot be undone." action="Draw"
            onConfirm={() => run(async () => { await api('/api/draw', { method: 'POST', token }); await reload(); })}
          />
        </div>
      ) : (
        <p className="border-t pt-5 text-sm text-muted-foreground">Your organiser draws the names once everyone is ready. Come back to this page then.</p>
      )}
    </Sheet>
  );
}

function Match({ data, token, reload }: { data: Data; token: string; reload: () => Promise<unknown> }) {
  // Read once: a refresh mid-animation must not swap the paper for the profile.
  const [open, setOpen] = useState(data.me.opened);
  if (!data.recipient) return <Sheet title="We could not find your match" description="Ask your organiser." />;
  if (open) return <Recipient data={{ ...data, recipient: data.recipient }} token={token} />;
  return <Chit name={data.recipient.name}
    onOpen={() => { api('/api/me/opened', { method: 'POST', token }).then(reload, () => {}); }}
    onDone={() => setOpen(true)} />;
}

function Opened({ data }: { data: Data }) {
  const { game, me, players } = data;
  const waiting = players.filter((p) => !p.opened);
  return (
    <Sheet title={waiting.length ? `🎁 ${players.length - waiting.length} of ${players.length} have opened their chit` : '🎉 Everyone has opened their chit'}>
      {waiting.length > 0 && (
        <>
          <p>Still folded: {waiting.map((p) => (p.id === me.id ? 'you' : p.name)).join(', ')}.</p>
          <Button variant="outline" className="h-11 text-base" onClick={() => share(location.origin,
            `${game.title}: the Secret Santa names are drawn. Open your chit with your personal link!`)}>
            <Share2Icon data-icon="inline-start" />Send a reminder
          </Button>
        </>
      )}
    </Sheet>
  );
}

// A site-wide banner that stays on scroll: lose this link and the website cannot give it back.
function KeepLink({ token, title }: { token: string; title: string }) {
  const key = `parchi-kept-${token}`;
  const [kept, setKept] = useState(() => { try { return !!localStorage.getItem(key); } catch { return false; } });
  const slot = document.getElementById('banner');
  const save = async () => {
    if (!(await share(link(`p/${token}`), `My private Secret Santa link for ${title}. Don't forward it.`))) return;
    try { localStorage.setItem(key, '1'); } catch { /* private mode */ }
    setKept(true);
  };
  if (!slot) return null;
  return createPortal(
    <aside aria-label="Keep your personal link"
      className={`sticky top-0 z-20 flex items-center justify-center gap-3 px-4 shadow-lg ${kept ? 'bg-pine/95 py-1' : 'bg-marigold py-2 text-ink'}`}>
      {!kept && <strong className="truncate font-semibold">🔑 Your only way back in</strong>}
      <Button variant={kept ? 'ghost' : 'outline'} size="sm" className={kept ? 'text-marigold' : ''} onClick={save}>
        {kept ? '🔑 My link' : 'Save link'}
      </Button>
    </aside>,
    slot,
  );
}

function RevealDay({ data, token, reload }: { data: Data; token: string; reload: () => Promise<unknown> }) {
  const { game, me } = data;
  const [value, setValue] = useState(game.date);
  const [editing, setEditing] = useState(false);
  const [busy, run] = useBusy();
  if (game.revealed) return null;
  const save = () => run(async () => {
    await api('/api/game/date', { method: 'PUT', token, body: { date: value } });
    await reload();
    setEditing(false);
  });
  const revealsNow = game.drawn && value === today();
  const submit = (e: FormEvent) => { e.preventDefault(); if (!revealsNow) save(); };
  const button = <Button type={revealsNow ? 'button' : 'submit'} disabled={busy || !value}>Save day</Button>;

  return (
    <Sheet title={game.date ? `🎅 Reveal day: ${day(game.date)}` : '🎅 No reveal day yet'}
      description="That day you swap gifts, and everyone sees who their Secret Santa was.">
      {me.organiser && (editing ? (
        <form onSubmit={submit} className="flex gap-2">
          <Input type="date" aria-label="New reveal day" min={game.drawn ? today() : tomorrow()} max={LAST_DAY} required value={value} onChange={(e) => setValue(e.target.value)} />
          {revealsNow ? (
            <Confirm trigger={button} title="Reveal the Santas today?" action="Reveal now" onConfirm={save}
              description="Everyone will see their Secret Santa straight away. This cannot be undone." />
          ) : button}
        </form>
      ) : (
        <Button variant="outline" onClick={() => setEditing(true)}>{game.date ? 'Change the day' : 'Set the day'}</Button>
      ))}
    </Sheet>
  );
}

function Manage({ data, token, reload }: { data: Data; token: string; reload: () => Promise<unknown> }) {
  const { game, me, players } = data;
  const [busy, run] = useBusy();
  const rename = (path: string, field: string) => (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = { [field]: new FormData(e.currentTarget).get(field) };
    run(async () => { await api(path, { method: 'PUT', token, body }); await reload(); toast.success('Saved.'); });
  };
  const field = (path: string, key: string, label: string, value: string, max: number) => (
    <form key={value} onSubmit={rename(path, key)} className="flex flex-col gap-2">
      <label htmlFor={key} className="font-medium">{label}</label>
      <div className="flex gap-2">
        <Input id={key} name={key} required maxLength={max} defaultValue={value} />
        <Button type="submit" variant="outline" disabled={busy}>Save</Button>
      </div>
    </form>
  );
  return (
    <Fold title={me.organiser ? 'Names and group' : 'Change your name'}>
      <div className="flex flex-col gap-5">
        {field('/api/me/name', 'name', 'Your name', me.name, 40)}
        {me.organiser && (
          <>
            {field('/api/game/title', 'title', 'Group name', game.title, 60)}
            <Confirm
              trigger={<Button variant="destructive" disabled={busy}>Delete this group</Button>}
              title={`Delete “${game.title}”?`}
              description={`All ${players.length} people lose their pages${game.drawn ? ', their matches' : ''} and their links. This cannot be undone, and the site can’t tell them, so please do.`}
              action="Delete for everyone"
              onConfirm={() => run(async () => {
                await api('/api/game', { method: 'DELETE', token });
                forget(token);
                toast.success('Group deleted.');
                location.hash = '#/';
              })}
            />
          </>
        )}
      </div>
    </Fold>
  );
}

export function Player({ token }: { token: string }) {
  const [data, setData] = useState<Data>();
  const [error, setError] = useState('');
  const reload = useCallback(async () => {
    const next = await api<Data>('/api/me', { token }).catch((e) => {
      if (e.status === 401) forget(token);
      throw e;
    });
    remember(token, next.game.title);
    setData(next);
  }, [token]);

  useEffect(() => { reload().catch((e) => setError(e.message)); }, [reload]);
  useOnReturn(useCallback(() => { reload().catch(() => {}); }, [reload]));

  if (error) return <Failed message={error} />;
  if (!data) return <Loading />;
  const { game, me } = data;
  const form = <ProfileForm data={data} token={token} onSaved={reload} />;
  const page = (
    <Sheet title="Your page" description="No need to describe yourself. Tap whatever sounds like you, and your Secret Santa will read it.">
      {form}
    </Sheet>
  );

  return (
    <>
      <KeepLink token={token} title={game.title} />
      <PageTitle title={game.title} small={game.drawn}>
        <p>Hello, {me.name}. {terms(game)}</p>
        {game.note && <p>{game.note}</p>}
      </PageTitle>

      {data.santa && (
        <Sheet festive className="text-center">
          <p aria-hidden className="text-5xl">🎅</p>
          <p className="text-muted-foreground">Your Secret Santa was</p>
          <p className="text-4xl font-semibold break-words">{data.santa}</p>
          <p>Go and say thank you.</p>
        </Sheet>
      )}

      {game.drawn ? (
        <>
          {!me.opened && <p role="status" className="rounded-xl bg-marigold p-4 text-center font-semibold text-ink">🔔 The names are drawn. Open your chit to see who you’re gifting!</p>}
          <Match data={data} token={token} reload={reload} />
          <Opened data={data} />
          <RevealDay data={data} token={token} reload={reload} />
          <Words data={data} token={token} />
          <Fold title="Edit your page">{form}</Fold>
        </>
      ) : me.ready ? (
        <>
          <Group data={data} token={token} reload={reload} />
          <RevealDay data={data} token={token} reload={reload} />
          <Words data={data} token={token} />
          <Fold title="Edit your page">{form}</Fold>
        </>
      ) : (
        <>
          {page}
          <Group data={data} token={token} reload={reload} />
          <RevealDay data={data} token={token} reload={reload} />
          <Words data={data} token={token} />
        </>
      )}
      <Manage data={data} token={token} reload={reload} />
    </>
  );
}

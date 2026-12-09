import { LAST_DAY } from '../../../shared/prompts.js';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import { CopyIcon, DownloadIcon, GiftIcon, PartyPopperIcon, RefreshCwIcon, SettingsIcon, Share2Icon, UserIcon, UsersIcon, XIcon } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AppShell, Panel, SectionNav, type Tab } from '@/lib/shell';
import { toast } from '@/components/ui/toast';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item';
import { api, day, download, forget, keyText, link, remember, sendInvite, share, terms, today, tomorrow, type Data } from '@/lib/api';
import { Facts, Section, Sheet, useBusy, useOnReturn } from '@/lib/shared';
import { Gift } from '@/lib/festive';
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

function Group({ data, token, reload }: { data: Data; token: string; reload: () => Promise<unknown> }) {
  const { game, me, players } = data;
  const [busy, run] = useBusy();
  const waiting = players.filter((p) => !p.ready);
  const canDraw = players.length >= 3 && waiting.length === 0;

  return (
    <Sheet title={`Who’s in (${players.length})`}>
      <Facts game={game} />
      <ItemGroup>
        {players.map((p) => (
          <Item key={p.id} variant="outline" size="sm">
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
        <Button variant={!me.ready || (me.organiser && canDraw) ? 'outline' : 'default'} className="flex-1"
          onClick={() => sendInvite(game)}>
          <Share2Icon data-icon="inline-start" />Share invite link
        </Button>
        <Button variant="ghost" size="icon" aria-label="Refresh list" disabled={busy} onClick={() => run(reload)}>
          <RefreshCwIcon />
        </Button>
      </div>
      {me.organiser && canDraw && <Draw data={data} token={token} reload={reload} />}
      {!me.organiser && <p className="border-t pt-5 type-caption text-muted-foreground">Your organiser draws the names once everyone is ready. Come back to this page then.</p>}
    </Sheet>
  );
}

function Draw({ data, token, reload }: { data: Data; token: string; reload: () => Promise<unknown> }) {
  const { players } = data;
  const [busy, run] = useBusy();
  const waiting = players.filter((p) => !p.ready);
  const canDraw = players.length >= 3 && waiting.length === 0;
  return (
    <Section title="Draw the names">
      <p>{players.length < 3 ? 'You need at least 3 people.'
        : waiting.length ? `Waiting on ${waiting.map((p) => p.name).join(', ')}.`
          : 'Everyone is ready. Once you draw, nobody else can join.'}</p>
      <Confirm
        trigger={<Button disabled={!canDraw || busy} variant={canDraw ? 'default' : 'outline'}>Draw the names</Button>}
        title={`Draw names for ${players.length} people?`} description="This cannot be undone." action="Draw"
        onConfirm={() => run(async () => { await api('/api/draw', { method: 'POST', token }); await reload(); })}
      />
    </Section>
  );
}

function Match({ data, token, reload }: { data: Data; token: string; reload: () => Promise<unknown> }) {
  // The card appears once the chit has been opened for the first time; the name never leaves the chit.
  const [seen, setSeen] = useState(data.me.opened);
  const marked = useRef(data.me.opened);
  if (!data.recipient) return <Sheet title="We could not find your match" description="Ask your organiser." />;
  return (
    <>
      <Chit name={data.recipient.name} seen={seen}
        onOpen={() => {
          if (marked.current) return;
          marked.current = true;
          api('/api/me/opened', { method: 'POST', token }).then(reload, () => { marked.current = false; });
        }}
        onDone={() => setSeen(true)} />
      {seen && <Recipient data={{ ...data, recipient: data.recipient }} token={token} />}
    </>
  );
}

function Opened({ data }: { data: Data }) {
  const { game, me, players } = data;
  const waiting = players.filter((p) => !p.opened);
  return (
    <Section title={waiting.length ? `🎁 ${players.length - waiting.length} of ${players.length} have opened their chit` : '🎉 Everyone has opened their chit'}>
      {waiting.length > 0 && (
        <p>Still folded: {waiting.map((p) => (p.id === me.id ? 'you' : p.name)).join(', ')}. Poke them.</p>
      )}
    </Section>
  );
}

// Lose this link and the site cannot give it back. On the first visit a copy downloads as a text file
// and a dialog shows it; the top bar (and a welcome) keep asking until the player says it's saved.
function useKeptLink(token: string, data?: Data) {
  const key = `parchi-kept-${token}`;
  const [kept, setKept] = useState(() => { try { return !!localStorage.getItem(key); } catch { return false; } });
  const [open, setOpen] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const text = data ? keyText(data.game, data.me.name, token) : '';
  const file = data ? `Secret Santa - ${data.game.title} - ${data.me.name}` : '';
  useEffect(() => {
    if (!text || kept) return;
    // ponytail: once per device; private mode (no storage) skips it rather than downloading on every visit
    try { if (localStorage.getItem(`parchi-seen-${token}`)) return; localStorage.setItem(`parchi-seen-${token}`, '1'); } catch { return; }
    download(file, text);
    setDownloaded(true);
    setOpen(true);
  }, [!!text]); // runs once the data is in
  const markKept = () => { try { localStorage.setItem(key, '1'); } catch { /* private mode */ } setKept(true); };
  return { kept, open, setOpen, downloaded, text, file, markKept, token, show: () => setOpen(true) };
}

function KeepLink(k: ReturnType<typeof useKeptLink>) {
  return (
    <>
      {k.kept
        ? <Button variant="ghost" size="sm" className="shrink-0 text-mist" onClick={k.show}>🔑 My link</Button>
        : <Button variant="attention" size="sm" className="shrink-0" onClick={k.show} title="Your only way back in">🔑 Save your link</Button>}
      <AlertDialog open={k.open} onOpenChange={k.setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>🔑 Keep your link safe</AlertDialogTitle>
            <AlertDialogDescription>
              {k.downloaded && 'We’ve saved a copy to your downloads. '}
              It’s the only way back to your page: there’s no login, and we can’t send it again. Don’t forward it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input readOnly aria-label="Your private link" value={link(`p/${k.token}`)} onFocus={(e) => e.target.select()} />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => share(k.text, 'Link copied. Paste it somewhere safe.').then((ok) => ok && k.markKept())}>
              <Share2Icon data-icon="inline-start" />Share or copy
            </Button>
            <Button variant="outline" onClick={() => download(k.file, k.text)}>
              <DownloadIcon data-icon="inline-start" />Download
            </Button>
          </div>
          <AlertDialogFooter>
            {!k.kept && <AlertDialogCancel>Later</AlertDialogCancel>}
            <AlertDialogAction onClick={k.markKept}>{k.kept ? 'Done' : 'I’ve saved it'}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// First thing a new player sees, until the link is saved.
function Welcome({ name, save }: { name: string; save: () => void }) {
  return (
    <Sheet festive title={`You’re in, ${name} 🎉`}
      description="This page is yours, and its link is the only way back to it. There’s no login and we can’t send it again.">
      <Button onClick={save}>🔑 Save your link</Button>
      <p className="type-caption text-muted-foreground">Send it to yourself in a chat, email or notes. Then tap a few things below that sound like you.</p>
    </Sheet>
  );
}

function RevealDay({ data, token, reload }: { data: Data; token: string; reload: () => Promise<unknown> }) {
  const { game, me } = data;
  const [value, setValue] = useState(game.date);
  const [editing, setEditing] = useState(false);
  const [busy, run] = useBusy();
  if (game.revealed && (game.unwrapped || game.date !== today())) return null; // a Santa was seen, or the day passed: no more changes
  const save = () => run(async () => {
    await api('/api/game/date', { method: 'PUT', token, body: { date: value } });
    await reload();
    setEditing(false);
  });
  const revealsNow = game.drawn && !game.revealed && value === today();
  const submit = (e: FormEvent) => { e.preventDefault(); if (!revealsNow) save(); };
  const button = <Button type={revealsNow ? 'button' : 'submit'} disabled={busy || !value}>Save day</Button>;

  return (
    <Section title={game.date ? `🎅 Reveal day: ${day(game.date)}` : '🎅 No reveal day yet'}>
      <p className="type-caption text-muted-foreground">{game.revealed
        ? 'Nobody has opened their gift yet, so you can still move the day later. Once someone does, it can’t change.'
        : 'That day you swap gifts, and everyone sees who their Secret Santa was.'}</p>
      {me.organiser && (editing ? (
        <form onSubmit={submit} className="flex gap-2">
          <Input type="date" aria-label="New reveal day" min={game.drawn ? today() : tomorrow()} max={LAST_DAY} required value={value} onChange={(e) => setValue(e.target.value)} />
          {revealsNow ? (
            <Confirm trigger={button} title="Reveal the Santas today?" action="Reveal now" onConfirm={save}
              description="Everyone will see their Secret Santa straight away." />
          ) : button}
        </form>
      ) : (
        <Button variant="outline" onClick={() => setEditing(true)}>{game.date ? 'Change the day' : 'Set the day'}</Button>
      ))}
    </Section>
  );
}

function Manage({ data, token, reload, host }: { data: Data; token: string; reload: () => Promise<unknown>; host?: boolean }) {
  const { game, me, players } = data;
  const [busy, run] = useBusy();
  const rename = (path: string, field: string) => (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = { [field]: new FormData(e.currentTarget).get(field) };
    run(async () => { await api(path, { method: 'PUT', token, body }); await reload(); toast.success('Saved.'); });
  };
  const field = (path: string, key: string, label: string, value: string, max: number) => (
    <form key={value} onSubmit={rename(path, key)} className="flex flex-col gap-2">
      <Label htmlFor={key}>{label}</Label>
      <div className="flex gap-2">
        <Input id={key} name={key} required maxLength={max} defaultValue={value} />
        <Button type="submit" variant="outline" disabled={busy}>Save</Button>
      </div>
    </form>
  );
  const Frame = host ? ({ children }: { children: ReactNode }) => (
    <Section title="Group settings" action={!game.drawn && <Button variant="outline" size="sm" onClick={() => sendInvite(game, true)}><CopyIcon data-icon="inline-start" />Copy invite</Button>}>
      {children}
    </Section>
  )
    : ({ children }: { children: ReactNode }) => <Sheet title="Your name">{children}</Sheet>;
  return (
    <Frame>
      <div className="flex flex-col gap-5">
        {!host && field('/api/me/name', 'name', 'Your name', me.name, 40)}
        {host && (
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
    </Frame>
  );
}

const wide = window.matchMedia('(min-width: 768px)');
const useWide = () => useSyncExternalStore((cb) => { wide.addEventListener('change', cb); return () => wide.removeEventListener('change', cb); }, () => wide.matches);

export function Player({ token }: { token: string }) {
  const [data, setData] = useState<Data>();
  const [error, setError] = useState('');
  const desktop = useWide();
  const keep = useKeptLink(token, data);
  const [picked, setPicked] = useState({ tab: '', phase: '' }); // a pick lasts until the game moves on
  const unwrapped = useRef(false);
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

  if (error) return <AppShell title="Secret Santa"><Failed message={error} /></AppShell>;
  if (!data) return <AppShell title=""><Loading /></AppShell>;
  const { game, me } = data;
  const form = <ProfileForm data={data} token={token} onSaved={reload} />;
  const phase = game.revealed ? 'revealed' : game.drawn ? 'drawn' : me.ready ? 'ready' : 'new';
  // After the reveal nothing is left to edit or tell, so Group and You go; the reveal gets its own tab.
  const tabs: Tab[] = [
    ...(game.revealed ? [{ key: 'reveal', label: 'Reveal', icon: PartyPopperIcon }] : []),
    ...(game.drawn ? [{ key: 'match', label: 'Match', icon: GiftIcon }] : []),
    ...(game.revealed ? [] : [{ key: 'group', label: 'Group', icon: UsersIcon }, { key: 'you', label: 'You', icon: UserIcon }]),
    ...(me.organiser ? [{ key: 'host', label: 'Host', icon: SettingsIcon }] : []),
  ];
  const current = tabs.some((t) => t.key === picked.tab) && picked.phase === phase ? picked.tab : (phase === 'revealed' ? 'reveal' : phase === 'drawn' ? 'match' : phase === 'new' ? 'you' : 'group');
  const panel = (key: string, children: ReactNode) => <Panel hidden={current !== key}>{children}</Panel>;

  return (
    <AppShell title={game.title} action={<KeepLink {...keep} />}
      nav={<SectionNav tabs={tabs} current={current} wide={desktop}
        onPick={(tab) => { setPicked({ tab, phase }); window.scrollTo(0, 0); }} />}>

      {game.revealed && panel('reveal', <>
        <h2 className="type-heading">Who was your Secret Santa?</h2>
        {data.santa ? (
          <div className="h-[26rem]">
            <Gift label="Open your gift to see your Secret Santa" size={340}
              onOpen={() => { // tells the server a Santa was seen, which fixes the reveal day
                if (unwrapped.current || game.unwrapped) return;
                unwrapped.current = true;
                api('/api/me/unwrapped', { method: 'POST', token }).then(reload, () => { unwrapped.current = false; });
              }}>
                <Sheet festive className="w-full text-center"> {/* design-ok: the gift is an object you hold; it is centred */}
                  <p aria-hidden className="type-display">🎅</p>
                  <p className="text-muted-foreground">Your Secret Santa was</p>
                  <p className="type-display break-words">{data.santa}</p>
                  <p>Go and say thank you.</p>
                </Sheet>
            </Gift>
          </div>
        ) : <p className="text-mist">We could not find your Secret Santa. Ask your organiser.</p>}
      </>)}

      {game.drawn && panel('match', <>
        <Match data={data} token={token} reload={reload} />
      </>)}

      {!game.revealed && panel('group', <>
        {!game.drawn && <Group data={data} token={token} reload={reload} />}
        <Words data={data} token={token} />
      </>)}

      {!game.revealed && panel('you', <>
        {!keep.kept && <Welcome name={me.name} save={keep.show} />}
        <Sheet className="overflow-clip" title="Your page" description="No need to describe yourself. Tap whatever sounds like you, and your Secret Santa will read it.">
          {form}
        </Sheet>
        <Manage data={data} token={token} reload={reload} />
      </>)}

      {me.organiser && panel('host', <>
        <Sheet>
          {game.drawn ? <Opened data={data} /> : <Draw data={data} token={token} reload={reload} />}
          <RevealDay data={data} token={token} reload={reload} />
          <Manage host data={data} token={token} reload={reload} />
        </Sheet>
      </>)}
    </AppShell>
  );
}

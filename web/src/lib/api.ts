import { toast } from '@/components/ui/toast';

export type Profile = { interests: string[]; picks: Record<string, string[]> };
export type Game = { code: string; title: string; minBudget: number; date: string; drawn: boolean; revealed: boolean; unwrapped: boolean };
export type Player = { id: number; name: string; organiser: boolean; ready: boolean; opened: boolean };
export type Mine = Game & { token: string; name: string; organiser: boolean; ready: boolean; opened: boolean; names: string[] };
export type Data = {
  game: Game;
  me: Player & { profile: Profile };
  players: Player[];
  recipient: { id: number; name: string; profile: Profile; words: { word: string; count: number }[] } | null;
  said: Record<number, string[]>;
  santa: string | null;
};

export async function api<T = unknown>(path: string, { method = 'GET', body, token }: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      keepalive: true, // a save started as the page closes still arrives
      headers: token ? { authorization: `Bearer ${token}` } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('No connection. Check your internet and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || (res.status === 429 ? 'The site is at today’s limit. Try again after 5:30 am India time.' : 'Something went wrong.')), { status: res.status });
  return data as T;
}

// Personal links remembered on this device, so people can find their way back.
export function saved(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem('parchi') || '{}'); } catch { return {}; }
}
export function remember(token: string, label: string) {
  try { localStorage.setItem('parchi', JSON.stringify({ ...saved(), [token]: label })); } catch { /* private mode */ }
}

export function forget(token: string) {
  const all = saved();
  delete all[token];
  try { localStorage.setItem('parchi', JSON.stringify(all)); } catch { /* private mode */ }
}

/** The groups this device belongs to. Dead links are dropped from the device. */
export async function myGroups(): Promise<Mine[]> {
  const tokens = Object.keys(saved()).slice(-50);
  if (!tokens.length) return [];
  const { groups } = await api<{ groups: Mine[] }>('/api/mine', { method: 'POST', body: { tokens } });
  const alive = new Set(groups.map((g) => g.token));
  tokens.filter((t) => !alive.has(t)).forEach(forget);
  return groups;
}

/** Today, in the person's own time zone, as yyyy-mm-dd. */
// India's calendar, the same one the server uses.
const fromNow = (days: number) => new Date(Date.now() + 5.5 * 36e5 + days * 864e5).toISOString().slice(0, 10);
export const today = () => fromNow(0);
export const tomorrow = () => fromNow(1);

export function countdown(date: string) {
  const days = Math.round((Date.parse(date) - Date.parse(today())) / 864e5);
  return days > 1 ? `${days} days to go` : days === 1 ? 'Tomorrow' : days === 0 ? 'Today' : 'Reveal day has passed';
}

export const link = (path: string) => `${location.origin}/#/${path}`;

/** Shares a message whose link is its last line. The link stays inside the text so every app keeps
 *  the order (passing it as `url` lets some put it first). Falls back to copying. True once it went somewhere. */
export async function share(text: string, copied: string, copyOnly = false) {
  if (!copyOnly && navigator.share) {
    try { await navigator.share({ text }); return true; } catch (e) { if ((e as Error).name === 'AbortError') return false; }
  }
  try { await navigator.clipboard.writeText(text); toast.success(copied); return true; }
  catch { return prompt('Copy this', text) !== null; }
}

type About = Pick<Game, 'title' | 'minBudget' | 'date'>;
const spend = (g: About) => `🎁 At least ${rupees(g.minBudget)} a gift${g.date ? ` · 📅 swapped on ${day(g.date)}` : ''}`;

/** The one invite message, the same whether it's shared or copied. */
export const inviteText = (g: About & Pick<Game, 'code'>) => [
  `🎅 You're invited to our Secret Santa: ${g.title}`,
  spend(g),
  'Join, then tap a few things that sound like you. Names get drawn once everyone is in.',
  link(`j/${g.code}`),
].join('\n');

export const sendInvite = (g: About & Pick<Game, 'code'>, copyOnly = false) =>
  share(inviteText(g), 'Invite copied. Paste it in your group chat.', copyOnly);

/** A player's own link: their only way back in. Shared, copied and downloaded as this same text. */
export const keyText = (g: About, name: string, token: string) => [
  `🔑 My private Secret Santa link · ${g.title}`,
  `I'm ${name} in this group.`,
  spend(g),
  "It's my only way back in. Don't forward it: anyone with it can see who I'm gifting.",
  link(`p/${token}`),
].join('\n');

/** Saves text to the device as a .txt file. */
export function download(name: string, text: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  a.download = `${name.replace(/[\\/:*?"<>|]+/g, ' ').trim()}.txt`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;
export const day = (d: string) => new Date(`${d}T00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });
export const terms = (g: Game) =>
  `Spend at least ${rupees(g.minBudget)}, and as much more as your heart likes.${g.date ? ` Gifts are swapped and Santas revealed on ${day(g.date)}.` : ''}`;

import { useState, type FormEvent } from 'react';
import { CATEGORIES } from '../../../shared/prompts.js';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import { api, terms, type Data } from '@/lib/api';
import { Emoji, Sheet, Submit, useBusy } from '@/lib/shared';

function Tags({ title, items, counts = {} }: { title: string; items: string[]; counts?: Record<string, number> }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm text-muted-foreground">{title}</h3>
      <div className="flex flex-wrap gap-2">
        {items.map((i) => (
          <Badge key={i} variant="outline" className="h-auto gap-1 px-3 py-1 text-sm">
            <Emoji of={i} />{i}{counts[i] > 1 && ` ×${counts[i]}`}
          </Badge>
        ))}
      </div>
    </section>
  );
}

export function Recipient({ data, token }: { data: Data & { recipient: NonNullable<Data['recipient']> }; token: string }) {
  const { recipient: r, me, game } = data;
  const [ideas, setIdeas] = useState(me.ideas);
  const [busy, run] = useBusy();

  const save = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      await api('/api/me/ideas', { method: 'PUT', token, body: { ideas } });
      toast.success('Notes saved');
    });
  };

  return (
    <div className="unfold flex flex-col gap-6">
      <Sheet festive>
        <div className="flex flex-col items-center gap-2 text-center">
          <Avatar className="size-28">
            <AvatarFallback className="text-4xl">{r.name.slice(0, 1).toUpperCase()}</AvatarFallback>
          </Avatar>
          <p className="text-sm text-muted-foreground">You are Secret Santa for</p>
          <h2 className="text-4xl font-semibold break-words">{r.name}</h2>
        </div>
        {r.words.length > 0 && (
          <Tags title="What the group says about them" items={r.words.map((w) => w.word)}
            counts={Object.fromEntries(r.words.map((w) => [w.word, w.count]))} />
        )}
        {CATEGORIES.filter((c) => r.profile.picks[c.key]).map((c) => <Tags key={c.key} title={c.title} items={r.profile.picks[c.key]} />)}
        {r.profile.interests.length > 0 && <Tags title="Also into" items={r.profile.interests} />}
      </Sheet>
      <Sheet title="Time, effort, thought" description={terms(game)}>
        <dl className="flex flex-col gap-3">
          <div><dt className="font-semibold">⏳ Time</dt><dd>Sit with their choices for a while. What shows up more than once?</dd></div>
          <div><dt className="font-semibold">🛠️ Effort</dt><dd>Could you make it, hunt for it, or do it with them?</dd></div>
          <div><dt className="font-semibold">💭 Thought</dt><dd>Write two lines on why you chose it, and tuck them in with the gift.</dd></div>
        </dl>
        <form onSubmit={save} className="flex flex-col gap-3">
          <Textarea aria-label="Your private gift notes" maxLength={2000} value={ideas} onChange={(e) => setIdeas(e.target.value)}
            placeholder="What did you notice? What could that turn into?" className="min-h-28" />
          <p className="text-sm text-muted-foreground">Only you can see these notes.</p>
          <Submit busy={busy}>Save notes</Submit>
        </form>
      </Sheet>
    </div>
  );
}

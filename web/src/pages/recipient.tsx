import { CATEGORIES } from '../../../shared/prompts.js';
import { Badge } from '@/components/ui/badge';
import type { Data } from '@/lib/api';
import { Aside, Emoji, Facts, Row, Sheet } from '@/lib/shared';

function Tags({ title, items, counts = {} }: { title: string; items: string[]; counts?: Record<string, number> }) {
  return (
    <Row label={title}>
      <div className="flex flex-wrap gap-2">
        {items.map((i) => (
          <Badge key={i} variant="outline">
            <Emoji of={i} />{i}{counts[i] > 1 && ` ×${counts[i]}`}
          </Badge>
        ))}
      </div>
    </Row>
  );
}

export function Recipient({ data }: { data: Data & { recipient: NonNullable<Data['recipient']> }; token: string }) {
  const { recipient: r, game } = data;
  return (
    <div className="unfold flex flex-col gap-6">
      <Sheet festive>
        <Facts game={game} />
        {r.words.length > 0 && (
          <Tags title="Group says" items={r.words.map((w) => w.word)}
            counts={Object.fromEntries(r.words.map((w) => [w.word, w.count]))} />
        )}
        {CATEGORIES.filter((c) => r.profile.picks[c.key]).map((c) => <Tags key={c.key} title={c.title} items={r.profile.picks[c.key]} />)}
        {r.profile.interests.length > 0 && <Tags title="Also into" items={r.profile.interests} />}
      </Sheet>
      {/* Reminders, not facts about them: kept quiet, on the sky, outside the letter. */}
      <Aside title="While you choose">
        <p><span className="text-paper">Time.</span> Sit with their choices. What shows up more than once?</p>
        <p><span className="text-paper">Effort.</span> Could you make it, hunt for it, or do it with them?</p>
        <p><span className="text-paper">Thought.</span> Write two lines on why you chose it, and tuck them in with the gift.</p>
      </Aside>
    </div>
  );
}

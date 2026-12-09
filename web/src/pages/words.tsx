import { useEffect, useRef, useState } from 'react';
import { WORDS, WORDS_MAX } from '../../../shared/prompts.js';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/toast';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { api, type Data } from '@/lib/api';
import { Emoji, Sheet } from '@/lib/shared';

/** Others often see us better than we do: tap a few words about each person. */
export function Words({ data, token }: { data: Data; token: string }) {
  const [said, setSaid] = useState(data.said);
  const queue = useRef(Promise.resolve()); // saves go out in the order they were tapped
  // Several taps become one save: wait until the person pauses, or leaves the page.
  const waiting = useRef(new Map<number, string[]>());
  const timer = useRef(0);
  const flush = useRef(() => {
    clearTimeout(timer.current);
    for (const [id, words] of waiting.current) {
      queue.current = queue.current
        .then(() => api(`/api/words/${id}`, { method: 'PUT', token, body: { words } }))
        .then(() => {}, (e) => void toast.error(`Not saved: ${e.message}`));
    }
    waiting.current.clear();
  }).current;
  useEffect(() => {
    document.addEventListener('visibilitychange', flush);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', flush);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [flush]);

  // Not yourself, and not the person you're gifting: these words are for the other Santas.
  const others = data.players.filter((p) => p.id !== data.me.id && p.id !== data.recipient?.id);
  if (!others.length) return null;

  const pick = (id: number, words: string[]) => {
    if (words.length > WORDS_MAX) return void toast(`Pick up to ${WORDS_MAX} words`);
    setSaid((s) => ({ ...s, [id]: words }));
    waiting.current.set(id, words);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 1500);
  };

  return (
    <Sheet title="How do you see them?"
      description={`Tap up to ${WORDS_MAX} words for anyone you know. Only their Secret Santa sees them, without your name.`}>
      <Accordion>
        {others.map((p) => (
          <AccordionItem key={p.id} value={String(p.id)}>
            <AccordionTrigger>
              <span className="flex items-center gap-2 break-all">
                {p.name}
                {said[p.id]?.length > 0 && <Badge variant="secondary">{said[p.id].length}</Badge>}
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <ToggleGroup multiple variant="chip" aria-label={`Words for ${p.name}`} className="w-full flex-wrap pt-1 pb-2"
                value={said[p.id] ?? []} onValueChange={(words) => pick(p.id, words)}>
                {WORDS.map((w) => <ToggleGroupItem key={w} value={w}><Emoji of={w} />{w}</ToggleGroupItem>)}
              </ToggleGroup>
              <p className="text-muted-foreground">Saved as you tap.</p>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </Sheet>
  );
}

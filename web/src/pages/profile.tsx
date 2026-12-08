import { useEffect, useState, type FormEvent } from 'react';
import { PlusIcon, XIcon } from 'lucide-react';
import { CATEGORIES, OWN_MAX, OWN_WORDS, MIN_PICKS } from '../../../shared/prompts.js';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FieldDescription, FieldGroup, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toast';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { api, type Data } from '@/lib/api';
import { Emoji, Submit, useBusy } from '@/lib/shared';

export function ProfileForm({ data, token, onSaved }: { data: Data; token: string; onSaved: () => Promise<unknown> }) {
  const { me } = data;
  const [picks, setPicks] = useState(me.profile.picks);
  const [own, setOwn] = useState(me.profile.interests);
  const [draft, setDraft] = useState('');
  const [dirty, setDirty] = useState(false);
  const [busy, run] = useBusy();

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const chosen = Object.entries(picks).reduce((n, [key, list]) => n + (key === 'avoid' ? 0 : list.length), own.length);
  const enough = chosen >= MIN_PICKS;

  const words = (s: string) => s.trim().split(/\s+/).length;
  const tooLong = draft.trim() !== '' && words(draft) > OWN_WORDS;
  const withDraft = () => {
    const name = draft.trim();
    return !name || words(name) > OWN_WORDS || own.includes(name) || own.length >= OWN_MAX ? own : [...own, name];
  };
  const addOwn = () => {
    if (tooLong) return toast(`Keep it to ${OWN_WORDS} words. A hint is enough.`);
    if (own.length >= OWN_MAX) return toast(`Add up to ${OWN_MAX}`);
    setOwn(withDraft());
    setDraft('');
    setDirty(true);
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (tooLong) return void toast(`Keep it to ${OWN_WORDS} words. A hint is enough.`);
    const interests = withDraft();
    run(async () => {
      const { ready } = await api<{ ready: boolean }>('/api/me', { method: 'PUT', token, body: { profile: { interests, picks } } });
      setOwn(interests);
      setDraft('');
      setDirty(false);
      toast.success(ready ? 'Your page is saved' : `Saved. Choose at least ${MIN_PICKS} to be in the draw.`);
      await onSaved();
    });
  };

  return (
    <form onSubmit={save}>
      <FieldGroup>
        <Accordion multiple defaultValue={[CATEGORIES[0].key]}>
          {CATEGORIES.map((c) => (
            <AccordionItem key={c.key} value={c.key}>
              <AccordionTrigger className="py-3.5 text-base">
                <span className="flex items-center gap-2">
                  <Emoji of={c.title} />
                  {c.title}
                  {picks[c.key]?.length > 0 && <Badge variant="secondary">{picks[c.key].length}</Badge>}
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <ToggleGroup
                  multiple variant="chip" aria-label={c.title} className="w-full flex-wrap pt-1 pb-2"
                  value={picks[c.key] ?? []}
                  onValueChange={(value) => { setPicks({ ...picks, [c.key]: value }); setDirty(true); }}
                >
                  {c.options.map((o) => <ToggleGroupItem key={o} value={o}><Emoji of={o} />{o}</ToggleGroupItem>)}
                </ToggleGroup>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <FieldSet>
          <FieldLegend>Something we missed?</FieldLegend>
          <FieldDescription>
            Up to {OWN_MAX}, {OWN_WORDS} words each. Don’t say what to buy: the whole point is that your Santa puts some thought into you.
          </FieldDescription>
          {own.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {own.map((name) => (
                <Button key={name} type="button" variant="secondary" size="sm" aria-label={`Remove ${name}`}
                  onClick={() => { setOwn(own.filter((o) => o !== name)); setDirty(true); }}>
                  {name}<XIcon data-icon="inline-end" />
                </Button>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <Input aria-label="Add your own" aria-invalid={tooLong} placeholder="Old radios, bonsai" maxLength={32} value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addOwn(); } }} />
            <Button type="button" variant="outline" onClick={addOwn}><PlusIcon data-icon="inline-start" />Add</Button>
          </div>
        </FieldSet>

        <div className="sticky bottom-0 -mx-4 flex flex-col gap-2 border-t bg-card px-4 py-3 text-center">
          <p role="status" className="text-sm text-muted-foreground">
            {enough ? `${chosen} chosen. More helps your Santa.` : `${chosen} of ${MIN_PICKS} chosen to be ready`}
          </p>
          <Submit busy={busy}>Save my page</Submit>
        </div>
      </FieldGroup>
    </form>
  );
}

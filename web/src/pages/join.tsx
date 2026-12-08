import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { api, myGroups, remember, terms, type Game, type Mine } from '@/lib/api';
import { PageTitle, Sheet, Submit, useBusy, useFull } from '@/lib/shared';
import { Failed, Loading } from './states';

export function Join({ code }: { code: string }) {
  const [data, setData] = useState<{ game: Game; names: string[] }>();
  const [error, setError] = useState('');
  const [busy, run] = useBusy();
  const full = useFull();
  const [already, setAlready] = useState<Mine>();
  const [someoneElse, setSomeoneElse] = useState(false);

  useEffect(() => {
    api<{ game: Game; names: string[] }>(`/api/join/${code}`).then(setData, (e) => setError(e.message));
    myGroups().then((all) => setAlready(all.find((g) => g.code === code)), () => {});
  }, [code]);

  if (error) return <Failed message={error} />;
  if (!data) return <Loading />;
  const { game, names } = data;

  const join = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    run(async () => {
      const { token } = await api<{ token: string }>(`/api/join/${code}`, { method: 'POST', body });
      remember(token, game.title);
      location.hash = `#/p/${token}`;
    });
  };

  return (
    <>
      <PageTitle title={`You’re invited to ${game.title}`}>
        <p>{terms(game)}</p>
        {game.note && <p>{game.note}</p>}
        <p>Already in: {names.join(', ')}</p>
      </PageTitle>
      {already && !someoneElse ? (
        <Sheet festive title={`You’re already in, ${already.name}`}>
          <Button className="h-11 text-base" onClick={() => { location.hash = `#/p/${already.token}`; }}>
            {already.drawn && !already.opened ? '🎁 Open your chit' : 'Go to your page'}
          </Button>
          {!game.drawn && <Button variant="link" onClick={() => setSomeoneElse(true)}>Someone else is joining on this device</Button>}
        </Sheet>
      ) : game.drawn ? (
        <Sheet title="This group is closed" description="The names are already drawn." />
      ) : full ? (
        <Sheet title="No new joins today" description="Secret Santa has hit today’s free limit. Try this link again tomorrow." />
      ) : (
        <Sheet festive>
          <form onSubmit={join}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="name">Your name, as your group knows you</FieldLabel>
                <Input id="name" name="name" required maxLength={40} autoComplete="given-name" />
                <FieldDescription>Already joined? Open your personal link instead of joining twice.</FieldDescription>
              </Field>
              <Submit busy={busy}>Join the group</Submit>
            </FieldGroup>
          </form>
        </Sheet>
      )}
    </>
  );
}

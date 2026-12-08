import { StrictMode, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { GiftIcon } from 'lucide-react';
import { Toaster } from '@/components/ui/toast';
import { Lights, Pines } from '@/lib/festive';
import { Home } from './pages/home';
import { Join } from './pages/join';
import { Player } from './pages/player';
import { useFull } from '@/lib/shared';
import { today } from '@/lib/api';
import { CLOSES, REPO } from '../../shared/prompts.js';
import './index.css';

const subscribe = (notify: () => void) => {
  const go = () => { window.scrollTo(0, 0); notify(); };
  window.addEventListener('hashchange', go);
  return () => window.removeEventListener('hashchange', go);
};

const Goodbye = () => (
  <div className="flex min-h-dvh flex-col">
    <Lights />
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-semibold">🎁 Secret Santa has closed</h1>
      <p className="text-mist">Thank you for giving something thoughtful. All groups and names are deleted.</p>
      <a className="text-marigold underline" href={REPO}>The code is on GitHub</a>
    </main>
    <Pines />
  </div>
);

function App() {
  const [, kind, id] = useSyncExternalStore(subscribe, () => location.hash).split('/');
  const closed = today() >= CLOSES;
  const full = useFull(!closed && kind !== 'p');
  if (closed) return <Goodbye />;
  return (
    <div className="flex min-h-dvh flex-col">
      <div id="banner" className="contents" />
      <Lights />
      <header className="flex justify-center px-5 pt-2">
        <a href="#/" className="flex items-center gap-2 text-xl font-semibold text-marigold">
          <GiftIcon aria-hidden className="size-5" />
          Secret Santa
        </a>
      </header>
      {full && (
        <p role="alert" className="mx-4 mt-4 rounded-xl bg-marigold px-4 py-3 text-center font-semibold text-ink">
          We’ve hit today’s free limit, so no new groups or joins. Already in a group? Carry on and finish your game.
        </p>
      )}
      <p className="px-6 pt-2 text-center text-sm text-mist">Open until 9 January 2027</p>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pt-8 pb-10">
        {kind === 'j' && id ? <Join key={id} code={id} /> : kind === 'p' && id ? <Player key={id} token={id} /> : <Home />}
      </main>
      <footer className="px-6 pb-4 text-center text-sm text-mist">
        This site is only for the season. On 10 January 2027 it closes and every group is deleted, so pick a reveal day up to 9 January.{' '}
        <a className="underline" href={REPO}>See the code</a>
      </footer>
      <Pines />
      <Toaster />
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);

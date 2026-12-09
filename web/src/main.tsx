import { StrictMode, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { Toaster } from '@/components/ui/toast';
import { SiteShell } from '@/lib/shell';
import { Home } from './pages/home';
import { Join } from './pages/join';
import { Player } from './pages/player';
import { Notice, PageTitle, useFull } from '@/lib/shared';
import { today } from '@/lib/api';
import { CLOSES, REPO } from '../../shared/prompts.js';
import './index.css';

const subscribe = (notify: () => void) => {
  const go = () => { window.scrollTo(0, 0); notify(); };
  window.addEventListener('hashchange', go);
  return () => window.removeEventListener('hashchange', go);
};

const Goodbye = () => (
  <SiteShell season={false}>
    <PageTitle title="🎁 Secret Santa has closed">
      <p>Thank you for giving something thoughtful. All groups and names are deleted.</p>
      <a className="text-marigold underline" href={REPO}>The code is on GitHub</a>
    </PageTitle>
  </SiteShell>
);

function App() {
  const [, kind, id] = useSyncExternalStore(subscribe, () => location.hash).split('/');
  const closed = today() >= CLOSES;
  const full = useFull(!closed && kind !== 'p');
  if (closed) return <Goodbye />;
  // The player is an app, not a web page: Player renders the AppShell itself (its bar and tabs need its data).
  if (kind === 'p' && id) return <><Player key={id} token={id} /><Toaster /></>;
  return (
    <>
      <SiteShell
        notice={full && <Notice>We’ve hit today’s free limit, so no new groups or joins. Already in a group? Carry on and finish your game.</Notice>}
        footer={<p>This site is only for the season. On 10 January 2027 it closes and every group is deleted, so pick a reveal day up to 9 January.{' '}
          <a className="underline" href={REPO}>See the code</a></p>}>
        {kind === 'j' && id ? <Join key={id} code={id} /> : <Home />}
      </SiteShell>
      <Toaster />
    </>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);

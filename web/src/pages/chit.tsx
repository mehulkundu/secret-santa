import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Crumple, tok } from '@/lib/festive';

const W = 640, H = 440;
const PEEK_MS = 3000;

/** The chit's face: ruled paper with the name written by hand. Drawn once the handwriting font is ready. */
async function paper(name: string) {
  const hand = tok('hand'); // the handwriting family, from index.css
  await document.fonts.load(`96px ${hand}`).catch(() => {});
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = tok('paper-warm'); g.fillRect(0, 0, W, H);
  g.strokeStyle = tok('paper-line'); g.lineWidth = 2;
  for (const y of [120, 220, 320]) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.fillStyle = tok('ink'); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  let size = 120; // shrink long names to fit between the margins
  do { g.font = `${size}px ${hand}`; size -= 4; } while (g.measureText(name).width > W - 80 && size > 40);
  g.translate(W / 2, 212); g.rotate(-0.03);
  g.fillText(name, 0, 0);
  return c.toDataURL('image/png');
}

/**
 * The only place the name ever shows. A crumpled ball: tap it, it opens to the handwritten name,
 * and a few seconds later it crumples itself again. onOpen fires on every peek, onDone when it closes.
 */
export default function Chit({ name, seen, onOpen, onDone }: { name: string; seen: boolean; onOpen: () => void; onDone: () => void }) {
  const [src, setSrc] = useState('');
  const [peek, setPeek] = useState(false);
  const [closeKey, setCloseKey] = useState(0);
  // No motion wanted, or no WebGL: no paper, a button shows the name for a moment.
  const [motion, setMotion] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const timer = useRef(0);
  useEffect(() => { paper(name).then(setSrc); }, [name]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const show = () => {
    clearTimeout(timer.current);
    setPeek(true);
    onOpen();
    timer.current = window.setTimeout(() => { setPeek(false); setCloseKey((k) => k + 1); onDone(); }, PEEK_MS);
  };

  return (
    <div className="flex flex-col gap-2">
      <h2 className="type-heading">{seen ? 'Your chit' : 'Your chit is ready'}</h2>
      {motion ? (
        src && (
          <Crumple src={src} alt="Your chit, crumpled" width={340} height={234} sceneHeight={220} startCrumpled
            crumpleAmount={1} releaseDuration={0.6} releaseBehavior="restore" closeKey={closeKey}
            onError={() => setMotion(false)} onStateChange={(s) => { if (s === 'flat') show(); }} />
        )
      ) : peek ? (
        <p className="type-hand text-paper">{name}</p>
      ) : (
        <Button size="lg" className="self-start" onClick={show}>{seen ? 'See who it is' : 'Open your chit'}</Button>
      )}
      <p className="type-caption text-mist">{seen ? 'Tap to see who you’re gifting.' : `${motion ? 'Tap to open. ' : ''}Make sure nobody is peeking.`}</p>
      {peek && <p role="status" className="sr-only">You are Secret Santa for {name}</p>}
    </div>
  );
}

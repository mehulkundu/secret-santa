import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

type Paper = { open: () => Promise<void>; toss: () => Promise<void>; dispose: () => void };

/** The waiting chit: a ball of paper that opens to the name, then hands over to the profile. */
export default function Chit({ name, onOpen, onDone }: { name: string; onOpen: () => void; onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const paper = useRef<Paper>(null);
  const [stage, setStage] = useState<'ball' | 'opening' | 'open'>('ball');
  // No motion wanted, or no WebGL: no empty box, the profile simply appears on tap.
  const [motion, setMotion] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let gone = false;
    if (!motion) return;
    import('@/lib/crumple').then(({ crumple }) => {
      if (!gone && canvas.current) paper.current = crumple(canvas.current, name);
      setReady(true);
    }).catch(() => setMotion(false));
    return () => { gone = true; paper.current?.dispose(); paper.current = null; };
  }, [name, motion]);

  const open = async () => {
    onOpen();
    if (!paper.current) return onDone();
    setStage('opening');
    await paper.current.open();
    setStage('open');
  };

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      {motion && <canvas ref={canvas} onClick={stage === 'ball' ? open : undefined}
        className={`h-72 w-full ${stage === 'ball' ? 'cursor-pointer' : ''}`}
        role="img" aria-label={stage === 'open' ? `You are Secret Santa for ${name}` : 'Your chit, still folded'} />}
      {stage === 'open' ? (
        <Button className="h-11 px-8 text-base" onClick={async () => { await paper.current?.toss(); onDone(); }}>Get to know {name}</Button>
      ) : (
        <>
          <Button className="h-11 px-8 text-base" disabled={stage === 'opening' || (motion && !ready)} onClick={open}>Open your chit</Button>
          <p className="text-sm text-mist">Make sure nobody is peeking.</p>
        </>
      )}
    </div>
  );
}

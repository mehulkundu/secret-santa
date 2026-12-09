// THE ADAPTER. Pages never import `components/reactbits/*` or write a colour: they use what is exported here.
// Vendor components take colours as strings (some draw to canvas / three.js, where `var()` does not work), so
// this file reads the tokens from index.css once and hands them over. To add a vendor component: see CLAUDE.md.
import { lazy, Suspense, useCallback, useId, useState, useSyncExternalStore, type ComponentProps, type ReactNode } from 'react';
import Dock from '@/components/reactbits/Dock';
import ShinyText from '@/components/reactbits/ShinyText';
import SpotlightCard from '@/components/reactbits/SpotlightCard';
import Stepper, { Step } from '@/components/reactbits/Stepper';

const StringLights = lazy(() => import('@/components/reactbits/StringLights'));
const SnowGlobe = lazy(() => import('@/components/reactbits/SnowGlobe'));
const PaperCrumple = lazy(() => import('@/components/reactbits/PaperCrumple'));
const GiftBox = lazy(() => import('@/components/reactbits/GiftBox'));
const Treeline = lazy(() => import('@/components/reactbits/Treeline'));

/** A palette colour as a literal, e.g. tok('marigold'). Read at render, after index.css has loaded. */
export const tok = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();

export { Step };

/** The one shiny wordmark. */
export const Wordmark = ({ text }: { text: string }) => <ShinyText text={text} color={tok('marigold')} shineColor="#fff" speed={3} />;

/** A tappable letter-paper card with a marigold glow. */
export function GlowCard(props: Omit<ComponentProps<typeof SpotlightCard>, 'theme' | 'spotlightColor' | 'intensity'>) {
  return <SpotlightCard theme="light" spotlightColor={tok('marigold')} intensity={1.4} {...props} />;
}

/** The multi-step form: red post-box accent, letter paper, site radius. */
export function Steps(props: Omit<ComponentProps<typeof Stepper>, 'theme' | 'accentColor' | 'radius' | 'width'>) {
  return <Stepper theme="light" accentColor={tok('post')} radius={8} width="100%" {...props} />;
}

// Fade every edge so the glow never ends in a hard line.
const FADE = {
  maskImage: 'linear-gradient(to right, transparent, #000 12%, #000 88%, transparent), linear-gradient(to bottom, #000 62%, transparent)',
  maskComposite: 'intersect', WebkitMaskComposite: 'source-in',
} as const;

/** React Bits "String Lights", hung the way real ones are: one strand on hooks, drooping in loops.
 *  Loops keep their size; a wider window gets more of them (about one per 300px), never a stretched one. */
const LOOP_PX = 300;
const loopsFor = () => Math.max(2, Math.min(7, Math.round(innerWidth / LOOP_PX)));
const onResize = (cb: () => void) => { addEventListener('resize', cb); return () => removeEventListener('resize', cb); };
export function Lights() {
  const loops = useSyncExternalStore(onResize, loopsFor);
  const colors = [tok('marigold'), tok('bulb-red'), tok('bulb-mint'), tok('paper'), tok('bulb-blue')];
  // The layout only reserves a short strip (h-36); the canvas is taller and sits behind
  // everything (-z-10), so a sagging loop or a glow is never clipped and the header simply covers it.
  return (
    <div aria-hidden className="relative h-36 w-full shrink-0">
      <div className="absolute inset-x-0 top-0 -z-10 h-64" style={FADE}>
        <Suspense>
          <StringLights colors={colors} loops={loops} count={loops * 4 - 1} bulbSize={20}
            brightness={1.8} glow={1.3} sag={0.35} depth={0} wireColor={tok('pine-wire')} />
        </Suspense>
      </div>
    </div>
  );
}

// A little cottage under a pine, for the globe. Data-URI art cannot use var(), so it is built from tokens.
const scene = () => {
  const [post, paper, gold, pine, snow, sky, bark] = ['post', 'paper', 'marigold', 'pine-mid', 'snow', 'globe-sky', 'bark'].map(tok);
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<rect width="512" height="512" fill="${sky}"/><rect y="372" width="512" height="140" fill="${snow}"/>
<path d="M150 372V290h120v82z" fill="${post}"/><path d="M135 292 210 232 285 292z" fill="${paper}"/>
<rect x="188" y="320" width="34" height="52" fill="${gold}"/><rect x="232" y="304" width="26" height="26" fill="${gold}"/>
<path d="M370 372 400 300H382L412 240H394L420 180 446 240H428L458 300H440L470 372z" fill="${pine}"/>
<rect x="414" y="372" width="12" height="24" fill="${bark}"/><circle cx="420" cy="170" r="9" fill="${gold}"/></svg>`)}`;
};

/** React Bits "Snow Globe": grab it and shake. */
export function Globe() {
  return (
    <div className="mx-auto -my-4 h-80 w-80 max-w-full" style={{ maskImage: 'radial-gradient(closest-side, #000 80%, transparent)' }}>
      <Suspense><SnowGlobe image={scene()} size={0.6} snowCount={6000} /></Suspense>
    </div>
  );
}

/** React Bits "Paper Crumple": the chit. Pages pass their own paper art and behaviour; the paper colour is ours. */
export function Crumple(props: Omit<ComponentProps<typeof PaperCrumple>, 'paperColor'>) {
  return <Suspense><PaperCrumple paperColor={tok('paper-warm')} {...props} /></Suspense>;
}

/** React Bits "Gift Box": opens to whatever it wraps. */
export function Gift(props: ComponentProps<typeof GiftBox>) {
  return <Suspense><GiftBox {...props} /></Suspense>;
}

/** React Bits "Dock" as the desktop section nav: dark glass, marigold for the current section. */
export function NavDock({ items }: { items: { label: string; icon: ReactNode; current?: boolean; onClick: () => void }[] }) {
  return (
    <Dock position="bottom" theme="dark" accentColor="var(--marigold)" showBadges={false} showIndicators={false}
      items={items.map(({ current, ...i }) => ({ ...i, className: current ? '[--dock-tile:var(--marigold)] [--dock-ink:var(--ink)]' : undefined }))} />
  );
}

const Pine = ({ x, s, fill }: { x: number; s: number; fill: string }) => (
  <path transform={`translate(${x} ${120 - 100 * s}) scale(${s})`} fill={fill}
    d="M30 0 46 28H39L54 54H45L60 82H34V100H26V82H0L15 54H6L21 28H14Z" />
);

/** Flat SVG treeline: shown while the 3D one loads and when WebGL is unavailable. A 600px tile
 *  repeats across the width at its own size, so the trees are never scaled up and cropped. */
function FlatPines() {
  const id = 'pines' + useId().replace(/\W/g, ''); // useId has colons, which break url(#…)
  return (
    <svg aria-hidden className="block h-40 w-full">
      <defs>
        <pattern id={id} patternUnits="userSpaceOnUse" width="600" height="160" viewBox="0 -30 600 160">
          {[10, 85, 150, 235, 300, 390, 455, 535].map((x, i) => <Pine key={x} x={x} s={0.65 + (i % 3) * 0.12} fill="var(--pine-night)" />)}
          {[45, 195, 345, 500].map((x, i) => <Pine key={x} x={x} s={0.9 + (i % 2) * 0.15} fill="var(--pine-mid)" />)}
          <path d="M0 112 Q150 96 300 112T600 112V130H0Z" fill="var(--snow)" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** Moonlit 3D pines on drifted snow (three.js, drawn once per size). Trees keep their pixel size. */
export function Pines() {
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  if (failed) return <FlatPines />;
  return (
    <Suspense fallback={<FlatPines />}>
      <Treeline className="h-40 w-full" onFail={fail} sky={tok('sky-deep')} moon={tok('mist')}
        pine={[tok('pine-night'), tok('pine-mid')]} snow={tok('snow')} bark={tok('bark')} />
    </Suspense>
  );
}

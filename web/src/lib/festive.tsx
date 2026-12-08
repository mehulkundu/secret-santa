// Christmas, drawn in CSS and SVG: fairy lights above, snow behind, pines below.
const BULBS = ['#f4b23e', '#e5484d', '#7fd1ae', '#fbfcf8', '#6ea8fe'];

export function Lights() {
  return (
    <div aria-hidden className="pointer-events-none flex h-10 overflow-hidden">
      {Array.from({ length: 30 }, (_, i) => (
        <svg key={i} viewBox="0 0 64 40" className="h-10 w-16 shrink-0">
          <path d="M0 4 Q32 24 64 4" fill="none" stroke="#5f8574" strokeWidth="1.5" />
          <g className="bulb" style={{ color: BULBS[i % BULBS.length], animationDelay: `${(i % 7) * 0.4}s` }}>
            <rect x="29" y="13" width="6" height="5" rx="1" fill="#b9c9c0" />
            <ellipse cx="32" cy="24" rx="5" ry="7" fill="currentColor" />
          </g>
        </svg>
      ))}
    </div>
  );
}

const Pine = ({ x, s, fill }: { x: number; s: number; fill: string }) => (
  <path transform={`translate(${x} ${120 - 100 * s}) scale(${s})`} fill={fill}
    d="M30 0 46 28H39L54 54H45L60 82H34V100H26V82H0L15 54H6L21 28H14Z" />
);

export function Pines() {
  return (
    <svg aria-hidden viewBox="0 0 600 130" preserveAspectRatio="xMidYMax slice" className="block h-32 w-full">
      {[10, 85, 150, 235, 300, 390, 455, 535].map((x, i) => <Pine key={x} x={x} s={0.65 + (i % 3) * 0.12} fill="#0a2a21" />)}
      {[45, 195, 345, 500].map((x, i) => <Pine key={x} x={x} s={0.9 + (i % 2) * 0.15} fill="#17503f" />)}
      <path d="M0 112 Q150 96 300 112T600 108V130H0Z" fill="#e9f0ee" />
    </svg>
  );
}

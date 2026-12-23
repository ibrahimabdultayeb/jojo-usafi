/** Decorative linework shares the product layer's transform and fade. */
function Glint({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <path transform={`translate(${x} ${y}) scale(${size / 20})`} fill="currentColor" stroke="none"
      d="M0-20Q2-2 16 0Q2 2 0 20Q-2 2-16 0Q-2-2 0-20Z" />
  );
}

function Citrus({ x, y, radius }: { x: number; y: number; radius: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${radius / 100})`}>
      <circle r="100" />
      <circle r="92" />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} transform={`rotate(${i * 40 + 8})`}
          d="M-4-15Q0-6 4-15L26-76Q28-82 21-84A86 86 0 0 0-21-84Q-28-82-26-76Z"
          fill="currentColor" fillOpacity=".14" />
      ))}
    </g>
  );
}

const motifs = {
  laundry: (
    <>
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} transform={`translate(0 ${i * 15})`}
          d={`M-30 ${140 + i * 9} C160 ${-30 + i * 6} 370 ${640 - i * 28} 685 ${192 - i * 4}`} />
      ))}
      <path d="M0 436Q130 555 320 458T665 485" />
    </>
  ),
  kitchen: (
    <>
      <Citrus x={147} y={193} radius={125} />
      <Citrus x={520} y={422} radius={102} />
      <circle cx="534" cy="210" r="14" />
      <circle cx="568" cy="174" r="6" />
      <circle cx="96" cy="373" r="8" />
    </>
  ),
  washroom: (
    <>
      <g transform="rotate(-12 320 320)">
        {Array.from({ length: 64 }, (_, i) => (
          <rect key={i} x={i % 8 * 80} y={Math.floor(i / 8) * 80} width="75" height="75" rx="10"
            fill="currentColor" fillOpacity={i % 7 === 0 ? ".32" : ".04"} />
        ))}
      </g>
      <Glint x={103} y={202} size={23} />
      <Glint x={537} y={374} size={17} />
    </>
  ),
  housekeeping: (
    <>
      {Array.from({ length: 5 }, (_, i) => (
        <ellipse key={i} cx="320" cy="278" rx={328 - i * 15} ry={154 - i * 9}
          transform={`rotate(${-26 + i * 2} 320 278)`} />
      ))}
      <Glint x={139} y={134} size={34} />
      <Glint x={181} y={101} size={13} />
      <Glint x={583} y={379} size={24} />
      <Glint x={567} y={422} size={10} />
    </>
  ),
  personal: (
    <>
      {[[88, 320, 60], [148, 176, 31], [78, 223, 13], [177, 426, 46], [525, 210, 78],
        [573, 334, 20], [507, 397, 36], [128, 477, 11], [501, 91, 11]].map(([x, y, r]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <circle r={r} fill="currentColor" fillOpacity=".12" />
          <path d={`M${-r * .78} 0A${r * .78} ${r * .78} 0 0 1 0 ${-r * .78}`} strokeWidth="4" />
        </g>
      ))}
    </>
  ),
  // Vehicle Care (no desktop slide): a tyre with tread, a rim with five spoke slots,
  // speed lines and shine glints, in the same linework as the others.
  vehicle: (
    <>
      <g transform="translate(430 372)">
        <circle r="176" />
        <circle r="160" />
        {Array.from({ length: 30 }, (_, i) => (
          <path key={i} transform={`rotate(${i * 12})`} d="M0-162V-174" />
        ))}
        <circle r="108" />
        <circle r="26" fill="currentColor" fillOpacity=".14" />
        {Array.from({ length: 5 }, (_, i) => (
          <path key={i} transform={`rotate(${i * 72 + 18})`}
            d="M-9-40Q0-44 9-40L20-84Q21-90 15-91A92 92 0 0 0-15-91Q-21-90-20-84Z"
            fill="currentColor" fillOpacity=".14" />
        ))}
      </g>
      <path d="M24 300H196" />
      <path d="M64 344H220" />
      <path d="M8 388H204" />
      <path d="M76 432H218" />
      <circle cx="96" cy="214" r="12" />
      <circle cx="128" cy="246" r="6" />
      <Glint x={150} y={158} size={28} />
      <Glint x={214} y={110} size={12} />
      <Glint x={604} y={140} size={16} />
    </>
  ),
};

export type NeedTheme = keyof typeof motifs;

/** `viewBox` crops the 640 × 640 drawing (category tiles); the desktop slides use it whole. */
export function NeedMotif({ theme, viewBox = "0 0 640 640", className = "need-motif" }: {
  theme: NeedTheme;
  viewBox?: string;
  className?: string;
}) {
  return (
    <svg className={className} aria-hidden="true" focusable="false" viewBox={viewBox}
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      {motifs[theme]}
    </svg>
  );
}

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
          d={`M-30 ${140 + i * 9} C160 ${-30 + i * 6} 370 ${640 - i * 28} 685 ${220 - i * 8}`} />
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
        <ellipse key={i} cx="320" cy="345" rx={328 - i * 15} ry={154 - i * 9}
          transform={`rotate(${-26 + i * 2} 320 345)`} />
      ))}
      <Glint x={110} y={238} size={34} />
      <Glint x={148} y={204} size={13} />
      <Glint x={558} y={378} size={24} />
      <Glint x={532} y={412} size={10} />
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
};

export function NeedMotif({ theme }: { theme: keyof typeof motifs }) {
  return (
    <svg className="need-motif" aria-hidden="true" focusable="false" viewBox="0 0 640 640"
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      {motifs[theme]}
    </svg>
  );
}

/**
 * Static, theme-aware illustrations of each chapter's structure. Used by the
 * responsive static fallback (no WebGL, reduced motion, or the user's choice).
 * They depict structure only: no numbers, scores or results.
 */

const P = "var(--rd-glyph-a)";
const O = "var(--rd-glyph-b)";
const N = "var(--rd-glyph-n)";

function Dots({ cx, cy }: { cx: number; cy: number }) {
  const pts: [number, number][] = [
    [-52, -30], [-30, 22], [-8, -44], [14, 36], [38, -18], [58, 26], [-62, 10], [24, -40], [-18, 4], [46, 8],
  ];
  return (
    <>
      {pts.map(([x, y], i) => (
        <circle key={i} cx={cx + x} cy={cy + y} r={i % 3 === 0 ? 2.4 : 1.6} fill={N} opacity={0.55} />
      ))}
    </>
  );
}

export function ChapterGlyph({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 240 150" className="rd-glyph" role="presentation" aria-hidden="true" focusable="false">
      {index === 0 && (
        <>
          <Dots cx={120} cy={75} />
          <circle cx={120} cy={75} r={22} fill={P} opacity={0.16} />
          <circle cx={120} cy={75} r={7} fill={P} />
          <circle cx={120} cy={75} r={34} fill="none" stroke={N} strokeWidth={1} opacity={0.4} />
        </>
      )}
      {index === 1 && (
        <>
          <line x1={20} y1={75} x2={220} y2={75} stroke={N} strokeWidth={1} opacity={0.5} />
          <line x1={70} y1={34} x2={170} y2={34} stroke={P} strokeWidth={2} />
          <line x1={70} y1={116} x2={170} y2={116} stroke={P} strokeWidth={2} />
          <line x1={70} y1={34} x2={70} y2={116} stroke={N} strokeWidth={1.4} strokeDasharray="5 5" />
          <line x1={170} y1={34} x2={170} y2={116} stroke={N} strokeWidth={1.4} strokeDasharray="5 5" />
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={190 + i * 14} cy={75} r={14 - i * 4} fill="none" stroke={P} strokeWidth={1} opacity={0.5} />
          ))}
          {[[70, 34], [170, 34], [170, 116], [70, 116]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={3.4} fill={O} />
          ))}
        </>
      )}
      {index === 2 && (
        <>
          <path d="M20 75 H76" stroke={N} strokeWidth={1.6} />
          <path d="M76 75 C120 75 140 30 220 30" stroke={P} strokeWidth={2} fill="none" />
          <path d="M76 75 C120 75 150 75 220 75" stroke={N} strokeWidth={2} fill="none" />
          <path d="M76 75 C120 75 140 120 220 120" stroke={P} strokeWidth={2} fill="none" />
          {[130, 158, 186].map((x) => (
            <ellipse key={x} cx={x} cy={75} rx={7} ry={52} fill="none" stroke={N} strokeWidth={1} opacity={0.35} />
          ))}
          <circle cx={76} cy={75} r={5} fill={P} />
        </>
      )}
      {index === 3 && (
        <>
          <path d="M20 40 C80 40 120 50 220 36" stroke={P} strokeWidth={1.6} fill="none" opacity={0.7} />
          <path d="M20 76 C80 90 140 62 220 78" stroke={N} strokeWidth={1.6} fill="none" opacity={0.7} />
          <path d="M20 114 C80 104 140 124 220 112" stroke={P} strokeWidth={1.6} fill="none" opacity={0.7} />
          <circle cx={52} cy={43} r={4.2} fill={N} />
          <circle cx={134} cy={50} r={5.6} fill="none" stroke={N} strokeWidth={1.6} />
          <circle cx={196} cy={37} r={4.2} fill={N} />
          <circle cx={76} cy={84} r={5.6} fill="none" stroke={N} strokeWidth={1.6} />
          <circle cx={150} cy={72} r={5.6} fill="none" stroke={O} strokeWidth={1.6} strokeDasharray="6 4" />
          <circle cx={46} cy={113} r={5.6} fill="none" stroke={O} strokeWidth={1.6} strokeDasharray="6 4" />
          <circle cx={116} cy={116} r={4.2} fill={N} />
          <circle cx={190} cy={112} r={5.6} fill="none" stroke={N} strokeWidth={1.6} />
        </>
      )}
      {index === 4 && (
        <>
          <path d="M20 80 C80 70 150 92 220 76" stroke={P} strokeWidth={2} fill="none" />
          {[[70, 20, 84, 76], [130, 18, 128, 82], [180, 134, 168, 82]].map(([x1, y1, x2, y2], i) => (
            <g key={i}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={O} strokeWidth={1.8} />
              <circle cx={x2} cy={y2} r={8} fill="none" stroke={O} strokeWidth={1} opacity={0.6} />
              <circle cx={x2} cy={y2} r={3} fill={O} />
            </g>
          ))}
          <path d="M104 66 a14 14 0 0 1 20 -6" stroke={P} strokeWidth={1.8} fill="none" />
        </>
      )}
      {index === 5 && (
        <>
          <path d="M20 46 C80 46 130 40 220 46" stroke={P} strokeWidth={2} fill="none" />
          <path d="M20 104 C80 104 130 110 220 104" stroke={P} strokeWidth={2} fill="none" />
          <path d="M20 46 C70 46 100 20 150 24 C190 28 200 44 220 46" stroke={O} strokeWidth={1.8} strokeDasharray="6 5" fill="none" />
          <path d="M20 104 C70 104 100 132 150 128 C190 124 200 108 220 104" stroke={O} strokeWidth={1.8} strokeDasharray="6 5" fill="none" />
          <circle cx={150} cy={26} r={5} fill="none" stroke={O} strokeWidth={1.6} />
          <circle cx={150} cy={126} r={5} fill="none" stroke={O} strokeWidth={1.6} />
        </>
      )}
      {index === 6 && (
        <>
          <path d="M20 40 C60 60 80 75 100 75" stroke={P} strokeWidth={1.6} fill="none" opacity={0.7} />
          <path d="M20 110 C60 90 80 75 100 75" stroke={P} strokeWidth={1.6} fill="none" opacity={0.7} />
          <line x1={100} y1={75} x2={150} y2={75} stroke={N} strokeWidth={2.6} />
          <path d="M150 75 C170 75 180 70 220 66" stroke={P} strokeWidth={1.8} strokeDasharray="6 5" fill="none" />
          <path d="M150 75 C170 75 180 84 220 98" stroke={O} strokeWidth={1.8} fill="none" />
          <circle cx={126} cy={75} r={30} fill="none" stroke={P} strokeWidth={1} opacity={0.5} />
          {[108, 118, 128, 138].map((x) => (
            <line key={x} x1={x} y1={82} x2={x} y2={88} stroke={N} strokeWidth={1.2} opacity={0.7} />
          ))}
        </>
      )}
    </svg>
  );
}

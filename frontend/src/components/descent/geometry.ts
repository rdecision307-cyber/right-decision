/**
 * RIGHT DECISION — "The Decision Descent"
 * Procedural geometry. Pure TypeScript, no three.js, no DOM, no Math.random().
 *
 * Why no Math.random(): this app runs with Next `cacheComponents`, where
 * non-deterministic calls during prerender are build errors, and a seeded
 * PRNG also means every visitor sees the identical scene.
 *
 * Concept: three "strands" are three alternatives travelling down a long
 * corridor. Each chapter evaluates them with a different part of the real
 * Decision Twin model (see content.ts). Loose "noise" particles condense into
 * each chapter's structure on the GPU as the camera approaches it.
 *
 * Nothing here encodes data. All counts and positions are purely structural.
 */

export type Quality = "high" | "medium" | "low";
export type V3 = readonly [number, number, number];

export const CHAPTER_COUNT = 7;
export const CHAPTER_SPACING = 26;
export const zOf = (k: number): number => -k * CHAPTER_SPACING;

const TAU = Math.PI * 2;

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function smooth(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/* ------------------------------------------------------------------ */
/* Strands (the three alternatives)                                    */
/* ------------------------------------------------------------------ */

const STRAND_RADIUS = 3.0;
const Z_FORK = zOf(2);
const Z_CONVERGE = zOf(6);

/** 0..1 position of z along the strand corridor. */
export function strandU(z: number): number {
  return (Z_FORK - z) / (Z_FORK - Z_CONVERGE);
}

/** How far the "simulated scenario" ghost has peeled away from the baseline at u. */
export function simBump(u: number): number {
  return smooth(0.6, 0.68, u) * (1 - smooth(0.78, 0.86, u));
}

export function strandPoint(j: number, z: number, sim = 0): V3 {
  const u = strandU(z);
  const env = smooth(0, 0.1, u) * (1 - smooth(0.86, 1.0, u));
  const phi = (j * TAU) / 3 + u * 10.5 + 0.5 * sim;
  const r = (STRAND_RADIUS + 0.35 * Math.sin(u * 14 + j * 2)) * env * (1 + 0.38 * sim);
  return [Math.cos(phi) * r, Math.sin(phi) * r * 0.78, z];
}

/* ------------------------------------------------------------------ */
/* Camera path                                                         */
/* ------------------------------------------------------------------ */

// A wide sway keeps the camera off the strands' axis, so the three alternatives
// are seen side-on as a helix rather than end-on as concentric rings.
const SWAY_X = [0, -4.8, 4.8, -4.8, 4.8, -4.2, 0];
const SWAY_Y = [0.4, 1.4, -1.0, 1.2, -0.8, 1.0, 0];

// Distance in front of each chapter. Chapters 2 and 3 (alternatives, evidence) sit closer so the
// strands and nodes read at a useful size.
const CAMERA_DISTANCE = [13, 13, 10.5, 10.5, 12.5, 13, 13];

export const CAMERA_POSITIONS: V3[] = Array.from({ length: CHAPTER_COUNT }, (_, k) => [
  SWAY_X[k],
  SWAY_Y[k],
  zOf(k) + CAMERA_DISTANCE[k],
]);
export const CAMERA_TARGETS: V3[] = Array.from({ length: CHAPTER_COUNT }, (_, k) => [0, 0, zOf(k) - 3]);

/* ------------------------------------------------------------------ */
/* Buffers                                                             */
/* ------------------------------------------------------------------ */

export interface PointData {
  count: number;
  chaos: Float32Array;
  order: Float32Array;
  stage: Float32Array;
  kind: Float32Array;
  tone: Float32Array;
  size: Float32Array;
  seed: Float32Array;
}

export interface LineData {
  count: number;
  position: Float32Array;
  t: Float32Array;
  len: Float32Array;
  start: Float32Array;
  span: Float32Array;
  tone: Float32Array;
  dash: Float32Array;
  intensity: Float32Array;
}

export interface DescentGeometry {
  points: PointData;
  lines: LineData;
}

/** kind: 0 soft disc, 1 ring, 2 broken ring, 3 bright core, 4 ripple. tone: 0 neutral, 1 purple, 2 orange. */
const K_DISC = 0;
const K_RING = 1;
const K_BROKEN = 2;
const K_CORE = 3;
const K_RIPPLE = 4;

export function buildDescentGeometry(quality: Quality): DescentGeometry {
  const d = quality === "high" ? 1 : quality === "medium" ? 0.62 : 0.36;
  const n = (count: number) => Math.max(1, Math.round(count * d));
  const rng = mulberry32(0x5eed1e5);
  const rr = (a: number, b: number) => a + (b - a) * rng();

  /* ---------------- points ---------------- */
  const P = {
    chaos: [] as number[],
    order: [] as number[],
    stage: [] as number[],
    kind: [] as number[],
    tone: [] as number[],
    size: [] as number[],
    seed: [] as number[],
  };

  const addPoint = (
    stage: number,
    pos: V3,
    kind: number,
    tone: number,
    size: number,
    chaos?: V3,
    pinned = false
  ) => {
    let c: V3;
    if (chaos) {
      c = chaos;
    } else if (stage === 0) {
      c = pos;
    } else {
      // Loose noise hangs around the *previous* chapter, then streams forward.
      const cz = zOf(stage - 1) - 4;
      c = [rr(-11, 11), rr(-7, 7), cz + rr(-10, 10)];
    }
    P.chaos.push(c[0], c[1], c[2]);
    P.order.push(pos[0], pos[1], pos[2]);
    P.stage.push(stage);
    P.kind.push(kind);
    P.tone.push(tone);
    P.size.push(size);
    P.seed.push(pinned ? -1 : rng());
  };

  /* ---------------- lines ---------------- */
  const L = {
    position: [] as number[],
    t: [] as number[],
    len: [] as number[],
    start: [] as number[],
    span: [] as number[],
    tone: [] as number[],
    dash: [] as number[],
    intensity: [] as number[],
  };

  const addStrip = (
    pts: V3[],
    o: { start: number; span: number; tone: number; dash?: number; intensity?: number }
  ) => {
    if (pts.length < 2) return;
    const cum: number[] = [0];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
    }
    const total = cum[cum.length - 1] || 1;
    const push = (p: V3, i: number) => {
      L.position.push(p[0], p[1], p[2]);
      L.t.push(cum[i] / total);
      L.len.push(cum[i]);
      L.start.push(o.start);
      L.span.push(o.span);
      L.tone.push(o.tone);
      L.dash.push(o.dash ?? 0);
      L.intensity.push(o.intensity ?? 1);
    };
    for (let i = 1; i < pts.length; i++) {
      push(pts[i - 1], i - 1);
      push(pts[i], i);
    }
  };

  const lerp3 = (a: V3, b: V3, steps: number): V3[] =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] as V3;
    });

  const circle = (cx: number, cy: number, cz: number, r: number, seg = 64): V3[] =>
    Array.from({ length: seg + 1 }, (_, i) => {
      const a = (i / seg) * TAU;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz] as V3;
    });

  /* ================= STAGE 0 — the question, in noise ================= */
  // Ambient dust along the whole corridor.
  const dustCount = n(6200);
  for (let i = 0; i < dustCount; i++) {
    addPoint(
      0,
      [rr(-16, 16), rr(-10, 10), rr(zOf(6) - 30, 8)],
      K_DISC,
      rng() < 0.18 ? 1 : 0,
      rr(0.035, 0.1)
    );
  }
  // Dense hero cloud around the question.
  const cloud = n(560);
  for (let i = 0; i < cloud; i++) {
    const r = 1.3 + Math.pow(rng(), 1.5) * 4.6;
    const a = rng() * TAU;
    const b = Math.acos(rr(-1, 1));
    addPoint(
      0,
      [r * Math.sin(b) * Math.cos(a), r * Math.cos(b) * 0.8, r * Math.sin(b) * Math.sin(a)],
      K_DISC,
      rng() < 0.3 ? 1 : 0,
      rr(0.04, 0.11)
    );
  }
  // The question itself: a bright core inside a soft halo.
  const origin: V3 = [0, 0, 0];
  addPoint(0, origin, K_DISC, 1, 15, origin, true); // wide glow
  addPoint(0, origin, K_DISC, 1, 6.5, origin, true); // inner glow
  addPoint(0, origin, K_CORE, 0, 1.7, origin, true); // white-hot core
  addPoint(0, origin, K_RING, 1, 3.4, origin, true);
  addPoint(0, origin, K_RING, 0, 6.2, origin, true);

  /* ================= STAGE 1 — objectives & constraints ================= */
  const Z1 = zOf(1);
  const FW = 3.2;
  const FH = 2.25;
  const corners: V3[] = [
    [-FW, -FH, Z1],
    [FW, -FH, Z1],
    [FW, FH, Z1],
    [-FW, FH, Z1],
  ];
  // The decision path (axis) from the question through every chapter to the fork.
  addStrip(lerp3([0, 0, 0], [0, 0, Z_FORK], 44), { start: 0, span: 2.0, tone: 0, intensity: 0.75 });
  for (let i = 0; i < n(120); i++) {
    addPoint(1, [rr(-0.05, 0.05), rr(-0.05, 0.05), rr(Z_FORK, -2)], K_DISC, 0, 0.05);
  }
  // Hard constraints: solid top and bottom edges.
  addStrip(lerp3(corners[3], corners[2], 24), { start: 0.15, span: 0.85, tone: 1, intensity: 1 });
  addStrip(lerp3(corners[0], corners[1], 24), { start: 0.15, span: 0.85, tone: 1, intensity: 1 });
  // Soft constraints: dashed side edges.
  addStrip(lerp3(corners[0], corners[3], 24), { start: 0.2, span: 0.85, tone: 0, dash: 1, intensity: 0.9 });
  addStrip(lerp3(corners[1], corners[2], 24), { start: 0.2, span: 0.85, tone: 0, dash: 1, intensity: 0.9 });
  for (let i = 0; i < n(64); i++) {
    const x = rr(-FW, FW);
    addPoint(1, [x, FH, Z1], K_CORE, 1, 0.09);
    addPoint(1, [rr(-FW, FW), -FH, Z1], K_CORE, 1, 0.09);
  }
  for (let i = 0; i < n(26); i++) {
    addPoint(1, [-FW, rr(-FH, FH), Z1], K_DISC, 0, 0.09);
    addPoint(1, [FW, rr(-FH, FH), Z1], K_DISC, 0, 0.09);
  }
  corners.forEach((c) => addPoint(1, c, K_CORE, 2, 0.24));
  addPoint(1, [0, 0, Z1], K_RING, 1, 0.55);
  // Objective gates: concentric rings funnelling toward the fork.
  const gateRadii = [2.5, 2.05, 1.6, 1.15];
  gateRadii.forEach((r, i) => {
    const z = Z1 - 6 - i * 5;
    addStrip(circle(0, 0, z, r), { start: 0.4 + i * 0.16, span: 0.6, tone: 1, intensity: 0.6 });
    for (let k = 0; k < n(28); k++) {
      const a = rng() * TAU;
      addPoint(1, [Math.cos(a) * r, Math.sin(a) * r, z], K_DISC, 0, 0.06);
    }
  });

  /* ================= STAGE 2 — alternatives & criteria ================= */
  addPoint(2, [0, 0, Z_FORK], K_CORE, 1, 0.42);
  addPoint(2, [0, 0, Z_FORK], K_DISC, 1, 3.4);
  addPoint(2, [0, 0, Z_FORK], K_RING, 0, 1.3);
  // Criteria: rings every strand must pass through.
  [-60, -64, -68, -72].forEach((z, i) => {
    addStrip(circle(0, 0, z, 3.55), { start: 1.3 + i * 0.12, span: 0.6, tone: 0, intensity: 0.7 });
    for (let k = 0; k < n(46); k++) {
      const a = rng() * TAU;
      addPoint(2, [Math.cos(a) * 3.55, Math.sin(a) * 3.55 * 0.97, z], K_DISC, 0, 0.08);
    }
  });
  // The strands themselves (baseline), drawn progressively ahead of the camera.
  const STRAND_TONES = [1, 0, 1];
  for (let j = 0; j < 3; j++) {
    const pts: V3[] = [];
    const steps = 170;
    for (let i = 0; i <= steps; i++) {
      pts.push(strandPoint(j, Z_FORK + (Z_CONVERGE - Z_FORK) * (i / steps)));
    }
    addStrip(pts, { start: 1.3, span: 4.6, tone: STRAND_TONES[j], intensity: 1.8 });
  }
  // Strand body: glowing particles along each strand, grouped by the chapter that reveals them.
  for (let stage = 2; stage <= 6; stage++) {
    const zHi = Math.min(Z_FORK, zOf(stage) + 13);
    const zLo = Math.max(Z_CONVERGE - 4, zOf(stage) - 13);
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < n(stage === 2 ? 150 : 300); i++) {
        const z = rr(zLo, zHi);
        const s = strandPoint(j, z);
        addPoint(
          stage,
          [s[0] + rr(-0.12, 0.12), s[1] + rr(-0.12, 0.12), z],
          K_DISC,
          STRAND_TONES[j],
          rr(0.05, 0.11)
        );
      }
      // Bright beads along the strand give each alternative a readable, beaded spine.
      for (let i = 0; i < n(34); i++) {
        const z = rr(zLo, zHi);
        const s = strandPoint(j, z);
        addPoint(stage, [s[0], s[1], z], K_CORE, 0, 0.065);
      }
    }
  }

  /* ================= STAGE 3 — evidence & assumptions ================= */
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < n(32); i++) {
      const z = rr(-94, -64);
      const s = strandPoint(j, z);
      const pos: V3 = [s[0] + rr(-0.25, 0.25), s[1] + rr(-0.25, 0.25), z];
      const roll = rng();
      if (roll < 0.45) addPoint(3, pos, K_CORE, 0, 0.26); // verified
      else if (roll < 0.8) addPoint(3, pos, K_RING, 0, 0.46); // unverified
      else addPoint(3, pos, K_BROKEN, 2, 0.5); // challenged
    }
  }

  /* ================= STAGE 4 — risk & red team ================= */
  const Z4 = zOf(4);
  for (let i = 0; i < 9; i++) {
    const j = i % 3;
    const z = Z4 + rr(-8, 8);
    const target = strandPoint(j, z);
    const a = rng() * TAU;
    const dir: V3 = [Math.cos(a), Math.sin(a), rr(-0.4, 0.4)];
    const dl = Math.hypot(dir[0], dir[1], dir[2]);
    const dist = rr(7, 10);
    const origin: V3 = [
      target[0] + (dir[0] / dl) * dist,
      target[1] + (dir[1] / dl) * dist,
      target[2] + (dir[2] / dl) * dist,
    ];
    addStrip(lerp3(origin, target, 28), {
      start: 3.0 + (i % 3) * 0.18,
      span: 0.6,
      tone: 2,
      intensity: 1,
    });
    addPoint(4, target, K_RIPPLE, 2, 1.15);
    addPoint(4, target, K_CORE, 2, 0.17);
    // Mitigation: a small arc guarding some of the impact points.
    if (i % 2 === 0) {
      const arc: V3[] = [];
      for (let k = 0; k <= 18; k++) {
        const aa = a - 1.15 + (2.3 * k) / 18;
        arc.push([target[0] + Math.cos(aa) * 0.62, target[1] + Math.sin(aa) * 0.62, target[2]]);
      }
      addStrip(arc, { start: 3.5, span: 0.5, tone: 1, intensity: 1 });
      for (let k = 0; k < n(8); k++) {
        const aa = a - 1.15 + 2.3 * rng();
        addPoint(4, [target[0] + Math.cos(aa) * 0.62, target[1] + Math.sin(aa) * 0.62, target[2]], K_DISC, 1, 0.06);
      }
    }
  }

  /* ================= STAGE 5 — simulation ================= */
  for (let j = 0; j < 3; j++) {
    const pts: V3[] = [];
    const steps = 90;
    const zA = Z_FORK - 104 * 0.58;
    const zB = Z_FORK - 104 * 0.89;
    for (let i = 0; i <= steps; i++) {
      const z = zA + (zB - zA) * (i / steps);
      pts.push(strandPoint(j, z, simBump(strandU(z))));
    }
    addStrip(pts, { start: 4.1, span: 0.9, tone: 2, dash: 1, intensity: 1.3 });
    for (let i = 0; i < n(170); i++) {
      const z = rr(zB, zA);
      const s = strandPoint(j, z, simBump(strandU(z)));
      addPoint(5, [s[0] + rr(-0.1, 0.1), s[1] + rr(-0.1, 0.1), z], K_DISC, 2, rr(0.05, 0.09));
    }
    const mid = (zA + zB) / 2;
    addPoint(5, strandPoint(j, mid, simBump(strandU(mid))), K_RING, 2, 0.34);
  }

  /* ================= STAGE 6 — outcome & memory ================= */
  const Z6 = zOf(6);
  addStrip(lerp3([0, 0, Z6 + 4], [0, 0, Z6 - 22], 50), { start: 5.0, span: 1.0, tone: 0, intensity: 1.6 });
  addStrip(lerp3([0, 0, Z6 + 4], [0, 0, Z6 - 22], 50), { start: 5.0, span: 1.0, tone: 1, intensity: 0.5 });
  for (let i = 0; i < n(950); i++) {
    const rad = Math.pow(rng(), 2) * 0.24;
    const a = rng() * TAU;
    addPoint(6, [Math.cos(a) * rad, Math.sin(a) * rad, rr(Z6 + 4, Z6 - 22)], K_DISC, rng() < 0.5 ? 0 : 1, rr(0.05, 0.11));
  }
  // The decision resolves: a bright convergence with a long, luminous beam.
  addPoint(6, [0, 0, Z6], K_DISC, 1, 12, [0, 0, Z6 + 8]);
  addPoint(6, [0, 0, Z6], K_DISC, 0, 4.2, [0, 0, Z6 + 8]);
  addPoint(6, [0, 0, Z6], K_CORE, 0, 1.1, [0, 0, Z6 + 8]);
  // Expected (dashed) vs actual (solid): they leave the beam together and drift apart.
  const expected: V3[] = [];
  const actual: V3[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const z = Z6 - 6 - t * 20;
    const split = smooth(0, 0.25, t);
    expected.push([-0.55 * split, 0, z]);
    actual.push([0.55 * split, 0.45 * smooth(0.5, 1, t), z]);
  }
  addStrip(expected, { start: 5.3, span: 0.7, tone: 1, dash: 1, intensity: 0.95 });
  addStrip(actual, { start: 5.3, span: 0.7, tone: 2, intensity: 1 });
  for (let i = 0; i < n(20); i++) {
    const t = rng();
    const e = expected[Math.round(t * 40)];
    const a = actual[Math.round(t * 40)];
    addPoint(6, e, K_DISC, 1, 0.07);
    addPoint(6, a, K_DISC, 2, 0.07);
  }
  // Memory: a ring around the beam, plus history ticks along it.
  addStrip(circle(0, 0, Z6 - 10, 3.1), { start: 5.2, span: 0.5, tone: 1, intensity: 0.85 });
  addStrip(circle(0, 0, Z6 - 10, 3.9), { start: 5.3, span: 0.5, tone: 0, intensity: 0.3 });
  for (let i = 0; i < n(90); i++) {
    const a = rng() * TAU;
    addPoint(6, [Math.cos(a) * 3.1, Math.sin(a) * 3.1, Z6 - 10], K_DISC, 2, rr(0.05, 0.1));
  }
  for (let i = 0; i < 14; i++) {
    const z = Z6 + 2 - i * 1.7;
    addStrip(lerp3([0.28, 0, z], [0.55, 0, z], 2), { start: 5.2, span: 0.6, tone: 0, intensity: 0.8 });
    addPoint(6, [0.28, 0, z], K_CORE, 0, 0.12);
  }

  const points: PointData = {
    count: P.stage.length,
    chaos: new Float32Array(P.chaos),
    order: new Float32Array(P.order),
    stage: new Float32Array(P.stage),
    kind: new Float32Array(P.kind),
    tone: new Float32Array(P.tone),
    size: new Float32Array(P.size),
    seed: new Float32Array(P.seed),
  };
  const lines: LineData = {
    count: L.t.length,
    position: new Float32Array(L.position),
    t: new Float32Array(L.t),
    len: new Float32Array(L.len),
    start: new Float32Array(L.start),
    span: new Float32Array(L.span),
    tone: new Float32Array(L.tone),
    dash: new Float32Array(L.dash),
    intensity: new Float32Array(L.intensity),
  };
  return { points, lines };
}

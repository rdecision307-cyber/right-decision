/**
 * RIGHT DECISION — "The Decision Descent"
 * Scene engine (raw three.js; no new dependencies).
 *
 * One persistent canvas. One Points draw call + one LineSegments draw call.
 * Scroll drives a continuous "chapter coordinate" c (0..6). The camera flies
 * along a spline, and every particle morphs from drifting noise into its
 * chapter's structure on the GPU as c approaches its stage.
 */

import * as THREE from "three";
import {
  buildDescentGeometry,
  CAMERA_POSITIONS,
  CAMERA_TARGETS,
  CHAPTER_COUNT,
  smooth,
  type Quality,
} from "./geometry";
import { STRUCTURE_SIDES } from "./content";

export type DescentTheme = "dark" | "light";

export interface DescentEngineOptions {
  container: HTMLElement;
  theme: DescentTheme;
  rtl: boolean;
  /** Called every rendered frame with the smoothed chapter coordinate. */
  onFrame: (c: number) => void;
  /** Called when WebGL cannot continue (context lost, etc.). */
  onFatal: (reason: string) => void;
}

export interface DescentEngine {
  /** Set the target chapter coordinate (0..6). The engine smooths toward it. */
  setTarget: (c: number) => void;
  setTheme: (theme: DescentTheme) => void;
  setRtl: (rtl: boolean) => void;
  /** Start/stop rendering (e.g. when off-screen or the tab is hidden). */
  setActive: (active: boolean) => void;
  dispose: () => void;
}

const PALETTE = {
  dark: {
    a: new THREE.Color("#9a82ff"), // purple
    b: new THREE.Color("#ff8d54"), // orange
    c: new THREE.Color("#d6dcf7"), // ice
  },
  light: {
    a: new THREE.Color("#5a3fd1"),
    b: new THREE.Color("#e0541a"),
    c: new THREE.Color("#1d2347"),
  },
};

const POINT_VERT = /* glsl */ `
uniform float uC;
uniform float uTime;
uniform float uScale;
uniform float uPixelRatio;
uniform vec3 uRayO;
uniform vec3 uRayD;
uniform float uPointer;

attribute vec3 aOrder;
attribute float aStage;
attribute float aKind;
attribute float aTone;
attribute float aSize;
attribute float aSeed;

varying float vKind;
varying float vTone;
varying float vAlpha;
varying float vSeed;
varying float vSize;

float sm(float a, float b, float x) {
  float t = clamp((x - a) / (b - a), 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

void main() {
  vec3 chaos = position;
  float t = uTime;
  // aSeed < 0 marks a pinned point (the question's core): it must not drift.
  float live = step(0.0, aSeed);
  vec3 drift = vec3(
    sin(t * 0.21 + aSeed * 40.0),
    cos(t * 0.17 + aSeed * 23.0),
    sin(t * 0.13 + aSeed * 31.0)
  ) * 0.55 * live;

  // Noise condenses into structure as the camera approaches this stage.
  float e = aStage < 0.5 ? 0.0 : sm(aStage - 1.15 + aSeed * 0.4, aStage - 0.35 + aSeed * 0.4, uC);
  vec3 pos = mix(chaos + drift, aOrder, e);

  float transit = sin(e * 3.14159265);
  pos += vec3(sin(aSeed * 20.0 + t * 0.6), cos(aSeed * 17.0 + t * 0.5), 0.0) * transit * 1.6;
  pos += vec3(sin(t * 0.8 + aSeed * 50.0), cos(t * 0.7 + aSeed * 37.0), sin(t * 0.6 + aSeed * 29.0)) * 0.035 * e;

  // Loose particles are gently pushed away from the pointer ray.
  vec3 toP = pos - uRayO;
  vec3 closest = uRayO + uRayD * dot(toP, uRayD);
  vec3 away = pos - closest;
  float influence = (1.0 - e) * (1.0 - smoothstep(0.0, 2.6, length(away))) * uPointer;
  pos += normalize(away + vec3(0.0001)) * influence * 0.9;

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;

  float dist = max(-mv.z, 0.5);
  float size = aSize * (1.0 + 0.22 * sin(t * 1.7 + aSeed * 60.0));
  gl_PointSize = clamp(size * uScale / dist, 1.0, 420.0 * uPixelRatio);

  float fog = exp(-max(dist - 8.0, 0.0) * 0.026);
  float near = smoothstep(0.8, 3.2, dist);
  vAlpha = fog * near * mix(0.5, 1.0, e);
  vKind = aKind;
  vTone = aTone;
  vSeed = aSeed;
  vSize = aSize;
}
`;

const POINT_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uColA;
uniform vec3 uColB;
uniform vec3 uColC;
uniform float uLight;

varying float vKind;
varying float vTone;
varying float vAlpha;
varying float vSeed;
varying float vSize;

void main() {
  vec2 p = gl_PointCoord - 0.5;
  float r = length(p) * 2.0;
  if (r > 1.0) discard;
  float a = 0.0;

  if (vKind < 0.5) {
    a = pow(1.0 - smoothstep(0.0, 1.0, r), 2.2);
  } else if (vKind < 1.5) {
    a = (1.0 - smoothstep(0.0, 0.13, abs(r - 0.62))) + 0.1 * (1.0 - smoothstep(0.0, 0.6, r));
  } else if (vKind < 2.5) {
    float ang = atan(p.y, p.x);
    float gap = step(0.3, sin(ang * 3.0 + uTime * 0.8 + vSeed * 10.0));
    float ring = 1.0 - smoothstep(0.0, 0.15, abs(r - 0.62));
    a = ring * gap * (0.7 + 0.3 * sin(uTime * 6.0 + vSeed * 30.0)) + 0.14 * pow(1.0 - r, 2.0);
  } else if (vKind < 3.5) {
    float core = 1.0 - smoothstep(0.18, 0.32, r);
    float halo = pow(1.0 - smoothstep(0.0, 1.0, r), 3.0) * 0.55;
    a = core + halo;
  } else {
    float ph = fract(uTime * 0.45 + vSeed * 7.0);
    float rr = 0.15 + ph * 0.8;
    a = (1.0 - smoothstep(0.0, 0.1, abs(r - rr))) * (1.0 - ph) + pow(1.0 - r, 3.0) * 0.25;
  }

  vec3 col = vTone < 0.5 ? uColC : (vTone < 1.5 ? uColA : uColB);
  // On a light page, big soft glows would read as heavy ink blots: tame them.
  float tame = mix(1.0, 0.28, smoothstep(1.2, 8.0, vSize) * uLight);
  float k = mix(1.0, 1.35, uLight) * tame;
  gl_FragColor = vec4(col, clamp(a * vAlpha * k, 0.0, 1.0));
}
`;

const LINE_VERT = /* glsl */ `
uniform float uC;
attribute float aT;
attribute float aLen;
attribute float aStart;
attribute float aSpan;
attribute float aTone;
attribute float aDash;
attribute float aI;

varying float vT;
varying float vLen;
varying float vReveal;
varying float vTone;
varying float vDash;
varying float vI;
varying float vFog;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = max(-mv.z, 0.5);
  vT = aT;
  vLen = aLen;
  vReveal = (uC - aStart) / aSpan;
  vTone = aTone;
  vDash = aDash;
  vI = aI;
  vFog = exp(-max(dist - 8.0, 0.0) * 0.022) * smoothstep(0.6, 2.5, dist);
}
`;

const LINE_FRAG = /* glsl */ `
uniform vec3 uColA;
uniform vec3 uColB;
uniform vec3 uColC;
uniform float uLight;

varying float vT;
varying float vLen;
varying float vReveal;
varying float vTone;
varying float vDash;
varying float vI;
varying float vFog;

void main() {
  if (vT > vReveal) discard;
  float head = 1.0 + 2.4 * (1.0 - smoothstep(0.0, 0.08, vReveal - vT)) * step(vReveal, 1.0);
  float dash = vDash > 0.5 ? step(0.5, fract(vLen * 1.6)) : 1.0;
  vec3 col = vTone < 0.5 ? uColC : (vTone < 1.5 ? uColA : uColB);
  float k = mix(0.85, 1.0, uLight);
  float alpha = clamp(0.95 * vI * vFog * dash * head * k, 0.0, 1.0);
  gl_FragColor = vec4(col, alpha);
}
`;

function pickQuality(width: number): Quality {
  const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 4 : 4;
  if (width < 700 || cores <= 4) return "low";
  if (width < 1100 || cores <= 6) return "medium";
  return "high";
}

export function createDescentEngine(opts: DescentEngineOptions): DescentEngine | null {
  const { container } = opts;
  let rtl = opts.rtl;

  let renderer: THREE.WebGLRenderer;
  const quality = pickQuality(container.clientWidth || window.innerWidth);
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: quality !== "low",
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }

  const maxDpr = quality === "low" ? 1.5 : 2;
  let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  container.replaceChildren(canvas);

  const onContextLost = (e: Event) => {
    e.preventDefault();
    opts.onFatal("context-lost");
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 420);

  /* ---------- geometry ---------- */
  const g = buildDescentGeometry(quality);

  const pointGeo = new THREE.BufferGeometry();
  pointGeo.setAttribute("position", new THREE.BufferAttribute(g.points.chaos, 3));
  pointGeo.setAttribute("aOrder", new THREE.BufferAttribute(g.points.order, 3));
  pointGeo.setAttribute("aStage", new THREE.BufferAttribute(g.points.stage, 1));
  pointGeo.setAttribute("aKind", new THREE.BufferAttribute(g.points.kind, 1));
  pointGeo.setAttribute("aTone", new THREE.BufferAttribute(g.points.tone, 1));
  pointGeo.setAttribute("aSize", new THREE.BufferAttribute(g.points.size, 1));
  pointGeo.setAttribute("aSeed", new THREE.BufferAttribute(g.points.seed, 1));
  // Positions are animated on the GPU, so CPU bounds are meaningless.
  pointGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -80), 400);

  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute("position", new THREE.BufferAttribute(g.lines.position, 3));
  lineGeo.setAttribute("aT", new THREE.BufferAttribute(g.lines.t, 1));
  lineGeo.setAttribute("aLen", new THREE.BufferAttribute(g.lines.len, 1));
  lineGeo.setAttribute("aStart", new THREE.BufferAttribute(g.lines.start, 1));
  lineGeo.setAttribute("aSpan", new THREE.BufferAttribute(g.lines.span, 1));
  lineGeo.setAttribute("aTone", new THREE.BufferAttribute(g.lines.tone, 1));
  lineGeo.setAttribute("aDash", new THREE.BufferAttribute(g.lines.dash, 1));
  lineGeo.setAttribute("aI", new THREE.BufferAttribute(g.lines.intensity, 1));
  lineGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -80), 400);

  const uniforms = {
    uC: { value: 0 },
    uTime: { value: 0 },
    uScale: { value: 600 },
    uPixelRatio: { value: dpr },
    uRayO: { value: new THREE.Vector3() },
    uRayD: { value: new THREE.Vector3(0, 0, -1) },
    uPointer: { value: 0 },
    uColA: { value: PALETTE[opts.theme].a.clone() },
    uColB: { value: PALETTE[opts.theme].b.clone() },
    uColC: { value: PALETTE[opts.theme].c.clone() },
    uLight: { value: opts.theme === "light" ? 1 : 0 },
  };

  const blendFor = (t: DescentTheme) => (t === "dark" ? THREE.AdditiveBlending : THREE.NormalBlending);

  const pointMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: POINT_VERT,
    fragmentShader: POINT_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: blendFor(opts.theme),
  });
  const lineMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: LINE_VERT,
    fragmentShader: LINE_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: blendFor(opts.theme),
  });

  const lines = new THREE.LineSegments(lineGeo, lineMat);
  const points = new THREE.Points(pointGeo, pointMat);
  lines.frustumCulled = false;
  points.frustumCulled = false;
  scene.add(lines);
  scene.add(points);

  /* ---------- camera path ---------- */
  const posCurve = new THREE.CatmullRomCurve3(
    CAMERA_POSITIONS.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
    false,
    "catmullrom",
    0.5
  );
  const tgtCurve = new THREE.CatmullRomCurve3(
    CAMERA_TARGETS.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
    false,
    "catmullrom",
    0.5
  );

  /* ---------- state ---------- */
  let width = 1;
  let height = 1;
  let cTarget = 0;
  let cCurrent = 0;
  let time = 0;
  let active = false;
  let raf = 0;
  let last = 0;
  let disposed = false;
  let slowMs = 0;
  let warm = 0;

  const pointerTarget = new THREE.Vector2(0, 0);
  const pointer = new THREE.Vector2(0, 0);
  let pointerIn = 0;
  let pointerInTarget = 0;
  const raycaster = new THREE.Raycaster();
  const tmpPos = new THREE.Vector3();
  const tmpTgt = new THREE.Vector3();

  const finePointer =
    typeof window.matchMedia === "function" && window.matchMedia("(pointer: fine)").matches;

  const onPointerMove = (e: PointerEvent) => {
    if (!finePointer) return;
    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    pointerTarget.set(nx, ny);
    pointerInTarget = nx >= -1 && nx <= 1 && ny >= -1 && ny <= 1 ? 1 : 0;
  };
  const onPointerLeave = () => {
    pointerInTarget = 0;
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onPointerLeave);

  const resize = () => {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    width = w;
    height = h;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    uniforms.uPixelRatio.value = dpr;
    uniforms.uScale.value = (h * dpr) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const applyView = (c: number) => {
    // Where the 3D structure sits on screen: opposite the text, mirrored for RTL.
    const k = Math.min(CHAPTER_COUNT - 2, Math.max(0, Math.floor(c)));
    const f = c - k;
    const a = STRUCTURE_SIDES[k];
    const b = STRUCTURE_SIDES[k + 1];
    const side = c >= CHAPTER_COUNT - 1 ? STRUCTURE_SIDES[CHAPTER_COUNT - 1] : a + (b - a) * smooth(0.3, 0.7, f);
    const wide = width >= 900;
    const shiftX = wide ? side * (rtl ? -1 : 1) * width * 0.2 : 0;
    const shiftY = wide ? 0 : height * 0.17;
    // setViewOffset(fullW, fullH, x, y, w, h): a negative x slides the scene to the right.
    camera.setViewOffset(width, height, -shiftX, shiftY, width, height);
  };

  const frame = (now: number) => {
    if (disposed || !active) return;
    raf = requestAnimationFrame(frame);
    const dtMs = last ? now - last : 16.7;
    last = now;
    const dt = Math.min(0.05, dtMs / 1000);
    time += dt;

    // Adaptive resolution: if frames are consistently slow, step the pixel ratio down.
    warm += dt;
    if (warm > 2) {
      slowMs = slowMs * 0.95 + dtMs * 0.05;
      if (slowMs > 26 && dpr > 1) {
        dpr = Math.max(1, dpr * 0.85);
        slowMs = 16;
        resize();
      }
    }

    cCurrent += (cTarget - cCurrent) * (1 - Math.exp(-dt * 6));
    if (Math.abs(cTarget - cCurrent) < 0.0004) cCurrent = cTarget;
    const c = Math.min(CHAPTER_COUNT - 1, Math.max(0, cCurrent));

    pointer.lerp(pointerTarget, 1 - Math.exp(-dt * 5));
    pointerIn += (pointerInTarget - pointerIn) * (1 - Math.exp(-dt * 4));

    const t = c / (CHAPTER_COUNT - 1);
    posCurve.getPoint(t, tmpPos);
    tgtCurve.getPoint(t, tmpTgt);
    tmpPos.x += pointer.x * 0.55;
    tmpPos.y += pointer.y * 0.32;
    camera.position.copy(tmpPos);
    const roll = 0.035 * Math.sin(c * 1.3);
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(tmpTgt);
    applyView(c);
    camera.updateMatrixWorld();

    raycaster.setFromCamera(pointer, camera);
    uniforms.uRayO.value.copy(raycaster.ray.origin);
    uniforms.uRayD.value.copy(raycaster.ray.direction);
    uniforms.uPointer.value = pointerIn;
    uniforms.uC.value = c;
    uniforms.uTime.value = time;

    renderer.render(scene, camera);
    opts.onFrame(c);
  };

  return {
    setTarget: (c) => {
      cTarget = Math.min(CHAPTER_COUNT - 1, Math.max(0, c));
    },
    setTheme: (theme) => {
      const p = PALETTE[theme];
      uniforms.uColA.value.copy(p.a);
      uniforms.uColB.value.copy(p.b);
      uniforms.uColC.value.copy(p.c);
      uniforms.uLight.value = theme === "light" ? 1 : 0;
      pointMat.blending = blendFor(theme);
      lineMat.blending = blendFor(theme);
      pointMat.needsUpdate = true;
      lineMat.needsUpdate = true;
    },
    setRtl: (next) => {
      rtl = next;
    },
    setActive: (next) => {
      if (disposed || next === active) return;
      active = next;
      cancelAnimationFrame(raf);
      if (active) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    },
    dispose: () => {
      disposed = true;
      active = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      pointGeo.dispose();
      lineGeo.dispose();
      pointMat.dispose();
      lineMat.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

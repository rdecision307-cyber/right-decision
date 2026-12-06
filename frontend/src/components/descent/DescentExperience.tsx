"use client";

/**
 * RIGHT DECISION — "The Decision Descent"
 *
 * Progressive enhancement:
 *   boot       server render + first client render (hero only; no layout jump)
 *   cinematic  WebGL scene driven by scroll (sticky stage inside a tall track)
 *   static     responsive, fully readable stacked layout with SVG glyphs
 *              (no WebGL, prefers-reduced-motion, or the visitor's choice)
 *
 * The same chapter DOM is used in every mode.
 */

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTheme } from "../ThemeProvider";
import { ChapterGlyph } from "./ChapterGlyph";
import {
  CHAPTER_COUNT,
  CHAPTERS,
  HERO,
  STRUCTURE_SIDES,
  UI,
  type Language,
  type LegendKey,
} from "./content";
import type { DescentEngine } from "./engine";
import "./descent.css";

type Mode = "boot" | "cinematic" | "static";

/* ------------------------------------------------------------------ */
/* Capability / mode store (external to React so SSR stays "boot")     */
/* ------------------------------------------------------------------ */

const listeners = new Set<() => void>();
let userStatic = false;
let webglBroken = false;
let webglSupport: boolean | null = null;

const notify = () => listeners.forEach((l) => l());

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") || canvas.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function canRunCinematic(): boolean {
  if (webglBroken) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (webglSupport === null) webglSupport = detectWebGL();
  return webglSupport;
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => {
    listeners.delete(callback);
    mq.removeEventListener("change", callback);
  };
}

const getMode = (): Mode => (userStatic || !canRunCinematic() ? "static" : "cinematic");
const getServerMode = (): Mode => "boot";
const getCapability = (): boolean => canRunCinematic();
const getServerCapability = (): boolean => false;

function setUserStatic(next: boolean) {
  userStatic = next;
  notify();
}
function markWebglBroken() {
  webglBroken = true;
  notify();
}

/* ------------------------------------------------------------------ */

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

function LegendGlyph({ k }: { k: LegendKey }) {
  return <i className={`rd-key rd-key-${k}`} aria-hidden="true" />;
}

interface DescentExperienceProps {
  language: Language;
}

export function DescentExperience({ language }: DescentExperienceProps) {
  const isAr = language === "ar";
  const theme = useTheme();
  const mode = useSyncExternalStore(subscribe, getMode, getServerMode);
  const canCinematic = useSyncExternalStore(subscribe, getCapability, getServerCapability);
  const [active, setActive] = useState(0);

  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const chapterRefs = useRef<(HTMLElement | null)[]>([]);
  const engineRef = useRef<DescentEngine | null>(null);
  const themeRef = useRef(theme);
  const rtlRef = useRef(isAr);
  const activeRef = useRef(0);

  useEffect(() => {
    themeRef.current = theme;
    engineRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    rtlRef.current = isAr;
    engineRef.current?.setRtl(isAr);
  }, [isAr]);

  // Layout changes height when the mode changes: other ScrollTriggers must re-measure.
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [mode]);

  // The cinematic engine lives only while mode === "cinematic".
  useEffect(() => {
    if (mode !== "cinematic") return;
    const host = hostRef.current;
    const stage = stageRef.current;
    const track = trackRef.current;
    if (!host || !stage || !track) return;
    gsap.registerPlugin(ScrollTrigger);

    const applyFrame = (c: number) => {
      stage.style.setProperty("--rd-c", c.toFixed(3));
      let nearest = 0;
      let best = Infinity;
      chapterRefs.current.forEach((el, k) => {
        if (!el) return;
        const dist = Math.abs(c - k);
        if (dist < best) {
          best = dist;
          nearest = k;
        }
        const v = clamp01(1 - dist / 0.62);
        const eased = v * v * (3 - 2 * v);
        el.style.setProperty("--rd-v", eased.toFixed(3));
        el.style.setProperty("--rd-dir", Math.max(-1, Math.min(1, k - c)).toFixed(3));
        const live = eased > 0.03 ? "1" : "0";
        if (el.dataset.live !== live) el.dataset.live = live;
      });
      if (nearest !== activeRef.current) {
        activeRef.current = nearest;
        setActive(nearest);
      }
    };

    // Show the first chapter immediately; three.js is fetched only now, and only in cinematic mode.
    applyFrame(0);

    let disposed = false;
    let teardown: (() => void) | null = null;

    import("./engine")
      .then(({ createDescentEngine }) => {
        if (disposed) return;
        const engine = createDescentEngine({
          container: host,
          theme: themeRef.current,
          rtl: rtlRef.current,
          onFrame: applyFrame,
          onFatal: markWebglBroken,
        });
        if (!engine) {
          markWebglBroken();
          return;
        }
        engineRef.current = engine;

        const st = ScrollTrigger.create({
          trigger: track,
          start: "top top+=77",
          end: "bottom bottom",
          onUpdate: (self) => engine.setTarget(self.progress * (CHAPTER_COUNT - 1)),
        });
        engine.setTarget(st.progress * (CHAPTER_COUNT - 1));

        let inView = true;
        const sync = () => engine.setActive(inView && !document.hidden);
        const io = new IntersectionObserver(
          ([entry]) => {
            inView = entry.isIntersecting;
            sync();
          },
          { rootMargin: "120px 0px" }
        );
        io.observe(track);
        document.addEventListener("visibilitychange", sync);
        sync();

        teardown = () => {
          document.removeEventListener("visibilitychange", sync);
          io.disconnect();
          st.kill();
          engine.dispose();
          engineRef.current = null;
        };
      })
      .catch(() => markWebglBroken());

    return () => {
      disposed = true;
      teardown?.();
    };
  }, [mode]);

  const goToChapter = useCallback((index: number) => {
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!track || !stage) return;
    const top = track.getBoundingClientRect().top + window.scrollY - 77 + index * stage.offsetHeight;
    window.scrollTo({ top, behavior: "smooth" });
  }, []);

  const t = (b: { en: string; ar: string }) => (isAr ? b.ar : b.en);
  const cinematic = mode === "cinematic";
  const activeChapter = CHAPTERS[active] ?? CHAPTERS[0];

  // Navigation anchors: in cinematic mode they sit at each chapter's scroll position.
  const anchorId = (k: number) => (k === 1 ? "story-01" : undefined);

  return (
    <section
      className="rd-descent"
      id="hero"
      data-mode={mode}
      aria-label={isAr ? "رحلة توأم القرار" : "The Decision Twin descent"}
    >
      <a className="rd-skip" href="#story-04">
        {t(UI.skip)}
      </a>

      <div className="rd-track" ref={trackRef}>
        {cinematic && <span className="rd-anchor" id="story-01" aria-hidden="true" />}

        <div className="rd-stage" ref={stageRef}>
          <div className="rd-canvas" ref={hostRef} aria-hidden="true" />
          <div className="rd-vignette" aria-hidden="true" />

          <div className="rd-chapters">
            {CHAPTERS.map((chapter, k) => {
              const isHero = k === 0;
              const side = STRUCTURE_SIDES[k] === 1 ? "start" : "end";
              return (
                <article
                  key={chapter.id}
                  ref={(el) => {
                    chapterRefs.current[k] = el;
                  }}
                  className={`rd-chapter ${isHero ? "rd-chapter-hero" : ""}`}
                  data-text={side}
                  data-live={k === 0 ? "1" : "0"}
                  id={!cinematic ? anchorId(k) : undefined}
                  aria-labelledby={`rd-title-${chapter.id}`}
                >
                  {!isHero && (
                    <div className="rd-glyph-wrap" aria-hidden="true">
                      <ChapterGlyph index={k} />
                    </div>
                  )}
                  <div className="rd-copy">
                  {isHero ? (
                    <>
                      <p className="rd-kicker">
                        <i aria-hidden="true" />
                        {t(HERO.kicker)}
                      </p>
                      <h1 id={`rd-title-${chapter.id}`} className="rd-hero-title">
                        {(isAr ? HERO.lines.ar : HERO.lines.en).map((line, i) => (
                          <span className="rd-line" key={line}>
                            <span style={{ animationDelay: `${0.15 + i * 0.13}s` }}>{line}</span>
                          </span>
                        ))}
                      </h1>
                      <p className="rd-lead">{t(HERO.body)}</p>
                      <div className="rd-ctas">
                        <Link href="/login" className="cin-btn cin-btn-primary">
                          {t(HERO.ctaPrimary)}
                          <span className="rd-arrow" aria-hidden="true">
                            ↗
                          </span>
                        </Link>
                        <a href="#story-01" className="cin-btn cin-btn-secondary">
                          {t(HERO.ctaSecondary)}
                        </a>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="rd-eyebrow">{t(chapter.eyebrow)}</p>
                      <h2 id={`rd-title-${chapter.id}`} className="rd-title">
                        {t(chapter.title)}
                      </h2>
                      <p className="rd-body">{t(chapter.body)}</p>
                      {chapter.schema.length > 0 && (
                        <ul className="rd-chips" aria-label={isAr ? "المفاهيم المرتبطة في النموذج" : "Model concepts"}>
                          {chapter.schema.map((s) => (
                            <li key={s.en}>{t(s)}</li>
                          ))}
                        </ul>
                      )}
                      {chapter.legend.length > 0 && (
                        <ul className="rd-legend" aria-label={isAr ? "دليل الرموز" : "Legend"}>
                          {chapter.legend.map((item) => (
                            <li key={item.key}>
                              <LegendGlyph k={item.key} />
                              {t(item.label)}
                            </li>
                          ))}
                        </ul>
                      )}
                      {k === CHAPTER_COUNT - 1 && (
                        <div className="rd-ctas">
                          <Link href="/login" className="cin-btn cin-btn-primary">
                            {t(HERO.ctaPrimary)}
                            <span className="rd-arrow" aria-hidden="true">
                              ↗
                            </span>
                          </Link>
                          <a href="#story-04" className="cin-btn cin-btn-secondary">
                            {t(UI.continue)}
                          </a>
                        </div>
                      )}
                    </>
                  )}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="rd-hud">
            <p className="rd-sr-only" aria-live="polite">
              {cinematic ? t(activeChapter.rail) : ""}
            </p>

            <nav className="rd-rail" aria-label={t(UI.railLabel)}>
              {CHAPTERS.map((chapter, k) => (
                <button
                  key={chapter.id}
                  type="button"
                  className="rd-rail-dot"
                  aria-current={active === k ? "step" : undefined}
                  aria-label={k === 0 ? t(chapter.rail) : `${t(UI.chapterWord)} ${k}: ${t(chapter.rail)}`}
                  onClick={() => goToChapter(k)}
                >
                  <span className="rd-rail-label" aria-hidden="true">
                    {t(chapter.rail)}
                  </span>
                </button>
              ))}
            </nav>

            <p className="rd-caption">{t(UI.caption)}</p>

            {active === 0 && <p className="rd-scroll-hint">{t(HERO.scrollHint)}</p>}

            {canCinematic && (
              <button
                type="button"
                className="rd-mode-toggle"
                onClick={() => setUserStatic(cinematic)}
                aria-pressed={!cinematic}
              >
                {cinematic ? t(UI.staticView) : t(UI.cinematicView)}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

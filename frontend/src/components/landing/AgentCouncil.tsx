"use client";

/**
 * The agent council, presented as architecture, not as a live feed.
 * Content comes from `agents.ts`, which restates `backend/app/ai.py`.
 *
 * RTL: everything is laid out with logical properties, so the roster, the bus
 * line that joins the specialists to the synthesis, and the step sequence all
 * mirror automatically in Arabic.
 */

import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { Language } from "../descent/content";
import { COUNCIL, GROUNDING_STEPS, RUN_STATES } from "./agents";
import "./landing-ui.css";

const COPY = {
  en: {
    eyebrow: "02 — THE MULTI-AGENT SYSTEM",
    title: "Four specialists. One synthesis. Every number checked.",
    lead: "Each specialist has one clearly defined job, taken from the platform’s own agent definitions. Their numbers are checked against the study’s inputs before anything is shown as a verified fact.",
    roster: "Agents",
    specialist: (i: number, n: number) => `Specialist ${i} of ${n}`,
    synthesis: "Synthesis",
    responsibilities: "Responsibilities",
    rule: "Hard rule",
    backendId: "Identifier in the platform",
    groundingTitle: "Numeric grounding check",
    groundingSub: "Applied to the numbers in AI-written text, before they can be shown as facts.",
    runStates: "Every run reports its state",
    note: "Architecture overview from the platform’s agent definitions. Nothing on this page is a live agent run.",
  },
  ar: {
    eyebrow: "02 — نظام الوكلاء المتعددين",
    title: "أربعة متخصصين. خلاصة واحدة. وكل رقم يُراجَع.",
    lead: "لكل متخصص مهمة محددة بوضوح، مأخوذة من تعريفات الوكلاء في المنصة نفسها. وتُراجَع أرقامهم مقابل مدخلات الدراسة قبل أن يُعرض أي شيء كحقيقة موثقة.",
    roster: "الوكلاء",
    specialist: (i: number, n: number) => `المتخصص ${i} من ${n}`,
    synthesis: "الخلاصة",
    responsibilities: "المسؤوليات",
    rule: "قاعدة صارمة",
    backendId: "المعرّف داخل المنصة",
    groundingTitle: "التحقق من الأرقام",
    groundingSub: "يُطبَّق على الأرقام في النصوص التي يكتبها الذكاء الاصطناعي، قبل أن تُعرض كحقائق.",
    runStates: "كل جولة تعلن حالتها",
    note: "عرض لبنية الوكلاء كما هي معرّفة في المنصة. لا يوجد في هذه الصفحة أي تشغيل حيّ للوكلاء.",
  },
} as const;

export function AgentCouncil({ language }: { language: Language }) {
  const isAr = language === "ar";
  const t = COPY[language];
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const specialists = COUNCIL.filter((a) => a.kind === "specialist").length;
  const agent = COUNCIL[active];
  const pick = (i: number) => (isAr ? COUNCIL[i].name.ar : COUNCIL[i].name.en);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const last = COUNCIL.length - 1;
    let next = -1;
    if (e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "ArrowUp") {
      // Vertical list: Up/Down move; Left/Right follow reading direction.
      const forward = e.key === "ArrowDown" || (e.key === (isAr ? "ArrowLeft" : "ArrowRight"));
      next = forward ? (i === last ? 0 : i + 1) : i === 0 ? last : i - 1;
    } else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = last;
    if (next < 0) return;
    e.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className="cin-wrap rdl-council">
      <div className="cin-chapter-header chapter-reveal">
        <span className="cin-chapter-eyebrow">{t.eyebrow}</span>
        <h2 className="cin-chapter-title">{t.title}</h2>
        <p className="rdl-lead">{t.lead}</p>
      </div>

      <div className="rdl-agents chapter-reveal">
        <div className="rdl-roster" role="tablist" aria-label={t.roster} aria-orientation="vertical">
          {COUNCIL.map((a, i) => {
            const selected = i === active;
            return (
              <button
                key={a.id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                id={`rdl-tab-${a.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="rdl-panel"
                tabIndex={selected ? 0 : -1}
                className={`rdl-agent ${selected ? "is-active" : ""} ${a.kind === "synthesis" ? "is-synthesis" : ""}`}
                onClick={() => setActive(i)}
                onKeyDown={(e) => onKeyDown(e, i)}
              >
                <span className="rdl-agent-num" aria-hidden="true">
                  {a.kind === "synthesis" ? "Σ" : String(i + 1).padStart(2, "0")}
                </span>
                <span className="rdl-agent-text">
                  <strong>{pick(i)}</strong>
                  <code dir="ltr">{a.backendId}</code>
                </span>
              </button>
            );
          })}
        </div>

        <div
          className="rdl-inspector"
          id="rdl-panel"
          role="tabpanel"
          aria-labelledby={`rdl-tab-${agent.id}`}
          tabIndex={0}
        >
          <p className="rdl-kicker">
            {agent.kind === "synthesis" ? t.synthesis : t.specialist(active + 1, specialists)}
          </p>
          <h3>{isAr ? agent.name.ar : agent.name.en}</h3>
          <p className="rdl-role">{isAr ? agent.role.ar : agent.role.en}</p>

          <p className="rdl-label">{t.responsibilities}</p>
          <ul className="rdl-focus">
            {(isAr ? agent.focus.ar : agent.focus.en).map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>

          {agent.rule && (
            <div className="rdl-rule">
              <span>{t.rule}</span>
              <p>{isAr ? agent.rule.ar : agent.rule.en}</p>
            </div>
          )}

          <p className="rdl-backend">
            {t.backendId}: <code dir="ltr">{agent.backendId}</code>
          </p>
        </div>
      </div>

      <div className="rdl-grounding chapter-reveal">
        <div className="rdl-grounding-head">
          <h3>{t.groundingTitle}</h3>
          <p>{t.groundingSub}</p>
        </div>
        <ol className="rdl-steps">
          {GROUNDING_STEPS.map((s, i) => (
            <li key={s.title.en}>
              <span className="rdl-step-num" aria-hidden="true">
                {i + 1}
              </span>
              <strong>{isAr ? s.title.ar : s.title.en}</strong>
              <p>{isAr ? s.body.ar : s.body.en}</p>
            </li>
          ))}
        </ol>
        <div className="rdl-states">
          <span>{t.runStates}</span>
          <ul>
            {RUN_STATES.map((s) => (
              <li key={s.en}>{isAr ? s.ar : s.en}</li>
            ))}
          </ul>
        </div>
      </div>

      <p className="rdl-note">{t.note}</p>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense } from "react";
import { use, useEffect, useState } from "react";
import { ThemeToggle } from "../../../../components/ThemeToggle";
import { BusinessProfilePanel } from "../../../../components/BusinessProfilePanel";
import { BusinessAdvisoryPanel } from "../../../../components/BusinessAdvisoryPanel";
import { FeasibilityPanel } from "../../../../components/FeasibilityPanel";
import { LocationIntelligencePanel } from "../../../../components/LocationIntelligencePanel";
import { DecisionWorkbench } from "../../../../components/DecisionWorkbench";
import { DecisionTwinWorkspace } from "../../../../components/DecisionTwinWorkspace";
import { deleteSavedDecision, getSavedDecision, updateSavedDecision, updateSavedDecisionStatus, type Decision, type DecisionStatus } from "../../../../lib/decisions";

function DecisionDetailsContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [decision, setDecision] = useState<Decision | null>(null);
  const [arabic, setArabic] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusError, setStatusError] = useState("");

  async function handleUpdateDecision(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!decision) return;
    const values = new FormData(event.currentTarget);
    setSaving(true); setSaveError("");
    try {
      const updated = await updateSavedDecision(id, { title: String(values.get("title") ?? ""), question: String(values.get("question") ?? ""), context: String(values.get("context") ?? "") });
      setDecision(updated); setEditing(false);
    } catch (reason) { setSaveError(reason instanceof Error ? reason.message : "Could not update this decision."); }
    finally { setSaving(false); }
  }

  async function handleStatusChange(event: React.ChangeEvent<HTMLSelectElement>) {
    if (!decision) return;
    const status = event.currentTarget.value as DecisionStatus;
    setStatusSaving(true);
    setStatusError("");
    try {
      setDecision(await updateSavedDecisionStatus(id, status));
    } catch (reason) {
      setStatusError(reason instanceof Error ? reason.message : "Could not update this decision status.");
    } finally {
      setStatusSaving(false);
    }
  }

  async function handleDeleteDecision() {
    if (!decision || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteSavedDecision(id);
      setConfirmDeleteOpen(false);
      router.push("/dashboard");
      router.refresh();
    } catch (reason) {
      setDeleteError(reason instanceof Error ? reason.message : "Could not delete this decision.");
    } finally {
      setDeleting(false);
    }
  }

  useEffect(() => {
    let active = true;
    getSavedDecision(id)
      .then((record) => { if (active) setDecision(record); })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load this decision.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!confirmDeleteOpen || deleting) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setConfirmDeleteOpen(false);
        setDeleteError("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmDeleteOpen, deleting]);

  return <main className="decision-details-page" dir={arabic ? "rtl" : "ltr"}>
    <header className="decision-details-header">
      <Link href="/dashboard" className="brand"><span className="brand-name">RIGHT <b>DECISION</b><small>DATA. LOCATION. SUCCESS.</small></span></Link>
      <div className="decision-header-actions"><button className="language-switch" onClick={() => setArabic(!arabic)} aria-label={arabic ? "  " : "Switch to Arabic"}>{arabic ? "EN" : ""}</button><ThemeToggle arabic={arabic} /></div>
    </header>
    <div className="decision-details-content">
      <Link href="/dashboard" className="decision-back-link">{arabic ? "    " : " Back to saved decisions"}</Link>
      {loading ? <section className="panel decision-details-panel" aria-live="polite"><p className="saved-empty">{arabic ? "  " : "Loading decision"}</p></section>
        : error ? <section className="panel decision-details-panel" role="alert"><h1>{arabic ? "  " : "Decision unavailable"}</h1><p className="decision-details-error">{error}</p><Link className="button button-primary" href="/dashboard">{arabic ? "   " : "Return to saved decisions"}</Link></section>
          : decision && <article className="panel decision-details-panel">
            <span className="saved-badge">{arabic ? " " : "Saved"}  {new Date(decision.created_at).toLocaleString(arabic ? "ar-EG" : "en-US")}</span>
            <section className="decision-status-section" aria-labelledby="decision-status-label">
              <label id="decision-status-label" htmlFor="decision-status">{arabic ? "" : "Status"}</label>
              <select id="decision-status" value={decision.status} onChange={handleStatusChange} disabled={statusSaving || deleting}>
                <option value="Pending">{arabic ? " " : "Pending"}</option>
                <option value="In Progress">{arabic ? " " : "In Progress"}</option>
                <option value="Under Review">{arabic ? " " : "Under Review"}</option>
                <option value="Approved">{arabic ? "" : "Approved"}</option>
                <option value="Completed">{arabic ? "" : "Completed"}</option>
                <option value="Cancelled">{arabic ? "" : "Cancelled"}</option>
              </select>
              {statusSaving && <span role="status">{arabic ? "  " : "Saving status"}</span>}
              {statusError && <p className="decision-error" role="alert">{statusError}</p>}
            </section>
            {!editing ? <><div className="decision-details-title-row"><h1>{decision.title}</h1><div className="decision-details-actions"><button type="button" className="button button-quiet decision-edit-button" onClick={() => { setSaveError(""); setEditing(true); }} disabled={deleting}>{arabic ? " " : "Edit decision"}</button><button type="button" className="button decision-delete-button" onClick={() => { setDeleteError(""); setConfirmDeleteOpen(true); }} disabled={deleting}>{arabic ? " " : "Delete decision"}</button></div></div>
              <section className="decision-detail-section"><h2>{arabic ? "    " : "Decision question"}</h2><p>{decision.question}</p></section>
              <section className="decision-detail-section"><h2>{arabic ? "" : "Context"}</h2><p className={decision.context ? "" : "decision-context-empty"}>{decision.context || (arabic ? "   ." : "No additional context was added.")}</p></section></> : <form className="decision-form decision-edit-form" onSubmit={handleUpdateDecision}>
              <label>{arabic ? " " : "Decision title"}<input name="title" required minLength={3} maxLength={120} defaultValue={decision.title} /></label>
              <label>{arabic ? "    " : "Decision question"}<textarea name="question" required minLength={10} maxLength={1000} rows={4} defaultValue={decision.question} /></label>
              <label>{arabic ? " ()" : "Context (optional)"}<textarea name="context" maxLength={2000} rows={4} defaultValue={decision.context} /></label>
              {saveError && <p className="decision-error" role="alert">{saveError}</p>}
              <div className="decision-form-actions"><button type="button" className="button button-quiet" onClick={() => { setEditing(false); setSaveError(""); }}>{arabic ? "" : "Cancel"}</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? (arabic ? " " : "Saving") : (arabic ? " " : "Save changes")}</button></div>
              </form>}</article>}
      {decision && !editing && <BusinessProfilePanel decision={decision} arabic={arabic} onDecisionChange={setDecision} />}
      {decision && !editing && <FeasibilityPanel decision={decision} arabic={arabic} onDecisionChange={setDecision} />}
      {decision && !editing && <LocationIntelligencePanel decision={decision} arabic={arabic} onDecisionChange={setDecision} />}
      {decision && !editing && <BusinessAdvisoryPanel decisionId={id} arabic={arabic} />}
      {decision && !editing && <DecisionWorkbench decisionId={id} initial={decision.comparison} arabic={arabic} onDecisionChange={setDecision} />}
      {decision && !editing && <DecisionTwinWorkspace decision={decision} arabic={arabic} onDecisionChange={setDecision} />}
      <footer className="decision-details-footer">RIGHT DECISION  DATA. LOCATION. SUCCESS.</footer>
    </div>
    {confirmDeleteOpen && decision && (
      <div
        className="decision-dialog-backdrop"
        onClick={() => {
          if (!deleting) {
            setConfirmDeleteOpen(false);
            setDeleteError("");
          }
        }}
      >
        <section
          className="panel decision-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-decision-dialog-title"
          onClick={(event) => event.stopPropagation()}
        >
          <span className="section-eyebrow">{arabic ? " " : "Confirm deletion"}</span>
          <h2 id="delete-decision-dialog-title">{arabic ? "    " : "Delete this decision?"}</h2>
          <p className="decision-dialog-copy">
            {arabic ? <>   <strong>{decision.title}</strong>       .</> : <>Are you sure you want to permanently delete <strong>{decision.title}</strong>? This action cannot be undone.</>}
          </p>
          {deleteError && <p className="decision-error" role="alert">{deleteError}</p>}
          <div className="decision-dialog-actions">
            <button
              type="button"
              className="button button-quiet"
              onClick={() => {
                setConfirmDeleteOpen(false);
                setDeleteError("");
              }}
              disabled={deleting}
            >
              {arabic ? "" : "Cancel"}
            </button>
            <button
              type="button"
              className="button button-danger"
              onClick={() => void handleDeleteDecision()}
              disabled={deleting}
            >
              {deleting ? (arabic ? " " : "Deleting") : (arabic ? " " : "Delete permanently")}
            </button>
          </div>
        </section>
      </div>
    )}
  </main>;
}

export default function DecisionDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<main className="decision-details-page"><div className="decision-details-content"><section className="panel decision-details-panel"><p className="saved-empty">Loading decision</p></section></div></main>}><DecisionDetailsContent params={params} /></Suspense>;
}





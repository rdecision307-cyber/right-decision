/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState } from "react";
import {
  saveBusinessProfile,
  type BusinessProfile,
  type BusinessStage,
  type Decision,
} from "../lib/decisions";

const SECTORS = [
  { value: "Cafe & Restaurant", en: "Café & Restaurant", ar: "كافيه ومطاعم" },
  { value: "Pharmacy & Healthcare", en: "Pharmacy & Healthcare", ar: "صيدلية ورعاية صحية" },
  { value: "Retail & Supermarket", en: "Retail & Supermarket", ar: "تجارة تجزئة وسوبر ماركت" },
  { value: "Bakery & Confectionery", en: "Bakery & Confectionery", ar: "مخبز وحلويات" },
  { value: "Fitness & Gym", en: "Fitness & Gym", ar: "نادي رياضي ولياقة" },
  { value: "E-Commerce", en: "E-Commerce", ar: "تجارة إلكترونية" },
  { value: "SaaS & Tech", en: "SaaS & Technology", ar: "برمجيات وتقنية" },
  { value: "Services & Consulting", en: "Services & Consulting", ar: "خدمات واستشارات" },
  { value: "Other", en: "Other Sector", ar: "نشاط تجاري آخر" },
];

const STAGES: { value: BusinessStage; en: string; ar: string }[] = [
  { value: "idea", en: "Idea / Pre-launch", ar: "فكرة / قبل التأسيس" },
  { value: "launching", en: "Launching / Setup", ar: "تأسيس وإطلاق" },
  { value: "operating", en: "Operating Business", ar: "مشروع قائم ويعمل" },
  { value: "expanding", en: "Expansion / New Branch", ar: "توسع / فرع جديد" },
];

export function BusinessProfilePanel({
  decision,
  arabic,
  onDecisionChange,
}: {
  decision: Decision;
  arabic: boolean;
  onDecisionChange: (updated: Decision) => void;
}) {
  const existing = decision.twin?.business_profile;
  const [businessName, setBusinessName] = useState(existing?.business_name ?? "");
  const [sector, setSector] = useState(existing?.sector ?? "");
  const [stage, setStage] = useState<BusinessStage>(existing?.stage ?? "idea");
  const [countryCity, setCountryCity] = useState(existing?.country_city ?? "");
  const [currency, setCurrency] = useState(existing?.currency ?? "EGP");
  const [initialBudget, setInitialBudget] = useState(
    existing?.initial_budget !== null && existing?.initial_budget !== undefined
      ? String(existing.initial_budget)
      : ""
  );
  const [targetAudience, setTargetAudience] = useState(existing?.target_audience ?? "");
  const [keyChallenges, setKeyChallenges] = useState(existing?.key_challenges ?? "");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    const p = decision.twin?.business_profile;
    setBusinessName(p?.business_name ?? "");
    setSector(p?.sector ?? "");
    setStage(p?.stage ?? "idea");
    setCountryCity(p?.country_city ?? "");
    setCurrency(p?.currency ?? "EGP");
    setInitialBudget(
      p?.initial_budget !== null && p?.initial_budget !== undefined ? String(p.initial_budget) : ""
    );
    setTargetAudience(p?.target_audience ?? "");
    setKeyChallenges(p?.key_challenges ?? "");
  }, [decision]);

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSavedNotice(false);
    try {
      const parsedBudget = initialBudget.trim() === "" ? null : Number(initialBudget);
      if (parsedBudget !== null && (Number.isNaN(parsedBudget) || parsedBudget < 0)) {
        throw new Error(
          arabic ? "يرجى إدخال قيمة صحيحة للميزانية الاستثمارية." : "Please enter a valid non-negative budget."
        );
      }

      const profile: BusinessProfile = {
        business_name: businessName.trim(),
        sector: sector.trim(),
        stage,
        country_city: countryCity.trim(),
        currency: (currency.trim() || "EGP").toUpperCase(),
        initial_budget: parsedBudget,
        target_audience: targetAudience.trim(),
        key_challenges: keyChallenges.trim(),
      };

      const updated = await saveBusinessProfile(decision, profile);
      onDecisionChange(updated);
      setSavedNotice(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : arabic
            ? "تعذر حفظ بيانات المشروع."
            : "Could not save business profile."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel decision-details-panel" style={{ marginTop: "16px" }} aria-labelledby="business-profile-heading">
      <div className="panel-heading">
        <div>
          <span className="section-eyebrow">
            {arabic ? "هوية ومعطيات المشروع" : "BUSINESS PROFILE & PARAMETERS"}
          </span>
          <h2 id="business-profile-heading">
            {arabic ? "ملف المشروع التجاري" : "Business Project Profile"}
          </h2>
        </div>
        {existing?.sector && (
          <span className="tag">
            {existing.sector} {existing.country_city ? `· ${existing.country_city}` : ""}
          </span>
        )}
      </div>

      <form className="decision-form" onSubmit={(e) => void handleSave(e)} style={{ marginTop: "14px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
          <label>
            {arabic ? "اسم المشروع / العلامة التجارية" : "Business / Brand Name"}
            <input
              type="text"
              maxLength={160}
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder={arabic ? "مثال: كافيه أرابيكا" : "e.g., Arabica Roasters"}
            />
          </label>

          <label>
            {arabic ? "القطاع التجاري" : "Business Sector"}
            <select value={sector} onChange={(e) => setSector(e.target.value)} style={{ height: "40px", borderRadius: "7px", border: "1px solid var(--line)", padding: "0 10px", background: "var(--paper)", color: "var(--ink)" }}>
              <option value="">{arabic ? "اختر القطاع…" : "Select sector…"}</option>
              {SECTORS.map((s) => (
                <option key={s.value} value={s.value}>
                  {arabic ? s.ar : s.en}
                </option>
              ))}
            </select>
          </label>

          <label>
            {arabic ? "مرحلة المشروع" : "Business Stage"}
            <select value={stage} onChange={(e) => setStage(e.target.value as BusinessStage)} style={{ height: "40px", borderRadius: "7px", border: "1px solid var(--line)", padding: "0 10px", background: "var(--paper)", color: "var(--ink)" }}>
              {STAGES.map((st) => (
                <option key={st.value} value={st.value}>
                  {arabic ? st.ar : st.en}
                </option>
              ))}
            </select>
          </label>

          <label>
            {arabic ? "المدينة / المنطقة المستهدفة" : "City / Target Area"}
            <input
              type="text"
              maxLength={160}
              value={countryCity}
              onChange={(e) => setCountryCity(e.target.value)}
              placeholder={arabic ? "مثال: مدينة 6 أكتوبر / الشيخ زايد" : "e.g., 6th of October / Sheikh Zayed"}
            />
          </label>

          <label>
            {arabic ? "الميزانية الاستثمارية المتاحة" : "Available Investment Budget"}
            <input
              type="number"
              min="0"
              step="any"
              value={initialBudget}
              onChange={(e) => setInitialBudget(e.target.value)}
              placeholder={arabic ? "مثال: 500000" : "e.g., 500000"}
            />
          </label>

          <label>
            {arabic ? "العملة" : "Currency"}
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} style={{ height: "40px", borderRadius: "7px", border: "1px solid var(--line)", padding: "0 10px", background: "var(--paper)", color: "var(--ink)" }}>
              <option value="EGP">EGP (جنيه مصري)</option>
              <option value="USD">USD (دولار أمريكي)</option>
              <option value="SAR">SAR (ريال سعودي)</option>
              <option value="AED">AED (درهم إماراتي)</option>
              <option value="EUR">EUR (يورو)</option>
            </select>
          </label>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "12px", marginTop: "10px" }}>
          <label>
            {arabic ? "الجمهور المستهدف" : "Target Audience"}
            <input
              type="text"
              maxLength={300}
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder={arabic ? "مثال: طلاب الجامعات، العائلات، الموظفون" : "e.g., University students, families, commuters"}
            />
          </label>

          <label>
            {arabic ? "أبرز التحديات أو القيود" : "Key Challenges / Constraints"}
            <input
              type="text"
              maxLength={500}
              value={keyChallenges}
              onChange={(e) => setKeyChallenges(e.target.value)}
              placeholder={arabic ? "مثال: ارتفاع الإيجارات، المنافسة القريبة" : "e.g., High commercial rent, dense competition"}
            />
          </label>
        </div>

        {error && <p className="decision-error" role="alert">{error}</p>}
        {savedNotice && (
          <p className="decision-success" role="status">
            {arabic ? "تم حفظ ملف المشروع التجاري بنجاح." : "Business profile saved successfully."}
          </p>
        )}

        <div className="decision-form-actions">
          <button type="submit" className="button button-primary" disabled={saving}>
            {saving
              ? arabic ? "جارٍ الحفظ…" : "Saving…"
              : arabic ? "حفظ ملف المشروع" : "Save Business Profile"}
          </button>
        </div>
      </form>
    </section>
  );
}

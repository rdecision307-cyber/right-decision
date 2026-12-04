/* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */
"use client";

import { useEffect, useRef, useState } from "react";
import {
  getSavedDecision,
  saveDecisionTwin,
  type Decision,
  type LocationItem,
} from "../lib/decisions";

const PRESET_HUBS = [
  { nameEn: "6th of October — El Hosary Square", nameAr: "6 أكتوبر — ميدان الحصري", lat: 29.9723, lon: 30.9437 },
  { nameEn: "6th of October — Mall of Arabia", nameAr: "6 أكتوبر — مول العرب", lat: 30.0074, lon: 30.9736 },
  { nameEn: "Sheikh Zayed — Arkan Plaza", nameAr: "الشيخ زايد — أركان بلازا", lat: 30.0177, lon: 31.0034 },
  { nameEn: "Sheikh Zayed — Americana Plaza", nameAr: "الشيخ زايد — أمريكانا بلازا", lat: 30.0258, lon: 31.0121 },
  { nameEn: "New Cairo — Fifth Settlement (90th St)", nameAr: "القاهرة الجديدة — شارع التسعين", lat: 30.0254, lon: 31.4846 },
];

function hasCoords(loc: LocationItem): loc is LocationItem & { latitude: number; longitude: number } {
  return typeof loc.latitude === "number" && typeof loc.longitude === "number";
}

function calcDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 100) / 100;
}

export function LocationIntelligencePanel({
  decision,
  arabic,
  onDecisionChange,
}: {
  decision: Decision;
  arabic: boolean;
  onDecisionChange: (updated: Decision) => void;
}) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<import("leaflet").Map | null>(null);
  const markersLayerRef = useRef<import("leaflet").LayerGroup | null>(null);

  const [locations, setLocations] = useState<LocationItem[]>(decision.twin?.locations ?? []);
  const [name, setName] = useState("");
  const [lat, setLat] = useState("29.9723");
  const [lon, setLon] = useState("30.9437");
  const [notes, setNotes] = useState("");
  const [accessibilityNote, setAccessibilityNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    setLocations(decision.twin?.locations ?? []);
  }, [decision.id, decision.twin?.locations]);

  useEffect(() => {
    let active = true;

    async function initMap() {
      if (!mapContainerRef.current || mapInstanceRef.current) return;
      const L = await import("leaflet");
      if (!active || !mapContainerRef.current) return;

      if (!document.getElementById("leaflet-osm-css")) {
        const link = document.createElement("link");
        link.id = "leaflet-osm-css";
        link.rel = "stylesheet";
        link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
        document.head.appendChild(link);
      }

      const firstValid = locations.find(hasCoords);
      const centerLat = firstValid ? firstValid.latitude : 30.0074;
      const centerLon = firstValid ? firstValid.longitude : 30.9736;

      const map = L.map(mapContainerRef.current).setView([centerLat, centerLon], 12);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      const layerGroup = L.layerGroup().addTo(map);

      map.on("click", (e: import("leaflet").LeafletMouseEvent) => {
        setLat(e.latlng.lat.toFixed(5));
        setLon(e.latlng.lng.toFixed(5));
      });

      mapInstanceRef.current = map;
      markersLayerRef.current = layerGroup;
    }

    void initMap();

    return () => {
      active = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markersLayerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    async function syncMarkers() {
      if (!mapInstanceRef.current || !markersLayerRef.current) return;
      const L = await import("leaflet");
      const layer = markersLayerRef.current;
      layer.clearLayers();

      const coords: [number, number][] = [];
      locations.forEach((loc, idx) => {
        if (!hasCoords(loc)) return;
        coords.push([loc.latitude, loc.longitude]);

        const marker = L.circleMarker([loc.latitude, loc.longitude], {
          radius: 9,
          color: idx === 0 ? "#0f766e" : "#2563eb",
          fillColor: idx === 0 ? "#14b8a6" : "#3b82f6",
          fillOpacity: 0.85,
          weight: 2,
        });

        marker.bindPopup(
          `<strong>${loc.name}</strong><br/>` +
            `${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}` +
            (loc.notes ? `<br/><em>${loc.notes}</em>` : "")
        );
        marker.addTo(layer);
      });

      if (coords.length > 0 && mapInstanceRef.current) {
        if (coords.length === 1) {
          mapInstanceRef.current.setView(coords[0], 13);
        } else {
          mapInstanceRef.current.fitBounds(coords, { padding: [36, 36] });
        }
      }
    }

    void syncMarkers();
  }, [locations]);

  async function persistLocations(nextList: LocationItem[]) {
    setSaving(true);
    setError("");
    setSavedBanner(false);
    try {
      await saveDecisionTwin(decision.id, {
        ...decision.twin,
        locations: nextList,
      });
      const refreshed = await getSavedDecision(decision.id);
      onDecisionChange(refreshed);
      setLocations(nextList);
      setSavedBanner(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : arabic
            ? "تعذر حفظ المواقع الجغرافية."
            : "Could not save candidate locations."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleAddLocation(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;

    const parsedLat = lat.trim() ? Number(lat) : null;
    const parsedLon = lon.trim() ? Number(lon) : null;

    const newItem: LocationItem = {
      id: `loc-${Date.now().toString(36)}`,
      name: cleanName,
      latitude: parsedLat !== null && !Number.isNaN(parsedLat) ? parsedLat : null,
      longitude: parsedLon !== null && !Number.isNaN(parsedLon) ? parsedLon : null,
      notes: notes.trim(),
      accessibility_note: accessibilityNote.trim(),
    };

    const updated = [...locations, newItem];
    await persistLocations(updated);
    setName("");
    setNotes("");
    setAccessibilityNote("");
  }

  async function handleRemoveLocation(locId: string) {
    const updated = locations.filter((l) => l.id !== locId);
    await persistLocations(updated);
  }

  const refLoc = locations.find(hasCoords);

  return (
    <section className="panel decision-details-panel" style={{ marginTop: "16px" }} aria-labelledby="location-intel-heading">
      <div className="panel-heading">
        <div>
          <span className="section-eyebrow">
            {arabic ? "ذكاء المواقع والخرائط التفاعلية (OpenStreetMap)" : "LOCATION INTELLIGENCE & OPENSTREETMAP"}
          </span>
          <h2 id="location-intel-heading">
            {arabic ? "تحليل المواقع الجغرافية والفروع المرشحة" : "Candidate Sites & Spatial Analysis"}
          </h2>
        </div>
        <span className="tag">Leaflet + OSM</span>
      </div>

      <p style={{ marginTop: "8px", fontSize: "0.9rem", opacity: 0.85 }}>
        {arabic
          ? "انقر على أي نقطة في الخريطة لالتقاط إحداثياتها تلقائياً، أو اختر منطقة تجارية جاهزة لإضافتها ومقارنة المسافات وسهولة الوصول."
          : "Click anywhere on the OpenStreetMap canvas to capture coordinates automatically, or choose a commercial hub preset to compare distances and site notes."}
      </p>

      <div
        ref={mapContainerRef}
        style={{
          height: "320px",
          width: "100%",
          borderRadius: "8px",
          border: "1px solid var(--line)",
          marginTop: "12px",
          zIndex: 1,
        }}
        aria-label={arabic ? "خريطة المواقع المرشحة" : "Candidate locations map"}
      />

      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "10px" }}>
        {PRESET_HUBS.map((hub) => (
          <button
            key={hub.nameEn}
            type="button"
            className="button button-ghost"
            style={{ fontSize: "0.8rem", padding: "4px 10px" }}
            onClick={() => {
              setName(arabic ? hub.nameAr : hub.nameEn);
              setLat(String(hub.lat));
              setLon(String(hub.lon));
            }}
          >
            + {arabic ? hub.nameAr : hub.nameEn}
          </button>
        ))}
      </div>

      <form className="decision-form" onSubmit={(e) => void handleAddLocation(e)} style={{ marginTop: "14px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "10px" }}>
          <label>
            {arabic ? "اسم الموقع / الفرع المرشح" : "Candidate Site / Branch Name"}
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={arabic ? "مثال: فرع مول العرب - البوابة 4" : "e.g., Mall of Arabia - Gate 4"}
            />
          </label>
          <label>
            {arabic ? "خط العرض (Latitude)" : "Latitude"}
            <input type="number" step="any" value={lat} onChange={(e) => setLat(e.target.value)} />
          </label>
          <label>
            {arabic ? "خط الطول (Longitude)" : "Longitude"}
            <input type="number" step="any" value={lon} onChange={(e) => setLon(e.target.value)} />
          </label>
          <label>
            {arabic ? "ملاحظات الحركة والإيجار" : "Foot-Traffic & Rent Notes"}
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={arabic ? "إيجار مرتفع / واجهة رئيسية" : "High visibility / corner unit"}
            />
          </label>
          <label>
            {arabic ? "سهولة الوصول والمواقف" : "Accessibility & Parking"}
            <input
              type="text"
              value={accessibilityNote}
              onChange={(e) => setAccessibilityNote(e.target.value)}
              placeholder={arabic ? "قريب من المحور وموقف سيارات" : "Near main axis, ample parking"}
            />
          </label>
        </div>

        {error && <p className="decision-error" role="alert">{error}</p>}
        {savedBanner && (
          <p style={{ color: "var(--accent, #0f766e)", fontSize: "0.9rem" }}>
            {arabic ? "✓ تم تحديث وحفظ المواقع الجغرافية للمشروع." : "✓ Candidate locations saved to workspace."}
          </p>
        )}

        <div className="decision-form-actions">
          <button type="submit" className="button button-primary" disabled={saving}>
            {saving
              ? arabic ? "جارٍ الحفظ…" : "Saving…"
              : arabic ? "إضافة الموقع وحفظه على الخريطة" : "Add & Pin Site on Map"}
          </button>
        </div>
      </form>

      {locations.length > 0 && (
        <div style={{ overflowX: "auto", marginTop: "14px" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--line)", textAlign: arabic ? "right" : "left" }}>
                <th style={{ padding: "8px" }}>{arabic ? "الموقع" : "Site"}</th>
                <th style={{ padding: "8px" }}>{arabic ? "الإحداثيات" : "Coordinates"}</th>
                <th style={{ padding: "8px" }}>{arabic ? "البعد عن المرجع" : "Distance from Ref"}</th>
                <th style={{ padding: "8px" }}>{arabic ? "ملاحظات" : "Notes"}</th>
                <th style={{ padding: "8px" }}>{arabic ? "إجراء" : "Action"}</th>
              </tr>
            </thead>
            <tbody>
              {locations.map((loc, idx) => {
                const valid = hasCoords(loc);
                const dist =
                  idx === 0
                    ? arabic ? "نقطة المرجع" : "Reference Site"
                    : refLoc && valid
                      ? `${calcDistanceKm(refLoc.latitude, refLoc.longitude, loc.latitude, loc.longitude)} km`
                      : "—";

                return (
                  <tr key={loc.id} style={{ borderBottom: "1px solid var(--line)" }}>
                    <td style={{ padding: "8px", fontWeight: 600 }}>{loc.name}</td>
                    <td style={{ padding: "8px" }}>
                      {valid ? `${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}` : "—"}
                    </td>
                    <td style={{ padding: "8px" }}>{dist}</td>
                    <td style={{ padding: "8px" }}>
                      {[loc.notes, loc.accessibility_note].filter(Boolean).join(" · ") || "—"}
                    </td>
                    <td style={{ padding: "8px" }}>
                      <button
                        type="button"
                        className="button button-ghost"
                        onClick={() => void handleRemoveLocation(loc.id)}
                        disabled={saving}
                      >
                        {arabic ? "حذف" : "Remove"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

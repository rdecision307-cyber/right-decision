"use client";

import { useEffect, useRef } from "react";
import type * as LType from "leaflet";
import {
  COMMERCIAL_UNITS,
  COMPETITORS,
  LOCATIONS,
  getDistanceKm,
  type CommercialLocation,
} from "../lib/octoberZayedData";

export interface MapLayerState {
  malls: boolean;
  districts: boolean;
  priceTags: boolean;
  competitors: boolean;
  units: boolean;
  compareLine: boolean;
}

interface OsmWorkspaceMapProps {
  lang: "ar" | "en";
  cityFilter: "all" | "october" | "zayed";
  sectorId: string;
  selectedLocationId: string;
  pinAId: string;
  pinBId: string;
  compareMode: boolean;
  activePinTarget: "A" | "B";
  layers: MapLayerState;
  onSelectLocation: (locId: string) => void;
  onSetPin: (pin: "A" | "B", locId: string) => void;
}

export function OsmWorkspaceMap({
  lang,
  cityFilter,
  sectorId,
  selectedLocationId,
  pinAId,
  pinBId,
  compareMode,
  activePinTarget,
  layers,
  onSelectLocation,
  onSetPin,
}: OsmWorkspaceMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const layerGroupRef = useRef<LType.LayerGroup | null>(null);
  const leafletRef = useRef<typeof LType | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!containerRef.current || mapRef.current) return;
      const L = await import("leaflet");
      if (!mounted || !containerRef.current) return;
      leafletRef.current = L;

      const map = L.map(containerRef.current, {
        center: [30.005, 30.972],
        zoom: 12,
        zoomControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;
    })();

    return () => {
      mounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!L || !map || !group) return;

    group.clearLayers();

    const filteredLocs = LOCATIONS.filter((loc) =>
      cityFilter === "all" ? true : loc.city === cityFilter
    );

    const handleMarkerClick = (loc: CommercialLocation) => {
      if (compareMode) {
        onSetPin(activePinTarget, loc.id);
      }
      onSelectLocation(loc.id);
    };

    filteredLocs.forEach((loc) => {
      const isMall = loc.type === "mall";
      if (isMall && !layers.malls) return;
      if (!isMall && !layers.districts) return;

      const isPinA = compareMode && loc.id === pinAId;
      const isPinB = compareMode && loc.id === pinBId;
      const isSelected = loc.id === selectedLocationId;

      let html = "";
      let iconSize: [number, number] = [26, 26];

      if (isPinA) {
        html = `<div class="pin-compare-a">A</div>`;
        iconSize = [34, 34];
      } else if (isPinB) {
        html = `<div class="pin-compare-b">B</div>`;
        iconSize = [34, 34];
      } else if (isMall) {
        html = `<div class="osm-marker-mall" style="${
          isSelected ? "outline: 3px solid #16A34A;" : ""
        }">M</div>`;
        iconSize = [28, 28];
      } else {
        html = `<div class="osm-marker-district" style="${
          isSelected ? "outline: 3px solid #16A34A;" : ""
        }">${loc.tier}</div>`;
        iconSize = [24, 24];
      }

      const icon = L.divIcon({
        className: "",
        html,
        iconSize,
        iconAnchor: [iconSize[0] / 2, iconSize[1] / 2],
      });

      const marker = L.marker([loc.lat, loc.lng], { icon });
      const title = lang === "ar" ? loc.nameAr : loc.nameEn;
      const priceLabel =
        lang === "ar"
          ? `إيجار: ${loc.rentPerSqmEgp.toLocaleString()} ج/م² | شراء: ${(
              loc.buyPerSqmEgp / 1000
            ).toFixed(0)} ألف/م²`
          : `Rent: ${loc.rentPerSqmEgp.toLocaleString()} EGP/m² | Buy: ${(
              loc.buyPerSqmEgp / 1000
            ).toFixed(0)}k/m²`;

      marker.bindTooltip(`${title} — ${priceLabel}`, {
        direction: "top",
        className: "rd-tooltip",
      });

      marker.on("click", () => handleMarkerClick(loc));
      marker.addTo(group);

      if (layers.priceTags && !isPinA && !isPinB) {
        const tagIcon = L.divIcon({
          className: "",
          html: `<div class="osm-price-tag">${loc.rentPerSqmEgp.toLocaleString()} EGP/m²</div>`,
          iconSize: [86, 20],
          iconAnchor: [43, -10],
        });
        L.marker([loc.lat, loc.lng], { icon: tagIcon, interactive: false }).addTo(group);
      }
    });

    if (layers.competitors) {
      COMPETITORS.filter((c) => c.sectorId === sectorId || sectorId === "all").forEach((comp) => {
        const icon = L.divIcon({
          className: "",
          html: `<div class="osm-marker-comp">C</div>`,
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });
        const m = L.marker([comp.lat, comp.lng], { icon });
        m.bindTooltip(
          `${lang === "ar" ? "منافس:" : "Competitor:"} ${
            lang === "ar" ? comp.nameAr : comp.nameEn
          } (${comp.priceTier})`,
          { direction: "top", className: "rd-tooltip" }
        );
        m.addTo(group);
      });
    }

    if (layers.units) {
      COMMERCIAL_UNITS.forEach((unit) => {
        const icon = L.divIcon({
          className: "",
          html: `<div class="osm-marker-prop">${unit.areaSqm}m²</div>`,
          iconSize: [44, 20],
          iconAnchor: [22, 10],
        });
        const m = L.marker([unit.lat, unit.lng], { icon });
        m.bindTooltip(lang === "ar" ? unit.titleAr : unit.titleEn, {
          direction: "top",
          className: "rd-tooltip",
        });
        m.on("click", () => handleMarkerClick(LOCATIONS.find((l) => l.id === unit.locationId) || LOCATIONS[0]));
        m.addTo(group);
      });
    }

    if (compareMode && layers.compareLine) {
      const locA = LOCATIONS.find((l) => l.id === pinAId);
      const locB = LOCATIONS.find((l) => l.id === pinBId);
      if (locA && locB && locA.id !== locB.id) {
        L.polyline(
          [
            [locA.lat, locA.lng],
            [locB.lat, locB.lng],
          ],
          { color: "#0B2D5C", weight: 3.5, dashArray: "8, 8" }
        ).addTo(group);

        const midLat = (locA.lat + locB.lat) / 2;
        const midLng = (locA.lng + locB.lng) / 2;
        const dist = getDistanceKm(locA, locB);
        const distBadge = L.divIcon({
          className: "",
          html: `<div class="dist-midpoint-badge">${dist} km</div>`,
          iconSize: [68, 24],
          iconAnchor: [34, 12],
        });
        L.marker([midLat, midLng], { icon: distBadge, interactive: false }).addTo(group);
      }
    }
  }, [
    lang,
    cityFilter,
    sectorId,
    selectedLocationId,
    pinAId,
    pinBId,
    compareMode,
    activePinTarget,
    layers,
    onSelectLocation,
    onSetPin,
  ]);

  return (
    <div className="relative w-full h-[460px] rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
      <link
        rel="stylesheet"
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
        crossOrigin=""
      />
      <div ref={containerRef} className="w-full h-full z-10" />
    </div>
  );
}
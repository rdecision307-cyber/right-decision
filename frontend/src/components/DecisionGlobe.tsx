"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export interface GlobeHub {
  id: string;
  nameEn: string;
  nameAr: string;
  lat: number;
  lon: number;
  signalEn: string;
  signalAr: string;
  metricEn: string;
  metricAr: string;
  accent?: boolean;
}

export const DECISION_HUBS: GlobeHub[] = [
  {
    id: "october_zayed",
    nameEn: "6th of October & El Sheikh Zayed",
    nameAr: "مدينة 6 أكتوبر والشيخ زايد",
    lat: 30.0131,
    lon: 30.9718,
    signalEn: "Primary Spatial & Feasibility Coverage",
    signalAr: "التغطية الجغرافية ودراسات الجدوى الرئيسية",
    metricEn: "47 ZONES",
    metricAr: "47 موقعاً",
    accent: true,
  },
  {
    id: "arkan",
    nameEn: "Arkan Plaza · Sheikh Zayed",
    nameAr: "أركان بلازا · الشيخ زايد",
    lat: 30.0226,
    lon: 31.0074,
    signalEn: "Commercial Hub & Rent/Buy Index",
    signalAr: "مركز تجاري ومؤشر إيجار وشراء",
    metricEn: "OSM + INDEX",
    metricAr: "OSM + مؤشر",
  },
  {
    id: "hosary",
    nameEn: "Al-Hosary · 6th of October",
    nameAr: "محور الحصري · 6 أكتوبر",
    lat: 29.9729,
    lon: 30.9436,
    signalEn: "High Foot-Traffic Commercial Corridor",
    signalAr: "محور تجاري عالي الكثافة المرورية",
    metricEn: "16 MALLS",
    metricAr: "16 مول",
  },
  {
    id: "smart_village",
    nameEn: "Smart Village · Cairo-Alex Axis",
    nameAr: "القرية الذكية · محور مصر الإسكندرية",
    lat: 30.0714,
    lon: 31.0168,
    signalEn: "Enterprise & Tech District Benchmark",
    signalAr: "نطاق الأعمال والتكنولوجيا",
    metricEn: "12 SECTORS",
    metricAr: "12 قطاعاً",
  },
];

function latLonToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

function isLandApproximate(lat: number, lon: number): boolean {
  if (lat > 15 && lat < 70 && lon > -165 && lon < -55) {
    if (lat < 30 && lon < -105) return false;
    return true;
  }
  if (lat > -55 && lat < 12 && lon > -82 && lon < -34) {
    if (lat < -20 && lon > -50) return false;
    return true;
  }
  if (lat > 36 && lat < 70 && lon > -10 && lon < 40) return true;
  if (lat > -35 && lat < 37 && lon > -18 && lon < 58) {
    if (lat < 5 && lon > 42) return false;
    if (lat < -15 && lon < 12) return false;
    return true;
  }
  if (lat > 8 && lat < 75 && lon >= 40 && lon < 145) {
    if (lat < 20 && lon < 70) return false;
    return true;
  }
  if (lat > -40 && lat < -11 && lon > 113 && lon < 154) return true;
  return false;
}

function supportsWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

export function DecisionGlobe({ arabic }: { arabic: boolean }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeHubId, setActiveHubId] = useState<string>("october_zayed");
  const [fallbackMode, setFallbackMode] = useState<boolean>(false);
  const targetRotationRef = useRef<{ x: number; y: number } | null>(null);

  const activeHub = DECISION_HUBS.find((h) => h.id === activeHubId) ?? DECISION_HUBS[0];

  useEffect(() => {
    const hub = DECISION_HUBS.find((h) => h.id === activeHubId);
    if (!hub) return;
    const targetY = -((hub.lon + 90) * (Math.PI / 180));
    const targetX = hub.lat * 0.48 * (Math.PI / 180);
    targetRotationRef.current = { x: targetX, y: targetY };
  }, [activeHubId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion || !supportsWebGL()) {
      const id = requestAnimationFrame(() => setFallbackMode(true));
      return () => cancelAnimationFrame(id);
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      const id = requestAnimationFrame(() => setFallbackMode(true));
      return () => cancelAnimationFrame(id);
    }

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 520;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.12, 5.1);

    const globeGroup = new THREE.Group();
    globeGroup.rotation.y = -((30.9718 + 90) * (Math.PI / 180));
    globeGroup.rotation.x = 0.26;
    scene.add(globeGroup);

    const RADIUS = 1.64;

    // Core Deep Navy Sphere
    const coreGeo = new THREE.SphereGeometry(RADIUS * 0.985, 64, 64);
    const coreMat = new THREE.MeshPhongMaterial({
      color: new THREE.Color("#0b1026"),
      emissive: new THREE.Color("#141438"),
      specular: new THREE.Color("#7356e8"),
      shininess: 20,
      transparent: true,
      opacity: 0.96,
    });
    globeGroup.add(new THREE.Mesh(coreGeo, coreMat));

    // Atmospheric Fresnel Rim Glow
    const atmosGeo = new THREE.SphereGeometry(RADIUS * 1.13, 48, 48);
    const atmosMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.66 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.2);
          vec3 purple = vec3(0.451, 0.337, 0.910);
          vec3 orange = vec3(1.000, 0.553, 0.329);
          vec3 glow = mix(purple, orange, clamp(vNormal.x * 0.5 + 0.5, 0.0, 1.0));
          gl_FragColor = vec4(glow, 1.0) * intensity * 0.85;
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(atmosGeo, atmosMat));

    // Subtle Geodesic Wireframe Shell
    const wireGeo = new THREE.SphereGeometry(RADIUS * 1.002, 28, 20);
    const wireMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#7356e8"),
      wireframe: true,
      transparent: true,
      opacity: 0.085,
    });
    globeGroup.add(new THREE.Mesh(wireGeo, wireMat));

    // Dot-matrix Earth Landmass Points (highlighting Egypt in Orange)
    const landPositions: number[] = [];
    const landColors: number[] = [];
    const cPurple = new THREE.Color("#8b72f5");
    const cOrange = new THREE.Color("#ff8d54");
    const cIce = new THREE.Color("#cbd5f5");

    const samples = 3600;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < samples; i++) {
      const y = 1 - (i / (samples - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;

      const lat = Math.asin(y) * (180 / Math.PI);
      const lon = Math.atan2(z, -x) * (180 / Math.PI) - 180;
      const normLon = ((lon + 540) % 360) - 180;

      if (isLandApproximate(lat, normLon)) {
        const pos = latLonToVector3(lat, normLon, RADIUS * 1.008);
        landPositions.push(pos.x, pos.y, pos.z);
        const isEgypt = lat > 22 && lat < 32 && normLon > 25 && normLon < 36;
        const mixColor = isEgypt ? cOrange : i % 5 === 0 ? cPurple : cIce;
        landColors.push(mixColor.r, mixColor.g, mixColor.b);
      }
    }

    const landGeo = new THREE.BufferGeometry();
    landGeo.setAttribute("position", new THREE.Float32BufferAttribute(landPositions, 3));
    landGeo.setAttribute("color", new THREE.Float32BufferAttribute(landColors, 3));
    const landMat = new THREE.PointsMaterial({
      size: 0.026,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
    });
    globeGroup.add(new THREE.Points(landGeo, landMat));

    // Egypt Hub Nodes & Pulsing Rings
    const pulseRings: THREE.Mesh[] = [];
    const hubVectors = DECISION_HUBS.map((hub) => ({
      hub,
      vec: latLonToVector3(hub.lat, hub.lon, RADIUS * 1.022),
    }));

    hubVectors.forEach(({ hub, vec }) => {
      const dotGeo = new THREE.SphereGeometry(hub.accent ? 0.048 : 0.032, 16, 16);
      const dotMat = new THREE.MeshBasicMaterial({
        color: hub.accent ? "#ff8d54" : "#9d86ff",
      });
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.position.copy(vec);
      globeGroup.add(dot);

      const ringGeo = new THREE.RingGeometry(0.052, 0.074, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color: hub.accent ? "#ff8d54" : "#7356e8",
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.copy(vec.clone().multiplyScalar(1.004));
      ring.lookAt(vec.clone().multiplyScalar(2));
      globeGroup.add(ring);
      pulseRings.push(ring);
    });

    // Orbital Telemetry Rings & Ambient Data Particles
    const orbitRingGeo = new THREE.RingGeometry(RADIUS * 1.28, RADIUS * 1.286, 96);
    const orbitRingMat = new THREE.MeshBasicMaterial({
      color: "#7356e8",
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.24,
    });
    const orbitRing1 = new THREE.Mesh(orbitRingGeo, orbitRingMat);
    orbitRing1.rotation.x = Math.PI * 0.38;
    orbitRing1.rotation.y = -0.35;
    scene.add(orbitRing1);

    const orbitRing2 = new THREE.Mesh(
      new THREE.RingGeometry(RADIUS * 1.42, RADIUS * 1.424, 96),
      new THREE.MeshBasicMaterial({
        color: "#ff8d54",
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.18,
      })
    );
    orbitRing2.rotation.x = -Math.PI * 0.32;
    orbitRing2.rotation.y = 0.45;
    scene.add(orbitRing2);

    const particleCount = 140;
    const particlePos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = RADIUS * (1.2 + Math.random() * 0.65);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      particlePos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      particlePos[i * 3 + 1] = r * Math.cos(phi);
      particlePos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(particlePos, 3));
    const particleMat = new THREE.PointsMaterial({
      color: "#a794ff",
      size: 0.02,
      transparent: true,
      opacity: 0.55,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const ambientLight = new THREE.AmbientLight("#b8b4e8", 1.15);
    scene.add(ambientLight);
    const keyLight = new THREE.DirectionalLight("#ffffff", 1.8);
    keyLight.position.set(4, 3, 5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight("#ff8d54", 1.1);
    rimLight.position.set(-4, -2, -3);
    scene.add(rimLight);

    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let velX = 0;
    let velY = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      targetRotationRef.current = null;
      renderer.domElement.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      velY = dx * 0.0055;
      velX = dy * 0.004;
      globeGroup.rotation.y += velY;
      globeGroup.rotation.x = Math.max(-0.9, Math.min(0.9, globeGroup.rotation.x + velX));
    };
    const onPointerUp = (e: PointerEvent) => {
      isDragging = false;
      renderer.domElement.releasePointerCapture?.(e.pointerId);
    };

    const domEl = renderer.domElement;
    domEl.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    let isVisible = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!isVisible || document.hidden) return;

      const t = clock.getElapsedTime();

      if (!isDragging) {
        if (targetRotationRef.current) {
          globeGroup.rotation.y += (targetRotationRef.current.y - globeGroup.rotation.y) * 0.045;
          globeGroup.rotation.x += (targetRotationRef.current.x - globeGroup.rotation.x) * 0.045;
          if (
            Math.abs(targetRotationRef.current.y - globeGroup.rotation.y) < 0.003 &&
            Math.abs(targetRotationRef.current.x - globeGroup.rotation.x) < 0.003
          ) {
            targetRotationRef.current = null;
          }
        } else {
          globeGroup.rotation.y += 0.0014 + velY;
          globeGroup.rotation.x = Math.max(-0.9, Math.min(0.9, globeGroup.rotation.x + velX));
          velX *= 0.92;
          velY *= 0.92;
        }
      }

      pulseRings.forEach((ring, i) => {
        const s = 1 + ((t * 0.9 + i * 0.35) % 1) * 0.85;
        ring.scale.set(s, s, 1);
        const mat = ring.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.85 * (1 - ((t * 0.9 + i * 0.35) % 1));
      });

      particles.rotation.y = t * 0.035;
      orbitRing1.rotation.z = t * 0.05;
      orbitRing2.rotation.z = -t * 0.04;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", onResize);
      domEl.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);

      coreGeo.dispose();
      coreMat.dispose();
      atmosGeo.dispose();
      atmosMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      landGeo.dispose();
      landMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      orbitRingGeo.dispose();
      orbitRingMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="globe-stage">
      <div className="globe-ambient-halo" aria-hidden="true" />

      {fallbackMode ? (
        <div className="globe-fallback" aria-label={arabic ? "خريطة مصر التفاعلية" : "Egypt Spatial Decision Network"}>
          <svg viewBox="0 0 400 400" className="globe-fallback-svg" aria-hidden="true">
            <defs>
              <radialGradient id="rdGlobeGrad" cx="40%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#26235c" />
                <stop offset="65%" stopColor="#11152c" />
                <stop offset="100%" stopColor="#080b19" />
              </radialGradient>
            </defs>
            <circle cx="200" cy="200" r="138" fill="url(#rdGlobeGrad)" stroke="#7356e8" strokeOpacity="0.45" strokeWidth="1.5" />
            <ellipse cx="200" cy="200" rx="138" ry="52" fill="none" stroke="#7356e8" strokeOpacity="0.25" strokeDasharray="4 4" />
            <ellipse cx="200" cy="200" rx="58" ry="138" fill="none" stroke="#7356e8" strokeOpacity="0.25" strokeDasharray="4 4" />
            <ellipse cx="200" cy="200" rx="176" ry="74" fill="none" stroke="#ff8d54" strokeOpacity="0.35" transform="rotate(-22 200 200)" />
            <circle cx="204" cy="166" r="7" fill="#ff8d54" />
          </svg>
        </div>
      ) : (
        <div
          ref={mountRef}
          className="globe-canvas-wrap"
          aria-label={arabic ? "كرة أرضية تفاعلية ثلاثية الأبعاد لمحاور مصر" : "Interactive 3D Egypt Spatial Decision Globe"}
        />
      )}

      <div className="globe-hud-card">
        <div className="globe-hud-top">
          <span className="globe-hud-dot" />
          <span className="globe-hud-code">
            EGYPT · {activeHub.lat.toFixed(2)}°N · {activeHub.lon.toFixed(2)}°E
          </span>
          <span className="globe-hud-metric">{arabic ? activeHub.metricAr : activeHub.metricEn}</span>
        </div>
        <div className="globe-hud-title">{arabic ? activeHub.nameAr : activeHub.nameEn}</div>
        <div className="globe-hud-sub">{arabic ? activeHub.signalAr : activeHub.signalEn}</div>
      </div>

      <div className="globe-hub-pills" role="tablist" aria-label={arabic ? "محاور مصر المدعومة" : "Supported Egypt hubs"}>
        {DECISION_HUBS.map((hub) => (
          <button
            key={hub.id}
            type="button"
            role="tab"
            aria-selected={hub.id === activeHubId}
            className={`globe-hub-pill ${hub.id === activeHubId ? "active" : ""}`}
            onClick={() => setActiveHubId(hub.id)}
          >
            {arabic ? hub.nameAr.split(" · ")[0] : hub.nameEn.split(" · ")[0]}
          </button>
        ))}
      </div>
    </div>
  );
}

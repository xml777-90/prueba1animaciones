import * as THREE from "three";

/* =========================
   X MARKET LAB — AI EVOLUTION SPHERE
   Animación narrativa por fases (1950–2026)
   ========================= */

/* ---------- Helpers ---------- */
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => t * t * (3 - 2 * t);

/* ---------- Scene ---------- */
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x081018);

const camera = new THREE.PerspectiveCamera(
  62,
  window.innerWidth / window.innerHeight,
  0.1,
  2500
);
camera.position.set(0, 0, 32);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ---------- Lights ---------- */
scene.add(new THREE.AmbientLight(0xffffff, 0.28));

const keyLight = new THREE.PointLight(0x82d300, 1.35);
keyLight.position.set(12, 10, 14);
scene.add(keyLight);

const rimLight = new THREE.PointLight(0x003a4a, 1.1);
rimLight.position.set(-18, -8, -12);
scene.add(rimLight);

/* ---------- Group (so we can animate as a unit) ---------- */
const root = new THREE.Group();
scene.add(root);

/* ---------- Star dust (very subtle) ---------- */
const dustCount = 1200;
const dustGeo = new THREE.BufferGeometry();
const dustPos = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) {
  const r = 120 * Math.cbrt(Math.random());
  const a = Math.random() * Math.PI * 2;
  const u = Math.acos(2 * Math.random() - 1);
  dustPos[i * 3 + 0] = r * Math.sin(u) * Math.cos(a);
  dustPos[i * 3 + 1] = r * Math.sin(u) * Math.sin(a);
  dustPos[i * 3 + 2] = r * Math.cos(u);
}
dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
const dustMat = new THREE.PointsMaterial({
  color: 0xffffff,
  size: 0.45,
  transparent: true,
  opacity: 0.055,
  depthWrite: false,
});
const dust = new THREE.Points(dustGeo, dustMat);
root.add(dust);

/* ---------- Nodes (max pool) ---------- */
const MAX_NODES = 520;        // pool total
let currentVisibleNodes = 160; // starts small-ish

let targetRadius = 12;
let currentRadius = 12;

const nodeGeo = new THREE.SphereGeometry(0.16, 16, 16);
const nodeMat = new THREE.MeshStandardMaterial({
  color: 0x82d300,
  emissive: 0x82d300,
  emissiveIntensity: 0.55,
  roughness: 0.35,
  metalness: 0.1,
});

const nodes = [];
const nodeVel = []; // subtle motion for "alive" effect

function randomOnSphere(r) {
  const phi = Math.acos(2 * Math.random() - 1);
  const theta = Math.random() * Math.PI * 2;
  return new THREE.Vector3(
    r * Math.sin(phi) * Math.cos(theta),
    r * Math.sin(phi) * Math.sin(theta),
    r * Math.cos(phi)
  );
}

for (let i = 0; i < MAX_NODES; i++) {
  const m = new THREE.Mesh(nodeGeo, nodeMat);
  m.position.copy(randomOnSphere(currentRadius));
  m.visible = i < currentVisibleNodes;
  nodes.push(m);
  nodeVel.push(new THREE.Vector3(
    (Math.random() - 0.5) * 0.002,
    (Math.random() - 0.5) * 0.002,
    (Math.random() - 0.5) * 0.002
  ));
  root.add(m);
}

/* ---------- Lines: dynamic (recomputed each frame, but capped) ---------- */
const MAX_LINES = 900;
const lineGeo = new THREE.BufferGeometry();
const linePos = new Float32Array(MAX_LINES * 2 * 3);
lineGeo.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
lineGeo.setDrawRange(0, 0);

const lineMat = new THREE.LineBasicMaterial({
  color: 0x003a4a,
  transparent: true,
  opacity: 0.55,
  depthWrite: false,
});
const lines = new THREE.LineSegments(lineGeo, lineMat);
root.add(lines);

/* ---------- Regulation ring (appears later) ---------- */
const ringGeo = new THREE.TorusGeometry(15.5, 0.06, 16, 220);
const ringMat = new THREE.MeshBasicMaterial({
  color: 0x7b7b7b,
  transparent: true,
  opacity: 0.0,
});
const ring = new THREE.Mesh(ringGeo, ringMat);
ring.rotation.x = Math.PI / 2.6;
root.add(ring);

/* ---------- Timeline phases ---------- */
/*
  Cada fase controla:
  - visibleNodes
  - radius
  - linkDistance (densidad conexiones)
  - pulseSpeed / pulseStrength
  - ringOpacity (regulación)
*/
const PHASES = [
  { label: "1950–1989 · Orígenes", nodes: 60,  radius: 10.5, link: 3.2, pulse: 0.25, ring: 0.00 },
  { label: "1990–2009 · Datos+Compute", nodes: 110, radius: 11.3, link: 3.6, pulse: 0.35, ring: 0.00 },
  { label: "2010–2016 · Deep Learning", nodes: 170, radius: 12.0, link: 4.1, pulse: 0.45, ring: 0.00 },
  { label: "2017–2019 · Transformers", nodes: 240, radius: 12.8, link: 4.6, pulse: 0.65, ring: 0.00 },
  { label: "2020–2024 · Explosión", nodes: 360, radius: 13.8, link: 5.2, pulse: 0.95, ring: 0.55 },
  { label: "2025–2026 · Orquestación", nodes: 460, radius: 14.6, link: 6.0, pulse: 1.10, ring: 0.75 },
];

let phaseIndex = 0;
let phaseT = 0;           // 0..1 transition between phases
const PHASE_SECONDS = 10; // duration per phase
let lastTime = performance.now();

/* ---------- UI label (optional but useful) ---------- */
const badge = document.createElement("div");
badge.style.position = "fixed";
badge.style.left = "28px";
badge.style.bottom = "26px";
badge.style.padding = "10px 12px";
badge.style.borderRadius = "12px";
badge.style.background = "rgba(0,0,0,0.45)";
badge.style.color = "white";
badge.style.fontFamily = "Arial, sans-serif";
badge.style.fontSize = "12px";
badge.style.letterSpacing = "0.06em";
badge.style.backdropFilter = "blur(10px)";
badge.style.opacity = "0.9";
badge.innerText = PHASES[0].label;
document.body.appendChild(badge);

/* ---------- Camera: cinematic orbit ---------- */
let camAngle = 0;

/* ---------- Build dynamic links ---------- */
function rebuildLinks(visibleCount, maxDist) {
  // We cap links to MAX_LINES; use a simple greedy strategy
  let write = 0;
  const positions = lineGeo.attributes.position.array;

  // sample pairs rather than O(n^2) full scan (performance)
  // We'll attempt a fixed number of random pair checks
  const attempts = Math.min(visibleCount * 45, 12000);
  for (let k = 0; k < attempts && write < MAX_LINES * 2; k++) {
    const i = Math.floor(Math.random() * visibleCount);
    const j = Math.floor(Math.random() * visibleCount);
    if (i === j) continue;

    const a = nodes[i].position;
    const b = nodes[j].position;
    const d = a.distanceTo(b);
    if (d > maxDist) continue;

    // Write segment a->b
    positions[write * 3 + 0] = a.x;
    positions[write * 3 + 1] = a.y;
    positions[write * 3 + 2] = a.z;

    positions[(write + 1) * 3 + 0] = b.x;
    positions[(write + 1) * 3 + 1] = b.y;
    positions[(write + 1) * 3 + 2] = b.z;

    write += 2;
  }

  lineGeo.setDrawRange(0, write);
  lineGeo.attributes.position.needsUpdate = true;
}

/* ---------- Phase apply (smooth) ---------- */
function applyPhase(from, to, t) {
  const s = smoothstep(t);

  const vNodes = Math.round(lerp(from.nodes, to.nodes, s));
  const vRadius = lerp(from.radius, to.radius, s);
  const vLink = lerp(from.link, to.link, s);
  const vPulse = lerp(from.pulse, to.pulse, s);
  const vRing = lerp(from.ring, to.ring, s);

  // Nodes visibility target
  currentVisibleNodes = vNodes;

  // Radius (we pull nodes toward new radius smoothly)
  targetRadius = vRadius;

  // Pulse controls emissive intensity + subtle size illusion via scale
  const pulseBase = 0.35 + vPulse * 0.35;
  nodeMat.emissiveIntensity = pulseBase;

  // Lines visibility via opacity
  lineMat.opacity = 0.28 + vPulse * 0.35;

  // Regulation ring
  ringMat.opacity = vRing;

  // Rebuild links for this phase
  rebuildLinks(currentVisibleNodes, vLink);

  // Label update at phase boundary (soft update)
  badge.innerText = to.label;
}

/* ---------- Animate ---------- */
function animate() {
  const now = performance.now();
  const dt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;

  // Phase time
  phaseT += dt / PHASE_SECONDS;
  if (phaseT >= 1) {
    phaseT = 0;
    phaseIndex = (phaseIndex + 1) % (PHASES.length - 1); // loop until last transition to last
  }

  const from = PHASES[phaseIndex];
  const to = PHASES[phaseIndex + 1];
  applyPhase(from, to, phaseT);

  // Cinematic camera orbit
  camAngle += dt * 0.18;
  const camR = 32.0;
  camera.position.x = Math.cos(camAngle) * camR;
  camera.position.z = Math.sin(camAngle) * camR;
  camera.position.y = Math.sin(camAngle * 0.6) * 3.2;
  camera.lookAt(0, 0, 0);

  // Root slow drift (adds "alive" feel)
  root.rotation.y += dt * 0.12;
  root.rotation.x += dt * 0.04;

  // Dust subtle rotation
  dust.rotation.y += dt * 0.01;

  // Nodes: subtle organic motion + reproject to sphere radius
  currentRadius = lerp(currentRadius, targetRadius, 0.03);

  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    n.visible = i < currentVisibleNodes;

    if (!n.visible) continue;

    // tiny organic jitter
    n.position.addScaledVector(nodeVel[i], 60 * dt);

    // pull back to sphere surface (keeps coherence)
    n.position.normalize().multiplyScalar(currentRadius);

    // micro pulse (feels like compute energy)
    const pulse = 1 + Math.sin(now * 0.0015 + i * 0.02) * 0.015;
    n.scale.setScalar(pulse);
  }

  // Ring motion (regulation rotates like orbit)
  ring.rotation.z += dt * 0.22;

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();
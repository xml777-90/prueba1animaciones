import * as THREE from "three";

/* =========================
   X MARKET LAB — AI EVOLUTION SPHERE
   + Leyenda desplegable (todas las etapas)
   + Símbolo 3D representativo por etapa
   ========================= */

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => t * t * (3 - 2 * t);

/* ---------- Scene ---------- */
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x081018);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 2500);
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

/* ---------- Root group ---------- */
const root = new THREE.Group();
scene.add(root);

/* ---------- Subtle dust ---------- */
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

/* ---------- Nodes pool ---------- */
const MAX_NODES = 520;
let currentVisibleNodes = 160;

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
const nodeVel = [];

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

/* ---------- Dynamic lines ---------- */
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

function rebuildLinks(visibleCount, maxDist) {
  let write = 0;
  const positions = lineGeo.attributes.position.array;

  const attempts = Math.min(visibleCount * 45, 12000);
  for (let k = 0; k < attempts && write < MAX_LINES * 2; k++) {
    const i = Math.floor(Math.random() * visibleCount);
    const j = Math.floor(Math.random() * visibleCount);
    if (i === j) continue;

    const a = nodes[i].position;
    const b = nodes[j].position;
    const d = a.distanceTo(b);
    if (d > maxDist) continue;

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

/* ---------- Regulation ring (later) ---------- */
const ringGeo = new THREE.TorusGeometry(15.5, 0.06, 16, 220);
const ringMat = new THREE.MeshBasicMaterial({
  color: 0x7b7b7b,
  transparent: true,
  opacity: 0.0,
});
const ring = new THREE.Mesh(ringGeo, ringMat);
ring.rotation.x = Math.PI / 2.6;
root.add(ring);

/* ---------- Stage symbol holder ---------- */
const stageSymbol = new THREE.Group();
root.add(stageSymbol);

const symMatGreen = new THREE.MeshStandardMaterial({
  color: 0x82d300,
  emissive: 0x82d300,
  emissiveIntensity: 0.7,
  roughness: 0.4
});
const symMatBlue = new THREE.MeshStandardMaterial({
  color: 0x003a4a,
  emissive: 0x003a4a,
  emissiveIntensity: 0.4,
  roughness: 0.6
});
const symMatGrey = new THREE.MeshStandardMaterial({
  color: 0x7b7b7b,
  emissive: 0x111111,
  emissiveIntensity: 0.1,
  roughness: 0.8
});

function clearStageSymbol() {
  while (stageSymbol.children.length) stageSymbol.remove(stageSymbol.children[0]);
}

function buildStageSymbol(idx) {
  clearStageSymbol();

  // Todos los símbolos se colocan “frente” a cámara en el centro, pero un poco hacia arriba
  stageSymbol.position.set(0, 2.0, 0);

  if (idx === 0) {
    // 1950–1989: Spark (estrella simple)
    const g = new THREE.OctahedronGeometry(1.05, 0);
    const m = new THREE.Mesh(g, symMatGreen);
    stageSymbol.add(m);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.05, 16, 120), symMatBlue);
    halo.rotation.x = Math.PI / 2;
    stageSymbol.add(halo);

  } else if (idx === 1) {
    // 1990–2009: Data ring (anillo de datos)
    const tor = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.16, 18, 200), symMatBlue);
    tor.rotation.x = Math.PI / 2.2;
    stageSymbol.add(tor);

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 18), symMatGreen);
    stageSymbol.add(core);

  } else if (idx === 2) {
    // 2010–2016: Deep learning layers (capas)
    for (let i = 0; i < 5; i++) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.18, 1.7), symMatBlue);
      plate.position.y = -0.7 + i * 0.35;
      plate.rotation.y = i * 0.18;
      stageSymbol.add(plate);
    }
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 18), symMatGreen);
    dot.position.y = 1.1;
    stageSymbol.add(dot);

  } else if (idx === 3) {
    // 2017–2019: Transformer block (bloque)
    const block = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.6, 1.2), symMatGrey);
    stageSymbol.add(block);

    const accent = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.12, 1.25), symMatGreen);
    accent.position.y = 0.9;
    stageSymbol.add(accent);

  } else if (idx === 4) {
    // 2020–2024: Burst (onda expansiva)
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.08, 16, 160), symMatGreen);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.06, 16, 160), symMatBlue);
    ring1.rotation.x = Math.PI / 2;
    ring2.rotation.y = Math.PI / 2;
    stageSymbol.add(ring1);
    stageSymbol.add(ring2);

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 18), symMatGreen);
    stageSymbol.add(core);

  } else if (idx === 5) {
    // 2025–2026: Orchestrator (nodo central + satélites)
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.75, 18, 18), symMatGreen);
    stageSymbol.add(core);

    const satGeo = new THREE.SphereGeometry(0.28, 16, 16);
    const satR = 2.25;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const sat = new THREE.Mesh(satGeo, symMatBlue);
      sat.position.set(Math.cos(a) * satR, Math.sin(a) * 0.6, Math.sin(a) * satR);
      stageSymbol.add(sat);

      const segGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,0,0), sat.position.clone()]);
      const seg = new THREE.Line(segGeo, new THREE.LineBasicMaterial({ color: 0x003a4a, transparent:true, opacity:0.85 }));
      stageSymbol.add(seg);
    }
  }
}

/* ---------- Timeline phases ---------- */
const PHASES = [
  { label: "1950–1989 · Orígenes", nodes: 60,  radius: 10.5, link: 3.2, pulse: 0.25, ring: 0.00, note: "Turing, Dartmouth, sistemas simbólicos" },
  { label: "1990–2009 · Datos+Compute", nodes: 110, radius: 11.3, link: 3.6, pulse: 0.35, ring: 0.00, note: "internet, datasets, GPUs tempranas" },
  { label: "2010–2016 · Deep Learning", nodes: 170, radius: 12.0, link: 4.1, pulse: 0.45, ring: 0.00, note: "CNNs, ImageNet, escalamiento" },
  { label: "2017–2019 · Transformers", nodes: 240, radius: 12.8, link: 4.6, pulse: 0.65, ring: 0.00, note: "Attention, pretrain/finetune, BERT" },
  { label: "2020–2024 · Explosión", nodes: 360, radius: 13.8, link: 5.2, pulse: 0.95, ring: 0.55, note: "LLMs, RLHF, copilots, multimodal" },
  { label: "2025–2026 · Orquestación", nodes: 460, radius: 14.6, link: 6.0, pulse: 1.10, ring: 0.75, note: "agentes, tool-use, gobernanza" },
];

let phaseIndex = 0;
let phaseT = 0;
const PHASE_SECONDS = 10;
let lastTime = performance.now();

/* ---------- Legend UI (collapsible) ---------- */
const legend = document.createElement("div");
legend.style.position = "fixed";
legend.style.left = "24px";
legend.style.bottom = "24px";
legend.style.width = "380px";
legend.style.maxWidth = "calc(100vw - 48px)";
legend.style.background = "rgba(0,0,0,0.45)";
legend.style.border = "1px solid rgba(255,255,255,0.08)";
legend.style.borderRadius = "14px";
legend.style.padding = "12px 12px";
legend.style.color = "white";
legend.style.fontFamily = "Arial, sans-serif";
legend.style.backdropFilter = "blur(10px)";
legend.style.boxShadow = "0 10px 30px rgba(0,0,0,0.35)";
legend.style.userSelect = "none";

const legendHeader = document.createElement("div");
legendHeader.style.display = "flex";
legendHeader.style.alignItems = "center";
legendHeader.style.justifyContent = "space-between";
legendHeader.style.cursor = "pointer";

const legendTitle = document.createElement("div");
legendTitle.innerHTML = `<div style="font-size:12px; letter-spacing:.10em; opacity:.9;">X MARKET LAB · EVOLUCIÓN IA</div>
<div id="legend-current" style="margin-top:4px; font-size:13px; font-weight:700;">${PHASES[0].label}</div>
<div id="legend-note" style="margin-top:6px; font-size:12px; opacity:.72; line-height:1.35;">${PHASES[0].note}</div>`;

const legendToggle = document.createElement("div");
legendToggle.id = "legend-toggle";
legendToggle.style.fontSize = "12px";
legendToggle.style.opacity = "0.85";
legendToggle.style.padding = "6px 10px";
legendToggle.style.borderRadius = "10px";
legendToggle.style.background = "rgba(255,255,255,0.06)";
legendToggle.innerText = "Etapas ▾";

legendHeader.appendChild(legendTitle);
legendHeader.appendChild(legendToggle);
legend.appendChild(legendHeader);

const legendList = document.createElement("div");
legendList.id = "legend-list";
legendList.style.marginTop = "10px";
legendList.style.paddingTop = "10px";
legendList.style.borderTop = "1px solid rgba(255,255,255,0.08)";
legendList.style.display = "none";

function renderLegendList(activeIdx) {
  legendList.innerHTML = "";
  PHASES.forEach((p, i) => {
    const row = document.createElement("div");
    row.style.display = "flex";
    row.style.gap = "10px";
    row.style.padding = "8px 8px";
    row.style.borderRadius = "10px";
    row.style.cursor = "pointer";
    row.style.transition = "all .15s ease";

    const dot = document.createElement("div");
    dot.style.width = "10px";
    dot.style.height = "10px";
    dot.style.borderRadius = "999px";
    dot.style.marginTop = "4px";
    dot.style.background = i === activeIdx ? "#82d300" : "rgba(255,255,255,0.25)";

    const text = document.createElement("div");
    text.innerHTML = `<div style="font-size:12px; font-weight:${i===activeIdx?800:600}; opacity:${i===activeIdx?1:0.85};">${p.label}</div>
                      <div style="font-size:11px; opacity:0.65; margin-top:3px; line-height:1.25;">${p.note}</div>`;

    row.appendChild(dot);
    row.appendChild(text);

    if (i === activeIdx) {
      row.style.background = "rgba(130,211,0,0.10)";
      row.style.border = "1px solid rgba(130,211,0,0.22)";
    } else {
      row.style.background = "rgba(255,255,255,0.03)";
      row.style.border = "1px solid rgba(255,255,255,0.06)";
      row.onmouseenter = () => (row.style.background = "rgba(255,255,255,0.06)");
      row.onmouseleave = () => (row.style.background = "rgba(255,255,255,0.03)");
    }

    row.onclick = () => {
      // Saltar a etapa elegida (sin romper la animación)
      phaseIndex = Math.max(0, Math.min(i, PHASES.length - 2));
      phaseT = 0.001;
      setActivePhaseUI(i);
      buildStageSymbol(i);
    };

    legendList.appendChild(row);
  });
}

let legendOpen = false;
legendHeader.onclick = () => {
  legendOpen = !legendOpen;
  legendList.style.display = legendOpen ? "block" : "none";
  legendToggle.innerText = legendOpen ? "Etapas ▴" : "Etapas ▾";
};

legend.appendChild(legendList);
document.body.appendChild(legend);

function setActivePhaseUI(i) {
  const current = document.getElementById("legend-current");
  const note = document.getElementById("legend-note");
  if (current) current.innerText = PHASES[i].label;
  if (note) note.innerText = PHASES[i].note;
  renderLegendList(i);
}

// Inicial
setActivePhaseUI(0);
buildStageSymbol(0);

/* ---------- Phase apply ---------- */
function applyPhase(from, to, t) {
  const s = smoothstep(t);

  const vNodes = Math.round(lerp(from.nodes, to.nodes, s));
  const vRadius = lerp(from.radius, to.radius, s);
  const vLink = lerp(from.link, to.link, s);
  const vPulse = lerp(from.pulse, to.pulse, s);
  const vRing = lerp(from.ring, to.ring, s);

  currentVisibleNodes = vNodes;
  targetRadius = vRadius;

  const pulseBase = 0.35 + vPulse * 0.35;
  nodeMat.emissiveIntensity = pulseBase;

  lineMat.opacity = 0.28 + vPulse * 0.35;
  ringMat.opacity = vRing;

  rebuildLinks(currentVisibleNodes, vLink);
}

/* ---------- Animate ---------- */
let camAngle = 0;
let lastStageShown = 0;

function animate() {
  const now = performance.now();
  const dt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;

  // timeline
  phaseT += dt / PHASE_SECONDS;
  if (phaseT >= 1) {
    phaseT = 0;
    phaseIndex = (phaseIndex + 1) % (PHASES.length - 1);
    // Cuando cambiamos de etapa, actualiza UI y símbolo (representativo)
    const newStage = phaseIndex; // etapa “desde”
    if (newStage !== lastStageShown) {
      lastStageShown = newStage;
      setActivePhaseUI(newStage);
      buildStageSymbol(newStage);
    }
  }

  const from = PHASES[phaseIndex];
  const to = PHASES[phaseIndex + 1];
  applyPhase(from, to, phaseT);

  // Camera orbit
  camAngle += dt * 0.18;
  const camR = 32.0;
  camera.position.x = Math.cos(camAngle) * camR;
  camera.position.z = Math.sin(camAngle) * camR;
  camera.position.y = Math.sin(camAngle * 0.6) * 3.2;
  camera.lookAt(0, 0, 0);

  // Root drift
  root.rotation.y += dt * 0.12;
  root.rotation.x += dt * 0.04;

  dust.rotation.y += dt * 0.01;

  // Nodes organic motion
  currentRadius = lerp(currentRadius, targetRadius, 0.03);

  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    n.visible = i < currentVisibleNodes;
    if (!n.visible) continue;

    n.position.addScaledVector(nodeVel[i], 60 * dt);
    n.position.normalize().multiplyScalar(currentRadius);

    const pulse = 1 + Math.sin(now * 0.0015 + i * 0.02) * 0.015;
    n.scale.setScalar(pulse);
  }

  // ring motion
  ring.rotation.z += dt * 0.22;

  // Stage symbol: subtle animate
  stageSymbol.rotation.y += dt * 0.35;
  stageSymbol.rotation.x = Math.sin(now * 0.0012) * 0.12;

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();
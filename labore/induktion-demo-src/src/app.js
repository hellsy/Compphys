/* Induktion – Demonstrationsversuche (3D). Bedienung, Darstellung, Messreihe. Physik in physics.js, Aufbauten in scenes.js. */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { M1, R2, M3, MAT, hooks, clamp, TAU, m1Step, m1Reflux, r2Step, r2Switch, r2Reset, r2Peak, m3Step, m3Field } from "./physics.js";
import { sceneMagnet, sceneRing, sceneRails } from "./scenes.js";
import { table, redraw } from "./kit.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const FS = " "; // Ziffernbreites Leerzeichen
/* Zahl mit fester Breite: Vorzeichen (optional), Komma, links mit Ziffernleerzeichen aufgefüllt */
function fx(x, dec, width, signed = false) {
  const r = Math.abs(x) < 0.5 * Math.pow(10, -dec) ? 0 : x;
  let s = Math.abs(r).toFixed(dec).replace(".", ",");
  if (signed) s = (r > 0 ? "+" : r < 0 ? "−" : FS) + s;
  return s.padStart(width, FS);
}
const fmt = (x, d) => (Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x).toFixed(d).replace(".", ",").replace("-", "−");

/* ---------- Farben aus CSS ---------- */
let C = {};
function refreshColors() {
  const cs = getComputedStyle(document.documentElement), g = (n) => cs.getPropertyValue(n).trim();
  C = { surface: g("--surface"), ink: g("--ink"), muted: g("--muted"), line: g("--line"), bg: g("--bg"), grid: g("--grid"), gridStrong: g("--grid-strong"),
    v: g("--c-v"), B: g("--c-b"), F: g("--c-f"), E: g("--c-e"), north: g("--north"), scene: g("--scene"), font: g("--font"), mono: g("--mono") };
}
refreshColors();

/* ---------- 3D-Grundgerüst ---------- */
const canvas = $("#gl"), view = $("#view");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const TOUCH = matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 1;
// Tablets: etwas geringere Auflösung, damit es flüssig bleibt und der Akku hält
renderer.setPixelRatio(Math.min(TOUCH ? 1.5 : 2, window.devicePixelRatio || 1));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 0.9));
const sun = new THREE.DirectionalLight(0xffffff, 1.7);
sun.position.set(0.8, 2.2, 1.4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -1.2, right: 1.2, top: 1.4, bottom: -1.2, near: 0.5, far: 5 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.01;
scene.add(sun);
scene.add(table());
const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 30);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.12;
controls.maxPolarAngle = 1.45; controls.minDistance = 0.25; controls.maxDistance = 3.2;
controls.screenSpacePanning = true;

const SC = { magnet: sceneMagnet(), ring: sceneRing(), leiter: sceneRails() };
for (const k in SC) scene.add(SC[k].group);
const camMem = {};
function applyView(m, reset) {
  const v = (!reset && camMem[m]) || SC[m].view;
  camera.position.copy(v.pos); controls.target.copy(v.target); controls.update();
}
function resize() {
  const r = canvas.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / Math.max(1, r.height);
  // Der waagerechte Bildwinkel bleibt erhalten: auf schmaleren Ansichten wird der senkrechte größer
  // Schmale Ansicht: etwas enger, damit Messgerät und Oszilloskop nicht winzig werden
  const hHalf = Math.atan(Math.tan(19 * Math.PI / 180) * 1.95 * (camera.aspect < 1.5 && mode ? SC[mode].narrowZoom || 1 : 1));
  camera.fov = Math.max(38, Math.min(82, 2 * Math.atan(Math.tan(hHalf) / camera.aspect) * 180 / Math.PI));
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas);

/* ---------- Modus ---------- */
let mode = null;
const KEYS = {
  magnet: "<kbd>Leertaste</kbd> einstecken/herausziehen · <kbd>←</kbd><kbd>→</kbd> · <kbd>U</kbd> umdrehen · Ziehen dreht die Ansicht",
  ring: "<kbd>Leertaste</kbd> ein/aus · <kbd>R</kbd> zurücklegen · <kbd>Z</kbd> Zeitlupe · Ziehen dreht die Ansicht",
  leiter: "<kbd>Leertaste</kbd> durchziehen bzw. Strom ein/aus · <kbd>U</kbd> Feld umpolen · Ziehen dreht die Ansicht",
};
if (TOUCH) {
  const t = "Ein Finger dreht · zwei Finger zoomen und verschieben";
  KEYS.magnet = "Magnet mit dem Finger ziehen · " + t;
  KEYS.ring = "Schalter am Netzgerät antippen · " + t;
  KEYS.leiter = "Stab am Griff ziehen · " + t;
  document.documentElement.classList.add("touch");
}
function setMode(m) {
  if (mode && SC[mode]) camMem[mode] = { pos: camera.position.clone(), target: controls.target.clone() };
  mode = m;
  $$(".tab").forEach((t) => t.setAttribute("aria-selected", t.dataset.mode === m ? "true" : "false"));
  $$("[data-for]").forEach((el) => { el.hidden = el.dataset.for !== m; });
  for (const k in SC) SC[k].group.visible = k === m;
  $("#keys").innerHTML = KEYS[m];
  if (TOUCH) {
    const th = $("#touchHint"); th.textContent = KEYS[m].split(" · ")[0]; th.classList.remove("off");
    clearTimeout(th._t); th._t = setTimeout(() => th.classList.add("off"), 5000);
  }
  resize();
  buildHud();
  if (typeof buildQuick === "function" && $("#quick")) buildQuick();
  applyView(m);
  renderTable();
  try { history.replaceState(null, "", "#" + m); } catch (e) {}
}
$$(".tab").forEach((t) => t.addEventListener("click", () => setMode(t.dataset.mode)));

/* ---------- HUD (Messwerte groß im Bild) ---------- */
const HUD = {
  magnet: [["Tempo v", () => fx(Math.abs(M1.v) * 100, 0, 3) + " cm/s"], ["Spannung U", () => fx(M1.U * 1000, 1, 7, true) + " mV"]],
  ring: [["Strom Spule", () => fx(r2Peak(R2.peakI), 1, 5) + " A"], ["Strom Ring", () => fx(r2Peak(R2.peakIr), 0, 5) + " A"],
    ["Höhe", () => fx(R2.z * 100, 1, 6) + " cm"], ["Temperatur", () => fx(R2.T, 0, 5) + " °C"]],
  leiter: [["Geschwindigkeit v", () => fx(Math.abs(M3.v), 2, 5) + " m/s"], ["Magnetfeld B", () => fx(M3.B, 2, 4) + " T"], ["Länge l", () => fx(M3.l * 100, 0, 3) + " cm"],
    ["Spannung U", () => fx(M3.U * 1000, 1, 6, true) + " mV"],
    ["Kraft F", () => fx(Math.abs(M3.F) * 1000, 0, 4) + " mN"]],
};
let hudEls = [];
function buildHud() {
  const rows = HUD[mode].filter((r) => !(mode === "leiter" && ((r[0] === "Spannung U" && M3.setup === "motor") || (r[0] === "Kraft F" && M3.setup === "mess"))));
  $("#hud").innerHTML = rows.map((r) => `<div><dt>${r[0]}</dt><dd></dd></div>`).join("");
  hudEls = rows.map((r, i) => [r, $("#hud").querySelectorAll("dd")[i]]);
}
function updateHud() {
  for (const [r, el] of hudEls) { const t = r[1](); if (el.textContent !== t) el.textContent = t; }
  if (mode === "leiter" && $("#lFormula").checked && M3.setup === "mess") {
    // Ergebnis einblenden: zusätzliche Zeile mit Formel
    let f = $("#hud").querySelector(".formula-row");
    if (!f) { f = document.createElement("div"); f.className = "formula-row"; f.innerHTML = "<dt>B · l · v</dt><dd></dd>"; $("#hud").appendChild(f); }
    const t = fx(M3.B * M3.l * Math.abs(M3.v) * 1000 * (Math.abs(m3Field(M3.x)) > 1e-6 ? 1 : 0), 1, 6) + " mV";
    const dd = f.querySelector("dd"); if (dd.textContent !== t) dd.textContent = t;
  } else { const f = $("#hud").querySelector(".formula-row"); if (f) f.remove(); }
}

/* ---------- Status ---------- */
function status() {
  if (mode === "magnet") {
    const rel = M1.U / M1.range, sp = Math.abs(M1.v), inside = Math.abs(M1.xm) < (M1.Lc / 2 + M1.Lm / 2);
    if (sp < 0.005 && Math.abs(rel) < 0.02) return inside ? "Magnet ruht in der Spule: keine Spannung" : "Magnet ruht: keine Spannung";
    if (Math.abs(rel) < 0.02) return "Magnet bewegt sich, aber weit weg: kaum Spannung";
    const into = (M1.v > 0) === (M1.xm < 0);
    return (into ? "Magnet wird hineingeschoben" : "Magnet wird herausgezogen") + ": Zeiger schlägt nach " + (rel > 0 ? "rechts" : "links") + " aus";
  }
  if (mode === "ring") {
    const zc = Math.round(R2.z * 100);
    if (R2.mat === "slit" && R2.on && R2.z < 0.005) return "Ring mit Schlitz: kein Strom im Ring, er bleibt liegen";
    if (R2.z < 0.003 && Math.abs(R2.v) < 0.01) {
      if (!R2.on) return R2.zmax > 0.01 ? `Ring gelandet (größte Höhe ${Math.round(R2.zmax * 100)} cm)` : "Ring liegt auf der Spule, Strom aus";
      return R2.zmax > 0.01 ? "Ring liegt wieder, obwohl der Strom weiter fließt" : "Strom fließt, der Ring liegt";
    }
    if (R2.ac && R2.on && Math.abs(R2.v) < 0.15 && R2.z < 0.35) return `Ring schwebt in ${zc} cm Höhe`;
    return R2.v > 0 ? `Ring fliegt nach oben: ${zc} cm` : `Ring fällt: ${zc} cm`;
  }
  const inF = Math.abs(m3Field(M3.x)) > 1e-6;
  if (M3.setup === "motor") {
    if (!M3.Ion) return Math.abs(M3.v) > 0.005 ? "Strom aus, der Stab rollt aus" : "Strom aus: der Stab liegt still";
    if (!inF) return Math.abs(M3.v) > 0.005 ? "Stab hat das Feld verlassen und rollt weiter" : "Stab außerhalb des Feldes: keine Kraft";
    return "Strom im Magnetfeld: der Stab wird nach " + (M3.F > 0 ? "rechts" : "links") + " angetrieben";
  }
  if (Math.abs(M3.v) < 0.005) return inF ? "Stab ruht im Feld: keine Spannung" : "Stab ruht: keine Spannung";
  if (!inF) return "Stab bewegt sich außerhalb des Feldes: keine Spannung";
  return "Stab bewegt sich durch das Feld: Zeiger schlägt nach " + (M3.U > 0 ? "rechts" : "links") + " aus";
}

/* ---------- Bedienung Versuch 1 ---------- */
function m1Go(goal) { M1.osc = false; $("#mOsc").setAttribute("aria-pressed", "false"); M1.auto = goal; M1.touched = true; M1.Umax = 0; }
$("#mIn").addEventListener("click", () => m1Go(0));
$("#mOut").addEventListener("click", () => m1Go(M1.xrest));
$("#mOsc").addEventListener("click", () => {
  M1.osc = !M1.osc; M1.auto = null; M1.touched = true;
  if (M1.osc) { const A = 0.14, c = -0.13; M1.oscT = Math.acos(clamp((c - M1.target) / A, -1, 1)) * A / M1.speed; }
  $("#mOsc").setAttribute("aria-pressed", String(M1.osc));
});
const m1Flip = () => { M1.pol *= -1; m1Reflux(); };
$("#mFlip").addEventListener("click", m1Flip);
const mSpeed = () => { M1.speed = +$("#mSpeed").value / 100; $("#mSpeedOut").textContent = fx(+$("#mSpeed").value, 0, 2) + " cm/s"; };
$("#mSpeed").addEventListener("input", mSpeed); mSpeed();
$$('input[name="mN"]').forEach((el) => el.addEventListener("change", () => { M1.N = +el.value; m1Reflux(); }));
$$('input[name="mR"]').forEach((el) => el.addEventListener("change", () => { M1.range = +el.value; }));

/* ---------- Bedienung Versuch 2 ---------- */
function r2Label() {
  const b = $("#rSwitch"); b.textContent = R2.on ? "Ausschalten" : "Einschalten";
  b.classList.toggle("go", !R2.on); b.classList.toggle("on", R2.on);
}
const r2Toggle = () => { r2Switch(!R2.on); r2Label(); };
SC.ring.onSwitch = r2Toggle;
$("#rSwitch").addEventListener("click", r2Toggle);
$("#rReset").addEventListener("click", () => { r2Reset(); r2Label(); });
$$('input[name="rMat"]').forEach((el) => el.addEventListener("change", () => { R2.mat = el.value; r2Reset(); r2Label(); }));
$$('input[name="rMode"]').forEach((el) => el.addEventListener("change", () => { r2Switch(false); R2.ac = el.value === "ac"; r2Label(); }));
$$('input[name="rSlow"]').forEach((el) => el.addEventListener("change", () => { R2.slow = +el.value; }));
const rI = () => { R2.I0 = +$("#rI").value; $("#rIOut").textContent = fx(R2.I0, 1, 4) + " A"; };
$("#rI").addEventListener("input", rI); rI();

/* ---------- Bedienung Versuch 3 ---------- */
const m3Go = (goal) => { M3.auto = goal; M3.touched = true; };
$("#lGo").addEventListener("click", () => m3Go(M3.xmax - 0.04));
$("#lBack").addEventListener("click", () => m3Go(M3.xmin + 0.06));
$("#lFlipB").addEventListener("click", () => { M3.bs *= -1; });
function m3IonLabel() { const b = $("#lIon"); b.textContent = M3.Ion ? "Strom ausschalten" : "Strom einschalten"; b.classList.toggle("go", !M3.Ion); b.classList.toggle("on", M3.Ion); }
const m3Ion = () => { M3.Ion = !M3.Ion; M3.touched = true; m3IonLabel(); };
SC.leiter.onSwitch = () => { if (M3.setup === "motor") m3Ion(); };
function m3Setup(v) {
  M3.setup = v; M3.Ion = false; M3.auto = null; M3.v = 0; M3.run = null;
  M3.x = M3.target = v === "motor" ? -0.12 : -0.34;
  $$("[data-setup]").forEach((el) => { if (el.dataset.setup === v) el.removeAttribute("data-off"); else el.setAttribute("data-off", ""); });
  m3IonLabel(); if (mode === "leiter") buildHud();
}
$$('input[name="lSetup"]').forEach((el) => el.addEventListener("change", () => m3Setup(el.value)));
$("#lIon").addEventListener("click", m3Ion);
$("#lIflip").addEventListener("click", () => { M3.Is *= -1; });
$("#lPark").addEventListener("click", () => { M3.Ion = false; m3IonLabel(); M3.v = 0; M3.x = M3.target = -0.12; });
const lOut = () => {
  M3.I = +$("#lI").value; M3.vset = +$("#lV").value / 100; M3.B = +$("#lB").value; M3.l = +$("#lL").value;
  $("#lIOut").textContent = fx(M3.I, 0, 2) + " A";
  $("#lVOut").textContent = fx(M3.vset, 2, 4) + " m/s";
  $("#lBOut").textContent = fx(M3.B, 2, 4) + " T";
  $("#lLOut").textContent = fx(M3.l * 100, 0, 2) + " cm";
};
["#lI", "#lV", "#lB", "#lL"].forEach((id) => $(id).addEventListener("input", lOut)); lOut();
$$('input[name="lR"]').forEach((el) => el.addEventListener("change", () => { M3.range = +el.value; }));
m3Setup("mess");

/* ---------- Ziehen und Klicken im 3D-Bild ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let drag = null;
function pointerRay(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
}
function hitList(list) {
  const objs = list.map((d) => d.obj);
  const hits = ray.intersectObjects(objs, true);
  if (!hits.length) return null;
  let o = hits[0].object;
  while (o && !objs.includes(o)) o = o.parent;
  return { item: list[objs.indexOf(o)], point: hits[0].point };
}
canvas.addEventListener("pointerdown", (e) => {
  pointerRay(e);
  const S = SC[mode];
  const c = hitList(S.click);
  if (c) { c.item.fn(); e.preventDefault(); e.stopImmediatePropagation(); return; }
  const d = hitList(S.drag);
  if (d) {
    // Zieh-Ebene: enthält die x-Achse durch den Treffpunkt, möglichst quer zur Blickrichtung
    const dir = new THREE.Vector3().subVectors(d.point, camera.position);
    const n = new THREE.Vector3(0, dir.y, dir.z).normalize();
    if (n.lengthSq() < 0.5) n.set(0, 1, 0);
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, d.point);
    drag = { item: d.item, plane, off: d.item.get() - d.point.x };
    d.item.start();
    controls.enabled = false;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
  }
  // Treffer: OrbitControls bekommt das Ereignis nicht, die Ansicht dreht sich also nicht mit
  if (c || d) e.stopImmediatePropagation();
}, { capture: true });
canvas.addEventListener("pointermove", (e) => {
  pointerRay(e);
  if (drag) {
    const p = new THREE.Vector3();
    if (ray.ray.intersectPlane(drag.plane, p)) drag.item.set(p.x + drag.off);
    return;
  }
  const S = SC[mode];
  canvas.style.cursor = hitList(S.click) ? "pointer" : hitList(S.drag) ? "grab" : "default";
});
const endDrag = () => { if (drag) { drag.item.end(); drag = null; controls.enabled = true; canvas.style.cursor = "default"; } };
canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", endDrag);
/* Tafel groß: jede Tafel unten bekommt einen Knopf, der sie über das ganze Fenster legt */
let pmax = null;
const backdrop = document.createElement("div"); backdrop.className = "pmax-backdrop"; backdrop.hidden = true; document.body.appendChild(backdrop);
function setPmax(panel) {
  if (pmax) { pmax.classList.remove("pmax"); pmax.querySelector(".pbig").innerHTML = "⤢"; pmax.querySelector(".pbig").title = "Groß anzeigen"; }
  pmax = panel;
  if (pmax) { pmax.classList.add("pmax"); pmax.querySelector(".pbig").innerHTML = "✕ Schließen"; pmax.querySelector(".pbig").title = "Schließen (Esc)"; }
  backdrop.hidden = !pmax;
  drawPlots();
}
backdrop.addEventListener("click", () => setPmax(null));
$$(".bottom .panel").forEach((p) => {
  const b = document.createElement("button"); b.type = "button"; b.className = "btn sm pbig"; b.innerHTML = "⤢"; b.title = "Groß anzeigen";
  b.addEventListener("click", () => setPmax(pmax === p ? null : p));
  const ph = p.querySelector(".ph"); (ph.querySelector(".row") || ph).appendChild(b);
});
/* Griff zwischen Bild und unterem Bereich (schmales Fenster): Höhe ziehen, wird gemerkt */
{
  const sp = $("#split"), main = $(".main");
  const saved = +localStorage.getItem("induktionDemoLower");
  if (saved) main.style.setProperty("--lower", saved + "px");
  let drag = null;
  sp.addEventListener("pointerdown", (e) => { drag = { y: e.clientY, h: $(".bottom").getBoundingClientRect().height }; sp.setPointerCapture(e.pointerId); sp.classList.add("on"); e.preventDefault(); });
  sp.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const max = main.getBoundingClientRect().height - 200;
    const h = clamp(drag.h + drag.y - e.clientY, 150, Math.max(150, max));
    main.style.setProperty("--lower", Math.round(h) + "px");
  });
  const up = () => { if (!drag) return; drag = null; sp.classList.remove("on"); localStorage.setItem("induktionDemoLower", parseInt(main.style.getPropertyValue("--lower")) || 0); };
  sp.addEventListener("pointerup", up); sp.addEventListener("pointercancel", up);
  sp.addEventListener("dblclick", () => { main.style.removeProperty("--lower"); localStorage.removeItem("induktionDemoLower"); });
}
/* Bild groß: alles außer dem Versuch ausblenden */
function toggleBig(on = !$("#app").classList.contains("big")) {
  $("#app").classList.toggle("big", on);
  $("#btnBig").innerHTML = on ? '⤡<span class="vl"> Verkleinern</span>' : '⤢<span class="vl"> Bild groß</span>';
  $("#btnBig").title = on ? "Zurück zur normalen Ansicht (Taste B oder Esc)" : "Nur das Bild zeigen (Taste B)";
}
$("#btnBig").addEventListener("click", () => toggleBig());
$("#btnCam").addEventListener("click", () => { delete camMem[mode]; applyView(mode, true); });

/* ---------- Tastatur ---------- */
document.addEventListener("keydown", (e) => {
  if (e.target.closest && e.target.closest("input[type=range]") && e.key.startsWith("Arrow")) return;
  const k = e.key;
  if (k === "f" || k === "F") { toggleFull(); return; }
  if (k === "b" || k === "B") { toggleBig(); return; }
  if (k === "Escape" && pmax) { setPmax(null); return; }
  if (k === "Escape" && $("#app").classList.contains("big")) { toggleBig(false); return; }
  if (k === "1") return setMode("magnet");
  if (k === "2") return setMode("ring");
  if (k === "3") return setMode("leiter");
  if (mode === "magnet") {
    if (k === " ") { e.preventDefault(); m1Go(M1.target > M1.xrest + 0.05 ? M1.xrest : 0); }
    else if (k === "ArrowRight") { e.preventDefault(); m1Go(clamp(M1.target + 0.04, M1.xmin, M1.xmax)); }
    else if (k === "ArrowLeft") { e.preventDefault(); m1Go(clamp(M1.target - 0.04, M1.xmin, M1.xmax)); }
    else if (k === "u" || k === "U") m1Flip();
  } else if (mode === "ring") {
    if (k === " ") { e.preventDefault(); r2Toggle(); }
    else if (k === "r" || k === "R") { r2Reset(); r2Label(); }
    else if (k === "z" || k === "Z") {
      const order = ["1", "0.2", "0.05"], nx = order[(order.indexOf(String(R2.slow)) + 1) % 3];
      $$('input[name="rSlow"]').forEach((el) => { el.checked = el.value === nx; }); R2.slow = +nx;
    }
  } else {
    if (k === " ") { e.preventDefault(); if (M3.setup === "motor") m3Ion(); else m3Go(M3.target < 0 ? M3.xmax - 0.04 : M3.xmin + 0.06); }
    else if (k === "ArrowRight" && M3.setup === "mess") { e.preventDefault(); m3Go(clamp(M3.target + 0.05, M3.xmin, M3.xmax)); }
    else if (k === "ArrowLeft" && M3.setup === "mess") { e.preventDefault(); m3Go(clamp(M3.target - 0.05, M3.xmin, M3.xmax)); }
    else if (k === "u" || k === "U") M3.bs *= -1;
  }
});
$$("button").forEach((b) => b.addEventListener("keydown", (e) => { if (e.key === " ") e.preventDefault(); }));

/* ---------- Vollbild, Farben, Ablauf ---------- */
function toggleFull() {
  const app = $("#app"), cur = document.fullscreenElement || document.webkitFullscreenElement;
  if (cur) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else if (app.requestFullscreen) app.requestFullscreen().catch(() => {});
  else if (app.webkitRequestFullscreen) app.webkitRequestFullscreen();
}
// Ohne Vollbild-Unterstützung (z. B. iPhone, Web-App vom Home-Bildschirm) den Knopf ausblenden
if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) $("#btnFull").hidden = true;
/* Hochformat und schmales Fenster: Einstellungen, Messkurven, Auswertung und Tabelle über Reiter */
const NARROW = matchMedia("(max-width: 699px)");
function showP(p) {
  $$("#ptabs button").forEach((x) => x.setAttribute("aria-selected", x.dataset.p === p ? "true" : "false"));
  $(".main").dataset.show = p;
  if (mode) drawPlots();
}
$$("#ptabs button").forEach((b) => b.addEventListener("click", () => showP(b.dataset.p)));
// Im schmalen Fenster ist die Kurve schon im Oszilloskop zu sehen: unten zuerst die Tabelle
showP(NARROW.matches ? "table" : "curves");
NARROW.addEventListener("change", () => { if (!NARROW.matches && $(".main").dataset.show === "side") showP("curves"); });

/* Schnellregler unter dem Bild (schmales Fenster): Kopien der wichtigsten Bedienelemente, mit dem Original verbunden */
const QUICK = {
  magnet: ["#mIn", "#mOut", "#mSpeed"],
  ring: ["#rSwitch", "#rI"],
  leiter: ["#lGo", "#lBack", "#lIon", "#lV", "#lB", "#lI"],
};
const quickItems = [];
function buildQuick() {
  const q = $("#quick"); q.innerHTML = ""; quickItems.length = 0;
  const btns = document.createElement("div"); btns.className = "q-btns";
  for (const id of QUICK[mode]) {
    const src = $(id);
    if (src.tagName === "BUTTON") {
      const b = document.createElement("button"); b.type = "button";
      b.addEventListener("click", () => src.click());
      btns.appendChild(b); quickItems.push({ src, el: b, kind: "btn" });
    } else {
      const ctl = src.closest(".ctl"), head = src.previousElementSibling;
      const w = document.createElement("label"); w.className = "q-range";
      const name = head.querySelector("span").textContent.replace(/ \(.*\)$/, "").replace(" in der Spule", "");
      w.innerHTML = `<span class="q-name"></span><output></output>`;
      w.querySelector(".q-name").textContent = name;
      const r = src.cloneNode(); r.removeAttribute("id");
      r.addEventListener("input", () => { src.value = r.value; src.dispatchEvent(new Event("input", { bubbles: true })); });
      w.appendChild(r);
      q.appendChild(w); quickItems.push({ src, el: w, r, out: w.querySelector("output"), srcOut: head.querySelector("output"), kind: "range" });
    }
  }
  q.prepend(btns);
  syncQuick();
}
function syncQuick() {
  for (const it of quickItems) {
    it.el.hidden = !!it.src.closest("[hidden], [data-off]");
    if (it.kind === "btn") {
      if (it.el.innerHTML !== it.src.innerHTML) it.el.innerHTML = it.src.innerHTML;
      const cls = "btn " + (it.src.classList.contains("go") ? "go " : "") + (it.src.classList.contains("on") ? "on" : "");
      if (it.el.className !== cls) it.el.className = cls;
    } else {
      if (document.activeElement !== it.r && it.r.value !== it.src.value) it.r.value = it.src.value;
      if (it.out.textContent !== it.srcOut.textContent) it.out.textContent = it.srcOut.textContent;
    }
  }
}
$("#btnFull").addEventListener("click", toggleFull);
function applyTheme() {
  refreshColors();
  scene.background = new THREE.Color(C.scene);
  $("#btnTheme").textContent = document.documentElement.dataset.theme === "dark" ? "Hell" : "Dunkel";
}
$("#btnTheme").addEventListener("click", () => {
  document.documentElement.dataset.theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme();
});
if (matchMedia("(prefers-color-scheme: dark)").matches) document.documentElement.dataset.theme = "dark";
applyTheme();
const guide = (open) => {
  $("#drawer").hidden = !open; $("#btnGuide").setAttribute("aria-pressed", String(open));
  if (open && NARROW.matches) showP("side");
};
$("#btnGuide").addEventListener("click", () => guide($("#drawer").hidden));
$("#drawerClose").addEventListener("click", () => guide(false));

/* ======================================================================
   Messreihe: Tabelle, Messkurven (live), Auswertung
   ====================================================================== */
const MEAS = { magnet: [], ring: [], leiter: [] };
hooks.addMeas = (m, item) => { MEAS[m].push(item); if (m === mode) renderTable(); };
const xVar = () => ($('input[name="xVar"]:checked') || { value: "v" }).value;
$$('input[name="xVar"]').forEach((el) => el.addEventListener("change", renderTable));
const MCFG = {
  magnet: {
    cols: [["Nr.", 1], ["Richtung", 1], ["v in cm/s"], ["N"], ["U<sub>max</sub> in mV"], ["∫U dt in mV·s"]],
    row: (m) => [m.dir, fmt(m.v * 100, 0), m.N, (m.U > 0 ? "+" : "") + fmt(m.U * 1000, 1), (m.area > 0 ? "+" : "") + fmt(m.area * 1000, 2)],
    curves: "Messkurven U(t) <small>· live und letzte Versuche</small>", cy: "U in mV", cyScale: 1000, sym: true,
    sc: () => "Auswertung |U<sub>max</sub>| über v <small>· Farbe = Windungen</small>", xl: () => "v in cm/s", yl: "|U max| in mV", unit: () => "mV/(cm/s)",
    x: (m) => m.v * 100, y: (m) => Math.abs(m.U) * 1000, key: (m) => m.N + " Windungen", fit: true,
    label: (m) => `${fmt(m.v * 100, 0)} cm/s, ${m.N} Wdg.`,
    empty: "Noch keine Messwerte. Magnet einstecken oder herausziehen: Jeder Versuch kommt automatisch hierher.",
    live: () => M1.run && M1.run.curve, xmax0: 80,
  },
  ring: {
    cols: [["Nr.", 1], ["Ring", 1], ["Strom", 1], ["I in A"], ["h<sub>max</sub> in cm"], ["schwebt in cm"], ["I<sub>Ring</sub> in A"]],
    row: (m) => [MAT[m.mat].short, m.ac ? "~" : "=", fmt(m.I0, 1), fmt(m.h * 100, 1), m.hover == null ? "–" : fmt(m.hover * 100, 1), fmt(m.Ir, 0)],
    curves: "Messkurven h(t) <small>· Flug des Rings</small>", cy: "h in cm", cyScale: 100, sym: false,
    sc: () => "Auswertung Sprunghöhe über I <small>· offen = Wechselstrom</small>", xl: () => "I in A", yl: "h max in cm", unit: () => "",
    x: (m) => m.I0, y: (m) => m.h * 100, key: (m) => MAT[m.mat].short + (m.ac ? " ~" : " ="), fit: false,
    label: (m) => `${MAT[m.mat].short}, ${fmt(m.I0, 1)} A ${m.ac ? "~" : "="}`,
    empty: "Noch keine Messwerte. Einschalten: Jeder Sprung kommt automatisch hierher (beim Landen oder Ausschalten).",
    live: () => R2.run && R2.run.curve, xmax0: 10,
  },
  leiter: {
    cols: [["Nr.", 1], ["Richt.", 1], ["v in m/s"], ["B in T"], ["l in cm"], ["U in mV"]],
    row: (m) => [m.dir, fmt(m.v, 2), fmt(Math.abs(m.B), 2), fmt(m.l * 100, 0), (m.U > 0 ? "+" : "") + fmt(m.U * 1000, 1)],
    curves: "Messkurven U(t) <small>· live und letzte Versuche</small>", cy: "U in mV", cyScale: 1000, sym: true,
    sc: () => ({ v: "Auswertung |U| über v <small>· Farbe = gleiche B, l</small>", B: "Auswertung |U| über B <small>· Farbe = gleiche v, l</small>", l: "Auswertung |U| über l <small>· Farbe = gleiche v, B</small>" })[xVar()],
    xl: () => ({ v: "v in m/s", B: "B in T", l: "l in cm" })[xVar()], yl: "|U| in mV",
    unit: () => ({ v: "mV/(m/s)", B: "mV/T", l: "mV/cm" })[xVar()],
    x: (m) => ({ v: m.v, B: Math.abs(m.B), l: m.l * 100 })[xVar()], y: (m) => Math.abs(m.U) * 1000,
    key: (m) => {
      const v = `v ${fmt(Math.round(m.v * 20) / 20, 2)}`, B = `B ${fmt(Math.abs(m.B), 2)}`, l = `l ${fmt(m.l * 100, 0)}`;
      return { v: B + ", " + l, B: v + ", " + l, l: v + ", " + B }[xVar()];
    },
    fit: true, label: (m) => `${fmt(m.v, 2)} m/s, ${fmt(Math.abs(m.B), 2)} T, ${fmt(m.l * 100, 0)} cm`,
    empty: "Noch keine Messwerte. Aufbau „Messgerät“, Stab durchziehen: Jeder Durchgang kommt automatisch hierher. Pro Messreihe nur eine Größe ändern.",
    live: () => M3.setup === "mess" && M3.run && M3.run.curve, xmax0: () => ({ v: 2, B: 0.5, l: 20 })[xVar()],
  },
};
function renderTable() {
  const cfg = MCFG[mode], list = MEAS[mode];
  $("#pCurvesTitle").innerHTML = cfg.curves; $("#pScTitle").innerHTML = cfg.sc();
  $("#fitWrap").hidden = !cfg.fit; $("#xWrap").hidden = mode !== "leiter";
  $("#measEmpty").textContent = list.length ? "" : cfg.empty; $("#measEmpty").hidden = !!list.length;
  const t = $("#mtable");
  if (!list.length) { t.innerHTML = ""; return; }
  let h = "<thead><tr>" + cfg.cols.map((c) => `<th${c[1] ? ' class="l"' : ""}>${c[0]}</th>`).join("") + "</tr></thead><tbody>";
  list.forEach((m, i) => {
    const cells = [i + 1, ...cfg.row(m)];
    h += `<tr${i === list.length - 1 ? ' class="new"' : ""}>` + cells.map((c, j) => `<td${cfg.cols[j][1] ? ' class="l"' : ""}>${c}</td>`).join("") + "</tr>";
  });
  t.innerHTML = h + "</tbody>";
  const wrap = t.parentElement; wrap.scrollTop = wrap.scrollHeight;
}
$("#measUndo").addEventListener("click", () => { MEAS[mode].pop(); renderTable(); });
$("#measClear").addEventListener("click", () => { MEAS[mode] = []; renderTable(); });
$("#measCopy").addEventListener("click", () => {
  const cfg = MCFG[mode];
  const txt = [cfg.cols.map((c) => c[0].replace(/<\/?sub>/g, "")).join("\t"), ...MEAS[mode].map((m, i) => [i + 1, ...cfg.row(m)].join("\t"))].join("\n");
  const ok = () => { $("#measCopy").textContent = "Kopiert ✓"; setTimeout(() => { $("#measCopy").textContent = "Kopieren"; }, 1500); };
  if (navigator.clipboard) navigator.clipboard.writeText(txt).then(ok, () => {});
});

function fitCanvas(c) {
  const r = c.getBoundingClientRect(), d = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0);
  return [g, r.width, r.height];
}
function niceStep(range, n) {
  const raw = range / n, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p;
}
// T: oberer Rand; darüber stehen Legende bzw. Steigungen, damit nichts über den Kurven liegt
function axes(g, w, h, x0, x1, y0, y1, xl, yl, T = 8) {
  const L = 48, R = 10, B = 30;
  const px = (x) => L + (x - x0) / (x1 - x0) * (w - L - R), py = (y) => h - B - (y - y0) / (y1 - y0) * (h - T - B);
  g.font = `500 11px ${C.mono}`; g.lineWidth = 1;
  const sx = niceStep(x1 - x0, Math.max(3, Math.floor((w - L) / 70))), sy = niceStep(y1 - y0, Math.max(3, Math.floor((h - B) / 34)));
  const dec = (s) => (s < 0.1 ? 2 : s < 1 ? 1 : 0);
  g.textAlign = "center"; g.textBaseline = "top";
  for (let x = Math.ceil(x0 / sx - 1e-9) * sx; x <= x1 + 1e-9; x += sx) {
    g.strokeStyle = C.grid; g.beginPath(); g.moveTo(px(x), T); g.lineTo(px(x), h - B); g.stroke();
    g.fillStyle = C.muted; g.fillText(fmt(x, dec(sx)), px(x), h - B + 4);
  }
  g.textAlign = "right"; g.textBaseline = "middle";
  for (let y = Math.ceil(y0 / sy - 1e-9) * sy; y <= y1 + 1e-9; y += sy) {
    g.strokeStyle = Math.abs(y) < 1e-9 ? C.gridStrong : C.grid; g.beginPath(); g.moveTo(L, py(y)); g.lineTo(w - R, py(y)); g.stroke();
    g.fillStyle = C.muted; g.fillText(fmt(y, dec(sy)), L - 5, py(y));
  }
  g.strokeStyle = C.muted; g.beginPath(); g.moveTo(L, T); g.lineTo(L, h - B); g.lineTo(w - R, h - B); g.stroke();
  g.fillStyle = C.ink; g.font = `600 11.5px ${C.font}`; g.textAlign = "right"; g.textBaseline = "bottom";
  g.fillText(xl, w - R, h - 1);
  g.save(); g.translate(11, T); g.rotate(-Math.PI / 2); g.textAlign = "right"; g.textBaseline = "middle"; g.fillText(yl, 0, 0); g.restore();
  return { px, py };
}
// Skalen der Messkurven nur vergrößern, nicht bei jedem Bild neu (sonst springt die Achse)
const curveScale = { magnet: null, ring: null, leiter: null };
function drawPlots() {
  const cfg = MCFG[mode], list = MEAS[mode];
  drawCurves($("#pCurves"), cfg, list, true);
  drawScatter(cfg, list);
  drawScope(cfg);
}
/* Oszilloskop im Messgerät: läuft wie ein echtes Oszilloskop über die letzten 4 s.
   Speicher: hört das Signal auf, bleiben die letzten 4 s (mehrere Ausschläge) stehen, bis das nächste Signal kommt. */
const OSZ = { T: 4, hist: [], t: 0, snap: null, quiet: 0, sig: false, mode: null };
function oszStep(dt) {
  if (OSZ.mode !== mode) { OSZ.mode = mode; OSZ.hist = []; OSZ.snap = null; OSZ.sig = false; }
  const U = mode === "magnet" ? M1.U : mode === "leiter" ? M3.U : 0;
  OSZ.t += dt; OSZ.hist.push([OSZ.t, U]);
  while (OSZ.hist.length && OSZ.hist[0][0] < OSZ.t - OSZ.T - 0.2) OSZ.hist.shift();
  if (Math.abs(U) > 0.0005) { OSZ.sig = true; OSZ.quiet = 0; OSZ.snap = null; }
  else if (OSZ.sig && (OSZ.quiet += dt) > 0.6) { OSZ.snap = { hist: OSZ.hist.slice(), t: OSZ.t }; OSZ.sig = false; }
}
function drawScope(cfg) {
  const tex = SC[mode].scope;
  if (!tex) return;
  const cs = curveScale[mode] || { t: 1, y: 5 };
  const src = OSZ.snap || { hist: OSZ.hist, t: OSZ.t };
  redraw(tex, (g, w, h) => {
    g.fillStyle = "#0c1712"; g.fillRect(0, 0, w, h);
    const L = 10, R = 10, T = 34, B = 10, px = (t) => w - R - (src.t - t) / OSZ.T * (w - L - R), py = (y) => T + (h - T - B) / 2 - y / cs.y * (h - T - B) / 2;
    g.strokeStyle = "rgba(120,220,160,0.16)"; g.lineWidth = 2;
    for (let i = 0; i <= 10; i++) { const x = L + (w - L - R) * i / 10; g.beginPath(); g.moveTo(x, T); g.lineTo(x, h - B); g.stroke(); }
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(L, py(cs.y * i / 2)); g.lineTo(w - R, py(cs.y * i / 2)); g.stroke(); }
    g.strokeStyle = "rgba(120,220,160,0.4)"; g.beginPath(); g.moveTo(L, py(0)); g.lineTo(w - R, py(0)); g.stroke();
    g.save(); g.beginPath(); g.rect(L, T - 4, w - L - R, h - T - B + 8); g.clip();
    g.strokeStyle = "#8dffb8"; g.lineWidth = 5; g.shadowColor = "#8dffb8"; g.shadowBlur = 10; g.lineJoin = "round"; g.beginPath();
    src.hist.forEach(([t, y], k) => { const X = px(t), Y = py(clamp(y * cfg.cyScale, -cs.y, cs.y)); k ? g.lineTo(X, Y) : g.moveTo(X, Y); });
    g.stroke(); g.restore();
    g.fillStyle = "#8dffb8"; g.font = `600 24px ${C.mono}`; g.textBaseline = "top";
    g.textAlign = "left"; g.fillText(OSZ.snap ? "U(t) · gespeichert" : "U(t)", L + 4, 5);
    g.textAlign = "right"; g.fillText(`${fmt(cs.y / 2, cs.y < 4 ? 1 : 0)} mV/Div · ${fmt(OSZ.T / 10, 1)} s/Div`, w - R - 4, 5);
  });
}
function drawCurves(cv, cfg, list, legend) {
  const cols = [C.F, C.v, C.B, C.E, C.north, C.muted];
  let [g, w, h] = fitCanvas(cv);
  g.clearRect(0, 0, w, h);
  const live = cfg.live();
  const last = list.slice(live ? -3 : -4);
  const sets = last.map((m, i) => ({ curve: m.curve, col: cols[(list.length - last.length + i) % cols.length], lab: `Nr. ${list.length - last.length + i + 1}: ${cfg.label(m)}`, bold: !live && i === last.length - 1 }));
  if (live && live.length > 1) sets.push({ curve: live, col: C.ink, lab: "läuft …", bold: true });
  let tMax = 1, yA = 0;
  for (const s of sets) for (const [t, y] of s.curve) { tMax = Math.max(tMax, t); yA = Math.max(yA, Math.abs(y * cfg.cyScale)); }
  const cs = curveScale[mode] || { t: 1, y: 0 };
  const needT = Math.ceil(tMax * 2) / 2, needY = Math.max(yA * 1.15, mode === "ring" ? 10 : 5);
  // Skala wächst sofort mit, schrumpft aber nur, wenn gerade nichts läuft
  if (needT > cs.t || (!live && needT < cs.t * 0.5)) cs.t = needT;
  if (needY > cs.y || (!live && needY < cs.y * 0.35)) cs.y = niceStep(needY, 4) * Math.ceil(needY / niceStep(needY, 4));
  curveScale[mode] = cs;
  const yMin = cfg.sym ? -cs.y : 0;
  let A = axes(g, w, h, 0, cs.t, yMin, cs.y, "t in s", cfg.cy, legend && sets.length ? 10 + sets.length * 14 : 8);
  sets.forEach((s) => {
    g.strokeStyle = s.col; g.lineWidth = s.bold ? 2.8 : 1.6; g.globalAlpha = s.bold ? 1 : 0.75; g.beginPath();
    s.curve.forEach(([t, y], k) => { const X = A.px(t), Y = A.py(y * cfg.cyScale); k ? g.lineTo(X, Y) : g.moveTo(X, Y); });
    g.stroke(); g.globalAlpha = 1;
  });
  g.font = `600 11px ${C.font}`; g.textAlign = "right"; g.textBaseline = "top";
  if (!legend) return;
  sets.forEach((s, i) => { g.fillStyle = s.col; g.fillText(s.lab, w - 10, 2 + i * 14); });
}
function drawScatter(cfg, list) {
  const cols = [C.F, C.v, C.B, C.E, C.north, C.muted];
  let g, w, h, A;
  [g, w, h] = fitCanvas($("#pScatter"));
  g.clearRect(0, 0, w, h);
  const x0m = typeof cfg.xmax0 === "function" ? cfg.xmax0() : cfg.xmax0;
  let xM = x0m * 0.5, yM = mode === "ring" ? 20 : 10;
  for (const m of list) { xM = Math.max(xM, cfg.x(m)); yM = Math.max(yM, cfg.y(m)); }
  const xS = niceStep(xM * 1.1, 4) * Math.ceil(xM * 1.1 / niceStep(xM * 1.1, 4));
  const yS = niceStep(yM * 1.15, 4) * Math.ceil(yM * 1.15 / niceStep(yM * 1.15, 4));
  const nKeys = new Set(list.map(cfg.key)).size;
  A = axes(g, w, h, 0, xS, 0, yS, cfg.xl(), cfg.yl, nKeys ? 10 + nKeys * 14 : 8);
  const keys = [...new Set(list.map(cfg.key))];
  keys.forEach((k, ki) => {
    const col = cols[ki % cols.length], pts = list.filter((m) => cfg.key(m) === k);
    let kk;
    if (cfg.fit && $("#fitLine").checked && pts.length >= 2) {
      let sxy = 0, sxx = 0; for (const m of pts) { sxy += cfg.x(m) * cfg.y(m); sxx += cfg.x(m) ** 2; }
      kk = sxy / sxx;
      g.strokeStyle = col; g.lineWidth = 1.5; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(A.px(0), A.py(0)); g.lineTo(A.px(xS), A.py(kk * xS)); g.stroke(); g.setLineDash([]);
    }
    for (const m of pts) {
      g.beginPath(); g.arc(A.px(cfg.x(m)), A.py(cfg.y(m)), 5, 0, TAU);
      if (mode === "ring" && m.ac) { g.strokeStyle = col; g.lineWidth = 2.2; g.stroke(); } else { g.fillStyle = col; g.fill(); }
    }
    g.fillStyle = col; g.font = `600 11px ${C.font}`; g.textAlign = "left"; g.textBaseline = "top";
    g.fillText(k + (kk !== undefined ? `: Steigung ${fmt(kk, kk < 10 ? 2 : 1)} ${cfg.unit()}` : ""), 56, 2 + ki * 14);
  });
}

/* ---------- Hauptschleife ---------- */
let last = performance.now(), slowT = 0;
const proj = new THREE.Vector3();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
  m1Step(dt); m3Step(dt); r2Step(dt * R2.slow);
  oszStep(dt);
  const opt = mode === "magnet" ? { dots: $("#mDots").checked, poles: $("#mPoles").checked }
    : mode === "ring" ? { arrows: $("#rArrows").checked }
    : { field: $("#lField").checked, charges: $("#lCharges").checked };
  SC[mode].update(opt);
  controls.update();
  renderer.render(scene, camera);
  // Ring außerhalb des Bildes?
  let off = "";
  if (mode === "ring" && R2.z > 0.05) {
    proj.copy(SC.ring.ringWorld()).project(camera);
    if (proj.y > 0.98) off = `↑ Ring bei ${fx(R2.z, 2, 4)} m${R2.z >= 2.59 ? " (Decke!)" : ""}`;
  }
  const oe = $("#offscreen");
  if (off) { oe.hidden = false; if (oe.textContent !== off) oe.textContent = off; } else oe.hidden = true;
  slowT += dt;
  if (slowT > 0.1) {
    slowT = 0;
    updateHud();
    const st = status(); if ($("#status").textContent !== st) $("#status").textContent = st;
    drawPlots();
    syncQuick();
  }
  requestAnimationFrame(frame);
}
resize();
setMode(["#ring", "#leiter"].includes(location.hash) ? location.hash.slice(1) : "magnet");
requestAnimationFrame(frame);
window.__demo = { M1, R2, M3, MEAS, SC, setMode, camera, controls };

// Fig: pacemaker lab - an interactive, labelled version of the VVI pacemaker figure.
// node figures/pacemaker/build-lab.mjs [--dark]
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../.claude/skills/anatomy/kit/iso-kit.mjs";
import * as G from "../../.claude/skills/anatomy/kit/lathe.mjs";
import { tubePieces, tubeSvg } from "../../.claude/skills/anatomy/kit/tube.mjs";
import { kitScript } from "../../.claude/skills/anatomy/scripts/inline-kit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--dark") ? "dark" : "light";

// ---------- truth: the model every number comes from ----------
// VVI pacing, typical programmed values (see caption / README for sources).
const MODEL = {
  lowerRate: 60, // bpm -> escape interval 1000 ms
  volts: 2.5, // V pulse amplitude (typical programmed output)
  width: 0.4, // ms pulse width
  paper: 25, // mm/s
  gain: 10, // mm/mV
};
const MM = 1.25; // world units per mm on the bench

// ---------- world layout ----------
const W = 760;
const H = 420;
const PLATE = { x: -200, y: -138, w: 382, d: 250, r: 10 };
const PLATE_H = 10;
const FOOT_H = 5;

const REC = { x: -186, y: -130, w: 58, d: 46, r: 4 }; // programmer / recorder
const REC_H = 18;
const STRIP = { x: REC.x + REC.w, y: -130, w: 286, d: 40 }; // paper strip lying on the bench
const STRIP_Z = 0.4;
const BASELINE_Y = -110; // ECG baseline on the strip (up on the trace = -y)
const MARK_Y = -95; // marker channel baseline
const V_PAPER = (MODEL.paper * MM) / 1000; // world units per ms

const PAD = { x: -192, y: 30, w: 70, d: 64, r: 6 }; // felt pad under the generator
const CAN = { x: -186, y: 36, w: 60, d: 52, r: 20 };
const CAN_Z = 1.2;
const CAN_H = 9;
const HEADER = { x: CAN.x + CAN.w - 3, y: CAN.y + 9, w: 17, d: 32, r: 4 };
const HEADER_H = 10.4;
const PORT = [HEADER.x + HEADER.w, CAN.y + 9 + 11, CAN_Z + 5.2];

const BOARD = { x: -84, y: -84, w: 256, d: 190, r: 10 }; // display base of the heart model
const BOARD_H = 4;
const PLAQUE_Z = BOARD_H;
const PLAQUE_H = 12;
const TOP = PLAQUE_Z + PLAQUE_H; // cut surface of the heart section
const FLOOR = TOP - 7; // floor of the chambers
const HEART = [40, 12]; // local -> world offset
const SC = 1.45; // local -> world scale

const LEAD_R = 1.5;

// ---------- helpers ----------
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const wl = ([x, y]) => [x * SC + HEART[0], y * SC + HEART[1]];
const r1 = (v) => Math.round(v * 10) / 10;

function catmull(points, per = 6) {
  const out = [];
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n], p1 = points[i], p2 = points[(i + 1) % n], p3 = points[(i + 2) % n];
    for (let s = 0; s < per; s++) {
      const t = s / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)));
    }
  }
  return out;
}
const ringPath = (ring, z) => k.onTop(ring, z, P, true);

// heart section, local coordinates (base at -x, apex at +x, right heart toward the viewer at +y)
const OUTLINE = catmull([[-74, -40], [-80, -5], [-77, 32], [-63, 54], [-36, 61], [0, 58], [36, 45], [64, 23], [86, -1], [76, -22], [46, -42], [10, -54], [-30, -57], [-58, -52]]).map(wl);
const RIGHT = catmull([[-68, 16], [-69, 36], [-60, 47], [-44, 49], [-33, 43], [-27, 46], [-12, 51], [14, 50], [38, 40], [54, 28], [59, 21], [50, 17], [24, 17], [0, 15], [-20, 13], [-28, 19], [-37, 12], [-54, 9]], 7).map(wl);
const LEFT = catmull([[-66, -30], [-64, -10], [-52, 2], [-38, 0], [-29, -5], [-22, 3], [0, 6], [28, 6], [52, 3], [70, -6], [62, -18], [36, -32], [4, -40], [-20, -38], [-29, -29], [-38, -40], [-56, -42]], 7).map(wl);


// ---------- leads: right ventricle (V), right atrium (A), left ventricle via a coronary vein (LV), and a leadless capsule ----------
const PORTS = {
  LV: [HEADER.x + HEADER.w, CAN.y + 12.8, CAN_Z + 5.2],
  V: [HEADER.x + HEADER.w, CAN.y + 20.6, CAN_Z + 5.2],
  A: [HEADER.x + HEADER.w, CAN.y + 28.4, CAN_Z + 5.2],
};
const HOLES = { V: [...wl([-68.6, 27]), FLOOR + 3.2], A: [...wl([-68.9, 34.5]), FLOOR + 3.2] };
const TIPS = {
  V: { from: [...wl([40, 25]), FLOOR + LEAD_R], to: [...wl([55.5, 22]), FLOOR + LEAD_R] },
  A: { from: [...wl([-61.5, 40]), FLOOR + LEAD_R], to: [...wl([-56, 45.6]), FLOOR + LEAD_R] },
  LV: { from: [...wl([22, -43.6]), TOP + LEAD_R], to: [...wl([34, -39.2]), TOP + LEAD_R] },
};
const TIP_TO = TIPS.V.to;
const outerOf = (port, hole) => G.fillet([[port[0] + 9, port[1], port[2]], [port[0] + 22, port[1] + 2, port[2] - 0.8], [-80, port[1] - 4, BOARD_H + LEAD_R + 0.2], [hole[0] - 17.5, hole[1], FLOOR + 3.2]], 12, 7, {});
const OUTER = outerOf(PORTS.V, HOLES.V);
const ROUTES = {
  V: { outer: OUTER, inner: G.fillet([HOLES.V, [...wl([-61, 27]), FLOOR + LEAD_R + 0.2], [...wl([-45, 31]), FLOOR + LEAD_R], [...wl([-27, 30.5]), FLOOR + LEAD_R], [...wl([2, 32.5]), FLOOR + LEAD_R], [...wl([28, 28.5]), FLOOR + LEAD_R], TIPS.V.from], 10, 7, {}) },
  A: { outer: outerOf(PORTS.A, HOLES.A), inner: G.fillet([HOLES.A, [...wl([-64.5, 35]), FLOOR + LEAD_R + 0.2], [...wl([-62.5, 37.5]), FLOOR + LEAD_R], TIPS.A.from], 4, 7, {}) },
  LV: {
    outer: G.fillet([[PORTS.LV[0] + 9, PORTS.LV[1], PORTS.LV[2]], [PORTS.LV[0] + 20, PORTS.LV[1] - 3, PORTS.LV[2] - 0.8], [-82, 20, BOARD_H + LEAD_R], [...wl([-84, -40]), BOARD_H + LEAD_R], [...wl([-80.4, -40]), TOP - 2], [...wl([-75, -40.4]), TOP + LEAD_R]], 9, 7, {}),
    inner: G.fillet([[...wl([-75, -40.4]), TOP + LEAD_R], [...wl([-62, -46.5]), TOP + LEAD_R], [...wl([-40, -48.5]), TOP + LEAD_R], [...wl([-12, -48]), TOP + LEAD_R], [...wl([10, -46.5]), TOP + LEAD_R], TIPS.LV.from], 12, 7, {}),
  },
};
const LEADLESS = { from: [...wl([35, 26.5]), FLOOR + 4], to: [...wl([55.8, 22]), FLOOR + 4] };
const P = k.fitProjection([...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), [REC.x, REC.y, REC_H + 26], [BOARD.x + BOARD.w, BOARD.y + BOARD.d, TOP]], W, H, { pad: 22, azimuth: 40 });
const VIEW = k.towardViewer(P);

// ---------- bench ----------
function plate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  const feet = k.corners(PLATE, 24).sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P));
  for (const [x, y] of feet) {
    out.push(S(k.cylinder(x, y, 8, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 6, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid", inner: L(k.sideSeam(PLATE, -PLATE_H / 2, P, 8), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 11);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.3, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  // front ruler strip, 5 mm ticks
  const ruler = { x: BOARD.x + 6, y: PLATE.y + PLATE.d - 9.5, w: BOARD.w - 12, d: 5.5, r: 1 };
  out.push(S(k.slabOf(ruler, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(ruler.x + 3, ruler.x + ruler.w - 3, MM * 5, 2, ruler.y + 0.6, 0.6, [1.6, 3], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(D([at([ruler.x + 1.6, ruler.y + 2.7, 0.6]), at([ruler.x + ruler.w - 1.6, ruler.y + 2.7, 0.6])], { size: 0.42 }));
  return out.join("");
}

// ---------- programmer / strip recorder (RF telemetry, no wand) ----------
function recorder() {
  const out = [`<path class="iso-halo" d="${k.haloOf(k.insetPlan(REC, 2), 0, 2, P)}" style="filter:blur(5px)"/>`];
  out.push(S(k.slabOf(REC, 0, 2, P, 4, 0.4), { tone: "lo" }));
  const body = k.insetPlan(REC, 1.2);
  out.push(S(k.slabOf(body, 2, REC_H - 2, P, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(body, 12, P, 4), { tone: "faint" }) }));
  // paper exit slot along the bottom of the +x face, the strip leaves it
  out.push(S(k.slabOf({ x: REC.x + REC.w - 1.2, y: STRIP.y + 2, w: 1.4, d: STRIP.d - 4, r: 0.4 }, 0.2, 1.8, P, 2), { tone: "lo", crease: "none" }));
  // paper roll housing on top
  const roll = G.frameAlong([REC.x + 10, REC.y + 6, REC_H + 6.5], [0, 1, 0]);
  out.push(S(G.solidOf([[0, 6.5], [REC.d - 12, 6.5]], roll, P, {}), { tone: "mid", inner: L(G.arcOf(roll, (REC.d - 12) / 2, 6.5, P), { tone: "faint" }) }));
  out.push(S(G.disc(-1.2, 0, 4, roll, P), { tone: "mid" }));
  // key row
  for (let i = 0; i < 3; i++) {
    const keyPlan = { x: REC.x + 24 + i * 9.5, y: REC.y + 30, w: 7, d: 7, r: 1.4 };
    out.push(S(k.slabOf(keyPlan, REC_H, 1.4, P, 3, 0.3), { tone: i === 0 ? "hi" : "mid" }));
  }
  // display window (dark inlay) and RF telemetry antenna
  const screen = { x: REC.x + 24, y: REC.y + 6, w: 28, d: 18, r: 1.5 };
  out.push(S(k.slabOf(screen, REC_H, 0.4, P, 3), { tone: "lo", crease: "none" }));
  out.push(L(k.planOutline(k.insetPlan(screen, 1.6), REC_H + 0.4, P, 3), { tone: "faint" }));
  out.push(`<path data-part="rf" class="iso-line" data-tone="faint" d="${k.lineOnTop([screen.x + 1.6, screen.y + 9], [screen.x + screen.w - 1.6, screen.y + 9], REC_H + 0.4, P)}"/>`);
  const ant = [REC.x + REC.w - 7, REC.y + 7];
  out.push(S(k.cylinder(ant[0], ant[1], 2.2, REC_H, 1.6, P, 16), { tone: "mid" }));
  out.push(S(k.cylinder(ant[0], ant[1], 0.8, REC_H + 1.6, 18, P, 12), { tone: "mid", crease: "none" }));
  out.push(S(G.sphereOf([ant[0], ant[1], REC_H + 20.4], 1.5, P), { tone: "hi" }));
  out.push(`<g data-part="led">${D([at([REC.x + REC.w - 6, REC.y + 34, REC_H])], { size: 0.9, tone: "hi" })}</g>`);
  out.push(D(k.corners(body, 3).map(([x, y]) => at([x, y, REC_H])), { size: 0.42, tone: "lo" }));
  return out.join("");
}

function strip() {
  const out = [];
  const plan = { ...STRIP, r: 0 };
  out.push(S(k.slabOf(plan, 0, STRIP_Z, P, 1), { tone: "hi", crease: "none", flat: true }));
  return out.join("");
}


// ---------- pulse generator (three ports; unused ports keep their seal plugs) ----------
function generator() {
  const out = [`<path class="iso-halo" d="${k.haloOf(k.insetPlan(PAD, 4), 0, 1, P)}" style="filter:blur(5px)"/>`];
  out.push(S(k.slabOf(PAD, 0, CAN_Z, P, 4), { tone: "lo", crease: "none" }));
  out.push(L(k.planOutline(k.insetPlan(PAD, 2.4), CAN_Z, P, 4), { tone: "faint" }));
  const seam = L(k.sideSeam(CAN, CAN_Z + CAN_H / 2, P, 10), { tone: "lo" });
  out.push(S(k.slabOf(CAN, CAN_Z, CAN_H, P, 10, 1.4), { tone: "hi", inner: seam }));
  out.push(k.faceTextSvg(k.topMatrix([CAN.x + 14, CAN.y + 22], CAN_Z + CAN_H, P, "x"), "VVI 60", { size: 4.2, tone: "mid" }).replace("<text ", '<text data-part="engrave" '));
  const rules = [30, 34, 38].map((y, i) => k.lineOnTop([CAN.x + 14, CAN.y + y], [CAN.x + 14 + [26, 20, 14][i], CAN.y + y], CAN_Z + CAN_H, P)).join("");
  out.push(L(rules, { tone: "faint", free: true }));
  out.push(S(k.slabOf(HEADER, CAN_Z, HEADER_H, P, 4, 0.6), { tone: "hi", crease: "lo" }));
  for (const port of Object.values(PORTS)) {
    const screw = [HEADER.x + 8, port[1]];
    out.push(S(k.cylinder(screw[0], screw[1], 2, CAN_Z + HEADER_H, 0.7, P, 16), { tone: "mid" }));
    out.push(L(k.lineOnTop([screw[0] - 1.3, screw[1] + 0.5], [screw[0] + 1.3, screw[1] - 0.5], CAN_Z + HEADER_H + 0.7, P), { tone: "lo" }));
    out.push(L(k.sideRing(port, 3.4, "x", P), { tone: "lo" }));
    out.push(L(k.sideRing(port, 1.6, "x", P), { tone: "mid" }));
  }
  out.push(L(k.sideRing([HEADER.x + HEADER.w, CAN.y + 37, CAN_Z + 5.4], 1.6, "x", P), { tone: "mid" }));
  return out.join("");
}
const bootSvg = (port) => S(G.solidOf([[0, 3.2], [2, 3.2], [5, 2.6, 1], [9, LEAD_R + 0.1]], G.frameAlong(port, [1, 0, 0]), P, {}), { tone: "mid" });
function board() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BOARD, 0, BOARD_H, P)}"/>`];
  out.push(S(k.slabOf(BOARD, 0, BOARD_H, P, 8, 1.2), { tone: "mid" }));
  const screws = k.corners(BOARD, 8);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2, BOARD_H, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, BOARD_H])), { size: 0.48 }));
  // label plate with printed rule lines
  const label = { x: BOARD.x + BOARD.w - 54, y: BOARD.y + BOARD.d - 20, w: 44, d: 12, r: 1 };
  out.push(S(k.slabOf(label, BOARD_H, 0.5, P, 3), { tone: "lo", crease: "none" }));
  out.push(L([3, 6, 9].map((dy, i) => k.lineOnTop([label.x + 5, label.y + dy], [label.x + 5 + [30, 22, 16][i], label.y + dy], BOARD_H + 0.5, P)).join(""), { tone: "faint", free: true }));
  out.push(D([at([label.x + 2, label.y + 6, BOARD_H + 0.5]), at([label.x + label.w - 2, label.y + 6, BOARD_H + 0.5])], { size: 0.4 }));
  return out.join("");
}

function plaque() {
  const out = [];
  out.push(S(k.extrude(OUTLINE, PLAQUE_Z, PLAQUE_H, P, { convex: false, bevel: 0.8 }), { tone: "hi", inner: L(k.ringSeam(OUTLINE, PLAQUE_Z + 3, P), { tone: "faint" }) }));
  return out.join("");
}

// inner walls of a chamber pocket, shaded by facing, clipped to its opening
function pocketWalls(ring) {
  const n = ring.length;
  const area = ring.reduce((sum, p, i) => sum + p[0] * ring[(i + 1) % n][1] - ring[(i + 1) % n][0] * p[1], 0);
  const quads = [];
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    // inward normal
    const nx = area > 0 ? -dy / len : dy / len, ny = area > 0 ? dx / len : -dx / len;
    if (nx * VIEW[0] + ny * VIEW[1] <= 0) continue;
    const tone = Math.min(3, G.toneOf([nx, ny, 0], P));
    quads.push({ tone, d: k.pathOf([at([...a, TOP]), at([...b, TOP]), at([...b, FLOOR]), at([...a, FLOOR])], true) });
  }
  const byTone = [0, 1, 2, 3].map((t) => quads.filter((q) => q.tone === t).map((q) => q.d).join(""));
  return byTone.map((d, t) => (d ? `<path class="iso-shade pm-wall" data-shade="${t}" d="${d}"/>` : "")).join("");
}

function leaflet(a, b, h = 4.2, t = 0.9) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
  const nx = (-dy / len) * t / 2, ny = (dx / len) * t / 2;
  const ring = [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]].map(wl);
  return S(k.extrude(ring, FLOOR, h, P), { tone: "hi", crease: "faint" });
}

// ---------- lead drawing ----------
const flashPath = (pts, ch, free) => `<path data-flash="${ch}" class="iso-line pm-flash" data-tone="lit"${free ? ` data-free="${free}"` : ""} d="${k.pathOf(pts.map(at))}" style="opacity:0"/>`;
function outerSvg(ch) {
  const r = ROUTES[ch];
  return `<g data-lead="${ch}">${bootSvg(PORTS[ch])}${tubePieces(r.outer, LEAD_R, P, { maxLength: 400 }).map((p) => tubeSvg(p, { tone: "mid" })).join("")}${flashPath([PORTS[ch], ...r.outer], ch)}</g>`;
}
function tipSvg(from, to, { ring = true } = {}) {
  const out = [];
  const axis = G.unit3(G.sub3(to, from));
  const F = G.frameAlong(from, axis);
  const len = G.len3(G.sub3(to, from));
  out.push(S(G.solidOf([[0, LEAD_R], [len - 8, LEAD_R]], F, P, {}), { tone: "mid" }));
  if (ring && len > 14) out.push(S(G.disc(len - 13, len - 9.6, LEAD_R + 0.25, F, P), { tone: "hi", lit: true }));
  for (const a of [Math.PI / 2, -Math.PI / 2]) {
    const from2 = G.pointOf(F, len - 5.5, LEAD_R, a);
    const tipOut = G.add3(G.add3(from2, G.mul3(axis, -3.2)), G.mul3(G.radialOf(F, a), 2.4));
    out.push(L(k.pathOf([at(from2), at(tipOut)]), { tone: "mid", free: "end" }));
  }
  out.push(S(G.solidOf([[len - 8, LEAD_R], [len - 3, LEAD_R + 0.15], [len - 1.4, 1.35, 1], [len, 0.2, 1]], F, P, {}), { tone: "hi", lit: true }));
  return out.join("");
}
function innerSvg(ch) {
  const r = ROUTES[ch], hole = HOLES[ch];
  const out = [`<g data-lead="${ch}">`];
  if (hole) out.push(`<path class="pm-hole" d="${k.sideRing(hole, 2.3, "x", P)}"/>`, L(k.sideRing(hole, 2.9, "x", P), { tone: "mid" }));
  out.push(...tubePieces(r.inner, LEAD_R, P, { maxLength: 400 }).map((p) => tubeSvg(p, { tone: "mid" })));
  out.push(flashPath(r.inner, ch, hole ? "start" : ""));
  out.push(tipSvg(TIPS[ch].from, TIPS[ch].to, { ring: ch !== "A" || true }));
  out.push("</g>");
  return out.join("");
}
function leadlessSvg() {
  const { from, to } = LEADLESS;
  const axis = G.unit3(G.sub3(to, from));
  const F = G.frameAlong(from, axis);
  const len = G.len3(G.sub3(to, from));
  const out = [`<g data-lead="leadless">`];
  out.push(S(G.sphereOf(G.pointOf(F, -1.2, 0, 0), 1.6, P), { tone: "mid" })); // retrieval button
  out.push(S(G.solidOf([[0, 1.4], [1.6, 3.3, 1], [3.6, 3.9, 1], [len - 6, 3.9], [len - 3, 3.4, 1], [len - 1.6, 2, 1]], F, P, {}), { tone: "hi", inner: L(G.arcOf(F, len * 0.45, 3.9, P), { tone: "faint" }) }));
  out.push(S(G.disc(len - 1.6, len, 1.4, F, P), { tone: "hi", lit: true }));
  for (const a of [0.6, 2.2, -1.2]) {
    const base = G.pointOf(F, len - 3.2, 3.2, a);
    const tip = G.add3(G.add3(base, G.mul3(axis, 2.6)), G.mul3(G.radialOf(F, a), 2.2));
    out.push(L(k.pathOf([at(base), at(tip)]), { tone: "mid", free: "end" }));
  }
  out.push(`<path data-flash="leadless" class="iso-line pm-flash" data-tone="lit" data-free="start" d="${k.pathOf([G.pointOf(F, len * 0.6, 0, 0), to].map(at))}" style="opacity:0"/>`);
  out.push("</g>");
  return out.join("");
}

function pockets() {
  const out = [];
  const defs = [];
  for (const [name, ring] of [["right", RIGHT], ["left", LEFT]]) {
    defs.push(`<clipPath id="pm-${name}"><path d="${ringPath(ring, TOP)}"/></clipPath>`);
    out.push(`<g clip-path="url(#pm-${name})">`);
    out.push(pocketWalls(ring));
    out.push(`<path class="pm-floor" d="${ringPath(ring, FLOOR)}"/>`);
    out.push(L(ringPath(ring, FLOOR), { tone: "lo" }));
    const items = [];
    if (name === "right") {
      items.push({ at: wl([-25, 16]), svg: leaflet([-28, 19], [-17, 24]) });
      items.push({ at: wl([-26, 43]), svg: leaflet([-30, 44], [-19, 40]) });
      items.push({ at: wl([8, 44]), svg: S(k.cylinder(...wl([8, 44]), 2.6, FLOOR, 4.4, P, 18), { tone: "hi" }) });
      for (const [x, y, w] of [[30, 40, 9], [42, 34, 7], [22, 44, 8]]) {
        items.push({ at: wl([x, y]), svg: S(k.slabOf({ x: wl([x, y])[0] - w / 2, y: wl([x, y])[1] - 1, w, d: 2, r: 1 }, FLOOR, 1.6, P, 3), { tone: "hi", crease: "faint" }) });
      }
      items.push({ at: wl([-10, 30]), svg: innerSvg("V") });
      items.push({ at: wl([-62, 38]), svg: innerSvg("A") });
      items.push({ at: wl([45, 24]), svg: leadlessSvg() });
    } else {
      items.push({ at: wl([-23, 1]), svg: leaflet([-29, -5], [-18, -1]) });
      items.push({ at: wl([-25, -30]), svg: leaflet([-29, -29], [-19, -24]) });
      items.push({ at: wl([30, -26]), svg: S(k.cylinder(...wl([30, -26]), 3.6, FLOOR, 5, P, 22), { tone: "hi" }) });
      items.push({ at: wl([24, 1]), svg: S(k.cylinder(...wl([24, 1]), 3.2, FLOOR, 4.6, P, 22), { tone: "hi" }) });
    }
    items.sort((a, b) => k.depthOf([...a.at, FLOOR], P) - k.depthOf([...b.at, FLOOR], P));
    out.push(...items.map((item) => item.svg));
    out.push(`</g>`);
    out.push(L(ringPath(ring, TOP), { tone: "mid" }));
  }
  return { defs: defs.join(""), body: out.join("") };
}

// activation is drawn on the cut surface: the top face with the chambers removed, split at the valve plane
const VENT = [[-24, -90], [130, -90], [130, 90], [-24, 90]].map(wl);
const ATR = [[-130, -90], [-24, -90], [-24, 90], [-130, 90]].map(wl);
const CLIPS = `<clipPath id="pm-vent"><path d="${ringPath(VENT, TOP)}"/></clipPath><clipPath id="pm-atr"><path d="${ringPath(ATR, TOP)}"/></clipPath><clipPath id="pm-top"><path clip-rule="evenodd" d="${ringPath(OUTLINE, TOP)}${ringPath(RIGHT, TOP)}${ringPath(LEFT, TOP)}"/></clipPath>`;

const PK = pockets();
const svg = k.figureSvg({
  width: W,
  height: H,
  label:
    "A cutaway heart model on a display board, wired to a pacemaker. Depending on the mode chosen, leads run to the right atrium, the right ventricle and, for cardiac resynchronisation, along a vein on the left ventricle; or a leadless capsule sits inside the right ventricle. Waves of activation spread across the heart muscle from the sinus node, from the conduction system or from each lead tip, and a programmer prints the ECG.",
  body: [
    `<defs>${PK.defs}${CLIPS}<clipPath id="pm-strip"><path d="${ringPath(k.ringOf({ ...STRIP, r: 0 }, 1), STRIP_Z)}"/></clipPath></defs>`,
    plate(),
    strip(),
    `<g clip-path="url(#pm-strip)"><g data-part="paper"></g></g>`,
    recorder(),
    `<g data-lead="gen">${generator()}</g>`,
    board(),
    outerSvg("LV"),
    outerSvg("A"),
    outerSvg("V"),
    plaque(),
    PK.body,
    `<g clip-path="url(#pm-atr)"><g clip-path="url(#pm-top)" data-part="wave-a"></g></g>`,
    `<g clip-path="url(#pm-vent)"><g clip-path="url(#pm-top)" data-part="wave-v"></g></g>`,
    `<g data-lead="LV">${tubePieces(ROUTES.LV.inner, LEAD_R, P, { maxLength: 400 }).map((p) => tubeSvg(p, { tone: "mid" })).join("")}${flashPath(ROUTES.LV.inner, "LV")}${tipSvg(TIPS.LV.from, TIPS.LV.to)}</g>`,
    `<g data-part="tipglow"></g>`,
  ],
});

// ---------- labels: anchored to real parts, shown for the modes that use them ----------
const pct = (p) => { const [x, y] = at(p); return [r1((x / W) * 100), r1((y / H) * 100)]; };
const ALL = "AAI VVI DDD CRT LEADLESS";
const LABELS = [
  { text: "Pulse generator<span class=pm-long> (battery + circuit)</span>", p: [CAN.x + 26, CAN.y + 20, CAN_Z + CAN_H], side: "up", show: "AAI VVI DDD CRT" },
  { text: "Sinus node", p: [...wl([-71, 46]), TOP], side: "up", show: ALL },
  { text: "Right atrium", p: [...wl([-60, 13]), FLOOR], side: "left", show: ALL, minor: 1 },
  { text: "Atrial lead tip", p: TIPS.A.to, side: "right", show: "AAI DDD CRT" },
  { text: "Left atrium", p: [...wl([-50, -24]), FLOOR], side: "right", show: ALL },
  { text: "Left ventricle", p: [...wl([30, -12]), FLOOR], side: "right", show: ALL },
  { text: "LV lead<span class=pm-long> (in a coronary vein)</span>", p: TIPS.LV.to, side: "up", show: "CRT" },
  { text: "Right ventricle", p: [...wl([12, 38]), FLOOR], side: "left", show: ALL },
  { text: "RV lead tip", p: TIPS.V.to, side: "right", show: "VVI DDD CRT" },
  { text: "Leadless pacemaker", p: LEADLESS.to, side: "right", show: "LEADLESS" },
  { minor: 1, text: "Programmer (reads the device by radio)", p: [REC.x + 10, REC.y + 12, REC_H + 13], side: "up", show: ALL },
  { minor: 1, text: "ECG printout", p: [STRIP.x + 230, STRIP.y + 36, STRIP_Z], side: "right", show: ALL },
];
const tags = LABELS.map(({ text, p, side, minor, show }) => { const [x, y] = pct(p); return `<span class="pm-tag" data-side="${side}" data-show="${show}"${minor ? " data-minor" : ""} style="left:${x}%;top:${y}%">${text}</span>`; }).join("");

// ---------- live ----------
const live = `
const P = ${JSON.stringify(P)};
const TOP = ${TOP}, STRIP = ${JSON.stringify(STRIP)}, STRIP_Z = ${STRIP_Z}, BASELINE_Y = ${BASELINE_Y}, MARK_Y = ${MARK_Y};
const V = ${V_PAPER}, GAIN = ${MODEL.gain * MM};
const TIPS = ${JSON.stringify({ A: TIPS.A.to, V: TIPS.V.to, LV: TIPS.LV.to, leadless: LEADLESS.to })};
const ORIGIN = ${JSON.stringify({ sinus: wl([-71, 46]), A: wl([-57, 48]), V: wl([54, 24]), LV: wl([36, -44]), escape: wl([18, 9]), hisFrom: wl([-26, 9]), hisTo: wl([60, 9]) })};

// ---- physiology and device constants (typical teaching values) ----
const C = {
  thr: 0.75,          // capture threshold, V (both chambers)
  prSinus: 160,       // PR after a sinus beat, ms
  prPaced: 190,       // PR after a paced atrial beat, ms
  atrRefr: 250,       // atrial muscle refractory, ms
  venRefr: 280,       // ventricular muscle refractory, ms
  pvarp: 250,         // atrial channel ignores events this long after a ventricular event
  vrp: 250,           // ventricular channel ignores events this long after a ventricular pulse
  sav: 170, pav: 200, // DDD AV delays after a sensed / paced atrial beat
  savCrt: 100, pavCrt: 130, // CRT uses short AV delays so both ventricles are always paced
};
const MODES = {
  AAI: { code: "AAI", name: "Atrial pacing", leads: ["A"], paceA: 1, senseA: 1,
    what: "One lead in the right atrium. Paces the atrium and senses the atrium; it inhibits (holds off) when the sinus node fires in time.",
    use: "Sinus node disease with healthy AV conduction. Rarely used alone now, because AV block can develop later; dual-chamber pacing is generally preferred (ESC 2021)." },
  VVI: { code: "VVI", name: "Ventricular pacing", leads: ["V"], paceV: 1, senseV: 1,
    what: "One lead in the right ventricle. Paces and senses the ventricle only; it ignores the atria, so atria and ventricles can drift out of step.",
    use: "Mainly permanent atrial fibrillation with slow ventricular rates, where there is no useful atrial rhythm to follow, or when pacing is expected to be infrequent." },
  DDD: { code: "DDD", name: "Dual-chamber pacing", leads: ["A", "V"], paceA: 1, senseA: 1, paceV: 1, senseV: 1,
    what: "Leads in the right atrium and right ventricle. Paces and senses both. After each atrial beat it waits an AV delay; if no ventricular beat comes, it paces the ventricle, so the ventricles follow the atria.",
    use: "Standard choice for AV block with sinus rhythm, and for sinus node disease." },
  CRT: { code: "CRT (DDD + LV)", name: "Biventricular pacing (CRT)", leads: ["A", "V", "LV"], paceA: 1, senseA: 1, paceV: 1, senseV: 1, biv: 1,
    what: "Adds a third lead through the coronary sinus into a vein on the left ventricle. Short AV delays make it pace both ventricles every beat, so they contract together.",
    use: "Heart failure with low ejection fraction (35% or less) and a wide QRS, especially left bundle branch block, despite medication (ESC 2021; ACC/AHA/HRS)." },
  LEADLESS: { code: "VVI (leadless)", name: "Leadless pacemaker", leads: ["leadless"], paceV: 1, senseV: 1,
    what: "A capsule a few centimetres long, placed inside the right ventricle through a leg vein. No pocket and no leads. Paces and senses the ventricle (VVI); newer versions can also track the atria (VDD).",
    use: "Patients who need ventricular pacing and are at higher risk from leads or a pocket, such as infection or poor venous access." },
};

const $ = (s) => document.querySelector(s);
const stage = $(".iso-stage"), svg = stage.querySelector("svg");
const paper = svg.querySelector('[data-part="paper"]'), waveA = svg.querySelector('[data-part="wave-a"]'), waveV = svg.querySelector('[data-part="wave-v"]'), glow = svg.querySelector('[data-part="tipglow"]');
const engrave = svg.querySelector('[data-part="engrave"]');
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const g = (t, m, s) => Math.exp(-0.5 * ((t - m) / s) ** 2);

const S = { mode: "DDD", sensing: true, sinus: 75, block: true, escape: 30, rate: 60, volts: 2.5, speed: 1 };

// ---- ECG lead II, mV ----
const SHAPES = {
  P: (t) => 0.15 * g(t, 45, 20),
  Pp: (t) => 0.13 * g(t, 55, 24),
  N: (t) => -0.1 * g(t, 22, 7) + 1.3 * g(t, 44, 9) - 0.25 * g(t, 64, 8) + 0.3 * g(t, 290, 42),
  RV: (t) => 0.12 * g(t, 22, 10) - 1.0 * g(t, 82, 30) + 0.1 * g(t, 150, 14) + 0.34 * g(t, 330, 52),
  BIV: (t) => -0.45 * g(t, 45, 15) + 0.6 * g(t, 82, 15) + 0.28 * g(t, 300, 48),
  ESC: (t) => 0.95 * g(t, 75, 30) - 0.25 * g(t, 135, 18) - 0.3 * g(t, 330, 55),
};
const SPIKE = { AP: 0.9, APX: 0.9, APR: 0.9, VP: 1.45, BP: 1.45, VPX: 1.45, VPR: 1.45 };

// ---- simulation, 1 ms steps ----
let T = 0, lastAAct = 0, lastVAct = 0, lastADev = 0, lastVDev = 0, lastAPace = -1e4, lastVPace = -1e4, pendV = null, avDue = null, floor = 0;
const events = [];
const M = () => MODES[S.mode];
const sensesA = () => S.sensing && M().senseA;
const sensesV = () => S.sensing && M().senseV;
const push = (e) => events.push(e);
function atrialBeat(t) {
  lastAAct = t;
  let kind = "A";
  if (sensesA() && t - lastVDev > C.pvarp && t - lastAPace > 150) {
    kind = "AS"; lastADev = t;
    if (M().paceV) avDue = t + (M().biv ? C.savCrt : C.sav);
  }
  push({ t, ch: "A", kind, shape: "P" });
  if (!S.block) pendV = t + C.prSinus;
}
function ventBeat(t, shape) {
  if (t - lastVAct <= C.venRefr) return;
  lastVAct = t;
  let kind = "V";
  if (sensesV() && t - lastVPace > C.vrp) { kind = "VS"; lastVDev = t; avDue = null; }
  push({ t, ch: "V", kind, shape });
}
function paceA(t) {
  lastAPace = t; lastADev = t;
  if (t - lastAAct <= C.atrRefr) return push({ t, ch: "A", kind: "APR" });
  if (S.volts < C.thr) return push({ t, ch: "A", kind: "APX" });
  lastAAct = t;
  push({ t, ch: "A", kind: "AP", shape: "Pp" });
  if (!S.block) pendV = t + C.prPaced;
}
function paceV(t) {
  lastVPace = t; lastVDev = t;
  if (t - lastVAct <= C.venRefr) return push({ t, ch: "V", kind: "VPR" });
  if (S.volts < C.thr) return push({ t, ch: "V", kind: "VPX" });
  lastVAct = t; pendV = null;
  push({ t, ch: "V", kind: M().biv ? "BP" : "VP", shape: M().biv ? "BIV" : "RV" });
}
function step(t) {
  if (S.sinus > 0 && t >= Math.max(lastAAct + 60000 / S.sinus, floor)) atrialBeat(t);
  if (pendV !== null && t >= pendV) { pendV = null; ventBeat(t, "N"); }
  if (S.block && S.escape > 0 && t >= Math.max(lastVAct + 60000 / S.escape, floor)) ventBeat(t, "ESC");
  const LRI = 60000 / S.rate, m = M();
  if (t < floor) return;
  if (m.paceA && m.paceV) {
    if (avDue !== null && t >= avDue) { avDue = null; paceV(t); }
    else if (avDue === null && t >= lastVDev + LRI - (m.biv ? C.pavCrt : C.pav) && t - lastADev > 300) { paceA(t); avDue = t + (m.biv ? C.pavCrt : C.pav); }
  } else if (m.paceA) { if (t >= lastADev + LRI) paceA(t); }
  else if (m.paceV) { if (t >= lastVDev + LRI) paceV(t); }
}
function advance(to) {
  for (let t = Math.floor(T) + 1; t <= to; t++) step(t);
  T = to;
  while (events.length && events[0].t < T - 14000) events.shift();
}
function changed() { floor = Math.floor(T) + 40; avDue = null; pendV = null; }

// ---- traces ----
const mvAt = (t, list) => { let mv = 0; for (const e of list) { if (!e.shape) continue; const dt = t - e.t; if (dt >= 0 && dt < 700) mv += SHAPES[e.shape](dt); } return mv; };
function traceOf(t0, t1, list, map) {
  const pts = []; let ei = 0;
  for (let t = t0; t <= t1; t += 4) {
    while (ei < list.length && list[ei].t <= t) {
      const e = list[ei++];
      if (SPIKE[e.kind] && e.t > t0) { const b = map(e.t, mvAt(e.t, list)); pts.push(b, map(e.t, SPIKE[e.kind]), b); }
    }
    pts.push(map(t, mvAt(t, list)));
  }
  return pts;
}
const toPaper = (t, mv) => iso([STRIP.x + (T - t) * V, BASELINE_Y - mv * GAIN, STRIP_Z], P);
function drawPaper() {
  const t0 = T - STRIP.w / V - 40;
  const list = events.filter((e) => e.t > t0 - 700);
  const pts = traceOf(t0, T, list, toPaper);
  const grid = [], stepX = 200 * V, shift = ((T * V) % stepX + stepX) % stepX;
  for (let x = STRIP.x + shift - stepX; x < STRIP.x + STRIP.w + stepX; x += stepX) grid.push(onTop([[x, STRIP.y], [x, STRIP.y + STRIP.d]], STRIP_Z, P));
  for (let y = STRIP.y + 2; y < STRIP.y + STRIP.d; y += 6.25) grid.push(onTop([[STRIP.x, y], [STRIP.x + STRIP.w, y]], STRIP_Z, P));
  const marks = [];
  for (const e of list) if (e.t > t0 && e.kind !== "A" && e.kind !== "V") { const x = STRIP.x + (T - e.t) * V; const up = e.ch === "V" ? -1 : 1; marks.push(onTop([[x, MARK_Y], [x, MARK_Y + up * (e.kind.endsWith("S") ? 2.5 : 4.5)]], STRIP_Z, P)); }
  paper.innerHTML = '<path class="iso-line pm-grid" d="' + grid.join("") + '"/><path class="iso-line" data-tone="mid" d="' + marks.join("") + '"/><path class="iso-line" data-tone="hi" style="stroke-width:.8" d="' + pathOf(pts) + '"/>';
}
const MON = { w: 900, h: 220, base: 92, gain: 44, span: 6000, mark: 160 };
const mon = $("#pm-monitor");
const monX = (t) => MON.w - ((T - t) / MON.span) * MON.w;
const NAMES = { AP: "A paced", AS: "A sensed", A: "P", APX: "A no capture", APR: "A ignored", VP: "V paced", BP: "BiV paced", VS: "V sensed", V: "QRS", VPX: "V no capture", VPR: "V ignored" };
const TONE = { AP: "pace", APX: "fail", APR: "fail", VP: "pace", BP: "pace", VPX: "fail", VPR: "fail", AS: "sense", VS: "sense", A: "own", V: "own" };
function drawMonitor() {
  const t0 = T - MON.span;
  const list = events.filter((e) => e.t > t0 - 700);
  const pts = traceOf(t0, T, list, (t, mv) => [monX(t), MON.base - clamp(mv, -1.6, 1.6) * MON.gain]);
  let grid = "";
  const off = ((T % 200) + 200) % 200;
  for (let t = T - off; t > t0; t -= 200) grid += "M" + monX(t).toFixed(1) + " 8V" + (MON.mark - 22);
  for (let y = 8; y <= MON.mark - 22; y += 22) grid += "M0 " + y + "H" + MON.w;
  let tags = "";
  const rowEnd = [-1e9, -1e9, -1e9];
  for (const e of list) {
    if (e.t <= t0 + 60) continue;
    const x = monX(e.t), tone = TONE[e.kind], up = e.ch === "A" ? 8 : 16;
    tags += '<line class="mk mk-' + tone + '" x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + (MON.mark - up) + '" y2="' + MON.mark + '"/>';
    const name = NAMES[e.kind], wide = name.length * 7 + 8;
    const row = x >= rowEnd[0] ? 0 : x >= rowEnd[1] ? 1 : x >= rowEnd[2] ? 2 : -1;
    if (row < 0) continue;
    rowEnd[row] = x + wide;
    tags += '<text class="mt mt-' + tone + '" x="' + (x + 2).toFixed(1) + '" y="' + (MON.mark + 15 + row * 15) + '">' + name + '</text>';
  }
  mon.innerHTML = '<path class="mg" d="' + grid + '"/><line class="mb" x1="0" x2="' + MON.w + '" y1="' + MON.mark + '" y2="' + MON.mark + '"/>' + tags + '<path class="mtr" d="' + pathOf(pts) + '"/>';
}

// ---- heart: activation waves ----
function capsule(a, b, r) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) || 0, pts = [];
  for (let i = 0; i <= 16; i++) { const t = ang + Math.PI / 2 + (Math.PI * i) / 16; pts.push([b[0] + r * Math.cos(t), b[1] + r * Math.sin(t)]); }
  for (let i = 0; i <= 16; i++) { const t = ang - Math.PI / 2 + (Math.PI * i) / 16; pts.push([a[0] + r * Math.cos(t), a[1] + r * Math.sin(t)]); }
  return onTop(pts, TOP, P, true);
}
function waveHtml(e, cls) {
  if (!e) return "";
  const dt = T - e.t;
  if (dt > 520) return "";
  const caps = [];
  const grow = (o, speed, delay = 4) => caps.push([o, o, Math.max(0.1, (dt - delay) * speed)]);
  if (e.ch === "A") grow(e.kind === "AP" ? ORIGIN.A : ORIGIN.sinus, 1.3);
  else if (e.shape === "N") { const s = clamp(dt * 2.4 / 86, 0, 1); caps.push([ORIGIN.hisFrom, [ORIGIN.hisFrom[0] + (ORIGIN.hisTo[0] - ORIGIN.hisFrom[0]) * s, ORIGIN.hisFrom[1]], Math.max(0.1, dt * 1.55)]); }
  else if (e.shape === "RV") grow(ORIGIN.V, 1.5);
  else if (e.shape === "BIV") { grow(ORIGIN.V, 1.5); grow(ORIGIN.LV, 1.5); }
  else if (e.shape === "ESC") grow(ORIGIN.escape, 1.25);
  const d = caps.map(([a, b, r]) => capsule(a, b, Math.min(r, 300))).join("");
  const r = Math.max(...caps.map((c) => c[2]));
  const tint = dt < 300 ? 0.24 : 0.24 * Math.max(0, 1 - (dt - 300) / 220);
  return '<path class="' + cls + '" style="opacity:' + tint.toFixed(3) + '" d="' + d + '"/>' + (r < 240 ? '<path class="iso-line pm-front" style="opacity:' + (1 - r / 240).toFixed(3) + '" d="' + d + '"/>' : "");
}
const flashEls = [...svg.querySelectorAll("[data-flash]")];
function drawHeart() {
  const lastOf = (ch) => { for (let i = events.length - 1; i >= 0; i--) if (events[i].ch === ch && events[i].shape) return events[i]; return null; };
  const a = lastOf("A"), v = lastOf("V");
  waveA.innerHTML = waveHtml(a, a && a.kind === "AP" ? "pm-act" : "pm-own");
  waveV.innerHTML = waveHtml(v, v && (v.kind === "VP" || v.kind === "BP") ? "pm-act" : "pm-own");
  const flash = {};
  let glowHtml = "";
  for (let i = events.length - 1; i >= 0 && T - events[i].t < 260; i--) {
    const e = events[i];
    if (!SPIKE[e.kind]) continue;
    const f = Math.exp(-(T - e.t) / 70);
    const chans = e.ch === "A" ? ["A"] : S.mode === "LEADLESS" ? ["leadless"] : e.kind === "BP" ? ["V", "LV"] : ["V"];
    for (const ch of chans) {
      if (flash[ch] !== undefined) continue;
      flash[ch] = f;
      const c = iso(TIPS[ch], P);
      glowHtml += '<circle class="pm-glow" cx="' + c[0] + '" cy="' + c[1] + '" r="' + (3 + (T - e.t) / 40).toFixed(2) + '" style="opacity:' + (0.85 * f).toFixed(3) + '"/>';
    }
  }
  for (const el of flashEls) el.style.opacity = (flash[el.dataset.flash] || 0).toFixed(3);
  glow.innerHTML = glowHtml;
}

// ---- plain-language status ----
function explain(e) {
  const m = M(), dd = m.paceA && m.paceV;
  switch (e.kind) {
    case "AP": return ["Atrium paced", (S.sinus ? "The sinus node was too slow" : "The sinus node is not firing") + ", so the pacemaker paced the right atrium." + (S.block ? (dd ? " Heart block stops it reaching the ventricles, so the device will pace them after the AV delay." : " But with heart block the impulse cannot reach the ventricles. An atrial-only pacemaker cannot help here; only the slow escape rhythm keeps the ventricles going.") : " The impulse then travels down the heart's own AV conduction to the ventricles.")];
    case "AS": return ["Atrial beat sensed", "The sinus node fired in time, so the pacemaker held off its atrial pulse." + (dd ? " It now waits an AV delay (" + (m.biv ? C.savCrt : C.sav) + " ms) for the ventricles to follow." : "")];
    case "A": return ["P wave, not sensed", S.sensing ? "This mode has no atrial lead, so the pacemaker cannot see the atria. Atria and ventricles beat independently (AV dissociation)." : "Sensing is off, so the pacemaker ignores the heart's own beats."];
    case "VP": return ["Ventricle paced", dd ? "No ventricular beat arrived within the AV delay, so it paced the right ventricle, keeping the ventricles in step with the atria." : "The ventricles did not beat in time, so it paced the right ventricle. The beat starts at the lead tip and spreads slowly, so the QRS is wide."];
    case "BP": return ["Both ventricles paced (CRT)", "Pulses from the right-ventricle and left-ventricle leads start activation on both sides at once, so the walls contract together and the QRS is narrower than with right-ventricle pacing alone."];
    case "VS": return ["Ventricular beat sensed", "The ventricles beat on their own in time, so the pacemaker held off its ventricular pulse."];
    case "V": return ["Ventricular beat, not sensed", S.sensing ? "This mode does not watch the ventricles." : "Sensing is off, so the pacemaker keeps to its fixed schedule regardless."];
    case "APX": case "VPX": return ["Pulse, no capture", "The pulse was weaker than the capture threshold (" + C.thr + " V), so the muscle did not respond: a spike with nothing after it. Raise the output."];
    case "APR": case "VPR": return ["Pulse ignored", "The pulse landed while the muscle was still recovering from the previous beat (refractory), so nothing happened. This happens when sensing is off."];
  }
  return ["", ""];
}
const el = { state: $("#pm-state"), why: $("#pm-why"), bar: $("#pm-bar"), next: $("#pm-next"), count: $("#pm-count"), mode: $("#pm-mode-what"), use: $("#pm-mode-use"), code: $("#pm-mode-code") };
function drawStatus() {
  const last = events[events.length - 1];
  if (last) {
    const [a, b] = explain(last);
    if (el.state.textContent !== a || el.why.textContent !== b) { el.state.textContent = a; el.why.textContent = b; el.state.dataset.tone = TONE[last.kind]; }
  }
  const m = M(), LRI = 60000 / S.rate;
  let due, what;
  if (m.paceA && m.paceV) {
    if (avDue !== null) { due = avDue - T; what = "Ventricular pulse in " + Math.max(0, Math.round(due)) + " ms (AV delay)"; }
    else { due = lastVDev + LRI - (m.biv ? C.pavCrt : C.pav) - T; what = "Atrial pulse in " + Math.max(0, Math.round(due / 10) * 10) + " ms"; }
  } else if (m.paceA) { due = lastADev + LRI - T; what = "Atrial pulse in " + Math.max(0, Math.round(due / 10) * 10) + " ms"; }
  else { due = lastVDev + LRI - T; what = "Ventricular pulse in " + Math.max(0, Math.round(due / 10) * 10) + " ms"; }
  el.bar.style.width = clamp(100 * (1 - Math.max(0, due) / LRI), 0, 100).toFixed(1) + "%";
  el.next.textContent = what + (S.sensing ? ", unless the heart beats first" : " (sensing off: fixed schedule)");
  const recent = events.filter((e) => e.t > T - 10000);
  const n = (...ks) => recent.filter((e) => ks.includes(e.kind)).length;
  el.count.textContent = "Last 10 s: atria " + n("AP") + " paced / " + n("AS", "A") + " own · ventricles " + n("VP", "BP") + " paced / " + n("VS", "V") + " own";
  const text = m.code + (S.sensing ? "" : " (sensing off)") + " · " + (last ? explain(last)[0].toLowerCase() : "");
  if (readout.textContent !== text) readout.textContent = text;
}
function draw() { drawPaper(); drawMonitor(); drawHeart(); drawStatus(); }

// ---- controls ----
const asyncCode = { AAI: "AOO", VVI: "VOO", DDD: "DOO", CRT: "DOO + LV", LEADLESS: "VOO" };
function applyMode() {
  const m = M();
  for (const g2 of svg.querySelectorAll("[data-lead]")) g2.style.display = (g2.dataset.lead === "gen" ? S.mode !== "LEADLESS" : m.leads.includes(g2.dataset.lead)) ? "" : "none";
  for (const t of stage.querySelectorAll(".pm-tag")) t.hidden = !t.dataset.show.split(" ").includes(S.mode);
  for (const b of document.querySelectorAll("[data-mode]")) b.setAttribute("aria-pressed", String(b.dataset.mode === S.mode));
  el.code.textContent = (S.sensing ? m.code : asyncCode[S.mode]) + " · " + m.name;
  el.mode.textContent = m.what + (S.sensing ? "" : " Sensing is off, so it paces at a fixed rate whatever the heart does (asynchronous " + asyncCode[S.mode] + ").");
  el.use.textContent = "Used for: " + m.use;
  if (engrave) engrave.textContent = (S.mode === "CRT" ? "CRT-P" : S.mode) + " " + S.rate;
}
const bind = (id, key, fmt) => {
  const input = $("#" + id), out = $("#" + id + "-v");
  const show = () => { out.textContent = fmt(S[key]); };
  input.addEventListener("input", () => { S[key] = Number(input.value); changed(); show(); applyMode(); syncPreset(); if (paused) draw(); });
  show();
  return (v) => { input.value = v; S[key] = v; show(); };
};
const setSinus = bind("pm-sinus", "sinus", (v) => (v ? v + " bpm" : "stopped"));
const setEscape = bind("pm-escape", "escape", (v) => (v ? v + " bpm" : "none"));
const setRate = bind("pm-rate", "rate", (v) => v + " bpm");
const setVolts = bind("pm-volts", "volts", (v) => v.toFixed(2) + " V" + (v < C.thr ? " (below the " + C.thr + " V threshold)" : ""));
const sense = $("#pm-sense"), block = $("#pm-block");
sense.addEventListener("change", () => { S.sensing = sense.checked; changed(); applyMode(); syncPreset(); });
block.addEventListener("change", () => { S.block = block.checked; $("#pm-escape").disabled = !S.block; changed(); syncPreset(); });
for (const b of document.querySelectorAll("[data-mode]")) b.addEventListener("click", () => { S.mode = b.dataset.mode; changed(); applyMode(); syncPreset(); if (paused) draw(); });
const PRESETS = {
  ssd: { mode: "AAI", sinus: 35, block: false, escape: 30, rate: 60, volts: 2.5, sensing: true },
  chbVVI: { mode: "VVI", sinus: 75, block: true, escape: 30, rate: 60, volts: 2.5, sensing: true },
  chbDDD: { mode: "DDD", sinus: 75, block: true, escape: 30, rate: 60, volts: 2.5, sensing: true },
  aaiWrong: { mode: "AAI", sinus: 40, block: true, escape: 30, rate: 60, volts: 2.5, sensing: true },
  healthy: { mode: "DDD", sinus: 75, block: false, escape: 30, rate: 60, volts: 2.5, sensing: true },
  crt: { mode: "CRT", sinus: 70, block: false, escape: 30, rate: 60, volts: 2.5, sensing: true },
  leadless: { mode: "LEADLESS", sinus: 75, block: true, escape: 30, rate: 60, volts: 2.5, sensing: true },
  magnet: { mode: "DDD", sinus: 75, block: false, escape: 30, rate: 60, volts: 2.5, sensing: false },
  low: { mode: "VVI", sinus: 75, block: true, escape: 30, rate: 60, volts: 0.5, sensing: true },
};
const presetButtons = [...document.querySelectorAll("[data-preset]")];
function syncPreset() { for (const b of presetButtons) { const p = PRESETS[b.dataset.preset]; b.setAttribute("aria-pressed", String(Object.keys(p).every((key) => S[key] === p[key]))); } }
for (const b of presetButtons) b.addEventListener("click", () => {
  const p = PRESETS[b.dataset.preset];
  S.mode = p.mode; setSinus(p.sinus); setEscape(p.escape); setRate(p.rate); setVolts(p.volts);
  sense.checked = S.sensing = p.sensing; block.checked = S.block = p.block; $("#pm-escape").disabled = !S.block;
  changed(); applyMode(); syncPreset(); if (paused) draw();
});
let paused = false;
const speedButtons = [...document.querySelectorAll("[data-speed]")];
function setSpeed(v) { paused = v === 0; if (v) S.speed = v; for (const b of speedButtons) b.setAttribute("aria-pressed", String(Number(b.dataset.speed) === v)); run(); }
for (const b of speedButtons) b.addEventListener("click", () => setSpeed(Number(b.dataset.speed)));
$("#pm-labels").addEventListener("change", (e) => stage.classList.toggle("pm-nolabels", !e.target.checked));
$("#pm-theme").addEventListener("click", () => { const t = document.body.dataset.theme === "dark" ? "light" : "dark"; document.body.dataset.theme = t; const iso2 = document.querySelector(".iso"); if (iso2) iso2.dataset.theme = t; });

advance(8000);
let frame = 0, last = 0, visible = false;
function tick(now) {
  const dt = last ? Math.min(now - last, 50) : 16;
  last = now;
  if (!paused) advance(T + dt * S.speed);
  draw();
  frame = visible && !paused ? requestAnimationFrame(tick) : 0;
}
function run() { if (!frame && visible && !paused) { last = 0; frame = requestAnimationFrame(tick); } }
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
applyMode(); syncPreset();
setSpeed(still.matches ? 0 : 1);
draw();
`;

const css = `<style>
.iso-plate{--anatomy-weight:.8px}
.pm-floor{fill:var(--anatomy-shade-1);stroke:none}
.pm-hole{fill:var(--anatomy-halo);stroke:none}
.pm-act{fill:var(--anatomy-red);stroke:none}
.pm-own{fill:var(--anatomy-blue);stroke:none}
.pm-front{stroke:var(--anatomy-lit);stroke-width:1.3}
.pm-glow{fill:var(--anatomy-red);filter:blur(2.5px)}
.pm-grid{stroke:var(--anatomy-faint);stroke-width:.4}
.iso-stage{position:relative}
.pm-tag{position:absolute;transform:translateY(-50%);font:600 11.5px/1.2 system-ui,sans-serif;color:var(--anatomy-strong);background:color-mix(in srgb,var(--anatomy-card) 88%,transparent);border:1px solid var(--anatomy-mid);border-radius:999px;padding:3px 8px 3px 14px;white-space:nowrap;pointer-events:none}
.pm-tag::before{content:"";position:absolute;left:-4px;top:50%;width:7px;height:7px;margin-top:-4px;border-radius:50%;background:var(--anatomy-strong);box-shadow:0 0 0 2px var(--anatomy-card)}
.pm-tag[data-side="left"]{transform:translate(-100%,-50%);padding:3px 14px 3px 8px}
.pm-tag[data-side="left"]::before{left:auto;right:-4px}
.pm-tag[data-side="up"]{transform:translate(-50%,calc(-100% - 9px));padding:3px 8px}
.pm-tag[data-side="up"]::before{left:50%;top:auto;bottom:-13px;margin:0 0 0 -4px}
.pm-nolabels .pm-tag{display:none}
.pm-panel{margin-top:18px;display:grid;gap:14px;font:14px/1.45 system-ui,sans-serif;color:var(--anatomy-text)}
.pm-monitor{width:100%;height:auto;display:block;border:1px solid var(--anatomy-mid);background:var(--anatomy-card)}
.pm-monitor .mg{stroke:color-mix(in srgb,var(--anatomy-red) 22%,transparent);stroke-width:1;fill:none}
.pm-monitor .mb{stroke:var(--anatomy-mid);stroke-width:1}
.pm-monitor .mtr{fill:none;stroke:var(--anatomy-strong);stroke-width:2;stroke-linejoin:round}
.pm-monitor .mk{stroke-width:3;stroke:var(--anatomy-mid)}
.pm-monitor .mk-pace{stroke:var(--anatomy-red)}.pm-monitor .mk-sense{stroke:var(--anatomy-blue)}.pm-monitor .mk-fail{stroke:var(--anatomy-red);stroke-dasharray:3 3}
.pm-monitor .mt{font:600 12.5px system-ui,sans-serif;fill:var(--anatomy-muted)}
.pm-monitor .mt-pace,.pm-monitor .mt-fail{fill:var(--anatomy-red)}.pm-monitor .mt-sense{fill:var(--anatomy-blue)}
.pm-mon-title{display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;font:12px var(--anatomy-mono);color:var(--anatomy-muted);margin-bottom:4px}
.pm-box{border:1px solid var(--anatomy-mid);padding:12px 14px;background:var(--anatomy-card)}
#pm-mode-code{font:700 17px/1.3 system-ui,sans-serif;color:var(--anatomy-strong)}
#pm-mode-use{margin-top:4px;color:var(--anatomy-muted);font-size:13px}
#pm-state{font:700 22px/1.2 system-ui,sans-serif;color:var(--anatomy-strong)}
#pm-state[data-tone="pace"],#pm-state[data-tone="fail"]{color:var(--anatomy-red)}#pm-state[data-tone="sense"],#pm-state[data-tone="own"]{color:var(--anatomy-blue)}
#pm-why{margin:4px 0 10px;min-height:2.9em}
.pm-track{height:8px;background:var(--anatomy-faint);border-radius:4px;overflow:hidden}
#pm-bar{height:100%;width:0;background:var(--anatomy-red)}
.pm-small{font-size:12.5px;color:var(--anatomy-muted);margin-top:6px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
.pm-controls{display:grid;grid-template-columns:1fr 1fr;gap:12px 22px}
.pm-controls label{display:block;font-weight:600;color:var(--anatomy-strong)}
.pm-controls output{font-weight:400;color:var(--anatomy-text);margin-left:6px}
.pm-controls input[type=range]{width:100%;accent-color:var(--anatomy-red)}
.pm-controls input:disabled{opacity:.4}
.pm-help{font-size:12.5px;color:var(--anatomy-muted)}
.pm-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.pm-row button{font:600 13px system-ui,sans-serif;padding:7px 12px;border:1px solid var(--anatomy-mid);background:var(--anatomy-card);color:var(--anatomy-strong);border-radius:6px;cursor:pointer}
.pm-row button[aria-pressed="true"]{background:var(--anatomy-strong);color:var(--anatomy-card)}
.pm-row button[data-mode]{font-size:14px;padding:8px 14px}
.pm-lbl{font-size:12px;color:var(--anatomy-muted);text-transform:uppercase;letter-spacing:.08em;margin-right:4px}
@media (max-width:640px){.pm-controls{grid-template-columns:1fr}.pm-tag{font-size:10px;padding:2px 6px 2px 11px}.pm-tag[data-side="left"]{padding:2px 11px 2px 6px}.pm-tag[data-minor],.pm-long{display:none}.pm-monitor .mt{font-size:18px}}
</style>`;

const panel = `<div class="pm-panel">
  <div class="pm-row"><span class="pm-lbl">Pacemaker type</span>
    <button data-mode="AAI">AAI · atrial</button><button data-mode="VVI">VVI · ventricular</button><button data-mode="DDD">DDD · dual-chamber</button><button data-mode="CRT">CRT · biventricular</button><button data-mode="LEADLESS">Leadless</button>
  </div>
  <div class="pm-box"><div id="pm-mode-code"></div><div id="pm-mode-what"></div><div id="pm-mode-use"></div></div>
  <div>
    <div class="pm-mon-title"><span>ECG (lead II) · newest on the right · 6 s</span><span>red = pacemaker · blue = heart's own beat · short marks atrium, tall marks ventricle</span></div>
    <svg class="pm-monitor" id="pm-monitor" viewBox="0 0 900 220" role="img" aria-label="Scrolling ECG with each atrial and ventricular event labelled"></svg>
  </div>
  <div class="pm-box" aria-live="polite">
    <div id="pm-state"></div>
    <div id="pm-why"></div>
    <div class="pm-track"><div id="pm-bar"></div></div>
    <div class="pm-small"><span id="pm-next"></span><span id="pm-count"></span></div>
  </div>
  <div class="pm-row"><span class="pm-lbl">Try a scenario</span>
    <button data-preset="ssd">Sinus node disease → AAI</button>
    <button data-preset="chbVVI">Heart block → VVI</button>
    <button data-preset="chbDDD">Heart block → DDD</button>
    <button data-preset="aaiWrong">Heart block → AAI (wrong choice)</button>
    <button data-preset="healthy">Healthy rhythm (device quiet)</button>
    <button data-preset="crt">Heart failure → CRT</button>
    <button data-preset="leadless">Leadless</button>
    <button data-preset="magnet">Magnet: sensing off</button>
    <button data-preset="low">Output too low</button>
  </div>
  <div class="pm-controls">
    <div><label for="pm-sinus">Sinus node rate <output id="pm-sinus-v"></output></label><input id="pm-sinus" type="range" min="0" max="120" step="5" value="75"><div class="pm-help">The heart's natural pacemaker, which makes the P wave. 0 means it has stopped.</div></div>
    <div><label><input id="pm-block" type="checkbox" checked> Complete heart block</label><div class="pm-help">When ticked, no atrial beats reach the ventricles. When unticked, each P wave is conducted after about 160 ms.</div>
      <label for="pm-escape" style="margin-top:6px">Ventricular escape rate <output id="pm-escape-v"></output></label><input id="pm-escape" type="range" min="0" max="50" step="5" value="30"><div class="pm-help">The slow backup rhythm the ventricles make on their own during block.</div></div>
    <div><label for="pm-rate">Pacemaker lower rate <output id="pm-rate-v"></output></label><input id="pm-rate" type="range" min="40" max="90" step="5" value="60"><div class="pm-help">The slowest the device allows the heart to go.</div></div>
    <div><label for="pm-volts">Pulse output <output id="pm-volts-v"></output></label><input id="pm-volts" type="range" min="0.25" max="5" step="0.25" value="2.5"><div class="pm-help">The heart responds only above its capture threshold (0.75 V here).</div>
      <label style="margin-top:6px"><input id="pm-sense" type="checkbox" checked> Sensing on</label><div class="pm-help">Unticked = asynchronous pacing (AOO, VOO or DOO), as when a magnet is held over many pacemakers.</div></div>
  </div>
  <div class="pm-row"><span class="pm-lbl">Speed</span>
    <button data-speed="1">Real time</button><button data-speed="0.25">Slow ×¼</button><button data-speed="0.1">Very slow ×⅒</button><button data-speed="0">Pause</button>
    <span class="pm-lbl" style="margin-left:12px">View</span>
    <label class="pm-help"><input id="pm-labels" type="checkbox" checked> Labels</label>
    <button id="pm-theme">Light / dark</button>
  </div>
</div>`;

const body = css + k.plateHtml({
  fig: "Fig 2",
  title: "Pacemaker lab",
  hint: "Interactive · controls below",
  readout: "DDD · ventricle paced",
  keys: [
    { mark: "red", label: "Red: a pacemaker pulse and the wave of activation it starts" },
    { mark: "blue", label: "Blue: the heart's own beat (sinus node, conducted or escape)" },
    { mark: "raised", label: "Heart model cut open to show all four chambers" },
  ],
  caption:
    "Pacemaker modes use the NBG code: the 1st letter is the chamber paced, the 2nd the chamber sensed (A atrium, V ventricle, D both, O none), and the 3rd the response to a sensed beat (I inhibit, D inhibit and trigger, O none). AAI paces the atrium, VVI the ventricle, and DDD both in sequence. CRT adds a left-ventricle lead so both ventricles are paced together, and a leadless pacemaker sits entirely inside the right ventricle. Teaching model, not to scale: thresholds, delays and refractory periods are typical programmed values, not one device's. Upper-rate behaviour, rate response and mode switching are left out.",
  body: `<div class="iso-stage" role="img" aria-label="Isometric drawing of the pacemaker and heart model">${svg}${tags}</div>${panel}`,
});

const name = theme === "dark" ? "pacemaker-lab-dark.html" : "pacemaker-lab.html";
writeFileSync(join(HERE, name), k.pageHtml({ title: "Pacemaker lab", theme, body, script: kitScript() + live, width: 980 }));
console.log("wrote", name);

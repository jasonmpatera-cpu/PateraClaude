// Fig: how a single-chamber (VVI) pacemaker paces the heart.
// node figures/pacemaker/build.mjs [--light]
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../.claude/skills/anatomy/kit/iso-kit.mjs";
import * as G from "../../.claude/skills/anatomy/kit/lathe.mjs";
import { tubePieces, tubeSvg } from "../../.claude/skills/anatomy/kit/tube.mjs";
import { kitScript } from "../../.claude/skills/anatomy/scripts/inline-kit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";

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
const W = 640;
const H = 380;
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

// lead route inside the right heart (world), and its tip electrode
const TIP_FROM = [...wl([40, 25]), FLOOR + LEAD_R];
const TIP_TO = [...wl([55.5, 22]), FLOOR + LEAD_R];
const HOLE = [...wl([-68.6, 28]), FLOOR + 3.2];
const INNER = G.fillet([HOLE, [...wl([-61, 28]), FLOOR + LEAD_R + 0.2], [...wl([-45, 32]), FLOOR + LEAD_R], [...wl([-27, 31]), FLOOR + LEAD_R], [...wl([2, 33]), FLOOR + LEAD_R], [...wl([28, 28.5]), FLOOR + LEAD_R], TIP_FROM], 10, 7, {});
const OUTER = G.fillet([[PORT[0] + 9, PORT[1], PORT[2]], [PORT[0] + 22, PORT[1] + 2, PORT[2] - 0.8], [-80, PORT[1] - 4, BOARD_H + LEAD_R + 0.2], [...wl([-80.5, 28]), FLOOR + 3.2]], 12, 7, {});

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

// ---------- pulse generator ----------
function generator() {
  const out = [`<path class="iso-halo" d="${k.haloOf(k.insetPlan(PAD, 4), 0, 1, P)}" style="filter:blur(5px)"/>`];
  out.push(S(k.slabOf(PAD, 0, CAN_Z, P, 4), { tone: "lo", crease: "none" }));
  out.push(L(k.planOutline(k.insetPlan(PAD, 2.4), CAN_Z, P, 4), { tone: "faint" }));
  const seam = L(k.sideSeam(CAN, CAN_Z + CAN_H / 2, P, 10), { tone: "lo" });
  out.push(S(k.slabOf(CAN, CAN_Z, CAN_H, P, 10, 1.4), { tone: "hi", inner: seam }));
  // laser etching: one engraved label and printed rule lines
  out.push(k.faceTextSvg(k.topMatrix([CAN.x + 14, CAN.y + 22], CAN_Z + CAN_H, P, "x"), "VVI 60", { size: 4.2, tone: "mid" }));
  const rules = [30, 34, 38].map((y, i) => k.lineOnTop([CAN.x + 14, CAN.y + y], [CAN.x + 14 + [26, 20, 14][i], CAN.y + y], CAN_Z + CAN_H, P)).join("");
  out.push(L(rules, { tone: "faint", free: true }));
  // header (epoxy) with port, set screw and suture hole
  out.push(S(k.slabOf(HEADER, CAN_Z, HEADER_H, P, 4, 0.6), { tone: "hi", crease: "lo" }));
  const screw = [HEADER.x + 8, PORT[1]];
  out.push(S(k.cylinder(screw[0], screw[1], 2.4, CAN_Z + HEADER_H, 0.7, P, 18), { tone: "mid" }));
  out.push(L(k.lineOnTop([screw[0] - 1.6, screw[1] + 0.6], [screw[0] + 1.6, screw[1] - 0.6], CAN_Z + HEADER_H + 0.7, P), { tone: "lo" }));
  out.push(L(k.sideRing([HEADER.x + HEADER.w, HEADER.y + HEADER.d - 6, CAN_Z + 5.4], 1.8, "x", P), { tone: "mid" }));
  out.push(L(k.sideRing(PORT, 3.6, "x", P), { tone: "lo" }));
  // lead connector boot (strain relief) leaving the port
  const boot = G.frameAlong(PORT, [1, 0, 0]);
  out.push(S(G.solidOf([[0, 3.2], [2, 3.2], [5, 2.6, 1], [9, LEAD_R + 0.1]], boot, P, {}), { tone: "mid" }));
  return out.join("");
}

// ---------- heart model ----------
const OUTER_PIECES = tubePieces(OUTER, LEAD_R, P, { maxLength: 400 });
const INNER_PIECES = tubePieces(INNER, LEAD_R, P, { maxLength: 400 });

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

function leadOutside() {
  const out = OUTER_PIECES.map((piece) => tubeSvg(piece, { tone: "mid" }));
  out.push(`<path data-part="flash-out" class="iso-line pm-flash" data-tone="lit" d="${k.pathOf([PORT, ...OUTER].map(at))}" style="opacity:0"/>`);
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
      items.push({ at: wl([-25, 16]), svg: leaflet([-28, 19], [-17, 24]) }); // septal leaflet, tricuspid
      items.push({ at: wl([-26, 43]), svg: leaflet([-30, 44], [-19, 40]) }); // anterior leaflet
      items.push({ at: wl([8, 44]), svg: S(k.cylinder(...wl([8, 44]), 2.6, FLOOR, 4.4, P, 18), { tone: "hi" }) }); // papillary muscle
      for (const [x, y, w] of [[30, 40, 9], [42, 34, 7], [22, 44, 8]]) {
        items.push({ at: wl([x, y]), svg: S(k.slabOf({ x: wl([x, y])[0] - w / 2, y: wl([x, y])[1] - 1, w, d: 2, r: 1 }, FLOOR, 1.6, P, 3), { tone: "hi", crease: "faint" }) }); // trabeculae
      }
      items.push({ at: wl([-10, 30]), svg: lead() });
    } else {
      items.push({ at: wl([-23, 1]), svg: leaflet([-29, -5], [-18, -1]) }); // anterior mitral leaflet
      items.push({ at: wl([-25, -30]), svg: leaflet([-29, -29], [-19, -24]) }); // posterior mitral leaflet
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

function lead() {
  const out = [];
  // grommet where the lead leaves the atrial wall (it ran in from the superior vena cava)
  out.push(`<path class="pm-hole" d="${k.sideRing(HOLE, 2.3, "x", P)}"/>`);
  out.push(L(k.sideRing(HOLE, 2.9, "x", P), { tone: "mid" }));
  out.push(...INNER_PIECES.map((piece) => tubeSvg(piece, { tone: "mid" })));
  out.push(`<path data-part="flash-in" class="iso-line pm-flash" data-tone="lit" data-free="start" d="${k.pathOf(INNER.map(at))}" style="opacity:0"/>`);
  // tip: ring electrode (anode), insulation, tip electrode (cathode) with tines
  const axis = G.unit3(G.sub3(TIP_TO, TIP_FROM));
  const F = G.frameAlong(TIP_FROM, axis);
  const len = G.len3(G.sub3(TIP_TO, TIP_FROM));
  out.push(S(G.solidOf([[0, LEAD_R], [len - 8, LEAD_R]], F, P, {}), { tone: "mid" }));
  out.push(`<g data-part="ring">${S(G.disc(len - 13, len - 9.6, LEAD_R + 0.25, F, P), { tone: "hi", lit: true })}</g>`);
  for (const sign of [-1, 1]) {
    const from = G.pointOf(F, len - 5.5, LEAD_R, sign > 0 ? Math.PI / 2 : -Math.PI / 2);
    const to = G.add3(from, G.add3(G.mul3(axis, -3.2), [0, 0, 0]));
    const tipOut = G.add3(to, G.mul3(G.radialOf(F, sign > 0 ? Math.PI / 2 : -Math.PI / 2), 2.4));
    out.push(L(k.pathOf([at(from), at(tipOut)]), { tone: "mid", free: "end" }));
  }
  out.push(S(G.solidOf([[len - 8, LEAD_R], [len - 3, LEAD_R + 0.15], [len - 1.4, 1.35, 1], [len, 0.2, 1]], F, P, {}), { tone: "hi", lit: true }));
  return out.join("");
}

// activation is drawn on the cut surface: the top face with the chambers removed
const VENT = [[-24, -90], [130, -90], [130, 90], [-24, 90]].map(wl);
const VENT_CLIP = `<clipPath id="pm-vent"><path d="${ringPath(VENT, TOP)}"/></clipPath>`;
const TOP_CLIP = `<clipPath id="pm-top"><path clip-rule="evenodd" d="${ringPath(OUTLINE, TOP)}${ringPath(RIGHT, TOP)}${ringPath(LEFT, TOP)}"/></clipPath>`;

const PK = pockets();
const svg = k.figureSvg({
  width: W,
  height: H,
  label:
    "A cutaway heart model on a display board, connected to a pacemaker. The pulse generator lies on a felt pad; its lead runs across the board, into the right atrium, through the tricuspid valve and ends with its tip electrode at the apex of the right ventricle. When the heart's own beat is late, the generator fires: the lead flashes, and a wave of activation spreads slowly out from the tip across the heart muscle. When the heart beats on time, the device senses the beat and holds off. A programmer at the back prints the ECG and marker channel on a paper strip.",
  body: [
    `<defs>${PK.defs}${TOP_CLIP}${VENT_CLIP}<clipPath id="pm-strip"><path d="${ringPath(k.ringOf({ ...STRIP, r: 0 }, 1), STRIP_Z)}"/></clipPath></defs>`,
    plate(),
    strip(),
    `<g clip-path="url(#pm-strip)"><g data-part="paper"></g></g>`,
    recorder(),
    generator(),
    board(),
    leadOutside(),
    plaque(),
    PK.body,
    `<g clip-path="url(#pm-vent)"><g clip-path="url(#pm-top)" data-part="wave"></g></g>`,
    `<g data-part="tipglow"></g>`,
  ],
});

// ---------- live ----------
const live = `
const P = ${JSON.stringify(P)};
const M = ${JSON.stringify(MODEL)};
const HEART = ${JSON.stringify(HEART)};
const TOP = ${TOP}, STRIP = ${JSON.stringify(STRIP)}, STRIP_Z = ${STRIP_Z}, BASELINE_Y = ${BASELINE_Y}, MARK_Y = ${MARK_Y};
const V = ${V_PAPER}, GAIN = ${MODEL.gain * MM};
const TIP = ${JSON.stringify(TIP_TO)};
const ESCAPE = 60000 / M.lowerRate;
const PACED_ORIGIN = ${JSON.stringify(wl([54, 24]))};
const HIS_FROM = ${JSON.stringify(wl([-26, 9]))}, HIS_TO = ${JSON.stringify(wl([60, 9]))};
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const paper = svg.querySelector('[data-part="paper"]');
const wave = svg.querySelector('[data-part="wave"]');
const glow = svg.querySelector('[data-part="tipglow"]');
const flashes = [...svg.querySelectorAll(".pm-flash")];
const ringEl = svg.querySelector('[data-part="ring"]');
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const g = (t, m, s) => Math.exp(-0.5 * ((t - m) / s) ** 2);

// ECG lead II (mV) after an event: narrow conducted beat vs wide beat paced from the RV apex
const ecg = (kind, t) => kind === "VS"
  ? -0.1 * g(t, 22, 7) + 1.3 * g(t, 44, 9) - 0.25 * g(t, 64, 8) + 0.3 * g(t, 290, 42)
  : 0.12 * g(t, 22, 10) - 1.0 * g(t, 82, 30) + 0.1 * g(t, 150, 14) + 0.34 * g(t, 330, 52);

// timing: the heart's own escape rhythm fires 60000/own ms after the last activation; the device paces when ESCAPE passes with nothing sensed
let own = 40, nextOwn = 0, lastV = 0, T = 0, slow = false;
const events = [];
function advance(to) {
  while (true) {
    const pace = lastV + ESCAPE;
    const t = Math.min(pace, nextOwn);
    if (t > to) break;
    if (nextOwn <= pace) {
      events.push({ t: nextOwn, kind: "VS" }); lastV = nextOwn;
    } else {
      events.push({ t: pace, kind: "VP" }); lastV = pace;
    }
    // every activation, paced or own, also resets the heart's own (escape) pacemaker cells
    nextOwn = lastV + 60000 / own;
  }
  T = to;
  while (events.length && events[0].t < T - 12000) events.shift();
}
function setOwn(bpm) {
  bpm = clamp(Math.round(bpm), 25, 95);
  if (bpm === own) return;
  own = bpm;
  nextOwn = Math.max(T + 30, lastV + 60000 / own);
}

const toPaper = (t, mv) => iso([STRIP.x + (T - t) * V, BASELINE_Y - mv * GAIN, STRIP_Z], P);
function drawPaper() {
  const t0 = T - STRIP.w / V - 40;
  const live = events.filter((e) => e.t > t0 - 700);
  const pts = [];
  let ei = 0;
  for (let t = t0; t <= T; t += 4) {
    let mv = 0;
    for (const e of live) { const dt = t - e.t; if (dt >= 0 && dt < 700) mv += ecg(e.kind, dt); }
    while (ei < live.length && live[ei].t <= t) {
      const e = live[ei++];
      if (e.kind === "VP" && e.t > t0) { const base = toPaper(e.t, mv); pts.push(base, toPaper(e.t, 1.45), base); }
    }
    pts.push(toPaper(t, mv));
  }
  // grid: major 5 mm boxes (200 ms, 0.5 mV) moving with the paper
  const grid = [];
  const step = 200 * V;
  const shift = ((T * V) % step + step) % step;
  for (let x = STRIP.x + shift - step; x < STRIP.x + STRIP.w + step; x += step) grid.push(onTop([[x, STRIP.y], [x, STRIP.y + STRIP.d]], STRIP_Z, P));
  for (let y = STRIP.y + 2; y < STRIP.y + STRIP.d; y += 6.25) grid.push(onTop([[STRIP.x, y], [STRIP.x + STRIP.w, y]], STRIP_Z, P));
  // marker channel: VP tall, VS short; each event starts a 1000 ms escape bar that ends on the next event
  const marks = [], bars = [];
  const vis = events.filter((e) => e.t > t0);
  vis.forEach((e, i) => {
    const x = STRIP.x + (T - e.t) * V;
    marks.push({ kind: e.kind, d: onTop([[x, MARK_Y + 2], [x, MARK_Y - (e.kind === "VP" ? 5 : 2.5)]], STRIP_Z, P) });
    const end = i + 1 < vis.length ? vis[i + 1].t : T;
    bars.push(onTop([[x, MARK_Y], [STRIP.x + (T - end) * V, MARK_Y]], STRIP_Z, P));
  });
  paper.innerHTML =
    '<path class="iso-line pm-grid" d="' + grid.join("") + '"/>' +
    '<path class="iso-line" data-tone="lo" d="' + bars.join("") + '"/>' +
    '<path class="iso-line" data-tone="mid" d="' + marks.filter((m) => m.kind === "VS").map((m) => m.d).join("") + '"/>' +
    '<path class="iso-line" data-tone="lit" style="stroke-width:.9" d="' + marks.filter((m) => m.kind === "VP").map((m) => m.d).join("") + '"/>' +
    '<path class="iso-line" data-tone="hi" style="stroke-width:.8" d="' + pathOf(pts) + '"/>';
}

// activation: a capsule that grows from its origin; paced beats spread cell to cell (slow), conducted beats run down the septum first (fast)
function capsule(a, b, r) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const pts = [];
  for (let i = 0; i <= 16; i++) { const t = ang + Math.PI / 2 + (Math.PI * i) / 16; pts.push([b[0] + r * Math.cos(t), b[1] + r * Math.sin(t)]); }
  for (let i = 0; i <= 16; i++) { const t = ang - Math.PI / 2 + (Math.PI * i) / 16; pts.push([a[0] + r * Math.cos(t), a[1] + r * Math.sin(t)]); }
  return onTop(pts, TOP, P, true);
}
function drawHeart() {
  const last = events[events.length - 1];
  let html = "", glowHtml = "", flash = 0;
  if (last) {
    const dt = T - last.t;
    if (dt < 520) {
      let a, b, r;
      if (last.kind === "VP") { a = b = PACED_ORIGIN; r = Math.max(0.1, (dt - 6) * 1.5); }
      else { a = HIS_FROM; const s = clamp(dt * 2.4 / 86, 0, 1); b = [HIS_FROM[0] + (HIS_TO[0] - HIS_FROM[0]) * s, HIS_FROM[1]]; r = Math.max(0.1, dt * 1.55); }
      const front = dt < 200 ? 1 : 0;
      const tint = dt < 300 ? 0.16 : 0.16 * Math.max(0, 1 - (dt - 300) / 220);
      const d = capsule(a, b, Math.min(r, 300));
      html = '<path class="pm-act" style="opacity:' + tint.toFixed(3) + '" d="' + d + '"/>' + (front && r < 240 ? '<path class="iso-line" data-tone="lit" style="stroke-width:1.1;opacity:' + (1 - r / 240).toFixed(3) + '" d="' + d + '"/>' : "");
    }
    if (last.kind === "VP" && dt < 260) {
      flash = Math.exp(-dt / 70);
      const c = iso(TIP, P);
      glowHtml = '<circle class="pm-glow" cx="' + c[0] + '" cy="' + c[1] + '" r="' + (3 + dt / 40).toFixed(2) + '" style="opacity:' + (0.8 * flash).toFixed(3) + '"/>';
    }
    if (last.kind === "VS" && dt < 200) ringEl.style.opacity = String(0.55 + 0.45 * (1 - Math.exp(-dt / 50)));
    else ringEl.style.opacity = "1";
  }
  wave.innerHTML = html;
  glow.innerHTML = glowHtml;
  for (const f of flashes) f.style.opacity = flash.toFixed(3);
}

function describe() {
  const recent = events.slice(-8);
  const paced = recent.filter((e) => e.kind === "VP").length;
  const share = recent.length ? Math.round((paced / recent.length) * 100) : 0;
  const state = share === 100 ? "pacing at " + M.lowerRate + " bpm" : share === 0 ? "senses each beat, holds off" : share + "% paced";
  return "own rhythm " + own + " bpm · " + state + (slow ? " · ×0.2" : "");
}
function draw() {
  drawPaper();
  drawHeart();
  const text = describe();
  if (readout.textContent !== text) readout.textContent = text;
  const lastEvent = events[events.length - 1];
  if (lastEvent) { stage.dataset.event = lastEvent.kind; stage.dataset.since = String(Math.round(T - lastEvent.t)); }
  stage.setAttribute("aria-valuenow", String(own));
  stage.setAttribute("aria-valuetext", text);
}

// prefill the strip so it starts full
nextOwn = 60000 / own * 0.7;
advance(STRIP.w / V + 200);
let frame = 0, last = 0, visible = false, touring = true, clock = 0, idle = 0;
const TOUR = [40, 40, 75, 75, 56, 56];
function tick(now) {
  const dt = last ? Math.min(now - last, 50) : 16;
  last = now;
  if (touring) { clock += dt; setOwn(TOUR[Math.floor(clock / 5000) % TOUR.length]); }
  advance(T + dt * (slow ? 0.2 : 1));
  draw();
  frame = visible && !still.matches ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible && !still.matches) { last = 0; frame = requestAnimationFrame(tick); } };
const steer = (bpm) => { touring = false; setOwn(bpm); clearTimeout(idle); idle = setTimeout(() => { touring = true; clock = 0; }, 8000); if (still.matches) draw(); run(); };
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
stage.addEventListener("pointermove", (event) => {
  const box = svg.getBoundingClientRect();
  steer(25 + clamp((event.clientX - box.left) / box.width, 0, 1) * 70);
});
stage.addEventListener("click", () => { slow = !slow; draw(); });
stage.addEventListener("keydown", (event) => {
  let to = null;
  if (event.key === "ArrowRight" || event.key === "ArrowUp") to = own + 5;
  if (event.key === "ArrowLeft" || event.key === "ArrowDown") to = own - 5;
  if (event.key === " " || event.key === "Enter") { event.preventDefault(); slow = !slow; draw(); return; }
  if (to === null) return;
  event.preventDefault();
  steer(to);
});
draw();
`;

const css = `<style>
.pm-floor{fill:var(--anatomy-shade-1);stroke:none}
.pm-hole{fill:var(--anatomy-halo);stroke:none}
.pm-act{fill:var(--anatomy-lit);stroke:none}
.pm-glow{fill:var(--anatomy-lit);filter:blur(2.5px)}
.pm-grid{stroke:var(--anatomy-faint);stroke-width:.4}
.iso[data-theme="light"] .pm-act{fill:var(--anatomy-lit)}
</style>`;

const body = css + k.plateHtml({
  fig: "Fig 1",
  title: "Pacemaker, VVI 60",
  hint: "Move to set heart rate · click: slow",
  readout: "own rhythm 40 bpm · pacing at 60 bpm",
  keys: [
    { mark: "lit", label: "Tip electrode, the pacing pulse and the wave of activation it starts" },
    { mark: "raised", label: "Heart section: right atrium and ventricle (front), left atrium and ventricle (back)" },
    { mark: "edge", label: "Strip: ECG (lead II) above, marker channel below; tall mark = paced, short = sensed" },
  ],
  caption:
    "A single-chamber pacemaker programmed VVI at 60 bpm. Its lead runs through the right atrium and tricuspid valve to the apex of the right ventricle. After every beat it starts a 1000 ms timer. If the heart's own beat arrives first, the device senses it and restarts the timer without pacing. If the timer runs out, it delivers a pulse (typically about 2.5 V for 0.4 ms) between the tip and ring electrodes. Activation then spreads from the apex muscle cell to muscle cell, which is slower than the heart's own conduction system, so paced beats print wide and own beats narrow. The strip runs at 25 mm/s and 10 mm/mV. Teaching model, not to scale: timing values are typical programmed settings, not one device's.",
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Pacemaker: arrow keys set the heart's own rate, space toggles slow motion" aria-valuemin="25" aria-valuemax="95" aria-valuenow="40">${svg}</div>`,
});

const name = theme === "light" ? "pacemaker-light.html" : "pacemaker.html";
writeFileSync(join(HERE, name), k.pageHtml({ title: "Pacemaker", theme, body, script: kitScript() + live, width: 690 }));
console.log("wrote", name);

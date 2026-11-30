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


// ---------- labels: anchored to real parts, placed as HTML tags over the drawing ----------
const pct = (p) => { const [x, y] = at(p); return [r1((x / W) * 100), r1((y / H) * 100)]; };
const LABELS = [
  { text: "Pulse generator<span class=pm-long> (battery + circuit)</span>", p: [CAN.x + 26, CAN.y + 20, CAN_Z + CAN_H], side: "up" },
  { minor: 1, text: "Lead (insulated wire)", p: G.pointAlong(OUTER, G.pathLength(OUTER) * 0.35), side: "left" },
  { text: "Right atrium", p: [...wl([-55, 30]), FLOOR], side: "left" },
  { text: "Left atrium", p: [...wl([-50, -24]), FLOOR], side: "right" },
  { text: "Left ventricle", p: [...wl([30, -12]), FLOOR], side: "right" },
  { text: "Right ventricle", p: [...wl([16, 38]), FLOOR], side: "left" },
  { text: "Tip electrode", p: TIP_TO, side: "right" },
  { minor: 1, text: "Programmer (reads the device by radio)", p: [REC.x + 10, REC.y + 12, REC_H + 13], side: "up" },
  { minor: 1, text: "ECG printout", p: [STRIP.x + 230, STRIP.y + 36, STRIP_Z], side: "right" },
];
const tags = LABELS.map(({ text, p, side, minor }) => { const [x, y] = pct(p); return `<span class="pm-tag" data-side="${side}"${minor ? " data-minor" : ""} style="left:${x}%;top:${y}%">${text}</span>`; }).join("");

// ---------- live ----------
const live = `
const P = ${JSON.stringify(P)};
const TOP = ${TOP}, STRIP = ${JSON.stringify(STRIP)}, STRIP_Z = ${STRIP_Z}, BASELINE_Y = ${BASELINE_Y}, MARK_Y = ${MARK_Y};
const V = ${V_PAPER}, GAIN = ${MODEL.gain * MM};
const TIP = ${JSON.stringify(TIP_TO)};
const PACED_ORIGIN = ${JSON.stringify(wl([54, 24]))};
const HIS_FROM = ${JSON.stringify(wl([-26, 9]))}, HIS_TO = ${JSON.stringify(wl([60, 9]))};
const VRP = 300, TISSUE = 280; // device refractory after a pulse; muscle refractory after a beat (ms)
const $ = (s) => document.querySelector(s);
const stage = $(".iso-stage"), svg = stage.querySelector("svg");
const paper = svg.querySelector('[data-part="paper"]'), wave = svg.querySelector('[data-part="wave"]'), glow = svg.querySelector('[data-part="tipglow"]');
const flashes = [...svg.querySelectorAll(".pm-flash")];
const ringEl = svg.querySelector('[data-part="ring"]');
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const g = (t, m, s) => Math.exp(-0.5 * ((t - m) / s) ** 2);

// settings the controls change
const S = { own: 40, rate: 60, volts: 2.5, threshold: 0.75, sensing: true, speed: 1 };

// ECG lead II (mV) after a beat: narrow own beat vs wide beat started at the RV apex
const ecg = (kind, t) => (kind === "VS" || kind === "V")
  ? -0.1 * g(t, 22, 7) + 1.3 * g(t, 44, 9) - 0.25 * g(t, 64, 8) + 0.3 * g(t, 290, 42)
  : kind === "VP" ? 0.12 * g(t, 22, 10) - 1.0 * g(t, 82, 30) + 0.1 * g(t, 150, 14) + 0.34 * g(t, 330, 52) : 0;
const SPIKE = { VP: 1, VPX: 1, VPR: 1 };
const ACT = { VP: 1, VS: 1, V: 1 };

let T = 0, lastAct = -1e4, lastDev = 0, lastPace = -1e4, ownFloor = 0, paceFloor = 0;
const events = [];
function advance(to) {
  for (let guard = 0; guard < 200; guard++) {
    const pace = Math.max(lastDev + 60000 / S.rate, paceFloor);
    const ownT = S.own > 0 ? Math.max(lastAct + 60000 / S.own, ownFloor) : Infinity;
    const t = Math.min(pace, ownT);
    if (t > to) break;
    if (ownT <= pace) {
      lastAct = ownT;
      if (S.sensing && ownT - lastPace > VRP) { events.push({ t: ownT, kind: "VS" }); lastDev = ownT; }
      else events.push({ t: ownT, kind: "V" });
    } else {
      lastPace = pace; lastDev = pace;
      if (pace - lastAct <= TISSUE) events.push({ t: pace, kind: "VPR" });
      else if (S.volts >= S.threshold) { events.push({ t: pace, kind: "VP" }); lastAct = pace; }
      else events.push({ t: pace, kind: "VPX" });
    }
  }
  T = to;
  while (events.length && events[0].t < T - 14000) events.shift();
}
function changed() { ownFloor = T + 40; paceFloor = T + 40; }

// isometric paper strip (newest beat at the printer slot)
const toPaper = (t, mv) => iso([STRIP.x + (T - t) * V, BASELINE_Y - mv * GAIN, STRIP_Z], P);
const mvAt = (t, list) => { let mv = 0; for (const e of list) { const dt = t - e.t; if (dt >= 0 && dt < 700) mv += ecg(e.kind, dt); } return mv; };
function traceOf(t0, t1, list, map) {
  const pts = []; let ei = 0;
  for (let t = t0; t <= t1; t += 4) {
    const mv = mvAt(t, list);
    while (ei < list.length && list[ei].t <= t) {
      const e = list[ei++];
      if (SPIKE[e.kind] && e.t > t0) { const b = map(e.t, mvAt(e.t, list)); pts.push(b, map(e.t, 1.45), b); }
    }
    pts.push(map(t, mv));
  }
  return pts;
}
function drawPaper() {
  const t0 = T - STRIP.w / V - 40;
  const list = events.filter((e) => e.t > t0 - 700);
  const pts = traceOf(t0, T, list, toPaper);
  const grid = [], step = 200 * V, shift = ((T * V) % step + step) % step;
  for (let x = STRIP.x + shift - step; x < STRIP.x + STRIP.w + step; x += step) grid.push(onTop([[x, STRIP.y], [x, STRIP.y + STRIP.d]], STRIP_Z, P));
  for (let y = STRIP.y + 2; y < STRIP.y + STRIP.d; y += 6.25) grid.push(onTop([[STRIP.x, y], [STRIP.x + STRIP.w, y]], STRIP_Z, P));
  const marks = [];
  for (const e of list) if (e.t > t0 && e.kind !== "V") { const x = STRIP.x + (T - e.t) * V; marks.push(onTop([[x, MARK_Y + 2], [x, MARK_Y - (e.kind === "VS" ? 2.5 : 5)]], STRIP_Z, P)); }
  paper.innerHTML = '<path class="iso-line pm-grid" d="' + grid.join("") + '"/><path class="iso-line" data-tone="mid" d="' + marks.join("") + '"/><path class="iso-line" data-tone="hi" style="stroke-width:.8" d="' + pathOf(pts) + '"/>';
}

// flat monitor below the drawing: 6 s window, newest at the right, labelled marks
const MON = { w: 900, h: 190, base: 92, gain: 44, span: 6000, mark: 150 };
const mon = $("#pm-monitor");
const monX = (t) => MON.w - ((T - t) / MON.span) * MON.w;
const NAMES = { VP: "Paced", VS: "Own · sensed", V: "Own · missed", VPX: "No capture", VPR: "Ignored" };
function drawMonitor() {
  const t0 = T - MON.span;
  const list = events.filter((e) => e.t > t0 - 700);
  const pts = traceOf(t0, T, list, (t, mv) => [monX(t), MON.base - clamp(mv, -1.6, 1.6) * MON.gain]);
  let grid = "";
  const off = ((T % 200) + 200) % 200;
  for (let t = T - off; t > t0; t -= 200) grid += "M" + monX(t).toFixed(1) + " 8V" + (MON.h - 52);
  for (let y = 8; y <= MON.h - 52; y += 22) grid += "M0 " + y + "H" + MON.w;
  let tags = "";
  const rowEnd = [-1e9, -1e9];
  for (const e of list) {
    if (e.t <= t0 + 60) continue;
    const x = monX(e.t), cls = e.kind;
    tags += '<line class="mk mk-' + cls + '" x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + (MON.mark - (cls === "VS" || cls === "V" ? 10 : 18)) + '" y2="' + MON.mark + '"/>';
    const wide = NAMES[cls].length * 7.2 + 8;
    const row = x >= rowEnd[0] ? 0 : x >= rowEnd[1] ? 1 : -1;
    if (row < 0) continue;
    rowEnd[row] = x + wide;
    tags += '<text class="mt mt-' + cls + '" x="' + (x + 2).toFixed(1) + '" y="' + (MON.mark + 16 + row * 16) + '">' + NAMES[cls] + '</text>';
  }
  mon.innerHTML = '<path class="mg" d="' + grid + '"/>' + '<line class="mb" x1="0" x2="' + MON.w + '" y1="' + MON.mark + '" y2="' + MON.mark + '"/>' + tags +
    '<path class="mtr" d="' + pathOf(pts) + '"/>';
}

// heart: activation spreads from the tip (paced, slow) or from the top of the septum (own beat, fast)
function capsule(a, b, r) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), pts = [];
  for (let i = 0; i <= 16; i++) { const t = ang + Math.PI / 2 + (Math.PI * i) / 16; pts.push([b[0] + r * Math.cos(t), b[1] + r * Math.sin(t)]); }
  for (let i = 0; i <= 16; i++) { const t = ang - Math.PI / 2 + (Math.PI * i) / 16; pts.push([a[0] + r * Math.cos(t), a[1] + r * Math.sin(t)]); }
  return onTop(pts, TOP, P, true);
}
function drawHeart() {
  const lastBeat = [...events].reverse().find((e) => ACT[e.kind]);
  const lastPulse = [...events].reverse().find((e) => SPIKE[e.kind]);
  let html = "", glowHtml = "", flash = 0;
  if (lastBeat) {
    const dt = T - lastBeat.t;
    if (dt < 520) {
      let a, b, r;
      if (lastBeat.kind === "VP") { a = b = PACED_ORIGIN; r = Math.max(0.1, (dt - 6) * 1.5); }
      else { a = HIS_FROM; const s = clamp(dt * 2.4 / 86, 0, 1); b = [HIS_FROM[0] + (HIS_TO[0] - HIS_FROM[0]) * s, HIS_FROM[1]]; r = Math.max(0.1, dt * 1.55); }
      const tint = dt < 300 ? 0.22 : 0.22 * Math.max(0, 1 - (dt - 300) / 220);
      const d = capsule(a, b, Math.min(r, 300));
      html = '<path class="pm-act" style="opacity:' + tint.toFixed(3) + '" d="' + d + '"/>' + (r < 240 ? '<path class="iso-line" data-tone="lit" style="stroke-width:1.3;opacity:' + (1 - r / 240).toFixed(3) + '" d="' + d + '"/>' : "");
    }
  }
  if (lastPulse && T - lastPulse.t < 260) {
    const dt = T - lastPulse.t;
    flash = Math.exp(-dt / 70);
    const c = iso(TIP, P);
    glowHtml = '<circle class="pm-glow" cx="' + c[0] + '" cy="' + c[1] + '" r="' + (3 + dt / 40).toFixed(2) + '" style="opacity:' + (0.85 * flash).toFixed(3) + '"/>';
  }
  wave.innerHTML = html;
  glow.innerHTML = glowHtml;
  for (const f of flashes) f.style.opacity = flash.toFixed(3);
}

// plain-language status
const STATE = {
  VP: ["Paced", "The heart did not beat in time, so the pacemaker sent a pulse down the lead. The ventricles followed: a wide beat that starts at the lead tip."],
  VS: ["Sensed: holding off", "The heart beat on its own before the timer ran out. The pacemaker saw that beat, restarted its timer and stayed quiet."],
  V: ["Own beat, not sensed", "Sensing is off, so the pacemaker did not see this beat. It keeps firing on its fixed schedule regardless."],
  VPX: ["Pulse, no capture", "The pulse was weaker than the heart's capture threshold, so the muscle did not respond: a spike with no beat after it. Raise the output."],
  VPR: ["Pulse ignored", "Sensing is off, so the pulse landed just after the heart's own beat, while the muscle was still recovering (refractory). Nothing happened."],
};
const el = { state: $("#pm-state"), why: $("#pm-why"), bar: $("#pm-bar"), next: $("#pm-next"), count: $("#pm-count") };
function drawStatus() {
  const last = events[events.length - 1];
  if (last) { const [a, b] = STATE[last.kind]; if (el.state.textContent !== a) { el.state.textContent = a; el.why.textContent = b; el.state.dataset.kind = last.kind; } }
  const interval = 60000 / S.rate;
  const due = Math.max(lastDev + interval, paceFloor) - T;
  el.bar.style.width = clamp(100 * (1 - due / interval), 0, 100).toFixed(1) + "%";
  el.next.textContent = "Next pulse in " + Math.max(0, Math.round(due / 10) * 10) + " ms" + (S.sensing ? ", unless the heart beats first" : " (sensing off: fixed schedule)");
  const recent = events.filter((e) => e.t > T - 10000);
  const n = (k) => recent.filter((e) => e.kind === k).length;
  el.count.textContent = "Last 10 s: " + n("VP") + " paced · " + (n("VS") + n("V")) + " own" + (n("VPX") + n("VPR") ? " · " + (n("VPX") + n("VPR")) + " wasted pulses" : "");
  const text = (S.own ? "own " + S.own + " bpm" : "no own beats") + " · " + (last ? STATE[last.kind][0].toLowerCase() : "");
  if (readout.textContent !== text) readout.textContent = text;
}
function draw() { drawPaper(); drawMonitor(); drawHeart(); drawStatus(); }

// controls
const bind = (id, key, fmt, parse = Number) => {
  const input = $("#" + id), out = $("#" + id + "-v");
  const show = () => { out.textContent = fmt(S[key]); };
  input.addEventListener("input", () => { S[key] = parse(input.value); changed(); show(); syncPreset(); if (paused) draw(); });
  show();
  return (v) => { input.value = v; S[key] = v; show(); };
};
const setOwn = bind("pm-own", "own", (v) => (v ? v + " bpm" : "none (heart stopped)"));
const setRate = bind("pm-rate", "rate", (v) => v + " bpm (fires after " + Math.round(60000 / v) + " ms)");
const setVolts = bind("pm-volts", "volts", (v) => v.toFixed(2) + " V" + (v < S.threshold ? " (below 0.75 V threshold)" : ""));
const sense = $("#pm-sense");
sense.addEventListener("change", () => { S.sensing = sense.checked; $("#pm-mode").textContent = S.sensing ? "VVI: senses and waits" : "VOO: fixed rate, ignores the heart"; changed(); syncPreset(); });
const PRESETS = {
  slow: { own: 40, rate: 60, volts: 2.5, sensing: true },
  normal: { own: 75, rate: 60, volts: 2.5, sensing: true },
  stopped: { own: 0, rate: 60, volts: 2.5, sensing: true },
  low: { own: 0, rate: 60, volts: 0.5, sensing: true },
  blind: { own: 70, rate: 60, volts: 2.5, sensing: false },
};
const presetButtons = [...document.querySelectorAll("[data-preset]")];
function syncPreset() {
  for (const b of presetButtons) { const p = PRESETS[b.dataset.preset]; b.setAttribute("aria-pressed", String(p.own === S.own && p.rate === S.rate && p.volts === S.volts && p.sensing === S.sensing)); }
}
for (const b of presetButtons) b.addEventListener("click", () => {
  const p = PRESETS[b.dataset.preset];
  setOwn(p.own); setRate(p.rate); setVolts(p.volts); sense.checked = p.sensing; sense.dispatchEvent(new Event("change"));
  changed(); syncPreset(); if (paused) draw();
});
let paused = false;
const speedButtons = [...document.querySelectorAll("[data-speed]")];
function setSpeed(v) {
  paused = v === 0; S.speed = v || S.speed;
  for (const b of speedButtons) b.setAttribute("aria-pressed", String(Number(b.dataset.speed) === v));
  run();
}
for (const b of speedButtons) b.addEventListener("click", () => setSpeed(Number(b.dataset.speed)));
$("#pm-labels").addEventListener("change", (e) => stage.classList.toggle("pm-nolabels", !e.target.checked));
$("#pm-theme").addEventListener("click", () => { const d = document.body.dataset.theme === "dark"; document.body.dataset.theme = d ? "light" : "dark"; document.querySelector(".iso") && (document.querySelector(".iso").dataset.theme = document.body.dataset.theme); });

// start with the strip already full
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
syncPreset();
setSpeed(still.matches ? 0 : 1);
draw();
`;

const css = `<style>
.iso-plate{--anatomy-weight:.8px}
.pm-floor{fill:var(--anatomy-shade-1);stroke:none}
.pm-hole{fill:var(--anatomy-halo);stroke:none}
.pm-act{fill:var(--anatomy-red);stroke:none}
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
.pm-monitor .mk-V{stroke:var(--anatomy-muted)}.pm-monitor .mk-VP{stroke:var(--anatomy-red)}.pm-monitor .mk-VS{stroke:var(--anatomy-blue)}.pm-monitor .mk-VPX,.pm-monitor .mk-VPR{stroke:var(--anatomy-red);stroke-dasharray:3 3}
.pm-monitor .mt{font:600 13px system-ui,sans-serif;fill:var(--anatomy-text)}
.pm-monitor .mt-VP{fill:var(--anatomy-red)}.pm-monitor .mt-VS{fill:var(--anatomy-blue)}
.pm-mon-title{display:flex;justify-content:space-between;font:12px var(--anatomy-mono);color:var(--anatomy-muted);margin-bottom:4px}
.pm-status{border:1px solid var(--anatomy-mid);padding:12px 14px;background:var(--anatomy-card)}
#pm-state{font:700 22px/1.2 system-ui,sans-serif;color:var(--anatomy-strong)}
#pm-state[data-kind="VP"]{color:var(--anatomy-red)}#pm-state[data-kind="VS"],#pm-state[data-kind="V"]{color:var(--anatomy-blue)}
#pm-why{margin:4px 0 10px;color:var(--anatomy-text);min-height:2.9em}
.pm-track{height:8px;background:var(--anatomy-faint);border-radius:4px;overflow:hidden}
#pm-bar{height:100%;width:0;background:var(--anatomy-red)}
.pm-small{font-size:12.5px;color:var(--anatomy-muted);margin-top:6px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
.pm-controls{display:grid;grid-template-columns:1fr 1fr;gap:12px 22px}
.pm-controls label{display:block;font-weight:600;color:var(--anatomy-strong)}
.pm-controls output{font-weight:400;color:var(--anatomy-text);margin-left:6px}
.pm-controls input[type=range]{width:100%;accent-color:var(--anatomy-red)}
.pm-help{font-size:12.5px;color:var(--anatomy-muted)}
.pm-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.pm-row button{font:600 13px system-ui,sans-serif;padding:7px 12px;border:1px solid var(--anatomy-mid);background:var(--anatomy-card);color:var(--anatomy-strong);border-radius:6px;cursor:pointer}
.pm-row button[aria-pressed="true"]{background:var(--anatomy-strong);color:var(--anatomy-card)}
.pm-row .pm-lbl{font-size:12px;color:var(--anatomy-muted);text-transform:uppercase;letter-spacing:.08em;margin-right:4px}
@media (max-width:640px){.pm-tag[data-minor],.pm-long{display:none}.pm-monitor .mt{font-size:20px}.pm-controls{grid-template-columns:1fr}.pm-tag{font-size:10px;padding:2px 6px 2px 11px}.pm-tag[data-side="left"]{padding:2px 11px 2px 6px}}
</style>`;

const panel = `<div class="pm-panel">
  <div>
    <div class="pm-mon-title"><span>ECG (lead II) · newest on the right · 6 s</span><span>red = pacemaker pulse · blue = heart's own beat</span></div>
    <svg class="pm-monitor" id="pm-monitor" viewBox="0 0 900 190" role="img" aria-label="Scrolling ECG with each beat labelled paced, sensed or no capture"></svg>
  </div>
  <div class="pm-status" aria-live="polite">
    <div id="pm-state"></div>
    <div id="pm-why"></div>
    <div class="pm-track"><div id="pm-bar"></div></div>
    <div class="pm-small"><span id="pm-next"></span><span id="pm-count"></span></div>
  </div>
  <div class="pm-row"><span class="pm-lbl">Try a scenario</span>
    <button data-preset="slow">Heart too slow</button>
    <button data-preset="normal">Heart fast enough</button>
    <button data-preset="stopped">Heart stopped</button>
    <button data-preset="low">Output too low</button>
    <button data-preset="blind">Sensing switched off</button>
  </div>
  <div class="pm-controls">
    <div><label for="pm-own">Heart's own rate <output id="pm-own-v"></output></label><input id="pm-own" type="range" min="0" max="110" step="5" value="40"><div class="pm-help">0 means no beats of its own (as in complete heart block with no escape rhythm).</div></div>
    <div><label for="pm-rate">Pacemaker lower rate <output id="pm-rate-v"></output></label><input id="pm-rate" type="range" min="40" max="90" step="5" value="60"><div class="pm-help">The slowest the heart is allowed to go. Below it, the device paces.</div></div>
    <div><label for="pm-volts">Pulse output <output id="pm-volts-v"></output></label><input id="pm-volts" type="range" min="0.25" max="5" step="0.25" value="2.5"><div class="pm-help">The heart only responds above its capture threshold (0.75 V here). Devices are set with a safety margin above it.</div></div>
    <div><label><input id="pm-sense" type="checkbox" checked> Sensing on</label><div class="pm-help" id="pm-mode">VVI: senses and waits</div><div class="pm-help">Off = asynchronous (VOO) pacing, like a magnet placed over the device.</div></div>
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
  readout: "own 40 bpm · paced",
  keys: [
    { mark: "red", label: "Red: the pacemaker's pulse and the wave of activation it starts at the lead tip" },
    { mark: "blue", label: "Blue: the heart's own beat, sensed by the pacemaker" },
    { mark: "raised", label: "Heart model cut open to show all four chambers; the lead lies in the right side" },
  ],
  caption:
    "How a single-chamber pacemaker (VVI) works. After every beat it starts a timer set by the lower rate (1000 ms at 60 bpm). If the heart beats on its own first, the device senses it and restarts the timer. If not, it sends a short pulse (typically about 2.5 V for 0.4 ms) between the tip and ring electrodes. When the pulse is above the capture threshold, activation spreads from the tip through the muscle cell to cell, slower than through the heart's own wiring, so paced beats look wide and own beats look narrow. Teaching model, not to scale. Timings are typical programmed values. For simplicity, the heart's own rhythm here restarts after every beat, like an escape rhythm.",
  body: `<div class="iso-stage" role="img" aria-label="Isometric drawing of the pacemaker and heart model">${svg}${tags}</div>${panel}`,
});

const name = theme === "dark" ? "pacemaker-lab-dark.html" : "pacemaker-lab.html";
writeFileSync(join(HERE, name), k.pageHtml({ title: "Pacemaker lab", theme, body, script: kitScript() + live, width: 980 }));
console.log("wrote", name);

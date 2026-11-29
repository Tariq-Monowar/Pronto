/** Draws a pizza from its ingredients. Same seed + recipe always gives the same pizza. */
export type Topping =
  | "salami" | "pepperoni" | "ham" | "champignon" | "paprika" | "ui" | "olijf" | "kip" | "shoarma" | "doner"
  | "ananas" | "ei" | "tonijn" | "garnaal" | "ansjovis" | "mossel" | "mais" | "gehakt" | "tomaat" | "peper"
  | "kappertjes" | "gorgonzola" | "patat" | "salade" | "basilicum" | "worst";
export type Sauce = "tomaat" | "bbq" | "pesto";
export type Recipe = { sauce: Sauce; toppings: Topping[]; drizzle?: "knoflook" | "sate" | "pesto" | "bbq" };

const RULES: [RegExp, Topping][] = [
  [/pepperoni/, "pepperoni"], [/salami/, "salami"], [/\bham\b/, "ham"], [/worst/, "worst"],
  [/champignon/, "champignon"], [/paprika/, "paprika"], [/\bui\b|\bui,/, "ui"], [/olijven/, "olijf"],
  [/kip ?döner|kipdöner/, "doner"], [/shoarma/, "shoarma"], [/gegrilde kip|kipstuk|kip stuk|kipfilet|kip filet|,? kip(?=,|$| en)/, "kip"],
  [/ananas/, "ananas"], [/\bei\b/, "ei"], [/tonijn/, "tonijn"], [/garnalen/, "garnaal"], [/ansjovis/, "ansjovis"],
  [/mosselen/, "mossel"], [/mais|maïs/, "mais"], [/gehakt|bolognese/, "gehakt"], [/kerstomaat|verse tomaten/, "tomaat"],
  [/peper\b|pepers|jalape/, "peper"], [/kappertjes/, "kappertjes"], [/gorgonzola|4 soorten/, "gorgonzola"],
  [/patat/, "patat"], [/salade/, "salade"],
];

export function recipeFor(name: string, desc: string): Recipe {
  const t = desc.toLowerCase();
  const toppings = RULES.filter(([r]) => r.test(t)).map(([, k]) => k);
  if (!toppings.length) toppings.push("basilicum");
  return {
    sauce: /bbq/.test(t) ? "bbq" : /^pestosaus/.test(t) ? "pesto" : "tomaat",
    toppings,
    drizzle: /knoflooksaus/.test(t) ? "knoflook" : /saté/.test(t) ? "sate" : /pesto/.test(t) ? "pesto" : /kapsalon/i.test(name) ? "knoflook" : undefined,
  };
}

function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

function blob(c: C, r: number, rand: () => number, wobble = 0.16, n = 9) {
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU, k = r * (1 - wobble + rand() * wobble * 2);
    return [Math.cos(a) * k, Math.sin(a) * k];
  });
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    if (i === 0) { const l = pts[n - 1]; c.moveTo((l[0] + p[0]) / 2, (l[1] + p[1]) / 2); }
    c.quadraticCurveTo(p[0], p[1], mx, my);
  }
  c.closePath();
}
function radial(c: C, r: number, stops: [number, string][], ox = -0.25, oy = -0.3) {
  const g = c.createRadialGradient(r * ox, r * oy, 0, 0, 0, r * 1.1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}

/** Each sprite draws around the origin; `s` is the pizza radius. */
const SPRITES: Record<Topping, { n: number; size: number; draw: (c: C, r: number, rand: () => number) => void }> = {
  pepperoni: { n: 15, size: 0.115, draw: (c, r, rand) => meatDisc(c, r, rand, ["#d8482c", "#b32a1a", "#7f150d"], "#f0b08f") },
  salami: { n: 12, size: 0.135, draw: (c, r, rand) => meatDisc(c, r, rand, ["#c9584a", "#a83a35", "#7c2222"], "#f3d3c4") },
  worst: { n: 13, size: 0.085, draw: (c, r, rand) => meatDisc(c, r, rand, ["#b4643c", "#8f4426", "#5d2814"], "#d79a71") },
  ham: { n: 13, size: 0.12, draw: (c, r, rand) => {
    blob(c, r, rand, 0.3, 6); c.fillStyle = radial(c, r, [[0, "#f8bdb0"], [0.7, "#e58f84"], [1, "#c56a62"]]); c.fill();
    c.strokeStyle = "rgba(255,235,228,.65)"; c.lineWidth = r * 0.1; c.beginPath(); c.moveTo(-r * 0.5, r * 0.1); c.quadraticCurveTo(0, -r * 0.4, r * 0.55, -r * 0.05); c.stroke();
  } },
  champignon: { n: 12, size: 0.105, draw: (c, r) => {
    c.beginPath(); c.moveTo(-r, 0); c.bezierCurveTo(-r, -r * 1.15, r, -r * 1.15, r, 0); c.quadraticCurveTo(r * 0.85, r * 0.3, r * 0.3, r * 0.12);
    c.lineTo(r * 0.24, r * 0.85); c.quadraticCurveTo(0, r * 1.02, -r * 0.24, r * 0.85); c.lineTo(-r * 0.3, r * 0.12); c.quadraticCurveTo(-r * 0.85, r * 0.3, -r, 0); c.closePath();
    c.fillStyle = radial(c, r, [[0, "#fff4dd"], [0.7, "#ecd4ad"], [1, "#b98f5f"]]); c.fill(); c.strokeStyle = "#8e6439"; c.lineWidth = r * 0.07; c.stroke();
    c.strokeStyle = "rgba(96,62,33,.75)"; c.lineWidth = r * 0.14; c.beginPath(); c.moveTo(-r * 0.62, 0); c.quadraticCurveTo(0, -r * 0.35, r * 0.62, 0); c.stroke();
  } },
  paprika: { n: 13, size: 0.12, draw: (c, r, rand) => {
    const col = rand() > 0.45 ? ["#4f9a35", "#2c6a1f"] : ["#dc3b24", "#9c1d12"];
    c.lineCap = "round"; c.strokeStyle = col[1]; c.lineWidth = r * 0.34; c.beginPath(); c.arc(0, r * 0.3, r * 0.75, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    c.strokeStyle = col[0]; c.lineWidth = r * 0.2; c.stroke(); c.strokeStyle = "rgba(255,255,255,.4)"; c.lineWidth = r * 0.06; c.beginPath(); c.arc(0, r * 0.26, r * 0.8, Math.PI * 1.25, Math.PI * 1.6); c.stroke();
  } },
  ui: { n: 14, size: 0.125, draw: (c, r, rand) => {
    c.lineCap = "round"; const a = rand() * TAU;
    for (const [k, w] of [[0.85, 0.15], [0.58, 0.11]] as const) { c.strokeStyle = "#a8568a"; c.lineWidth = r * (w + 0.07); c.beginPath(); c.arc(0, 0, r * k, a, a + 4.4); c.stroke(); c.strokeStyle = "#f5e1ec"; c.lineWidth = r * w; c.stroke(); }
  } },
  olijf: { n: 15, size: 0.062, draw: (c, r) => {
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.arc(0, 0, r * 0.4, 0, TAU, true); c.fillStyle = radial(c, r, [[0, "#6a6370"], [0.6, "#2c2730"], [1, "#151117"]]); c.fill();
  } },
  kip: { n: 14, size: 0.11, draw: (c, r, rand) => {
    blob(c, r, rand, 0.26, 7); c.fillStyle = radial(c, r, [[0, "#f7ddac"], [0.6, "#dba860"], [1, "#9c642c"]]); c.fill();
    c.strokeStyle = "rgba(92,48,16,.6)"; c.lineWidth = r * 0.12; c.lineCap = "round";
    for (const y of [-0.3, 0.08, 0.44]) { c.beginPath(); c.moveTo(-r * 0.5, r * y); c.lineTo(r * 0.5, r * (y - 0.16)); c.stroke(); }
  } },
  shoarma: { n: 24, size: 0.11, draw: (c, r, rand) => shred(c, r, rand, ["#a9643a", "#6f3519"]) },
  doner: { n: 24, size: 0.115, draw: (c, r, rand) => shred(c, r, rand, ["#d69a58", "#96602b"]) },
  ananas: { n: 11, size: 0.115, draw: (c, r) => {
    c.beginPath(); c.moveTo(-r * 0.85, r * 0.5); c.quadraticCurveTo(0, r * 0.95, r * 0.85, r * 0.5); c.lineTo(r * 0.36, -r * 0.6); c.quadraticCurveTo(0, -r * 0.4, -r * 0.36, -r * 0.6); c.closePath();
    c.fillStyle = radial(c, r, [[0, "#fff09b"], [0.6, "#f7cb3c"], [1, "#d1901a"]]); c.fill(); c.strokeStyle = "rgba(190,122,14,.65)"; c.lineWidth = r * 0.06;
    for (const x of [-0.4, 0, 0.4]) { c.beginPath(); c.moveTo(x * r * 0.5, -r * 0.4); c.lineTo(x * r * 1.35, r * 0.62); c.stroke(); }
  } },
  ei: { n: 5, size: 0.18, draw: (c, r, rand) => {
    blob(c, r, rand, 0.12, 10); c.fillStyle = radial(c, r, [[0, "#fff"], [0.8, "#fbf4e4"], [1, "#e4d3b0"]]); c.fill();
    c.beginPath(); c.arc(r * 0.05, 0, r * 0.45, 0, TAU); c.fillStyle = radial(c, r * 0.45, [[0, "#ffd257"], [0.7, "#f5a51f"], [1, "#d27b0b"]]); c.fill();
  } },
  tonijn: { n: 22, size: 0.085, draw: (c, r, rand) => { blob(c, r, rand, 0.35, 7); c.fillStyle = radial(c, r, [[0, "#f1d4bd"], [0.7, "#c99a7c"], [1, "#94664b"]]); c.fill(); } },
  garnaal: { n: 12, size: 0.1, draw: (c, r) => {
    c.lineCap = "round"; c.strokeStyle = "#c9572f"; c.lineWidth = r * 0.64; c.beginPath(); c.arc(0, 0, r * 0.62, 0.5, 4.3); c.stroke(); c.strokeStyle = "#fba983"; c.lineWidth = r * 0.48; c.stroke();
    c.strokeStyle = "rgba(255,236,224,.8)"; c.lineWidth = r * 0.08;
    for (let a = 0.8; a < 4.2; a += 0.65) { c.beginPath(); c.moveTo(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42); c.lineTo(Math.cos(a) * r * 0.84, Math.sin(a) * r * 0.84); c.stroke(); }
  } },
  ansjovis: { n: 9, size: 0.14, draw: (c, r) => { c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r * 0.4, r, 0.06 * r); c.quadraticCurveTo(0, r * 0.26, -r, 0); c.fillStyle = radial(c, r, [[0, "#a5897a"], [0.6, "#70523f"], [1, "#4b3226"]]); c.fill(); c.strokeStyle = "rgba(230,214,202,.7)"; c.lineWidth = r * 0.06; c.beginPath(); c.moveTo(-r * 0.8, -r * 0.02); c.quadraticCurveTo(0, -r * 0.2, r * 0.8, 0); c.stroke(); } },
  mossel: { n: 8, size: 0.085, draw: (c, r) => { c.beginPath(); c.ellipse(0, 0, r, r * 0.6, 0, 0, TAU); c.fillStyle = "#2b2c3d"; c.fill(); c.beginPath(); c.ellipse(r * 0.05, 0, r * 0.72, r * 0.4, 0, 0, TAU); c.fillStyle = radial(c, r, [[0, "#fbc98a"], [1, "#d58b3a"]]); c.fill(); } },
  mais: { n: 42, size: 0.033, draw: (c, r, rand) => { blob(c, r, rand, 0.12, 7); c.fillStyle = radial(c, r, [[0, "#fff3a0"], [0.6, "#f7c927"], [1, "#c98d0e"]]); c.fill(); } },
  gehakt: { n: 44, size: 0.05, draw: (c, r, rand) => { blob(c, r, rand, 0.32, 8); c.fillStyle = radial(c, r, [[0, "#a3623c"], [0.6, "#743a1f"], [1, "#43200f"]]); c.fill(); } },
  tomaat: { n: 11, size: 0.085, draw: (c, r) => {
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = radial(c, r, [[0, "#fb6d4a"], [0.7, "#dd3620"], [1, "#a11e0f"]]); c.fill();
    c.fillStyle = "rgba(255,196,120,.9)"; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; c.beginPath(); c.ellipse(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, r * 0.16, r * 0.09, a, 0, TAU); c.fill(); }
  } },
  peper: { n: 13, size: 0.06, draw: (c, r, rand) => {
    const g = rand() > 0.4; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = g ? "#3f8f2c" : "#d63a20"; c.fill(); c.beginPath(); c.arc(0, 0, r * 0.68, 0, TAU); c.fillStyle = g ? "#c3df94" : "#f8a283"; c.fill();
    c.fillStyle = "#fff6d2"; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; c.beginPath(); c.arc(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, r * 0.12, 0, TAU); c.fill(); }
  } },
  kappertjes: { n: 22, size: 0.03, draw: (c, r) => { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = radial(c, r, [[0, "#a9b765"], [1, "#59672a"]]); c.fill(); } },
  gorgonzola: { n: 12, size: 0.11, draw: (c, r, rand) => { blob(c, r, rand, 0.3, 8); c.fillStyle = "#fff7df"; c.fill(); c.strokeStyle = "rgba(82,120,126,.75)"; c.lineWidth = r * 0.12; c.lineCap = "round"; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo((rand() - 0.5) * r, (rand() - 0.5) * r); c.lineTo((rand() - 0.5) * r, (rand() - 0.5) * r); c.stroke(); } } },
  patat: { n: 22, size: 0.15, draw: (c, r) => { c.beginPath(); c.roundRect(-r, -r * 0.15, r * 2, r * 0.3, r * 0.07); const g = c.createLinearGradient(0, -r * 0.15, 0, r * 0.15); g.addColorStop(0, "#ffe79a"); g.addColorStop(1, "#d99a2b"); c.fillStyle = g; c.fill(); } },
  salade: { n: 18, size: 0.11, draw: (c, r, rand) => { blob(c, r, rand, 0.4, 11); c.fillStyle = radial(c, r, [[0, "#cde58d"], [0.6, "#86b743"], [1, "#4d7f22"]]); c.fill(); } },
  basilicum: { n: 8, size: 0.12, draw: (c, r) => { c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(-r * 0.1, -r * 0.8, r, 0); c.quadraticCurveTo(-r * 0.1, r * 0.8, -r, 0); c.fillStyle = radial(c, r, [[0, "#7cc04b"], [0.6, "#3f8a2c"], [1, "#1f5418"]]); c.fill(); c.strokeStyle = "rgba(200,236,160,.7)"; c.lineWidth = r * 0.06; c.beginPath(); c.moveTo(-r * 0.9, 0); c.lineTo(r * 0.85, 0); c.stroke(); } },
};
function meatDisc(c: C, r: number, rand: () => number, g: [string, string, string], fat: string) {
  blob(c, r, rand, 0.04, 14); c.fillStyle = radial(c, r, [[0, g[0]], [0.65, g[1]], [1, g[2]]]); c.fill();
  c.save(); c.clip(); c.fillStyle = fat; c.globalAlpha = 0.75;
  for (let i = 0; i < 15; i++) { const a = rand() * TAU, d = Math.sqrt(rand()) * r * 0.85; c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, r * (0.03 + rand() * 0.07), 0, TAU); c.fill(); }
  c.restore();
  c.strokeStyle = "rgba(255,214,180,.35)"; c.lineWidth = r * 0.07; c.beginPath(); c.arc(0, 0, r * 0.86, 3.5, 5.1); c.stroke();
}
function shred(c: C, r: number, rand: () => number, [a, b]: [string, string]) {
  c.beginPath(); const w = r * (0.2 + rand() * 0.16);
  c.moveTo(-r, 0); c.quadraticCurveTo(-r * 0.2, -w * (1.4 + rand()), r, -w * 0.2); c.quadraticCurveTo(r * 0.2, w * 1.5, -r, 0);
  const g = c.createLinearGradient(0, -w, 0, w); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fill();
}

export type Placed = { k: Topping; x: number; y: number; rot: number; scale: number; seed: string };

export function place(recipe: Recipe, seed: string, fixedDensity?: number): Placed[] {
  const out: Placed[] = [];
  const density = fixedDensity ?? (recipe.toppings.length > 4 ? 0.62 : recipe.toppings.length > 2 ? 0.78 : 1);
  for (const k of recipe.toppings) {
    const rand = rng(seed + k), sp = SPRITES[k], n = Math.max(4, Math.round(sp.n * density));
    const offset = rand() * TAU;
    for (let i = 0; i < n; i++) {
      // sunflower spread keeps pieces evenly apart
      const d = Math.sqrt((i + 0.5) / n) * (0.735 - sp.size * 0.4), a = offset + i * 2.39996 + (rand() - 0.5) * 0.3;
      out.push({ k, x: Math.cos(a) * d, y: Math.sin(a) * d, rot: rand() * TAU, scale: 0.88 + rand() * 0.26, seed: `${seed}${k}${i}` });
    }
  }
  // interleave so no ingredient hides another; keyed per piece so adding one never reshuffles the rest
  return out.map((p) => [rng(p.seed + "z")(), p] as const).sort((a, b) => a[0] - b[0]).map(([, p]) => p);
}

export function drawBase(c: C, R: number, recipe: Pick<Recipe, "sauce">, seed: string) {
  const rand = rng(seed + "base");
  // crust
  c.save(); c.shadowColor = "rgba(0,0,0,.42)"; c.shadowBlur = R * 0.1; c.shadowOffsetY = R * 0.045;
  blob(c, R * 0.97, rand, 0.007, 18);
  const g = c.createRadialGradient(0, 0, R * 0.78, 0, 0, R);
  g.addColorStop(0, "#c98336"); g.addColorStop(0.35, "#e9b463"); g.addColorStop(0.72, "#d9974a"); g.addColorStop(1, "#935020"); c.fillStyle = g; c.fill(); c.restore();
  for (let i = 0; i < 80; i++) {
    const a = rand() * TAU, d = R * (0.865 + rand() * 0.065), s = R * (0.012 + rand() * 0.038);
    c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.rotate(a); c.globalAlpha = 0.1 + rand() * 0.3; c.fillStyle = rand() > 0.42 ? "#6b3411" : "#ffe1a0"; c.beginPath(); c.ellipse(0, 0, s * 0.6, s * 1.5, 0, 0, TAU); c.fill(); c.restore();
  }
  // sauce ring
  const sauce = { tomaat: ["#c63a1d", "#9b2411"], bbq: ["#6d2a14", "#431609"], pesto: ["#6f8f2c", "#48651a"] }[recipe.sauce];
  blob(c, R * 0.85, rand, 0.012, 18); c.fillStyle = radial(c, R * 0.85, [[0, sauce[0]], [0.85, sauce[0]], [1, sauce[1]]], 0, 0); c.fill();
  // cheese
  blob(c, R * 0.79, rand, 0.035, 22); c.fillStyle = radial(c, R * 0.8, [[0, "#ffe7a6"], [0.6, "#f9cf72"], [1, "#e8a843"]], -0.1, -0.15); c.fill();
  c.save(); c.beginPath(); c.arc(0, 0, R * 0.8, 0, TAU); c.clip();
  // soft melted patches: each fades out at its edge
  for (let i = 0; i < 240; i++) {
    const a = rand() * TAU, d = Math.sqrt(rand()) * R * 0.78, r = R * (0.02 + rand() * rand() * 0.13), t = rand();
    const col = t > 0.6 ? "255,246,212" : t > 0.3 ? "222,140,48" : t > 0.2 ? "190,74,32" : t > 0.13 && r < R * 0.05 ? "140,70,20" : "255,214,120";
    const x = Math.cos(a) * d, y = Math.sin(a) * d, g2 = c.createRadialGradient(x, y, 0, x, y, r), o = 0.18 + rand() * 0.4;
    g2.addColorStop(0, `rgba(${col},${o})`); g2.addColorStop(0.6, `rgba(${col},${o * 0.75})`); g2.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g2; c.beginPath(); c.ellipse(x, y, r, r * (0.6 + rand() * 0.4), rand() * TAU, 0, TAU); c.fill();
  }
  c.restore();
}

export function drawTopping(c: C, R: number, p: Placed, pop = 1) {
  const sp = SPRITES[p.k], rand = rng(p.seed);
  c.save(); c.translate(p.x * R, p.y * R - (1 - Math.min(1, pop)) * R * 0.35); c.rotate(p.rot); c.globalAlpha = Math.min(1, pop * 2);
  const s = R * sp.size * p.scale * (pop < 1 ? 1 + (1 - pop) * 0.9 : pop);
  c.shadowColor = "rgba(60,20,0,.5)"; c.shadowBlur = R * 0.018 + (1 - Math.min(1, pop)) * R * 0.1; c.shadowOffsetY = R * 0.011 + (1 - Math.min(1, pop)) * R * 0.1;
  sp.draw(c, s, rand); c.restore();
}

export function drawDrizzle(c: C, R: number, kind: NonNullable<Recipe["drizzle"]>, seed: string) {
  const rand = rng(seed + "dz"); c.save(); c.beginPath(); c.arc(0, 0, R * 0.79, 0, TAU); c.clip(); c.rotate(-0.5 + rand() * 0.4);
  c.strokeStyle = { knoflook: "rgba(255,250,236,.94)", sate: "rgba(163,98,38,.9)", pesto: "rgba(84,118,30,.88)", bbq: "rgba(84,30,14,.9)" }[kind];
  c.lineCap = "round"; c.lineJoin = "round"; c.shadowColor = "rgba(50,20,0,.35)"; c.shadowBlur = R * 0.012; c.shadowOffsetY = R * 0.008;
  c.beginPath(); for (let i = 0, y = -0.72; y < 0.75; y += 0.016, i++) { const x = Math.sin(i * 0.34) * 0.7; if (i === 0) c.moveTo(x * R, y * R); else c.lineTo(x * R, y * R); }
  c.lineWidth = R * 0.02; c.stroke(); c.restore();
}

export function paint(canvas: HTMLCanvasElement, px: number, recipe: Recipe, seed: string) {
  canvas.width = canvas.height = px; const c = canvas.getContext("2d")!; c.translate(px / 2, px / 2); const R = px * 0.46;
  drawBase(c, R, recipe, seed); for (const p of place(recipe, seed)) drawTopping(c, R, p); if (recipe.drizzle) drawDrizzle(c, R, recipe.drizzle, seed);
}

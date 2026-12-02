// "Ketukan 03.00" - horror short, timed to voice.mp3 (102.19 s, 30 fps = 3066 frames). Phrase times are in work/phrases.json.
export const FPS = 30, TOTAL = 3066;
const LIP = '0012476368997458987766555566532000000365126973003652368986457899987533666787666765444444555542000000000002468999988863257777887753234566777655777899987656654333567665423422542147999987665200147887557645787776432333333200000000000000026874100000000000001587310000000000000047742000000000000000000000000379999998657766655665532000357899855789987778875543566688765543477766334337999999875433210000000000000000000367776677777776532000022235642467888776677888863000000000124687778888753357887752257887434678886446544457889889987666776655665420135554334432100000000000000000003578756655554345422466543345666666543220000000000000013531036652000024666665423454446664223332100000000000000000148999987753357535765556777654333321000000000000001235555677775200000000000223689999853565346665652122223566655677522589987774236776665434677666555554456666777776543332223556776678888777657876533333200035666775312565566666654333322000000000000000000004899999888999632353124566665431000000046447646998667523653147899999888887545655554444332220000000000000002578876567888888875300366446753236777775334567665324567765322343333200000000000000000267423776420000135666786432200000000000002588888886434664674136532125765323456787532100000000000000026898998642379899999988777412577765432000000000158999876664225788987643465334322455432343220000000000000000147877776666654200000224776899988755679987546645786557655555677631000000000003799743478888888741003677886202456789866876567655433322000000000000000135898898743544689899875334652258876666678888986335544324544443222000000000000000035789988987556644689988886434687677555555555443221000000000002689986420000000000000489877888753467765433688788778999986555544333333320000000000000000379998766763137887767887665323589999987777643443443123323443322000000000000000037988743566688876420000000002334788887753453354478899755566532343210000000000000000257877666665312676678776787543234577777789888766546753246644433222100000000000000004788875322333332211111100000000002577533358865555567886436755554444454320033333210000000000000002588898863257666777766799877665544433332210000000000000002578887643477777777776420000000003689765689987777534688777754357776423568888887755555545665445776445654320002554432223686422354576345556555665444443310000000000000047999656898766545523664324799999987778987666423553214543321000000000000000357887643455555555420000035447988874247853441268876667664335678645753345443466643334455677766666667888876676555677776544334542257776434544332000000000000000379998765565313799998777774100244432000000000000000368888999742477654467776667632367766652257655434787678755554310000000000147899998789988776777666653344332334567631025788876776666554212444332210000000000000014899756766774103666532367898874246520025666678876789988777423664347887655899987765555677655543332100000000000000378775334677888885245336524788876542235667888888778998755776556666677875320000000000003676400258989887666542358877776666677765323677788876533200000000000001588888777763246667665420000257766653356777778887754432367666666666422467655432222210000000';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const lip = (f, a, b) => (f >= a && f <= b ? q((+LIP[Math.round(f)] || 0) / 9, 2) : 0);

// ---------- shots ----------
const SH = [['gap', 0, 22], ['clock', 23, 103], ['hear', 104, 233], ['tok', 234, 300], ['shrug', 301, 408], ['clock2', 409, 466], ['woman', 467, 560], ['doorvoice', 561, 622], ['hush', 623, 681], ['frozen', 682, 755],
  ['photo', 756, 860], ['years', 861, 932], ['calendar', 933, 969], ['knocks', 970, 1036], ['cry', 1037, 1122], ['floorglow', 1123, 1163], ['anakku', 1164, 1222], ['approach', 1223, 1329], ['handle', 1330, 1405],
  ['ring', 1406, 1474], ['msg1', 1475, 1557], ['msg2', 1558, 1640], ['alone', 1641, 1706], ['back', 1707, 1785], ['silence', 1786, 1868], ['behind', 1869, 1951], ['turn', 1952, 2104], ['reveal', 2105, 2175],
  ['mface', 2176, 2229], ['photo2', 2230, 2268], ['smile', 2269, 2341], ['ibu1', 2342, 2410], ['ibu2', 2411, 2498], ['freeze', 2499, 2548], ['lookdoor', 2549, 2621], ['realize', 2622, 2706], ['nohandle', 2707, 2818],
  ['wide', 2819, 2904], ['notoutside', 2905, 2974], ['head', 2975, 3030], ['inside', 3031, 3065]];
export const SHOTS = SH.map(([id, a, b]) => ({ id, a, b }));
export const shotAt = (f) => { const r = Math.round(f); return SHOTS.find((s) => r >= s.a && r <= s.b) || SHOTS[SHOTS.length - 1]; };

// ---------- people ----------
const BED = [1.9, 0.03, -1.95], DOOR = [-2.08, 0, -0.55], BACK = [-1.0, 0, -0.5], HOP = [1.6, 0, -1.1];
export const manPos = (f) => {
  if (f < 1223) return BED;
  if (f < 1236) return lerp3(BED, HOP, smooth(ramp(f, 1223, 1236)));
  if (f < 1326) return lerp3(HOP, DOOR, smooth(ramp(f, 1236, 1326)));
  if (f < 1707) return DOOR;
  if (f < 1786) return lerp3(DOOR, BACK, smooth(ramp(f, 1707, 1786)));
  if (f < 2707) return BACK;
  if (f < 2819) return [-2.0, 0, -0.55];
  return [-2.0 + 1.0 * smooth(ramp(f, 2819, 2860)), 0, -0.55];
};
const MOM = [0.55, 0, 0.25];
const momAlpha = (f) => (f < 1990 ? 0 : f < 2105 ? 0.32 * smooth(ramp(f, 1990, 2090)) : f < 2628 ? 1 : f < 2640 ? (Math.floor(f) % 3 ? 0.35 : 0) : 0);
const momPos = (f) => (f < 2105 ? [0.9, 0, 2.7] : [MOM[0] - 0.12 * smooth(ramp(f, 2230, 2420)), 0.015 * Math.sin(f * 0.05) + 0.02, MOM[2] + 0.35 * smooth(ramp(f, 2269, 2420))]);
const faceY = 1.46;
const face = (f) => { const p = manPos(f); return [p[0], p[1] + faceY, p[2]]; };

// ---------- knocks ----------
const KNOCKS = [148, 234, 253, 272, 976, 996, 1016, 3000, 3014, 3028, 3040];
const knockAmt = (f) => { let a = 0; for (const k of KNOCKS) { const d = f - k; if (d >= 0 && d < 14) a += Math.exp(-d / 4.5) * Math.cos(d * 1.25); } return a; };
const KICKS = KNOCKS.map((k) => ({ f: k, a: 0.06 })).concat([{ f: 1411, a: 0.05 }, { f: 2105, a: 0.07 }, { f: 2755, a: 0.04 }]);

// ---------- light: moon-blue night, dark (lamp dead), the void ----------
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixL = (A, B, t) => { const o = {}; for (const k in A) { const a = A[k], b = B[k]; o[k] = typeof a === 'number' ? lerp(a, b, t) : (typeof a === 'string' && a[0] === '#') ? '#' + hex(a).map((v, i) => Math.round(lerp(v, hex(b)[i], t)).toString(16).padStart(2, '0')).join('') : a; } return o; };
export const LIGHTS = {
  night: { az: 300, el: 40, sky: '#6a7cc0', ground: '#2c2646', hemi: 1.0, sun: '#9db8ff', sunI: 1.0, fog: '#0a1030', fogNear: 9, fogFar: 36, skyTop: '#050818', skyHor: '#0a1030', skyBot: '#030510', sat: 1.08, gain: '#e8eeff', vig: 0.42, shadowExt: 6, rim: '#86a4ff', rimK: 0.85, ao: 0.6, aces: 0.55, tint: '#ffffff' },
  dark: { az: 300, el: 40, sky: '#4a5a9a', ground: '#1c1a34', hemi: 0.62, sun: '#8aa6f0', sunI: 0.55, fog: '#060a1c', fogNear: 7, fogFar: 30, skyTop: '#03050f', skyHor: '#060a1c', skyBot: '#02030a', sat: 1.0, gain: '#dfe7ff', vig: 0.5, shadowExt: 6, rim: '#7090f0', rimK: 0.9, ao: 0.6, aces: 0.55, tint: '#e9efff' },
  void: { az: 300, el: 40, sky: '#202030', ground: '#0a0a12', hemi: 0.9, sun: '#6070a0', sunI: 0.4, fog: '#000000', fogNear: 6, fogFar: 26, skyTop: '#000000', skyHor: '#000000', skyBot: '#000000', sat: 0.9, gain: '#d8e0ff', vig: 0.55, shadowExt: 6, rim: '#9aa8ff', rimK: 0.9, ao: 0.5, aces: 0.55, tint: '#dfe6ff' },
};
export const lightFor = (S, f) => {
  let L;
  if (f < 1394) L = { ...LIGHTS.night };
  else if (f < 1420) L = mixL(LIGHTS.night, LIGHTS.dark, smooth(ramp(f, 1394, 1420)));
  else if (f < 2090) L = { ...LIGHTS.dark };
  else if (f < 2110) L = mixL(LIGHTS.dark, LIGHTS.night, smooth(ramp(f, 2090, 2110)));
  else if (f < 3031) L = { ...LIGHTS.night };
  else L = { ...LIGHTS.void };
  if (f >= 2819 && f < 3031) { L = mixL(L, LIGHTS.dark, smooth(ramp(f, 2819, 2960))); }
  if (S.id === 'gap') { L.hemi = 0.55; }
  if (f >= 3050) L.gain = '#' + [0, 1, 2].map(() => Math.round(lerp(216, 0, smooth(ramp(f, 3050, 3065)))).toString(16).padStart(2, '0')).join('');
  return L;
};

// ---------- cameras ----------
const V = 300;   // the void sits 300 m above the room
const CAMS = {
  gap: [{ f: 0, pos: [-1.1, 0.035, -0.9], look: [-2.58, 0.05, -0.9], fov: 50, roll: 6 }, { f: 22, pos: [-1.45, 0.03, -0.9], look: [-2.58, 0.05, -0.9], fov: 44, roll: 3 }],
  clock: [{ f: 23, pos: [0.19, 0.8, -1.65], look: [0.17, 0.65, -2.55], fov: 34, roll: -2 }, { f: 70, pos: [0.22, 0.84, -1.5], look: [0.2, 0.66, -2.55], fov: 36, roll: -2 }, { f: 103, pos: [0.3, 1.35, 0.9], look: [1.0, 0.85, -2.2], fov: 62, roll: 3 }],
  hear: [{ f: 104, pos: [-0.1, 1.5, 1.3], look: [1.3, 1.1, -2.0], fov: 60, roll: 3 }, { f: 170, pos: [0.5, 1.6, 0.3], look: [1.9, 1.35, -1.95], fov: 44, roll: -2 }, { f: 233, pos: [0.69, 1.7, -0.12], look: [1.9, 1.45, -1.95], fov: 36, roll: -2 }],
  tok: [{ f: 234, pos: [1.1, 1.25, -0.9], look: [-2.5, 1.0, -0.9], fov: 52, roll: 0 }, { f: 300, pos: [0.4, 1.2, -0.9], look: [-2.5, 1.0, -0.9], fov: 46, roll: 2 }],
  shrug: [{ f: 301, pos: [0.4, 1.55, -0.2], look: [1.9, 1.4, -1.95], fov: 42, roll: 3 }, { f: 408, pos: [0.9, 1.3, 0.3], look: [1.9, 1.3, -1.95], fov: 40, roll: -2 }],
  clock2: [{ f: 409, pos: [0.17, 0.78, -1.7], look: [0.18, 0.65, -2.55], fov: 34, roll: 5 }, { f: 466, pos: [0.2, 0.8, -1.55], look: [0.18, 0.65, -2.55], fov: 36, roll: 5 }],
  woman: [{ f: 467, pos: [1.4, 1.5, 0.9], look: [-2.4, 0.9, -0.9], fov: 64, roll: -3 }, { f: 560, pos: [0.0, 1.1, 0.1], look: [-2.45, 0.9, -0.9], fov: 52, roll: -3 }],
  doorvoice: [{ f: 561, pos: [-1.0, 0.85, -0.2], look: [-2.55, 0.75, -0.65], fov: 46, roll: 0 }, { f: 622, pos: [-1.7, 1.0, -0.45], look: [-2.55, 1.0, -0.55], fov: 32, roll: 4 }],
  hush: [{ f: 623, pos: [0.47, 1.74, 0.21], look: [1.9, 1.5, -1.95], fov: 36, roll: -3 }, { f: 681, pos: [0.65, 1.7, -0.05], look: [1.9, 1.5, -1.95], fov: 30, roll: -3 }],
  frozen: [{ f: 682, pos: [1.34, 1.62, 0.8], look: [1.9, 1.5, -1.95], fov: 38, roll: 4 }, { f: 755, pos: [1.5, 1.6, 0.4], look: [1.9, 1.5, -1.95], fov: 30, roll: 4 }],
  photo: [{ f: 756, pos: [0.3, 1.3, -1.6], look: [0.28, 1.3, -2.985], fov: 30, roll: 0 }, { f: 860, pos: [0.28, 1.3, -2.25], look: [0.28, 1.3, -2.985], fov: 22, roll: 0 }],
  years: [{ f: 861, pos: [0.22, 1.72, -0.27], look: [1.9, 1.45, -1.95], fov: 36, roll: -4 }, { f: 932, pos: [0.5, 1.65, -0.6], look: [1.9, 1.45, -1.95], fov: 28, roll: -4 }],
  calendar: [{ f: 933, pos: [1.5, 1.7, -1.55], look: [1.5, 1.7, -2.985], fov: 42, roll: 0 }, { f: 969, pos: [1.5, 1.7, -1.9], look: [1.5, 1.7, -2.985], fov: 34, roll: 0 }],
  knocks: [{ f: 970, pos: [-0.8, 0.35, 0.5], look: [-2.55, 1.0, -0.9], fov: 64, roll: -7 }, { f: 1036, pos: [-1.4, 0.3, 0.1], look: [-2.55, 1.0, -0.9], fov: 58, roll: -5 }],
  cry: [{ f: 1037, pos: [0.82, 1.6, 0.19], look: [1.9, 1.4, -1.95], fov: 38, roll: 5 }, { f: 1122, pos: [1.0, 1.55, -0.15], look: [1.9, 1.4, -1.95], fov: 28, roll: 5 }],
  floorglow: [{ f: 1123, pos: [-1.7, 0.1, 0.5], look: [-2.55, 0.03, -0.9], fov: 44, roll: 5 }, { f: 1163, pos: [-2.0, 0.08, 0.1], look: [-2.55, 0.03, -0.9], fov: 36, roll: 3 }],
  anakku: [{ f: 1164, pos: [0.4, 1.6, -0.1], look: [1.9, 1.45, -1.95], fov: 40, roll: -5 }, { f: 1222, pos: [0.65, 1.55, -0.4], look: [1.9, 1.45, -1.95], fov: 33, roll: -5 }],
  approach: { rel: true, K: [{ f: 1223, pos: [1.0, 1.1, 3.4], look: [0, 1.0, 0], fov: 54, roll: 3 }, { f: 1326, pos: [1.7, 0.8, 2.6], look: [-0.5, 1.1, 0], fov: 48, roll: -3 }, { f: 1329, pos: [1.7, 0.8, 2.6], look: [-0.5, 1.1, 0], fov: 48, roll: -3 }] },
  handle: [{ f: 1330, pos: [0.3, 1.3, 1.4], look: [-1.9, 1.2, -0.6], fov: 46, roll: 3 }, { f: 1405, pos: [-0.25, 1.3, 0.55], look: [-2.0, 1.2, -0.6], fov: 36, roll: 3 }],
  ring: [{ f: 1406, pos: [0.0, 0.98, -1.85], look: [0.3, 0.66, -2.47], fov: 26, roll: -4 }, { f: 1474, pos: [0.15, 0.95, -1.9], look: [0.3, 0.65, -2.47], fov: 22, roll: -4 }],
  msg1: [{ f: 1475, pos: [0.3, 0.95, -1.95], look: [0.3, 0.64, -2.47], fov: 26, roll: 0 }, { f: 1557, pos: [0.3, 0.92, -2.0], look: [0.3, 0.64, -2.47], fov: 22, roll: 0 }],
  msg2: [{ f: 1558, pos: [0.3, 0.9, -2.05], look: [0.3, 0.645, -2.47], fov: 21, roll: 0 }, { f: 1640, pos: [0.3, 0.88, -2.1], look: [0.3, 0.645, -2.47], fov: 17, roll: 0 }],
  alone: [{ f: 1641, pos: [0.3, 0.88, -2.1], look: [0.3, 0.645, -2.47], fov: 17, roll: 0 }, { f: 1672, pos: [0.9, 1.3, 0.4], look: [-1.2, 1.0, -0.7], fov: 50, roll: 3 }, { f: 1706, pos: [1.7, 2.0, 3.0], look: [-1.4, 0.8, -0.8], fov: 72, roll: -4 }],
  back: { rel: true, K: [{ f: 1707, pos: [0.9, 1.0, 3.0], look: [-0.4, 1.1, 0], fov: 54, roll: -6 }, { f: 1785, pos: [1.0, 0.8, 2.5], look: [-0.5, 1.1, 0], fov: 50, roll: -8 }] },
  silence: [{ f: 1786, pos: [1.6, 0.9, 2.8], look: [-1.5, 1.0, -0.6], fov: 66, roll: 4 }, { f: 1868, pos: [1.1, 0.95, 2.4], look: [-1.5, 1.05, -0.6], fov: 58, roll: 6 }],
  behind: [{ f: 1869, pos: [-1.0, 1.4, 1.9], look: [-1.0, 1.4, -0.5], fov: 40, roll: 3 }, { f: 1951, pos: [-1.0, 1.42, 1.6], look: [-1.0, 1.42, -0.5], fov: 32, roll: 3 }],
  turn: [{ f: 1952, pos: [-1.1, 1.45, 1.5], look: [-1.0, 1.45, -0.5], fov: 34, roll: 4 }, { f: 2048, pos: [-1.3, 1.45, 1.4], look: [-1.0, 1.45, -0.5], fov: 30, roll: 6 }, { f: 2104, pos: [-1.9, 1.35, 1.3], look: [-1.0, 1.45, -0.5], fov: 34, roll: 9 }],
  reveal: [{ f: 2105, pos: [2.0, 1.25, 2.3], look: [-0.2, 1.1, -0.1], fov: 62, roll: -5 }, { f: 2175, pos: [1.7, 1.2, 2.0], look: [-0.2, 1.15, -0.1], fov: 56, roll: -3 }],
  mface: [{ f: 2176, pos: [0.7, 1.45, 2.55], look: [0.55, 1.42, 0.25], fov: 36, roll: 3 }, { f: 2229, pos: [0.65, 1.45, 2.25], look: [0.55, 1.44, 0.25], fov: 30, roll: 3 }],
  photo2: [{ f: 2230, pos: [0.28, 1.3, -2.0], look: [0.28, 1.3, -2.985], fov: 30, roll: 0 }, { f: 2268, pos: [0.28, 1.3, -1.85], look: [0.28, 1.3, -2.985], fov: 26, roll: 0 }],
  smile: [{ f: 2269, pos: [0.35, 1.25, 2.6], look: [0.5, 1.42, 0.35], fov: 32, roll: -4 }, { f: 2341, pos: [0.4, 1.3, 2.3], look: [0.5, 1.44, 0.5], fov: 26, roll: -4 }],
  ibu1: [{ f: 2342, pos: [1.25, 1.05, 2.4], look: [0.45, 1.45, 0.5], fov: 34, roll: 5 }, { f: 2410, pos: [1.0, 1.15, 2.1], look: [0.4, 1.45, 0.6], fov: 28, roll: 5 }],
  ibu2: [{ f: 2411, pos: [1.9, 2.1, 2.3], look: [-0.3, 1.0, -0.1], fov: 58, roll: -4 }, { f: 2498, pos: [1.4, 1.8, 2.0], look: [-0.35, 1.05, 0.0], fov: 50, roll: -2 }],
  freeze: [{ f: 2499, pos: [-1.0, 1.45, 1.6], look: [-1.0, 1.45, -0.5], fov: 36, roll: 0 }, { f: 2548, pos: [-1.0, 1.45, 1.4], look: [-1.0, 1.45, -0.5], fov: 28, roll: 0 }],
  lookdoor: [{ f: 2549, pos: [-1.0, 1.45, 1.4], look: [-1.0, 1.45, -0.5], fov: 28, roll: 0 }, { f: 2585, pos: [-0.5, 1.2, 0.6], look: [-2.4, 1.0, -0.6], fov: 50, roll: 8 }, { f: 2621, pos: [-1.3, 1.1, -0.1], look: [-2.5, 1.0, -0.6], fov: 34, roll: 6 }],
  realize: [{ f: 2622, pos: [-0.9, 1.45, 2.3], look: [-1.0, 1.45, -0.5], fov: 38, roll: -3 }, { f: 2706, pos: [-1.0, 1.45, 1.5], look: [-1.0, 1.45, -0.5], fov: 26, roll: -3 }],
  nohandle: [{ f: 2707, pos: [-0.9, 1.15, 0.6], look: [-2.4, 1.0, -0.55], fov: 42, roll: 4 }, { f: 2760, pos: [-1.5, 1.1, 0.1], look: [-2.5, 1.0, -0.55], fov: 36, roll: 4 }, { f: 2818, pos: [-1.9, 1.08, -0.15], look: [-2.55, 1.0, -0.55], fov: 26, roll: 2 }],
  wide: [{ f: 2819, pos: [0.6, 2.2, 2.9], look: [-1.0, 0.9, -0.5], fov: 66, roll: -3 }, { f: 2904, pos: [0.2, 2.35, 3.0], look: [-0.9, 0.85, -0.5], fov: 72, roll: -5 }],
  notoutside: [{ f: 2905, pos: [-0.2, 1.5, 2.6], look: [-1.0, 1.4, -0.5], fov: 46, roll: -4 }, { f: 2974, pos: [-0.9, 1.45, 1.7], look: [-1.0, 1.45, -0.5], fov: 30, roll: -4 }],
  head: [{ f: 2975, pos: [-1.0, 1.46, 1.5], look: [-1.0, 1.47, -0.5], fov: 26, roll: 0 }, { f: 3030, pos: [-1.0, 1.47, 1.4], look: [-1.0, 1.5, -0.5], fov: 20, roll: 0 }],
  inside: [{ f: 3031, pos: [-0.5, V + 1.2, 6.5], look: [-0.9, V + 1.0, 0], fov: 40, roll: 0 }, { f: 3065, pos: [-0.8, V + 1.1, 3.4], look: [-0.9, V + 1.0, 0], fov: 34, roll: 0 }],
};
export const camAt = (f) => {
  const S = shotAt(f), D = CAMS[S.id], K = D.K || D, off = D.rel ? manPos(f) : [0, 0, 0];
  let a = K[0], b = K[0], t = 0;
  if (f >= K[K.length - 1].f) { a = b = K[K.length - 1]; }
  else if (f > K[0].f) for (let i = 0; i < K.length - 1; i++) if (f >= K[i].f && f <= K[i + 1].f) { a = K[i]; b = K[i + 1]; t = smooth((f - a.f) / (b.f - a.f)); break; }
  const c = { pos: lerp3(a.pos, b.pos, t).map((v, i) => v + off[i]), look: lerp3(a.look, b.look, t).map((v, i) => v + off[i]), fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll || 0, b.roll || 0, t) };
  const hold = f - K[0].f; c.fov *= 1 - 0.0006 * Math.min(hold, 120) * 0.3;
  for (const k of KICKS) { const d = f - k.f; if (d >= 0 && d < 7) { const s = (d % 2 ? -1 : 1) * k.a * (1 - d / 7); c.look = [c.look[0], c.look[1] + s * 1.5, c.look[2] + s]; c.roll += s * 14; } }
  if (f >= 2105 && f < 2110) c.flash = 0.3 * (1 - (f - 2105) / 5);
  if (f >= 0 && f < 4) c.flash = 0.3 * (1 - f / 4);
  c.shadowAt = c.look;
  return c;
};

// ---------- lens ----------
const TGT = { gap: [-2.58, 0.03, -0.93], clock: [0.17, 0.63, -2.55], clock2: [0.18, 0.64, -2.55], photo: [0.28, 1.3, -2.985], photo2: [0.28, 1.3, -2.985], calendar: [1.5, 1.7, -2.985], ring: [0.3, 0.64, -2.47], msg1: [0.3, 0.63, -2.47], msg2: [0.3, 0.64, -2.47], floorglow: [-2.55, 0.03, -0.9],
  handle: [-2.4, 1.05, -0.55], doorvoice: [-2.55, 1.0, -0.6], tok: [-2.55, 1.0, -0.9], knocks: [-2.55, 1.0, -0.9], nohandle: [-2.5, 1.0, -0.55], woman: [-2.55, 0.9, -0.9], inside: [-0.9, V + 1.0, 0] };
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f), id = S.id;
  if (TGT[id]) return { focus: dist(C.pos, TGT[id]), cinf: ['gap', 'clock', 'clock2', 'photo', 'photo2', 'ring', 'msg1', 'msg2', 'calendar'].includes(id) ? 12 : 8 };
  if (['mface', 'smile', 'ibu1', 'ibu2', 'reveal'].includes(id)) return { focus: dist(C.pos, [momPos(f)[0], 1.45, momPos(f)[2]]), cinf: id === 'reveal' ? 5 : 11 };
  if (id === 'alone') return { focus: dist(C.pos, [-1.4, 1.0, -0.8]), cinf: f < 1670 ? 10 : 4 };
  return { focus: dist(C.pos, face(f)), cinf: ['wide', 'silence', 'approach', 'back'].includes(id) ? 4 : 10 };
};

// ---------- world state ----------
const speakDoor = (f) => (f >= 570 && f <= 664) || (f >= 1123 && f <= 1206);
export const worldAt = (f) => {
  const S = {}, kn = knockAmt(f);
  const hallOn = f < 1790 || f >= 2707 ? 1 : 0;
  let slit = 0.22 * (f < 1790 ? 1 : 0), feet = 0;
  if (f < 23) { slit = 0.95; feet = 1; }
  if (f >= 234 && f <= 300) { slit = 0.8; feet = 1; }
  if (f >= 466 && f <= 700) { feet = clamp(ramp(f, 478, 490)); slit = 0.3 + 0.5 * (speakDoor(f) ? lip(f, 570, 664) : 0); }
  if (f >= 970 && f <= 1210) { feet = 1; slit = 0.35 + 0.5 * (f >= 1037 && f <= 1104 ? 0.5 + 0.5 * Math.sin(f * 0.5) : lip(f, 1123, 1206)); }
  if (f >= 1223 && f < 1786) { feet = 1; slit = 0.5; }
  if (f >= 1786) { slit = 0; feet = 0; }
  if (f >= 1952 && f <= 2032) slit = 0;
  const knob = f < 2750 ? 1 : f < 2775 ? (Math.floor(f) % 4 < 2 ? 1 : 0.0001) * (1 - ramp(f, 2750, 2775)) + 0.0001 : 0.0001;
  S.door = { rot: 0.013 * kn + (f >= 1037 && f <= 1104 ? 0.004 * Math.sin(f * 0.9) : 0), knob, slit, feet, sway: Math.sin(f * 0.08), col: f < 23 ? '#d8e6ff' : '#ffd0a0', lightI: 4 };
  const lampK = f < 1394 ? 0.42 : f < 1406 ? (Math.floor(f) % 3 === 0 ? 0.42 : 0) : f < 2090 ? 0 : f < 2105 ? (Math.floor(f) % 4 < 2 ? 0.6 : 0) : f < 2628 ? 0.75 : f < 2644 ? 0 : f < 2819 ? 0.6 : 0.6 * (1 - 0.8 * ramp(f, 2819, 2960));
  S.lamp = lampK; S.lampFlick = 1 + (f % 11 === 0 ? -0.12 : 0);
  S.clockBlink = Math.floor(f / 15) % 2; S.clockOn = f < 1406 || f >= 2105 ? 1 : 0.25;
  const msgN = clamp(Math.floor((f - 1566) / 11) + 1, 1, 11);
  const ph = { k: 0, shake: 0, screen: 'off' };
  if (f >= 1406 && f < 1475) { ph.k = 0.8 + 0.2 * Math.sin(f * 0.8); ph.shake = 1; ph.screen = Math.floor(f / 8) % 2 ? 'ring1' : 'ring0'; }
  else if (f >= 1475 && f < 1558) { ph.k = 1; ph.shake = 0.3 * (f < 1490 ? 1 : 0); ph.screen = 'banner'; }
  else if (f >= 1558 && f < 2100) { ph.k = f < 1706 ? 1 : 0.7; ph.screen = 'msg' + msgN; }
  S.phone = ph;
  S.cal = f < 940 ? 0 : f < 968 ? ramp(f, 940, 968) : 1;
  S.moon = f < 1394 ? 1 : 0.7;
  const peek = smooth(ramp(f, 1030, 1045)) * (1 - smooth(ramp(f, 1218, 1226)));
  S.blanketH = lerp(0.18, 0.62, peek); S.blanketX = lerp(1, 1.14, peek);
  S.photoGlow = smooth(ramp(f, 756, 790)) * (1 - 0.6 * smooth(ramp(f, 840, 860))) + (f >= 2230 && f < 2268 ? 0.5 : 0);
  if (f >= 3031) { S.voidOn = true; const kk = knockAmt(f); S.vdoor = { rot: 0.016 * kk, knob: 0.0001, slit: 0.75 + 0.25 * Math.sin(f * 0.4), feet: 0, col: '#ffe0b0', lightI: 7 }; S.vdots = 0; }
  return S;
};

// ---------- the actors (2D cards, lit by the scene) ----------
const POSE = [
  [0, 149, { e: 'sleep', L: 'belly', R: 'belly', look: 0, tilt: 6 }],
  [150, 175, { e: 'tired', L: 'belly', R: 'hang', look: 0.3, tilt: 2 }],
  [176, 233, { e: 'worry', L: 'hang', R: 'hang', look: 1, tilt: -3 }],
  [234, 252, { e: 'shock', L: 'belly', R: 'cheek', look: 1, tilt: -4, sweat: 0.5 }],
  [253, 300, { e: 'gasp', L: 'belly', R: 'cheek', look: 1, tilt: -4, sweat: 0.7 }],
  [301, 340, { e: 'curious', L: 'hang', R: 'wave', look: 0.6, tilt: 3 }],
  [341, 408, { e: 'tired', L: 'belly', R: 'hang', look: 0, tilt: 7 }],
  [409, 465, { e: 'sleep', L: 'belly', R: 'belly', look: 0, tilt: 6 }],
  [466, 520, { e: 'curious', L: 'hang', R: 'hang', look: 1, tilt: 4 }],
  [521, 560, { e: 'worry', L: 'belly', R: 'hang', look: 1, tilt: -3 }],
  [561, 622, { e: 'gasp', L: 'belly', R: 'cheek', look: 1, tilt: -3 }],
  [623, 650, { e: 'shock', L: 'belly', R: 'cheek', look: 1, tilt: -4, sweat: 0.5 }],
  [651, 681, { e: 'worry', L: 'belly', R: 'cheek', look: 0.6, tilt: -3, sweat: 0.8 }],
  [682, 755, { e: 'worry', L: 'belly', R: 'belly', look: (f) => 0.4 * Math.sin(f * 0.35), tilt: -2, sweat: 1 }],
  [756, 860, { e: 'sad', L: 'belly', R: 'belly', look: 1, lookY: -0.1, tilt: 3 }],
  [861, 932, { e: 'sad', L: 'belly', R: 'cheek', look: 1, lookY: -0.2, tilt: 3, tears: 1 }],
  [933, 969, { e: 'worry', L: 'belly', R: 'belly', look: 0.7, tilt: -2 }],
  [970, 1036, { e: 'horror', L: 'belly', R: 'cheek', look: 1, tilt: -4, sweat: 1 }],
  [1037, 1122, { e: 'cry', L: 'belly', R: 'belly', look: 1, tilt: 4, tears: 1, sweat: 0.6 }],
  [1123, 1163, { e: 'sad', L: 'belly', R: 'belly', look: 1, tilt: 3, tears: 1 }],
  [1164, 1222, { e: 'sad', L: 'belly', R: 'belly', look: 1, lookY: 0.05, tilt: 4, tears: 1 }],
  [1223, 1329, { e: 'worry', L: 'hang', R: 'hang', look: 1, sweat: 0.8, tilt: -2 }],
  [1330, 1405, { e: 'nervous', L: 'hang', R: 'reach', look: 1, tilt: -2, sweat: 0.8 }],
  [1406, 1474, { e: 'shock', L: 'hang', R: 'up', look: -1, tilt: -5, sweat: 1 }],
  [1475, 1640, { e: 'worry', L: 'hang', R: 'hang', look: -1, tilt: -2, sweat: 1 }],
  [1641, 1706, { e: 'horror', L: 'hang', R: 'hang', look: -0.6, tilt: -3, sweat: 1 }],
  [1707, 1785, { e: 'horror', L: 'up', R: 'up', look: 1, tilt: -6, sweat: 1 }],
  [1786, 1868, { e: 'worry', L: 'hang', R: 'hang', look: 1, tilt: -2, sweat: 1 }],
  [1869, 1951, { e: 'worry', L: 'hang', R: 'hang', look: 0.5, tilt: -3, sweat: 1 }],
  [1952, 2032, { e: 'gasp', L: 'hang', R: 'hang', look: 0.2, tilt: -4, sweat: 1 }],
  [2033, 2104, { e: 'horror', L: 'hang', R: 'hang', look: (f) => lerp(0.2, -1, smooth(ramp(f, 2048, 2090))), tilt: -4, sweat: 1 }],
  [2105, 2268, { e: 'horror', L: 'up', R: 'up', look: -1, lookY: 0.05, tilt: -3, sweat: 1 }],
  [2269, 2498, { e: 'horror', L: 'cross', R: 'cross', look: -1, tilt: -3, sweat: 1, tears: 1 }],
  [2499, 2548, { e: 'shock', L: 'hang', R: 'hang', look: -0.2, tilt: 0, sweat: 1 }],
  [2549, 2621, { e: 'gasp', L: 'hang', R: 'hang', look: (f) => lerp(-0.4, 1, smooth(ramp(f, 2552, 2575))), tilt: -2, sweat: 1 }],
  [2622, 2706, { e: 'horror', L: 'hang', R: 'hang', look: 1, lookY: -0.2, tilt: -2, sweat: 1 }],
  [2707, 2818, { e: 'horror', L: 'hang', R: 'reach', look: 1, tilt: -3, sweat: 1, tears: 1 }],
  [2819, 2974, { e: 'horror', L: 'temple', R: 'temple', look: 0.3, tilt: -3, sweat: 1, tears: 1 }],
  [2975, 3030, { e: 'shock', L: 'temple', R: 'temple', look: 0, tilt: 0, sweat: 1, tears: 1 }],
];
const rv = (v, f) => (typeof v === 'function' ? v(f) : v);
const actorsFn = (f, T) => {
  const S = shotAt(f), L = lightFor(S, f), out = [], r = Math.round(f);
  if (r < 3031) {
    const idx = Math.max(0, POSE.findIndex((p) => r >= p[0] && r <= p[1])), P_ = POSE[idx], o = P_[2], prev = idx > 0 ? POSE[idx - 1][2] : null;
    const mixv = prev && f - P_[0] < 7 ? q(1 - (f - P_[0] + 1) / 8, 2) : 0, big = ['shock', 'gasp', 'horror'].includes(o.e);
    const moving = (r >= 1236 && r < 1326) || (r >= 1707 && r < 1786), step = moving ? q((f % 20) / 20 + 0.01, 2) : 0;
    const shiver = r >= 1406 && r <= 2700 ? 0.012 * (r % 2 ? 1 : -1) : 0;
    const arm = (k, side) => { let a = o[k] || 'hang'; if (a === 'reach' && f >= 2707 && f < 2818) a = Math.floor(f / 14) % 2 ? 'reach' : 'point'; return a; };
    const opts = { role: 'pria', expr: o.e, exprB: mixv ? prev.e : undefined, mix: mixv || undefined, L: arm('L'), R: arm('R'), look: q(rv(o.look ?? 0, f), 2), lookY: q(rv(o.lookY ?? 0, f), 2),
      step, blink: big ? 0 : blinkAt(f, 3), sweat: o.sweat ? q(o.sweat, 1) : 0, tears: o.tears ? 1 : 0, bob: q(0.006 * Math.sin(f * 0.11) + shiver, 3), tilt: q((o.tilt || 0) * smooth(ramp(f, P_[0], P_[0] + 10)) + 1.0 * Math.sin(f * 0.05), 1), color: '#6f86b8' };
    const p = manPos(f); const flip = !(r >= 2069 && r < 2570);
    let yaw = 0; if (r >= 2048 && r < 2069) yaw = 1.45 * smooth(ramp(f, 2048, 2069)); else if (r >= 2069 && r < 2090) yaw = -1.45 * (1 - smooth(ramp(f, 2069, 2090))); else if (r >= 2549 && r < 2570) yaw = 1.45 * smooth(ramp(f, 2549, 2570)); else if (r >= 2570 && r < 2590) yaw = -1.45 * (1 - smooth(ramp(f, 2570, 2590)));
    out.push({ key: 'man' + JSON.stringify(opts), draw: (pp) => T.stickmanFront(pp, opts), x: p[0], y: p[1], z: p[2], s: 0.85, yaw, flip: flip ? true : false, tint: L.tint, blob: p[1] < 0.2 && r >= 1223, shadow: true, order: 3 });
    const ma = momAlpha(f);
    if (ma > 0.01) {
      const mp = momPos(f), talk = lip(f, 2342, 2483), smile = r >= 2269;
      const mo = { role: 'ibu', expr: 'eerie', hollow: true, look: q(smooth(ramp(f, 2105, 2140)) * 0.3 + 0.1 * Math.sin(f * 0.03), 2), lookY: 0, talk: q(talk, 2), blink: blinkAt(f, 9) > 0 && r % 41 < 2 ? 1 : 0, L: 'hang', R: f >= 2430 && f < 2498 ? 'point' : 'hang', tilt: q(4 + 3 * Math.sin(f * 0.04) + (smile ? 3 : 0), 1), bob: q(0.004 * Math.sin(f * 0.05), 3), color: '#85509a' };
      out.push({ key: 'mom' + JSON.stringify(mo), draw: (pp) => T.stickmanFront(pp, mo), x: mp[0], y: mp[1], z: mp[2], s: 0.88, flip: true, tint: ma < 0.9 ? '#10182c' : L.tint, alpha: ma, blob: true, shadow: true, order: 3 });
    }
  }
  return out;
};
export const actorsAt = actorsFn;
export const chars3dAt = () => [];
export const fxAt = (f, T) => [];

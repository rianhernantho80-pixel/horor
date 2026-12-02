import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { makeChar } from './char3d.js';
import * as ST from './story.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

const SC = window.SCALE || 1;
const W = Math.round(1080 * SC), H = Math.round(1920 * SC);
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);

const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const n = 64, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const u = i / (n - 1), v = Math.round(255 * (0.16 + 0.84 * Math.pow(u, 0.8))); d.set([v, v, v, 255], i * 4); } const t = new THREE.DataTexture(d, n, 1); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const M = {
  plank: texM(P.planks(1), 1, 6), beam: texM(P.beam(2), 1, 2), beamDark: texM(P.beam(3, [28, 36, 30]), 1, 2),
  rot: texM(P.rotten(4), 1, 1), rotB: texM(P.rotten(14), 1, 1),
  stone: texM(P.stone(4), 1, 1), stoneMoss: texM(P.mossy(P.stone(4), 5, 1.2), 1, 1),
  grass: texM(P.grass(6), 40, 40), dirt: texM(P.dirt(7), 6, 30), plaster: texM(P.plaster(8), 1, 1), plaster2: texM(P.plaster(18, 28), 1, 1),
  roof: texM(P.roof(9), 2, 2), marble: texM(P.marble(10), 1, 1), marbleTop: toon({ color: '#ece2cf' }),
  trunk: toon({ color: '#6a4a32' }), cypress: toon({ color: '#3f6b36' }), pine: toon({ color: '#5c8a3c' }), bush: toon({ color: '#6c9a42' }),
  hill: toon({ color: '#7aa64c' }), hillFar: toon({ color: '#86ad60' }), mount: toon({ color: '#8fa7b8' }), snow: toon({ color: '#f4f6fa' }),
  iron: toon({ color: '#5c5a57' }), bronze: toon({ color: '#b08a4a' }), wood: toon({ color: '#7a5434' }), door: toon({ color: '#5a3a24' }),
  window: toon({ color: '#2b2430' }), red: toon({ color: '#b8282b' }),
};
M.banner = new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.banner()), alphaTest: 0.5, side: THREE.DoubleSide });
// helmet
const helmetIn = P.tex(P.helmetInside()); helmetIn.wrapS = helmetIn.wrapT = THREE.ClampToEdgeWrapping;
M.helmIn = new THREE.MeshToonMaterial({ gradientMap: grad, map: helmetIn, side: THREE.BackSide });
M.helmOut = toon({ color: '#8f8a7e' });

// ---------- ink / normal-depth contract ----------
const NOINK = 'noink'; // userData flag: never outlined (cards, fx, water handled specially)
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});
const waterNd = new THREE.ShaderMaterial({
  vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }`,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const uvScale = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; };
/** box with world-scaled UVs per face (texel density 1 tile per `t` metres) */
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 }, bot: { value: new THREE.Color() } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, bot, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = mix(hor, bot, pow(clamp(-vP.y*1.6,0.,1.), .7));
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

const DECK = -9999; // no ground blobs under characters (open water)
const clouds = [];
// ---------- world: a small night bedroom (x -2.6..2.6, z -3..3.2, y up). Door on the LEFT wall, bed + nightstand at the back-right, window on the back wall ----------
const world = new THREE.Group(); scene.add(world);
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const R_ = P.rng(31);
const mk = (geo, mat, x, y, z, parent = world, o = {}) => add(geo, mat, x, y, z, parent, { cast: o.cast ?? false });
const glowMat = (c, op = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
const skipND = (m) => { m.userData.ndSkip = true; return m; };
const wallM = texM(P.plaster(8, 222), 1, 1, '#9fb0d8'), floorM = texM(P.planks(3), 1, 1, '#86766e'), ceilM = toon({ color: '#1c2036' }), trimM = toon({ color: '#2a2230' });
const woodM = toon({ color: '#5a3a2c' }), woodD = toon({ color: '#3b2620' }), doorM = toon({ color: '#6b4631' }), brass = toon({ color: '#d9a640' });
const blanketM = toon({ color: '#9a3a4c' }), sheetM = toon({ color: '#c9d2e6' }), pillowM = toon({ color: '#e8e8f0' }), matM = toon({ color: '#6d7aa6' });
// shell
mk(tbox(5.4, 0.2, 6.4, 2.2), floorM, 0, -0.1, 0.1);
mk(tbox(5.4, 2.8, 0.12, 2.2), wallM, 0, 1.4, -3.06);
mk(tbox(0.12, 2.8, 6.4, 2.2), wallM, -2.66, 1.4, 0.1);
mk(tbox(0.12, 2.8, 6.4, 2.2), wallM, 2.66, 1.4, 0.1);
mk(tbox(5.4, 2.8, 0.12, 2.2), wallM, 0, 1.4, 3.26);
mk(box(5.4, 0.1, 6.4), ceilM, 0, 2.85, 0.1);
for (const [w, h, d, x, z] of [[5.3, 0.14, 0.04, 0, -2.98], [5.3, 0.14, 0.04, 0, 3.18], [0.04, 0.14, 6.3, -2.58, 0.1], [0.04, 0.14, 6.3, 2.58, 0.1]]) mk(box(w, h, d), trimM, x, 0.07, z);
// ---------- door (left wall) ----------
function makeDoor(parent, withFrame = true) {
  const g = new THREE.Group(); parent.add(g);
  const hinge = new THREE.Group(); hinge.position.set(0, 0, -1.4); g.add(hinge);
  mk(box(0.07, 2.1, 1.0), doorM, 0, 1.05, 0.5, hinge, { cast: false });
  for (const [y, h] of [[0.55, 0.62], [1.55, 0.7]]) for (const z of [0.27, 0.73]) mk(box(0.02, h, 0.34), toon({ color: '#6a4636' }), 0.042, y, z, hinge);
  const knob = new THREE.Group(); knob.position.set(0.05, 1.0, 0.9); hinge.add(knob);
  mk(box(0.012, 0.2, 0.07), brass, 0.0, 0, 0, knob); mk(new THREE.CylinderGeometry(0.014, 0.014, 0.07, 8), brass, 0.04, 0, 0, knob).rotation.z = Math.PI / 2; mk(new THREE.SphereGeometry(0.05, 14, 10), brass, 0.085, 0, 0, knob);
  if (withFrame) { for (const [w, h, d, y, z] of [[0.1, 2.2, 0.08, 1.1, -1.44], [0.1, 2.2, 0.08, 1.1, -0.36], [0.1, 0.09, 1.2, 2.19, -0.9]]) mk(box(w, h, d), woodD, 0.0, y, z, g); }
  // light slit under the door + floor spill + feet shadows
  const slit = skipND(mk(new THREE.PlaneGeometry(0.96, 0.055), new THREE.MeshBasicMaterial({ color: '#fff0cc', transparent: true, opacity: 0, fog: false }), 0.045, 0.03, -0.9, g)); slit.rotation.y = Math.PI / 2;
  const sg = (() => { const [c, x] = cvs(128, 128); const gr = x.createLinearGradient(0, 64, 128, 64); gr.addColorStop(0, 'rgba(255,215,150,1)'); gr.addColorStop(0.35, 'rgba(255,190,110,.35)'); gr.addColorStop(1, 'rgba(255,170,90,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return c; })();
  const spill = skipND(new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.9), new THREE.MeshBasicMaterial({ map: P.tex(P.radial('255,200,120', 0.95)), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); spill.rotation.x = -Math.PI / 2; spill.rotation.z = Math.PI / 2 * 0; spill.position.set(0.7, 0.014, -0.9); g.add(spill);
  const fm = skipND(new THREE.MeshBasicMaterial({ color: '#08070c', transparent: true, opacity: 0, fog: false })), feet = [];
  for (const z of [-1.18, -0.66]) { const f = skipND(new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.056), fm)); f.rotation.y = Math.PI / 2; f.position.set(0.047, 0.03, z); g.add(f); feet.push(f); }
  const light = new THREE.PointLight('#ffd0a0', 0, 7, 1.6); light.position.set(0.5, 0.25, -0.9); g.add(light);
  return { g, hinge, knob, slit, spill, fm, feet, light };
}
const door = makeDoor(world); door.g.position.set(-2.6, 0, 0);
// ---------- bed, nightstand, props ----------
mk(box(2.1, 0.2, 1.84), woodD, 1.55, 0.1, -2.0); mk(box(2.05, 0.36, 1.8), matM, 1.55, 0.38, -2.0, world, { cast: true });
mk(box(0.1, 1.05, 1.9), woodM, 2.58, 0.62, -2.0); mk(box(0.06, 0.4, 1.84), woodM, 0.5, 0.3, -2.0);
const pillow = mk(new THREE.SphereGeometry(0.4, 12, 8), pillowM, 2.22, 0.68, -2.0); pillow.scale.set(0.55, 0.3, 1.0);
const blanket = new THREE.Group(); blanket.position.set(0.55, 0.55, -1.5); world.add(blanket);
const bl = mk(box(1.3, 1, 0.78), blanketM, 0.65, 0.5, 0, blanket, { cast: true }); mk(box(1.3, 0.05, 0.16), toon({ color: '#c46a7c' }), 0.65, 1.0, 0.31, blanket);
mk(box(0.5, 0.56, 0.4), woodM, 0.28, 0.28, -2.62, world, { cast: true }); mk(box(0.44, 0.02, 0.01), woodD, 0.28, 0.4, -2.41); mk(new THREE.SphereGeometry(0.02, 8, 6), brass, 0.28, 0.4, -2.405);
// slippers, rug, wardrobe, shelf
for (const x of [0.95, 1.13]) mk(box(0.1, 0.05, 0.22), toon({ color: '#c9783a' }), x, 0.025, -0.95);
const rugC = (() => { const [c, x] = cvs(256, 256); x.fillStyle = '#7a2f3a'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 6; i++) { x.strokeStyle = ['#d8a14a', '#2b2a50', '#e8d9b0'][i % 3]; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 20 + i * 20, 0, 7); x.stroke(); } return c; })();
mk(new THREE.CylinderGeometry(1.25, 1.25, 0.02, 32), texM(rugC, 1, 1), -0.35, 0.012, 0.35);
mk(box(0.64, 2.1, 1.3), woodM, 2.3, 1.05, 0.9, world, { cast: true }); mk(box(0.01, 1.9, 0.01), woodD, 1.985, 1.05, 0.9); for (const z of [0.82, 0.98]) mk(new THREE.SphereGeometry(0.025, 8, 6), brass, 1.98, 1.0, z);
const shelfG = new THREE.Group(); shelfG.position.set(-2.46, 0, 1.9); world.add(shelfG); mk(box(0.3, 1.7, 1.1), woodM, 0, 0.85, 0, shelfG, { cast: true });
for (let r = 0; r < 4; r++) { let z = -0.45; while (z < 0.42) { const w = 0.05 + R_() * 0.05, h = 0.22 + R_() * 0.12; mk(box(0.2, h, w), toon({ color: ['#c24b3a', '#3a6ec2', '#d9b43a', '#3f9a6a', '#8b4bb5', '#e8e2d2'][Math.floor(R_() * 6)] }), 0.07, 0.2 + r * 0.38 + h / 2, z + w / 2, shelfG); z += w + 0.01; } }
// ---------- window (painted night sky, moon, tree) + curtains ----------
const winC = (() => { const [c, x] = cvs(256, 320); const gr = x.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, '#0a1440'); gr.addColorStop(1, '#2d4a8c'); x.fillStyle = gr; x.fillRect(0, 0, 256, 320);
  const r = P.rng(4); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; x.beginPath(); x.arc(r() * 256, r() * 200, 0.8 + r() * 1.6, 0, 7); x.fill(); }
  const mg = x.createRadialGradient(176, 84, 4, 176, 84, 70); mg.addColorStop(0, 'rgba(235,242,255,1)'); mg.addColorStop(0.3, 'rgba(200,220,255,.55)'); mg.addColorStop(1, 'rgba(150,180,255,0)'); x.fillStyle = mg; x.fillRect(80, 0, 200, 200);
  x.fillStyle = '#f4f7ff'; x.beginPath(); x.arc(176, 84, 24, 0, 7); x.fill(); x.fillStyle = 'rgba(150,170,210,.5)'; for (const [a, b, s] of [[168, 78, 6], [186, 92, 5], [178, 70, 3]]) { x.beginPath(); x.arc(a, b, s, 0, 7); x.fill(); }
  x.fillStyle = '#070b1c'; x.fillRect(0, 262, 256, 58); x.beginPath(); x.moveTo(30, 262); x.lineTo(30, 190); for (let i = 0; i < 9; i++) { x.lineTo(30 + (i % 2 ? 6 : -4) + i * 4, 190 - i * 12); } x.fill(); x.lineWidth = 6; x.strokeStyle = '#070b1c'; x.beginPath(); x.moveTo(34, 262); x.quadraticCurveTo(40, 200, 90, 150); x.moveTo(36, 230); x.quadraticCurveTo(70, 190, 70, 120); x.stroke();
  return c; })();
const winPane = skipND(mk(new THREE.PlaneGeometry(1.2, 1.35), new THREE.MeshBasicMaterial({ map: P.tex(winC), fog: false }), -1.2, 1.6, -2.996));
for (const [w, h, x, y] of [[1.3, 0.08, -1.2, 2.3], [1.3, 0.08, -1.2, 0.93], [0.08, 1.45, -1.85, 1.6], [0.08, 1.45, -0.55, 1.6], [0.04, 1.35, -1.2, 1.6], [1.2, 0.04, -1.2, 1.6]]) mk(box(w, h, 0.06), toon({ color: '#d8d2c6' }), x, y, -2.97);
const curtains = []; for (const sx of [-1] .concat([1])) { const g = new THREE.Group(); g.position.set(-1.2 + sx * 0.78, 2.32, -2.9); world.add(g); mk(box(0.4, 1.9, 0.06), toon({ color: '#5a2f55' }), -sx * 0.0, -0.95, 0, g); for (let i = 0; i < 3; i++) mk(box(0.025, 1.9, 0.08), toon({ color: '#3d1e3a' }), -0.12 + i * 0.12, -0.95, 0.02, g); curtains.push(g); }
// moonlight patch on the floor (cross-bar shadows)
const moonC = (() => { const [c, x] = cvs(128, 160); x.fillStyle = 'rgba(160,190,255,.0)'; x.fillRect(0, 0, 128, 160); x.fillStyle = 'rgba(150,185,255,.9)'; x.fillRect(4, 4, 58, 74); x.fillRect(66, 4, 58, 74); x.fillRect(4, 82, 58, 74); x.fillRect(66, 82, 58, 74); return c; })();
const moonPatch = skipND(new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.75), new THREE.MeshBasicMaterial({ map: P.tex(moonC), transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); moonPatch.rotation.x = -Math.PI / 2; moonPatch.rotation.z = 0.15; moonPatch.position.set(-1.0, 0.016, -1.2); world.add(moonPatch);
// ---------- wall pictures: mother's photo, calendar, poster ----------
const photoC = (() => { const [c, x] = cvs(320, 400); const gr = x.createLinearGradient(0, 0, 0, 400); gr.addColorStop(0, '#e9d3a8'); gr.addColorStop(1, '#b98f62'); x.fillStyle = gr; x.fillRect(0, 0, 320, 400);
  x.fillStyle = '#6e3f7c'; x.beginPath(); x.moveTo(40, 400); x.quadraticCurveTo(60, 270, 160, 262); x.quadraticCurveTo(260, 270, 280, 400); x.fill();
  x.fillStyle = '#1d1a22'; x.beginPath(); x.arc(160, 62, 38, 0, 7); x.fill(); x.beginPath(); x.ellipse(160, 150, 84, 94, 0, 0, 7); x.fill();
  x.fillStyle = '#efe0cf'; x.beginPath(); x.ellipse(160, 186, 68, 80, 0, 0, 7); x.fill(); x.fillStyle = '#1d1a22'; x.beginPath(); x.ellipse(160, 124, 74, 30, 0, Math.PI, 0); x.fill();
  x.strokeStyle = '#1d1a22'; x.lineWidth = 8; x.beginPath(); x.moveTo(160, 94); x.lineTo(160, 112); x.stroke();
  x.fillStyle = '#2a1a1a'; for (const ex of [134, 186]) { x.beginPath(); x.ellipse(ex, 176, 7, 10, 0, 0, 7); x.fill(); }
  x.strokeStyle = '#8a3a3a'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(132, 222); x.quadraticCurveTo(160, 244, 188, 222); x.stroke();
  x.fillStyle = 'rgba(230,140,120,.35)'; for (const ex of [114, 206]) { x.beginPath(); x.ellipse(ex, 206, 14, 9, 0, 0, 7); x.fill(); }
  return c; })();
const photoG = new THREE.Group(); photoG.position.set(0.28, 1.3, -2.985); world.add(photoG);
mk(box(0.5, 0.62, 0.04), toon({ color: '#c9a45a' }), 0, 0, 0, photoG); const photoPl = skipND(mk(new THREE.PlaneGeometry(0.4, 0.5), new THREE.MeshBasicMaterial({ map: P.tex(photoC), color: '#cfc4b4', fog: true }), 0, 0, 0.025, photoG));
const rib = mk(box(0.1, 0.1, 0.05), toon({ color: '#0e0c12' }), -0.21, 0.27, 0.02, photoG); rib.rotation.z = Math.PI / 4;
const calMats = {}; const calTex = (n) => { if (calMats[n]) return calMats[n]; const [c, x] = cvs(300, 360); x.fillStyle = '#f2efe6'; x.fillRect(0, 0, 300, 360); x.fillStyle = '#b8282b'; x.fillRect(0, 0, 300, 62); x.fillStyle = '#fff'; x.font = '900 34px Arial'; x.textAlign = 'center'; x.fillText('KALENDER', 150, 44);
  x.font = '700 22px Arial'; x.fillStyle = '#222'; for (let d = 0; d < 28; d++) { const cx = 30 + (d % 7) * 40, cy = 96 + Math.floor(d / 7) * 56; x.fillText(String(d + 1), cx, cy);
    const done = d < 13 + Math.floor(n); const part = d === 13 + Math.floor(n) ? n % 1 : 0; if (done || part > 0) { x.strokeStyle = '#c4161c'; x.lineWidth = 5; x.lineCap = 'round'; const k = done ? 1 : part; x.beginPath(); x.moveTo(cx - 15, cy - 24); x.lineTo(cx - 15 + 30 * Math.min(1, k * 2), cy - 24 + 30 * Math.min(1, k * 2)); x.stroke(); if (k > 0.5) { x.beginPath(); x.moveTo(cx + 15, cy - 24); x.lineTo(cx + 15 - 30 * (k - 0.5) * 2, cy - 24 + 30 * (k - 0.5) * 2); x.stroke(); } } }
  return (calMats[n] = P.tex(c)); };
const calPl = skipND(mk(new THREE.PlaneGeometry(0.46, 0.55), new THREE.MeshBasicMaterial({ map: calTex(0), fog: true }), 1.5, 1.7, -2.96)); 
mk(box(0.5, 0.6, 0.03), toon({ color: '#2a2230' }), 1.5, 1.7, -2.99);
const posC = (() => { const [c, x] = cvs(200, 280); x.fillStyle = '#243a6a'; x.fillRect(0, 0, 200, 280); x.fillStyle = '#f0c94a'; x.beginPath(); x.arc(100, 110, 44, 0, 7); x.fill(); x.fillStyle = '#e8574a'; x.beginPath(); x.moveTo(0, 280); x.lineTo(70, 170); x.lineTo(120, 240); x.lineTo(160, 190); x.lineTo(200, 280); x.fill(); return c; })();
const posPl = skipND(mk(new THREE.PlaneGeometry(0.7, 0.98), new THREE.MeshBasicMaterial({ map: P.tex(posC), fog: true }), 2.59, 1.7, 2.3)); posPl.rotation.y = -Math.PI / 2;
// ---------- clock (03:00 in red LED), lamp, phone ----------
const clockTex = [0, 1].map((k) => { const [c, x] = cvs(256, 128); x.fillStyle = '#1a0507'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#ff2a2a'; x.font = '900 96px "Courier New", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#ff0000'; x.shadowBlur = 18; x.fillText(k ? '03 00' : '03:00', 128, 70); return P.tex(c); });
const clockG = new THREE.Group(); clockG.position.set(0.16, 0.56, -2.55); world.add(clockG);
mk(box(0.24, 0.12, 0.08), toon({ color: '#1b1a20' }), 0, 0.06, 0, clockG, { cast: true }); const clockPl = skipND(mk(new THREE.PlaneGeometry(0.21, 0.1), new THREE.MeshBasicMaterial({ map: clockTex[0], fog: false }), 0, 0.06, 0.042, clockG));
const clockGlow = skipND(new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.36), new THREE.MeshBasicMaterial({ map: P.tex(P.radial('255,40,40', 0.8)), transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); clockGlow.position.set(0, 0.07, 0.08); clockG.add(clockGlow);
const lampG = new THREE.Group(); lampG.position.set(0.43, 0.56, -2.74); world.add(lampG);
mk(new THREE.CylinderGeometry(0.07, 0.09, 0.05, 12), toon({ color: '#2a2230' }), 0, 0.025, 0, lampG); mk(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8), brass, 0, 0.15, 0, lampG);
const shadeM = new THREE.MeshBasicMaterial({ color: '#ffb866', side: THREE.DoubleSide, fog: false }); const shade = skipND(mk(new THREE.CylinderGeometry(0.1, 0.17, 0.2, 14, 1, true), shadeM, 0, 0.32, 0, lampG));
const lampHalo = skipND(new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshBasicMaterial({ map: P.tex(P.radial('255,170,80', 0.9)), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); lampHalo.position.set(0, 0.34, 0.2); lampG.add(lampHalo);
const lampLight = new THREE.PointLight('#ffb060', 0, 9, 1.5); lampLight.position.set(0.5, 1.15, -2.0); world.add(lampLight);
const phoneCache = {}; const SMS = 'Jangan percaya suara di luar. Ingat, kamu sedang sendirian di rumah.'.split(' ');
const phoneTex = (key) => { if (phoneCache[key]) return phoneCache[key]; const [c, x] = cvs(340, 700); const r = (px, py, w, h, rr) => { x.beginPath(); x.roundRect(px, py, w, h, rr); };
  x.fillStyle = key === 'off' ? '#05060a' : '#0b1020'; x.fillRect(0, 0, 340, 700); if (key !== 'off') {
    x.fillStyle = '#cdd6f0'; x.font = '700 22px Arial'; x.textAlign = 'left'; x.fillText('03:00', 24, 38); x.textAlign = 'right'; x.fillText('4G', 316, 38);
    if (key.startsWith('ring')) { x.textAlign = 'center'; x.fillStyle = '#8fa0c8'; x.font = '600 26px Arial'; x.fillText('Panggilan masuk', 170, 190); x.fillStyle = '#ffffff'; x.font = '900 40px Arial'; x.fillText('Nomor Tak Dikenal', 170, 250); x.fillStyle = '#ff6b6b'; x.font = '700 24px Arial'; x.fillText('? ? ?', 170, 300);
      x.fillStyle = key === 'ring1' ? '#3adf7a' : '#27a85a'; x.beginPath(); x.arc(250, 600, key === 'ring1' ? 52 : 46, 0, 7); x.fill(); x.fillStyle = '#e5484d'; x.beginPath(); x.arc(90, 600, 46, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '900 40px Arial'; x.fillText('✆', 250, 614); x.fillText('✕', 90, 612);
      x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 6; for (const rr of [90, 130]) { x.beginPath(); x.arc(170, 420, rr * (key === 'ring1' ? 1.1 : 1), 0, 7); x.stroke(); } x.fillStyle = '#2a3252'; x.beginPath(); x.arc(170, 420, 60, 0, 7); x.fill(); x.fillStyle = '#9aa8d4'; x.font = '900 64px Arial'; x.fillText('?', 170, 444);
    } else { const n = key === 'banner' ? 0 : +key.slice(3);
      x.fillStyle = '#1a2240'; r(16, 70, 308, 70, 18); x.fill(); x.fillStyle = '#7f8fbd'; x.font = '700 20px Arial'; x.textAlign = 'left'; x.fillText('Pesan baru', 36, 98); x.fillStyle = '#fff'; x.font = '900 28px Arial'; x.fillText('Nomor Tak Dikenal', 36, 128);
      if (n > 0 || key !== 'banner') { x.fillStyle = '#1c2a52'; r(20, 190, 300, 300, 26); x.fill(); x.fillStyle = '#e8efff'; x.font = '800 36px Arial'; let line = '', y = 250; const words = SMS.slice(0, n); for (const w of words) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > 260) { x.fillText(line, 40, y); y += 46; line = w; } else line = t; } if (line) x.fillText(line, 40, y); }
    } }
  return (phoneCache[key] = P.tex(c)); };
const phoneG = new THREE.Group(); phoneG.position.set(0.3, 0.6, -2.47); phoneG.rotation.x = -0.95; world.add(phoneG);
mk(box(0.078, 0.158, 0.012), toon({ color: '#15151c' }), 0, 0, 0, phoneG, { cast: true });
const phoneScr = skipND(mk(new THREE.PlaneGeometry(0.07, 0.144), new THREE.MeshBasicMaterial({ map: phoneTex('off'), fog: false }), 0, 0, 0.0075, phoneG));
const phoneGlow = skipND(new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.7), new THREE.MeshBasicMaterial({ map: P.tex(P.radial('140,190,255', 0.8)), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); phoneGlow.position.set(0, 0.02, 0.05); phoneG.add(phoneGlow);
const phoneLight = new THREE.PointLight('#8fbfff', 0, 6, 1.6); phoneLight.position.set(0.3, 0.8, -2.2); world.add(phoneLight);
// ---------- dust motes ----------
const DN = 110, dust = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 5, 4), new THREE.MeshBasicMaterial({ color: '#cfd8ff', transparent: true, opacity: 0.55, fog: false }), DN); dust.userData.ndSkip = true; dust.frustumCulled = false; scene.add(dust);
const DD = Array.from({ length: DN }, () => ({ x: -2.4 + R_() * 4.8, y: 0.2 + R_() * 2.3, z: -2.8 + R_() * 5.8, p: R_() * 6.28, s: 0.3 + R_() * 0.7 })); const dm = new THREE.Object3D();
// ---------- the void inside the head (far below the room) ----------
const voidG = new THREE.Group(); voidG.position.set(0, 300, 0); scene.add(voidG);
mk(box(80, 0.2, 80), toon({ color: '#0a0a10' }), 0, -0.1, 0, voidG); const vdoor = makeDoor(voidG, true); vdoor.g.position.set(0, 0, 0); vdoor.g.rotation.y = Math.PI / 2;
const voidDots = (() => { const g = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 5, 4), new THREE.MeshBasicMaterial({ color: '#aab8ff', fog: false }), 80); g.userData.ndSkip = true; g.frustumCulled = false; voidG.add(g); return g; })();
const tmpO = new THREE.Object3D();
const WORLD = {
  light(L) { clockPl.visible = true; },
  state(S, f, L) {
    const D = S.door || {}, dk = (d, k) => { d.hinge.rotation.y = (k.rot || 0); d.knob.scale.setScalar(Math.max(0.0001, k.knob ?? 1)); d.slit.material.opacity = (k.slit || 0) * 0.95; d.spill.material.opacity = (k.slit || 0) * 0.55; d.fm.opacity = (k.feet || 0); d.feet.forEach((ft, i) => { ft.position.z = (i ? -0.66 : -1.18) + (k.sway || 0) * 0.02 * (i ? 1 : -1); }); d.light.intensity = (k.slit || 0) * (k.lightI ?? 4); d.light.color.set(k.col || '#ffd0a0'); };
    dk(door, D); vdoor.g.visible = voidG.visible = !!S.voidOn; if (S.voidOn) dk(vdoor, S.vdoor || {});
    world.visible = !S.voidOn;
    const Lm = S.lamp ?? 1; lampLight.intensity = 3.0 * Lm * (S.lampFlick ?? 1); shadeM.color.set('#ffb866').multiplyScalar(0.15 + 0.85 * Lm * (S.lampFlick ?? 1)); lampHalo.material.opacity = 0.5 * Lm * (S.lampFlick ?? 1);
    clockPl.material.map = clockTex[S.clockBlink ? 1 : 0]; clockGlow.material.opacity = 0.2 * (S.clockOn ?? 1); clockPl.visible = (S.clockOn ?? 1) > 0.05;
    const ph = S.phone || {}; phoneScr.material.map = phoneTex(ph.screen || 'off'); phoneGlow.material.opacity = (ph.k || 0) * 0.22; phoneLight.intensity = (ph.k || 0) * 1.3;
    phoneG.position.set(0.3 + (ph.shake || 0) * 0.004 * Math.sin(f * 2.3), 0.6, -2.47 + (ph.shake || 0) * 0.003 * Math.cos(f * 2.9)); phoneG.rotation.z = (ph.shake || 0) * 0.04 * Math.sin(f * 2.6);
    calPl.material.map = calTex(S.cal ?? 0); moonPatch.material.opacity = 0.2 * (S.moon ?? 1);
    const bh = S.blanketH ?? 0.18; blanket.scale.set(S.blanketX ?? 1, bh, 1); blanket.position.x = 0.55;
    photoPl.material.color.set('#cfc4b4').multiplyScalar(1 + (S.photoGlow || 0) * 0.35);
    const vk = S.vdots || 0; if (S.voidOn) { for (let i = 0; i < 80; i++) { const a = i * 2.399, r = 2 + (i % 9) * 0.9; tmpO.position.set(Math.cos(a) * r, 0.6 + ((i * 37) % 90) / 40 + 0.3 * Math.sin(f * 0.03 + i), Math.sin(a) * r - 3); tmpO.scale.setScalar(1 + vk * (i % 3)); tmpO.updateMatrix(); voidDots.setMatrixAt(i, tmpO.matrix); } voidDots.instanceMatrix.needsUpdate = true; }
  },
  frame(f, cam, L) {
    for (const h of [lampHalo, clockGlow, phoneGlow]) h.quaternion.copy(cam.quaternion);
    curtains.forEach((c, i) => { c.rotation.z = 0.025 * Math.sin(f * 0.035 + i * 2); });
    for (let i = 0; i < DN; i++) { const d = DD[i]; dm.position.set(d.x + 0.12 * Math.sin(f * 0.01 * d.s + d.p), d.y + 0.08 * Math.sin(f * 0.013 * d.s + d.p * 2) - (f * 0.0007 * d.s) % 0.0, d.z + 0.1 * Math.cos(f * 0.011 * d.s + d.p)); dm.scale.setScalar(0.7 + 0.5 * Math.sin(d.p + f * 0.05)); dm.updateMatrix(); dust.setMatrixAt(i, dm.matrix); }
    dust.instanceMatrix.needsUpdate = true; dust.visible = !voidG.visible;
  },
};

// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25; // canvas px, card height in metres (design 600x1000 -> 2.25 m)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
const cardG = { keyDir: { value: new THREE.Vector3(0.2, 0.9, 0.4) }, keyCol: { value: new THREE.Color(0.3, 0.3, 0.3) }, amb: { value: new THREE.Color(0.8, 0.8, 0.8) }, rimCol: { value: new THREE.Color(0.3, 0.4, 0.6) }, bounceCol: { value: new THREE.Color(0.1, 0.2, 0.3) }, volK: { value: 2.4 } };
// A card is flat art, but it is LIT: a fake bulging normal (round in the middle, leaning out at the sides) catches the scene light,
// a rim light traces the edge that faces the light, and the feet are darkened a little. That is what makes 2D art sit inside 3D light.
function makeCardMat(tex) {
  return new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), map: { value: tex }, tint: { value: new THREE.Color('#ffffff') }, alpha: { value: 1 }, texel: { value: new THREE.Vector2(1 / CW, 1 / CH) }, ...cardG },
    fog: true, transparent: true, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv;
      #include <fog_pars_vertex>
      void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 tint, keyDir, keyCol, amb, rimCol, bounceCol; uniform vec2 texel; uniform float alpha, volK; varying vec2 vUv;
      #include <fog_pars_fragment>
      float A(vec2 uv, float b){ return texture2D(map, uv, b).a; }
      void main(){
        vec4 t = texture2D(map, vUv); if (t.a < .02) discard;
        // INFLATED normal: the blurred alpha is a puffy height field, so heads read as spheres, bodies as pillows, limbs as tubes
        vec2 g = vec2(0.);
        for (int i = 0; i < 3; i++) {
          float b = 3.2 + float(i)*1.7; vec2 o = texel * pow(2., b) * .75; float w = 1. - float(i)*.22;
          g += w * vec2(A(vUv + vec2(o.x, 0.), b) - A(vUv - vec2(o.x, 0.), b), A(vUv + vec2(0., o.y), b) - A(vUv - vec2(0., o.y), b));
        }
        vec3 n = normalize(vec3(-g*volK, 1.));
        n = normalize(n + vec3((vUv.x-.5)*.35, (vUv.y-.5)*.12, 0.));   // gentle global roundness
        vec3 L = normalize(keyDir);
        float wrap = clamp(dot(n, L)*.5 + .5, 0., 1.); wrap = wrap*wrap*(3. - 2.*wrap);
        vec3 shade = mix(amb*.52*vec3(.86,.93,1.1), amb + keyCol, wrap);          // cool shadow side, warm key side
        shade += bounceCol*max(-n.y, 0.)*.35;                                       // light bounced up from the world below
        float lum = dot(t.rgb, vec3(.299,.587,.114));
        float spec = pow(max(dot(n, normalize(L + vec3(0.,0.,1.))), 0.), 38.) * .5 * smoothstep(.35, .9, lum);   // glossy highlight on pale/painted parts only
        float fres = pow(1. - clamp(n.z, 0., 1.), 2.2);
        float side = max(dot(normalize(n.xy + vec2(1e-4)), normalize(L.xy + vec2(1e-4))), 0.);
        vec3 rim = rimCol * fres * (.35 + .9*side);
        vec3 c = t.rgb*shade*tint + (rim + keyCol*spec) * smoothstep(0., .3, t.a);
        c *= mix(.78, 1., smoothstep(.0, .1, vUv.y));
        gl_FragColor = vec4(c, t.a*alpha);
      #include <fog_fragment>
      }` });
}
class Card {
  constructor(scale = 1) {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = makeCardMat(this.t);
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const rtSub = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 }, aoK: { value: 0.55 }, aoR: { value: 26 * SC }, aces: { value: 0.55 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash, aoK, aoR, aces; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;            // character cards: never outlined by the world ink
      if (card) ds = 1e4;                        // sky
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));                           // depth jump, near side only
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9); // crease
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  float aoAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); float d = c.a; if (d <= 0.) return 0.;
    float occ = 0.;
    for (int i=0;i<12;i++){ float fi = float(i); float a = fi*2.39996; float rr = (.25 + fract(fi*.618))*r*clamp(6./d, .5, 2.2);
      float ds = texture2D(nd, uv + vec2(cos(a), sin(a))*rr/res).a; if (ds <= 0.) continue;
      float dz = d - ds;   // > 0: the neighbour is closer to the camera than this pixel, so it shades it
      occ += smoothstep(.03, .25, dz) * (1. - smoothstep(.8, 2.6, dz)); }
    return occ/12.; }
  vec3 acesF(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    c *= 1. - aoK*aoAt(vUv, aoR);
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.008,.014,.03), e*.6);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift; c = mix(clamp(c,0.,1.), acesF(c*1.12), aces); c = clamp(c, 0., 1.); c = mix(c, c*c*(3.-2.*c), .26);
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 }, bloomR: { value: 20 * SC } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near, bloomR; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
  void main(){
    float c0 = coc(vUv); vec3 col;
    if (cinf < .5 || c0 < .6 * (cinf/max(cinf,1.))) { col = texture2D(src, vUv).rgb; }
    else {
      vec3 acc = vec3(0.); float wsum = 0.;
      for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
        vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
        float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
        acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
      col = acc/max(wsum,1e-3);
    }
    // bloom: soft halo around bright things (lamp, glow creatures, sunlit surface)
    vec3 bl = vec3(0.);
    for (int i=0;i<24;i++){ float fi = float(i); float r = sqrt((fi+.5)/24.); float a = fi*2.39996 + 1.3;
      vec3 s = texture2D(src, vUv + vec2(cos(a), sin(a))*r*bloomR*(1.+fi*.12)/res).rgb; bl += max(s - vec3(.62), 0.); }
    col += bl/24.*1.15;
    gl_FragColor = vec4(col, 1.); }` }));
// final copy with sRGB handled by the renderer output (we render to screen with linear->sRGB in the shader chunk)
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();

// ---------- rain (camera-attached streaks; on when the light preset has rain > 0) ----------
const RAIN_N = 190, rainGeo = new THREE.BufferGeometry(), rainPos = new Float32Array(RAIN_N * 6 * 3);
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainMat = new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.3, depthWrite: false, depthTest: false, fog: false, side: THREE.DoubleSide });
const rainMesh = new THREE.Mesh(rainGeo, rainMat); rainMesh.frustumCulled = false; rainMesh.renderOrder = 999; rainMesh.visible = false;
rainMesh.userData.ndSkip = true; camera.add(rainMesh); scene.add(camera);
const rr = rng_(5), RAIN = Array.from({ length: RAIN_N }, () => ({ x: rr(), y: rr(), z: 1.2 + rr() * 5.5, sp: 0.8 + rr() * 0.6, ln: 0.35 + rr() * 0.5 }));
function rainFrame(f, k) {
  rainMesh.visible = k > 0; if (!k) return; rainMat.opacity = 0.3 * Math.min(1, k);
  let o = 0;
  for (const d of RAIN) {
    const hw = d.z * Math.tan(rx(20)) * 0.5625 * 1.15, hh = d.z * Math.tan(rx(20)) * 1.15;
    const x = (d.x * 2 - 1) * hw, y = (((d.y - f * 0.045 * d.sp) % 1 + 1) % 1 * 2 - 1) * hh, w = 0.0016 * d.z, l = d.ln, sl = 0.06 * l;
    const v = [[x, y, -d.z], [x + w, y, -d.z], [x + sl, y - l, -d.z], [x + w, y, -d.z], [x + w + sl, y - l, -d.z], [x + sl, y - l, -d.z]];
    for (const p of v) { rainPos[o++] = p[0]; rainPos[o++] = p[1]; rainPos[o++] = p[2]; }
  }
  rainGeo.attributes.position.needsUpdate = true;
}
function rng_(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function applyLight(L, f) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.bot.value.set(L.skyBot || L.skyHor); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
  if (WORLD.light) WORLD.light(L);
}
function placeSun(L, focus) {
  // sun direction from azimuth/elevation in world space
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

// ---------- true 3D characters (story.chars3dAt(f) -> [{id, spec, ...state}]) ----------
const chars = new Map(), charCtx = { toon: (c) => toon({ color: c }), grad, drawFace: T.faceDraw };
const chars3dAt = ST.chars3dAt || (() => []);
function drawChars(list, f) {
  for (const c of chars.values()) c.group.visible = false;
  for (const a of list) {
    let c = chars.get(a.id); if (!c) { c = makeChar(charCtx, a.spec); scene.add(c.group); chars.set(a.id, c); }
    c.group.visible = true; c.apply({ ...a, f });
  }
}
function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.uniforms.tint.value.set(a.tint || '#ffffff'); c.mat.uniforms.alpha.value = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false && a.y < DECK + 0.5) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? DECK) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
  });
}


const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

function renderOne(f) {
  const S = shotAt(Math.round(f)), L = lightFor(S, f), C = camAt(f);
  blitU.maskR.value = C.mask || 0;   // camAt may return mask: 0.42 = binocular/porthole circle (radius in screen-height units)
  applyLight(L, f);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f); if (WORLD.state) WORLD.state(W_, f, L);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  { // light for the 2D cards: key = sun, ambient = sky, rim = sky/fog colour (per light preset, overridable with L.rim/L.rimK)
    const sd = skyU.sunDir.value.clone().transformDirection(camera.matrixWorldInverse); cardG.keyDir.value.copy(sd);
    const amb = 0.7 + 0.2 * Math.min(1, L.hemi); cardG.amb.value.setRGB(amb, amb, amb).lerp(new THREE.Color(L.sky), 0.18);
    cardG.keyCol.value.set(L.sun).multiplyScalar(0.12 + 0.12 * Math.min(2, L.sunI));
    cardG.rimCol.value.set(L.rim || L.sky).multiplyScalar(L.rimK ?? 0.6);
    cardG.bounceCol.value.set(L.ground).multiplyScalar(0.9); cardG.volK.value = L.vol ?? 2.4;
  }
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  drawChars(chars3dAt(f), f);
  rainFrame(f, L.rain || 0);
  if (WORLD.frame) WORLD.frame(f, camera, L);
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  // pass A: colour
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  // pass B: normal + depth
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  const rv_ = rainMesh.visible; rainMesh.visible = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false); rainMesh.visible = rv_;
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  // ink + grade
  const D = dofAt(f);
  inkU.px.value = 2.0 * SC; inkU.aoK.value = L.ao ?? 0.55; inkU.aces.value = L.aces ?? 0.55; inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  // lens
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf * SC; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(rtSub); renderer.render(dofScene, fsCam);
  return true;
}
// motion blur: render MB sub-frames spread over half a frame of time and average them (MB=1 = off). Also gives smoother edges.
const MBN = Math.max(1, Math.round(window.MB || 1)), SHUT = 0.55;
const rtAcc = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsVert = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const accU = { src: { value: rtSub.texture }, w: { value: 1 } };
const accScene = fs(new THREE.ShaderMaterial({ uniforms: accU, vertexShader: fsVert, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false,
  fragmentShader: `uniform sampler2D src; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(src, vUv).rgb*w, 1.); }` }));
const blitU = { src: { value: rtSub.texture }, maskR: { value: 0 }, aspect: { value: W / H } };
const blitMat = new THREE.ShaderMaterial({ uniforms: blitU, vertexShader: fsVert, toneMapped: false,
  fragmentShader: `uniform sampler2D src; uniform float maskR, aspect; varying vec2 vUv; float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec3 c = texture2D(src, vUv).rgb;
      if (maskR > 0.) { float r = length((vUv - .5)*vec2(aspect, 1.)); float m = smoothstep(maskR, maskR - .006, r); float rim = smoothstep(maskR - .035, maskR - .006, r); c = c*m*(1. - rim*.6); }   // framing device: binocular / porthole circle
      vec4 o = linearToOutputTexel(vec4(c, 1.)); o.rgb += (hash(gl_FragCoord.xy) - .5) / 255.; gl_FragColor = o; }` });
const blitScene = fs(blitMat);
window.renderFrame = (f) => {
  if (MBN === 1) { renderOne(f); blitU.src.value = rtSub.texture; renderer.setRenderTarget(null); renderer.render(blitScene, fsCam); return true; }
  renderer.setRenderTarget(rtAcc); renderer.setClearColor(0x000000, 1); renderer.clear();
  for (let i = 0; i < MBN; i++) {
    renderOne(f + ((i + 0.5) / MBN - 0.5) * SHUT);
    accU.w.value = 1 / MBN; renderer.autoClear = false; renderer.setRenderTarget(rtAcc); renderer.render(accScene, fsCam); renderer.autoClear = true;
  }
  blitU.src.value = rtAcc.texture; renderer.setRenderTarget(null); renderer.render(blitScene, fsCam); return true;
};
window.TOTAL = TOTAL;
window.ready = true;

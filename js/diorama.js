// Patron 3D: a kit of glossy toy shops, plus the hero diorama.
// The hero is two canvases: a blurred street and clouds behind the headline, and the shop and coin in front.
// Procedural three.js only (no downloaded models). The same kit renders the stills used further down the page.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const C = {
  gold: '#f2bb3f', goldDeep: '#c38a1d', slab: '#efe3d2', curb: '#e3d3bd', pot: '#dc7a50', leaf: '#5f9e5b',
  ink: '#1c2633', cream: '#fffaf0', cloud: '#fdfdfb',
};

export const PALETTES = {
  patron: { wall: '#fff1df', trim: '#2f6e6f', awnA: '#e4553f', awnB: '#fff6ea', text: '#fffaf0' },
  rosas: { wall: '#ffe6d3', trim: '#c8553d', awnA: '#f2bb3f', awnB: '#fff6ea', text: '#fff6ea' },
  fade: { wall: '#e6eef8', trim: '#2d4f7c', awnA: '#2d4f7c', awnB: '#fff6ea', text: '#fff6ea' },
  nonna: { wall: '#fff4dc', trim: '#3f7d4a', awnA: '#e4553f', awnB: '#fff6ea', text: '#fff6ea' },
  iron: { wall: '#ece8f1', trim: '#3c3a4a', awnA: '#7d6bb0', awnB: '#f3efe9', text: '#f3efe9' },
  kettle: { wall: '#f3e7da', trim: '#6b4a35', awnA: '#c98a5a', awnB: '#fff6ea', text: '#fff6ea' },
  owl: { wall: '#fdeee8', trim: '#b2575f', awnA: '#f0a6a0', awnB: '#fff6ea', text: '#fff6ea' },
  pho: { wall: '#fff6e0', trim: '#b4483a', awnA: '#f2bb3f', awnB: '#b4483a', text: '#fff6ea' },
  spoke: { wall: '#eef5ee', trim: '#2f6e6f', awnA: '#f2bb3f', awnB: '#fff6ea', text: '#fff6ea' },
  bloom: { wall: '#fdeef2', trim: '#4f8a4b', awnA: '#e98aa6', awnB: '#fff6ea', text: '#fff6ea' },
  dogear: { wall: '#f4efe4', trim: '#283e63', awnA: '#d9a23b', awnB: '#fff6ea', text: '#fff6ea' },
  suds: { wall: '#eaf4fb', trim: '#3a83b8', awnA: '#7cc3e8', awnB: '#fff6ea', text: '#fff6ea' },
  mango: { wall: '#fff0e2', trim: '#d0613a', awnA: '#f39a4a', awnB: '#fde3d0', text: '#fff6ea' },
  sunny: { wall: '#fff6e4', trim: '#1f3a5c', awnA: '#f2bb3f', awnB: '#fff6ea', text: '#fff6ea' },
};

// ---------- renderer, light, materials ----------
export function createRenderer(canvas, { small = false, shadows = true, dpr } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: false, powerPreference: 'high-performance' });
  r.setClearColor(0x000000, 0);
  r.setPixelRatio(dpr ?? Math.min(devicePixelRatio, small ? 1.75 : 2));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NeutralToneMapping;
  r.toneMappingExposure = 1.0;
  if (shadows) { r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; }
  return r;
}

export function lightScene(scene, renderer, { shadows = true, span = 6 } = {}) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.65;
  scene.add(new THREE.HemisphereLight('#d7ebff', '#e9cfae', 0.6));
  const key = new THREE.DirectionalLight('#fff0d8', 2.4);
  key.position.set(-5.5, 9, 6.5);
  if (shadows) {
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 40 });
    key.shadow.bias = -0.0003;
    key.shadow.normalBias = 0.02;
  }
  scene.add(key);
  const rim = new THREE.DirectionalLight('#cfe3ff', 0.9);
  rim.position.set(7, 4, -5);
  scene.add(rim);
  return key;
}

export function makeKit() {
  const cache = new Map();
  const m = (color, o = {}) => {
    const k = color + JSON.stringify(o);
    if (!cache.has(k)) cache.set(k, new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.3, sheenRoughness: 0.5, sheenColor: '#ffffff', ...o }));
    return cache.get(k);
  };
  const rbox = (w, h, d, r, material, shadow = true) => {
    const rr = Math.max(0.005, Math.min(r, Math.min(w, h, d) / 2 - 0.004));
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 6, rr), material);
    mesh.castShadow = mesh.receiveShadow = shadow;
    return mesh;
  };
  const glowTex = windowTexture();
  return {
    m, rbox,
    gold: new THREE.MeshPhysicalMaterial({ color: C.gold, metalness: 1, roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.1 }),
    glow: new THREE.MeshStandardMaterial({ map: glowTex, emissive: '#ffffff', emissiveMap: glowTex, emissiveIntensity: 0.95, roughness: 0.9 }),
    bulb: new THREE.MeshStandardMaterial({ color: '#fff1c4', emissive: '#ffd88a', emissiveIntensity: 1.6 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.14, clearcoat: 1, envMapIntensity: 1.5 }),
  };
}

// ---------- a shop ----------
// Sits on y = 0 of its group, front face toward +z.
export function buildShop(kit, o = {}) {
  const P = { ...PALETTES.patron, ...(typeof o.palette === 'string' ? PALETTES[o.palette] : (o.palette || {})) };
  const { m, rbox } = kit;
  const W = o.w ?? 3.1, H = o.h ?? 2.5, D = o.d ?? 2.2, hero = !!o.hero, upper = o.upper ?? 0;
  const g = new THREE.Group();
  const wallM = m(P.wall, { roughness: 0.45, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const trimM = m(P.trim);
  const F = D / 2;

  const body = rbox(W, H, D, 0.3, wallM); body.position.y = H / 2; g.add(body);
  const plinth = rbox(W + 0.14, 0.3, D + 0.14, 0.14, trimM); plinth.position.y = 0.15; g.add(plinth);
  let top = H;
  if (upper) {
    const up = rbox(W - 0.16, upper + 0.1, D - 0.16, 0.26, wallM); up.position.y = H + upper / 2 - 0.05; g.add(up);
    [-1, 1].forEach((s) => {
      const x = s * W * 0.22, fy = H + upper * 0.48;
      const f = rbox(0.72, upper * 0.56, 0.12, 0.06, trimM, false); f.position.set(x, fy, (D - 0.16) / 2); g.add(f);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.54, upper * 0.56 - 0.16), kit.glow); p.position.set(x, fy, (D - 0.16) / 2 + 0.065); g.add(p);
    });
    top = H + upper;
  }
  const roof = rbox(W + 0.44, 0.44, D + 0.44, 0.21, trimM); roof.position.y = top + 0.2; g.add(roof);
  const roofTop = top + 0.42;

  // window, lit from inside
  const winW = Math.min(1.62, W * 0.52), winH = 0.92, winX = -W * 0.18, winY = 0.92;
  const win = new THREE.Group(); win.position.set(winX, winY, F); g.add(win);
  win.add(rbox(winW, winH + 0.18, 0.16, 0.07, trimM));
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(winW - 0.2, winH - 0.04), kit.glow); inside.position.z = 0.082; win.add(inside);
  if (hero) {
    const goods = ['#e4553f', '#f2bb3f', '#5f9e5b', '#3d7fb8', '#fff6ea', '#dc7a50'];
    for (let row = 0; row < 2; row++) {
      const shelf = rbox(winW - 0.24, 0.035, 0.07, 0.015, trimM, false); shelf.position.set(0, -0.3 + row * 0.38, 0.1); win.add(shelf);
      for (let i = 0; i < 6; i++) {
        const h = 0.14 + ((i * 7 + row * 3) % 4) * 0.035;
        const jar = rbox(0.15, h, 0.07, 0.035, m(goods[(i + row * 2) % goods.length], { roughness: 0.4 }), false);
        jar.position.set(-(winW - 0.5) / 2 + i * ((winW - 0.5) / 5), -0.283 + row * 0.38 + h / 2, 0.12); win.add(jar);
      }
    }
  }
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(winW - 0.18, winH - 0.02), kit.glass); glass.position.z = 0.16; win.add(glass);
  const sill = rbox(winW + 0.16, 0.1, 0.32, 0.05, trimM); sill.position.set(0, -(winH + 0.18) / 2 - 0.02, 0.1); win.add(sill);

  // door
  const dX = W * 0.316;
  const door = rbox(0.72, 1.3, 0.14, 0.07, trimM); door.position.set(dX, 0.68, F + 0.03); g.add(door);
  const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.5), kit.glow); doorGlass.position.set(dX, 1.0, F + 0.105); g.add(doorGlass);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 16), kit.gold); knob.position.set(dX + 0.24, 0.62, F + 0.13); knob.castShadow = true; g.add(knob);
  const step = rbox(0.95, 0.1, 0.36, 0.05, m(C.curb, { roughness: 0.7, clearcoat: 0.2 })); step.position.set(dX, 0.05, F + 0.22); g.add(step);
  if (hero) {
    const tex = labelTexture('OPEN', '#fffaf0', '#1c2633');
    const plaque = rbox(0.38, 0.16, 0.04, 0.03, m(C.cream), false); plaque.position.set(dX, 0.98, F + 0.13); g.add(plaque);
    const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.13), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6 }));
    pf.position.set(dX, 0.98, F + 0.153); g.add(pf);
  }

  // awning: puffy striped pillows with a scalloped edge
  const N = 9, AW = W + 0.16, AD = 0.82, SL = 0.56, aTop = H - 0.78;
  const aw = new THREE.Group(); aw.position.set(0, aTop, F + 0.02); g.add(aw);
  const sw = AW / N;
  const mA = m(P.awnA, { roughness: 0.4 }), mB = m(P.awnB, { roughness: 0.4 });
  for (let i = 0; i < N; i++) {
    const mm = i % 2 ? mB : mA;
    const st = rbox(sw + 0.004, 0.11, AD, 0.055, mm);
    st.rotation.x = SL; st.position.set(-AW / 2 + sw / 2 + i * sw, -Math.sin(SL) * AD / 2, Math.cos(SL) * AD / 2);
    aw.add(st);
    const sc = new THREE.Mesh(new THREE.CylinderGeometry(sw / 2, sw / 2, 0.11, 28, 1, false, -Math.PI / 2, Math.PI), mm);
    sc.rotation.x = Math.PI / 2; sc.position.set(st.position.x, -Math.sin(SL) * AD + 0.03, Math.cos(SL) * AD - 0.01);
    sc.castShadow = true; aw.add(sc);
  }
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, AW + 0.08, 16), trimM);
  rail.rotation.z = Math.PI / 2; rail.position.set(0, 0.03, 0.03); aw.add(rail);

  // sign in a gold frame, with bulbs on the hero
  const sW = Math.min(W * 0.74, 2.3), sY = H - 0.4;
  const frame = rbox(sW + 0.2, 0.74, 0.12, 0.06, kit.gold); frame.position.set(0, sY, F + 0.04); g.add(frame);
  const sign = rbox(sW, 0.56, 0.2, 0.1, trimM); sign.position.set(0, sY, F + 0.1); g.add(sign);
  const stex = signTexture(o.text ?? 'PATRON', P.text, P.trim);
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(sW * 0.9, 0.44), new THREE.MeshStandardMaterial({ map: stex, transparent: true, roughness: 0.5, emissive: '#ffffff', emissiveMap: stex, emissiveIntensity: 0.12 }));
  signFace.position.set(0, sY, F + 0.202); g.add(signFace);
  if (hero || o.bulbs) {
    const bg = new THREE.SphereGeometry(0.035, 12, 8);
    for (let i = 0; i < 11; i++) {
      const x = -sW / 2 + (i / 10) * sW;
      [-0.33, 0.33].forEach((dy) => { const b = new THREE.Mesh(bg, kit.bulb); b.position.set(x, sY + dy, F + 0.11); g.add(b); });
    }
  }

  let slotY = null;
  if (o.slot) {
    const slotBox = rbox(1.5, 0.22, 0.5, 0.1, m(C.ink, { roughness: 0.3 })); slotBox.position.set(0, roofTop + 0.08, 0.15); g.add(slotBox);
    const hole = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.02, 0.13), new THREE.MeshBasicMaterial({ color: '#05080c' }));
    hole.position.set(0, roofTop + 0.195, 0.15); g.add(hole);
    slotY = roofTop + 0.2;
  }
  return { group: g, signFace, roofTop, slotY, front: F, winX, winY, W, D };
}

export function makeCoin() {
  const face = coinTexture();
  const gold = new THREE.MeshPhysicalMaterial({ color: C.gold, metalness: 1, roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.1 });
  const faceMat = new THREE.MeshPhysicalMaterial({ map: face, bumpMap: face, bumpScale: 2.2, metalness: 1, roughness: 0.24, clearcoat: 0.5, color: '#ffffff' });
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.11, 72), [gold, faceMat, faceMat]);
  coin.rotation.x = Math.PI / 2; // face toward +z
  const pivot = new THREE.Group(); pivot.add(coin);
  return { pivot, coin, gold, faceMat };
}

export function makeCloud(kit, s = 1) {
  const g = new THREE.Group();
  const mat = kit.m(C.cloud, { roughness: 0.6, clearcoat: 0.2, sheen: 1, sheenColor: '#ffffff', emissive: '#eef4fb', emissiveIntensity: 0.25 });
  [[0, 0, 0, 1], [0.95, -0.2, 0.1, 0.72], [-0.9, -0.22, 0, 0.7], [0.42, 0.42, -0.05, 0.68], [-0.38, 0.34, 0.08, 0.6], [1.6, -0.38, 0, 0.45], [-1.55, -0.4, 0, 0.42]]
    .forEach(([x, y, z, r]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), mat); b.position.set(x, y, z); g.add(b); });
  g.scale.set(s, s * 0.82, s * 0.8);
  return g;
}

export const SIGNS = { patron: 'PATRON', rosas: 'ROSA’S', fade: 'FADE ROOM', nonna: 'NONNA PIA', iron: 'IRON HALL', kettle: 'KETTLE', owl: 'LITTLE OWL', pho: 'PHO CORNER', spoke: 'LUCKY SPOKE', bloom: 'BLOOM', dogear: 'DOG EAR', suds: 'SUDS', mango: 'MANGO', sunny: 'SUNNY SIDE' };

// A pasted shop gets colours from what it is, and a sign painted from its name.
const KIND_PALETTE = [
  [/diner|breakfast|pancake|waffle/i, 'sunny'],
  [/taco|mexic|burrito|taqu/i, 'rosas'], [/barber|hair|salon/i, 'fade'], [/pizz|italia|trattoria/i, 'nonna'],
  [/gym|fitness|boxing|yoga|climb/i, 'iron'], [/caf|coffee|espresso|tea/i, 'kettle'], [/bak|patisserie|donut|cake/i, 'owl'],
  [/pho|noodle|ramen|viet|thai|chinese|sushi|restaurant|deli|diner/i, 'pho'], [/bike|cycle|repair|hardware/i, 'spoke'],
  [/flor|flower|plant|garden/i, 'bloom'], [/book|record|music|stationer/i, 'dogear'], [/laund|clean/i, 'suds'], [/nail|beauty|spa/i, 'mango'],
];
export function paletteFor(name = '', kind = '') {
  for (const [re, p] of KIND_PALETTE) if (re.test(kind) || re.test(name)) return p;
  const keys = Object.keys(PALETTES).filter((k) => k !== 'patron');
  let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return keys[h % keys.length];
}
export function signFor(name = '') {
  const words = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/^THE\s+/, '').replace(/[^A-Z0-9’'&\s]/g, '').split(/\s+/).filter(Boolean);
  let out = '';
  for (const w of words) { if ((out + ' ' + w).trim().length > 13) break; out = (out + ' ' + w).trim(); }
  return out || (words[0] || 'SHOP').slice(0, 13);
}

// ---------- the little shop that appears on the preview card ----------
export function mountMiniShop(canvas) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = createRenderer(canvas, { dpr: Math.min(devicePixelRatio, 2) });
  const scene = new THREE.Scene();
  lightScene(scene, renderer, { span: 4 });
  const kit = makeKit();
  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 80);
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.28 }));
  catcher.rotation.x = -Math.PI / 2; catcher.receiveShadow = true; scene.add(catcher);
  const holder = new THREE.Group(); scene.add(holder);
  let cur = null, t = 1, raf = 0, visible = true;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const d = 12.2 / Math.min(1, camera.aspect * 0.95);
    camera.position.set(Math.sin(0.5) * d, 7.4, Math.cos(0.5) * d); camera.lookAt(0, 1.25, 0);
    camera.updateProjectionMatrix(); draw();
  }
  function draw() { renderer.render(scene, camera); }
  function loop() {
    raf = 0;
    if (t < 1) {
      t = Math.min(1, t + 1 / 50);
      const e = t === 1 ? 1 : 1 - Math.pow(2, -10 * t) * Math.cos((t * 10 - 0.75) * (2 * Math.PI / 3));
      if (cur) { cur.scale.setScalar(Math.max(0.001, e)); cur.position.y = (1 - Math.min(1, t * 1.6)) * 2.2; }
      draw();
      if (visible) raf = requestAnimationFrame(loop);
    }
  }
  function dispose(o) { o.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); }
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && t < 1 && !raf) raf = requestAnimationFrame(loop); });
  io.observe(canvas);
  new ResizeObserver(resize).observe(canvas);
  resize();
  return {
    show({ name, kind }) {
      if (cur) { holder.remove(cur); dispose(cur); }
      const p = paletteFor(name, kind);
      const form = formFor(name, kind);
      const b = buildPlace(kit, { palette: p, form, text: signFor(name),  bulbs: true, w: form === 'diner' ? 3.9 : 3.3 });
      cur = b.group; holder.add(cur);
      t = reduce ? 1 : 0;
      cur.scale.setScalar(reduce ? 1 : 0.001);
      draw();
      if (!raf) raf = requestAnimationFrame(loop);
      return p;
    },
  };
}

// ---------- the hero ----------
export function mountDiorama(canvas, opts = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 720px)').matches;
  const renderer = createRenderer(canvas, { small });
  const scene = new THREE.Scene();
  const key = lightScene(scene, renderer);
  const kit = makeKit();
  const { m, rbox } = kit;

  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 140);
  const target = new THREE.Vector3(0, 1.6, 0);

  // ---------- the shop on its slab ----------
  const world = new THREE.Group(); scene.add(world);
  const SLAB_TOP = 0.32;
  const slab = rbox(5.0, 0.32, 3.7, 0.16, m(C.slab, { roughness: 0.6, clearcoat: 0.35 })); slab.position.y = 0.16; world.add(slab);
  const curb = rbox(5.15, 0.14, 0.34, 0.07, m(C.curb, { roughness: 0.6, clearcoat: 0.3 })); curb.position.set(0, 0.07, 1.76); world.add(curb);

  const S = buildShop(kit, { hero: true, slot: true, palette: 'patron', text: 'PATRON' });
  const shop = S.group; shop.position.y = SLAB_TOP; world.add(shop);
  const SLOT_Y = SLAB_TOP + S.slotY;

  [[-1.95, 1.25], [1.75, 1.38], [-2.1, -0.7]].forEach(([x, z], i) => {
    const pot = rbox(0.44, 0.44, 0.44, 0.12, m(C.pot, { roughness: 0.45 })); pot.position.set(x, SLAB_TOP + 0.22, z); world.add(pot);
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34 - i * 0.03, 4), m(C.leaf, { roughness: 0.45, sheen: 0.6 }));
    bush.scale.set(1, 1.15, 1); bush.position.set(x, SLAB_TOP + 0.64 - i * 0.02, z); bush.castShadow = bush.receiveShadow = true; world.add(bush);
  });
  const bench = new THREE.Group(); bench.position.set(-1.0, SLAB_TOP, 1.55); world.add(bench);
  const seat = rbox(0.95, 0.1, 0.32, 0.05, m(PALETTES.patron.awnA, { roughness: 0.4 })); seat.position.y = 0.3; bench.add(seat);
  [-0.38, 0.38].forEach((x) => { const leg = rbox(0.07, 0.3, 0.26, 0.03, m(C.ink, { roughness: 0.3 })); leg.position.set(x, 0.15, 0); bench.add(leg); });
  // street lamp at the back corner
  const lamp = new THREE.Group(); lamp.position.set(2.15, SLAB_TOP, -1.25); world.add(lamp);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.6, 16), m(C.ink, { roughness: 0.3 })); pole.position.y = 1.3; pole.castShadow = true; lamp.add(pole);
  const lampHead = rbox(0.34, 0.3, 0.34, 0.12, m(C.ink, { roughness: 0.3 })); lampHead.position.y = 2.68; lamp.add(lampHead);
  const lampGlow = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), kit.bulb); lampGlow.position.y = 2.5; lamp.add(lampGlow);
  const lampBase = rbox(0.22, 0.16, 0.22, 0.06, m(C.ink, { roughness: 0.3 })); lampBase.position.y = 0.08; lamp.add(lampBase);

  // warm light through the window, pooling on the pavement
  const winLight = new THREE.PointLight('#ffb35c', 3.2, 4, 1.6);
  winLight.position.set(S.winX, SLAB_TOP + 0.95, S.front + 0.5); world.add(winLight);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), new THREE.MeshBasicMaterial({ map: poolTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(S.winX, SLAB_TOP + 0.004, S.front + 0.8); world.add(pool);

  const blob = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, opacity: 0.55 }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = -0.01; scene.add(blob);
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.2 }));
  catcher.rotation.x = -Math.PI / 2; catcher.position.y = -0.005; catcher.receiveShadow = true; scene.add(catcher);

  // ---------- the coin ----------
  const { pivot: coinPivot } = makeCoin();
  coinPivot.position.set(0, 40, 0.15); coinPivot.visible = false; scene.add(coinPivot);
  const sparkGeo = new THREE.OctahedronGeometry(0.06, 0);
  const sparks = Array.from({ length: 14 }, () => {
    const s = new THREE.Mesh(sparkGeo, new THREE.MeshStandardMaterial({ color: C.gold, emissive: C.gold, emissiveIntensity: 0.8, metalness: 0.6, roughness: 0.3, transparent: true }));
    s.visible = false; scene.add(s); return { m: s, v: new THREE.Vector3(), life: 0 };
  });

  // ---------- the street and sky behind (second canvas, blurred by CSS) ----------
  let bg = null;
  const anchors = [];
  if (opts.bgCanvas) {
    const r2 = createRenderer(opts.bgCanvas, { shadows: false, dpr: Math.min(devicePixelRatio, 1.25) });
    const s2 = new THREE.Scene();
    lightScene(s2, r2, { shadows: false });
    s2.fog = new THREE.Fog('#dfeaf6', 18, 52);
    const street = new THREE.Group(); street.scale.setScalar(0.72); street.position.set(0, -0.9, -6); s2.add(street);
    const walk = rbox(48, 0.3, 3.4, 0.14, m(C.slab, { roughness: 0.6, clearcoat: 0.35 }), false); walk.position.set(0, 0.15, -9); street.add(walk);
    const row = ['owl', 'iron', 'rosas', 'fade', 'kettle', 'nonna', 'pho', 'sunny', 'bloom'];
    const xs = [-18.4, -14, -9.4, -4.8, 0, 4.7, 9.2, 13.8, 18.4];
    const ups = [0.9, 0, 1.3, 0, 1.1, 0.8, 0, 1.2, 0];
    row.forEach((p, i) => {
      const b = buildPlace(kit, { palette: p, text: SIGNS[p], upper: ups[i], w: p === 'sunny' ? 3.9 : 3.4 + (i % 3) * 0.3 });
      b.group.position.set(xs[i], 0.3, -9.4 - (i % 2) * 0.3);
      b.group.traverse((o) => { o.castShadow = false; o.receiveShadow = false; });
      street.add(b.group);
      anchors.push({ g: b.group, y: b.roofTop * 0.72 });
    });
    const clouds = [
      [-11, 8.2, -6, 1.5], [9.5, 9.6, -10, 1.9], [-2.5, 12.2, -18, 2.2], [16, 6.4, -14, 1.6], [-19, 6.8, -16, 1.8], [4, 5.4, -22, 1.4],
    ].map(([x, y, z, s]) => { const c = makeCloud(kit, s); c.position.set(x, y, z); s2.add(c); return c; });
    bg = { renderer: r2, scene: s2, clouds };
  }

  // ---------- post ----------
  let composer = null;
  if (!small) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const ao = new GTAOPass(scene, camera, 1, 1);
    ao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.2, thickness: 1.2, scale: 1.0, samples: 12 });
    ao.blendIntensity = 0.85;
    composer.addPass(ao);
    composer.addPass(new OutputPass());
  }

  // ---------- framing: fit the shop into the band between headline and paste box ----------
  const view = { az: 0.42, el: 0.2, dist: 20 };
  const corners = [];
  [-2.6, 2.6].forEach((x) => [0, SLOT_Y + 1.15].forEach((y) => [-1.9, 1.95].forEach((z) => corners.push(new THREE.Vector3(x, y, z)))));
  const v = new THREE.Vector3();
  const S0 = new THREE.Vector3(), E0 = new THREE.Vector3();
  let arcA = 1.2;
  function placeCamera(az, el) {
    camera.position.set(target.x + Math.sin(az) * Math.cos(el) * view.dist, target.y + Math.sin(el) * view.dist, target.z + Math.cos(az) * Math.cos(el) * view.dist);
    camera.lookAt(target); camera.updateMatrixWorld();
  }
  function bbox(w, h) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    corners.forEach((c) => { v.copy(c).project(camera); const px = (v.x + 1) / 2 * w, py = (1 - v.y) / 2 * h; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); });
    return { x0, x1, y0, y1 };
  }
  const pxY = (p, h) => { v.copy(p).project(camera); return (1 - v.y) / 2 * h; };
  let band = { top: 0, bottom: 1 };
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    if (composer) composer.setSize(w, h);
    if (bg) bg.renderer.setSize(w, h, false);
    const portrait = w / h < 0.95;
    band = opts.band ? opts.band(w, h) : { top: h * 0.3, bottom: h * 0.85 };
    const availH = Math.max(140, band.bottom - band.top - 12);
    const availW = w * (portrait ? 0.92 : 0.62);
    camera.clearViewOffset();
    camera.fov = portrait ? 30 : 24; camera.aspect = w / h; camera.updateProjectionMatrix();
    for (let i = 0; i < 4; i++) {
      placeCamera(view.az, view.el);
      const b = bbox(w, h);
      view.dist *= Math.max((b.y1 - b.y0) / availH, (b.x1 - b.x0) / availW);
    }
    placeCamera(view.az, view.el);
    const b = bbox(w, h);
    const dy = (band.top + band.bottom) / 2 - (b.y0 + b.y1) / 2, dx = w / 2 - (b.x0 + b.x1) / 2;
    camera.setViewOffset(w, h, -dx, -dy + 6, w, h);
    camera.updateProjectionMatrix();
    planCoin(w, h);
  }
  // the coin is tossed in from off the right edge and must never cross the headline
  function planCoin(w, h) {
    const rpx = Math.abs(pxY(v.set(0, SLOT_Y + 0.5, 0.15), h) - pxY(v.set(0, SLOT_Y, 0.15), h));
    const clear = band.top + rpx * 1.25 + 10;
    let hover = 0.6;
    while (hover > 0.25 && pxY(v.set(0, SLOT_Y + hover, 0.15), h) < clear) hover -= 0.05;
    E0.set(0, SLOT_Y + hover, 0.15);
    const sy = SLOT_Y - 0.5, sz = 1.4;
    let sx = 2.5;
    for (; sx < 60; sx += 0.25) { v.set(sx, sy, sz).project(camera); if (v.x > 1.15) break; }
    S0.set(sx, sy, sz);
    const p = new THREE.Vector3();
    for (arcA = 2.6; arcA > 0.2; arcA -= 0.1) {
      let ok = true;
      for (let k = 0.05; k < 1; k += 0.05) { coinAt(k, p); if (pxY(p, h) < clear) { ok = false; break; } }
      if (ok) break;
    }
  }
  function coinAt(k, out) {
    const e = k * k * (1.6 - 0.6 * k);
    return out.set(THREE.MathUtils.lerp(S0.x, E0.x, e), THREE.MathUtils.lerp(S0.y, E0.y, e) + Math.sin(Math.min(1, e) * Math.PI) * arcA, THREE.MathUtils.lerp(S0.z, E0.z, e));
  }

  // ---------- interaction ----------
  const ptr = { x: 0, y: 0 }, cur = { az: view.az, el: view.el };
  addEventListener('pointermove', (e) => { ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

  // ---------- loop ----------
  const clock = new THREE.Clock();
  let running = true, intro = 0, introOn = false;
  const CYCLE = 4.6, FLY = 1.5;
  let cycleT = 2.2, landed = false, squash = 0;
  const onLand = opts.onLand || (() => {});
  const slotWorld = new THREE.Vector3();

  function popShop(t) {
    const k = Math.min(1, t);
    const e = k === 1 ? 1 : 1 - Math.pow(2, -10 * k) * Math.cos((k * 10 - 0.75) * (2 * Math.PI / 3));
    shop.scale.setScalar(Math.max(0.001, e));
  }

  function frame() {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 1 / 20);
    const time = clock.elapsedTime;

    const az = view.az + ptr.x * 0.16 + Math.sin(time * 0.15) * 0.03;
    const el = view.el - ptr.y * 0.04;
    cur.az += (az - cur.az) * 0.04; cur.el += (el - cur.el) * 0.04;
    placeCamera(cur.az, cur.el);

    if (introOn && intro < 1) { intro += dt / 1.2; popShop(intro); }

    if (!reduce && intro >= 0.6) {
      cycleT += dt;
      if (cycleT > CYCLE) { cycleT = 0; landed = false; }
      const t = cycleT;
      if (t < FLY) {
        coinAt(t / FLY, coinPivot.position);
        coinPivot.rotation.set(t * 9.5, 0.5 * (1 - t / FLY), 0);
        coinPivot.visible = true;
      } else if (t < FLY + 0.4) {
        const k = (t - FLY) / 0.4;
        const endX = FLY * 9.5, rest = Math.ceil(endX / (Math.PI * 2)) * Math.PI * 2;
        coinPivot.rotation.set(endX + (rest - endX) * Math.min(1, k * 2.5), 0, 0);
        coinPivot.position.set(0, E0.y - k * (E0.y - SLOT_Y + 0.5), 0.15);
        if (!landed && k > 0.5) { landed = true; squash = 1; burst(); slotWorld.set(0, SLOT_Y, 0.15); onLand(slotWorld.clone().project(camera)); }
      } else coinPivot.visible = false;
    }

    if (squash > 0) {
      squash = Math.max(0, squash - dt * 2.4);
      const s = Math.sin(squash * Math.PI * 2) * squash * 0.045;
      shop.scale.set(1 + s, 1 - s, 1 + s);
      S.signFace.material.emissiveIntensity = 0.12 + squash * 0.5;
    }

    sparks.forEach((p) => {
      if (p.life <= 0) { p.m.visible = false; return; }
      p.life -= dt; p.v.y -= 6 * dt;
      p.m.position.addScaledVector(p.v, dt);
      p.m.rotation.x += dt * 6; p.m.rotation.y += dt * 4;
      p.m.material.opacity = Math.min(1, p.life * 2.2);
      p.m.visible = true;
    });

    if (bg) {
      if (!reduce) bg.clouds.forEach((c, i) => { c.position.x += dt * (0.12 + i * 0.02); if (c.position.x > 26) c.position.x = -26; });
      bg.renderer.render(bg.scene, camera);
    }
    if (composer) composer.render(); else renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  function burst() {
    sparks.forEach((p, i) => {
      const a = (i / sparks.length) * Math.PI * 2;
      p.m.position.set(0, SLOT_Y + 0.05, 0.15);
      p.v.set(Math.cos(a) * (1.4 + Math.random()), 1.0 + Math.random() * 0.9, Math.sin(a) * (1 + Math.random()) * 0.6);
      p.life = 0.7 + Math.random() * 0.3;
    });
  }

  resize();
  addEventListener('resize', resize);
  new ResizeObserver(resize).observe(canvas);
  if (reduce) {
    coinPivot.position.set(0, SLOT_Y + 0.3, 0.15); coinPivot.visible = true;
    intro = 1; shop.scale.setScalar(1);
  } else shop.scale.setScalar(0.001);

  const io = new IntersectionObserver(([e]) => { const was = running; running = e.isIntersecting && !document.hidden; if (running && !was) { clock.getDelta(); frame(); } });
  io.observe(canvas);
  document.addEventListener('visibilitychange', () => { const was = running; running = !document.hidden; if (running && !was) { clock.getDelta(); frame(); } });
  frame();

  return {
    enter() { introOn = true; if (reduce) intro = 1; },
    refit: resize,
    // screen points over the far shops, flagged ok when clear of the headline and the hero shop
    bgAnchors() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const b = bbox(w, h);
      return anchors.map((a) => {
        const p = a.g.localToWorld(new THREE.Vector3(0, a.y, 0)).project(camera);
        const x = (p.x + 1) / 2 * w, y = (1 - p.y) / 2 * h;
        const ok = x > 40 && x < w - 40 && y > band.top + 80 && y < band.bottom - 40 && (x < b.x0 - 50 || x > b.x1 + 30);
        return { x, y, ok };
      });
    },
    phase: () => cycleT,
    renderer, scene, key, coinPivot, camera,
  };
}

// ---------- textures ----------
function canvasTex(c, aniso = 8) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; }
function blobTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  grd.addColorStop(0, 'rgba(40,62,92,.55)'); grd.addColorStop(0.55, 'rgba(40,62,92,.18)'); grd.addColorStop(1, 'rgba(40,62,92,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  return canvasTex(c, 1);
}
function poolTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 160;
  const g = c.getContext('2d');
  g.translate(128, 80); g.scale(1, 0.62);
  const grd = g.createRadialGradient(0, 0, 4, 0, 0, 128);
  grd.addColorStop(0, 'rgba(255,190,110,.9)'); grd.addColorStop(0.5, 'rgba(255,170,90,.35)'); grd.addColorStop(1, 'rgba(255,160,80,0)');
  g.fillStyle = grd; g.fillRect(-128, -130, 256, 260);
  return canvasTex(c, 1);
}
function windowTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const lin = g.createLinearGradient(0, 0, 0, 128); lin.addColorStop(0, '#ffe9b8'); lin.addColorStop(1, '#ffbf6a');
  g.fillStyle = lin; g.fillRect(0, 0, 128, 128);
  const rad = g.createRadialGradient(64, 50, 4, 64, 50, 80); rad.addColorStop(0, 'rgba(255,250,230,.9)'); rad.addColorStop(1, 'rgba(255,250,230,0)');
  g.fillStyle = rad; g.fillRect(0, 0, 128, 128);
  return canvasTex(c, 1);
}
export function signTexture(text, color = '#fffaf0', shade = '#173f40') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 220;
  const g = c.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = 168;
  g.font = `800 ${size}px "Bricolage Grotesque", "Arial Black", sans-serif`;
  const tw = g.measureText(text).width;
  if (tw > 940) { size = Math.floor(size * 940 / tw); g.font = `800 ${size}px "Bricolage Grotesque", "Arial Black", sans-serif`; }
  g.fillStyle = 'rgba(0,0,0,.28)'; g.fillText(text, 512 + 4, 118 + 6);
  g.fillStyle = color; g.fillText(text, 512, 118);
  return canvasTex(c);
}
function labelTexture(text, bg, fg) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let fs = 64;
  do { g.font = `800 ${fs}px "Bricolage Grotesque", "Arial Black", sans-serif`; fs -= 2; } while (g.measureText(text).width > 236 && fs > 16);
  g.fillText(text, 128, 52);
  return canvasTex(c);
}
function coinTexture() {
  const s = 512, c = document.createElement('canvas'); c.width = c.height = s;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(s * 0.4, s * 0.35, 20, s / 2, s / 2, s / 2);
  grd.addColorStop(0, '#ffe7a1'); grd.addColorStop(0.6, '#f2bb3f'); grd.addColorStop(1, '#c98f1f');
  g.fillStyle = grd; g.fillRect(0, 0, s, s);
  g.strokeStyle = '#b8811a'; g.lineWidth = 18; g.beginPath(); g.arc(s / 2, s / 2, s * 0.4, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#c38a1d'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '800 290px "Bricolage Grotesque", "Arial Black", sans-serif';
  g.fillText('P', s / 2 + 6, s / 2 + 20);
  g.fillStyle = '#ffe08a'; g.fillText('P', s / 2, s / 2 + 12);
  return canvasTex(c);
}

// ---------- other kinds of places ----------
// Same contract as buildShop: sits on y = 0, front toward +z, returns { group, roofTop, W, D, front }.

function signBoard(kit, text, P, w, h = 0.5) {
  const g = new THREE.Group();
  g.add(kit.rbox(w + 0.16, h + 0.16, 0.12, 0.06, kit.gold));
  const b = kit.rbox(w, h, 0.18, 0.08, kit.m(P.trim)); b.position.z = 0.04; g.add(b);
  const tex = signTexture(text, P.text, P.trim);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, h * 0.8), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.12 }));
  f.position.z = 0.135; g.add(f);
  return g;
}
function labelPlane(text, fg, w, h) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: labelTexture(text, null, fg), transparent: true, roughness: 0.6 }));
}

// A taco truck: box body, cab with a windscreen, a serving hatch with a striped flap, sign on the roof.
export function buildTruck(kit, o = {}) {
  const P = { ...PALETTES.patron, ...(PALETTES[o.palette] || {}) };
  const { m, rbox } = kit;
  const g = new THREE.Group();
  const wallM = m(P.wall, { roughness: 0.42, clearcoat: 0.9 }), trimM = m(P.trim), tyreM = m('#2a2f38', { roughness: 0.7, clearcoat: 0.2 });
  const L = 2.9, BH = 1.85, D = 1.8, F = D / 2, base = 0.42;
  const body = rbox(L, BH, D, 0.28, wallM); body.position.set(-0.35, base + BH / 2, 0); g.add(body);
  const skirt = rbox(L + 1.0, 0.26, D + 0.06, 0.12, trimM); skirt.position.set(0.12, base + 0.1, 0); g.add(skirt);
  const cab = rbox(1.05, 1.3, D - 0.08, 0.26, trimM); cab.position.set(1.55, base + 0.62, 0); g.add(cab);
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(D - 0.5, 0.5), kit.glow); ws.rotation.y = Math.PI / 2; ws.position.set(2.081, base + 0.95, 0); g.add(ws);
  const sideWin = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.44), kit.glow); sideWin.position.set(1.6, base + 0.95, F - 0.035); g.add(sideWin);
  [[-1.25, 1], [-1.25, -1], [1.45, 1], [1.45, -1]].forEach(([x, s]) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 40), tyreM); t.rotation.x = Math.PI / 2; t.position.set(x, 0.36, s * (F - 0.08)); t.castShadow = true; g.add(t);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.32, 24), m('#e9edf2', { metalness: 0.4 })); hub.rotation.x = Math.PI / 2; hub.position.copy(t.position); g.add(hub);
  });
  // serving hatch
  const hY = base + 1.15, hW = 1.75;
  const hatch = rbox(hW + 0.16, 0.92, 0.1, 0.05, trimM); hatch.position.set(-0.4, hY, F + 0.01); g.add(hatch);
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(hW - 0.06, 0.74), kit.glow); inside.position.set(-0.4, hY, F + 0.065); g.add(inside);
  const counter = rbox(hW + 0.3, 0.09, 0.42, 0.04, m(C.cream)); counter.position.set(-0.4, hY - 0.5, F + 0.16); g.add(counter);
  const goods = ['#e4553f', '#5f9e5b', '#f2bb3f'];
  goods.forEach((c, i) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.2, 20), m(c)); b.position.set(-0.95 + i * 0.22, hY - 0.36, F + 0.2); b.castShadow = true; g.add(b); });
  // striped flap propped open above the hatch
  const N = 7, sw = (hW + 0.3) / N, flap = new THREE.Group(); flap.position.set(-0.4, hY + 0.48, F + 0.05); flap.rotation.x = 1.05; g.add(flap);
  for (let i = 0; i < N; i++) { const st = rbox(sw + 0.004, 0.08, 0.72, 0.04, m(i % 2 ? P.awnB : P.awnA, { roughness: 0.4 })); st.position.set(-(hW + 0.3) / 2 + sw / 2 + i * sw, 0, 0.36); flap.add(st); }
  [-1, 1].forEach((s) => { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 10), m(C.ink)); rod.position.set(-0.4 + s * (hW / 2 + 0.1), hY + 0.3, F + 0.32); rod.rotation.x = 0.95; g.add(rod); });
  // roof sign
  const top = base + BH;
  const sign = signBoard(kit, o.text ?? 'TACOS', P, 2.2, 0.52); sign.position.set(-0.35, top + 0.42, 0.25); g.add(sign);
  [-0.9, 0.2].forEach((x) => { const leg = rbox(0.08, 0.3, 0.08, 0.03, trimM); leg.position.set(x, top + 0.1, 0.2); g.add(leg); });
  if (o.bulbs) {
    const bg = new THREE.SphereGeometry(0.035, 12, 8);
    for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(bg, kit.bulb); b.position.set(-0.4 - hW / 2 + (i / 11) * hW, hY + 0.52, F + 0.07); g.add(b); }
  }
  return { group: g, roofTop: top + 0.75, W: 4.2, D, front: F };
}

// A roadside diner: long and low, a ribbon of windows, a pole sign out front, open all night.
export function buildDiner(kit, o = {}) {
  const P = { ...PALETTES.patron, ...(PALETTES[o.palette] || {}) };
  const { m, rbox } = kit;
  const g = new THREE.Group();
  const W = o.w ?? 3.9, H = 1.75, D = 2.2, F = D / 2;
  const wallM = m(P.wall, { roughness: 0.45, clearcoat: 0.8 }), trimM = m(P.trim), accM = m(P.awnA, { roughness: 0.35 });
  const body = rbox(W, H, D, 0.28, wallM); body.position.y = H / 2; g.add(body);
  const plinth = rbox(W + 0.14, 0.3, D + 0.14, 0.14, trimM); plinth.position.y = 0.15; g.add(plinth);
  const band = rbox(W + 0.36, 0.5, D + 0.36, 0.2, trimM); band.position.y = H + 0.2; g.add(band);
  const stripe = rbox(W + 0.38, 0.12, D + 0.38, 0.06, accM); stripe.position.y = H + 0.02; g.add(stripe);
  // ribbon window with mullions
  const rw = W * 0.62, rx = -W * 0.16, ry = 1.0;
  const fr = rbox(rw + 0.16, 0.86, 0.14, 0.06, trimM); fr.position.set(rx, ry, F); g.add(fr);
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(rw - 0.04, 0.66), kit.glow); gl.position.set(rx, ry, F + 0.072); g.add(gl);
  for (let i = 1; i < 6; i++) { const mu = rbox(0.06, 0.66, 0.06, 0.02, trimM, false); mu.position.set(rx - rw / 2 + (i * rw) / 6, ry, F + 0.09); g.add(mu); }
  // little booth tables behind the glass
  for (let i = 0; i < 3; i++) { const t = rbox(0.42, 0.06, 0.1, 0.02, accM, false); t.position.set(rx - rw / 3 + i * (rw / 3), ry - 0.18, F + 0.08); g.add(t); }
  const sill = rbox(rw + 0.3, 0.1, 0.3, 0.05, trimM); sill.position.set(rx, ry - 0.48, F + 0.1); g.add(sill);
  // door
  const dX = W * 0.36;
  const door = rbox(0.66, 1.25, 0.14, 0.07, trimM); door.position.set(dX, 0.66, F + 0.03); g.add(door);
  const dg = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.5), kit.glow); dg.position.set(dX, 0.98, F + 0.105); g.add(dg);
  const step = rbox(0.9, 0.1, 0.36, 0.05, m(C.curb, { roughness: 0.7, clearcoat: 0.2 })); step.position.set(dX, 0.05, F + 0.22); g.add(step);
  // name on the roof band
  const tex = signTexture(o.text ?? 'DINER', P.text, P.trim);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.62, 0.38), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.15 }));
  face.position.set(0, H + 0.2, F + 0.185); g.add(face);
  // pole sign
  const px = -W / 2 + 0.75, pz = F + 0.8;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.2, 20), m(C.ink, { roughness: 0.3 })); pole.position.set(px, 1.6, pz); pole.castShadow = true; g.add(pole);
  const big = signBoard(kit, o.pole ?? 'DINER', { ...P, trim: P.awnA, text: P.trim }, 1.6, 0.42); big.position.set(px, 3.0, pz + 0.08); g.add(big);
  const sub = rbox(1.25, 0.34, 0.12, 0.06, m('#d9443b')); sub.position.set(px, 2.5, pz + 0.08); g.add(sub);
  const subTxt = labelPlane('OPEN 24 HRS', '#fff6ea', 1.1, 0.41); subTxt.position.set(px, 2.5, pz + 0.145); g.add(subTxt);
  if (o.bulbs) {
    const bg = new THREE.SphereGeometry(0.04, 12, 8);
    for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(bg, kit.bulb); b.position.set(px - 0.8 + i * 0.2, 3.33, pz + 0.12); g.add(b); }
  }
  return { group: g, roofTop: H + 0.45, W, D, front: F };
}

// Props that say what the place is.
function stripeTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const x = c.getContext('2d'); x.fillStyle = '#fff6ea'; x.fillRect(0, 0, 128, 256);
  const cols = ['#d9443b', '#2d4f7c'];
  for (let i = -4; i < 12; i++) { x.fillStyle = cols[(i + 8) % 2]; x.beginPath(); x.moveTo(0, i * 32); x.lineTo(128, i * 32 - 64); x.lineTo(128, i * 32 - 48); x.lineTo(0, i * 32 + 16); x.fill(); }
  const t = canvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export function addProps(kit, b, key) {
  const { m, rbox } = kit, g = b.group, F = b.front, W = b.W;
  const at = (o, x, y, z) => { o.position.set(x, y, z); g.add(o); return o; };
  const shadowAll = (o) => o.traverse((n) => { if (n.isMesh) n.castShadow = true; });
  if (key === 'fade') { // barber pole beside the door
    const pole = new THREE.Group();
    pole.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 32), new THREE.MeshPhysicalMaterial({ map: stripeTexture(), roughness: 0.25, clearcoat: 1 })));
    [-0.5, 0.5].forEach((y) => { const c = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), kit.gold); c.position.y = y; c.scale.y = 0.6; pole.add(c); });
    shadowAll(pole); at(pole, W / 2 - 0.05, 1.35, F + 0.2);
  }
  if (key === 'bloom') { // buckets of flowers out front
    const cols = ['#e98aa6', '#f2bb3f', '#e4553f', '#fff6ea', '#b48ad9'];
    [-1.15, -0.7, -0.25].forEach((x, i) => {
      const k = new THREE.Group();
      k.add(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.3, 24), m('#9fb4c8', { metalness: 0.3, roughness: 0.3 })));
      for (let j = 0; j < 6; j++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), m(cols[(i + j) % cols.length])); const a = j * 1.05; f.position.set(Math.cos(a) * 0.09, 0.22 + (j % 3) * 0.05, Math.sin(a) * 0.09); k.add(f); }
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 2), m(C.leaf)); leaf.position.y = 0.15; leaf.scale.y = 0.6; k.add(leaf);
      shadowAll(k); at(k, x, 0.15, F + 0.55);
    });
  }
  if (key === 'spoke') { // a bike leaning by the window
    const bike = new THREE.Group(), fm = m('#2f6e6f'), tyre = m('#2a2f38', { roughness: 0.6 });
    [-0.42, 0.42].forEach((x) => { const w = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 12, 40), tyre); w.position.x = x; bike.add(w); });
    const bar = (x1, y1, x2, y2) => { const len = Math.hypot(x2 - x1, y2 - y1); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 10), fm); c.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0); c.rotation.z = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2; bike.add(c); };
    bar(-0.42, 0, 0, 0); bar(0, 0, -0.12, 0.38); bar(-0.42, 0, -0.12, 0.38); bar(-0.12, 0.38, 0.3, 0.38); bar(0.3, 0.38, 0.42, 0); bar(0.3, 0.38, 0.34, 0.5); bar(0, 0, 0.3, 0.38);
    const seat = rbox(0.18, 0.05, 0.08, 0.02, m(C.ink)); seat.position.set(-0.14, 0.44, 0); bike.add(seat);
    shadowAll(bike); bike.rotation.y = 0.05; at(bike, -W * 0.18, 0.34, F + 0.32);
  }
  if (key === 'kettle' || key === 'owl') { // chalkboard A-frame
    const a = new THREE.Group(), wood = m('#8a5a3c', { roughness: 0.5 });
    [-0.16, 0.16].forEach((z, i) => { const p = rbox(0.5, 0.7, 0.05, 0.03, wood); p.position.set(0, 0.35, z); p.rotation.x = i ? -0.22 : 0.22; a.add(p); });
    const board = rbox(0.4, 0.5, 0.02, 0.01, m('#26302b', { roughness: 0.8, clearcoat: 0 })); board.position.set(0, 0.38, 0.19); board.rotation.x = -0.22; a.add(board);
    const txt = labelPlane(key === 'owl' ? 'FRESH' : 'COFFEE', '#fff6ea', 0.36, 0.14); txt.position.set(0, 0.42, 0.205); txt.rotation.x = -0.22; a.add(txt);
    shadowAll(a); at(a, -W * 0.02, 0.0, F + 0.62);
  }
  if (key === 'dogear') { // cart of books out front
    const cart = new THREE.Group();
    const box = rbox(1.0, 0.3, 0.45, 0.06, m('#8a5a3c', { roughness: 0.5 })); box.position.y = 0.35; cart.add(box);
    [-0.4, 0.4].forEach((x) => { const l = rbox(0.06, 0.25, 0.06, 0.02, m('#6b4430')); l.position.set(x, 0.12, 0); cart.add(l); });
    const cols = ['#e4553f', '#2d4f7c', '#f2bb3f', '#5f9e5b', '#fff6ea', '#7d6bb0', '#dc7a50'];
    for (let i = 0; i < 9; i++) { const bk = rbox(0.08, 0.22 + (i % 3) * 0.04, 0.3, 0.015, m(cols[i % cols.length])); bk.position.set(-0.38 + i * 0.095, 0.6, 0); bk.rotation.z = (i % 4 === 3) ? 0.2 : 0; cart.add(bk); }
    shadowAll(cart); at(cart, -W * 0.18, 0, F + 0.5);
  }
  if (key === 'nonna') { // brick chimney for the oven, and a bistro table
    const ch = rbox(0.42, 0.7, 0.42, 0.08, m('#c8553d', { roughness: 0.6 })); at(ch, W * 0.28, b.roofTop + 0.3, -0.3);
    const cap = rbox(0.52, 0.1, 0.52, 0.04, m(C.ink)); at(cap, W * 0.28, b.roofTop + 0.68, -0.3);
    const tbl = new THREE.Group();
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 32), m('#fff6ea')); top.position.y = 0.55; tbl.add(top);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 10), m(C.ink)); leg.position.y = 0.27; tbl.add(leg);
    [-0.4, 0.4].forEach((x) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 24), m('#e4553f')); s.position.set(x, 0.38, 0); tbl.add(s); const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.38, 8), m(C.ink)); sl.position.set(x, 0.19, 0); tbl.add(sl); });
    shadowAll(tbl); at(tbl, -W * 0.18, 0, F + 0.62);
  }
  if (key === 'iron') { // a big dumbbell on the roof
    const db = new THREE.Group(), steel = m('#3c3a4a', { metalness: 0.5, roughness: 0.3 });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 16), m('#cfd5dd', { metalness: 0.7, roughness: 0.25 })); bar.rotation.z = Math.PI / 2; db.add(bar);
    [-0.62, -0.46, 0.46, 0.62].forEach((x, i) => { const r = i % 3 === 0 ? 0.26 : 0.34; const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.14, 32), steel); p.rotation.z = Math.PI / 2; p.position.x = x; db.add(p); });
    shadowAll(db); at(db, 0, b.roofTop + 0.34, 0.1);
  }
  if (key === 'suds') { // round washer windows on the side wall
    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.06, 16, 40), m('#cfd5dd', { metalness: 0.5, roughness: 0.25 }));
      ring.rotation.y = Math.PI / 2; ring.position.set(W / 2 + 0.02, 1.0, -0.45 + i * 0.75); g.add(ring);
      const gl = new THREE.Mesh(new THREE.CircleGeometry(0.24, 32), m('#7cc3e8', { roughness: 0.1, emissive: '#bfe6fb', emissiveIntensity: 0.25 }));
      gl.rotation.y = Math.PI / 2; gl.position.set(W / 2 + 0.03, 1.0, -0.45 + i * 0.75); g.add(gl);
    }
    const basket = rbox(0.5, 0.36, 0.36, 0.1, m('#7cc3e8', { roughness: 0.4 })); at(basket, -W * 0.06, 0.18, F + 0.55);
    const towels = rbox(0.42, 0.1, 0.3, 0.05, m('#fff6ea')); at(towels, -W * 0.06, 0.4, F + 0.55);
  }
  if (key === 'mango') { // two little palms in pots
    [-W * 0.42, -W * 0.02].forEach((x) => {
      const p = new THREE.Group();
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.32, 24), m('#f39a4a')); pot.position.y = 0.16; p.add(pot);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.6, 10), m('#8a5a3c')); trunk.position.y = 0.6; p.add(trunk);
      for (let j = 0; j < 6; j++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 10), m(C.leaf)); l.scale.set(1.3, 0.22, 0.5); const a = (j / 6) * Math.PI * 2; l.position.set(Math.cos(a) * 0.2, 0.92, Math.sin(a) * 0.2); l.rotation.y = -a; l.rotation.z = -0.35; p.add(l); }
      shadowAll(p); at(p, x, 0, F + 0.5);
    });
  }
  if (key === 'pho') { // red paper lanterns under the awning
    [-W * 0.32, 0, W * 0.32].forEach((x) => {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), m('#d9443b', { roughness: 0.5, emissive: '#ff6a4a', emissiveIntensity: 0.25 })); l.scale.y = 1.2;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 16), kit.gold); cap.position.y = 0.21; l.add(cap);
      shadowAll(l); at(l, x, 1.05, F + 0.95);
    });
  }
  return b;
}

// Picks the right building for a place, with its props.
export function buildPlace(kit, o = {}) {
  const key = o.palette;
  let b;
  if (o.form === 'truck' || key === 'rosas') b = buildTruck(kit, o);
  else if (o.form === 'diner' || key === 'sunny') b = buildDiner(kit, o);
  else b = buildShop(kit, o);
  return addProps(kit, b, key);
}
export function formFor(name = '', kind = '') {
  const s = name + ' ' + kind;
  if (/truck|cart|food van/i.test(s)) return 'truck';
  if (/diner|breakfast|pancake|waffle|24 ?h|grill/i.test(s)) return 'diner';
  return 'shop';
}

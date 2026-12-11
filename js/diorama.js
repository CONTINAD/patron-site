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

export const SIGNS = { patron: 'PATRON', rosas: 'ROSA’S', fade: 'FADE ROOM', nonna: 'NONNA PIA', iron: 'IRON HALL', kettle: 'KETTLE', owl: 'LITTLE OWL', pho: 'PHO CORNER', spoke: 'LUCKY SPOKE', bloom: 'BLOOM', dogear: 'DOG EAR', suds: 'SUDS', mango: 'MANGO' };

// A pasted shop gets colours from what it is, and a sign painted from its name.
const KIND_PALETTE = [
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
      const b = buildShop(kit, { palette: p, text: signFor(name), bulbs: true, w: 3.3 });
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
    const row = ['owl', 'iron', 'rosas', 'fade', 'kettle', 'nonna', 'pho', 'fade', 'rosas'];
    const xs = [-18.4, -14, -9.4, -4.8, 0, 4.7, 9.2, 13.8, 18.4];
    const ups = [0.9, 0, 1.3, 0, 1.1, 0.8, 0, 1.2, 0];
    row.forEach((p, i) => {
      const b = buildShop(kit, { palette: p, text: SIGNS[p], upper: ups[i], w: 3.4 + (i % 3) * 0.3 });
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
  g.font = '800 64px "Bricolage Grotesque", "Arial Black", sans-serif';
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

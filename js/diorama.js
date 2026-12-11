// Patron hero: a glossy toy corner shop. A gold coin spins down into the slot in its roof, on a loop.
// Procedural three.js (no downloaded models). Soft VSM shadows, room-environment IBL, GTAO on desktop.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const C = {
  wall: '#fff1df', trim: '#2f6e6f', roof: '#2f6e6f', awnA: '#e4553f', awnB: '#fff6ea',
  slab: '#efe3d2', curb: '#e3d3bd', gold: '#f2bb3f', glow: '#ffd49a', pot: '#dc7a50', leaf: '#5f9e5b', ink: '#1c2633',
};

export function mountDiorama(canvas, opts = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 720px)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: false, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  const target = new THREE.Vector3(0, 1.55, 0);

  // ---------- light ----------
  scene.add(new THREE.HemisphereLight('#d7ebff', '#e9cfae', 0.55));
  const key = new THREE.DirectionalLight('#fff0d8', 2.4);
  key.position.set(-5.5, 9, 6.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.02;
  scene.add(key);
  const rim = new THREE.DirectionalLight('#cfe3ff', 0.9);
  rim.position.set(7, 4, -5);
  scene.add(rim);

  // ---------- materials ----------
  const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28, ...o });
  const M = {
    wall: mat(C.wall, { roughness: 0.55, clearcoat: 0.25 }),
    trim: mat(C.trim),
    slab: mat(C.slab, { roughness: 0.7, clearcoat: 0.1 }),
    curb: mat(C.curb, { roughness: 0.7, clearcoat: 0.1 }),
    gold: new THREE.MeshPhysicalMaterial({ color: C.gold, metalness: 1, roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.15 }),
    ink: mat(C.ink, { roughness: 0.35 }),
    pot: mat(C.pot, { roughness: 0.6 }),
    leaf: mat(C.leaf, { roughness: 0.6, clearcoat: 0.3, sheen: 0.4 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.04, metalness: 0, transmission: 0, transparent: true, opacity: 0.18, clearcoat: 1, envMapIntensity: 1.4 }),
    glow: new THREE.MeshStandardMaterial({ color: C.glow, emissive: C.glow, emissiveIntensity: 0.55, roughness: 0.9 }),
  };
  const rbox = (w, h, d, r, m) => {
    const g = new RoundedBoxGeometry(w, h, d, 5, r);
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // ---------- the shop ----------
  const world = new THREE.Group();
  scene.add(world);
  const shop = new THREE.Group();
  world.add(shop);

  const slab = rbox(5.0, 0.32, 3.7, 0.14, M.slab); slab.position.y = 0.16; world.add(slab);
  const curb = rbox(5.15, 0.14, 0.34, 0.06, M.curb); curb.position.set(0, 0.07, 1.76); world.add(curb);

  const BODY_W = 3.1, BODY_H = 2.35, BODY_D = 2.2, BASE = 0.32;
  const body = rbox(BODY_W, BODY_H, BODY_D, 0.16, M.wall); body.position.y = BASE + BODY_H / 2; shop.add(body);
  const plinth = rbox(BODY_W + 0.1, 0.26, BODY_D + 0.1, 0.08, M.trim); plinth.position.y = BASE + 0.13; shop.add(plinth);
  const roof = rbox(BODY_W + 0.34, 0.3, BODY_D + 0.34, 0.13, M.trim); roof.position.y = BASE + BODY_H + 0.12; shop.add(roof);
  const ROOF_TOP = BASE + BODY_H + 0.27;

  // coin slot on the roof
  const slotBox = rbox(1.5, 0.2, 0.46, 0.08, M.ink); slotBox.position.set(0, ROOF_TOP + 0.08, 0.15); shop.add(slotBox);
  const slotHole = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.02, 0.13), new THREE.MeshBasicMaterial({ color: '#05080c' }));
  slotHole.position.set(0, ROOF_TOP + 0.185, 0.15); shop.add(slotHole);
  const SLOT_Y = ROOF_TOP + 0.19;

  const FRONT = BODY_D / 2;
  // window with a warm interior
  const win = new THREE.Group(); win.position.set(-0.55, BASE + 1.18, FRONT); shop.add(win);
  const winFrame = rbox(1.62, 1.12, 0.14, 0.06, M.trim); win.add(winFrame);
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), M.glow); inside.position.z = 0.072; win.add(inside);
  // shelves of little goods
  const goods = ['#e4553f', '#f2bb3f', '#5f9e5b', '#3d7fb8', '#fff6ea', '#dc7a50'];
  for (let row = 0; row < 2; row++) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.03, 0.06), M.trim);
    shelf.position.set(0, -0.28 + row * 0.38, 0.09); win.add(shelf);
    for (let i = 0; i < 6; i++) {
      const h = 0.14 + ((i * 7 + row * 3) % 4) * 0.04;
      const jar = rbox(0.15, h, 0.05, 0.02, mat(goods[(i + row * 2) % goods.length], { roughness: 0.5 }));
      jar.castShadow = false;
      jar.position.set(-0.55 + i * 0.22, -0.265 + row * 0.38 + h / 2, 0.11); win.add(jar);
    }
  }
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.92), M.glass); glass.position.z = 0.15; win.add(glass);
  const sill = rbox(1.78, 0.1, 0.3, 0.04, M.trim); sill.position.set(0, -0.6, 0.1); win.add(sill);

  // door
  const door = rbox(0.72, 1.32, 0.12, 0.06, M.trim); door.position.set(0.98, BASE + 0.66 + 0.02, FRONT + 0.02); shop.add(door);
  const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.5), M.glow); doorGlass.position.set(0.98, BASE + 0.98, FRONT + 0.085); shop.add(doorGlass);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 16), M.gold); knob.position.set(1.22, BASE + 0.62, FRONT + 0.11); knob.castShadow = true; shop.add(knob);
  const step = rbox(0.95, 0.1, 0.36, 0.04, M.curb); step.position.set(0.98, BASE + 0.03, FRONT + 0.2); shop.add(step);

  // striped awning with a scalloped edge
  const STRIPES = 9, AW = BODY_W + 0.1, ADEPTH = 0.78, ATOP = BASE + 1.98;
  const aw = new THREE.Group(); aw.position.set(0, ATOP, FRONT); shop.add(aw);
  const awTex = stripeTexture(STRIPES);
  const awGeo = new THREE.PlaneGeometry(AW, ADEPTH, 24, 8);
  { // curve it a little
    const p = awGeo.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); const t = (y + ADEPTH / 2) / ADEPTH; p.setZ(i, Math.sin(t * Math.PI) * 0.06); }
    awGeo.computeVertexNormals();
  }
  const awning = new THREE.Mesh(awGeo, new THREE.MeshPhysicalMaterial({ map: awTex, roughness: 0.55, clearcoat: 0.35, side: THREE.DoubleSide }));
  awning.rotation.x = -Math.PI / 2 + 0.52;
  awning.position.set(0, -Math.sin(0.52) * ADEPTH / 2 + 0.02, Math.cos(0.52) * ADEPTH / 2);
  awning.castShadow = true; awning.receiveShadow = true; aw.add(awning);
  const edgeY = -Math.sin(0.52) * ADEPTH + 0.02, edgeZ = Math.cos(0.52) * ADEPTH + 0.01;
  const sw = AW / STRIPES;
  for (let i = 0; i < STRIPES; i++) {
    const sc = new THREE.Mesh(new THREE.CircleGeometry(sw / 2, 24, Math.PI, Math.PI), new THREE.MeshPhysicalMaterial({ color: i % 2 ? C.awnB : C.awnA, roughness: 0.55, clearcoat: 0.35, side: THREE.DoubleSide }));
    sc.position.set(-AW / 2 + sw / 2 + i * sw, edgeY, edgeZ); sc.castShadow = true; aw.add(sc);
  }
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, AW + 0.06, 16), M.trim);
  rail.rotation.z = Math.PI / 2; rail.position.set(0, 0.01, 0.03); aw.add(rail);

  // the sign
  const sign = rbox(2.15, 0.5, 0.16, 0.08, M.trim); sign.position.set(0, BASE + 2.2 + 0.06, FRONT + 0.05); shop.add(sign);
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 0.42), new THREE.MeshStandardMaterial({ map: signTexture(), transparent: true, roughness: 0.5, metalness: 0.0, emissive: '#f2bb3f', emissiveIntensity: 0.0, emissiveMap: null }));
  signFace.position.set(0, BASE + 2.26, FRONT + 0.135); shop.add(signFace);

  // pots and plants
  [[-1.95, 1.25], [1.8, 1.38], [-2.1, -0.7]].forEach(([x, z], i) => {
    const pot = rbox(0.42, 0.42, 0.42, 0.08, M.pot); pot.position.set(x, BASE + 0.21, z); world.add(pot);
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34 - i * 0.03, 3), M.leaf);
    bush.scale.set(1, 1.15, 1); bush.position.set(x, BASE + 0.62 - i * 0.02, z); bush.castShadow = true; bush.receiveShadow = true; world.add(bush);
  });
  // a little bench
  const bench = new THREE.Group(); bench.position.set(-1.0, BASE, 1.55); world.add(bench);
  const seat = rbox(0.95, 0.08, 0.3, 0.03, mat(C.awnA, { roughness: 0.5 })); seat.position.y = 0.3; bench.add(seat);
  [-0.38, 0.38].forEach((x) => { const leg = rbox(0.06, 0.3, 0.26, 0.02, M.ink); leg.position.set(x, 0.15, 0); bench.add(leg); });

  // soft blob shadow that grounds the slab
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, opacity: 0.55 }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = -0.01; scene.add(blob);

  // shadow catcher under everything
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.2 }));
  catcher.rotation.x = -Math.PI / 2; catcher.position.y = -0.005; catcher.receiveShadow = true; scene.add(catcher);

  // ---------- the coin ----------
  const coinFace = coinTexture();
  const faceMat = new THREE.MeshPhysicalMaterial({ map: coinFace, bumpMap: coinFace, bumpScale: 2.2, metalness: 1, roughness: 0.24, clearcoat: 0.5, color: '#ffffff' });
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.11, 72), [M.gold, faceMat, faceMat]);
  coin.castShadow = false;
  const coinPivot = new THREE.Group(); coinPivot.add(coin); coin.rotation.x = Math.PI / 2; // face toward camera
  coinPivot.position.set(0, 9, 0.15); scene.add(coinPivot);

  // sparkles
  const sparkGeo = new THREE.OctahedronGeometry(0.06, 0);
  const sparks = Array.from({ length: 14 }, () => {
    const m = new THREE.Mesh(sparkGeo, new THREE.MeshStandardMaterial({ color: C.gold, emissive: C.gold, emissiveIntensity: 0.8, metalness: 0.6, roughness: 0.3, transparent: true }));
    m.visible = false; scene.add(m); return { m, v: new THREE.Vector3(), life: 0 };
  });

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

  // ---------- framing ----------
  const view = { az: 0.42, el: 0.2, dist: 15, offY: 0 };
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    if (composer) composer.setSize(w, h);
    camera.aspect = w / h;
    // keep the whole diorama in frame on narrow screens
    const portrait = w / h < 0.9;
    camera.fov = portrait ? 34 : 26;
    view.dist = portrait ? 25 : (w / h > 1.9 ? 20 : 21);
    arcStart.set(portrait ? 3.6 : 6.3, portrait ? 7.4 : 6.6, portrait ? -1.0 : -1.6);
    // shift the shop down so the headline has sky above it
    const shift = opts.shift ? opts.shift(w, h) : 0;
    camera.setViewOffset(w, h, 0, -h * shift, w, h);
    camera.updateProjectionMatrix();
  }

  // ---------- interaction ----------
  const ptr = { x: 0, y: 0 }, cur = { az: view.az, el: view.el };
  addEventListener('pointermove', (e) => { ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

  // ---------- loop ----------
  const clock = new THREE.Clock();
  let running = true, intro = 0, introOn = false;
  const CYCLE = 4.6;
  const arcStart = new THREE.Vector3(6.3, 6.6, -1.6);
  let cycleT = 2.4; // first drop soon after the entrance
  let landed = false, squash = 0;
  const onLand = opts.onLand || (() => {});
  const slotWorld = new THREE.Vector3();

  function popShop(t) { // entrance: the shop springs up from the slab
    const k = Math.min(1, t);
    const e = k === 1 ? 1 : 1 - Math.pow(2, -10 * k) * Math.cos((k * 10 - 0.75) * (2 * Math.PI / 3)); // elastic out
    shop.scale.setScalar(Math.max(0.001, e));
  }

  function frame() {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 1 / 20);
    const time = clock.elapsedTime;

    // camera
    const az = view.az + ptr.x * 0.22 + Math.sin(time * 0.15) * 0.04;
    const el = view.el - ptr.y * 0.06;
    cur.az += (az - cur.az) * 0.04; cur.el += (el - cur.el) * 0.04;
    camera.position.set(target.x + Math.sin(cur.az) * Math.cos(cur.el) * view.dist, target.y + Math.sin(cur.el) * view.dist, target.z + Math.cos(cur.az) * Math.cos(cur.el) * view.dist);
    camera.lookAt(target);

    if (introOn && intro < 1) { intro += dt / 1.2; popShop(intro); }

    // coin cycle
    if (!reduce && intro >= 0.6) {
      cycleT += dt;
      if (cycleT > CYCLE) { cycleT = 0; landed = false; }
      const t = cycleT;
      const FLY = 1.35;
      const S = arcStart, E = new THREE.Vector3(0, SLOT_Y + 0.5, 0.15);
      if (t < FLY) { // tossed in from the sky, tumbling
        const k = t / FLY, e = k * k * (1.6 - 0.6 * k);
        coinPivot.position.set(
          THREE.MathUtils.lerp(S.x, E.x, e),
          THREE.MathUtils.lerp(S.y, E.y, e) + Math.sin(Math.min(1, e) * Math.PI) * 1.6,
          THREE.MathUtils.lerp(S.z, E.z, e));
        coinPivot.rotation.set(t * 9.5, 0.4 * (1 - k), 0);
        coinPivot.visible = true;
      } else if (t < FLY + 0.4) { // squares up and slides into the slot
        const k = (t - FLY) / 0.4;
        const endX = FLY * 9.5, rest = Math.ceil(endX / (Math.PI * 2)) * Math.PI * 2;
        coinPivot.rotation.set(endX + (rest - endX) * Math.min(1, k * 2.5), 0, 0);
        coinPivot.position.set(0, SLOT_Y + 0.5 - k * 1.0, 0.15);
        if (!landed && k > 0.5) { landed = true; squash = 1; burst(); slotWorld.set(0, SLOT_Y, 0.15); onLand(slotWorld.clone().project(camera)); }
      } else {
        coinPivot.visible = false;
      }
    }

    // squash and stretch on landing
    if (squash > 0) {
      squash = Math.max(0, squash - dt * 2.4);
      const s = Math.sin(squash * Math.PI * 2) * squash * 0.045;
      shop.scale.set(1 + s, 1 - s, 1 + s);
      signFace.material.emissiveIntensity = squash * 0.45;
    }

    // sparkles
    sparks.forEach((p) => {
      if (p.life <= 0) { p.m.visible = false; return; }
      p.life -= dt; p.v.y -= 6 * dt;
      p.m.position.addScaledVector(p.v, dt);
      p.m.rotation.x += dt * 6; p.m.rotation.y += dt * 4;
      p.m.material.opacity = Math.min(1, p.life * 2.2);
      p.m.visible = true;
    });

    if (composer) composer.render(); else renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  function burst() {
    sparks.forEach((p, i) => {
      const a = (i / sparks.length) * Math.PI * 2;
      p.m.position.set(0, SLOT_Y + 0.05, 0.15);
      p.v.set(Math.cos(a) * (1 + Math.random()), 2.6 + Math.random() * 1.6, Math.sin(a) * (1 + Math.random()) * 0.6);
      p.life = 0.7 + Math.random() * 0.3;
    });
  }

  resize();
  addEventListener('resize', resize);
  new ResizeObserver(resize).observe(canvas);
  if (reduce) { // one still frame, coin resting in the slot
    coinPivot.position.y = SLOT_Y + 0.3; coinPivot.rotation.y = 0;
    intro = 1; shop.scale.setScalar(1);
  } else shop.scale.setScalar(0.001);

  // pause off-screen and in background tabs
  const io = new IntersectionObserver(([e]) => { const was = running; running = e.isIntersecting && !document.hidden; if (running && !was) { clock.getDelta(); frame(); } });
  io.observe(canvas);
  document.addEventListener('visibilitychange', () => { const was = running; running = !document.hidden; if (running && !was) { clock.getDelta(); frame(); } });
  frame();

  return {
    enter() { introOn = true; if (reduce) intro = 1; },
    renderer, scene, key, coinPivot,
  };
}

// ---------- textures ----------
function blobTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  grd.addColorStop(0, 'rgba(40,62,92,.55)'); grd.addColorStop(0.55, 'rgba(40,62,92,.18)'); grd.addColorStop(1, 'rgba(40,62,92,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function skyTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 512;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, '#93bfea');
  grd.addColorStop(0.42, '#c7def4');
  grd.addColorStop(0.75, '#e8f0f8');
  grd.addColorStop(1, '#f3f6fa');
  g.fillStyle = grd; g.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function stripeTexture(n) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64;
  const g = c.getContext('2d'); const w = c.width / n;
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#fff6ea' : '#e4553f'; g.fillRect(i * w, 0, w + 1, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function signTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 220;
  const g = c.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '800 168px "Bricolage Grotesque", "Arial Black", sans-serif';
  g.fillStyle = '#173f40'; g.fillText('PATRON', 512 + 4, 118 + 6);
  const grd = g.createLinearGradient(0, 30, 0, 200); grd.addColorStop(0, '#fffaf0'); grd.addColorStop(1, '#ffe7b0');
  g.fillStyle = grd; g.fillText('PATRON', 512, 118);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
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
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

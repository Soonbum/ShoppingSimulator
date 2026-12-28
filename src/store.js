// 마트 건물, 진열대, 계산대. 단위는 미터이고 안쪽 벽이 z=-17, 출입문이 z=17 입니다.
import * as THREE from 'three';
import { Batch, GLASS, MAT, textSign, font } from './geo.js';
import { geoOf, sizeOf } from './models.js';
import { PRODUCTS, byId, won } from './products.js';

export const RED = 0xd8191f, STORE_NAME = '온가족 식자재마트';
export const LANES = [-4.8, -1.6, 1.6, 4.8].map((x) => ({
  x, pass: x - 1.1, staff: x + .85, scanZ: 9.1, belt0: 7.25, belt1: 8.75, bagZ: 10.1,
}));
export const GATE_Z = 14.2;        // 도난 감지선
export const colliders = [];       // 부딪히는 상자들
export const doors = [];           // 경보가 울리면 닫히는 문
export const slots = [];           // 진열 칸
const inst = {};                   // 상품별 InstancedMesh

const solid = (x0, x1, z0, z1, tall = 0) => colliders.push({ x0, x1, z0, z1, tall });

export function buildStore(scene) {
  const b = new Batch(), g = new Batch();
  shell(scene, b, g);
  produce(scene, b);
  gondolas(scene, b);
  counters(scene, b, g);
  coolers(scene, b, g);
  iceChests(scene, b, g);
  checkout(scene, b, g);
  lobby(scene, b, g);
  scene.add(b.mesh());
  const gm = g.mesh(GLASS); gm.renderOrder = 5; scene.add(gm);
  buildInstances(scene);
  buildTags(scene);
}

// ── 건물 ─────────────────────────────────────────
function shell(scene, b, g) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
  c.fillStyle = '#ece8df'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) { c.fillStyle = i % 2 ? '#e3ded3' : '#f4f1ea'; c.fillRect((i * 61.8) % 256, (i * 37.3) % 256, 3, 2); }
  c.strokeStyle = '#d3cdc0'; c.lineWidth = 3; c.strokeRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 34); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 34), new THREE.MeshLambertMaterial({ map: t }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  b.box(60, .1, 14, 0x9aa0a4, { p: [0, -.06, 24] }); b.box(40, .04, 3, 0xc9c4b8, { p: [0, -.01, 18.5] });
  for (let i = -5; i < 6; i++) b.box(.12, .02, 4, 0xffffff, { p: [i * 3, 0, 25] });

  const W = 0xf6f3ec;
  b.box(40.4, 5.4, .2, W, { p: [0, 2.7, -17.1] }); b.box(.2, 5.4, 34, W, { p: [-20.1, 2.7, 0] }); b.box(.2, 5.4, 34, W, { p: [20.1, 2.7, 0] });
  b.box(40, .5, .04, RED, { p: [0, 4.3, -16.97] }); b.box(.04, .5, 34, RED, { p: [-19.97, 4.3, 0] }); b.box(.04, .5, 34, RED, { p: [19.97, 4.3, 0] });
  const lit = new Batch(); lit.box(40, .1, 34, 0xe6e6e1, { p: [0, 5.35, 0] });
  for (let x = -16; x <= 16; x += 8) for (let z = -14; z <= 14; z += 4) { lit.box(.35, .04, 2.6, 0xffffff, { p: [x, 5.25, z] }); b.box(.5, .02, 2.8, 0xcfd4d6, { p: [x, 5.29, z] }); }
  scene.add(lit.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })));
  for (const x of [-10, 10]) { b.box(.6, 5.3, .6, 0xe9e4d8, { p: [x, 2.65, 5.6] }); b.box(.64, .9, .64, RED, { p: [x, .45, 5.6] }); solid(x - .3, x + .3, 5.3, 5.9, 5.3); }
  solid(-21, -19.8, -18, 18); solid(19.8, 21, -18, 18); solid(-20, 20, -18, -16.8);

  // 앞쪽 유리벽과 문 두 개 (입구 x=-13, 출구 x=0)
  const seg = [[-20, -14.6], [-11.4, -2], [2, 20]];
  for (const [a, d] of seg) {
    solid(a, d, 16.9, 17.1); const w = d - a, m = (a + d) / 2;
    b.box(w, .5, .2, 0x8a8f92, { p: [m, .25, 17] }); g.box(w, 3, .05, 0xffffff, { p: [m, 2, 17] });
    for (let x = a; x <= d + .01; x += w / Math.round(w / 2.4)) b.box(.1, 3.5, .16, 0x8a8f92, { p: [x, 1.75, 17] });
  }
  b.box(40.4, 1.9, .3, RED, { p: [0, 4.45, 17] });
  doorPair(scene, -14.6, -11.4); doorPair(scene, -2, 2);
  sign(scene, 9, 1.1, [0, 4.45, 17.17], 0, (c, w, h) => { bg(c, w, h, '#d8191f'); txt(c, STORE_NAME, w / 2, h / 2, h * .74, '#fff'); });
  sign(scene, 7, .9, [0, 4.5, 16.83], Math.PI, (c, w, h) => { bg(c, w, h, '#d8191f'); txt(c, '안녕히 가세요  또 오세요!', w / 2, h / 2, h * .52, '#fff'); });
}
function doorPair(scene, a, d) {
  const w = (d - a) / 2, make = (x, s) => {
    const k = new Batch(); k.box(w, 3.4, .04, 0xffffff, {}); const m = k.mesh(GLASS); m.renderOrder = 5;
    const f = new Batch(); for (const e of [-1, 1]) f.box(.07, 3.4, .08, 0x6d7276, { p: [e * (w / 2 - .035), 0, 0] }); f.box(w, .1, .08, 0x6d7276, { p: [0, 1.65, 0] }); f.box(w, .1, .08, 0x6d7276, { p: [0, -1.65, 0] });
    const o = new THREE.Group(); o.add(m, f.mesh()); o.position.set(x, 1.7, 16.95); o.userData = { shut: x, open: x + s * (w - .12) }; scene.add(o); return o;
  };
  doors.push({ x: (a + d) / 2, leaf: [make(a + w / 2, -1), make(d - w / 2, 1)], t: 0, col: { x0: a, x1: d, z0: 16.8, z1: 17.1, off: true } });
  colliders.push(doors.at(-1).col);
}
export function updateDoors(dt, people, locked) {
  for (const d of doors) {
    const near = !locked && people.some((p) => Math.abs(p.x - d.x) < 2.4 && Math.abs(p.z - 17) < 2.8);
    d.t = THREE.MathUtils.clamp(d.t + (near ? dt : -dt) * 2.6, 0, 1);
    d.col.off = d.t > .55;
    for (const l of d.leaf) l.position.x = THREE.MathUtils.lerp(l.userData.shut, l.userData.open, d.t);
  }
}

// ── 간판 글씨 도우미 ──────────────────────────────
function bg(c, w, h, k) { c.fillStyle = k; c.fillRect(0, 0, w, h); }
function txt(c, s, x, y, px, k, al = 'center', wt = 900) { c.font = font(wt, px); c.fillStyle = k; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(s, x, y + px * .04); }
function sign(scene, w, h, p, ry, draw, opt) { const m = textSign(w, h, draw, opt); m.position.fromArray(p); m.rotation.y = ry; scene.add(m); return m; }
function hang(scene, b, title, sub, x, z, color, ry = 0) {
  const draw = (c, w, h) => { bg(c, w, h, '#fff'); bg(c, w, h * .72, color); txt(c, title, w / 2, h * .37, h * .46, '#fff'); txt(c, sub, w / 2, h * .865, h * .19, '#333', 'center', 700); };
  for (const k of [0, Math.PI]) { const m = textSign(2.5, .8, draw, { px: 130 }); m.position.set(x + Math.sin(ry + k) * .03, 3.55, z + Math.cos(ry + k) * .03); m.rotation.y = ry + k; scene.add(m); }
  for (const e of [-1, 1]) b.cyl(.012, .012, 1.4, 0x999999, { p: [x + e * Math.cos(ry), 4.62, z - e * Math.sin(ry)] }, 4);
}

// ── 진열 칸 ──────────────────────────────────────
// 앞면이 +z 인 폭 w, 깊이 d 의 선반 한 칸을 상품으로 채웁니다.
function slot(id, o) {
  const s = sizeOf(id), lie = o.lie && s.y > s.z, W = s.x, D = lie ? s.y : s.z, H = lie ? s.z : s.y;
  const gap = o.gap ?? 1.1, sc = o.scale ?? 1;
  const nx = Math.max(1, Math.min(o.maxX ?? 9, Math.floor(o.w / (W * sc * gap)))), nz = Math.max(1, Math.min(o.maxZ ?? 1, Math.floor(o.d / (D * sc * 1.05)))), ny = o.maxY ?? 1;
  const base = new THREE.Matrix4().makeRotationY(o.ry || 0).setPosition(o.x, o.y, o.z).multiply(new THREE.Matrix4().makeRotationX(o.tilt || 0));
  const stepX = Math.min(o.w / nx, W * sc * (o.spread ?? 1.45)), list = [];
  for (let k = 0; k < ny; k++) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const m = new THREE.Matrix4().makeRotationY(lie ? 0 : Math.sin(i * 7 + j * 3) * (o.jit ?? .06));
    if (lie) m.multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2));
    m.scale(new THREE.Vector3(sc, sc, sc));
    m.setPosition((i - (nx - 1) / 2) * stepX, k * H * sc * .98 + (lie ? H * sc / 2 : 0), o.d / 2 - D * sc * (.55 + j * 1.05) + (lie ? D * sc / 2 : 0));
    list.push(new THREE.Matrix4().multiplyMatrices(base, m));
  }
  const ry = o.ry || 0, f = o.front ?? 1;
  const sl = { id, mats: list, taken: [], pos: new THREE.Vector3(o.x, o.y + .1, o.z), stand: new THREE.Vector3(o.x + Math.sin(ry) * f, 0, o.z + Math.cos(ry) * f), ry, tag: null };
  if (o.tag !== false) sl.tag = new THREE.Matrix4().multiplyMatrices(base, new THREE.Matrix4().makeRotationX(o.tagTilt ?? 0).setPosition(0, o.tagY ?? -.035, o.d / 2 + (o.tagZ ?? .03)));
  slots.push(sl);
}

// ── 신선식품 매대 ─────────────────────────────────
function produce(scene, b) {
  const ids = PRODUCTS.filter((p) => p.cat === 'veg' || p.cat === 'fruit' || p.id.startsWith('egg')).map((p) => p.id);
  // 채소 16 → 3개, 과일 11 + 계란 → 2개, 특가 1개
  const stands = [[-16.6, -9, ids.slice(0, 6)], [-16.6, -4.2, ids.slice(6, 12)], [-16.6, .6, [...ids.slice(12, 16), 'egg30', 'egg10']], [-12, -9, ids.slice(16, 22)], [-12, -4.2, [...ids.slice(22, 27), 'mandarin']]];
  for (const [x, z, list] of stands) {
    const L = 3.6;
    b.box(1.5, .62, L, 0x8f6236, { p: [x, .31, z] }); b.box(1.54, .06, L + .04, 0x6f4a27, { p: [x, .64, z] });
    for (let i = 0; i < 6; i++) b.box(.02, .5, L / 3 - .06, 0xa87848, { p: [x + (i < 3 ? -.76 : .76), .33, z + ((i % 3) - 1) * L / 3] });
    solid(x - .8, x + .8, z - L / 2, z + L / 2);
    for (const s of [-1, 1]) {
      b.box(.86, .03, L, 0x2e6b3f, { p: [x + s * .4, .82, z], r: [0, 0, -s * .42] });
      for (let i = 0; i < 4; i++) b.box(.86, .1, .03, 0xa87848, { p: [x + s * .4, .87, z + (i - 1.5) * L / 3], r: [0, 0, -s * .42] });
      b.box(.05, .16, L, 0xa87848, { p: [x + s * .79, .69, z] });
    }
    list.forEach((id, i) => {
      const s = i < 3 ? -1 : 1;
      slot(id, { x: x + s * .4, y: .845, z: z + ((i % 3) - 1) * L / 3, ry: s * Math.PI / 2, tilt: .42, w: 1.08, d: .8, maxX: 6, maxZ: 4, gap: 1.04, spread: 2.2, jit: .35, front: 1.05, tagY: .06, tagZ: .08, tagTilt: -.1 });
    });
  }
  // 쌀·생수 특가 매대
  b.box(1.9, .14, 3.2, 0xc79b5e, { p: [-12, .07, .6] }); solid(-13, -11, -1.05, 2.25);
  for (const s of [-1, 1]) {
    slot('rice', { x: -12 + s * .48, y: .14, z: -.15, ry: s * Math.PI / 2, w: 1.5, d: .9, maxX: 4, maxZ: 2, maxY: 1, lie: true, front: 1.3, tagY: .1, tagZ: .06 });
    slot('water', { x: -12 + s * .48, y: .14, z: 1.45, ry: s * Math.PI / 2, w: 1.5, d: .9, maxX: 8, maxZ: 3, front: 1.3, tagY: .1, tagZ: .06 });
  }
  hang(scene, b, '채소', '무 · 배추 · 대파 · 쌈채소', -16.6, -6.6, '#2f8f3e'); hang(scene, b, '과일', '사과 · 배 · 감귤 · 딸기', -12, -6.6, '#e8751a'); hang(scene, b, '계란 · 쌀', '산지직송 특가', -14.3, .6, '#c98a1b');
}

// ── 가공식품·과자 진열대 ───────────────────────────
function gondolas(scene, b) {
  const of = (...c) => PRODUCTS.filter((p) => c.includes(p.cat)).map((p) => p.id);
  const food = of('food'), sauce = of('sauce'), drink = of('drink'), snack = of('snack');
  const G = [[-6, food.slice(0, 8), [...food.slice(8), 'ramen', 'tuna', 'instrice']], [-1.6, sauce.slice(0, 8), [...sauce.slice(8), ...drink]], [2.8, snack.slice(0, 8), [...snack.slice(8), 'potato']]];
  const L = 6.8, bay = L / 4, zc = -4.6, ys = [.16, .62, 1.06, 1.5];
  for (const [x, left, right] of G) {
    b.box(1.08, .14, L, 0x5a5f63, { p: [x, .07, zc] }); b.box(.05, 1.96, L, 0xf0eee8, { p: [x, 1.05, zc] });
    b.box(1.1, .1, L + .06, RED, { p: [x, 2.05, zc] });
    solid(x - .56, x + .56, zc - L / 2 - .05, zc + L / 2 + .05, 2.15);
    for (const e of [-1, 1]) b.box(1.08, 2, .05, 0xe3e0d8, { p: [x, 1, zc + e * L / 2] });
    [left, right].forEach((ids, k) => {
      const s = k ? 1 : -1;
      ys.forEach((y, lv) => { b.box(.48, .03, L, 0xfafafa, { p: [x + s * .28, y - .015, zc] }); b.box(.02, .07, L, 0xffffff, { p: [x + s * .53, y - .035, zc] }); });
      ids.forEach((id, i) => {
        const cell = Math.floor(i / 2), up = i % 2 === 0, z = zc + (cell - 1.5) * bay;
        for (const lv of up ? [3, 2] : [1, 0]) slot(id, { x: x + s * .28, y: ys[lv], z, ry: s * Math.PI / 2, w: bay - .1, d: .46, maxX: 7, maxZ: 1, front: 1.05, tagY: -.035, tagZ: .035 });
      });
    });
    // 매대 끝 행사 상품
    const end = x === -6 ? 'ramen' : x === -1.6 ? 'cola' : 'chocopie';
    b.box(1.1, .5, .6, 0xffd400, { p: [x, .25, zc + L / 2 + .36] }); solid(x - .55, x + .55, zc + L / 2, zc + L / 2 + .66);
    slot(end, { x, y: .5, z: zc + L / 2 + .36, w: 1.05, d: .56, maxX: 5, maxZ: 2, maxY: end === 'cola' ? 1 : 3, front: 1.05, tagY: -.1, tagZ: .03 });
  }
  hang(scene, b, '라면 · 즉석식품', '통조림 · 카레 · 커피', -6, .3, '#c4161c'); hang(scene, b, '양념 · 음료', '장류 · 식용유 · 주류', -1.6, .3, '#1b5fa8'); hang(scene, b, '과자', '스낵 · 초콜릿 · 젤리', 2.8, .3, '#e08a00');
}

// ── 정육·수산 대면 코너 ────────────────────────────
function counters(scene, b, g) {
  const make = (x0, x1, ids, base, ice, title, color) => {
    const w = x1 - x0, m = (x0 + x1) / 2, z = -13.6;
    b.box(w, .8, 1.1, base, { p: [m, .4, z] }); b.box(w, .08, 1.14, 0xe8ecee, { p: [m, .8, z] }); b.box(w + .02, .16, 1.13, RED, { p: [m, .1, z] });
    b.box(w - .1, .05, 1, ice ? 0xf2fbff : 0xffffff, { p: [m, .9, z], r: [.16, 0, 0] });
    if (ice) for (let i = 0; i < 90; i++) b.box(.07, .05, .07, i % 3 ? 0xeaf7ff : 0xcfeaf8, { p: [x0 + .15 + (i * .618 * w) % (w - .3), .93 - ((i * .377) % .9 - .45) * .16, z + (i * .377) % .9 - .45], r: [i, i * 2, 0] });
    b.box(w, .06, .4, 0xd9dee0, { p: [m, 1.5, z - .4] }); g.box(w, .62, .02, 0xffffff, { p: [m, 1.15, z + .52], r: [-.12, 0, 0] });
    for (const x of [x0 + .03, x1 - .03]) b.box(.05, .72, .06, 0xb9c0c4, { p: [x, 1.16, z + .5] });
    solid(x0, x1, z - .56, z + .56);
    ids.forEach((id, i) => slot(id, { x: x0 + (i + .5) * w / ids.length, y: .93, z, tilt: .16, w: w / ids.length - .06, d: .92, maxX: 3, maxZ: 4, gap: 1.03, jit: ice ? .12 : .03, front: 1.35, tagY: .02, tagZ: .1, tagTilt: -.35 }));
    // 뒷벽 타일과 작업대
    b.box(w, 2.6, .05, ice ? 0xcfe6ee : 0xf3dcd6, { p: [m, 1.3, -16.96] }); b.box(w - .6, .9, .6, 0xcfd4d6, { p: [m, .45, -16.6] });
    sign(scene, 5, 1.15, [m, 3.35, -16.93], 0, (c, W, H) => { bg(c, W, H, color); txt(c, title, W / 2, H / 2, H * .66, '#fff'); });
  };
  make(-18.4, -10, PRODUCTS.filter((p) => p.cat === 'meat').map((p) => p.id), 0x8c2323, false, '정육점', '#a3161b');
  make(-7.8, 1.4, PRODUCTS.filter((p) => p.cat === 'fish').map((p) => p.id), 0x1f5f86, true, '수산물', '#176a9c');
  // 정육점 갈고리와 도마
  b.cyl(.02, .02, 7.6, 0xaab0b3, { p: [-14.2, 2.5, -16.4], r: [0, 0, Math.PI / 2] }, 6);
  for (let i = 0; i < 6; i++) { b.cap(.13, .5, i % 2 ? 0xb8413c : 0xc95e55, { p: [-17 + i * 1.12, 2, -16.4], s: [1, 1, .7] }); for (let k = 0; k < 4; k++) b.box(.2 - Math.abs(k - 1.5) * .03, .018, .02, 0xf2ddd0, { p: [-17 + i * 1.12, 1.8 + k * .13, -16.305], r: [0, 0, .15] }); }
  b.box(.7, .06, .45, 0xd9b27c, { p: [-14.2, .94, -16.5] });
  // 수족관
  b.box(2.2, .9, .6, 0x6fc0dd, { p: [-5.8, 1.35, -16.6] }); b.box(2.26, .06, .64, 0x444c50, { p: [-5.8, 1.82, -16.6] });
  for (let i = 0; i < 5; i++) b.sph(.07, i % 2 ? 0x55606a : 0x8a5b3f, { p: [-6.5 + i * .36, 1.2 + (i % 3) * .18, -16.3], s: [2, .8, .5] }, 8, 5);
  // 코너 사이 막음
  for (const [a, d] of [[-20, -18.4], [-10, -7.8]]) { b.box(d - a, 1, .1, 0xe9e4d8, { p: [(a + d) / 2, .5, -13.6] }); solid(a, d, -13.7, -13.5); }
}

// ── 냉장·냉동 진열장 ───────────────────────────────
function coolers(scene, b, g) {
  const D = PRODUCTS.filter((p) => p.cat === 'dairy').map((p) => p.id), F = PRODUCTS.filter((p) => p.cat === 'frozen').map((p) => p.id);
  { // 유제품 (안쪽 벽)
    const x0 = 3.6, bay = 1.75, w = bay * 5, m = x0 + w / 2, z = -16.3, ys = [.4, .85, 1.28, 1.7];
    b.box(w + .2, .36, 1, 0xd9dee0, { p: [m, .18, z + .02] }); b.box(w + .2, 2.35, .1, 0xe9f1f4, { p: [m, 1.2, -16.9] }); b.box(w + .2, .4, 1, 0xffffff, { p: [m, 2.4, z] });
    b.box(w + .1, .04, .1, 0xffffff, { p: [m, 2.18, z + .44] });
    for (const x of [x0 - .08, x0 + w + .08]) b.box(.06, 2.4, 1, 0xd9dee0, { p: [x, 1.2, z] });
    ys.forEach((y) => { b.box(w, .03, .62, 0xf5f8f9, { p: [m, y - .015, z - .1] }); b.box(w, .07, .02, 0xffffff, { p: [m, y - .035, z + .22] }); });
    solid(x0 - .1, x0 + w + .1, -17, z + .5, 2.6);
    D.forEach((id, i) => { for (const lv of i % 2 ? [1, 0] : [3, 2]) slot(id, { x: x0 + (Math.floor(i / 2) + .5) * bay, y: ys[lv], z: z - .08, w: bay - .1, d: .56, maxX: 7, front: 1.3, tagY: -.035, tagZ: .05 }); });
    sign(scene, w, .34, [m, 2.4, z + .51], 0, (c, W, H) => { bg(c, W, H, '#1467b3'); txt(c, '유제품 · 두부 · 김치 · 햄', W / 2, H / 2, H * .62, '#fff'); }, { px: 110 });
  }
  { // 냉동 (오른쪽 벽)
    const z0 = -12.6, bay = 1.75, w = bay * 6, m = z0 + w / 2, x = 19.3, ys = [.4, .85, 1.28, 1.7];
    b.box(1, .36, w + .2, 0x2c3338, { p: [x, .18, m] }); b.box(.1, 2.4, w + .2, 0xdfeaf0, { p: [19.85, 1.2, m] }); b.box(1, .4, w + .2, 0x2c3338, { p: [x, 2.4, m] });
    for (const z of [z0 - .08, z0 + w + .08]) b.box(1, 2.4, .06, 0x2c3338, { p: [x, 1.2, z] });
    ys.forEach((y) => { b.box(.62, .03, w, 0xf5f8f9, { p: [x + .1, y - .015, m] }); b.box(.02, .07, w, 0xffffff, { p: [x - .22, y - .035, m] }); });
    for (let i = 0; i <= 6; i++) b.box(.05, 1.85, .05, 0x2c3338, { p: [x - .48, 1.28, z0 + i * bay] });
    for (let i = 0; i < 6; i++) { g.box(.02, 1.8, bay - .06, 0xffffff, { p: [x - .48, 1.28, z0 + (i + .5) * bay] }); b.box(.04, .5, .03, 0xd5dadd, { p: [x - .52, 1.3, z0 + (i + .5) * bay + (i % 2 ? -.72 : .72)] }); }
    solid(x - .55, 20, z0 - .1, z0 + w + .1, 2.6);
    F.forEach((id, i) => { for (const lv of i % 2 ? [1, 0] : [3, 2]) slot(id, { x: x + .08, y: ys[lv], z: z0 + (Math.floor(i / 2) + .5) * bay, ry: -Math.PI / 2, w: bay - .12, d: .56, maxX: 5, front: 1.35, tagY: -.035, tagZ: .05 }); });
    sign(scene, w, .34, [x - .51, 2.4, m], -Math.PI / 2, (c, W, H) => { bg(c, W, H, '#123c6b'); txt(c, '냉동식품   만두 · 돈까스 · 피자 · 간편식', W / 2, H / 2, H * .62, '#fff'); }, { px: 110 });
  }
}

// ── 아이스크림 ─────────────────────────────────────
function iceChests(scene, b, g) {
  const ids = [...PRODUCTS.filter((p) => p.cat === 'ice').map((p) => p.id), 'melonbar'];
  [[-10.2, 0], [-5.6, 4]].forEach(([z, k]) => {
    const x = 13, L = 3.6, W = 1.5;
    b.box(W, .1, L, 0x2c3338, { p: [x, .05, z] });
    for (const e of [-1, 1]) { b.box(.1, .8, L, 0xffffff, { p: [x + e * (W / 2 - .05), .5, z] }); b.box(W, .8, .1, 0xffffff, { p: [x, .5, z + e * (L / 2 - .05)] }); b.box(.02, .3, L, 0x2aa7c9, { p: [x + e * (W / 2 + .005), .5, z] }); }
    b.box(W - .1, .3, L - .1, 0xd8eef6, { p: [x, .35, z] }); b.box(.04, .3, L - .2, 0xffffff, { p: [x, .62, z] }); b.box(W - .2, .3, .04, 0xffffff, { p: [x, .62, z] });
    b.box(W + .04, .05, .08, 0x2c3338, { p: [x, .92, z - L / 2 + .04] }); b.box(W + .04, .05, .08, 0x2c3338, { p: [x, .92, z + L / 2 - .04] });
    for (const e of [-1, 0, 1]) b.box(.08, .05, L, 0x2c3338, { p: [x + e * W / 2, .92, z] });
    g.box(W, .02, L * .48, 0xffffff, { p: [x, .94, z - L * .25] });
    solid(x - W / 2, x + W / 2, z - L / 2, z + L / 2);
    for (let i = 0; i < 4; i++) {
      const s = i % 2 ? 1 : -1, id = ids[k + i];
      slot(id, { x: x + s * .34, y: .52, z: z + (i < 2 ? -.86 : .86), ry: s * Math.PI / 2, w: 1.6, d: .62, lie: id !== 'tub', maxX: 9, maxZ: 3, maxY: 2, jit: .2, front: 1.35, tagY: .36, tagZ: .115 });
    }
  });
  hang(scene, b, '아이스크림', '골라 담는 재미!', 13, -7.9, '#1aa0c8');
}

// ── 계산대 ────────────────────────────────────────
function checkout(scene, b, g) {
  LANES.forEach((l, i) => {
    const x = l.x;
    b.box(.7, .84, 4, 0xe9e6df, { p: [x, .42, 9] }); b.box(.74, .1, 4.04, RED, { p: [x, .72, 9] }); b.box(.76, .05, 4.06, 0xb9bfc3, { p: [x, .86, 9] });
    b.box(.54, .02, 1.6, 0x26292b, { p: [x, .892, 8] }); for (let k = 0; k < 8; k++) b.box(.54, .003, .012, 0x3a3e41, { p: [x, .904, 7.3 + k * .2] });
    b.box(.54, .02, .4, 0x9fb0b8, { p: [x, .892, 9.1] }); b.box(.3, .004, .2, 0x10202a, { p: [x, .905, 9.1] }); b.box(.2, .002, .02, 0xff2a2a, { p: [x, .909, 9.1] });
    b.box(.56, .02, 1.3, 0xd5d8da, { p: [x, .892, 10.2] }); for (const e of [-1, 1]) b.box(.02, .1, 1.3, 0xb9bfc3, { p: [x + e * .3, .93, 10.2] });
    // 계산기 화면, 카드 단말기
    b.box(.05, .5, .05, 0x3a3e41, { p: [x + .27, 1.1, 9.95] }); b.box(.1, .28, .4, 0x2a2d30, { p: [x + .27, 1.42, 9.95] });
    b.box(.05, .22, .05, 0x3a3e41, { p: [x - .28, 1, 9.5] }); b.box(.12, .03, .17, 0x33383c, { p: [x - .3, 1.12, 9.5], r: [0, 0, .5] }); b.box(.07, .008, .08, 0x9fe0c0, { p: [x - .315, 1.145, 9.47], r: [0, 0, .5] });
    // 캐셔 칸막이
    b.box(.06, 1, 3.2, 0xd9d5cb, { p: [x + 1.35, .5, 9.2] }); for (const z of [7.65, 10.75]) b.box(1, 1, .06, 0xd9d5cb, { p: [x + .85, .5, z] });
    b.box(.5, .02, .6, 0x4a4f52, { p: [x + .85, .012, 9.1] });
    solid(x - .37, x + .37, 7, 11); solid(x + .35, x + 1.4, 7.6, 7.72); solid(x + 1.3, x + 1.4, 7.6, 10.8); solid(x + .35, x + 1.4, 10.7, 10.8);
    // 번호등
    const open = i < 3; b.cyl(.025, .025, 1.5, 0x9aa0a4, { p: [x + .2, 1.6, 7.15] }, 6);
    for (const k of [0, 1]) { const m = textSign(.5, .5, (c, w, h) => { bg(c, w, h, open ? '#d8191f' : '#8d9296'); txt(c, String(i + 1), w / 2, h * .42, h * .62, '#fff'); txt(c, open ? '계산대' : '휴무', w / 2, h * .84, h * .2, '#fff', 'center', 700); }, { px: 200 });
    m.position.set(x + .2, 2.5, 7.15 + (k ? -.04 : .04)); m.rotation.y = k * Math.PI; scene.add(m); }
    // 손님 쪽 금액 화면
    const s = textSign(.38, .26, (c, w, h) => bg(c, w, h, '#0c1c2a'), { px: 420 }); s.position.set(x + .215, 1.42, 9.95); s.rotation.y = -Math.PI / 2; scene.add(s); l.screen = s;
    laneScreen(l, open ? '어서 오세요' : '휴무', '');
  });
  { const l = LANES[3]; b.box(1.5, .05, .03, 0xffd400, { p: [l.pass, .85, 7.3] }); b.cyl(.03, .03, .9, 0x8d9296, { p: [l.pass - .7, .45, 7.3] }, 6); solid(l.pass - .75, l.pass + .75, 7.2, 7.35); }
  // 매장과 로비를 나누는 난간 (입구는 x=-13)
  for (const [a, d] of [[-20, -14.2], [-11.8, -6.65], [6.2, 20]]) {
    const w = d - a, m = (a + d) / 2; b.box(w, .07, .07, 0xc3c8cb, { p: [m, 1, 9] }); b.box(w, .55, .03, 0xf3efe6, { p: [m, .55, 9] }); b.box(w, .1, .04, RED, { p: [m, .82, 9] });
    for (let x = a; x <= d + .01; x += w / Math.max(1, Math.round(w / 1.5))) b.cyl(.035, .035, 1.03, 0xc3c8cb, { p: [x, .515, 9] }, 8); solid(a, d, 8.92, 9.08);
  }
  for (const x of [-14.2, -11.8]) { b.box(.12, 2.4, .12, 0x2f8f3e, { p: [x, 1.2, 9] }); } b.box(2.5, .5, .14, 0x2f8f3e, { p: [-13, 2.55, 9] });
  for (const k of [0, Math.PI]) sign(scene, 2.4, .46, [-13, 2.55, 9 + (k ? -.08 : .08)], k, (c, w, h) => { bg(c, w, h, '#2f8f3e'); txt(c, k ? '입구 전용' : '들어가는 곳', w / 2, h / 2, h * .62, '#fff'); });
  sign(scene, 5.4, .8, [0, 3.75, 7.06], 0, (c, w, h) => { bg(c, w, h, '#d8191f'); txt(c, STORE_NAME, w / 2, h / 2, h * .6, '#fff'); });
  sign(scene, 5.4, .8, [0, 3.75, 6.96], Math.PI, (c, w, h) => { bg(c, w, h, '#d8191f'); txt(c, '계산하는 곳', w / 2, h / 2, h * .64, '#fff'); });
  for (const x of [-2.4, 2.4]) b.cyl(.012, .012, 1.2, 0x999999, { p: [x, 4.7, 7.02] }, 4); b.box(5.5, .86, .03, RED, { p: [0, 3.75, 7.03] });
}
export function laneScreen(l, top, bottom) {
  const { ctx: c, tex } = l.screen.userData, w = c.canvas.width, h = c.canvas.height;
  bg(c, w, h, '#0c1c2a'); txt(c, top, w / 2, h * .28, Math.min(h * .2, w * .9 / Math.max(5, top.length)), '#bfe6ff', 'center', 700); txt(c, bottom, w / 2, h * .66, h * .32, '#ffe14a'); tex.needsUpdate = true;
}

// ── 로비: 도난 감지기, 카트 보관소, 경비 자리 ─────────
export const alarmLamps = [];
function lobby(scene, b) {
  for (const d of [[-14.4, -11.6], [-1.8, 1.8]]) for (const x of d) {
    b.box(.1, 1.6, .55, 0xe8ecee, { p: [x, .85, GATE_Z + .3] }); b.box(.14, .1, .65, 0x6d7276, { p: [x, .05, GATE_Z + .3] }); b.box(.11, .9, .3, 0xbfd3dc, { p: [x, .95, GATE_Z + .3] }); solid(x - .1, x + .1, GATE_Z, GATE_Z + .6);
    const m = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0x55221f })); m.position.set(x, 1.73, GATE_Z + .3); scene.add(m); alarmLamps.push(m);
  }
  // 겹쳐 세운 카트
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) cartShape(b, -18.6 + r * .9, 11.2 + i * .34);
  solid(-19.1, -17.2, 10.6, 13.6);
  sign(scene, 2.2, .5, [-18.1, 2.6, 13.9], Math.PI, (c, w, h) => { bg(c, w, h, '#d8191f'); txt(c, '카트 보관소', w / 2, h / 2, h * .6, '#fff'); });
  sign(scene, 2.2, .5, [-19.9, 2.6, 12.2], Math.PI / 2, (c, w, h) => { bg(c, w, h, '#d8191f'); txt(c, '카트 보관소', w / 2, h / 2, h * .6, '#fff'); });
  // 고객센터
  b.box(5, 1.05, .8, 0xffffff, { p: [15, .52, 13.4] }); b.box(5.04, .3, .82, RED, { p: [15, .75, 13.4] }); b.box(5.1, .06, .9, 0xd6bf98, { p: [15, 1.08, 13.4] }); solid(12.5, 17.5, 12.9, 13.9);
  sign(scene, 3.6, .7, [15, 3, 13.4], Math.PI, (c, w, h) => { bg(c, w, h, '#fff'); txt(c, '고객센터 · 교환 환불', w / 2, h / 2, h * .5, '#d8191f'); }, { double: true });
  for (const e of [-1, 1]) b.cyl(.012, .012, 2, 0x999999, { p: [15 + e * 1.5, 4.3, 13.4] }, 4);
  // 경비 자리와 화분
  b.box(.8, .04, .8, 0x4a4f52, { p: [3.1, .02, 15.4] });
  for (const x of [5.4, -4.2, 9]) { b.cyl(.24, .18, .45, 0xf3efe6, { p: [x, .22, 16.2] }); for (let i = 0; i < 7; i++) b.sph(.2, i % 2 ? 0x3f8a3a : 0x5aa548, { p: [x + Math.sin(i * 2.4) * .16, .75 + (i % 3) * .22, 16.2 + Math.cos(i * 2.4) * .16], s: [.8, 1.2, .8] }, 7, 5); solid(x - .25, x + .25, 15.95, 16.45); }
}
// 쇼핑 카트 (손잡이가 -z 쪽)
export function cartShape(b, x = 0, z = 0) {
  const M = 0xa8b0b5, at = (p) => [x + p[0], p[1], z + p[2]];
  for (const y of [.52, .72, .95]) { const k = (y - .52) * .16; for (const e of [-1, 1]) b.box(.014, .014, .82, M, { p: at([e * (.24 + k), y, .02]) }); for (const e of [-1, 1]) b.box(.5 + k * 2, .014, .014, M, { p: at([0, y, .02 + e * .41]) }); }
  for (let i = 0; i < 7; i++) for (const e of [-1, 1]) b.box(.009, .44, .009, M, { p: at([e * .277, .73, -.36 + i * .127]), r: [0, 0, -e * .16] });
  for (let i = 0; i < 5; i++) for (const e of [-1, 1]) b.box(.009, .44, .009, M, { p: at([(i - 2) * .11, .73, .02 + e * .41]) });
  b.box(.48, .012, .82, 0xc2c9cd, { p: at([0, .515, .02]) });
  for (const e of [-1, 1]) { b.box(.025, .5, .025, 0x7d858a, { p: at([e * .22, .28, -.3]), r: [-.12, 0, 0] }); b.box(.025, .03, .8, 0x7d858a, { p: at([e * .22, .16, .02]) }); b.box(.025, .025, .22, M, { p: at([e * .27, .99, -.48]) }); for (const f of [-1, 1]) b.cyl(.055, .055, .03, 0x26292b, { p: at([e * .22, .055, .02 + f * .36]), r: [0, 0, Math.PI / 2] }, 9); }
  b.cyl(.02, .02, .56, RED, { p: at([0, 1, -.58]), r: [0, 0, Math.PI / 2] }, 8);
}

// ── 상품 진열과 가격표 ──────────────────────────────
function buildInstances(scene) {
  const n = {}; for (const s of slots) n[s.id] = (n[s.id] || 0) + s.mats.length;
  for (const id in n) { const m = new THREE.InstancedMesh(geoOf(id), MAT, n[id]); m.userData = { pid: id, slotOf: [], n: 0 }; inst[id] = m; scene.add(m); }
  for (const s of slots) { const m = inst[s.id]; s.first = m.userData.n; for (const k of s.mats) { m.setMatrixAt(m.userData.n, k); m.userData.slotOf[m.userData.n++] = s; } }
  for (const id in inst) inst[id].computeBoundingSphere();
}
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
export const productMeshes = () => Object.values(inst);
export function stockOf(id) { return slots.reduce((a, s) => a + (s.id === id ? s.mats.length - s.taken.length : 0), 0); }
// 진열대에서 하나 꺼내기. 가까운 칸이 비었으면 다른 칸에서 가져옵니다.
export function takeFrom(slot, index = -1) {
  let s = slot; if (s.taken.length >= s.mats.length) s = slots.find((k) => k.id === slot.id && k.taken.length < k.mats.length);
  if (!s) return null;
  let i = index - s.first; if (index < 0 || s !== slot || i < 0 || i >= s.mats.length || s.taken.includes(i)) { i = s.mats.length - 1; const nx = s.mats.length; i = [...Array(nx).keys()].find((k) => !s.taken.includes(k)); }
  s.taken.push(i); inst[s.id].setMatrixAt(s.first + i, ZERO); inst[s.id].instanceMatrix.needsUpdate = true;
  return new THREE.Vector3().setFromMatrixPosition(s.mats[i]);
}
export function putBack(id) {
  const s = slots.find((k) => k.id === id && k.taken.length); if (!s) return;
  const i = s.taken.pop(); inst[id].setMatrixAt(s.first + i, s.mats[i]); inst[id].instanceMatrix.needsUpdate = true;
}
export function restock() { for (const s of slots) if (s.taken.length) { for (const i of s.taken) inst[s.id].setMatrixAt(s.first + i, s.mats[i]); s.taken = []; inst[s.id].instanceMatrix.needsUpdate = true; } }

function buildTags(scene) {
  const C = 8, R = 16, cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024; const c = cv.getContext('2d'), w = 256, h = 64, cell = {};
  bg(c, 2048, 1024, '#fff');
  PRODUCTS.forEach((p, i) => {
    const x = (i % C) * w, y = Math.floor(i / C) * h; cell[p.id] = [x / 2048, 1 - (y + h) / 1024]; c.save(); c.translate(x, y);
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffe000'; c.fillRect(0, 0, w, h * .4); c.strokeStyle = '#bbb'; c.lineWidth = 2; c.strokeRect(1, 1, w - 2, h - 2);
    const t = p.name; txt(c, t, 8, h * .21, Math.min(23, 160 / t.length), '#111', 'left', 800); txt(c, p.spec, w - 8, h * .21, Math.min(15, 90 / p.spec.length * 1.5), '#333', 'right', 600);
    txt(c, won(p.price), w - 10, h * .71, 36, '#d2141b', 'right'); if (p.per100) txt(c, '100g당', 10, h * .73, 16, '#d2141b', 'left', 700); c.restore();
  });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const pos = [], uv = [], idx = [], v = new THREE.Vector3(), W = .27, H = .0675;
  for (const s of slots) {
    if (!s.tag) continue; const n = pos.length / 3, [u0, v0] = cell[s.id];
    [[-W, -H, 0, 0], [W, -H, 1, 0], [W, H, 1, 1], [-W, H, 0, 1]].forEach(([x, y, a, d]) => { v.set(x * .75, y * .75, 0).applyMatrix4(s.tag); pos.push(v.x, v.y, v.z); uv.push(u0 + a / C, v0 + d / R); });
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })));
}

// ── 충돌과 길찾기 ──────────────────────────────────
// 카메라가 키 큰 진열대를 뚫지 않도록 뒤로 물러날 수 있는 거리를 구합니다.
export function cameraRoom(t, sx, sy, sz, dist) {
  for (let d = .5; d < dist; d += .1) { const x = t.x + sx * d, y = t.y + sy * d, z = t.z + sz * d; if (colliders.some((c) => c.tall > y && x > c.x0 - .12 && x < c.x1 + .12 && z > c.z0 - .12 && z < c.z1 + .12)) return Math.max(1.35, d - .1); }
  return dist;
}
export function resolve(p, r) { // p(x,z)를 상자 밖으로 밀어냅니다.
  let hit = false;
  for (let it = 0; it < 2; it++) for (const c of colliders) {
    if (c.off) continue;
    const nx = Math.max(c.x0, Math.min(p.x, c.x1)), nz = Math.max(c.z0, Math.min(p.z, c.z1)), dx = p.x - nx, dz = p.z - nz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue; hit = true;
    if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
    else { const e = [[p.x - c.x0 + r, -1, 0], [c.x1 - p.x + r, 1, 0], [p.z - c.z0 + r, 0, -1], [c.z1 - p.z + r, 0, 1]].sort((a, b) => a[0] - b[0])[0]; p.x += e[0] * e[1]; p.z += e[0] * e[2]; }
  }
  return hit;
}
const CS = .4, GW = 100, GH = 100, X0 = -20, Z0 = -17; let grid;
function buildGrid() {
  grid = new Uint8Array(GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const x = X0 + (i + .5) * CS, z = Z0 + (j + .5) * CS; if (colliders.some((c) => !doors.some((d) => d.col === c) && x > c.x0 - .3 && x < c.x1 + .3 && z > c.z0 - .3 && z < c.z1 + .3)) grid[j * GW + i] = 1; }
}
function nearFree(x, z) {
  const ci = Math.max(0, Math.min(GW - 1, Math.floor((x - X0) / CS))), cj = Math.max(0, Math.min(GH - 1, Math.floor((z - Z0) / CS)));
  let best = -1, bd = 1e9;
  for (let r = 0; r < 8 && best < 0; r++) for (let j = Math.max(0, cj - r); j <= Math.min(GH - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(GW - 1, ci + r); i++) { if (grid[j * GW + i]) continue; const d = (X0 + (i + .5) * CS - x) ** 2 + (Z0 + (j + .5) * CS - z) ** 2; if (d < bd) { bd = d; best = j * GW + i; } }
  return best;
}
export function findPath(ax, az, bx, bz) {
  if (!grid) buildGrid();
  const s = nearFree(ax, az), t = nearFree(bx, bz); if (s < 0 || t < 0) return [{ x: bx, z: bz }];
  const cost = new Float32Array(GW * GH).fill(1e9), from = new Int32Array(GW * GH).fill(-1), heap = [[0, s]], ti = t % GW, tj = (t / GW) | 0; cost[s] = 0;
  const push = (e) => { heap.push(e); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return r; };
  const done = new Uint8Array(GW * GH);
  while (heap.length) {
    const [, n] = pop(); if (n === t) break; if (done[n]) continue; done[n] = 1; const i = n % GW, j = (n / GW) | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= GW || b >= GH) continue; const m = b * GW + a; if (grid[m] || (di && dj && (grid[j * GW + a] || grid[b * GW + i]))) continue;
      const c = cost[n] + (di && dj ? 1.414 : 1); if (c < cost[m]) { cost[m] = c; from[m] = n; push([c + Math.hypot(a - ti, b - tj), m]); }
    }
  }
  const out = []; for (let n = t; n >= 0 && n !== s; n = from[n]) out.push({ x: X0 + (n % GW + .5) * CS, z: Z0 + (((n / GW) | 0) + .5) * CS });
  out.reverse(); out.push({ x: bx, z: bz }); return out;
}

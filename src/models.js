// 상품 모양. 모두 바닥이 y=0, 앞면이 +z 입니다.
import * as THREE from 'three';
import { Batch, MAT } from './geo.js';
import { PRODUCTS, byId } from './products.js';

// 과자 봉지처럼 가운데가 볼록한 봉투
function pouch(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d, 2, 4, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / h + .5, mid = Math.abs(p.getX(i)) < w * .1 ? 1 : .55;
    p.setZ(i, p.getZ(i) * (.12 + .88 * Math.pow(Math.max(0, Math.sin(Math.PI * t)), .6)) * mid);
    p.setX(i, p.getX(i) * (1 - .06 * Math.sin(Math.PI * t)));
  }
  g.computeVertexNormals();
  return g;
}
// 통조림·병처럼 둥근 면에 상표를 앞뒤로 두 번 붙입니다.
function wrap(b, id, r1, r2, h, y) { for (const a of [-.5, .5]) b.add(new THREE.CylinderGeometry(r1, r2, h, 6, 1, true, a * Math.PI, Math.PI), 0xffffff, { p: [0, y, 0], uv: id }); }
const PILE = [[0, 0, 0], [1, 0, .1], [-1, 0, .1], [.5, 0, 1.7], [-.5, 0, 1.7], [.5, 0, -1.6], [-.5, 0, -1.6], [0, 1.55, .3], [1, 1.5, .9], [-.9, 1.5, .7]];

const BUILD = {
  box(b, id, w, h, d) { b.box(w, h, d, 0xffffff, { p: [0, h / 2, 0], uv: id }); },
  bag(b, id, w, h, d) { b.add(pouch(w, h, d), 0xffffff, { p: [0, h / 2, 0], uv: id }); },
  tub(b, id, w, h, d) { b.box(w, h * .82, d, 0xffffff, { p: [0, h * .41, 0], uv: id }); b.box(w * 1.06, h * .18, d * 1.06, 0xffffff, { p: [0, h * .91, 0] }); b.box(w * .9, .002, d * .9, 0xffffff, { p: [0, h + .001, 0], uv: id }); },
  can(b, id, r, h) { wrap(b, id, r, r, h * .92, h / 2); b.cyl(r * .93, r * .93, h, 0xc9ced3, { p: [0, h / 2, 0] }); },
  cup(b, id, r, h) { wrap(b, id, r, r * .74, h, h / 2); b.cyl(r * 1.05, r * 1.05, .012, 0xf4f4f4, { p: [0, h, 0] }, 14); },
  carton(b, id) { b.box(.1, .2, .1, 0xffffff, { p: [0, .1, 0], uv: id }); b.cyl(.012, .071, .055, 0xe9f2fb, { p: [0, .227, 0], r: [0, Math.PI / 4, 0] }, 4); b.box(.1, .025, .012, 0x1467b3, { p: [0, .262, 0] }); },
  bottle(b, id, r, h, body) {
    b.lathe([[0, 0], [r * .92, 0], [r, h * .04], [r, h * .62], [r * .8, h * .74], [r * .32, h * .88], [r * .32, h * .93]], body, {}, 10);
    wrap(b, id, r * 1.03, r * 1.03, h * .32, h * .36);
    b.cyl(r * .4, r * .4, h * .08, 0xd8342a, { p: [0, h * .95, 0] }, 8);
  },
  cone(b, id) { wrap(b, id, .05, .008, .2, .1); b.sph(.05, 0xfff3d0, { p: [0, .2, 0], s: [1, .6, 1] }, 8, 5); },
  balls(b, id, color, r, n) {
    for (let i = 0; i < n; i++) {
      const [x, y, z] = n === 1 ? [0, 0, 0] : n === 3 ? [[-1, 0, 0], [1, 0, 0], [0, 0, 1.75]][i] : PILE[(i + (n === 5 ? 1 : 0)) % 10];
      const p = [x * r * (n === 1 ? 0 : 1.02) * (n > 5 ? 1.7 : 1), r * .95 + y * r, z * r - (n > 1 ? r * .5 : 0)];
      b.sph(r, color, { p, s: [1, .93, 1] }, 9, 6);
      b.cyl(.004, .004, .018, 0x5b4a24, { p: [p[0], p[1] + r * .95, p[2]] }, 4);
    }
    if (id === 'persimmon') for (const i of [0]) b.sph(.02, 0x6f8f3a, { p: [0, .06, 0] }, 5, 3);
  },
  long(b, id, color, r, len, n) {
    for (let i = 0; i < n; i++) b.cap(r, len - r * 2, color, { p: [0, r + (i > 3 ? r * 1.7 : 0), ((i % 4) - (Math.min(n, 4) - 1) / 2) * r * 2.1], r: [0, (i % 3 - 1) * .06, Math.PI / 2] });
  },
  leaf(b, id, color) {
    const c = new THREE.Color(color), l = c.clone().lerp(new THREE.Color(0xb8dc7a), .45);
    for (let i = 0; i < 9; i++) b.sph(.075, i % 2 ? c : l, { p: [Math.sin(i * 2.4) * .06, .035 + (i % 4) * .017, Math.cos(i * 2.4) * .055], s: [1, .22, .75], r: [Math.sin(i) * .5, i, Math.cos(i * 1.7) * .5] }, 7, 4);
  },
  cabbage(b) {
    b.sph(.115, 0xe6eeb0, { p: [0, .11, 0], s: [.92, .92, 1.45] });
    for (let i = 0; i < 6; i++) { const a = i * 1.047; b.sph(.09, i % 2 ? 0x6fa83c : 0x8dc152, { p: [Math.sin(a) * .075, .11 + Math.cos(a) * .055, -.05], s: [.7, .6, 1.5] }, 8, 5); }
    b.cyl(.05, .06, .05, 0xf7f7e8, { p: [0, .1, .16], r: [Math.PI / 2, 0, 0] }, 8);
  },
  radish(b) { b.cap(.06, .16, 0xf6f6ee, { p: [-.03, .062, 0], r: [0, 0, Math.PI / 2] }); b.sph(.061, 0xa8cf74, { p: [.07, .062, 0], s: [1.1, 1, 1] }); for (let i = 0; i < 4; i++) b.cap(.008, .09, 0x4d8f37, { p: [.17, .07 + i * .008, (i - 1.5) * .02], r: [0, (i - 1.5) * .2, Math.PI / 2 - .3] }); },
  leek(b) { for (let i = 0; i < 5; i++) { const z = (i - 2) * .026, y = .016 + (i % 2) * .02; b.cyl(.013, .013, .22, 0xf4f6e6, { p: [-.13, y, z], r: [0, 0, Math.PI / 2] }, 6); b.cyl(.013, .02, .3, 0x4c9a3d, { p: [.12, y + .005, z * 1.3], r: [0, 0, Math.PI / 2] }, 6); } b.box(.03, .055, .15, 0xd7362c, { p: [-.04, .028, 0] }); },
  carrot(b) { for (let i = 0; i < 4; i++) { b.cyl(.01, .027, .18, 0xf07a1e, { p: [0, .028 + (i > 2 ? .04 : 0), (i % 3 - 1) * .056], r: [0, 0, Math.PI / 2] }, 8); b.sph(.018, 0x4f9a3f, { p: [.095, .028 + (i > 2 ? .04 : 0), (i % 3 - 1) * .056] }, 5, 4); } },
  paprika(b) { for (let i = 0; i < 4; i++) { const a = i * 1.571 + .4; b.sph(.042, 0xf2b90f, { p: [Math.sin(a) * .024, .05, Math.cos(a) * .024], s: [1, 1.2, 1] }, 8, 6); } b.cyl(.007, .01, .035, 0x3f8a3a, { p: [0, .108, 0] }, 5); },
  broccoli(b) { b.cyl(.025, .02, .07, 0x9ac46a, { p: [0, .035, 0] }, 7); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? .045 : 0; b.sph(.036, i % 2 ? 0x2f7a34 : 0x3f8f40, { p: [Math.sin(a) * r, .095 + (i ? 0 : .02), Math.cos(a) * r] }, 6, 5); } },
  banana(b) { for (let i = 0; i < 5; i++) { const g = new THREE.TorusGeometry(.12, .02, 6, 8, 1.7); b.add(g, 0xf6d330, { p: [-.01, -.055 + .02, (i - 2) * .035], r: [(i - 2) * .12, 0, .72] }); } b.box(.03, .03, .1, 0x7a6a24, { p: [-.095, .05, 0] }); },
  grape(b) { for (let i = 0; i < 26; i++) { const t = i / 26, a = i * 2.4, r = .055 * (1 - t * .75); b.sph(.02, i % 3 ? 0xa9cf4d : 0xc4e06c, { p: [t * .19 - .09, .045 + Math.sin(a) * r * .6, Math.cos(a) * r] }, 6, 4); } b.cyl(.004, .004, .06, 0x7a5a2c, { p: [-.12, .06, 0], r: [0, 0, 1.2] }, 4); },
  pineapple(b) { b.sph(.075, 0xd99a2b, { p: [0, .1, 0], s: [1, 1.35, 1] }, 9, 8); for (let i = 0; i < 8; i++) b.cyl(.002, .016, .13, i % 2 ? 0x3f8a3a : 0x5aa548, { p: [Math.sin(i * .785) * .022, .24, Math.cos(i * .785) * .022], r: [Math.cos(i * .785) * .4, 0, -Math.sin(i * .785) * .4] }, 4); },
  eggs(b, id, nx, nz) { const s = .046; b.box(nx * s + .02, .03, nz * s + .02, 0x9a8f80, { p: [0, .015, 0] }); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) b.sph(.02, 0xdba679, { p: [(i - (nx - 1) / 2) * s, .045, (j - (nz - 1) / 2) * s], s: [1, 1.25, 1] }, 6, 5); },
  tray(b, id, color, kind) {
    b.box(.2, .025, .15, 0xf7f7f7, { p: [0, .0125, 0] });
    const c = new THREE.Color(color), k = c.clone().multiplyScalar(.82);
    if (kind === 'balls') for (let i = 0; i < 15; i++) b.sph(.021, i % 3 ? c : k, { p: [(i % 5 - 2) * .036, .038 + (i % 2) * .008, (Math.floor(i / 5) - 1) * .042] }, 6, 4);
    if (kind === 'berries') for (let i = 0; i < 12; i++) { const p = [(i % 4 - 1.5) * .045, .045, (Math.floor(i / 4) - 1) * .044]; b.cyl(.021, .006, .04, i % 2 ? c : k, { p, r: [Math.PI / 2, 0, 0] }, 7); b.box(.022, .008, .008, 0x4f9a3f, { p: [p[0], p[1] + .004, p[2] - .021] }); }
    if (kind === 'shrimp') for (let i = 0; i < 6; i++) b.add(new THREE.TorusGeometry(.026, .009, 5, 7, 3.6), i % 2 ? c : k, { p: [(i % 3 - 1) * .06, .035, i > 2 ? .036 : -.034], r: [Math.PI / 2, 0, i] });
    if (kind === 'abalone') for (let i = 0; i < 5; i++) { const p = [(i % 3 - 1) * .062 + (i > 2 ? .03 : 0), .03, i > 2 ? .036 : -.034]; b.sph(.031, c, { p, s: [1, .5, .75] }, 8, 5); b.sph(.02, 0xd7b98c, { p: [p[0], p[1] + .012, p[2]], s: [1, .4, .7] }, 7, 4); }
  },
  meat(b, id, color, fat, kind) {
    b.box(.21, .022, .16, 0x202326, { p: [0, .011, 0] });
    if (kind === 'strip') for (let i = 0; i < 4; i++) { const z = (i - 1.5) * .036; b.box(.18, .02, .013, color, { p: [0, .032, z - .009] }); b.box(.18, .021, .008, fat, { p: [0, .032, z + .002] }); b.box(.18, .02, .009, color, { p: [0, .032, z + .011] }); }
    if (kind === 'slab') for (let i = 0; i < 2; i++) { const x = (i - .5) * .094; b.sph(.05, color, { p: [x, .03, 0], s: [.92, .36, 1.35] }, 9, 5); for (let k = 0; k < 4; k++) b.box(.026 + (k % 2) * .014, .006, .005, fat, { p: [x + (k % 2 ? .008 : -.01), .0465, (k - 1.5) * .024], r: [0, .5 + k * .15, 0] }); b.box(.012, .02, .1, fat, { p: [x - .043, .03, 0], r: [0, .1, 0] }); }
    if (kind === 'cube') for (let i = 0; i < 12; i++) b.box(.036, .03, .036, i % 4 ? color : fat, { p: [(i % 4 - 1.5) * .046, .036, (Math.floor(i / 4) - 1) * .046], r: [.2 * (i % 3), i, 0] });
  },
  chicken(b) { const c = 0xf3cfa6; b.box(.24, .02, .2, 0xf7f7f7, { p: [0, .01, 0] }); b.sph(.08, c, { p: [0, .075, 0], s: [1.15, .82, 1] }); for (const s of [-1, 1]) { b.cap(.026, .06, c, { p: [.08, .06, s * .055], r: [0, s * .4, 1.2] }); b.cap(.014, .05, c, { p: [-.04, .08, s * .08], r: [.5 * s, 0, 1] }); } },
  fish(b, id, back, belly, len, r) {
    const k = len / 2 / r; b.sph(r, back, { p: [0, r * .62, -r * .12], s: [k, .6, 1] }, 12, 7); b.sph(r, belly, { p: [0, r * .56, r * .22], s: [k * .93, .58, .92] }, 12, 7);
    b.cyl(.001, r * 1.15, len * .16, back, { p: [len * .52, r * .5, 0], r: [0, 0, Math.PI / 2], s: [1, 1, 1] }, 4); b.sph(r * .17, 0x111111, { p: [-len * .4, r * 1.02, r * .1] }, 5, 4);
  },
  squid(b) { b.cyl(.012, .05, .2, 0xe9d5cf, { p: [-.05, .035, 0], r: [0, 0, Math.PI / 2], s: [.7, 1, 1] }, 9); b.box(.07, .008, .14, 0xd9b8b2, { p: [-.12, .035, 0], r: [0, .785, 0], s: [.8, 1, .55] }); b.sph(.032, 0xe2c6c0, { p: [.07, .03, 0] }); for (let i = 0; i < 6; i++) b.cap(.007, .11, 0xd9b8b2, { p: [.15, .012, (i - 2.5) * .014], r: [0, (i - 2.5) * -.13, Math.PI / 2] }); },
  crab(b) { b.sph(.06, 0x5d7280, { p: [0, .035, 0], s: [1.35, .5, .9] }); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) b.cap(.007, .06, 0x7d93a3, { p: [s * .1, .025, (i - 1) * .032], r: [0, s * (i - 1) * -.35, Math.PI / 2 + s * .25] }); b.cap(.014, .045, 0x7f6f9a, { p: [s * .085, .03, .07], r: [0, s * -.8, Math.PI / 2] }); } },
};

const geos = {};
export function buildModels() {
  for (const p of PRODUCTS) {
    const b = new Batch(); BUILD[p.model[0]](b, p.id, ...p.model.slice(1));
    const g = b.geometry(); g.computeBoundingBox(); geos[p.id] = g;
  }
}
export const geoOf = (id) => geos[id];
export function sizeOf(id) { return geos[id].boundingBox.getSize(new THREE.Vector3()); }
export function productMesh(id, max = 0) {
  const m = new THREE.Mesh(geos[id], MAT);
  if (max) { const s = sizeOf(id); m.scale.setScalar(Math.min(1, max / Math.max(s.x, s.y, s.z))); }
  m.userData.pid = id;
  return m;
}

// 화면 목록에 쓸 상품 사진을 한 장에 몰아서 찍습니다.
export let SPRITE = '';
const COLS = 12;
export function shootSprites(renderer) {
  const px = 96, rows = Math.ceil(PRODUCTS.length / COLS);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .01, 10);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9c2b8, 2.4)); const d = new THREE.DirectionalLight(0xffffff, 2); d.position.set(1, 2, 2); scene.add(d);
  const pr = renderer.getPixelRatio(), sz = renderer.getSize(new THREE.Vector2());
  renderer.setPixelRatio(1); renderer.setSize(COLS * px, rows * px, false);
  renderer.setClearColor(0, 0); renderer.setScissorTest(false); renderer.clear(); renderer.setScissorTest(true); renderer.autoClear = false;
  const c = new THREE.Vector3();
  PRODUCTS.forEach((p, i) => {
    const m = productMesh(p.id); scene.add(m);
    const s = sizeOf(p.id), R = s.length() / 2; geos[p.id].boundingBox.getCenter(c);
    const flat = s.y < s.z * .8; const el = flat ? .75 : .25;
    const D = R / Math.sin(.2) * .92; cam.position.set(c.x + D * .32, c.y + D * Math.sin(el), c.z + D * Math.cos(el)); cam.lookAt(c);
    const x = (i % COLS) * px, y = (rows - 1 - Math.floor(i / COLS)) * px;
    renderer.setViewport(x, y, px, px); renderer.setScissor(x, y, px, px); renderer.render(scene, cam); scene.remove(m);
  });
  SPRITE = renderer.domElement.toDataURL('image/png');
  document.documentElement.style.setProperty('--sprite', `url(${SPRITE})`);
  document.documentElement.style.setProperty('--sprite-size', `${COLS * 100}% ${rows * 100}%`);
  renderer.setScissorTest(false); renderer.autoClear = true; renderer.setPixelRatio(pr); renderer.setSize(sz.x, sz.y, false); renderer.setViewport(0, 0, sz.x, sz.y);
  spriteRows = rows;
}
let spriteRows = 1;
export function thumb(id) {
  const i = PRODUCTS.indexOf(byId[id]);
  return `<i class="thumb" style="background-position:${((i % COLS) / (COLS - 1)) * 100}% ${(Math.floor(i / COLS) / Math.max(1, spriteRows - 1)) * 100}%"></i>`;
}

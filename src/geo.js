// 여러 조각을 색칠해서 하나의 메시로 합치는 도구.
// 그리기 횟수를 줄여 가볍게 돌리기 위해, 매장·상품·사람이 모두 재질 하나(atlas)를 같이 씁니다.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PRODUCTS } from './products.js';

const N = 10, SIZE = 2048, CELL = SIZE / N;
const cells = {};
let ctx, used = 0;

function newCell(key, draw) {
  const i = used++, cx = (i % N) * CELL, cy = Math.floor(i / N) * CELL;
  ctx.save();
  ctx.beginPath(); ctx.rect(cx, cy, CELL, CELL); ctx.clip();
  ctx.translate(cx, cy); ctx.scale(CELL / 200, CELL / 200);
  draw(ctx);
  ctx.restore();
  const pad = 3 / SIZE;
  cells[key] = { x: cx / SIZE + pad, y: 1 - (cy + CELL) / SIZE + pad, w: 1 / N - pad * 2, h: 1 / N - pad * 2 };
}
export const uvOf = (key) => cells[key];

const FONT = '"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",sans-serif';
export const font = (w, px) => `${w} ${px}px ${FONT}`;

// 포장지 그림
const ART = {
  bowl(c, a) { el(c, 100, 150, 62, 14, '#0003'); c.fillStyle = '#fff'; c.beginPath(); c.arc(100, 128, 52, 0, Math.PI); c.fill(); el(c, 100, 128, 52, 15, '#e8572a'); el(c, 84, 126, 15, 7, '#ffd84a'); el(c, 116, 129, 13, 6, '#5fae3a'); },
  grain(c, a) { for (let i = 0; i < 14; i++) el(c, 50 + (i * 37) % 104, 122 + (i * 23) % 46, 10, 5, i % 2 ? '#fff7dd' : '#eacb84', i); },
  drop(c, a) { c.fillStyle = a; c.beginPath(); c.moveTo(100, 100); c.quadraticCurveTo(140, 150, 100, 172); c.quadraticCurveTo(60, 150, 100, 100); c.fill(); el(c, 90, 150, 7, 12, '#fff9'); },
  star(c, a) { c.strokeStyle = a; c.lineWidth = 9; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(100, 214 - i * 4, 66 + i * 19, Math.PI * 1.2, Math.PI * 1.8); c.stroke(); } },
  leaf(c, a) { for (const s of [-1, 0, 1]) { c.save(); c.translate(100 + s * 30, 145); c.rotate(s * .5); el(c, 0, 0, 16, 32, s ? '#4f9a3f' : '#78bf52'); c.restore(); } },
  cow(c, a) { el(c, 100, 142, 38, 30, '#fff'); el(c, 78, 128, 14, 11, '#222'); el(c, 100, 158, 24, 13, '#f5b7b1'); el(c, 88, 142, 4, 5, '#222'); el(c, 113, 142, 4, 5, '#222'); },
  berry(c, a) { for (const [x, y] of [[74, 140], [104, 128], [128, 148], [96, 158]]) { el(c, x, y, 18, 18, '#d8213c'); el(c, x - 5, y - 6, 4, 4, '#fff8'); } },
  fruit(c, a) { ['#ff8a1f', '#f5d61e', '#e0263a'].forEach((k, i) => { el(c, 66 + i * 34, 144 + (i % 2) * -10, 21, 21, k); el(c, 60 + i * 34, 136 + (i % 2) * -10, 5, 5, '#fff9'); }); },
  cheese(c, a) { c.fillStyle = '#ffb300'; c.fillRect(58, 118, 84, 50); el(c, 80, 138, 9, 9, '#e08e00'); el(c, 116, 150, 12, 12, '#e08e00'); el(c, 118, 126, 6, 5, '#e08e00'); },
  bean(c, a) { for (let i = 0; i < 7; i++) el(c, 58 + (i * 41) % 88, 124 + (i * 17) % 40, 12, 9, '#e6c56a', i); },
  fish(c, a) { el(c, 94, 145, 44, 19, '#8fb4c9'); c.fillStyle = '#6d97ae'; c.beginPath(); c.moveTo(130, 145); c.lineTo(160, 125); c.lineTo(160, 165); c.fill(); el(c, 68, 140, 5, 5, '#fff'); el(c, 67, 140, 2.5, 2.5, '#111'); },
  sausage(c, a) { for (let i = 0; i < 3; i++) { el(c, 72 + i * 28, 145, 12, 27, '#c9502d', .3); el(c, 67 + i * 28, 137, 3, 12, '#fff6', .3); } },
  bread(c, a) { c.fillStyle = '#c98540'; c.fillRect(64, 130, 72, 42); el(c, 100, 130, 40, 17, '#c98540'); c.fillStyle = '#fbe3b4'; c.fillRect(71, 134, 58, 32); },
  chili(c, a) { c.strokeStyle = '#ff5a3a'; c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.moveTo(68, 128); c.quadraticCurveTo(100, 178, 142, 142); c.stroke(); el(c, 66, 126, 9, 7, '#4f9a3f'); },
  egg(c, a) { el(c, 82, 145, 20, 26, '#fff'); el(c, 120, 150, 24, 18, '#fff'); el(c, 120, 150, 10, 10, '#ffb400'); },
  cup(c, a) { c.fillStyle = '#fff'; c.fillRect(70, 122, 54, 42); c.lineWidth = 8; c.strokeStyle = '#fff'; c.beginPath(); c.arc(126, 142, 13, -1.5, 1.5); c.stroke(); el(c, 97, 123, 27, 7, '#7a4522'); },
  shrimp(c, a) { c.strokeStyle = '#ff9a6a'; c.lineWidth = 20; c.lineCap = 'round'; c.beginPath(); c.arc(100, 150, 28, Math.PI * .9, Math.PI * 2.2); c.stroke(); el(c, 73, 144, 3, 3, '#111'); },
  potato(c, a) { for (const [x, y, r] of [[70, 146, .5], [102, 132, -.3], [132, 152, .3], [98, 162, 0]]) { el(c, x, y, 24, 15, '#f7cf5e', r); el(c, x, y, 18, 10, '#ffe48f', r); } },
  choco(c, a) { el(c, 100, 154, 46, 19, '#2e130a'); el(c, 100, 143, 46, 17, '#6a3218'); el(c, 88, 138, 15, 4, '#fff3'); },
  dumpling(c, a) { for (const x of [66, 100, 134]) { c.fillStyle = '#fff3d6'; c.beginPath(); c.arc(x, 158, 23, Math.PI, 0); c.fill(); c.strokeStyle = '#d9b98a'; c.lineWidth = 3; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(x + i * 7, 156); c.lineTo(x + i * 5, 143); c.stroke(); } } },
  pizza(c, a) { el(c, 100, 148, 46, 38, '#d98d3a'); el(c, 100, 148, 38, 31, '#ffd257'); for (const [x, y] of [[84, 138], [114, 140], [98, 160], [120, 158]]) el(c, x, y, 8, 7, '#c4281e'); },
  cone(c, a) { c.fillStyle = '#d9964a'; c.beginPath(); c.moveTo(78, 136); c.lineTo(122, 136); c.lineTo(100, 186); c.fill(); el(c, 100, 128, 25, 20, '#fffbe9'); el(c, 100, 112, 15, 13, '#fffbe9'); },
};
function el(c, x, y, rx, ry, f, r = 0) { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, r, 0, 7); c.fill(); }

function drawLabel(c, name, bg, fg, art) {
  c.fillStyle = bg; c.fillRect(0, 0, 200, 200);
  c.globalAlpha = .13; c.fillStyle = fg;
  c.beginPath(); c.moveTo(0, 118); c.quadraticCurveTo(100, 82, 200, 118); c.lineTo(200, 200); c.lineTo(0, 200); c.fill();
  c.globalAlpha = 1;
  ART[art]?.(c, fg);
  const lines = name.includes(' ') ? [name.slice(0, name.lastIndexOf(' ')), name.slice(name.lastIndexOf(' ') + 1)] : [name];
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
  const px = Math.min(lines.length > 1 ? 44 : 58, 172 / Math.max(...lines.map((l) => l.length)));
  c.font = font(900, px);
  lines.forEach((l, i) => c.fillText(l, 100, (lines.length > 1 ? 32 : 54) + i * px * 1.08));
}

const PATTERN = {
  leopard(c) { c.fillStyle = '#d9a55a'; c.fillRect(0, 0, 200, 200); for (let i = 0; i < 90; i++) { const x = (i * 61.8) % 200, y = (i * 37.7) % 200; el(c, x, y, 9, 7, '#2a1609', i); el(c, x + 1, y, 4.5, 3.5, '#a86a2a', i); } },
  floral(c) { c.fillStyle = '#fff'; c.fillRect(0, 0, 200, 200); const k = ['#e8427c', '#f2a81d', '#8a4bc9', '#e4572e']; for (let i = 0; i < 46; i++) { const x = (i * 71.3) % 200, y = (i * 43.1) % 200; for (let p = 0; p < 5; p++) el(c, x + Math.cos(p * 1.257) * 6, y + Math.sin(p * 1.257) * 6, 5, 5, k[i % 4]); el(c, x, y, 4, 4, '#ffe66b'); el(c, x + 14, y + 8, 6, 3, '#3f9a4a', .6); } },
  check(c) { c.fillStyle = '#fff'; c.fillRect(0, 0, 200, 200); c.fillStyle = '#0004'; for (let i = 0; i < 200; i += 25) { c.fillRect(i, 0, 11, 200); c.fillRect(0, i, 200, 11); } },
  stripe(c) { c.fillStyle = '#fff'; c.fillRect(0, 0, 200, 200); c.fillStyle = '#27375c'; for (let i = 0; i < 200; i += 22) c.fillRect(0, i, 200, 9); },
  tweed(c) { c.fillStyle = '#e9e2d8'; c.fillRect(0, 0, 200, 200); for (let i = 0; i < 1500; i++) { c.fillStyle = ['#b7a99a', '#fff', '#8d8078', '#d8c0b8'][i % 4]; c.fillRect((i * 61.8) % 200, (i * 23.3) % 200, 4, 2.4); } },
  quilt(c) { c.fillStyle = '#fff'; c.fillRect(0, 0, 200, 200); c.strokeStyle = '#0003'; c.lineWidth = 4; for (let i = -200; i < 400; i += 28) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 200, 200); c.moveTo(i + 200, 0); c.lineTo(i, 200); c.stroke(); } },
  zigzag(c) { const k = ['#ff2e93', '#12d6df', '#ffe600', '#7a2bff']; for (let r = 0; r < 12; r++) { c.strokeStyle = k[r % 4]; c.lineWidth = 19; c.beginPath(); for (let x = -20; x <= 220; x += 20) c.lineTo(x, r * 19 + ((x / 20) % 2 ? 9 : -9)); c.stroke(); } },
};

export let MAT, GLASS;
export function initAtlas() {
  const cv = document.createElement('canvas'); cv.width = cv.height = SIZE;
  ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, SIZE, SIZE);
  newCell('white', () => {});
  for (const k in PATTERN) newCell(k, PATTERN[k]);
  for (const p of PRODUCTS) {
    const s = p.model, a = s.slice(-3);
    if (typeof a[0] === 'string' && a[0][0] === '#') newCell(p.id, (c) => drawLabel(c, p.name, a[0], a[1], a[2]));
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  MAT = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
  GLASS = new THREE.MeshLambertMaterial({ color: 0xcfeaf2, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide });
}

const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export class Batch {
  constructor() { this.parts = []; }
  // o: { p:[x,y,z], r:[x,y,z], s:[x,y,z]|수, uv:'칸 이름' }
  add(geo, color = 0xffffff, o = {}) {
    let g = geo.clone();
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    const n = g.attributes.position.count;
    _c.set(color);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const uv = g.attributes.uv, u = cells[o.uv || 'white'];
    for (let i = 0; i < n; i++) {
      if (o.uv) uv.setXY(i, u.x + THREE.MathUtils.clamp(uv.getX(i), 0, 1) * u.w, u.y + THREE.MathUtils.clamp(uv.getY(i), 0, 1) * u.h);
      else uv.setXY(i, u.x + u.w / 2, u.y + u.h / 2);
    }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    _p.fromArray(o.p || [0, 0, 0]); _q.setFromEuler(_e.fromArray(o.r || [0, 0, 0]));
    if (typeof o.s === 'number') _s.setScalar(o.s); else _s.fromArray(o.s || [1, 1, 1]);
    g.applyMatrix4(_m.compose(_p, _q, _s));
    this.parts.push(g);
    return this;
  }
  box(w, h, d, color, o) { return this.add(new THREE.BoxGeometry(w, h, d), color, o); }
  cyl(r1, r2, h, color, o, seg = 12) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), color, o); }
  sph(r, color, o, a = 10, b = 7) { return this.add(new THREE.SphereGeometry(r, a, b), color, o); }
  cap(r, len, color, o) { return this.add(new THREE.CapsuleGeometry(r, len, 3, 8), color, o); }
  lathe(pts, color, o, seg = 14, a = 0, l = Math.PI * 2) { return this.add(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg, a, l), color, o); }
  geometry() { const g = mergeGeometries(this.parts); this.parts.forEach((p) => p.dispose()); this.parts = []; return g; }
  mesh(mat = MAT) { return new THREE.Mesh(this.geometry(), mat); }
}

// 글자 간판
export function textSign(w, h, draw, opt = {}) {
  const px = opt.px || 160, cv = document.createElement('canvas');
  cv.width = Math.round(w * px); cv.height = Math.round(h * px);
  const c = cv.getContext('2d'); draw(c, cv.width, cv.height);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: !!opt.alpha, side: opt.double ? THREE.DoubleSide : THREE.FrontSide }));
  m.userData = { ctx: c, tex: t };
  return m;
}

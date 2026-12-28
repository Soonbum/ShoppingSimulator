import * as THREE from 'three';
import './style.css';
import { initAtlas } from './geo.js';
import { buildModels, shootSprites } from './models.js';
import { buildStore, updateDoors, restock, alarmLamps, cameraRoom, LANES, laneScreen, STORE_NAME } from './store.js';
import { Person } from './person.js';
import { Shoppers, Guard } from './actors.js';
import { ShopperMode } from './shopper.js';
import { CashierMode } from './cashier.js';
import { $, h, updateSays, clearSays, closeModal, modal, modalOpen } from './ui.js';
import { unlock, setMuted, muted, startSiren, stopSiren, sfx } from './audio.js';

const canvas = $('#c'), touch = matchMedia('(pointer:coarse)').matches; if (touch) document.body.classList.add('touch');
const store = { get() { try { return JSON.parse(localStorage.getItem('shopping-sim') || '{}'); } catch { return {}; } }, set(v) { try { localStorage.setItem('shopping-sim', JSON.stringify(v)); } catch { /* 저장이 막힌 환경 */ } } };

const g = window.__sim = {
  scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(52, 1, .1, 90), keys: {}, joy: { x: 0, y: 0 }, dragging: false, tasks: [], mode: null, staff: {}, locked: false,
  cam: { yaw: Math.PI, pitch: .4, dist: 4, target: new THREE.Vector3(), fix: null, free: false, pos: new THREE.Vector3(), look: new THREE.Vector3() },
  look: { sex: 'f', age: 40, style: 'plain', role: 'shopper', ...store.get() },
  tween(d, f) { return new Promise((res) => this.tasks.push({ t: 0, d, f, res })); }, wait(d) { return this.tween(d, () => {}); },
  input() { const k = this.keys, x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), y = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); return x || y ? { x, y } : this.joy; },
  alarm(on) { this.locked = on; this.ring = on; $('#flash').classList.toggle('on', on); on ? startSiren() : stopSiren(); if (!on) alarmLamps.forEach((l) => l.material.color.set(0x55221f)); },
  wireHud() { const s = $('#snd'), t = () => (s.textContent = muted ? '소리 켜기' : '소리 끄기'); t(); s.onclick = () => { setMuted(!muted); t(); }; const q = $('#quit'); if (q) q.onclick = () => this.toStart(); joystick(); },
  clear() { this.tasks = []; this.alarm(false); clearSays(); closeModal(); this.mode?.dispose(); this.mode = null; this.preview?.dispose(); this.preview = null; this.joy = { x: 0, y: 0 }; this.guard.reset(); for (const l of LANES.slice(0, 3)) laneScreen(l, '어서 오세요', ''); for (const k in this.staff) if (k[0] === 'c') this.staff[k].mode = 'swing'; restock(); },
  start(role) { this.clear(); unlock(); $('#start').hidden = true; $('#hud').hidden = false; this.staff.c2.group.visible = role !== 'cashier'; const { sex, age, style } = this.look; this.mode = role === 'cashier' ? new CashierMode(this) : new ShopperMode(this, { sex, age, style }); this.snap = true; sfx.chime(); canvas.focus?.(); },
  toStart() { this.clear(); $('#hud').hidden = true; $('#hud').replaceChildren(); $('#start').hidden = false; this.staff.c2.group.visible = true; this.showPreview(); startCam(); this.snap = true; },
  // 안드로이드 뒤로 가기. 앱을 닫아도 되면 false 를 돌려줍니다.
  back() {
    if (!this.mode) return false;
    if ($('#leave')) { closeModal(); $('#leave').remove(); return true; }
    if (!modalOpen()) modal('<h2 id="leave">처음 화면으로 나갈까요?</h2><p>지금까지 한 내용은 사라져요.</p>', [{ t: '계속하기', cb: () => $('#leave')?.remove() }, { t: '나가기', p: true, cb: () => { $('#leave')?.remove(); this.toStart(); } }]);
    return true;
  },
  showPreview() { this.preview?.dispose(); const l = this.look; this.preview = new Person(l.role === 'cashier' ? { staff: 'cashier' } : { sex: l.sex, age: l.age, style: l.style }); this.preview.pos.set(-3.8, 0, 3.2); this.preview.heading = this.pvH ?? .25; this.scene.add(this.preview.group); },
};

function startCam() { const port = innerWidth < 760; g.cam.free = false; g.cam.fix = port ? { pos: new THREE.Vector3(-3.8, 1.35, 7.7), look: new THREE.Vector3(-3.8, -.25, 3.2) } : { pos: new THREE.Vector3(-3.9, 1.45, 6.5), look: new THREE.Vector3(-4.75, .98, 3.2) }; }

// ── 시작 화면
function startScreen() {
  const l = g.look, seg = (t, k, o, c = '') => `<div class="seg ${c}"><span>${t}</span><div>${o.map(([v, n]) => `<button data-k="${k}" data-v="${v}">${n}</button>`).join('')}</div></div>`;
  const el = h(`<div class="flyer"><header><h1>장보기 시뮬레이터</h1><p>${STORE_NAME}에 오신 것을 환영합니다</p></header><div class="in">${seg('누가 되어 볼까요?', 'role', [['shopper', '장보는 손님'], ['cashier', '마트 캐셔']], 'role')}
  <div id="opt" style="display:grid;gap:14px">${seg('성별', 'sex', [['f', '여성'], ['m', '남성']])}${seg('연령', 'age', [[20, '20대'], [40, '40대'], [60, '60대']])}${seg('패션', 'style', [['plain', '평범한 옷'], ['loud', '튀는 옷'], ['chic', '세련된 옷']])}</div>
  <p class="note" id="cn">2번 계산대를 맡습니다. 물건의 바코드를 찍고, 채소와 과일은 이름을 골라 입력한 뒤 카드 결제를 받으세요.</p><button class="go">시작하기</button>
  <p class="keys">${touch ? '왼쪽 원으로 걷고, 화면을 밀어 둘러보세요.' : '이동 WASD·방향키 / 뛰기 Shift / 둘러보기 마우스 끌기 / 담기 상품 클릭 또는 숫자키'}</p></div></div>`);
  const draw = () => { el.querySelectorAll('[data-k]').forEach((b) => b.setAttribute('aria-pressed', String(l[b.dataset.k]) === b.dataset.v)); $('#opt', el).hidden = l.role === 'cashier'; $('#opt', el).style.display = l.role === 'cashier' ? 'none' : 'grid'; $('#cn', el).hidden = l.role !== 'cashier'; };
  el.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { const k = b.dataset.k; l[k] = k === 'age' ? +b.dataset.v : b.dataset.v; store.set(l); draw(); g.showPreview(); unlock(); sfx.click(); }));
  $('.go', el).onclick = () => g.start(l.role); draw(); $('#start').replaceChildren(el);
}

// ── 입력
addEventListener('keydown', (e) => { if (e.target.closest?.('button') && ['Enter', 'Space'].includes(e.code)) { if (!g.mode || modalOpen()) return; e.preventDefault(); } if (e.repeat) return; g.keys[e.code] = true; if (g.mode && !modalOpen()) { if (/^Arrow|Space/.test(e.code)) e.preventDefault(); g.mode.onKey(e.code); } });
addEventListener('keyup', (e) => { g.keys[e.code] = false; if (e.code === 'Space' && g.mode && !modalOpen()) e.preventDefault(); }); addEventListener('blur', () => (g.keys = {}));
let drag = null; const ray = new THREE.Raycaster(), nd = new THREE.Vector2();
canvas.addEventListener('pointerdown', (e) => { if (drag) return; unlock(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0 }; canvas.setPointerCapture(e.pointerId); document.activeElement?.blur?.(); });
canvas.addEventListener('pointermove', (e) => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.m += Math.abs(dx) + Math.abs(dy); if (drag.m < 7) return; g.dragging = true; if (g.preview) g.pvH = g.preview.heading += dx * .012; else if (g.cam.free && !g.cam.fix) { g.cam.yaw -= dx * .0055; g.cam.pitch = THREE.MathUtils.clamp(g.cam.pitch + dy * .004, .08, 1.15); } });
const up = (e) => { if (!drag || drag.id !== e.pointerId) return; const tap = drag.m < 9 && e.type === 'pointerup'; drag = null; g.dragging = false; if (tap && g.mode && !modalOpen()) { nd.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(nd, g.camera); g.mode.click(ray); } };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => { if (g.cam.free) g.cam.dist = THREE.MathUtils.clamp(g.cam.dist + e.deltaY * .003, 2.2, 6.5); }, { passive: true });
function joystick() { const j = $('.joy'); if (!j) return; const i = $('i', j); let id = null; const mv = (e) => { if (e.pointerId !== id) return; const r = j.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 46, y = (e.clientY - r.top - r.height / 2) / 46; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } g.joy = { x, y: -y }; i.style.transform = `translate(${x * 34}px,${y * 34}px)`; }, end = (e) => { if (e.pointerId !== id) return; id = null; g.joy = { x: 0, y: 0 }; i.style.transform = ''; }; j.onpointerdown = (e) => { id = e.pointerId; j.setPointerCapture(id); mv(e); }; j.onpointermove = mv; j.onpointerup = j.onpointercancel = end; }

// ── 준비
const fail = (msg) => { const e = $('#load span'); if (e) e.textContent = msg; };
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) {
  fail('이 브라우저에서는 3D 화면(WebGL)을 쓸 수 없어요. 브라우저 설정에서 하드웨어 가속을 켜거나, 최신 크롬으로 열어 주세요.'); throw e;
}
let ratio = Math.min(devicePixelRatio || 1, touch ? 1.5 : 1.75); renderer.setPixelRatio(ratio);
function resize() { renderer.setSize(innerWidth, innerHeight, false); g.camera.aspect = innerWidth / innerHeight; g.camera.fov = innerWidth < innerHeight ? 62 : 52; g.camera.updateProjectionMatrix(); if (g.preview) startCam(); else g.mode?.view?.(); }
addEventListener('resize', resize);

function init() {
  initAtlas(); buildModels(); shootSprites(renderer);
  const s = g.scene; s.background = new THREE.Color(0xcfe3ee); s.add(new THREE.HemisphereLight(0xffffff, 0xd8cdbb, 2.1)); const sun = new THREE.DirectionalLight(0xfff6e6, 1.5); sun.position.set(5, 12, 8); s.add(sun);
  buildStore(s);
  const put = (k, staff, x, z, a, mode = 'swing') => { const p = new Person({ staff }); p.pos.set(x, 0, z); p.heading = a; p.mode = mode; s.add(p.group); g.staff[k] = p; };
  LANES.slice(0, 3).forEach((l, i) => put('c' + (i + 1), 'cashier', l.staff, l.scanZ, -Math.PI / 2)); put('butcher', 'butcher', -14.2, -15.4, 0, 'work'); put('fishman', 'fishman', -3.2, -15.4, 0, 'work');
  g.guard = new Guard(g); g.crowd = new Shoppers(g, touch ? 4 : 6); startScreen(); resize(); g.toStart(); $('#load').remove(); renderer.setAnimationLoop(frame);
}

const cp = new THREE.Vector3();
g.step = (dt) => {
  g.time = (g.time || 0) + dt;
  for (const t of [...g.tasks]) { if (!g.tasks.includes(t)) continue; t.t += dt; const k = Math.min(1, t.t / t.d); t.f(k); if (k >= 1) { g.tasks.splice(g.tasks.indexOf(t), 1); t.res(); } }
  g.mode?.update(dt); g.preview?.update(dt); for (const k in g.staff) if (g.staff[k].group.visible) g.staff[k].update(dt); g.guard.update(dt); g.crowd.update(dt);
  updateDoors(dt, [...g.crowd.positions(), ...(g.mode?.people() || [])], g.locked);
  if (g.ring) alarmLamps.forEach((l) => l.material.color.set(Math.sin(g.time * 14) > 0 ? 0xff1a1a : 0x55221f));
  const c = g.cam; let P, T; if (c.fix) { P = c.fix.pos; T = c.fix.look; } else { const q = Math.cos(c.pitch), sx = -Math.sin(c.yaw) * q, sy = Math.sin(c.pitch), sz = -Math.cos(c.yaw) * q, D = cameraRoom(c.target, sx, sy, sz, c.dist); P = cp.set(c.target.x + sx * D, c.target.y + sy * D, c.target.z + sz * D); T = c.target; P.x = THREE.MathUtils.clamp(P.x, -19.5, 19.5); P.y = Math.min(P.y, 5); P.z = c.target.z > 17 ? Math.max(17.4, P.z) : THREE.MathUtils.clamp(P.z, -16.5, 16.6); }
  const k = g.snap ? 1 : 1 - Math.exp(-dt * (c.fix ? 4 : 11)); g.snap = false; c.pos.lerp(P, k); c.look.lerp(T, k); g.camera.position.copy(c.pos); g.camera.lookAt(c.look); updateSays(dt, g.camera);
};
let last = 0, slow = 0; g.Person = Person; g.render = () => renderer.render(g.scene, g.camera); g.renderer = renderer;
function frame(t) {
  if (g.paused) return; const raw = (t - last) / 1000 || .016, dt = Math.min(.05, raw); last = t; g.step(dt); g.render();
  // 느린 기기에서는 해상도를 조금씩 낮춥니다.
  slow = raw > .033 && raw < .5 ? slow + 1 : Math.max(0, slow - 2); if (slow > 50 && ratio > .8) { ratio = Math.max(.8, ratio - .25); renderer.setPixelRatio(ratio); resize(); slow = 0; }
}
setTimeout(() => { try { init(); } catch (e) { fail('게임을 불러오지 못했어요. 새로고침해 주세요.'); throw e; } }, 30);

// 손님 모드: 장보기 → 계산 → 퇴장 (계산 안 하고 나가면 경보)
import * as THREE from 'three';
import { Person } from './person.js';
import { LANES, GATE_Z, STORE_NAME, resolve, slots, takeFrom, putBack, productMeshes, cartShape, laneScreen, colliders } from './store.js';
import { productMesh, thumb } from './models.js';
import { Batch } from './geo.js';
import { Belt, bagMesh } from './actors.js';
import { won, linePrice, itemLabel, byId } from './products.js';
import { $, h, toast, modal, closeModal, modalOpen, say } from './ui.js';
import { sfx } from './audio.js';

const V = THREE.Vector3;
export class ShopperMode {
  constructor(g, look) {
    this.g = g; this.cart = new Map(); this.paid = []; this.caught = 0; this.st = 'free'; this.near = []; this.key = '';
    this.p = new Person(look); this.p.pos.set(-13, 0, 12.4); this.p.heading = Math.PI; this.p.mode = 'push'; g.scene.add(this.p.group);
    const b = new Batch(); cartShape(b); this.cartObj = new THREE.Group(); this.cartObj.add(b.mesh()); this.load = new THREE.Group(); this.cartObj.add(this.load); g.scene.add(this.cartObj);
    g.cam.yaw = Math.PI; g.cam.pitch = .4; g.cam.dist = innerWidth < innerHeight ? 5 : 4.1; g.cam.free = true; g.cam.fix = null;
    const hud = $('#hud'); hud.className = ''; hud.replaceChildren(h(`<div class="top"><button class="ic" id="quit">처음으로</button><button class="ic" id="snd"></button></div>`), h('<canvas class="map" width="300" height="300"></canvas>'),
      h('<div class="basket"><button aria-expanded="true"><span>장바구니</span><b>0원</b></button><ul></ul></div>'), h('<div class="shelf"></div>'), h('<button class="act" hidden></button>'), h('<div class="joy"><i></i></div>'));
    g.wireHud(); this.open = innerWidth > 760; $('.basket>button').onclick = () => { this.open = !this.open; this.drawCart(); }; $('.act').onclick = () => this.act?.();
    this.map = $('.map').getContext('2d'); this.drawCart();
    g.wait(.4).then(() => toast('카트를 밀고 들어가서 장을 보세요. 진열대에 다가가면 상품이 보여요.', false, 5));
  }
  get count() { let n = 0; for (const l of this.cart.values()) n += l.qty; return n; }
  get total() { let n = 0; for (const l of this.cart.values()) n += l.qty * linePrice(l.p, l.grams); return n; }

  update(dt) {
    const g = this.g, p = this.p, c = this.cartObj; let v = 0;
    if (this.st === 'free' || this.st === 'chase') {
      const i = modalOpen() ? { x: 0, y: 0 } : g.input(), len = Math.min(1, Math.hypot(i.x, i.y));
      if (len > .08) {
        const y = g.cam.yaw, dx = Math.sin(y) * i.y - Math.cos(y) * i.x, dz = Math.cos(y) * i.y + Math.sin(y) * i.x, a = Math.atan2(dx, dz); p.turn(a, dt, 7);
        v = len * (g.keys.ShiftLeft || g.keys.ShiftRight ? 5.2 : 3.1); const face = Math.max(.15, Math.cos(a - p.heading)); v *= face; p.pos.x += Math.sin(p.heading) * v * dt; p.pos.z += Math.cos(p.heading) * v * dt;
        if (!g.dragging) { let d = (p.heading - y) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; if (Math.abs(d) < 2.4) g.cam.yaw += d * (1 - Math.exp(-dt * 1.5)); }
      }
      const x0 = p.pos.x, z0 = p.pos.z; resolve(p.pos, .3); const q = { x: p.pos.x + Math.sin(p.heading) * .98, z: p.pos.z + Math.cos(p.heading) * .98 }, qx = q.x, qz = q.z; resolve(q, .36); p.pos.x += q.x - qx; p.pos.z += q.z - qz; resolve(p.pos, .28);
      p.pos.z = Math.min(p.pos.z, 21); c.position.set(p.pos.x + Math.sin(p.heading) * .98, 0, p.pos.z + Math.cos(p.heading) * .98); c.rotation.y = p.heading;
      g.cam.target.set(p.pos.x + Math.sin(p.heading) * .4, 1.25, p.pos.z + Math.cos(p.heading) * .4);
      if (this.st === 'free') { this.scanNear(); if (this.count && Math.max(p.pos.z, c.position.z) > GATE_Z + .3) this.alarm(); else if (p.pos.z > 18.1) this.finish(); }
    }
    p.speed += (v - p.speed) * (1 - Math.exp(-dt * 12)); p.update(dt); this.belt?.update(dt);
    if ((this.mt = (this.mt || 0) - dt) < 0) { this.mt = .12; this.drawMap(); }
  }

  // ── 진열대 앞 상품 카드
  scanNear() {
    const p = this.p.pos, c = this.cartObj.position, best = new Map();
    for (const s of slots) { const nx = Math.sin(s.ry), nz = Math.cos(s.ry); if ((p.x - s.pos.x) * nx + (p.z - s.pos.z) * nz < .1) continue; const d = Math.min(Math.hypot(p.x - s.pos.x, p.z - s.pos.z), Math.hypot(c.x - s.pos.x, c.z - s.pos.z) + .1); if (d < 2.15 && (!best.has(s.id) || best.get(s.id).d > d)) best.set(s.id, { s, d }); }
    this.near = [...best.values()].sort((a, b) => a.d - b.d).slice(0, 8).sort((a, b) => slots.indexOf(a.s) - slots.indexOf(b.s)).map((k) => k.s);
    const lane = LANES.find((l) => Math.abs(p.x - l.pass) < 1.3 && p.z > 5.2 && p.z < 9.4), li = LANES.indexOf(lane); this.act = null; let label = '';
    if (lane && this.count) { if (li < 2) { label = `${li + 1}번 계산대에서 계산하기${document.body.classList.contains('touch') ? '' : ' (E)'}`; this.act = () => this.checkout(lane); } else label = li === 2 ? '다른 손님 계산 중이에요. 1·2번으로 가 주세요' : '쉬는 계산대예요. 1·2번으로 가 주세요'; }
    const k = this.near.map((s) => s.id).join() + label; if (k === this.key) return; this.key = k;
    const a = $('.act'); a.hidden = !label; a.textContent = label;
    $('.shelf').replaceChildren(...this.near.map((s, i) => { const q = byId[s.id], e = h(`<button class="tag" title="${q.name}"><span class="nm">${q.name}</span><kbd>${i + 1}</kbd>${thumb(q.id)}<small>${q.per100 ? '100g당' : q.spec}</small><b>${won(q.price)}</b></button>`); e.onclick = () => this.pick(s); return e; }));
  }
  pick(slot, index = -1) {
    const q = byId[slot.id]; if (this.st !== 'free') return;
    if (!q.per100) return this.add(slot, 0, index);
    const f = q.cat === 'meat'; let gr = 600; const st = this.g.staff[f ? 'butcher' : 'fishman']; say(st, f ? '고기 얼마나 드릴까요?' : '싱싱한 놈으로 골라 드릴게요!', 3);
    modal(`<h2>${f ? '정육점' : '수산물 코너'}에서 주문하기</h2><div class="wt">${thumb(q.id)}<div>${q.name}<br><small>100g당 ${won(q.price)}</small><b></b></div></div><div class="gr">${[200, 300, 400, 500, 600, 800, 1000, 1500].map((x) => `<button data-g="${x}">${x < 1000 ? x + 'g' : x / 1000 + 'kg'}</button>`).join('')}</div>`,
      [{ t: '그만두기' }, { t: '담아 주세요', p: true, cb: () => { this.add(slot, gr, index); say(st, '맛있게 드세요!'); } }], (b) => { const dr = () => { $('b', b).textContent = won(linePrice(q, gr)); b.querySelectorAll('[data-g]').forEach((e) => e.setAttribute('aria-pressed', +e.dataset.g === gr)); }; b.querySelectorAll('[data-g]').forEach((e) => (e.onclick = () => { gr = +e.dataset.g; sfx.click(); dr(); })); dr(); });
  }
  add(slot, grams, index) {
    if (this.st !== 'free') return;
    if (this.count >= 60) return toast('카트가 가득 찼어요. 계산하고 다시 와 주세요.', true);
    const q = byId[slot.id], from = takeFrom(slot, index); if (!from) return toast(`${q.name}은(는) 다 팔렸어요.`, true);
    const k = q.id + '|' + grams, l = this.cart.get(k) || { p: q, grams, qty: 0 }; l.qty++; this.cart.set(k, l); sfx.pick(); this.p.reach = 1; this.drawCart(); toast(`${itemLabel(q, grams)} 담았어요 · ${won(linePrice(q, grams))}`, false, 1.6);
    const m = productMesh(q.id, .3); this.g.scene.add(m); this.g.tween(.42, (t) => { m.position.lerpVectors(from, this.cartObj.position, t); m.position.y = THREE.MathUtils.lerp(from.y, .75, t) + Math.sin(t * Math.PI) * .4; if (t === 1) { m.removeFromParent(); this.drawLoad(); } });
  }
  remove(k) { const l = this.cart.get(k); if (!l || this.st !== 'free') return; if (--l.qty <= 0) this.cart.delete(k); putBack(l.p.id); sfx.drop(); this.drawCart(); this.drawLoad(); }
  drawCart() {
    $('.basket>button b').textContent = won(this.total); $('.basket>button span').textContent = `장바구니 ${this.count}개`; const u = $('.basket ul'); u.hidden = !this.open;
    if (!this.cart.size) return u.replaceChildren(h(`<li class="empty">${this.paid.length ? '계산을 마쳤어요. 출구로 나가면 끝!' : '아직 담은 물건이 없어요.'}</li>`));
    u.replaceChildren(...[...this.cart].reverse().map(([k, l]) => { const e = h(`<li>${thumb(l.p.id)}<div>${itemLabel(l.p, l.grams)}<small>${won(linePrice(l.p, l.grams) * l.qty)}</small></div><span class="qt"><button aria-label="${l.p.name} 하나 빼기">−</button><em>${l.qty}</em><button aria-label="${l.p.name} 하나 더">+</button></span></li>`), b = e.querySelectorAll('button'); b[0].onclick = () => this.remove(k); b[1].onclick = () => { const s = slots.find((x) => x.id === l.p.id); this.add(s, l.grams, -1); }; return e; }));
  }
  drawLoad() {
    this.load.clear(); let n = 0; const top = this.paid.length ? .32 : 0;
    if (this.paid.length) { const b = bagMesh(); b.position.set(0, .53, .16); this.load.add(b); if (this.paid.length > 10) { const d = bagMesh(); d.position.set(0, .53, -.2); d.scale.setScalar(.85); this.load.add(d); } }
    for (const l of this.cart.values()) for (let i = 0; i < l.qty && n < 30; i++, n++) { const m = productMesh(l.p.id, .24); m.position.set(((n % 3) - 1) * .15, .535 + top + Math.floor(n / 12) * .13, .28 - (Math.floor(n / 3) % 4) * .19); m.rotation.y = n * 1.3; this.load.add(m); }
  }

  // ── 화면 클릭으로 고르기
  click(ray) {
    if (this.st !== 'free') return; const hit = ray.intersectObjects(productMeshes())[0]; if (!hit) return;
    const s = hit.object.userData.slotOf[hit.instanceId]; if (!s) return; const d = Math.min(Math.hypot(s.pos.x - this.p.pos.x, s.pos.z - this.p.pos.z), Math.hypot(s.pos.x - this.cartObj.position.x, s.pos.z - this.cartObj.position.z));
    if (d > 2.6) return toast(`${byId[s.id].name} · ${won(byId[s.id].price)} — 조금 더 가까이 가야 담을 수 있어요.`); this.pick(s, hit.instanceId);
  }
  onKey(code) { if (modalOpen()) return; if (code === 'KeyE') { if (this.act) this.act(); else if (this.near[0]) this.pick(this.near[0]); } const n = /^(?:Digit|Numpad)(\d)$/.exec(code); if (n && this.near[n[1] - 1]) this.pick(this.near[n[1] - 1]); }

  // ── 계산
  async checkout(lane) {
    const g = this.g; if (this.st !== 'free') return; this.st = 'pay'; this.key = null; this.act = null; const li = LANES.indexOf(lane), who = g.staff['c' + (li + 1)], p = this.p; $('#hud').classList.add('busy');
    p.mode = 'swing'; p.pos.set(lane.pass + .12, 0, 8.55); p.heading = Math.PI / 2; this.cartObj.position.set(lane.pass, 0, 7.1); this.cartObj.rotation.y = 0;
    const port = innerWidth < 760; g.cam.fix = { pos: new V(lane.x - 2.5, 2.45, 10.9), look: new V(lane.x + (port ? .1 : .55), port ? .55 : 1.0, 8.75) };
    const flat = []; for (const l of this.cart.values()) for (let i = 0; i < l.qty; i++) flat.push({ p: l.p, grams: l.grams });
    this.load.clear(); this.belt = new Belt(g, lane, flat); p.reach = 1; say(who, '어서 오세요, 고객님~', 2.4);
    const pos = h(`<section class="pos"><h2><span>${li + 1}번 계산대</span><span id="pn">0개</span></h2><ol></ol><div class="sum"><span>합계</span><b>0원</b></div><div class="ctl"><p>캐셔가 바코드를 찍고 있어요.</p></div></section>`); $('#hud').append(pos);
    const ol = $('ol', pos), ctl = $('.ctl', pos); let sum = 0, n = 0; const lines = [];
    const put = (label, price, tf) => { sum += price; n++; const last = lines.at(-1); if (last && last.label === label) { last.q++; last.li.replaceChildren(...rowOf(label, last.q, price)); } else { const li2 = document.createElement('li'); li2.append(...rowOf(label, 1, price)); ol.append(li2); lines.push({ label, price, q: 1, tf, li: li2 }); } ol.scrollTop = 1e6; $('.sum b', pos).textContent = won(sum); $('#pn', pos).textContent = n + '개'; laneScreen(lane, label, won(price)); };
    await g.wait(1.1); who.mode = 'scan'; const sec = Math.max(.2, Math.min(.8, 13 / flat.length));
    while (this.belt.items.length) await this.belt.scan(this.belt.items[0], sec, (it) => { sfx.scan(); put(itemLabel(it.p, it.grams), it.price, it.p.taxFree); });
    who.mode = 'swing'; laneScreen(lane, '합계', won(sum));
    // 봉투
    say(who, '봉투 필요하세요?', 6);
    const bag = await new Promise((res) => { ctl.replaceChildren(h('<p>“봉투 필요하세요?”</p>'), h('<div class="two"><button>종량제 20L · 490원</button><button>괜찮아요</button></div>')); const b = ctl.querySelectorAll('button'); b[0].onclick = () => res(true); b[1].onclick = () => res(false); });
    if (bag) { sfx.scan(); put('종량제봉투 20L', 490, true); laneScreen(lane, '합계', won(sum)); }
    say(who, `${won(sum)}입니다. 카드 꽂아 주세요~`, 7);
    await this.payUI(ctl, sum, () => { p.mode = 'pay'; });
    who.mode = 'scan'; sfx.print(); say(who, '감사합니다. 또 오세요!', 4); await g.wait(.9); who.mode = 'swing'; p.mode = 'swing';
    this.paid.push(...lines); this.spent = (this.spent || 0) + sum; this.cart.clear();
    modal(receipt(lines, sum, li + 1) + '', [{ t: '영수증 받기', p: true, cb: () => this.leaveLane(lane, pos) }]);
  }
  payUI(ctl, sum, onIn) {
    return new Promise((res) => {
      const w = h(`<div class="pay"><button class="card" aria-label="카드 꽂기">내 카드</button><div class="term"><div>${won(sum)}<br>카드를 꽂으세요</div></div></div>`); ctl.replaceChildren(h('<p>카드를 아래 단말기로 끌어다 꽂으세요. 눌러도 돼요.</p>'), w); const c = $('.card', w), scr = $('.term div', w); let s = null, done = false;
      const go = async () => { if (done) return; done = true; onIn(); c.classList.add('in'); c.style.transform = 'translateY(40px)'; sfx.click(); scr.innerHTML = '읽는 중…<br>카드를 빼지 마세요'; await this.g.wait(1.7); sfx.card(); scr.innerHTML = '승인되었습니다<br>카드를 빼 주세요'; c.style.transform = 'translateY(0)'; await this.g.wait(.8); res(); };
      c.onpointerdown = (e) => { if (done) return; s = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); };
      c.onpointermove = (e) => { if (s && !done) { const dy = e.clientY - s[1]; c.style.transform = `translate(${e.clientX - s[0]}px,${dy}px)`; if (dy > 34 && Math.abs(e.clientX - s[0]) < 60) go(); } };
      c.onpointerup = () => { s = null; if (!done) c.style.transform = ''; }; c.onclick = go;
    });
  }
  leaveLane(lane, pos) {
    pos.remove(); this.belt.dispose(); this.belt = null; laneScreen(lane, '어서 오세요', ''); $('#hud').classList.remove('busy'); this.g.cam.fix = null; this.g.cam.yaw = 0; const p = this.p; p.mode = 'push'; p.pos.set(lane.pass, 0, 10.6); p.heading = 0; this.st = 'free'; this.key = null; this.drawCart(); this.drawLoad(); sfx.done(); toast('계산 끝! 출구로 나가면 장보기가 끝나요.', false, 4);
  }

  // ── 도난 경보
  alarm() {
    const g = this.g; this.st = 'chase'; this.caught++; g.alarm(true); toast('삐익— 계산하지 않은 상품이 있습니다!', true, 4); say(g.guard.p, '거기 고객님, 잠깐만요!', 3); $('.shelf').replaceChildren(); $('.act').hidden = true; this.key = null;
    g.guard.chase(this.p.pos, () => {
      this.st = 'caught'; const p = this.p, q = g.guard.p; p.mode = 'sorry'; p.speed = 0; p.face(q.pos.x, q.pos.z); const mid = new V((p.pos.x + q.pos.x) / 2, 1.15, (p.pos.z + q.pos.z) / 2), a = Math.atan2(q.pos.x - p.pos.x, q.pos.z - p.pos.z) + Math.PI / 2; let cx = Math.sin(a), cz = Math.cos(a); if (cz > 0) { cx = -cx; cz = -cz; }
      g.cam.fix = { pos: new V(mid.x + cx * 3, 1.9, mid.z + cz * 3), look: mid }; $('#hud').classList.add('busy'); say(q, '계산 안 하신 물건이 있으시네요.', 5); g.wait(1.6).then(() => { g.alarm(false);
        modal(`<h2>경비원에게 잡혔습니다</h2><p>계산하지 않은 상품 <b>${this.count}개, ${won(this.total)}</b>어치가 카트에 있어요. ${this.caught > 1 ? `벌써 ${this.caught}번째예요. ` : ''}돌아가서 계산하시겠어요?</p>`, [{ t: '물건 두고 나가기', cb: () => { this.gaveUp = true; for (const l of this.cart.values()) for (let i = 0; i < l.qty; i++) putBack(l.p.id); this.cart.clear(); this.finish(); } }, { t: '계산하러 가기', p: true, cb: () => this.backToLane() }]); });
    });
  }
  backToLane() { const g = this.g, p = this.p; g.guard.home(); g.cam.fix = null; g.cam.yaw = 0; p.mode = 'push'; p.pos.set(LANES[0].pass, 0, 5); p.heading = 0; this.st = 'free'; $('#hud').classList.remove('busy'); toast('1번 계산대 앞이에요. 앞으로 가서 계산해 주세요.'); }

  finish() {
    if (this.st === 'end') return; this.st = 'end'; this.g.guard.home(); $('#hud').classList.add('busy'); const n = this.paid.reduce((a, l) => a + l.q, 0);
    if (n) sfx.done(); const why = this.caught ? `<p>경보가 ${this.caught}번 울렸어요. 다음엔 꼭 계산하고 나가요!</p>` : '';
    modal(n ? `<h2>장보기를 마쳤어요</h2><p>오늘 ${n}개를 사고 <b>${won(this.spent)}</b>을 썼어요.</p>${why}` : `<h2>빈손으로 나왔어요</h2><p>${this.gaveUp ? '물건은 모두 돌려놓았어요.' : '이번엔 아무것도 사지 않았네요.'}</p>${why}`, [{ t: '처음으로', cb: () => this.g.toStart() }, { t: '다시 장보기', p: true, cb: () => this.g.start('shopper') }]);
  }

  drawMap() {
    const c = this.map, S = 300 / 40, X = (x) => (x + 20) * S, Z = (z) => (z + 17) * S + 8; c.clearRect(0, 0, 300, 300); c.fillStyle = '#b9b0a0'; for (const k of colliders) if (!('off' in k)) c.fillRect(X(k.x0), Z(k.z0), (k.x1 - k.x0) * S, (k.z1 - k.z0) * S);
    c.font = '800 19px Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif'; c.textAlign = 'center'; for (const [t, x, z, k] of [['정육', -14.2, -14.6, '#a3161b'], ['수산', -3.2, -14.6, '#176a9c'], ['유제품', 8, -14, '#1467b3'], ['신선', -14.3, 4, '#2f8f3e'], ['가공·과자', -1.6, 2.2, '#c4161c'], ['빙과', 13, -2.2, '#1aa0c8'], ['냉동', 16.4, -11.6, '#123c6b'], ['계산대', 0, 6.4, '#333'], ['입구', -13, 13, '#2f8f3e'], ['출구', 0, 13.6, '#d8191f']]) { c.fillStyle = k; c.fillText(t, X(x), Z(z)); }
    const p = this.p; c.save(); c.translate(X(p.pos.x), Z(p.pos.z)); c.rotate(-p.heading); c.fillStyle = '#d8191f'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 13); c.lineTo(9, -8); c.lineTo(-9, -8); c.closePath(); c.stroke(); c.fill(); c.restore();
  }
  people() { return [this.p.pos]; }
  dispose() { this.p.dispose(); this.cartObj.removeFromParent(); this.belt?.dispose(); }
}
function rowOf(label, q, price) { const a = document.createElement('span'), b = document.createElement('span'); a.textContent = label + (q > 1 ? ` × ${q}` : ''); b.textContent = won(price * q); return [a, b]; }
export function receipt(lines, sum, lane) {
  const free = lines.reduce((a, l) => a + (l.tf ? l.price * l.q : 0), 0), tax = sum - free, vat = tax - Math.round(tax / 1.1), d = new Date(), z = (n) => String(n).padStart(2, '0');
  return `<div class="rc"><h3>${STORE_NAME}</h3><div class="c">${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())} · ${lane}번 계산대<br>게임 속 영수증입니다</div><table>${lines.map((l) => `<tr><td>${l.tf ? '*' : ''}${l.label}${l.q > 1 ? ' × ' + l.q : ''}</td><td>${won(l.price * l.q)}</td></tr>`).join('')}</table><table><tr><td>* 면세 물품</td><td>${won(free)}</td></tr><tr><td>과세 물품</td><td>${won(tax - vat)}</td></tr><tr><td>부가세</td><td>${won(vat)}</td></tr><tr class="t"><td>합계</td><td>${won(sum)}</td></tr><tr><td>신용카드 결제</td><td>${won(sum)}</td></tr></table></div>`;
}

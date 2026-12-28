// 캐셔 모드: 2번 계산대에서 손님 물건을 찍고 카드 결제를 받습니다.
import * as THREE from 'three';
import { Walker, Belt } from './actors.js';
import { Person, randomLook } from './person.js';
import { LANES, GATE_Z, laneScreen } from './store.js';
import { thumb } from './models.js';
import { PRODUCTS, byId, won, itemLabel } from './products.js';
import { $, h, toast, modal, closeModal, modalOpen, say } from './ui.js';
import { sfx } from './audio.js';

const V = THREE.Vector3, rnd = (n) => Math.floor(Math.random() * n), L = LANES[1], QZ = [8.55, 6.1, 4.9, 3.7];
export class CashierMode {
  constructor(g) {
    this.g = g; this.q = []; this.served = 0; this.sales = 0; this.stars = []; this.next = 0; this.thiefT = 50; this.front = false; this.st = 'wait';
    this.p = new Person({ staff: 'cashier' }); this.p.pos.set(L.staff, 0, L.scanZ); this.p.heading = -Math.PI / 2; g.scene.add(this.p.group); this.view();
    const hud = $('#hud'); hud.className = 'wide'; hud.replaceChildren(h('<div class="top"><button class="ic" id="end">근무 마치기</button><button class="ic" id="vw">시점 바꾸기</button><button class="ic" id="snd"></button><div class="stat"></div></div>'),
      h('<section class="pos"><h2><span>2번 계산대</span><span id="pn"></span></h2><ol></ol><div class="sum"><span>합계</span><b>0원</b></div><div class="ctl"></div></section>'));
    g.wireHud(); $('#end').onclick = () => this.finish(); $('#vw').onclick = () => { this.front = !this.front; this.view(); }; this.stat(); this.idle(); g.wait(.4).then(() => toast('손님이 오면 벨트 위 물건을 눌러 바코드를 찍으세요.', false, 5));
  }
  view() { const port = innerWidth < 760, off = port ? 0 : .55; this.g.cam.free = false; this.g.cam.fix = this.front ? { pos: new V(L.x - 2.5, 2.3, 10.4), look: new V(L.x + .4, port ? .6 : 1.05, 8.9 - off * .4) } : { pos: new V(L.x + 2.35, 2.75, 10.3), look: new V(L.x - .15, port ? .35 : .95, 8.55 - off) }; }
  stat() { const a = this.stars.length ? this.stars.reduce((x, y) => x + y, 0) / this.stars.length : 5; $('.stat').innerHTML = `<span>응대한 손님<b>${this.served}명</b></span><span>매출<b>${won(this.sales)}</b></span><span>만족도<b>★ ${a.toFixed(1)}</b></span>`; this.avg = a; }
  ctl(msg, ...btn) { const c = $('.pos .ctl'); c.replaceChildren(h('<p></p>'), ...btn.map(([t, cb, p]) => { const b = h(`<button class="${p ? 'p' : ''}">${t}</button>`); b.onclick = cb; return b; })); $('p', c).textContent = msg; }
  idle() { $('.pos ol').replaceChildren(); $('.sum b').textContent = won(0); $('#pn').textContent = ''; this.ctl('다음 손님을 기다리고 있어요.'); laneScreen(L, '어서 오세요', ''); }

  spawn() {
    const w = new Walker(this.g.scene, randomLook(), L.pass + (Math.random() - .5) * 4, 2.2); w.addBasket(); w.max = 1.7; const n = 3 + rnd(5), pool = PRODUCTS.filter((p) => p.id !== 'rice');
    w.items = Array.from({ length: n }, () => { const p = pool[rnd(pool.length)]; return { p, grams: p.per100 ? [300, 500, 600, 800][rnd(4)] : 0 }; }); w.bag = Math.random() < .5; w.t = 0; w.bad = 0; this.q.push(w); this.line();
  }
  line() { this.q.forEach((w, i) => { if (w.qi === i) return; w.qi = i; w.goTo(L.pass, QZ[i], () => { w.p.heading = 0; if (i === 0) this.arrive(w); }); }); }
  async arrive(w) {
    w.p.heading = Math.PI / 2; w.dropBasket(); this.cur = w; this.sum = 0; this.n = 0; this.last = null; this.bagIn = false; this.belt = new Belt(this.g, L, w.items); w.p.reach = 1; this.st = 'scan'; this.busy = 0; $('.pos ol').replaceChildren();
    say(w.p, w.bag ? '안녕하세요. 봉투도 하나 주세요.' : ['안녕하세요~', '봉투는 가져왔어요.', '계산 부탁드려요.'][rnd(3)], 5); this.scanCtl();
  }
  scanCtl() {
    const k = this.belt.items.length + this.busy; $('#pn').textContent = `남은 물건 ${k}개`;
    this.ctl(k ? '물건을 눌러 찍으세요. 채소·과일은 직접 골라야 해요.' : `다 찍었어요.${this.cur.bag && !this.bagIn ? ' 손님이 봉투를 부탁했어요.' : ''}`, ['종량제봉투 20L 찍기 · 490원', () => this.addBag()], ['합계 내고 카드 받기', () => this.total(), true]);
    const b = $('.pos .ctl').querySelectorAll('button'); b[0].disabled = this.bagIn; b[1].disabled = k > 0;
  }
  put(label, price) { this.sum += price; const ol = $('.pos ol'), li = h('<li><span></span><span></span></li>'); li.firstChild.textContent = label; li.lastChild.textContent = won(price); ol.append(li); ol.scrollTop = 1e6; $('.sum b').textContent = won(this.sum); laneScreen(L, label, won(this.sum)); }
  addBag() { if (this.bagIn || this.st !== 'scan') return; this.bagIn = true; sfx.scan(); this.put('종량제봉투 20L', 490); if (!this.cur.bag) { this.cur.bad += .5; say(this.cur.p, '봉투는 필요 없는데요…'); } this.scanCtl(); }
  scan(it) {
    if (this.st !== 'scan' || this.busy > 1) return; if (it.p.plu) return this.plu(it); this.run(it);
  }
  run(it) { this.busy++; this.p.mode = 'scan'; this.belt.scan(it, .42, () => { sfx.scan(); this.put(itemLabel(it.p, it.grams), it.price); }).then(() => { this.busy--; if (!this.busy) this.p.mode = 'swing'; if (this.st === 'scan') this.scanCtl(); }); this.scanCtl(); }
  plu(it) {
    const same = PRODUCTS.filter((p) => p.plu && p !== it.p && p.cat === it.p.cat).sort(() => Math.random() - .5).slice(0, 3), all = [it.p, ...same].sort(() => Math.random() - .5);
    modal(`<h2>바코드가 없어요. 어떤 상품인가요?</h2><div class="wt">${thumb(it.p.id)}<div><small>저울 위에 올렸어요</small></div></div><div class="plu">${all.map((p) => `<button data-id="${p.id}">${p.name}</button>`).join('')}</div>`, [], (b) => b.querySelectorAll('[data-id]').forEach((e) => (e.onclick = () => { if (e.dataset.id === it.p.id) { closeModal(); this.run(it); } else { sfx.error(); e.disabled = true; e.style.opacity = .35; this.cur.bad += .5; say(this.cur.p, '그거 아닌데요?'); } })));
  }
  async total() {
    if (this.st !== 'scan' || this.belt.items.length || this.busy) return; const w = this.cur, g = this.g; this.st = 'pay'; if (w.bag && !this.bagIn) { w.bad += 1; say(w.p, '봉투 달라고 했는데…', 2); }
    laneScreen(L, '합계', won(this.sum)); this.ctl('손님이 카드를 꽂고 있어요.'); say(this.p, `${won(this.sum)}입니다~`, 2); await g.wait(1.3); w.p.mode = 'pay'; say(w.p, '카드로 할게요.', 2); await g.wait(1.5); sfx.card(); laneScreen(L, '승인 완료', won(this.sum)); w.p.mode = 'swing'; this.st = 'rcpt'; this.ctl('카드 승인이 났어요.', ['영수증 드리기', () => this.done(), true]);
  }
  done() {
    if (this.st !== 'rcpt') return; this.st = 'wait'; const w = this.cur, over = Math.max(0, w.t - 22 - w.items.length * 4), s = Math.max(1, Math.round((5 - w.bad - over / 12) * 2) / 2); this.stars.push(s); this.served++; this.sales += this.sum; this.stat(); sfx.print(); this.p.mode = 'work'; this.g.wait(.8).then(() => (this.p.mode = 'swing'));
    say(w.p, s >= 4.5 ? '감사합니다. 수고하세요!' : s >= 3 ? '네, 수고하세요.' : '너무 오래 걸리네요…', 3); toast(`손님 만족도 ★ ${s.toFixed(1)}`); this.belt.dispose(); this.belt = null; this.q.shift(); this.out = this.out || []; this.out.push(w); w.max = 1.4; w.goTo((Math.random() - .5) * 2, 21, () => { w.dispose(); this.out.splice(this.out.indexOf(w), 1); }); this.idle(); this.g.wait(.8).then(() => this.line());
  }
  click(ray) { if (!this.belt || this.st !== 'scan') return; const hit = ray.intersectObjects(this.belt.items.filter((i) => i.m.visible).map((i) => i.m))[0]; if (hit) this.scan(hit.object.userData.item); }
  onKey(code) { if (modalOpen()) return; if (code === 'Space' || code === 'Enter' || code === 'KeyE') { if (this.st === 'scan' && this.belt.items.length) this.scan(this.belt.items[0]); else if (this.st === 'scan') this.total(); else if (this.st === 'rcpt') this.done(); } if (code === 'KeyB') this.addBag(); if (code === 'KeyC') { this.front = !this.front; this.view(); } }

  // 가끔 계산 안 하고 나가는 손님
  thief() {
    const g = this.g, w = this.bad = new Walker(g.scene, randomLook(), -8.5, 5); w.addBasket(); w.max = 3.2; w.st = 'run'; w.goTo(-13, 7.5, () => w.goTo(-13, 16.2));
    w.watch = () => { if (w.st !== 'run' || w.pos.z < GATE_Z) return; w.st = 'chased'; g.alarm(true); toast('계산하지 않은 손님이 나가려다 경보가 울렸어요!', true, 4); w.goTo(-6, 14); w.max = 4; g.guard.chase(w.pos, () => { w.stop(); w.p.mode = 'sorry'; w.st = 'caught'; say(g.guard.p, '계산하고 가셔야죠!', 3); say(w.p, '죄송합니다…', 3); g.wait(2.6).then(() => { g.alarm(false); toast('경비원이 손님을 붙잡아 물건을 돌려받았어요.'); g.guard.home(); w.dropBasket(); w.max = 1.5; w.goTo(-13, 21, () => { w.dispose(); this.bad = null; this.thiefT = 80 + Math.random() * 50; }); }); }); };
  }
  update(dt) {
    this.p.update(dt); for (const w of [...this.q, ...(this.out || [])]) w.update(dt); this.belt?.update(dt); if (this.cur && this.st === 'scan') this.cur.t += dt;
    if (this.q.length < 4 && (this.next -= dt) <= 0) { this.spawn(); this.next = this.q.length < 2 ? 3 : 9 + Math.random() * 10; }
    if (this.bad) { this.bad.update(dt); this.bad?.watch(); } else if ((this.thiefT -= dt) <= 0) this.thief();
  }
  finish() { const m = this.g; modal(this.served ? `<h2>오늘 근무 끝!</h2><p class="stars" aria-label="평균 만족도 ${this.avg.toFixed(1)}">${'★'.repeat(Math.round(this.avg))}${'☆'.repeat(5 - Math.round(this.avg))}</p><p>손님 <b>${this.served}명</b>을 응대했고, 매출은 <b>${won(this.sales)}</b>이에요. 평균 만족도는 ${this.avg.toFixed(1)}점입니다.</p>` : '<h2>근무를 마칠까요?</h2><p>아직 계산을 마친 손님이 없어요.</p>', [{ t: '계속 일하기' }, { t: '근무 마치기', p: true, cb: () => m.toStart() }]); }
  people() { return [...this.q, ...(this.out || []), ...(this.bad ? [this.bad] : [])].map((w) => w.pos); }
  dispose() { this.p.dispose(); this.q.forEach((w) => w.dispose()); (this.out || []).forEach((w) => w.dispose()); this.bad?.dispose(); this.belt?.dispose(); }
}

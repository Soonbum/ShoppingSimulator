// 돌아다니는 손님, 경비원, 계산대 위 물건
import * as THREE from 'three';
import { Person, randomLook } from './person.js';
import { LANES, findPath, slots } from './store.js';
import { productMesh, sizeOf } from './models.js';
import { Batch } from './geo.js';
import { linePrice } from './products.js';

export class Walker {
  constructor(scene, opt, x, z) { this.p = new Person(opt); this.p.pos.set(x, 0, z); scene.add(this.p.group); this.path = []; this.max = 1.25; }
  get pos() { return this.p.pos; }
  goTo(x, z, cb) { this.path = findPath(this.pos.x, this.pos.z, x, z); this.cb = cb; }
  stop() { this.path = []; this.cb = null; }
  update(dt) {
    const n = this.path[0]; let v = 0;
    if (n) {
      const dx = n.x - this.pos.x, dz = n.z - this.pos.z, d = Math.hypot(dx, dz), st = this.max * dt; v = this.max;
      if (d <= Math.max(st, this.path.length > 1 ? .22 : .03)) { this.path.shift(); if (!this.path.length) { v = 0; const cb = this.cb; this.cb = null; cb?.(); } }
      else { this.pos.x += dx / d * st; this.pos.z += dz / d * st; this.p.face(n.x, n.z, dt, 8); }
    }
    this.p.speed += (v - this.p.speed) * (1 - Math.exp(-dt * 10)); this.p.update(dt);
  }
  addBasket() { const b = new Batch(); b.box(.34, .17, .24, 0xd8191f, { p: [0, 0, 0] }); b.box(.3, .02, .2, 0x7a0d12, { p: [0, .08, 0] }); b.box(.016, .016, .24, 0x333333, { p: [0, .2, 0] }); for (const s of [-1, 1]) b.box(.016, .14, .016, 0x333333, { p: [0, .14, s * .11] }); const m = b.mesh(); m.position.set(0, -.3, .02); m.rotation.x = 1.4; this.p.arms[1].el.add(m); m.position.set(0, -.26, -.18); this.p.mode = 'basket'; this.basket = m; }
  dropBasket() { this.basket?.removeFromParent(); this.p.mode = 'swing'; }
  dispose() { this.p.dispose(); }
}

// 매장 안을 채우는 다른 손님들. 물건을 고르고 3번 계산대에서 계산한 뒤 나갔다가 다시 들어옵니다.
export class Shoppers {
  constructor(game, n) { this.g = game; this.busy = null; this.list = []; for (let i = 0; i < n; i++) { const s = slots[Math.floor(Math.random() * slots.length)]; this.list.push(this.spawn(s.stand.x, s.stand.z)); } }
  spawn(x, z) { const w = new Walker(this.g.scene, randomLook(), x, z); w.addBasket(); w.left = 2 + Math.floor(Math.random() * 6); w.wait = Math.random() * 3; w.st = 'wait'; w.max = .95 + Math.random() * .4; return w; }
  update(dt) {
    for (let i = 0; i < this.list.length; i++) {
      const w = this.list[i]; w.update(dt);
      if (w.st !== 'wait' || (w.wait -= dt) > 0) continue;
      const lane = LANES[2];
      if (w.left-- > 0) { const s = slots[Math.floor(Math.random() * slots.length)]; w.st = 'go'; w.goTo(s.stand.x + (Math.random() - .5) * .4, s.stand.z + (Math.random() - .5) * .4, () => { w.p.face(s.pos.x, s.pos.z); w.p.reach = 1; w.wait = 2 + Math.random() * 4; w.st = 'wait'; }); }
      else if (!this.busy) { this.busy = w; w.st = 'go'; w.goTo(lane.pass, 8.7, () => { w.p.face(lane.staff, 9); this.g.staff.c3.mode = 'scan'; w.wait = 7; w.st = 'wait'; w.paying = true; w.dropBasket(); }); }
      else if (w.paying) {
        w.paying = false; this.busy = null; this.g.staff.c3.mode = 'swing'; w.st = 'go';
        w.goTo((Math.random() - .5) * 2, 21, () => { w.dispose(); this.list[i] = this.spawn(-13 + Math.random(), 20); const n = this.list[i]; n.st = 'go'; n.goTo(-13, 7.5, () => { n.st = 'wait'; n.wait = .2; }); });
      } else { w.left = 1; w.wait = 1; }
    }
  }
  positions() { return this.list.map((w) => w.pos); }
  dispose() { this.list.forEach((w) => w.dispose()); this.list = []; }
}

export class Guard {
  constructor(game) { this.g = game; this.w = new Walker(game.scene, { staff: 'guard' }, 3.1, 15.4); this.w.p.heading = -Math.PI / 2; this.t = 0; }
  get p() { return this.w.p; }
  chase(target, onCatch) { this.target = target; this.onCatch = onCatch; this.w.max = 6.4; this.t = 0; }
  home() { this.target = null; this.p.mode = 'swing'; this.w.max = 1.5; this.w.goTo(3.1, 15.4, () => { this.p.heading = -Math.PI / 2; }); }
  reset() { this.target = null; this.w.stop(); this.p.mode = 'swing'; this.p.pos.set(3.1, 0, 15.4); this.p.heading = -Math.PI / 2; this.p.speed = 0; }
  update(dt) {
    if (this.target) {
      const d = Math.hypot(this.target.x - this.p.pos.x, this.target.z - this.p.pos.z);
      if (d < .85) { this.w.stop(); this.p.face(this.target.x, this.target.z); this.p.mode = 'grab'; this.target = null; const cb = this.onCatch; this.onCatch = null; cb?.(); }
      else if ((this.t -= dt) <= 0) { this.t = .25; if (d < 2.2) this.w.path = [{ x: this.target.x, z: this.target.z }]; else this.w.goTo(this.target.x, this.target.z); if (this.w.path.length > 1) this.w.path.shift(); }
    }
    this.w.update(dt);
  }
}

// 계산대 벨트 위의 물건. items: [{p, grams}]
export class Belt {
  constructor(game, lane, items) {
    this.g = game; this.lane = lane; this.group = new THREE.Group(); game.scene.add(this.group); this.bagged = 0;
    this.items = items.map((it) => { const m = productMesh(it.p.id, .27); m.position.set(lane.x - .5, 1.1, lane.belt0 - .3); m.visible = false; this.group.add(m); const s = sizeOf(it.p.id).multiplyScalar(m.scale.x); return { ...it, price: linePrice(it.p, it.grams), m, tall: s.y }; });
    this.items.forEach((i) => (i.m.userData.item = i));
  }
  spot(i) { return [this.lane.x + (i % 2 ? .13 : -.13), .905, this.lane.belt1 - .12 - Math.floor(i / 2) * .37]; }
  update(dt) { const k = 1 - Math.exp(-dt * 7); this.items.forEach((it, i) => { if (i > 7) return; it.m.visible = true; const [x, y, z] = this.spot(i); it.m.position.x += (x - it.m.position.x) * k; it.m.position.y += (y - it.m.position.y) * k; it.m.position.z += (z - it.m.position.z) * k; }); }
  // 물건 하나를 스캐너 위로 지나가게 하고 봉투 담는 쪽으로 보냅니다.
  async scan(it, sec, onBeep) {
    this.items.splice(this.items.indexOf(it), 1); it.m.visible = true; const l = this.lane, a = it.m.position.clone(), s = new THREE.Vector3(l.x, .97, l.scanZ), n = this.bagged++;
    const e = new THREE.Vector3(l.x + ((n % 3) - 1) * .17, .905 + Math.floor(n / 12) * .12, l.bagZ - .4 + (Math.floor(n / 3) % 4) * .28);
    await this.g.tween(sec * .45, (t) => { it.m.position.lerpVectors(a, s, t); it.m.position.y += Math.sin(t * Math.PI) * .06; it.m.rotation.y = t * 1.2; });
    onBeep?.(it);
    this.g.tween(sec * .55 + .1, (t) => { it.m.position.lerpVectors(s, e, t); it.m.position.y += Math.sin(t * Math.PI) * .07; it.m.rotation.y = 1.2 * (1 - t); if (n > 47 && t === 1) it.m.visible = false; });
    await this.g.wait(sec * .55);
  }
  dispose() { this.group.removeFromParent(); }
}
export function bagMesh() { const b = new Batch(); b.sph(.2, 0xf4f4ee, { p: [0, .19, 0], s: [1, .95, .8] }, 12, 8); b.cyl(.03, .09, .1, 0xf4f4ee, { p: [0, .41, 0] }, 8); for (const s of [-1, 1]) b.sph(.05, 0xf4f4ee, { p: [s * .06, .47, 0], s: [.6, 1.2, .35], r: [0, 0, -s * .5] }, 7, 5); b.box(.2, .11, .02, 0x2f8f3e, { p: [0, .2, .155] }); return b.mesh(); }

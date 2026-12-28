// 사람 만들기: 성별·연령·패션에 따라 몸, 머리, 옷을 조립합니다. 앞쪽이 +z 입니다.
import * as THREE from 'three';
import { Batch } from './geo.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];

// 옷: [연령][패션]
const F = {
  20: {
    plain: { top: 0xf3efe6, outer: { t: 'hood', c: 0xb9a7d6 }, bottom: { t: 'pants', c: 0x5b7fa8 }, shoes: 0xffffff, acc: ['bagpack'] },
    loud: { top: 0x111111, outer: { t: 'crop', c: 0xffffff, uv: 'zigzag' }, bottom: { t: 'mini', c: 0xff3d9a }, shoes: 0xe8ff2a, sock: 0x12d6df, acc: ['sunglasses', 'hoops'], hair: 0xe85fa5 },
    chic: { top: 0x1c1c1f, outer: { t: 'coat', c: 0xcbb08a }, bottom: { t: 'pants', c: 0x1c1c1f }, shoes: 0x1c1c1f, acc: ['bag', 'neck'], bagc: 0x5a2a1c },
  },
  40: {
    plain: { top: 0xf4efe6, outer: { t: 'cardigan', c: 0xb98f78 }, bottom: { t: 'pants', c: 0x3d4a63 }, shoes: 0xe9e4da, acc: ['bag'], bagc: 0x7a5a42 },
    loud: { top: 0x1a1a1a, outer: { t: 'jacket', c: 0xffffff, uv: 'leopard' }, bottom: { t: 'pants', c: 0xc9152b }, shoes: 0xf2c230, acc: ['sunglasses', 'hoops', 'bag'], bagc: 0xf2c230, hair: 0x7a2f1c },
    chic: { top: 0xffffff, outer: { t: 'coat', c: 0x2b3142 }, bottom: { t: 'pants', c: 0xd9d2c6 }, shoes: 0x2a2320, acc: ['scarf', 'bag'], bagc: 0x2a2320, scarf: 0xc9a25a },
  },
  60: {
    plain: { top: 0xffffff, topuv: 'floral', outer: { t: 'vest', c: 0x8d5a78, uv: 'quilt' }, bottom: { t: 'wide', c: 0x5c5560 }, shoes: 0x7a6f78, acc: [] },
    loud: { top: 0xffffff, topuv: 'floral', outer: { t: 'jacket', c: 0xb01fd0 }, bottom: { t: 'wide', c: 0xffffff, uv: 'leopard' }, shoes: 0xff4d6d, acc: ['visor', 'sunglasses'] },
    chic: { top: 0xf7f1ea, outer: { t: 'jacket', c: 0xd9c3cf, uv: 'tweed' }, bottom: { t: 'long', c: 0x4a3c46 }, shoes: 0x3a2d33, acc: ['pearls', 'glasses', 'bag'], bagc: 0x3a2d33 },
  },
};
const M = {
  20: {
    plain: { top: 0xffffff, outer: { t: 'hood', c: 0x7d868c }, bottom: { t: 'pants', c: 0x3a4a63 }, shoes: 0xffffff, acc: ['bagpack'] },
    loud: { top: 0xffe600, outer: { t: 'jacket', c: 0xffffff, uv: 'zigzag' }, bottom: { t: 'pants', c: 0x19c37d }, shoes: 0xff5a1f, acc: ['sunglasses', 'chain'], hair: 0xe9c84e },
    chic: { top: 0x20222a, outer: { t: 'coat', c: 0x5b5f66 }, bottom: { t: 'pants', c: 0x16171b }, shoes: 0x16171b, acc: ['neck'] },
  },
  40: {
    plain: { top: 0xffffff, topuv: 'check', topc: 0x6f93bd, outer: { t: 'vest', c: 0x2f3a4a, uv: 'quilt' }, bottom: { t: 'pants', c: 0x9a8a6a }, shoes: 0x5a4a3a, acc: [] },
    loud: { top: 0xffffff, topuv: 'floral', outer: null, bottom: { t: 'pants', c: 0xf5f5f0 }, shoes: 0xd2141b, acc: ['sunglasses', 'chain'] },
    chic: { top: 0xf5f7fa, outer: { t: 'jacket', c: 0x24304a }, bottom: { t: 'pants', c: 0x8b8f98 }, shoes: 0x3a2416, acc: ['glasses', 'collar'] },
  },
  60: {
    plain: { top: 0xffffff, topuv: 'check', topc: 0x8f7a5a, outer: { t: 'jacket', c: 0x5c6b52 }, bottom: { t: 'pants', c: 0x4b4640 }, shoes: 0x3a3632, acc: ['cap'], cap: 0x5c6b52 },
    loud: { top: 0xffffff, topuv: 'zigzag', outer: { t: 'vest', c: 0xff4d1f }, bottom: { t: 'pants', c: 0xffffff }, shoes: 0x1a4fd0, acc: ['cap', 'sunglasses'], cap: 0xffd500 },
    chic: { top: 0xf2ead9, outer: { t: 'jacket', c: 0xa08a6a, uv: 'tweed' }, bottom: { t: 'pants', c: 0x3f3a36 }, shoes: 0x4a2c1a, acc: ['fedora', 'glasses', 'collar'] },
  },
};
// 직원 옷: 흰 셔츠 + 빨간 조끼·앞치마
const STAFF = {
  cashier: { sex: 'f', age: 50, look: { top: 0xffffff, outer: { t: 'vest', c: 0xd8191f }, bottom: { t: 'pants', c: 0x24262b }, shoes: 0x24262b, acc: ['apron', 'badge', 'redscarf', 'collar'], apron: 0xb01217, hair: 0x4a2a1c } },
  butcher: { sex: 'm', age: 45, look: { top: 0xffffff, outer: null, bottom: { t: 'pants', c: 0x24262b }, shoes: 0xffffff, acc: ['apron', 'badge', 'staffcap'], apron: 0x8c1a1e, cap: 0xffffff } },
  fishman: { sex: 'm', age: 52, look: { top: 0x2a6ea6, outer: null, bottom: { t: 'pants', c: 0x20384a }, shoes: 0x1a7fb0, acc: ['apron', 'badge', 'staffcap'], apron: 0x155a86, cap: 0x155a86 } },
  guard: { sex: 'm', age: 35, look: { top: 0xa9c4e0, outer: { t: 'vest', c: 0x1a2130 }, bottom: { t: 'pants', c: 0x1a2130 }, shoes: 0x0e1116, acc: ['tie', 'police', 'badge', 'collar', 'belt'], cap: 0x1a2130 } },
};

export function randomLook() { return { sex: Math.random() < .65 ? 'f' : 'm', age: pick([20, 40, 40, 60, 60]), style: pick(['plain', 'plain', 'plain', 'loud', 'chic']) }; }

const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .2, depthWrite: false });
const shadowGeo = new THREE.CircleGeometry(.27, 20).rotateX(-Math.PI / 2);

export class Person {
  // opt: { sex, age, style } 또는 { staff:'cashier' }
  constructor(opt) {
    const st = STAFF[opt.staff]; if (st) opt = { ...opt, sex: st.sex, age: st.age };
    const f = opt.sex === 'f', old = opt.age >= 60, mid = opt.age >= 38 && !old;
    const L = st ? st.look : (f ? F : M)[opt.age][opt.style];
    this.opt = opt;
    const skin = new THREE.Color(old ? 0xe3b592 : mid ? 0xeec3a0 : 0xf6d0b1), g = this.group = new THREE.Group();
    const bone = (parent, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); parent.add(o); return o; };
    const body = this.body = bone(g, 0, 0, 0);
    const HIP = .8, torso = this.torso = bone(body, 0, HIP, 0), head = this.head = bone(torso, 0, .6, 0);
    const sw = f ? .168 : .205, bel = (f ? 0 : .01) + (old ? .028 : opt.staff === 'cashier' ? .026 : mid ? .014 : 0);

    // ─ 몸통
    const prof = f ? [[0, -.09], [.15, -.08], [.168 + bel * .6, .02], [.128 + bel, .17], [.152 + bel * .6, .31], [.15, .41], [.105, .5], [.05, .545]]
      : [[0, -.09], [.145, -.08], [.155 + bel * .5, .02], [.146 + bel, .17], [.172 + bel * .3, .33], [.176, .43], [.12, .515], [.055, .555]];
    const t = new Batch(), D = [1, 1, .7], topc = L.topc || L.top;
    t.lathe(prof, topc, { s: D, uv: L.topuv });
    t.cyl(.05, .056, .1, skin, { p: [0, .57, 0] }, 8);
    const o = L.outer, big = (k, from = 0, to = 99) => prof.slice(1).filter((_, i) => i >= from && i <= to).map(([r, y]) => [r + k, y + (y > .5 ? .008 : 0)]);
    if (o) {
      const gap = { hood: .1, cardigan: .62, vest: .42, coat: .36, jacket: .45, crop: .5 }[o.t], opt2 = { s: [1, 1, .74], uv: o.uv };
      t.lathe(big(.02, o.t === 'crop' ? 2 : 0), o.c, opt2, 16, gap / 2, Math.PI * 2 - gap);
      if (o.t === 'coat') t.lathe([[.235, -.42], [.205, -.2], [.172 + bel, .02]], o.c, opt2, 16, gap / 2, Math.PI * 2 - gap);
      if (o.t === 'cardigan' || o.t === 'jacket') t.lathe([[.2 + bel, -.15], [.186 + bel * .6, .02]], o.c, opt2, 16, gap / 2, Math.PI * 2 - gap);
      if (o.t === 'hood') { t.add(new THREE.TorusGeometry(.085, .035, 7, 12), o.c, { p: [0, .52, -.045], r: [1.1, 0, 0] }); t.lathe([[.19, -.13], [.186, .02]], o.c, opt2, 14, gap / 2, Math.PI * 2 - gap); }
      if (o.t === 'coat' || o.t === 'jacket') for (const s of [-1, 1]) t.box(.045, .17, .02, new THREE.Color(o.c).multiplyScalar(.82), { p: [s * .055, .41, .122], r: [-.12, 0, s * .32], uv: o.uv });
      if (o.t !== 'hood') for (let i = 0; i < 3; i++) t.sph(.009, 0xf0e2c0, { p: [.055 + (o.t === 'vest' ? 0 : .02), .1 + i * .09, .125 + bel * .7] }, 5, 4);
    }
    // ─ 치마
    const bt = L.bottom, skirt = { mini: [[.215, -.2], [.18, -.06], [.165 + bel, .05]], long: [[.25, -.5], [.215, -.25], [.18 + bel, .04]] }[bt.t];
    if (skirt) t.lathe(skirt, bt.c, { s: [1, 1, .8], uv: bt.uv });
    else t.lathe([[0, -.13], [.15, -.12], [.172 + bel * .6, .02], [.16 + bel, .06]], bt.c, { s: [1, 1, .72], uv: bt.uv });
    this._acc(t, L, bel);
    torso.add(t.mesh());

    // ─ 머리
    const h = new Batch(); this._head(h, opt, L, skin, st); head.add(h.mesh());

    // ─ 팔
    this.arms = [-1, 1].map((s) => {
      const sh = bone(torso, s * sw, .455, 0), el = bone(sh, 0, -.255, 0), u = new Batch(), l = new Batch();
      const sl = o && o.t !== 'vest' ? o : { c: topc, uv: L.topuv }, k = o && o.t !== 'vest' ? .012 : 0;
      u.cap((f ? .042 : .05) + k, .2, sl.c, { p: [0, -.115, 0], uv: sl.uv }); u.sph((f ? .047 : .057) + k, sl.c, { p: [0, 0, 0], uv: sl.uv });
      l.cap((f ? .036 : .043) + k, .17, sl.c, { p: [0, -.095, 0], uv: sl.uv }); l.sph(.036, skin, { p: [0, -.235, .004], s: [.75, 1.15, .95] }, 8, 6); l.cap(.011, .025, skin, { p: [-s * .027, -.225, .018], r: [.3, 0, -s * .4] });
      sh.add(u.mesh()); el.add(l.mesh()); return { sh, el, s };
    });
    // ─ 다리
    this.legs = [-1, 1].map((s) => {
      const hp = bone(body, s * .078, HIP - .04, 0), kn = bone(hp, 0, -.37, 0), u = new Batch(), l = new Batch();
      const pant = !skirt, w = bt.t === 'wide' ? .018 : 0, c = pant ? bt.c : skin;
      u.cyl((f ? .078 : .082) + w, .058 + w, .39, c, { p: [0, -.18, 0], uv: pant ? bt.uv : null }, 9); u.sph(.057 + w, c, { p: [0, -.37, 0] }, 8, 6);
      l.cyl(.057 + w, (pant ? .047 : .036) + w * 1.6, .34, L.sock ? L.sock : c, { p: [0, -.17, 0], uv: pant ? bt.uv : null }, 9);
      l.sph(.052, L.shoes, { p: [0, -.355, .035], s: [.92, .72, 1.75] }, 9, 6); l.box(.086, .02, .185, 0xefefef, { p: [0, -.383, .035] });
      hp.add(u.mesh()); kn.add(l.mesh()); return { hp, kn, s };
    });
    const sd = new THREE.Mesh(shadowGeo, shadowMat); sd.position.y = .012; sd.renderOrder = 1; g.add(sd);
    g.scale.setScalar((f ? .95 : 1.02) * (old ? .96 : 1));
    this.height = 1.66 * g.scale.y;
    this.mode = 'swing'; this.speed = 0; this.phase = Math.random() * 6; this.time = Math.random() * 9; this.reach = 0; this.pos = g.position; this.heading = 0;
  }

  _acc(t, L, bel) {
    const a = L.acc, z = .125 + bel;
    if (a.includes('bag')) { t.box(.05, .17, .22, L.bagc, { p: [.225, -.06, .02] }); t.box(.056, .06, .2, new THREE.Color(L.bagc).multiplyScalar(.75), { p: [.225, 0, .02] }); t.add(new THREE.TorusGeometry(.27, .008, 5, 22), L.bagc, { p: [.03, .23, 0], r: [0, 0, 0], s: [.82, 1.12, 1] }); }
    if (a.includes('bagpack')) { t.box(.24, .32, .12, 0x2f3f5a, { p: [0, .27, -.19] }); t.box(.18, .13, .05, 0x3d5273, { p: [0, .2, -.26] }); for (const s of [-1, 1]) t.box(.03, .3, .012, 0x2f3f5a, { p: [s * .1, .33, .138], r: [-.08, 0, 0] }); }
    if (a.includes('scarf')) { t.add(new THREE.TorusGeometry(.075, .032, 7, 14), L.scarf, { p: [0, .545, .01], r: [1.45, 0, 0] }); t.box(.06, .22, .025, L.scarf, { p: [.03, .4, .14], r: [-.1, 0, .1] }); }
    if (a.includes('neck')) t.cyl(.06, .066, .08, L.top, { p: [0, .565, 0] }, 9);
    if (a.includes('redscarf')) { t.add(new THREE.TorusGeometry(.064, .016, 6, 12), 0xd8191f, { p: [0, .552, .005], r: [1.4, 0, 0] }); for (const s of [-1, 1]) t.sph(.03, 0xd8191f, { p: [s * .034, .505, .1], s: [1.2, .7, .5], r: [0, 0, s * .5] }, 7, 5); }
    if (a.includes('collar')) for (const s of [-1, 1]) t.box(.055, .05, .014, 0xffffff, { p: [s * .042, .528, .066], r: [-.5, s * .3, s * .6] });
    if (a.includes('pearls')) for (let i = 0; i < 13; i++) { const q = i / 13 * 6.28; t.sph(.011, 0xfffaf0, { p: [Math.sin(q) * .078, .535 - (Math.cos(q) + 1) * .018, Math.cos(q) * .07 + .01] }, 6, 4); }
    if (a.includes('chain')) t.add(new THREE.TorusGeometry(.085, .009, 5, 16), 0xf2c230, { p: [0, .49, .05], r: [.55, 0, 0] });
    if (a.includes('tie')) { t.box(.035, .24, .012, 0x101828, { p: [0, .37, .128], r: [-.1, 0, 0] }); t.box(.04, .035, .02, 0x101828, { p: [0, .5, .09] }); }
    if (a.includes('belt')) { t.lathe([[.18, .0], [.182, .05]], 0x0b0d10, { s: [1, 1, .78] }); t.box(.05, .13, .05, 0x14181e, { p: [.17, .0, .06] }); t.cap(.014, .16, 0x14181e, { p: [-.19, -.06, 0] }); }
    if (a.includes('apron')) { t.lathe([[.235, -.38], [.205, -.15], [.182 + bel, .1]], L.apron, { s: [1, 1, .8] }, 12, -1.25, 2.5); t.lathe([[.18 + bel, .1], [.186 + bel, .13]], new THREE.Color(L.apron).multiplyScalar(.7), { s: [1, 1, .8] }); if (!L.outer) { t.box(.2, .26, .012, L.apron, { p: [0, .27, .137 + bel * .4], r: [.02, 0, 0] }); for (const s of [-1, 1]) t.box(.022, .2, .012, L.apron, { p: [s * .075, .46, .1], r: [-.5, 0, s * .1] }); } t.box(.13, .09, .012, new THREE.Color(L.apron).multiplyScalar(.82), { p: [0, -.12, .178], r: [-.1, 0, 0] }); }
    if (a.includes('badge')) { t.box(.07, .03, .01, 0xffffff, { p: [.085, .38, .134], r: [-.1, .25, 0] }); t.box(.05, .008, .012, 0x333333, { p: [.085, .38, .135], r: [-.1, .25, 0] }); }
  }

  _head(h, opt, L, skin, st) {
    const f = opt.sex === 'f', old = opt.age >= 60, a = L.acc, y = .135, R = .135;
    const hc = L.hair || (old ? (f ? 0x8d8782 : 0xb9b6b2) : opt.age >= 38 ? 0x2b1e19 : f ? 0x3b2418 : 0x1d1816), hair = new THREE.Color(hc), hair2 = hair.clone().lerp(new THREE.Color(0xffffff), old ? .06 : .012);
    h.sph(R, skin, { p: [0, y, 0], s: [.92, 1.06, .95] }, 16, 12); h.sph(.09, skin, { p: [0, y - .072, .032], s: [.95, .72, .9] }, 12, 8);
    for (const s of [-1, 1]) {
      h.sph(.026, skin, { p: [s * .124, y - .008, -.005], s: [.5, 1, .8] }, 7, 5);
      if (!a.includes('sunglasses')) {
        h.sph(.021, 0xffffff, { p: [s * .046, y + .008, .114], s: [1, old ? .62 : .85, .4] }, 8, 6); h.sph(.0135, 0x2a1a12, { p: [s * .045, y + .007, .121], s: [1, old ? .8 : 1.05, .4] }, 8, 6); h.sph(.004, 0xffffff, { p: [s * .045 + .004, y + .013, .127] }, 5, 4);
        if (f) h.box(.036, .005, .008, 0x1c1210, { p: [s * .048, y + .025, .119], r: [0, s * .35, s * -.02] });
      }
      h.box(.038, f ? .006 : .011, .008, old ? 0x8a8580 : 0x2a1c16, { p: [s * .046, y + .043, .118], r: [-.2, s * .32, s * (old ? -.16 : -.05)] });
      h.sph(.022, new THREE.Color(0xf2a48c), { p: [s * .068, y - .032, .1], s: [1, .6, .22], r: [0, s * .5, 0] }, 7, 5);
      if (old) { h.box(.022, .003, .004, 0xb98a68, { p: [s * .043, y - .02, .126], r: [0, s * .3, s * -.3] }); h.box(.003, .034, .004, 0xb98a68, { p: [s * .042, y - .05, .121], r: [0, 0, s * .4] }); }
    }
    h.sph(.017, new THREE.Color(skin).multiplyScalar(.95), { p: [0, y - .018, .132], s: [.85, .95, .8] }, 7, 5);
    h.add(new THREE.TorusGeometry(.03, f ? .0068 : .0052, 5, 10, 2.2), f ? (L === F[40].loud || opt.style === 'loud' ? 0xd01030 : 0xc4555a) : 0xa8604e, { p: [0, y - .041, .117], r: [.15, 0, Math.PI + .47] });

    const cap = (r, th, tilt, c = hair, s = [.98, 1.06, 1.02]) => h.add(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, th), c, { p: [0, y + .004, -.006], r: [tilt, 0, 0], s });
    const blob = (x, yy, z, r, c = hair, s) => h.sph(r, c, { p: [x, y + yy, z], s }, 7, 5);
    const hat = a.some((k) => ['cap', 'fedora', 'police', 'staffcap'].includes(k)), perm = f && (old || opt.staff === 'cashier'); // 뽀글뽀글 파마
    if (perm) { cap(.142, 1.7, -.74); for (let i = 0; i < 40; i++) { const u = i / 40, th = .15 + u * 1.55, q = i * 2.4; const x = Math.sin(th) * Math.sin(q), z = Math.sin(th) * Math.cos(q), yy = Math.cos(th); if (z > .42 && yy < .74) continue; blob(x * .143, yy * .15 + .012, z * .143 - .012, .036, i % 3 ? hair : hair2); } }
    else if (f && opt.age >= 38) { cap(.148, 1.75, -.78); for (let i = 0; i < 13; i++) { const q = 1.12 + i / 12 * 4.04; for (const [yy, r] of [[-.02, .046], [-.075, .05]]) blob(Math.sin(q) * .122, yy, Math.cos(q) * .115 - .012, r, i % 2 ? hair : hair2, [1, 1.15, 1]); } for (const [x, r] of [[-.066, .5], [-.01, .15], [.06, -.5]]) h.sph(.05, hair, { p: [x, y + .118, .07], s: [1.15, .5, .7], r: [.5, 0, r] }, 8, 5); }
    else if (f) { cap(.148, 1.75, -.48); h.cap(.105, .2, hair, { p: [0, y - .1, -.06], s: [1.18, 1, .62] }); for (const s of [-1, 1]) h.cap(.03, .2, hair2, { p: [s * .118, y - .075, .025], s: [.75, 1, 1.1] }); for (let i = 0; i < 5; i++) h.cap(.022, .035, i % 2 ? hair2 : hair, { p: [(i - 2) * .038, y + .083, .112 - Math.abs(i - 2) * .009], r: [-.3, 0, (i - 2) * .1] }); }
    if (opt.staff === 'cashier') for (const s of [-1, 1]) h.sph(.024, 0xd8191f, { p: [.108 + s * .02, y + .085, .085], s: [1.1, .8, .5], r: [0, .8, s * .5] }, 7, 5);
    if (f) { /* 위에서 처리 */ } else if (old) { h.add(new THREE.SphereGeometry(.141, 14, 5, 0, 6.3, 1.15, .65), hair, { p: [0, y, -.014], r: [-.18, 0, 0], s: [.96, 1.04, 1] }); if (!hat) cap(.139, .7, -.2, hair2); }
    else if (opt.age >= 34) { cap(.143, 1.5, -.42); if (!hat) for (let i = 0; i < 4; i++) h.sph(.045, i % 2 ? hair2 : hair, { p: [-.065 + i * .042, y + .115, .07 - i * .004], s: [1, .6, 1], r: [0, 0, -.35] }, 7, 5); for (const s of [-1, 1]) h.box(.012, .05, .03, hair, { p: [s * .122, y + .022, .035] }); }
    else { cap(.149, 1.62, -.4); for (let i = 0; i < 9; i++) h.sph(.044, i % 2 ? hair2 : hair, { p: [Math.sin(i * 2.4) * .075, y + .115 + (i % 3) * .012, .02 + Math.cos(i * 2.4) * .06], s: [1.1, .7, 1.1] }, 7, 5); for (let i = 0; i < 5; i++) h.cap(.022, .025, i % 2 ? hair2 : hair, { p: [(i - 2) * .036, y + .083, .115 - Math.abs(i - 2) * .009], r: [-.3, 0, .35] }); }

    if (a.includes('sunglasses')) { for (const s of [-1, 1]) h.sph(.036, 0x14161a, { p: [s * .046, y + .006, .116], s: [1, .82, .35], r: [0, s * .25, 0] }, 10, 7); h.box(.03, .008, .01, 0xd9a520, { p: [0, y + .014, .13] }); for (const s of [-1, 1]) h.box(.006, .008, .12, 0xd9a520, { p: [s * .122, y + .014, .06] }); }
    if (a.includes('glasses')) { for (const s of [-1, 1]) { h.add(new THREE.TorusGeometry(.03, .0042, 5, 14), 0x3a2a1c, { p: [s * .046, y + .006, .13], r: [0, s * .22, 0] }); h.box(.005, .006, .13, 0x3a2a1c, { p: [s * .121, y + .012, .065] }); } h.box(.022, .005, .006, 0x3a2a1c, { p: [0, y + .012, .136] }); }
    if (a.includes('hoops')) for (const s of [-1, 1]) h.add(new THREE.TorusGeometry(.024, .005, 5, 12), 0xf2c230, { p: [s * .132, y - .055, 0], r: [0, 1.2, 0] });
    if (a.includes('visor')) { h.add(new THREE.TorusGeometry(.142, .017, 6, 20), 0xff4fa0, { p: [0, y + .055, 0], r: [Math.PI / 2 - .12, 0, 0] }); h.cyl(.13, .15, .012, 0xff4fa0, { p: [0, y + .062, .115], r: [.25, 0, 0], s: [.95, 1, .95] }, 16); }
    if (a.includes('cap') || a.includes('staffcap')) { const s = a.includes('staffcap') ? 1.05 : 1; cap(.155 * s, 1.35, -.12, L.cap, [1, .98, 1.03]); h.cyl(.09, .1, .01, new THREE.Color(L.cap).multiplyScalar(.8), { p: [0, y + .052, .155], r: [.18, 0, 0], s: [1, 1, .85] }, 14); if (s > 1) h.box(.28, .02, .02, RED_, { p: [0, y + .058, .148], s: [.5, 1, .5] }); }
    if (a.includes('police')) { h.cyl(.17, .145, .055, L.cap, { p: [0, y + .115, -.005], r: [.08, 0, 0] }, 18); h.cyl(.143, .143, .05, 0x0d1118, { p: [0, y + .072, -.002], r: [.08, 0, 0] }, 18); h.cyl(.085, .1, .01, 0x0a0c10, { p: [0, y + .05, .125], r: [.35, 0, 0], s: [1, 1, .75] }, 14); h.sph(.02, 0xe5c04a, { p: [0, y + .1, .152], s: [1, 1.1, .4] }, 6, 5); }
    if (a.includes('fedora')) { h.cyl(.1, .138, .12, 0x6b5a45, { p: [0, y + .13, -.005] }, 16); h.cyl(.205, .205, .012, 0x6b5a45, { p: [0, y + .073, -.003], r: [.05, 0, 0] }, 20); h.cyl(.139, .141, .03, 0x2e241b, { p: [0, y + .092, -.004] }, 16); }
  }

  // 화면에 보일 자세를 매 프레임 계산
  update(dt) {
    this.time += dt; const v = this.speed; this.phase += dt * (2.4 + v * 2.15) * (v > .05 ? 1 : 0);
    const A = Math.min(1, v / 1.6), run = Math.max(0, (v - 3.6) / 3), sw = Math.sin(this.phase), k = 1 - Math.exp(-dt * 12);
    this.group.rotation.y = this.heading;
    this.body.position.y = Math.abs(Math.cos(this.phase)) * .025 * A + (v < .05 ? Math.sin(this.time * 1.8) * .003 : 0);
    this.torso.rotation.x += ((run * .16 + (this.mode === 'push' ? .05 : 0) + (this.lean || 0)) - this.torso.rotation.x) * k;
    this.torso.rotation.y = sw * .06 * A; this.head.rotation.x += ((this.nod || 0) - this.head.rotation.x) * k; this.head.rotation.y = -sw * .05 * A + (v < .05 ? Math.sin(this.time * .5) * .1 : 0);
    for (const l of this.legs) { const s = Math.sin(this.phase + (l.s > 0 ? 0 : Math.PI)); l.hp.rotation.x = -s * (.45 + run * .4) * A; l.kn.rotation.x = Math.max(0, Math.cos(this.phase + (l.s > 0 ? 0 : Math.PI)) * -1 + .25) * (.6 + run * .6) * A; }
    for (const a of this.arms) {
      const s = Math.sin(this.phase + (a.s > 0 ? Math.PI : 0)); let x = -s * (.4 + run * .55) * A, z = a.s * .1, e = -.18 - run * 1.2, y = 0;
      if (this.mode === 'push') { x = -.78; e = -.62; z = a.s * -.02; }
      else if (this.mode === 'basket' && a.s > 0) { x = -.25; e = -1.35; z = .12; }
      else if (this.mode === 'work') { const w = Math.sin(this.time * 2.2 + a.s); x = -.65 + w * .1; e = -.95 - w * .1; z = a.s * -.12; }
      else if (this.mode === 'scan') { const w = Math.sin(this.time * 9 + (a.s > 0 ? 0 : 1.5)); x = -1.0 + w * .12; e = -.55; z = a.s * -.05; y = w * .45; }
      else if (this.mode === 'pay' && a.s < 0) { x = -1.15; e = -.35; z = .05; }
      else if (this.mode === 'grab') { x = -1.35; e = -.5; z = a.s * .02; }
      else if (this.mode === 'stop' && a.s > 0) { x = -1.5; e = -.1; }
      else if (this.mode === 'sorry') { x = -.55; e = -1.25; z = a.s * -.35; }
      if (this.reach > 0 && a.s > 0) { const q = Math.sin(Math.min(1, this.reach) * Math.PI); x = THREE.MathUtils.lerp(x, -1.45, q); e = THREE.MathUtils.lerp(e, -.15, q); }
      a.sh.rotation.x += (x - a.sh.rotation.x) * k; a.sh.rotation.z += (z - a.sh.rotation.z) * k; a.sh.rotation.y += (y - a.sh.rotation.y) * k; a.el.rotation.x += (e - a.el.rotation.x) * k;
    }
    if (this.reach > 0) this.reach = Math.max(0, this.reach - dt * 2.4);
  }
  face(x, z, dt = 0, rate = 10) { const t = Math.atan2(x - this.pos.x, z - this.pos.z); this.turn(t, dt, rate); }
  turn(t, dt = 0, rate = 10) { if (!dt) { this.heading = t; return; } let d = (t - this.heading) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; this.heading += d * (1 - Math.exp(-dt * rate)); }
  dispose() { this.group.traverse((o) => { if (o.isMesh && o.geometry !== shadowGeo) o.geometry.dispose(); }); this.group.removeFromParent(); }
}
const RED_ = 0xd8191f;

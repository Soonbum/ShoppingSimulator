import * as THREE from 'three';
export const $ = (s, r = document) => r.querySelector(s);
export function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }

let tt;
export function toast(msg, bad = false, sec = 2.6) { const e = $('#toast'); e.textContent = msg; e.className = 'on' + (bad ? ' bad' : ''); clearTimeout(tt); tt = setTimeout(() => (e.className = ''), sec * 1000); }

export function modal(html, buttons = [], wire) {
  const d = $('#dlg'), box = h(`<div class="box" role="dialog" aria-modal="true">${html}</div>`);
  if (buttons.length) { const r = h('<div class="row"></div>'); for (const b of buttons) { const e = h(`<button class="btn ${b.p ? 'p' : ''}">${b.t}</button>`); e.onclick = () => { if (b.keep !== true) closeModal(); b.cb?.(); }; r.append(e); } box.append(r); }
  d.replaceChildren(box); d.hidden = false; wire?.(box); $('.btn.p', box)?.focus({ preventScroll: true }); return box;
}
export const closeModal = () => { $('#dlg').hidden = true; };
export const modalOpen = () => !$('#dlg').hidden;

// 머리 위 말풍선
const says = new Map(), v = new THREE.Vector3();
export function say(person, text, sec = 2.6) { says.get(person)?.el.remove(); const el = h('<div class="say"></div>'); el.textContent = text; $('#bubbles').append(el); says.set(person, { el, t: sec, w: el.offsetWidth }); }
export function clearSays() { for (const s of says.values()) s.el.remove(); says.clear(); }
export function updateSays(dt, cam) {
  for (const [p, s] of says) {
    s.t -= dt; if (s.t <= 0 || !p.group.parent) { s.el.remove(); says.delete(p); continue; }
    v.set(p.pos.x, p.height + .28, p.pos.z).project(cam); const vis = v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.4; s.el.style.display = vis ? '' : 'none'; if (!vis) continue;
    const x = Math.max(s.w / 2 + 6, Math.min(innerWidth - s.w / 2 - 6, (v.x + 1) / 2 * innerWidth)), y = Math.max(innerWidth < 760 ? 172 : 60, (1 - v.y) / 2 * innerHeight);
    s.el.style.transform = `translate(${x - s.w / 2}px,${y - 44}px)`;
  }
}

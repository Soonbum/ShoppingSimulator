// 효과음은 모두 코드로 만들어 냅니다.
let ac, master, siren; export let muted = false;
export function unlock() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); }
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : .5; }
function tone(f, t, d, type = 'sine', v = .3, f2) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); if (f2) o.frequency.linearRampToValueAtTime(f2, s + d); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + .008); g.gain.setValueAtTime(v, s + d * .7); g.gain.linearRampToValueAtTime(0, s + d); o.connect(g).connect(master); o.start(s); o.stop(s + d + .02); }
export const sfx = {
  scan: () => tone(1950, 0, .09, 'square', .13), pick: () => { tone(520, 0, .06, 'triangle', .3); tone(780, .05, .08, 'triangle', .25); },
  drop: () => tone(420, 0, .1, 'triangle', .25, 260), click: () => tone(900, 0, .03, 'square', .06), error: () => { tone(220, 0, .14, 'square', .14); tone(180, .16, .2, 'square', .14); },
  chime: () => { tone(784, 0, .25, 'sine', .22); tone(659, .2, .4, 'sine', .22); }, card: () => { tone(1320, 0, .08, 'sine', .3); tone(1760, .11, .16, 'sine', .3); },
  done: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .1, .2, 'triangle', .25)), print: () => { for (let i = 0; i < 9; i++) tone(300 + (i % 3) * 60, i * .06, .035, 'sawtooth', .06); },
};
export function startSiren() { if (!ac || siren) return; const o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(); o.type = 'square'; o.frequency.value = 920; l.frequency.value = 2.6; lg.gain.value = 260; l.connect(lg).connect(o.frequency); g.gain.value = .12; o.connect(g).connect(master); o.start(); l.start(); siren = [o, l]; }
export function stopSiren() { siren?.forEach((o) => o.stop()); siren = null; }
// 화면을 벗어나면 소리도 멈춥니다.
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

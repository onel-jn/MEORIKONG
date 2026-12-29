/* ── 기본 도구 ───────────────────────────────────────── */
const $ = (s, r = document) => r.querySelector(s);
const T = window.__T || null; // 자동 검사에서만 쓰는 연결점. 평소에는 비어 있음
let nowState = null; // 지금 문제의 상태와 정답. 연습 안내가 읽는다
const peek = (x) => { nowState = x; if (T) T.now = x; };

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(9)) if (kid != null && kid !== false) el.append(kid);
  return el;
}

const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = ri(0, i); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const sample = (a, n) => shuffle(a).slice(0, n);
const range = (n, from = 0) => Array.from({ length: n }, (_, i) => i + from);
const won = (n) => n.toLocaleString('ko-KR') + '원';

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const isHangul = (c) => c >= '가' && c <= '힣';
const chosung = (s) => [...s].map((c) => (isHangul(c) ? CHO[Math.floor((c.charCodeAt(0) - 0xac00) / 588)] : c)).join('');
const hasBatchim = (s) => { const c = [...s].filter((x) => isHangul(x) || /\d/.test(x)).pop(); if (c && !isHangul(c)) return '013678'.includes(c); /* 영 일 삼 육 칠 팔, 십 백 천 */ return c ? (c.charCodeAt(0) - 0xac00) % 28 !== 0 : false; };
const josa = (s, a, b) => s + (hasBatchim(s) ? a : b); // josa('콩','이','가')
const ieyo = (s) => josa(s, '이에요', '예요');

const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayNum = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const secText = (s) => { s = Math.max(1, Math.round(s)); return s < 60 ? `${s}초` : `${Math.floor(s / 60)}분${s % 60 ? ` ${s % 60}초` : ''}`; };

/* ── 저장: 저장이 막힌 환경에서는 메모리에만 두고 계속 진행 ── */
const Store = (() => {
  const KEY = 'meorikong.v1';
  const blank = () => ({ settings: { font: 0, sound: true, voice: false, noStroop: false }, games: {}, stamps: [], daily: null, recent: {}, saves: {} });
  const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  let works = true, data = blank();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (isObj(raw)) {
      for (const k of ['games', 'recent', 'saves']) if (isObj(raw[k])) data[k] = raw[k];
      if (isObj(raw.settings)) Object.assign(data.settings, raw.settings);
      if (Array.isArray(raw.stamps)) data.stamps = raw.stamps;
      if (isObj(raw.daily) && Array.isArray(raw.daily.games)) data.daily = raw.daily;
    }
  } catch { works = false; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); works = true; } catch { works = false; } };
  save();
  return { get d() { return data; }, get works() { return works; }, save, reset() { const s = data.settings; data = blank(); data.settings = s; save(); } };
})();

/* ── 소리와 음성 ─────────────────────────────────────── */
const Sound = (() => {
  let ac;
  function note(freq, at = 0, len = 0.28, vol = 0.16) {
    if (!Store.d.settings.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + len);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + 0.03);
    } catch { /* 소리가 안 나도 게임은 계속 */ }
  }
  return {
    tap: () => note(392, 0, 0.12, 0.08),
    good: () => { note(523); note(784, 0.09, 0.35); },
    done: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.12, 0.45)),
    pad: (i) => note([262, 330, 392, 523][i % 4], 0, 0.42, 0.2),
  };
})();
const Voice = {
  say(text) {
    if (!Store.d.settings.voice || !text) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR'; u.rate = 0.92;
      const v = speechSynthesis.getVoices().find((x) => x.lang.replace('_', '-').startsWith('ko'));
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch { /* 음성을 못 쓰는 기기 */ }
  },
  stop() { try { speechSynthesis.cancel(); } catch { /* 무시 */ } },
};

/* ── 일시정지할 수 있는 시계 ─────────────────────────── */
function makeClock() {
  const speed = (T && T.speed) || 1, real = () => performance.now() * speed;
  let paused = false, dead = false, base = real(), acc = 0;
  const timers = new Set();
  const arm = (t) => { t.at = real(); t.id = setTimeout(() => { timers.delete(t); t.fn(); }, Math.max(0, t.left) / speed); };
  return {
    now: () => (paused ? acc : acc + real() - base),
    later(fn, ms) { const t = { fn, left: ms }; if (dead) return t; timers.add(t); if (!paused) arm(t); return t; },
    pause() { if (paused || dead) return; acc += real() - base; paused = true; for (const t of timers) { clearTimeout(t.id); t.left -= real() - t.at; } },
    resume() { if (!paused || dead) return; paused = false; base = real(); for (const t of timers) arm(t); },
    stop() { dead = true; for (const t of timers) clearTimeout(t.id); timers.clear(); },
  };
}

/* ── 최근에 낸 문제 피하기 ───────────────────────────── */
function fresh(slot, make, used = new Set(), keep = 40) {
  const list = Store.d.recent[slot] || [];
  let q, spare;
  for (let i = 0; i < 160; i++) {
    q = make();
    if (used.has(q.key)) continue;
    if (!list.includes(q.key)) { spare = null; break; }
    // 모두 최근 문제라면 그중 가장 오래된 것을 쓴다
    if (!spare || list.indexOf(q.key) < list.indexOf(spare.key)) spare = q;
  }
  q = spare || q;
  used.add(q.key);
  Store.d.recent[slot] = list.filter((k) => k !== q.key).concat(q.key).slice(-Math.max(1, keep));
  return q;
}

/* ── 게임 등록 ───────────────────────────────────────── */
const GROUPS = [
  { id: 'choice', name: '보기 고르기', bean: 'pea', line: '알맞은 답을 하나 골라요' },
  { id: 'fast', name: '빠른 반응', bean: 'chick', line: '보고 바로 눌러요' },
  { id: 'memory', name: '기억하기', bean: 'kidney', line: '잘 보고 떠올려요' },
  { id: 'board', name: '판 채우기', bean: 'fence', line: '천천히 끝까지 맞춰요' },
  { id: 'look', name: '그림 살피기', bean: 'black', line: '그림 속을 찬찬히 봐요' },
];
const MODES = ['easy', 'normal', 'hard'];
const MODE_NAME = { easy: '쉬움', normal: '보통', hard: '하드' };
const GAMES = {};
const game = (def) => { GAMES[def.id] = def; };
const gameList = () => Object.values(GAMES).filter((g) => !(g.id === 'stroop' && Store.d.settings.noStroop));

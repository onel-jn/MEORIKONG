// 모든 게임·모드를 실제 크롬에서 단추를 눌러 끝까지 실행한다.
// 실행: node tools/check.mjs [가로] [세로] [글자크기 0~2] [판수] [부분] [사진 폴더]
// 부분: choice fast memory board flow practice (- 이면 전체). 서로 독립이라 동시에 돌려도 된다
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const talls = [];
const [W = 360, H = 740, FONT = 0, ROUNDS = 1] = process.argv.slice(2, 6).map(Number), PART = process.argv[6] || '-', SHOTS = process.argv[7];
const exe = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find((p) => p && existsSync(p));
const url = pathToFileURL(fileURLToPath(new URL('../index.html', import.meta.url))).href;
const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'mk-'))}`, '--no-first-run', '--mute-audio', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsUrl = await new Promise((ok) => { let s = ''; chrome.stderr.on('data', (d) => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); });
const port = new URL(wsUrl).port, page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let n = 0; const wait = new Map(), errors = [];
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) wait.get(m.id)(m); if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) errors.push(m.params.args.map((a) => a.value).join(' ')); if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text); };
export const cdp = (method, params = {}) => new Promise((ok) => { wait.set(++n, ok); ws.send(JSON.stringify({ id: n, method, params })); });
const run = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception.description); return r.result.result.value; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (name) => { if (!SHOTS) return; const r = await cdp('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(SHOTS, name + '.png'), Buffer.from(r.result.data, 'base64')); };

function driver() { // 브라우저 안에서 실행되는 자동 손가락
  const q = (s) => document.querySelector(s), bad = new Set(), press = (s) => { const e = q(s); if (!e || e.disabled) return false; e.click(); return true; };
  const cho = (s) => [...s].map((c) => (c >= '가' && c <= '힣' ? 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((c.charCodeAt(0) - 0xac00) / 588)] : c)).join('');
  let tall = 0;
  function layout(tag) {
    const vw = document.documentElement.clientWidth;
    const odd = document.body.innerText.match(/\[object|undefined|NaN|null/); if (odd) bad.add(`${tag}: 이상한 글자 ${odd[0]}`);
    if (document.documentElement.scrollWidth > vw) bad.add(`${tag}: 화면이 옆으로 넘침 ${document.documentElement.scrollWidth}`);
    for (const e of document.querySelectorAll('.screen button,.screen h1,.screen h2,.screen p,.screen b,.screen strong,.screen span,.screen li,.dialog *')) {
      if (e.closest('.hero-art')) continue;
      const r = e.getBoundingClientRect(); if (!r.width) continue;
      if (r.left < -1 || r.right > vw + 1) bad.add(`${tag}: 잘림 <${e.className || e.tagName}> ${e.textContent.slice(0, 20)}`);
      if (e.tagName === 'BUTTON' && !e.closest('.pad,.flip') && !e.matches('.group-card,.tile,.pad,.flip') && e.scrollWidth > e.clientWidth + 1) bad.add(`${tag}: 단추 글자 넘침 ${e.textContent.slice(0, 20)}`);
    }
    const s = q('.stage'); if (s) tall = Math.max(tall, s.scrollHeight - s.clientHeight);
  }
  function validate(id, mode, x) {
    const { q: p } = x, say = (m) => bad.add(`${id}/${mode} 문제 오류: ${m} ${p.key} [${p.options}]`), o = p.options, a = o[p.ans], text = p.body.replace(/<[^>]+>/g, ' ');
    if (new Set(o).size !== o.length) say('보기 중복'); if (a == null) say('정답 없음');
    if (o.length !== (id === 'proverb' && mode === 'easy' ? 2 : 4)) say('보기 수');
    if (id === 'chosung' && o.filter((w) => cho(w) === cho(a)).length !== 1) say('초성 정답이 여럿');
    if (id === 'math') { const v = Function(`return ${text.replace(/−/g, '-').replace(/×/g, '*')}`)(); if (o.filter((w) => +w === v).length !== 1 || +a !== v) say('셈'); }
    if (id === 'change') { const n = [...p.body.matchAll(/<b>([\d,]+)원/g)].map((m) => +m[1].replace(/,/g, '')); const paid = n.pop(); if (+a.replace(/[,원]/g, '') !== paid - n.reduce((s, y) => s + y, 0)) say('거스름돈'); if (mode === 'easy' && n.some((y) => y % 1000)) say('단위'); }
    if (id === 'clock') { const [t, add] = p.key.split('+').map(Number), z = (t + add) % 720; if (a !== `${Math.floor(z / 60) || 12}시${z % 60 ? ` ${z % 60}분` : ''}`) say('시각'); }
    if (id === 'stroop') { const m = p.body.match(/color:(#\w+)">(.+)<\/p>/), ink = { '#FF6B6B': '빨강', '#5BAEFF': '파랑', '#FFDD33': '노랑', '#3FDD7F': '초록', '#FFFFFF': '하양' }[m[1]]; if (a !== (p.ask.includes('뜻') ? m[2] : ink)) say('스트룹'); if ((mode === 'easy') !== (ink === m[2])) say('일치 조건'); }
  }
  function validBoard(id, mode, st) {
    if (id === 'sudoku') { // 답이 하나뿐인지 앱과 다른 방식으로 다시 센다
      const N = Math.sqrt(st.given.length), bw = { 4: 2, 6: 3, 9: 3 }[N], bh = N / bw, g = st.given.slice(); let c = 0;
      const can = (i, v) => { const r = Math.floor(i / N), k = i % N; for (let j = 0; j < N * N; j++) if (g[j] === v) { const y = Math.floor(j / N), x = j % N; if (y === r || x === k || (Math.floor(y / bh) === Math.floor(r / bh) && Math.floor(x / bw) === Math.floor(k / bw))) return false; } return true; };
      (function go() { let at = -1, opt = null; for (let i = 0; i < g.length; i++) if (!g[i]) { const o = []; for (let v = 1; v <= N; v++) if (can(i, v)) o.push(v); if (!opt || o.length < opt.length) { opt = o; at = i; } } if (at < 0) { c++; return; } for (const v of opt) { g[at] = v; go(); g[at] = 0; if (c > 1) return; } })();
      if (c !== 1) bad.add(`sudoku/${mode} 정답 수 ${c}`);
    }
    if (id === 'words') { const N = Math.sqrt(st.grid.length); if (st.words.length !== { easy: 3, normal: 5, hard: 8 }[mode]) bad.add('낱말 수'); st.words.forEach((w) => { const s = new Set(); for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (a || b) { const t = [...w].map((_, k) => (r + a * k >= 0 && r + a * k < N && c + b * k >= 0 && c + b * k < N ? (r + a * k) * N + c + b * k : -1)); if (t.every((z, k) => z >= 0 && st.grid[z] === w[k])) s.add(t.sort((x, y) => x - y).join()); } if (s.size !== 1) bad.add(`words/${mode} ${w} 자리 ${s.size}곳`); }); }
  }
  window.__drive = (id, mode, miss, stopAt) => new Promise((done) => {
    const t0 = Date.now(); let steps = 0, guided = 0, last = null, keys = new Set(), seen = new Set(), mem = 0, checked = false;
    const end = (ok) => { clearInterval(tm); const r = { ok, tall: Math.round(tall), text: q('.score-num')?.textContent, bad: [...bad] }; bad.clear(); tall = 0; done(r); };
    const tm = setInterval(() => {
      if (q('.s-practice')) { layout(`${id}/${mode}/연습 끝`); if (!guided) bad.add(`${id}/${mode}: 연습 안내가 없음`); return end(true); }
      if (q('.s-result')) { layout(`${id}/${mode}/결과`); return end(true); }
      if (Date.now() - t0 > 60000) { bad.add(`${id}/${mode}: 끝나지 않음 ${JSON.stringify(window.__T.now)?.slice(0, 200)}`); return end(false); }
      const x = window.__T.now; if (!x) return;
      const wrong = Math.random() < miss;
      if (x.kind !== last) { layout(`${id}/${mode}/${x.kind}`); last = x.kind; }
      if (stopAt && steps >= stopAt) return end(true);
      const c = q('.coach-on'); if (c && !c.disabled) { if (x.kind === 'choice' && +c.dataset.k !== x.ans) bad.add(`${id}/${mode}: 손가락이 오답을 가리킴`); layout(`${id}/${mode}/연습`); guided++; steps++; c.click(); return; }
      if (q('.coach') && q('.coach p').textContent !== '이번에는 혼자 해 보세요.') return;
      const st = x.st;
      if (st && !checked && !q('.coach')) { checked = true; validBoard(id, mode, st); }
      if (x.kind === 'gate') { if (press('[data-t=gate]')) steps++; }
      else if (x.kind === 'next') { press('[data-t=next]'); }
      else if (x.kind === 'choice') { if (!seen.has(x)) { seen.add(x); validate(id, mode, x); if (keys.has(x.q.key) && id !== 'stroop') bad.add(`${id}/${mode} 한 판에 같은 문제 ${x.q.key}`); keys.add(x.q.key); layout(`${id}/${mode}/문제`); } press(`[data-t=opt][data-k="${wrong ? (x.ans + 1) % x.q.options.length : x.ans}"]`); steps++; }
      else if (x.kind === 'fast') { const all = [...document.querySelectorAll('[data-t=key]')]; const e = wrong ? all.find((b) => !x.ans.includes(b.dataset.k) && !x.ans.includes(+b.dataset.k)) : all.find((b) => b.dataset.k == x.ans[0]); (e || all[0])?.click(); steps++; }
      else if (x.kind === 'pairs') { if (x.busy) return; const c = [...document.querySelectorAll('.flip')], on = c.filter((e) => e.classList.contains('on') && !e.classList.contains('got')), rest = c.filter((e) => !e.classList.contains('on')); if (!rest.length) return; const want = on.length ? rest.find((e) => x.deck[e.dataset.k] === x.deck[on[0].dataset.k]) : rest[0]; (wrong ? rest.at(-1) : want).click(); steps++; }
      else if (x.kind === 'sudoku') { const i = st.v.findIndex((v, k) => v !== st.sol[k]); if (i < 0) return; if (wrong && steps % 3 === 0) press('[data-t=hint]'); else { press(`[data-t=cell][data-k="${i}"]`); press(`[data-t=num][data-k="${wrong && !st.v[i] ? (st.sol[i] % Math.sqrt(st.v.length)) + 1 : st.sol[i]}"]`); } steps++; if (steps % 5 === 0) layout(`${id}/${mode}`); }
      else if (x.kind === 'trail') { const N = document.querySelectorAll('.node').length; if (st.at >= N) return; press(`[data-t=node][data-k="${wrong ? Math.min(N - 1, st.at + 1) : st.at}"]`); steps++; if (steps === 3) press('[data-t=hint]'); layout(`${id}/${mode}`); }
      else if (x.kind === 'words') { const k = st.words.findIndex((_, j) => !st.got.includes(j)); if (k < 0) return; const w = st.where[k]; press(`[data-t=cell][data-k="${w[0]}"]`); press(`[data-t=cell][data-k="${wrong ? (w[0] + 1) % st.grid.length : w.at(-1)}"]`); steps++; layout(`${id}/${mode}`); }
      else if (x.kind === 'patch') { const s = st.want.findIndex((_, j) => !x.good(j)); if (s < 0) return; if (wrong) return void (press('[data-t=hint]'), steps++); if (st.sel >= 0) press(`.sel[data-t=piece],.sel[data-t=slot]`); const p = st.want.findIndex((_, j) => j === s), at = st.put.indexOf(p); if (at >= 0) press(`[data-t=slot][data-k="${at}"]`); else press(`[data-t=piece][data-k="${p}"]`); if (st.rot[p]) for (let r = st.rot[p]; r < 4; r++) press('[data-t=turn]'); press(`[data-t=slot][data-k="${s}"]`); steps++; layout(`${id}/${mode}`); }
    }, 12);
  });
  window.__layout = (tag) => { layout(tag); const r = [...bad]; bad.clear(); return r; };
}

await cdp('Runtime.enable'); await cdp('Log.enable'); await cdp('Page.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.__T={speed:${SHOTS ? 1 : 25}};` });
const open = async () => { await cdp('Page.navigate', { url }); await sleep(500); await run(`(${driver})()`); };
await open();
const click = (s) => run(`(()=>{const e=document.querySelector('${s}');if(!e)throw new Error('없음 ${s}');e.click()})()`);
let fails = [], played = 0;
if (PART === 'practice') {
  await click('[data-t=games]'); const gs = await run(`[...document.querySelectorAll('[data-t=group]')].map(e=>e.dataset.k)`), snap = "JSON.stringify((d=>[Object.values(d.games).map(g=>[g.plays,g.best]),d.recent,d.saves,d.stamps])(JSON.parse(localStorage['meorikong.v1'])))";
  await run(`document.querySelector('[data-t=back]').click()`); await click('[data-t=settings]'); await click(`[data-t=font][data-k="${FONT}"]`); await click('[data-t=back]'); await click('[data-t=games]');
  for (const g of gs) { await click(`[data-t=group][data-k=${g}]`); for (const id of await run(`[...document.querySelectorAll('[data-t=game]')].map(e=>e.dataset.k)`)) { await click(`[data-t=game][data-k=${id}]`); for (const mode of ['easy', 'normal', 'hard']) for (let r = 0; r < ROUNDS; r++) {
    await click(`[data-t=mode][data-k=${mode}]`); const before = await run(snap); await run('window.__T.now=null'); await click('[data-t=practice]');
    if (SHOTS) { await sleep(id === 'lights' ? 4300 : id === 'flash' ? 700 : 700); await shot(`p-${id}-${mode}`); await click('[data-t=quit]'); continue; }
    const x = await run(`__drive('${id}','${mode}',0,0)`); fails.push(...x.bad); if (x.ok) played++; if (await run(snap) .then((a) => a.replace(/\[0,\{\}\],?/g, '')) !== before.replace(/\[0,\{\}\],?/g, '')) fails.push(id + ' 연습이 기록을 바꿈'); await click('[data-t=practice-back]');
  } await click('[data-t=back]'); } await click('[data-t=back]'); }
  // 하던 판이 있을 때 연습해도 그대로 남아 있어야 한다
  await click('[data-t=group][data-k=board]'); await click('[data-t=game][data-k=trail]'); await click('[data-t=mode][data-k=easy]'); await run('window.__T.now=null'); await click('[data-t=start]'); await run("__drive('trail','easy',0,3)"); await click('[data-t=quit]'); await click('[data-t=quit-yes]'); await click('[data-t=game][data-k=trail]'); const s0 = await run("JSON.stringify(JSON.parse(localStorage['meorikong.v1']).saves)"); await run('window.__T.now=null'); await click('[data-t=practice]'); await run("__drive('trail','easy',0,0)"); await click('[data-t=practice-start]'); if (!(await run("!!document.querySelector('[data-t=continue]')")) || s0 !== await run("JSON.stringify(JSON.parse(localStorage['meorikong.v1']).saves)")) fails.push('연습이 하던 판을 지움');
}
if (PART !== 'practice') { 
await click('[data-t=settings]'); await click(`[data-t=font][data-k="${FONT}"]`); fails.push(...await run('__layout("설정")')); await shot('01-설정'); await click('[data-t=back]');
fails.push(...await run('__layout("첫 화면")')); await shot('00-첫화면');
await click('[data-t=games]'); fails.push(...await run('__layout("전체 게임")')); await sleep(200); await shot('02-전체게임');
const groups = await run(`[...document.querySelectorAll('[data-t=group]')].map(e=>e.dataset.k)`);
for (const g of groups) {
  if (PART !== '-' && PART !== g) continue;
  await click(`[data-t=group][data-k=${g}]`); fails.push(...await run(`__layout("묶음 ${g}")`)); await shot(`03-${g}`);
  const ids = await run(`[...document.querySelectorAll('[data-t=game]')].map(e=>e.dataset.k)`);
  for (const id of ids) for (const mode of ['easy', 'normal', 'hard']) for (let r = 0; r < ROUNDS; r++) {
    await click(`[data-t=game][data-k=${id}]`); await click(`[data-t=mode][data-k=${mode}]`);
    fails.push(...await run(`__layout("${id}/${mode}/시작 전")`)); if (SHOTS && mode === 'easy') await shot(`${id}-0`);
    await run('window.__T.now=null'); await click('[data-t=start]');
    if (SHOTS) { // 사진 모드: 중간에 멈춰 찍고 나온다
      await run(`__drive('${id}','${mode}',0.3,${id === 'words' ? 2 : 3})`); await sleep(id === 'flash' ? 60 : 350); await shot(`${id}-${mode}`);
      await click('[data-t=quit]'); if (id === 'math' && mode === 'easy') { await sleep(200); await shot('04-그만하기'); } await click('[data-t=quit-yes]'); continue;
    }
    if (r % 2 === 0) { await click('[data-t=pause]'); await click('[data-t=resume]'); await click('[data-t=rule]'); fails.push(...await run(`__layout("${id}/${mode}/규칙")`)); await click('[data-t=resume]'); }
    const x = await run(`__drive('${id}','${mode}',${r % 2 ? 0 : 0.3},0)`);
    fails.push(...x.bad); if (x.ok) played++; if (x.tall > 2) talls.push(`${id}/${mode} ${x.tall}px`);
    if (r === 0) console.log(`${x.ok ? '완료' : '실패'} ${id}/${mode}  ${x.text}`);
    if (!x.ok) { await open(); await click('[data-t=games]'); await click(`[data-t=group][data-k=${g}]`); } else await click('[data-t=other]');
  }
  await click('[data-t=back]');
}
await click('[data-t=back]');
if (!SHOTS && ['-', 'flow'].includes(PART)) { // 오늘의 운동을 끝까지, 도장과 기록 확인
  await click('[data-t=daily]');
  for (let i = 0; i < 3; i++) { const plan = await run(`JSON.parse(localStorage['meorikong.v1']).daily`); await run('window.__T.now=null'); await click('[data-t=start]'); const x = await run(`__drive('${plan.games[i]}',JSON.parse(localStorage['meorikong.v1']).daily.games[${i}]==='sudoku'?'easy':JSON.parse(localStorage['meorikong.v1']).games['${plan.games[i]}'].mode,0,0)`); fails.push(...x.bad.filter((b) => !b.includes('문제 오류'))); if (!x.ok) fails.push('오늘의 운동 멈춤'); await click('[data-t=daily-next]'); }
  fails.push(...await run('__layout("도장")')); const d = await run(`JSON.parse(localStorage['meorikong.v1'])`); if (d.stamps.length !== 1) fails.push('도장 수'); console.log('오늘의 운동', d.daily.games.join(' → '), '도장', d.stamps.length);
  await click('[data-t=home]'); await click('[data-t=record]'); fails.push(...await run('__layout("기록")')); if (await run(`document.querySelectorAll('.game-rec').length`) < 3) fails.push('게임별 기록이 비어 있음'); await click('[data-t=back]');
  // 이어서 하기: 새로 고침 뒤에도 판이 남아 있는지
  for (const id of ['sudoku', 'trail', 'patch', 'words']) { await click('[data-t=games]'); await click('[data-t=group][data-k=board]'); await click(`[data-t=game][data-k=${id}]`); await click('[data-t=mode][data-k=normal]'); await run('window.__T.now=null'); await click('[data-t=start]'); await run(`__drive('${id}','normal',0,2)`); await open(); await click('[data-t=games]'); await click('[data-t=group][data-k=board]'); await click(`[data-t=game][data-k=${id}]`); await click('[data-t=continue]'); const x = await run(`__drive('${id}','normal',0,0)`); if (!x.ok) fails.push(`${id} 이어서 하기`); fails.push(...x.bad); await click('[data-t=home]'); }
  // 20일 동안의 운동 구성: 번쩍 찾기는 매일, 2·3번은 전날과 달라야 한다 (중간에 스트룹 빼기)
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "if(window.name){const D=Date,o=window.name*864e5;window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+o)}static now(){return D.now()+o}}}" });
  let prev = [], mix = new Set();
  for (let i = 1; i <= 20; i++) { await run('window.name=' + i); if (i === 10) { await click('[data-t=settings]'); await click('[data-t=noStroop]'); } await cdp('Page.reload'); await sleep(250); const p = await run("JSON.parse(localStorage['meorikong.v1']).daily.games"); p.forEach((x) => mix.add(x)); if (p[0] !== 'flash' || p[1] === prev[1] || p[2] === prev[2]) fails.push('운동 구성 겹침 ' + prev + ' / ' + p); if (i > 10 && p.includes('stroop')) fails.push('뺀 스트룹이 나옴'); prev = p; }
  console.log('20일 구성에 나온 게임', [...mix].join(', ')); await run('window.name=""'); await open();
  // 기록 초기화
  await click('[data-t=settings]'); await click('[data-t=reset]'); await click('[data-t=reset-yes]'); await click('[data-t=ok]'); const z = await run(`JSON.parse(localStorage['meorikong.v1'])`); if (z.stamps.length || Object.keys(z.games).length) fails.push('초기화 안 됨');
  // 저장이 막힌 환경
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `Object.defineProperty(window,'localStorage',{get(){throw new Error('막힘')}})` });
  await open(); await click('[data-t=games]'); await click('[data-t=group][data-k=choice]'); await click('[data-t=game][data-k=math]'); await click('[data-t=start]'); const y = await run(`__drive('math','easy',0,0)`); console.log('저장 막힌 환경', y.ok ? '정상' : '실패'); if (!y.ok) fails.push('저장 막힌 환경');
}
}
fails = [...new Set(fails)];
console.log(`\n${W}×${H} 글자 ${FONT}: 끝까지 간 판 ${played}`); if (talls.length) console.log('세로로 밀어야 하는 화면:', [...new Set(talls)].join(', '));
console.log(fails.length ? `문제 ${fails.length}건\n` + fails.slice(0, 40).join('\n') : '문제 없음'); console.log(errors.length ? '콘솔 오류:\n' + [...new Set(errors)].join('\n') : '콘솔 오류 없음');
await cdp('Browser.close'); process.exit(fails.length || errors.length ? 1 : 0);

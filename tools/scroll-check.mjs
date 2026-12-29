// PC 화면에서 연습하는 동안 스크롤이 생겼다 사라지는지 매 프레임 잰다. 실행: node tools/scroll-check.mjs [가로] [세로]
import { spawn } from 'node:child_process'; import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url';
const [W = 718, H = 1230] = process.argv.slice(2).map(Number);
const c = spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'mk-'))}`, '--mute-audio', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const u = await new Promise((ok) => { let s = ''; c.stderr.on('data', (d) => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); });
const p = (await (await fetch(`http://127.0.0.1:${new URL(u).port}/json`)).json()).find((t) => t.type === 'page'), ws = new WebSocket(p.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let n = 0; const w = new Map(); ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) w.get(m.id)(m); };
const cdp = (method, params = {}) => new Promise((ok) => { w.set(++n, ok); ws.send(JSON.stringify({ id: n, method, params })); }), run = async (x) => { const r = await cdp('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception.description); return r.result.result.value; };
await cdp('Page.enable'); await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: pathToFileURL(fileURLToPath(new URL('../index.html', import.meta.url))).href }); await new Promise((r) => setTimeout(r, 500));
const click = (s) => run(`document.querySelector('${s}').click()`); let bad = 0;
await click('[data-t=games]');
for (const g of await run(`[...document.querySelectorAll('[data-t=group]')].map(e=>e.dataset.k)`)) { await click(`[data-k=${g}]`);
  for (const id of await run(`[...document.querySelectorAll('[data-t=game]')].map(e=>e.dataset.k)`)) { await click(`[data-k=${id}]`); await click('[data-k=hard]'); await click('[data-t=practice]');
    const r = await run(`new Promise(ok=>{const t0=performance.now();let doc=0,st=0,flips=0,was=null,next=700;(function f(){const t=performance.now()-t0,d=document.documentElement,s=document.querySelector('.stage');const a=d.scrollHeight-d.clientHeight,b=s?s.scrollHeight-s.clientHeight:0;doc=Math.max(doc,a);st=Math.max(st,b);const now=(a>0)+'/'+(b>0);if(was!==null&&now!==was)flips++;was=now;if(t>next){next+=700;document.querySelector('.coach-on')?.click()}if(t>2600||!s)return ok({doc,st,flips});requestAnimationFrame(f)})()})`);
    if (r.doc > 0 || r.st > 0 || r.flips) bad++; console.log(id, `화면 넘침 ${r.doc}px, 문제 칸 넘침 ${r.st}px, 깜빡임 ${r.flips}번`);
    await run(`(document.querySelector('[data-t=quit]')||document.querySelector('[data-t=practice-back]')).click()`); await click('[data-t=back]'); } await click('[data-t=back]'); }
console.log(bad ? `스크롤이 생기는 게임 ${bad}종` : '스크롤 문제 없음'); await cdp('Browser.close'); process.exit(bad ? 1 : 0);

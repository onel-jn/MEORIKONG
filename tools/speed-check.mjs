// 켜는 순간과 사용 중에 화면에 나오지 못하고 빠진 장면 수를 잰다. 실행: node tools/speed-check.mjs index.html 이름 1920 950 1
import { spawn } from 'node:child_process'; import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join,resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
const [file='index.html',label='머리콩',W=1920,H=950,dpr=1]=process.argv.slice(2);
const c=spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=0',`--user-data-dir=${mkdtempSync(join(tmpdir(),'mk-'))}`,'--mute-audio',...(process.env.SOFT?['--disable-gpu']:[]),`--window-size=${W},${H}`,'about:blank'],{stdio:['ignore','ignore','pipe']});
const u=await new Promise(ok=>{let s='';c.stderr.on('data',d=>{s+=d;const m=s.match(/ws:\/\/\S+/);if(m)ok(m[0])})});
const p=(await(await fetch(`http://127.0.0.1:${new URL(u).port}/json`)).json()).find(t=>t.type==='page'),ws=new WebSocket(p.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let n=0,fin;const w=new Map(),ev=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)w.get(m.id)(m.result);if(m.method==='Tracing.dataCollected')ev.push(...m.params.value);if(m.method==='Tracing.tracingComplete')fin()};
const cdp=(method,params={})=>new Promise(ok=>{w.set(++n,ok);ws.send(JSON.stringify({id:n,method,params}))}),sleep=ms=>new Promise(r=>setTimeout(r,ms)),run=x=>cdp('Runtime.evaluate',{expression:x,awaitPromise:true});
await cdp('Page.enable');await cdp('Emulation.setDeviceMetricsOverride',{width:+W,height:+H,deviceScaleFactor:+dpr,mobile:false});await sleep(2500);
const out=[];const ph=async(name,fn)=>{ev.length=0;await cdp('Tracing.start',{transferMode:'ReportEvents',traceConfig:{includedCategories:['cc','benchmark','viz','gpu','devtools.timeline','disabled-by-default-devtools.timeline']}});const t=Date.now();await fn();const d=new Promise(r=>fin=r);await cdp('Tracing.end');await d;
let ok=0,drop=0;for(const e of ev){const s=e.args?.chrome_frame_reporter||e.args?.frame_reporter;if(e.name==='PipelineReporter'&&s?.state){if(/DROPPED/.test(s.state)&&s.affects_smoothness!==false)drop++;else if(/PRESENTED/.test(s.state))ok++}}
const g=ev.filter(e=>e.name==='GPUTask'&&e.dur);const gm=g.reduce((s,e)=>s+e.dur,0)/1000,gx=Math.max(0,...g.map(e=>e.dur))/1000;out.push(`${name}: 나옴 ${ok} 빠짐 ${drop} GPU ${gm.toFixed(0)}ms 최장 ${gx.toFixed(0)}ms`)};
const scroll=async()=>{for(let i=0;i<4;i++)await cdp('Input.synthesizeScrollGesture',{x:W/2,y:H/2,yDistance:i%2?500:-500,speed:1500,gestureSourceType:'mouse'})};
await ph('켜기',async()=>{await cdp('Page.navigate',{url:pathToFileURL(resolve(file)).href});await sleep(1800)});
await ph('가만히',()=>sleep(6000));
await ph('첫화면 밀기',scroll);
await ph('전체게임',async()=>{await run("document.querySelector('[data-t=games]').click()");await sleep(700);await scroll()});
await ph('게임열기',async()=>{await run("document.querySelector('[data-k=choice]').click()");await sleep(500);await run("document.querySelector('[data-k=math]').click()");await sleep(500);await run("document.querySelector('[data-t=start]').click()");await sleep(700)});
console.log(label,W+'x'+H+'@'+dpr,'\n  '+out.join('\n  '));c.kill();process.exit();

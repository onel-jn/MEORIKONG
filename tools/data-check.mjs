// 문제 자료의 개수와 중복, 속담 문장을 확인한다. 실행: node tools/data-check.mjs
import { readFileSync } from 'node:fs';
const f = (n) => readFileSync(new URL(`../src/${n}.js`, import.meta.url), 'utf8');
const d = Function('window', 'document', 'localStorage', f('core') + f('data') + 'return {CHO_WORDS,CHO_CLUES,PROVERBS,LINKS,HIDDEN,SORTS,chosung}')({}, {}, { getItem: () => null, setItem() {} });
let bad = 0; const no = (m) => { bad++; console.log('✗', m); };
const dup = (a) => a.filter((x, i) => a.indexOf(x) !== i);
const words = Object.values(d.CHO_WORDS).flat();
console.log('초성 낱말', new Set(words).size, '/ 설명', Object.keys(d.CHO_CLUES).length, '/ 속담', d.PROVERBS.length, '/ 단어 연결', Object.entries(d.LINKS).map(([k, v]) => k + ' ' + v.length).join(', '), '/ 숨은 낱말', Object.entries(d.HIDDEN).map(([k, v]) => k + ' ' + v.length).join(', '));
if (dup(words).length) no('초성 중복 ' + dup(words)); if (new Set(words).size < 200) no('초성 200 미만');
for (const w of Object.keys(d.CHO_CLUES)) { if (!words.includes(w)) no('설명만 있는 낱말 ' + w); if (d.CHO_CLUES[w].includes(w)) no('설명에 답이 들어감 ' + w); }
for (const [t, ws] of Object.entries(d.CHO_WORDS)) for (const w of ws) if (ws.filter((x) => d.chosung(x) !== d.chosung(w)).length < 3) no('보기 부족 ' + t + w);
for (const p of d.PROVERBS) if (new Set([p.ans, ...p.wrong]).size !== 4) no('속담 보기 ' + p.a);
if (d.PROVERBS.length < 60) no('속담 60 미만'); if (Object.values(d.LINKS).flat().length < 80) no('단어 연결 80 미만');
for (const l of Object.values(d.LINKS).flat()) if (new Set([l.ans, ...l.wrong]).size !== 4) no('연결 보기 ' + l.q);
for (const [t, ws] of Object.entries(d.HIDDEN)) { if (ws.length < 30) no(t + ' 30 미만'); if (dup(ws).length) no(t + ' 중복 ' + dup(ws)); if (ws.some((w) => w.length < 2)) no(t + ' 한 글자'); }
const s = Object.values(d.SORTS).flat(); if (dup(s).length) no('분류 중복 ' + dup(s));
console.log(bad ? `문제 ${bad}건` : '자료 문제 없음'); process.exit(bad ? 1 : 0);

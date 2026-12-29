// src/의 조각을 합쳐 파일 하나짜리 index.html을 만든다.  실행: node build.mjs
import { Script } from 'node:vm';
import { readFileSync as read, writeFileSync } from 'node:fs';
const at = (f) => read(new URL(`./src/${f}`, import.meta.url), 'utf8');
export const PARTS = ['core', 'art', 'data', 'frames', 'games-choice', 'games-fast', 'games-memory', 'games-board', 'coach', 'app'];
const js = `(() => {\n'use strict';\n${PARTS.map((p) => at(p + '.js')).join('\n')}\n})();`;
new Script(js, { filename: 'index.html 스크립트' }); // 문법이 틀리면 여기서 멈춘다
const html = at('index.html').replace('/*CSS*/', () => at('style.css')).replace('/*JS*/', () => js);
writeFileSync(new URL('./index.html', import.meta.url), html);
console.log(`index.html ${(html.length / 1024).toFixed(0)}KB`);

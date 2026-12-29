/* ── 그림: 모두 직접 그린 SVG ─────────────────────────── */
let artId = 0;
const BEANS = {
  pea: { name: '완두콩', a: '#E4FF9A', b: '#7EDB5A', c: '#2FA860', d: 'M100 22C148 20 182 56 181 102S146 183 99 181S18 146 20 99S54 24 100 22Z' },
  chick: { name: '병아리콩', a: '#FFF0A3', b: '#FFC247', c: '#F58A2C', d: 'M92 30C98 14 112 12 116 28C156 32 184 62 182 108S146 184 98 182S18 150 20 104C22 64 52 34 92 30Z' },
  kidney: { name: '강낭콩', a: '#FFD3D3', b: '#FF8593', c: '#E5405E', d: 'M58 26C96 10 160 22 178 76S164 186 112 184C78 183 74 158 60 140S16 112 18 78C19 52 34 36 58 26Z' },
  fence: { name: '울타리콩', a: '#EBDCFF', b: '#B197FF', c: '#7350E0', d: 'M100 36C156 34 190 62 189 102S150 168 98 167S10 140 12 100S50 38 100 36Z' },
  black: { name: '서리태', a: '#8D93A3', b: '#484C59', c: '#1D1F26', d: 'M100 28C144 26 178 60 178 104S142 180 99 179S22 146 23 101S58 30 100 28Z' },
};
function bean(kind, { mood = 'smile', felt = false, sprout = kind === 'pea', cls = '' } = {}) {
  const b = BEANS[kind], id = 'b' + ++artId;
  const lift = kind === 'kidney' ? -14 : 0, dx = kind === 'kidney' ? 6 : 0;
  const eye = (x) => (mood === 'cheer'
    ? `<path d="M${x - 15} 100q15 -20 30 0" fill="none" stroke="#17191C" stroke-width="7" stroke-linecap="round"/>`
    : mood === 'sleep'
      ? `<path d="M${x - 15} 94q15 14 30 0" fill="none" stroke="#17191C" stroke-width="7" stroke-linecap="round"/>`
      : `<g class="eye"><ellipse cx="${x}" cy="94" rx="19" ry="22" fill="#fff"/><g class="pupil"><circle cx="${x + 2}" cy="97" r="11.5" fill="#17191C"/><circle cx="${x + 6}" cy="92" r="3.8" fill="#fff"/></g></g>`);
  const mouth = { smile: 'M90 124q11 11 22 0', cheer: 'M86 116q15 26 30 0Z', sleep: 'M95 124h12', wow: '' }[mood];
  return `<svg class="bean ${cls}" viewBox="0 0 200 200" aria-hidden="true"><defs>
<radialGradient id="${id}" cx=".34" cy=".26" r=".85"><stop offset="0" stop-color="${b.a}"/><stop offset=".48" stop-color="${b.b}"/><stop offset="1" stop-color="${b.c}"/></radialGradient>
${felt ? `<filter id="${id}f" x="-8%" y="-8%" width="116%" height="116%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="9" result="s"/><feColorMatrix in="n" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.6 -.72" result="w"/><feComposite in="w" in2="s" operator="in" result="g"/><feMerge><feMergeNode in="s"/><feMergeNode in="g"/></feMerge></filter>` : ''}</defs>
<g${felt ? ` filter="url(#${id}f)"` : ''}>${sprout ? '<path d="M100 32C99 20 101 14 104 6" stroke="#2C8A4C" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M103 12C84 -6 62 0 56 14c18 12 36 10 47 -2Z" fill="#4DBF62"/><path d="M104 10c14 -16 38 -12 46 2c-16 12 -34 10 -46 -2Z" fill="#7EDB5A"/>' : ''}
<path d="${b.d}" fill="url(#${id})"/>${kind === 'fence' ? '<g fill="#5B35C4" opacity=".45"><ellipse cx="42" cy="74" rx="7" ry="5"/><ellipse cx="34" cy="112" rx="5" ry="7"/><ellipse cx="160" cy="76" rx="8" ry="5"/><ellipse cx="166" cy="116" rx="5" ry="6"/><ellipse cx="62" cy="146" rx="8" ry="5"/><ellipse cx="136" cy="148" rx="6" ry="4"/></g>' : ''}${kind === 'black' ? '<ellipse cx="100" cy="158" rx="22" ry="6" fill="#C9CDD6" opacity=".75"/>' : ''}</g>
<g transform="translate(${dx} ${lift})">${mood !== 'sleep' ? '<ellipse cx="50" cy="120" rx="11" ry="7" fill="#FF7A6B" opacity=".38"/><ellipse cx="152" cy="120" rx="11" ry="7" fill="#FF7A6B" opacity=".38"/>' : ''}${eye(77)}${eye(125)}${mood === 'wow' ? '<ellipse cx="101" cy="130" rx="7" ry="9" fill="#17191C"/>' : `<path d="${mouth}" fill="${mood === 'cheer' ? '#17191C' : 'none'}" stroke="${kind === 'black' ? '#fff' : '#17191C'}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`}</g></svg>`;
}

/* 이름표: 두 번째 O 자리에 콩이 앉은 MEORIKONG */
const LOGO = `<svg class="logo" viewBox="0 0 426 64" role="img" aria-label="MEORIKONG"><g fill="none" stroke="#17191C" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"><path d="M8 54V10L26 36L44 10V54M88 10H63V54H88M63 32H84M159 54V10H174A12 12 0 0 1 174 34H159M174 34L188 54M206 10V54M224 10V54M250 10L225 34M233 28L252 54M328 54V10L358 54V10M412 17C403 6 376 7 376 32S408 58 416 48V35H401"/><ellipse cx="122" cy="32" rx="19" ry="22"/></g><ellipse cx="288" cy="32" rx="25" ry="28" fill="#5CCB5F"/><circle cx="279" cy="29" r="7" fill="#fff"/><circle cx="297" cy="29" r="7" fill="#fff"/><circle cx="280.500" cy="30.500" r="3.600" fill="#17191C"/><circle cx="298.500" cy="30.500" r="3.600" fill="#17191C"/></svg>`;

/* 간단한 그림 14가지: 번쩍 찾기, 방금 그 그림, 짝 맞추기에서 사용 */
const K = '#17191C';
const SYMBOLS = {
  달: '<path d="M62 12A40 40 0 1 0 88 66A32 32 0 0 1 62 12Z" fill="#FFC247"/>',
  해: '<g stroke="#F58A2C" stroke-width="8" stroke-linecap="round"><path d="M50 6V16M50 84V94M6 50H16M84 50H94M19 19L26 26M74 74L81 81M81 19L74 26M26 74L19 81"/></g><circle cx="50" cy="50" r="24" fill="#FF7A45"/>',
  구름: '<path d="M26 76A18 18 0 0 1 26 40A24 24 0 0 1 72 36A20 20 0 0 1 76 76Z" fill="#6FB6F5"/>',
  우산: '<path d="M8 52A42 42 0 0 1 92 52Q82 42 71 52Q60 42 50 52Q40 42 29 52Q18 42 8 52Z" fill="#E5405E"/><path d="M50 50V82Q50 92 60 92T70 82" fill="none" stroke="#17191C" stroke-width="6" stroke-linecap="round"/>',
  집: '<path d="M18 46H82V90H18Z" fill="#FFE1A8"/><path d="M6 50L50 12L94 50Z" fill="#C94F3D"/><path d="M42 62H58V90H42Z" fill="#7A4A2B"/>',
  나무: '<path d="M43 60H57V94H43Z" fill="#8A5A34"/><path d="M50 6C74 6 80 24 76 32C92 38 88 66 66 66H34C12 66 8 38 24 32C20 24 26 6 50 6Z" fill="#2FA860"/>',
  꽃: '<g fill="#FF8FB3"><circle cx="50" cy="24" r="17"/><circle cx="75" cy="42" r="17"/><circle cx="65" cy="71" r="17"/><circle cx="35" cy="71" r="17"/><circle cx="25" cy="42" r="17"/></g><circle cx="50" cy="51" r="15" fill="#FFD84D"/>',
  물고기: '<path d="M8 50C22 22 56 22 70 46L92 28V72L70 54C56 78 22 78 8 50Z" fill="#2E8FD6"/><circle cx="27" cy="45" r="5" fill="#fff"/><circle cx="26" cy="45" r="2.6" fill="#17191C"/><path d="M44 36Q52 50 44 64" stroke="#fff" stroke-width="4" fill="none"/>',
  열쇠: '<g fill="none" stroke="#C98A12" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"><circle cx="30" cy="34" r="19"/><path d="M44 48L84 88M70 74L82 62M58 62L66 54"/></g>',
  종: '<path d="M50 12C72 12 76 34 78 54L88 74H12L22 54C24 34 28 12 50 12Z" fill="#FFB52E"/><circle cx="50" cy="83" r="9" fill="#17191C"/>',
  찻잔: '<path d="M14 36H72V60A24 24 0 0 1 48 84H38A24 24 0 0 1 14 60Z" fill="#7350E0"/><path d="M72 44H78A12 12 0 0 1 78 68H70" fill="none" stroke="#7350E0" stroke-width="8"/><path d="M32 26Q26 18 32 10M52 26Q46 18 52 10" stroke="#17191C" stroke-width="5" fill="none" stroke-linecap="round"/>',
  돛단배: '<path d="M8 66H92L78 90H24Z" fill="#8A5A34"/><path d="M50 8V60H16Z" fill="#fff" stroke="#17191C" stroke-width="4" stroke-linejoin="round"/><path d="M58 20V60H84Z" fill="#E5405E"/>',
  버섯: '<path d="M36 50H64L68 88Q50 96 32 88Z" fill="#FFE9C9" stroke="#17191C" stroke-width="3"/><path d="M8 56C8 26 28 10 50 10S92 26 92 56Z" fill="#D93E3E"/><g fill="#fff"><circle cx="34" cy="34" r="7"/><circle cx="58" cy="26" r="6"/><circle cx="72" cy="42" r="7"/></g>',
  나비: '<g fill="#8F6BFF"><path d="M48 48C40 14 8 10 8 34S30 58 48 50Z"/><path d="M52 48C60 14 92 10 92 34S70 58 52 50Z"/></g><g fill="#FFB52E"><path d="M48 52C30 54 14 66 24 80S46 74 48 54Z"/><path d="M52 52C70 54 86 66 76 80S54 74 52 54Z"/></g><path d="M50 32V78M50 32L42 18M50 32L58 18" stroke="#17191C" stroke-width="5" stroke-linecap="round"/>',
};
const SYM_NAMES = Object.keys(SYMBOLS);
const symbol = (n) => `<svg class="sym" viewBox="0 0 100 100" role="img" aria-label="${n}">${SYMBOLS[n]}</svg>`;

/* 도형: 다음은 무엇, 분류하기, 불빛 순서에서 사용 */
const SHAPES = {
  동그라미: ['<circle cx="50" cy="50" r="36" X/>', '#2E8FD6'],
  세모: ['<path d="M50 14L90 82H10Z" X/>', '#E5405E'],
  네모: ['<rect x="16" y="16" width="68" height="68" rx="6" X/>', '#2C9A57'],
  별: ['<path d="M50 8L62 37L93 40L69 60L77 91L50 74L23 91L31 60L7 40L38 37Z" X/>', '#E08600'],
};
const SHAPE_NAMES = Object.keys(SHAPES);
const shape = (n, solid = true, color) => {
  const c = color || SHAPES[n][1];
  return `<svg class="shp" viewBox="0 0 100 100" role="img" aria-label="${solid ? '속이 찬' : '속이 빈'} ${n}">${SHAPES[n][0].replace('X', `fill="${solid ? c : '#fff'}" stroke="${c}" stroke-width="9" stroke-linejoin="round"`)}</svg>`;
};

function clockFace(hh, mm) {
  const hand = (deg, len, w) => { const a = (deg - 90) * Math.PI / 180; return `<line x1="100" y1="100" x2="${(100 + Math.cos(a) * len).toFixed(1)}" y2="${(100 + Math.sin(a) * len).toFixed(1)}" stroke="${K}" stroke-width="${w}" stroke-linecap="round"/>`; };
  const nums = range(12, 1).map((n) => { const a = (n * 30 - 90) * Math.PI / 180; return `<text x="${(100 + Math.cos(a) * 70).toFixed(1)}" y="${(100 + Math.sin(a) * 70 + 7).toFixed(1)}">${n}</text>`; }).join('');
  const ticks = range(60).map((n) => { const a = n * 6 * Math.PI / 180, r = n % 5 ? 87 : 84; return `<line x1="${(100 + Math.cos(a) * r).toFixed(1)}" y1="${(100 + Math.sin(a) * r).toFixed(1)}" x2="${(100 + Math.cos(a) * 91).toFixed(1)}" y2="${(100 + Math.sin(a) * 91).toFixed(1)}" stroke="${K}" stroke-width="${n % 5 ? 1.2 : 3}"/>`; }).join('');
  return `<svg class="clock" viewBox="0 0 200 200" role="img" aria-label="바늘 시계"><circle cx="100" cy="100" r="96" fill="#fff" stroke="${K}" stroke-width="6"/>${ticks}<g font-size="20" font-weight="800" text-anchor="middle" fill="${K}">${nums}</g>${hand((hh % 12) * 30 + mm / 2, 42, 10)}${hand(mm * 6, 62, 5.5)}<circle cx="100" cy="100" r="8" fill="#5CCB5F" stroke="${K}" stroke-width="4"/></svg>`;
}

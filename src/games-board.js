/* ── 묶음 4. 판 채우기 ───────────────────────────────── */
/* 스도쿠: 숫자를 하나씩 빼면서 답이 하나뿐인지 매번 확인한다 */
const SUDOKU = { easy: [4, 2, 2, 8], normal: [6, 3, 2, 18], hard: [9, 3, 3, 46] }; // 크기, 묶음 가로, 묶음 세로, 빈칸 수
function solveSudoku(g, N, bw, bh, limit) {
  const R = Array(N).fill(0), C = Array(N).fill(0), B = Array(N).fill(0), full = (1 << N) - 1;
  const bx = (r, c) => Math.floor(r / bh) * (N / bw) + Math.floor(c / bw), a = g.slice();
  let n = 0, first = null;
  for (let i = 0; i < a.length; i++) if (a[i]) { const r = Math.floor(i / N), c = i % N, m = 1 << (a[i] - 1); if ((R[r] | C[c] | B[bx(r, c)]) & m) return { n: 0 }; R[r] |= m; C[c] |= m; B[bx(r, c)] |= m; }
  (function go() {
    let at = -1, best = 99, mask = 0;
    for (let i = 0; i < a.length; i++) if (!a[i]) { const m = full & ~(R[Math.floor(i / N)] | C[i % N] | B[bx(Math.floor(i / N), i % N)]); let k = 0; for (let x = m; x; x &= x - 1) k++; if (k < best) { best = k; at = i; mask = m; if (k < 2) break; } }
    if (at < 0) { n++; first = first || a.slice(); return; }
    const r = Math.floor(at / N), c = at % N, b = bx(r, c);
    for (const v of shuffle(range(N, 1))) { const m = 1 << (v - 1); if (!(mask & m)) continue; a[at] = v; R[r] |= m; C[c] |= m; B[b] |= m; go(); a[at] = 0; R[r] ^= m; C[c] ^= m; B[b] ^= m; if (n >= limit) return; }
  })();
  return { n, first };
}
function makeSudoku(mode) {
  const [N, bw, bh, holes] = SUDOKU[mode], sol = solveSudoku(Array(N * N).fill(0), N, bw, bh, 1).first, g = sol.slice();
  let left = holes;
  for (const i of shuffle(range(N * N))) { if (!left) break; const v = g[i]; g[i] = 0; if (solveSudoku(g, N, bw, bh, 2).n === 1) left--; else g[i] = v; }
  return { key: g.join(''), given: g, sol };
}
game({
  id: 'sudoku', group: 'board', name: '스도쿠', desc: '겹치지 않게 숫자를 채워요',
  modes: { easy: '4×4', normal: '6×6', hard: '9×9' },
  rule: (m) => { const N = SUDOKU[m][0]; return [`빈칸에 1부터 ${N}까지 숫자를 채우세요.`, '가로줄, 세로줄, 굵은 선 안에서 같은 숫자가 겹치면 안 돼요.', '칸을 누른 다음 아래 숫자를 누르세요.', '시간제한이 없어요. 막히면 힌트를 누르세요.']; },
  start(ctx) {
    const [N, bw, bh] = SUDOKU[ctx.practice ? 'easy' : ctx.mode];
    let st = ctx.saved;
    if (ctx.practice) { // 세 줄에서 한 칸씩만 비운 작은 판
      const sol = solveSudoku(Array(16).fill(0), 4, 2, 2, 1).first, given = sol.slice();
      sample(range(4), 3).forEach((r) => { given[r * 4 + ri(0, 3)] = 0; });
      st = { given, sol, v: given.slice(), sel: given.findIndex((x) => x) };
    }
    if (!st) { const p = ctx.fresh(() => makeSudoku(ctx.mode), new Set(), 10); st = { given: p.given, sol: p.sol, v: p.given.slice(), sel: p.given.indexOf(0) }; }
    const total = st.given.filter((x) => !x).length;
    let look = [];
    const wrong = () => range(N * N).filter((i) => st.v[i] && st.v[i] !== st.sol[i]);
    const b = boardFrame(ctx, { ask: '빈칸에 숫자를 채우세요', state: st, total, left: () => st.v.filter((x) => !x).length, hint() {
      const i = !st.given[st.sel] && st.v[st.sel] !== st.sol[st.sel] ? st.sel : range(N * N).find((k) => st.v[k] !== st.sol[k]);
      if (i == null) return null;
      st.sel = i; st.v[i] = st.sol[i]; look = []; ctx.clock.later(after, 0); return `이 칸은 ${st.sol[i]}입니다.`;
    } });
    const cells = range(N * N).map((i) => h('button', { 'data-t': 'cell', 'data-k': i, onclick: () => { st.sel = i; Sound.tap(); paint(); } }));
    b.box.append(h('div', { class: `sudoku n${N}`, style: `--n:${N}` }, cells));
    const paint = () => cells.forEach((el, i) => {
      const r = Math.floor(i / N), c = i % N, sr = Math.floor(st.sel / N), sc = st.sel % N;
      const near = r === sr || c === sc || (Math.floor(r / bh) === Math.floor(sr / bh) && Math.floor(c / bw) === Math.floor(sc / bw));
      el.className = [st.given[i] ? 'given' : '', i === st.sel ? 'sel' : near ? 'near' : '', st.v[i] && st.v[i] === st.v[st.sel] && i !== st.sel ? 'same' : '', look.includes(i) ? 'look' : '', (c + 1) % bw === 0 && c < N - 1 ? 'br' : '', (r + 1) % bh === 0 && r < N - 1 ? 'bb' : ''].join(' ');
      el.textContent = st.v[i] || ''; el.setAttribute('aria-label', `${r + 1}행 ${c + 1}열 ${st.v[i] || '빈칸'}`);
    });
    const after = () => {
      paint();
      if (st.v.some((x) => !x)) return;
      look = wrong();
      if (!look.length) { cells.forEach((x) => { x.disabled = true; }); return b.done(); }
      st.miss += look.length; b.tell(`거의 다 왔어요. 점선으로 표시한 ${look.length}칸을 다시 봐 주세요.`); paint();
    };
    const put = (v) => {
      if (st.given[st.sel]) return b.tell('처음부터 있던 숫자예요. 빈칸을 골라 주세요.');
      st.v[st.sel] = v; look = look.filter((x) => x !== st.sel); b.note.textContent = ''; Sound.tap(); b.changed(); after();
    };
    ctx.foot.replaceChildren(h('div', { class: `pad-num n${N}` }, range(N, 1).map((v) => h('button', { class: 'opt', 'data-t': 'num', 'data-k': v, onclick: () => put(v) }, String(v))), h('button', { class: 'opt', onclick: () => put(0) }, '지움')));
    paint(); peek({ kind: 'sudoku', st });
  },
});

const GANADA = [...'가나다라마바사아자차'];
game({
  id: 'trail', group: 'board', name: '숫자 잇기', desc: '차례대로 눌러 선을 이어요',
  modes: { easy: '1부터 10', normal: '1부터 25', hard: '1-가-2-나' },
  rule: (m) => [{ easy: '1부터 10까지 차례대로 누르세요.', normal: '1부터 25까지 차례대로 누르세요.', hard: '1, 가, 2, 나, 3, 다처럼 숫자와 글자를 번갈아 누르세요. 10과 차에서 끝나요.' }[m], '누를 때마다 선이 이어져요.', '시간제한이 없어요. 못 찾겠으면 힌트를 누르세요.'],
  start(ctx) {
    const seq = ctx.practice ? (ctx.mode === 'hard' ? ['1', '가', '2', '나', '3', '다'] : range(5, 1).map(String)) : ctx.mode === 'easy' ? range(10, 1).map(String) : ctx.mode === 'normal' ? range(25, 1).map(String) : range(10, 1).flatMap((n) => [String(n), GANADA[n - 1]]);
    const [cols, rows] = ctx.practice || ctx.mode === 'easy' ? [3, 4] : ctx.mode === 'normal' ? [5, 5] : [4, 5];
    let st = ctx.saved;
    if (!st) st = { at: 0, pos: sample(range(cols * rows), seq.length).map((c) => [((c % cols) + 0.5 + (Math.random() - 0.5) * 0.16) / cols * 100, (Math.floor(c / cols) + 0.5 + (Math.random() - 0.5) * 0.16) / rows * 100]) };
    const b = boardFrame(ctx, { ask: '차례대로 이어 주세요', state: st, total: seq.length, left: () => seq.length - st.at, hint() { nodes[st.at].classList.add('glow'); return `다음은 ${seq[st.at]}. 반짝이는 동그라미예요.`; } });
    const line = h('div', { class: 'lines' });
    const nodes = seq.map((t, i) => h('button', { class: 'node', style: `left:${st.pos[i][0]}%;top:${st.pos[i][1]}%`, 'data-t': 'node', 'data-k': i, onclick: () => hit(i) }, t));
    b.box.append(h('div', { class: `trail n${Math.max(10, seq.length)}` }, line, nodes));
    const paint = () => {
      nodes.forEach((n, i) => { n.classList.toggle('done', i < st.at); if (i < st.at) n.classList.remove('glow'); });
      line.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${st.pos.slice(0, st.at).map((p) => p.join()).join(' ')}"/></svg>`;
    };
    const hit = (i) => {
      if (i < st.at) return;
      if (i !== st.at) { st.miss++; nodes[st.at].classList.add('glow'); b.tell(st.at ? `${seq[st.at - 1]} 다음은 ${seq[st.at]}. 반짝이는 동그라미를 눌러 주세요.` : `${seq[0]}부터 시작해요. 반짝이는 동그라미를 눌러 주세요.`); return; }
      st.at++; b.note.textContent = ''; Sound.tap(); paint(); b.changed();
      if (st.at === seq.length) b.done();
    };
    paint(); peek({ kind: 'trail', st });
  },
});

/* 조각보: 이웃한 조각이 맞닿는 변마다 같은 천을 쓰므로 맞추면 마름모 무늬가 이어진다 */
const CLOTH = ['#E5566B', '#FFC857', '#3E8E6B', '#4C7BD9', '#F6EFE2', '#8C6BD8'];
const CLOTH_DECO = ['', '<g fill="#fff" opacity=".75"><circle cx="8" cy="8" r="3"/><circle cx="20" cy="20" r="3"/></g>', '<path d="M0 7H28M0 21H28" stroke="#fff" stroke-width="3" opacity=".6"/>', '<path d="M7 0V28M21 0V28" stroke="#fff" stroke-width="3" opacity=".6"/>', '<g fill="#C94F3D"><path d="M14 9l5 5-5 5-5-5Z"/></g>', '<path d="M0 0H28V28H0ZM14 0V28M0 14H28" fill="none" stroke="#fff" stroke-width="2.5" opacity=".6"/>'];
const clothDefs = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${CLOTH.map((c, i) => `<pattern id="cl${i}" width="28" height="28" patternUnits="userSpaceOnUse"><rect width="28" height="28" fill="${c}"/>${CLOTH_DECO[i]}</pattern>`).join('')}</defs></svg>`;
const TRI = ['M0 0H100L50 50Z', 'M100 0V100L50 50Z', 'M100 100H0L50 50Z', 'M0 100V0L50 50Z'];
const patch = (p, rot = 0) => `<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(${rot * 90} 50 50)">${p.map((c, i) => `<path d="${TRI[i]}" fill="url(#cl${c})" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/>`).join('')}</g></svg>`;
const turned = (p, r) => range(4).map((i) => p[(i - r + 8) % 4]); // 시계 방향으로 r번 돌린 모습
const canon = (p) => range(4).map((r) => turned(p, r).join()).sort()[0];
game({
  id: 'patch', group: 'board', name: '조각보 맞추기', desc: '천 조각을 제자리에 놓아요',
  modes: { easy: '4조각', normal: '6조각', hard: '9조각, 돌리기' },
  rule: (m) => ['위의 작은 그림과 똑같이 만들어 보세요.', '아래에서 조각을 누른 다음, 놓을 자리를 누르세요.', ...(m === 'hard' ? ['조각이 돌아가 있어요. 조각을 고르고 “돌리기”를 누르면 돌아가요.'] : []), '놓은 조각을 누르면 다시 고를 수 있어요. 시간제한은 없어요.'],
  start(ctx) {
    const [cols, rows] = ctx.practice ? [2, 2] : { easy: [2, 2], normal: [3, 2], hard: [3, 3] }[ctx.mode], n = cols * rows, spin = ctx.mode === 'hard';
    let st = ctx.saved;
    if (!st) {
      const p = ctx.fresh(() => {
        for (;;) {
          const col = () => ri(0, CLOTH.length - 1), H = range((rows + 1) * cols).map(col), V = range(rows * (cols + 1)).map(col);
          const want = range(n).map((i) => { const r = Math.floor(i / cols), c = i % cols; return [H[r * cols + c], V[r * (cols + 1) + c + 1], H[(r + 1) * cols + c], V[r * (cols + 1) + c]]; });
          if (new Set(want.map(canon)).size === n && want.every((w) => new Set(w).size > 2)) return { key: want.join('|'), want };
        }
      }, new Set(), 10);
      st = { want: p.want, order: shuffle(range(n)), rot: range(n).map(() => (spin ? ri(ctx.practice ? 1 : 0, 3) : 0)), put: Array(n).fill(-1), sel: -1 };
    }
    let look = [];
    const good = (s) => st.put[s] >= 0 && turned(st.want[st.put[s]], st.rot[st.put[s]]).join() === st.want[s].join();
    const b = boardFrame(ctx, { ask: '그림과 똑같이 맞추세요', state: st, total: n, left: () => st.put.filter((x) => x < 0).length, hint() {
      const s = range(n).find((k) => !good(k)); if (s == null) return null;
      const from = st.put.indexOf(s); if (from >= 0) st.put[from] = -1;
      st.put[s] = s; st.rot[s] = 0; st.sel = -1; look = []; ctx.clock.later(after, 0); return `위에서 ${Math.floor(s / cols) + 1}번째 줄, 왼쪽에서 ${(s % cols) + 1}번째에 놓아 드렸어요.`;
    } });
    const goal = h('div', { class: 'goal', style: `--c:${cols}`, 'aria-label': '맞출 그림', html: st.want.map((p) => patch(p)).join('') });
    const slots = h('div', { class: 'quilt', style: `--c:${cols}` }), tray = h('div', { class: 'tray' });
    const turnBtn = h('button', { class: 'btn light', 'data-t': 'turn', onclick: () => { if (st.sel < 0) return b.tell('돌릴 조각을 먼저 눌러 주세요.'); st.rot[st.sel] = (st.rot[st.sel] + 1) % 4; Sound.tap(); b.changed(); paint(); } }, '↻ 돌리기');
    b.box.append(h('div', { class: 'patch-wrap', html: clothDefs() }, h('div', { class: 'patch-top' }, goal, spin ? turnBtn : h('p', {}, '이 그림처럼')), slots));
    ctx.foot.replaceChildren(h('div', { class: `tray-wrap n${n}` }, tray));
    const choose = (p) => { st.sel = st.sel === p ? -1 : p; Sound.tap(); paint(); };
    const paint = () => {
      slots.replaceChildren(...range(n).map((s) => { const p = st.put[s]; return h('button', { class: `slot${p >= 0 && p === st.sel ? ' sel' : ''}${look.includes(s) ? ' look' : ''}`, 'data-t': 'slot', 'data-k': s, 'aria-label': `${s + 1}번 자리${p < 0 ? ' 비어 있음' : ''}`, html: p >= 0 ? patch(st.want[p], st.rot[p]) : '', onclick: () => drop(s) }); }));
      const rest = st.order.filter((p) => !st.put.includes(p));
      tray.replaceChildren(...(rest.length ? rest.map((p) => h('button', { class: `piece${p === st.sel ? ' sel' : ''}`, 'data-t': 'piece', 'data-k': p, 'aria-label': '조각', html: patch(st.want[p], st.rot[p]), onclick: () => choose(p) })) : [h('p', { class: 'note' }, '조각을 모두 놓으셨어요.')]));
      if (spin && st.sel < 0) turnBtn.classList.add('dim'); else turnBtn.classList.remove('dim');
    };
    const after = () => {
      paint();
      if (st.put.includes(-1)) return;
      look = range(n).filter((s) => !good(s));
      if (!look.length) { [...slots.children].forEach((x) => { x.disabled = true; }); return b.done(); }
      b.tell(`점선으로 표시한 ${look.length}조각을 다시 봐 주세요.`); paint();
    };
    const drop = (s) => {
      const had = st.put[s];
      if (st.sel < 0) { if (had >= 0) choose(had); else b.tell('아래에서 조각을 먼저 골라 주세요.'); return; }
      if (had === st.sel) return choose(had);
      const from = st.put.indexOf(st.sel); // 이미 놓인 조각이면 두 자리를 서로 바꾼다
      if (from >= 0) st.put[from] = had;
      st.put[s] = st.sel; st.sel = -1; look = []; b.note.textContent = '';
      if (!good(s) && !st.put.includes(-1)) st.miss++;
      Sound.tap(); b.changed(); after();
    };
    // 다 놓은 뒤 돌려서 맞추는 경우도 바로 확인한다
    turnBtn.addEventListener('click', () => { if (!st.put.includes(-1) && range(n).every(good)) after(); });
    paint(); peek({ kind: 'patch', st, good });
  },
});

const DIRS = { easy: [[0, 1], [1, 0]], normal: [[0, 1], [1, 0], [1, 1], [-1, 1]], hard: [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]] };
const HIDE = { easy: [5, 3], normal: [6, 5], hard: [8, 8] };
/* 판에서 낱말이 놓인 자리를 모두 찾는다(여덟 방향, 같은 칸 묶음은 한 번만) */
function findWord(grid, N, w) {
  const hits = new Map();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (const [dr, dc] of DIRS.hard) {
    const at = [...w].map((_, k) => [r + dr * k, c + dc * k]);
    if (at.every(([y, x], k) => y >= 0 && x >= 0 && y < N && x < N && grid[y * N + x] === w[k])) { const ids = at.map(([y, x]) => y * N + x); hits.set(ids.slice().sort((a, b) => a - b).join(), ids); }
  }
  return [...hits.values()];
}
function makeWords(mode, [N, count] = HIDE[mode]) {
  const topic = pick(Object.keys(HIDDEN)), pool = HIDDEN[topic].filter((w) => w.length <= Math.min(N, 5));
  const extra = [...new Set(Object.values(HIDDEN).flat().join(''))];
  for (;;) {
    const words = [];
    for (const w of shuffle(pool)) { if (words.length === count) break; if (!words.some((x) => x.includes(w) || w.includes(x) || [...x].reverse().join('').includes(w))) words.push(w); }
    const grid = Array(N * N).fill(''), dirs = [];
    const ok = words.slice().sort((a, b) => b.length - a.length).every((w) => {
      for (let t = 0; t < 120; t++) {
        const d = pick(DIRS[mode]), r = ri(0, N - 1), c = ri(0, N - 1), ids = [...w].map((_, k) => [r + d[0] * k, c + d[1] * k]);
        if (!ids.every(([y, x], k) => y >= 0 && x >= 0 && y < N && x < N && (!grid[y * N + x] || grid[y * N + x] === w[k]))) continue;
        ids.forEach(([y, x], k) => { grid[y * N + x] = w[k]; }); dirs.push(d); return true;
      }
      return false;
    });
    if (!ok) continue;
    if (mode === 'normal' && !dirs.some((d) => d[0] && d[1])) continue;
    if (mode === 'hard' && !dirs.some((d) => d[1] < 0 || (!d[1] && d[0] < 0))) continue;
    const full = grid.map((x) => x || pick(extra));
    if (!words.every((w) => findWord(full, N, w).length === 1)) continue;
    return { key: words.slice().sort().join(), topic, words, grid: full, where: words.map((w) => findWord(full, N, w)[0]) };
  }
}
const BANDS = ['#7EDB5A', '#FFC247', '#FF9AA6', '#B197FF', '#7CC4FF', '#FFA36B', '#5FD9C2', '#E3D34A'];
game({
  id: 'words', group: 'board', name: '숨은 낱말 찾기', desc: '글자판에서 낱말을 찾아요',
  modes: { easy: '5×5, 3개', normal: '6×6, 5개', hard: '8×8, 8개' },
  rule: (m) => ['글자판에 숨은 낱말을 찾으세요.', { easy: '낱말은 가로나 세로로 놓여 있어요.', normal: '가로, 세로, 대각선으로 놓여 있어요.', hard: '가로, 세로, 대각선은 물론 거꾸로도 놓여 있어요.' }[m], '첫 글자를 누르고, 끝 글자를 누르세요. 손가락으로 그어도 돼요.', '시간제한이 없어요. 막히면 힌트를 누르세요.'],
  start(ctx) {
    const size = ctx.practice ? [5, 2] : HIDE[ctx.mode], [N, count] = size;
    let st = ctx.saved;
    if (!st) { const p = ctx.fresh(() => makeWords(ctx.mode, size), new Set(), 20); st = { topic: p.topic, words: p.words, grid: p.grid, where: p.where, got: [] }; }
    let from = -1, dragFrom = -1, moved = false;
    const b = boardFrame(ctx, { ask: `주제: ${st.topic}`, state: st, total: count, left: () => count - st.got.length, hint() { const i = range(count).find((k) => !st.got.includes(k)); if (i == null) return null; cells[st.where[i][0]].classList.add('glow'); return `‘${st.words[i]}’의 첫 글자가 반짝여요.`; } });
    const cells = st.grid.map((t, i) => h('button', { 'data-t': 'cell', 'data-k': i }, t));
    const band = h('div', { class: 'band' }), grid = h('div', { class: `letters n${N}`, style: `--n:${N}` }, band, cells), list = h('ul', { class: 'word-list' });
    b.box.append(grid); ctx.foot.replaceChildren(list);
    const xy = (i) => [(i % N) + 0.5, Math.floor(i / N) + 0.5];
    const seg = (a, z, color, o) => { const [x1, y1] = xy(a), [x2, y2] = xy(z); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" opacity="${o}"/>`; };
    const paint = (to = -1) => {
      band.innerHTML = `<svg viewBox="0 0 ${N} ${N}">${st.got.map((k) => seg(st.where[k][0], st.where[k].at(-1), BANDS[k], 0.75)).join('')}${from >= 0 ? seg(from, to >= 0 ? to : from, '#17191C', 0.16) : ''}</svg>`;
      cells.forEach((c, i) => c.classList.toggle('sel', i === from));
      list.replaceChildren(...st.words.map((w, k) => h('li', { class: st.got.includes(k) ? 'got' : '', style: st.got.includes(k) ? `background:${BANDS[k]}` : null }, h('i', {}, st.got.includes(k) ? '✓' : '○'), w)));
    };
    const straight = (a, z) => { const dr = Math.floor(z / N) - Math.floor(a / N), dc = (z % N) - (a % N); return dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc); };
    const check = (a, z) => {
      from = -1;
      const k = st.where.findIndex((w) => (w[0] === a && w.at(-1) === z) || (w[0] === z && w.at(-1) === a));
      if (k >= 0 && !st.got.includes(k)) {
        st.got.push(k); cells[st.where[k][0]].classList.remove('glow'); b.tell(`✓ ${josa(st.words[k], '을', '를')} 찾으셨어요!`); Sound.good(); b.changed(); paint();
        if (st.got.length === count) { cells.forEach((c) => { c.disabled = true; }); b.done(); }
      } else { b.note.textContent = k >= 0 ? '이미 찾은 낱말이에요.' : '목록에 있는 낱말을 찾아보세요.'; paint(); }
    };
    const tap = (i) => { if (from < 0) { from = i; b.note.textContent = '이제 끝 글자를 눌러 주세요.'; Sound.tap(); paint(); } else if (from === i) { from = -1; b.note.textContent = ''; paint(); } else check(from, i); };
    const under = (e) => { const r = grid.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N); return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x; };
    // 긋기: 누른 칸을 벗어나면 긋기로 보고, 아니면 누르기로 처리한다
    grid.addEventListener('pointerdown', (e) => { dragFrom = under(e); moved = false; });
    grid.addEventListener('pointermove', (e) => { if (dragFrom < 0) return; const i = under(e); if (i >= 0 && i !== dragFrom && !moved) { moved = true; from = dragFrom; } if (moved) paint(i >= 0 && straight(dragFrom, i) ? i : -1); });
    const release = (e) => { if (!grid.isConnected) return window.removeEventListener('pointerup', release); if (dragFrom < 0) return; const i = under(e), a = dragFrom; dragFrom = -1; if (!moved) return; if (i >= 0 && i !== a) check(a, i); else { from = -1; paint(); } };
    window.addEventListener('pointerup', release); grid.addEventListener('pointercancel', () => { dragFrom = -1; from = -1; paint(); });
    grid.addEventListener('click', (e) => { if (moved) { moved = false; return; } const c = e.target.closest('[data-t=cell]'); if (c && !c.disabled) tap(+c.dataset.k); });
    paint(); peek({ kind: 'words', st });
  },
});

/* ── 묶음 1. 보기 고르기 ─────────────────────────────── */
/* 정답 하나와 서로 다른 오답을 섞는다. 오답이 모자라면 문제를 다시 만든다 */
function options(ans, wrongs, n) {
  const w = [...new Set(wrongs.map(String))].filter((x) => x !== String(ans)).slice(0, n - 1);
  const list = shuffle([String(ans), ...w]);
  return { options: list, ans: list.indexOf(String(ans)) };
}
const choiceGame = (def, setup) => game({ group: 'choice', ...def, start: (ctx) => choiceFrame(ctx, setup(ctx.mode)) });

const CHO_ALL = Object.entries(CHO_WORDS).flatMap(([topic, ws]) => ws.map((w) => ({ w, topic })));
choiceGame({
  id: 'chosung', name: '초성 퀴즈', desc: '첫소리만 보고 낱말을 맞혀요',
  modes: { easy: '주제와 설명', normal: '주제만', hard: '힌트 없이' },
  rule: (m) => ['낱말의 첫소리만 보여 드려요.', { easy: '주제와 설명을 읽고 알맞은 낱말을 고르세요.', normal: '주제를 보고 알맞은 낱말을 고르세요.', hard: '힌트 없이 첫소리만 보고 고르세요.' }[m], '모두 8문제예요.'],
}, (mode) => ({
  keep: mode === 'easy' ? 24 : 100,
  make() {
    const { w, topic } = mode === 'easy' ? pick(CHO_ALL.filter((x) => CHO_CLUES[x.w])) : pick(CHO_ALL);
    const cs = chosung(w);
    const near = (x) => (x.length === w.length ? 2 : 0) + [...chosung(x)].filter((c, i) => c === cs[i]).length * (mode === 'easy' ? 0 : 1.5) + Math.random();
    // 첫소리가 정답과 같은 낱말은 보기에서 뺀다 → 정답은 반드시 하나
    const wrongs = CHO_WORDS[topic].filter((x) => chosung(x) !== cs).sort((a, b) => near(b) - near(a));
    return { key: w, ask: '어떤 낱말일까요?', say: mode === 'hard' ? '어떤 낱말일까요?' : `${topic}. ${mode === 'easy' ? CHO_CLUES[w] : '어떤 낱말일까요?'}`,
      body: `${mode !== 'hard' ? `<p class="chip">${topic}</p>` : ''}<p class="cho">${[...cs].map((c) => `<b>${c}</b>`).join('')}</p>${mode === 'easy' ? `<p>${CHO_CLUES[w]}</p>` : ''}`,
      ...options(w, wrongs, 4), why: `첫소리가 ${[...cs].join(', ')}인 낱말이에요.`, explain: `${[...cs].join(' ')} → ${w}` };
  },
}));

const PARTICLE = /^(이 |가 |은 |는 |을 |를 |에 |에서 |으로 |로 |도 |까지 |이다|부터)/;
const proverbText = (p, mid) => `${p.a} ${mid}${p.b ? (PARTICLE.test(p.b) || p.b === '이다' ? '' : ' ') + p.b : ''}`;
choiceGame({
  id: 'proverb', name: '속담 완성', desc: '빈칸에 들어갈 말을 찾아요',
  modes: { easy: '보기 2개', normal: '보기 4개', hard: '먼저 떠올리기' },
  rule: (m) => ['속담의 빈칸에 들어갈 말을 고르세요.', { easy: '보기는 2개예요.', normal: '보기는 4개예요.', hard: '첫소리만 보고 먼저 떠올린 다음, 보기를 열어 고르세요.' }[m], '모두 8문제예요.'],
}, (mode) => ({
  keep: 44,
  make() {
    const p = pick(PROVERBS), hole = mode === 'hard' ? `<span class="hole">${[...chosung(p.ans)].join('')}</span>` : '<span class="hole">&emsp;?&emsp;</span>';
    return { key: p.a + p.ans, ask: '빈칸에 들어갈 말은 무엇일까요?', body: `<p class="proverb">${proverbText(p, hole)}</p>`, say: `${p.a}, 무엇무엇, ${p.b}. 빈칸에 들어갈 말은 무엇일까요?`,
      ...options(p.ans, shuffle(p.wrong), mode === 'easy' ? 2 : 4), gate: mode === 'hard' ? '떠올렸어요, 보기 열기' : null, why: '속담을 떠올려 보세요.', explain: `${proverbText(p, p.ans)}. ${p.mean}` };
  },
}));

choiceGame({
  id: 'link', name: '단어 연결', desc: '서로 어울리는 말을 이어요',
  modes: { easy: '짝이 되는 말', normal: '떠오르는 말', hard: '세 말의 공통점' },
  rule: (m) => [{ easy: '보여 드린 말과 짝이 되는 말을 고르세요.', normal: '보여 드린 말과 가장 잘 이어지는 말을 고르세요.', hard: '세 낱말에 모두 어울리는 말을 고르세요.' }[m], '모두 8문제예요.'],
}, (mode) => ({
  keep: 18,
  make() {
    const p = pick(LINKS[mode]);
    const ask = { easy: '짝이 되는 말은 무엇일까요?', normal: '가장 잘 어울리는 말은 무엇일까요?', hard: '세 낱말에 모두 어울리는 말은 무엇일까요?' }[mode];
    return { key: p.q, ask, say: `${p.q.replace(/ · /g, ', ')}. ${ask}`, body: `<p class="words">${p.q.split(' · ').map((x) => `<b>${x}</b>`).join('')}</p>`, ...options(p.ans, shuffle(p.wrong), 4), why: mode === 'hard' ? '세 낱말에 다 어울려요.' : '서로 잘 어울려요.', explain: `${p.q} → ${p.ans}` };
  },
}));

const INKS = { 빨강: '#FF6B6B', 파랑: '#5BAEFF', 노랑: '#FFDD33', 초록: '#3FDD7F', 하양: '#FFFFFF' };
choiceGame({
  id: 'stroop', name: '스트룹 색깔 맞추기', desc: '글자의 뜻과 색을 구분해요',
  modes: { easy: '뜻과 색이 같아요', normal: '뜻과 색이 달라요', hard: '물음이 바뀌어요' },
  rule: (m) => [{ easy: '글자가 무슨 색으로 쓰였는지 고르세요.', normal: '글자의 뜻에 속지 말고, 글자가 무슨 색으로 쓰였는지 고르세요.', hard: '물음이 “글자의 뜻”과 “글자의 색”으로 번갈아 나와요. 물음을 먼저 확인하세요.' }[m], '모두 8문제예요.'],
}, (mode) => {
  const names = Object.keys(INKS);
  let n = 0, last = '', turn = 0;
  return { keep: 0, make() {
    // 가짓수가 적은 게임이라 바로 앞 문제와만 겹치지 않게 한다
    let word, ink;
    do { word = pick(names); ink = mode === 'easy' ? word : pick(names.filter((x) => x !== word)); } while (word + ink === last);
    last = word + ink;
    const mean = mode === 'hard' && turn++ % 2 === 0, ans = mean ? word : ink;
    return { key: `${n++}`, ask: mean ? '글자의 뜻은 무엇일까요?' : '글자의 색은 무엇일까요?', body: `<p class="stroop" style="color:${INKS[ink]}">${word}</p>`, ...options(ans, shuffle([word, ink, ...shuffle(names.filter((x) => x !== word && x !== ink)).slice(0, 2 + (mode === 'easy'))]), 4), why: mean ? '물음이 ‘뜻’이니 글자를 읽으세요.' : '글자를 읽지 말고 색을 보세요.', explain: mode === 'easy' ? '' : `‘${word}’이라는 글자가 ${ink} 색으로 쓰여 있어요.` };
  } };
});

const bills = (n) => { const out = []; for (const b of [50000, 10000, 5000, 1000]) while (n >= b) { out.push(b); n -= b; } return `<div class="bills">${out.map((b) => `<span class="bill w${b}">${b.toLocaleString('ko-KR')}</span>`).join('')}</div>`; };
choiceGame({
  id: 'change', name: '거스름돈', desc: '얼마를 돌려받을지 셈해요',
  modes: { easy: '천 원 단위', normal: '백 원 단위', hard: '여러 물건 합산' },
  rule: (m) => ['물건값과 낸 돈을 보고 거스름돈을 고르세요.', m === 'hard' ? '물건값을 모두 더한 다음, 낸 돈에서 빼 보세요.' : '낸 돈에서 물건값을 빼면 돼요.', '모두 8문제예요.'],
}, (mode) => ({
  make() {
    const unit = { easy: 1000, normal: 100, hard: 10 }[mode];
    const items = sample(GOODS, mode === 'hard' ? ri(2, 3) : 1).map(([n, lo, hi]) => { let p; do p = ri(Math.ceil(lo / unit), Math.floor(hi / unit)) * unit; while (mode !== 'easy' && p % (unit * 10) === 0); return [n, p]; });
    const sum = items.reduce((s, x) => s + x[1], 0);
    const paid = pick([5000, 10000, 20000, 50000].filter((x) => x > sum).slice(0, mode === 'hard' ? 1 : 2)), ans = paid - sum;
    const near = shuffle(mode === 'easy' ? [1000, -1000, 2000, -2000, 3000, 4000] : mode === 'normal' ? [1000, -1000, 100, -100, 500, -500, 200] : [100, -100, 1000, -1000, 10, -10, 200]).map((d) => ans + d).filter((x) => x > 0 && x < paid);
    if (near.length < 3) return this.make();
    return { key: items.map((x) => x[1]).join('+') + ':' + paid, ask: '거스름돈은 얼마일까요?', say: `${items.map((x) => `${x[0]} ${x[1]}원`).join(', ')}. ${paid}원을 냈어요. 거스름돈은 얼마일까요?`,
      body: `<div class="receipt">${items.map((x) => `<p><span>${x[0]}</span><b>${won(x[1])}</b></p>`).join('')}<p class="paid"><span>낸 돈</span><b>${won(paid)}</b></p></div>${mode === 'hard' ? '' : bills(paid)}`,
      ...options(won(ans), near.map(won), 4), cols: 2, explain: `${items.length > 1 ? `모두 ${won(sum)}이에요. ` : ''}${won(paid)} − ${won(sum)} = ${won(ans)}` };
  },
}));

choiceGame({
  id: 'math', name: '빠른 암산', desc: '머릿속으로 셈해요',
  modes: { easy: '한 자리 수', normal: '두 자리 수', hard: '세 수 섞어 셈하기' },
  rule: (m) => ['셈의 답을 고르세요.', m === 'hard' ? '곱하기(×)가 있으면 곱하기부터 셈하세요.' : '종이 없이 머릿속으로 셈해 보세요.', '모두 8문제예요. 서두르지 않으셔도 돼요.'],
}, (mode) => ({
  make() {
    let text, ans, note = '';
    if (mode === 'easy') { let a = ri(1, 9), b = ri(1, 9); if (Math.random() < 0.5) { text = `${a} + ${b}`; ans = a + b; } else { if (a < b) [a, b] = [b, a]; text = `${a} − ${b}`; ans = a - b; } }
    else if (mode === 'normal') { let a = ri(11, 89), b = ri(11, 89); if (Math.random() < 0.5) { if (a + b > 120) return this.make(); text = `${a} + ${b}`; ans = a + b; } else { if (a < b) [a, b] = [b, a]; text = `${a} − ${b}`; ans = a - b; } }
    else {
      const k = ri(0, 3), a = ri(11, 49), b = ri(2, 9), c = ri(2, 9), d = ri(11, 40);
      if (k === 0) { text = `${a} + ${d} − ${b}`; ans = a + d - b; } else if (k === 1) { text = `${b} × ${c} + ${a}`; ans = b * c + a; note = `${b} × ${c} = ${b * c}, `; } else if (k === 2) { text = `${a + 40} − ${b} × ${c}`; ans = a + 40 - b * c; note = `${b} × ${c} = ${b * c}, `; } else { text = `${a + d} − ${d} + ${b}`; ans = a + b; }
      if (ans < 0) return this.make();
    }
    const wrongs = shuffle(mode === 'easy' ? [1, -1, 2, -2, 3] : [1, -1, 10, -10, 2, -2]).map((d) => ans + d).filter((x) => x >= 0);
    return { key: text, ask: '답은 얼마일까요?', say: text.replace('−', '빼기').replace('+', '더하기').replace('×', '곱하기') + '은 얼마일까요?', body: `<p class="sum">${text}</p>`, ...options(ans, wrongs, 4), cols: 2, explain: `${note}${text} = ${ans}` };
  },
}));

/* 다음은 무엇: 규칙을 셈으로 만들고, 다음 칸의 답을 규칙에서 바로 얻는다 */
const cell = (x) => `<i class="cellx">${x}</i>`;
const figText = (f) => `${f.solid ? '속 찬' : '속 빈'} ${f.s}${f.n ? ` ${f.n}개` : ''}`;
const figHTML = (f) => `<span class="fig">${range(f.n || 1).map(() => shape(f.s, f.solid)).join('')}</span>`;
choiceGame({
  id: 'next', name: '다음은 무엇', desc: '차례의 규칙을 찾아요',
  modes: { easy: '규칙 1개', normal: '규칙 2개', hard: '헷갈리는 보기' },
  rule: (m) => ['차례대로 놓인 것을 보고 규칙을 찾으세요.', { easy: '물음표 자리에 올 것을 고르세요.', normal: '규칙이 두 가지 섞여 있어요. 물음표 자리에 올 것을 고르세요.', hard: '규칙이 두 가지이고, 비슷한 보기가 섞여 있어요.' }[m], '모두 8문제예요.'],
}, (mode) => ({
  make() {
    if (Math.random() < 0.5) {
      if (mode === 'easy') {
        const up = Math.random() < 0.65, d = pick([1, 2, 3, 5, 10]), a = up ? ri(1, 12) : ri(1, 10) + d * 5, s = up ? d : -d;
        const seq = range(5).map((i) => a + s * i), ans = a + s * 5;
        return { key: seq.join(), ask: '물음표에 올 수는 무엇일까요?', body: `<p class="seq">${seq.map(cell).join('')}${cell('?')}</p>`, ...options(ans, shuffle([ans + 1, ans - 1, ans + d + 1, ans + 2 * d + 2, ans + 4]).filter((x) => x >= 0), 4), cols: 2, explain: `${d}씩 ${up ? "커져요" : "작아져요"}. 정답은 ${ans}입니다.` };
      }
      // 두 규칙: 더하기와 빼기(또는 서로 다른 더하기)가 번갈아 나온다
      const p = ri(3, 9), q = pick([-1, -2, 1, 2].filter((x) => x !== p && p + x > 0)), seq = [ri(1, 15)];
      while (seq.length < 7) seq.push(seq.at(-1) + (seq.length % 2 ? p : q));
      const ans = seq.at(-1) + p, w = (x) => (x > 0 ? `${x} 커지고` : `${-x} 작아지고`);
      const near = [seq.at(-1) + q, ans + 1, ans - 1, seq.at(-1) + p + q], far = [ans + 5, ans + 8, ans - 7, ans + 11, ans + 14];
      return { key: seq.join(), ask: '물음표에 올 수는 무엇일까요?', body: `<p class="seq">${seq.map(cell).join('')}${cell('?')}</p>`, ...options(ans, shuffle(mode === 'hard' ? near : far).filter((x) => x >= 0), 4), cols: 2, explain: `${w(p)}, 그다음 ${w(q)}, 이렇게 되풀이돼요. 정답은 ${ans}입니다.` };
    }
    const names = shuffle(SHAPE_NAMES), per = mode === 'easy' ? pick([2, 3]) : 3, cyc = names.slice(0, per);
    const useCount = mode !== 'easy' && Math.random() < 0.5, solid0 = Math.random() < 0.5;
    const at = (i) => ({ s: cyc[i % per], solid: mode === 'easy' || useCount ? true : (i % 2 === 0) === solid0, n: useCount ? (i % 2) + 1 : 0 });
    const len = per === 2 ? 5 : mode === 'easy' ? pick([6, 7]) : 7, ans = at(len);
    let wrongs;
    if (mode === 'easy') wrongs = names.filter((n) => n !== ans.s).map((s) => ({ ...ans, s }));
    else {
      const flip = (f) => (useCount ? { ...f, n: 3 - f.n } : { ...f, solid: !f.solid });
      const others = names.filter((n) => n !== ans.s);
      wrongs = mode === 'hard' ? [flip(ans), { ...ans, s: others[0] }, flip({ ...ans, s: others[0] })] : others.map((s, i) => (i % 2 ? { ...ans, s } : flip({ ...ans, s })));
    }
    return { key: range(len).map((i) => figText(at(i))).join(), ask: '물음표에 올 모양은 무엇일까요?', body: `<p class="seq figs">${range(len).map((i) => cell(figHTML(at(i)))).join('')}${cell('?')}</p>`,
      ...options(mode === 'easy' ? ans.s : figText(ans), wrongs.map((f) => (mode === 'easy' ? f.s : figText(f))), 4), cols: 2,
      explain: `${cyc.join(', ')} 차례로 되풀이돼요.${mode === 'easy' ? '' : useCount ? ' 개수는 1개, 2개가 번갈아 나와요.' : ' 속이 찬 것과 빈 것이 번갈아 나와요.'}` };
  },
}));

const hm = (t) => { t = ((t % 720) + 720) % 720; return `${Math.floor(t / 60) || 12}시${t % 60 ? ` ${t % 60}분` : ''}`; };
choiceGame({
  id: 'clock', name: '시계 보기', desc: '바늘을 보고 시각을 읽어요',
  modes: { easy: '정각과 30분', normal: '5분 단위', hard: '몇 분 뒤 셈하기' },
  rule: (m) => ['짧은 바늘은 시, 긴 바늘은 분을 가리켜요.', m === 'hard' ? '시계를 읽은 다음, 물어본 시간만큼 지난 시각을 고르세요.' : '시계가 가리키는 시각을 고르세요.', '모두 8문제예요.'],
}, (mode) => ({
  keep: mode === 'easy' ? 12 : 40,
  make() {
    const t = ri(0, 11) * 60 + (mode === 'easy' ? pick([0, 30]) : ri(mode === 'hard' ? 0 : 1, 11) * 5), add = mode === 'hard' ? ri(2, 18) * 5 : 0, ans = t + add;
    const m = t % 60, hh = Math.floor(t / 60), swap = (Math.round(m / 5) % 12) * 60 + (hh % 12) * 5; // 두 바늘을 바꿔 읽은 답
    const wrongs = mode === 'easy' ? [ans + 60, ans - 60, ans + 30, ans - 30] : mode === 'normal' ? [swap, ans + 60, ans - 60, ans + 5, ans - 5, ans + 10] : [ans + 60, ans - 60, ans + 10, ans - 10, ans + 5, t - add];
    return { key: `${t}+${add}`, ask: add ? `지금부터 ${add}분 뒤는 몇 시 몇 분일까요?` : '몇 시일까요?', body: clockFace(hh, m), ...options(hm(ans), shuffle(wrongs).map(hm), 4), cols: 2, explain: add ? `지금은 ${hm(t)}, ${add}분 뒤는 ${ieyo(hm(ans))}.` : `짧은 바늘과 긴 바늘을 함께 읽으면 ${ieyo(hm(ans))}.` };
  },
}));

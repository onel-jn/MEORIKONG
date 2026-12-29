/* ── 묶음 2. 빠른 반응 ───────────────────────────────── */
const SPOTS = ['위', '오른쪽 위', '오른쪽', '오른쪽 아래', '아래', '왼쪽 아래', '왼쪽', '왼쪽 위'];
game({
  id: 'flash', group: 'fast', name: '번쩍 찾기', desc: '잠깐 나온 그림과 콩의 자리를 기억해요',
  modes: { easy: '1초', normal: '0.5초', hard: '0.2초, 방해 그림' },
  rule: (m) => ['가운데 점을 바라보세요.', `가운데 그림과 가장자리의 콩이 ${{ easy: '1초', normal: '0.5초', hard: '0.2초' }[m]} 동안 나타나요.`, '가운데 그림이 무엇이었는지, 콩이 어디 있었는지 차례로 고르세요.', ...(m === 'hard' ? ['다른 도형이 함께 나와도 콩만 찾으세요.'] : []), '모두 12문제예요.'],
  start(ctx) {
    const total = ctx.practice ? 2 : 12, ms = { easy: 1000, normal: 500, hard: 200 }[ctx.mode], nOpt = { easy: 2, normal: 3, hard: 4 }[ctx.mode], used = new Set();
    let i = 0, correct = 0;
    const title = h('h2', {}), field = h('div', { class: 'field' });
    ctx.stage.replaceChildren(h('div', { class: 'q' }, title), field);
    const spot = (k, html, tag = 'div', attr = {}) => { const a = (k * 45 - 90) * Math.PI / 180; return h(tag, { class: 'spot', style: `left:${50 + Math.cos(a) * 40}%;top:${50 + Math.sin(a) * 40}%`, ...attr, html }); };
    const scene = (q, all) => [h('div', { class: 'mid', html: symbol(q.mid) }), spot(q.at, bean('pea', { sprout: false })), ...(all ? q.noise.map(([k, s]) => spot(k, shape(s, true, '#4DBF62'))) : [])];
    const round = () => {
      ctx.guide(i === 0);
      if (i >= total) return ctx.finish({ correct, total, rank: correct, text: `${total}문제 중 ${correct}문제` });
      const q = ctx.fresh(() => { const o = sample(SYM_NAMES, nOpt), at = ri(0, 7), mid = pick(o); return { key: mid + at, o, at, mid, noise: ctx.mode === 'hard' ? sample(range(8).filter((k) => k !== at), 5).map((k) => [k, pick(['세모', '네모', '별'])]) : [] }; }, used, 40);
      ctx.progress(i / total, `${i + 1} / ${total}`);
      title.textContent = '가운데 점을 바라보세요';
      field.className = 'field'; field.replaceChildren(h('div', { class: 'dot' })); ctx.foot.replaceChildren(); peek({ kind: 'wait', tip: '가운데 그림과 가장자리의 콩을 함께 보세요.' });
      ctx.clock.later(() => {
        field.replaceChildren(...scene(q, true));
        // 화면에 실제로 그려진 다음부터 시간을 잰다
        requestAnimationFrame(() => ctx.clock.later(() => { field.replaceChildren(); field.classList.add('mask'); ctx.clock.later(() => askMid(q), 250); }, ctx.practice && !i ? 1800 : ms));
      }, i ? 900 : 1300);
    };
    const askMid = (q) => {
      field.classList.remove('mask'); field.replaceChildren(h('div', { class: 'mid ask' }, '?'));
      title.textContent = '가운데에 무엇이 있었나요?'; ctx.say(title.textContent);
      ctx.foot.replaceChildren(h('div', { class: `keys c${nOpt === 3 ? 3 : 2}` }, q.o.map((n) => h('button', { class: 'opt pic', 'data-t': 'key', 'data-k': n, onclick: () => { Sound.tap(); askSpot(q, n); } }, h('i', { html: symbol(n) }), h('span', {}, n)))));
      peek({ kind: 'fast', ans: [q.mid], tip: `가운데 그림은 ${josa(q.mid, '이었어요', '였어요')}. 눌러 보세요.` });
    };
    const askSpot = (q, mine) => {
      title.textContent = '콩은 어디에 있었나요?'; ctx.say(title.textContent); ctx.foot.replaceChildren(h('p', { class: 'note' }, '동그라미 하나를 눌러 주세요.'));
      field.replaceChildren(...range(8).map((k) => spot(k, '', 'button', { 'aria-label': SPOTS[k], 'data-t': 'key', 'data-k': k, onclick: () => judge(q, mine, k) })));
      peek({ kind: 'fast', ans: [q.at], tip: `콩은 ${SPOTS[q.at]}에 있었어요. 그 자리를 누르세요.` });
    };
    const judge = (q, mine, k) => {
      const a = mine === q.mid, b = k === q.at;
      if (a && b) correct++;
      i++;
      title.textContent = '이렇게 나왔어요'; field.replaceChildren(...scene(q, false)); peek({ kind: 'next' });
      feedback(ctx, a && b, a && b ? '둘 다 맞아요!' : a ? '그림은 맞히셨어요!' : b ? '자리는 맞히셨어요!' : '다음에는 보일 거예요', `가운데는 ${q.mid}, 콩은 ${SPOTS[q.at]}에 있었어요.`, round);
    };
    peek({ kind: 'gate' });
    title.textContent = '가운데 점을 바라보고, 준비되면 눌러 주세요'; field.replaceChildren(h('div', { class: 'dot' })); ctx.progress(0, `1 / ${total}`);
    ctx.foot.replaceChildren(h('button', { class: 'btn dark wide', 'data-t': 'gate', onclick: round }, '준비됐어요'));
  },
});

const flagSVG = () => `<div class="flags"><div class="flag blue"><i></i><b>청</b></div>${bean('chick')}<div class="flag white"><i></i><b>백</b></div></div>`;
game({
  id: 'flags', group: 'fast', name: '청기백기', desc: '말대로 깃발을 올리고 내려요',
  modes: { easy: '한 동작', normal: '두 동작', hard: '“하지 말고” 포함' },
  rule: (m) => ['60초 동안 지시대로 깃발을 올리고 내리세요.', { easy: '한 번에 한 가지만 하면 돼요.', normal: '한 번에 두 가지를 해요. 순서는 상관없어요.', hard: '“올리지 말고”처럼 하지 말라는 말이 섞여 나와요. 끝까지 읽고 누르세요.' }[m], '청기는 왼쪽, 백기는 오른쪽 단추예요.'],
  start(ctx) {
    const up = { 청: false, 백: false };
    let last = '';
    const act = (f, u) => f + (u ? '+' : '-'), other = (f) => (f === '청' ? '백' : '청');
    const buttons = [['청+', '청기 올리기'], ['백+', '백기 올리기'], ['청-', '청기 내리기'], ['백-', '백기 내리기']].map(([k, label]) => ({ k, label }));
    const stem = (u) => (u ? '올리' : '내리'), cmd = (u) => (u ? '올려' : '내려');
    const build = () => {
      const f = pick(['청', '백']), g = other(f), nf = !up[f], ng = !up[g];
      if (ctx.mode === 'easy') return [`${f}기 ${cmd(nf)}!`, [act(f, nf)]];
      const two = [nf === ng && Math.random() < 0.4 ? `둘 다 ${cmd(nf)}!` : `${f}기 ${stem(nf)}고 ${g}기 ${cmd(ng)}!`, [act(f, nf), act(g, ng)]];
      if (ctx.mode === 'normal') return two;
      return pick([
        [`${f}기 ${stem(nf)}지 말고 ${g}기 ${cmd(ng)}!`, [act(g, ng)]],
        [`${f}기 ${cmd(nf)}! ${g}기는 ${stem(ng)}지 마!`, [act(f, nf)]],
        [`${f}기 ${stem(!nf)}지 말고 ${cmd(nf)}!`, [act(f, nf)]],
        two,
      ]);
    };
    const paint = (box) => { box.querySelector('.blue').classList.toggle('up', up.청); box.querySelector('.white').classList.toggle('up', up.백); };
    fastFrame(ctx, {
      seconds: 60, tryCount: 3, setup: (box) => { box.innerHTML = flagSVG(); },
      onHit: (k, box) => { up[k[0]] = k[1] === '+'; paint(box); },
      make: () => {
        paint($('.fast-box', ctx.stage));
        let c; do c = build(); while (c[0] === last); last = c[0];
        const say = c[1].map((k) => buttons.find((b) => b.k === k).label).join(', ');
        return { ask: c[0], say: c[0], buttons, cols: 2, ans: c[1], tip: c[0].includes('지 ') ? `하지 말라는 것은 빼고 ${josa(`‘${say}’`, '을', '를')} 누르세요.` : null, explain: `이번에는 ${say}였어요.` };
      },
    });
  },
});

game({
  id: 'nback', group: 'fast', name: '방금 그 그림', desc: '앞에 나온 그림과 같은지 봐요',
  modes: { easy: '1개 전', normal: '2개 전', hard: '3개 전' },
  rule: (m) => { const n = MODES.indexOf(m) + 1; return ['그림이 한 장씩 나와요.', `지금 그림이 ${n}개 전 그림과 같은지 골라 주세요.`, `처음 ${n}장은 외우기만 하면 돼요.`, '모두 12번 물어봐요.']; },
  start(ctx) {
    const n = MODES.indexOf(ctx.mode) + 1, set = sample(SYM_NAMES, 6), seq = [];
    const same = ctx.practice ? [true, false, true] : shuffle([...Array(5).fill(true), ...Array(7).fill(false)]);
    let asked = 0;
    fastFrame(ctx, { count: 12 + n, tryCount: 3 + n, make(i) {
      const back = seq[i - n], yes = i >= n && same[i - n];
      // '달라요' 문제에는 가끔 바로 앞뒤 그림을 섞어 헷갈리게 한다
      const bait = n > 1 && Math.random() < 0.4 ? seq[i - n + 1] : null;
      const now = i < n ? pick(set.filter((x) => !seq.includes(x))) : yes ? back : bait && bait !== back ? bait : pick(set.filter((x) => x !== back));
      seq[i] = now;
      const html = `<div class="card-pic">${symbol(now)}<b>${now}</b></div>`;
      if (i < n) return { ask: '이 그림을 외워 두세요', say: now, html, free: true, tip: '그림을 외운 다음 누르세요.', ans: ['ok'], buttons: [{ k: 'ok', label: '외웠어요' }] };
      asked++;
      return { ask: `${n}개 전 그림과 같은가요?`, say: now, html, ans: [yes ? 'y' : 'n'], buttons: [{ k: 'y', label: '같아요' }, { k: 'n', label: '달라요' }], tip: `${n}개 전은 ${josa(back, '이었어요', '였어요')}. 그래서 ‘${yes ? '같아요' : '달라요'}’를 누르세요.`, explain: `정답은 ‘${yes ? '같아요' : '달라요'}’예요. ${n}개 전 그림은 ${ieyo(back)}.` };
    } });
  },
});

game({
  id: 'sort', group: 'fast', name: '분류하기', desc: '알맞은 묶음으로 나눠요',
  modes: { easy: '2종류', normal: '3종류', hard: '도중에 기준이 바뀌어요' },
  rule: (m) => (m === 'hard' ? ['도형을 처음에는 모양으로 나눠요.', '도중에 기준이 “개수”로 바뀌었다가 다시 돌아와요.', '기준이 바뀔 때마다 알려 드려요.', '모두 20장이에요.'] : ['낱말이 한 장씩 나와요.', '어느 묶음에 들어가는지 고르세요.', '모두 20장이에요.']),
  start(ctx) {
    if (ctx.mode !== 'hard') {
      const kinds = sample(Object.keys(SORTS), ctx.mode === 'easy' ? 2 : 3);
      const deck = shuffle(kinds.flatMap((k) => sample(SORTS[k], ctx.mode === 'easy' ? 10 : 7).map((w) => [w, k]))).slice(0, 20);
      return fastFrame(ctx, { count: 20, tryCount: 3, ask: '어느 묶음일까요?', make: (i) => ({ say: deck[i][0], html: `<div class="card-pic word"><b>${deck[i][0]}</b></div>`, buttons: kinds.map((k) => ({ k, label: k })), ans: [deck[i][1]], tip: `${josa(deck[i][0], '은', '는')} ‘${deck[i][1]}’ 묶음이에요. 눌러 보세요.`, explain: `${josa(deck[i][0], '은', '는')} ‘${deck[i][1]}’ 묶음이에요.` }) });
    }
    const names = ['동그라미', '세모', '네모'];
    const turnAt = ctx.practice ? 2 : 7;
    let last = '';
    fastFrame(ctx, { count: 20, tryCount: 4, make(i) {
      const byShape = i < turnAt || i >= 14;
      let s, n; do { s = pick(names); n = ri(1, 3); } while (s + n === last || names.indexOf(s) + 1 === n); last = s + n; // 두 기준의 단추 위치가 늘 다르게
      return { ask: byShape ? '모양으로 나누세요' : '개수로 나누세요', say: '', notice: i === turnAt ? '이제부터 개수로 나눠 주세요' : i === 14 ? '다시 모양으로 나눠 주세요' : null,
        html: `<div class="card-pic shapes">${range(n).map(() => shape(s, true, '#17191C')).join('')}</div>`,
        buttons: byShape ? names.map((k) => ({ k, label: k })) : [1, 2, 3].map((k) => ({ k: String(k), label: `${k}개` })), ans: [byShape ? s : String(n)], tip: byShape ? `지금은 모양을 봐요. ${josa(`‘${s}’`, '을', '를')} 누르세요.` : `지금은 개수를 봐요. ‘${n}개’를 누르세요.`, explain: `지금은 ${byShape ? `모양을 봐요. 정답은 ${s}` : `개수를 봐요. 정답은 ${n}개`}예요.` };
    } });
  },
});

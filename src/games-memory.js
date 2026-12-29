/* ── 묶음 3. 기억하기 ────────────────────────────────── */
game({
  id: 'pairs', group: 'memory', name: '짝 맞추기', desc: '같은 그림 두 장을 찾아요',
  modes: { easy: '6장', normal: '12장', hard: '20장' },
  rule: () => ['카드를 두 장씩 뒤집어 같은 그림을 찾으세요.', '그림이 다르면 잠시 보여 드린 뒤 다시 덮어요.', '모든 짝을 찾으면 끝나요.'],
  start(ctx) {
    const n = ctx.practice ? 2 : { easy: 3, normal: 6, hard: 10 }[ctx.mode], names = sample(SYM_NAMES, n), deck = shuffle([...names, ...names]);
    const f = memoryFrame(ctx, { act: '같은 그림 두 장을 찾아보세요' });
    let open = [], found = 0, tries = 0, busy = false;
    const cards = deck.map((name, i) => h('button', { class: 'flip', 'data-t': 'card', 'data-k': i, 'aria-label': `${i + 1}번 카드`, onclick: () => turn(i) }));
    const face = (i, on) => { cards[i].classList.toggle('on', on); cards[i].innerHTML = on ? symbol(deck[i]) : '<span></span>'; cards[i].setAttribute('aria-label', on ? deck[i] : `${i + 1}번 카드`); };
    const tell = () => { ctx.progress(found / n, `${found} / ${n}쌍`); peek({ kind: 'pairs', deck, busy }); };
    const turn = (i) => {
      if (busy || open.includes(i) || cards[i].classList.contains('got')) return;
      face(i, true); open.push(i); Sound.tap(); ctx.say(deck[i]);
      if (open.length < 2) return;
      tries++; const [a, b] = open; open = [];
      if (deck[a] === deck[b]) {
        found++; [a, b].forEach((k) => cards[k].classList.add('got')); Sound.good(); tell();
        if (found === n) { busy = true; const par = Math.ceil(n * 1.7); ctx.clock.later(() => ctx.finish({ acc: Math.min(1, par / tries), rank: -tries, text: `${tries}번 만에`, extra: `${n}쌍을 모두 찾으셨어요.` }), 1000); }
        return;
      }
      busy = true; tell();
      ctx.clock.later(() => { face(a, false); face(b, false); busy = false; tell(); }, 1300);
    };
    f.box.append(h('div', { class: `cards n${n * 2}` }, cards)); cards.forEach((_, i) => face(i, false));
    f.acting(); tell();
  },
});

const PADS = [['동그라미', '#2E8FD6'], ['세모', '#E5405E'], ['네모', '#2C9A57'], ['별', '#E08600']];
game({
  id: 'lights', group: 'memory', name: '불빛 순서', desc: '불이 켜진 차례를 떠올려요',
  modes: { easy: '3개', normal: '5개', hard: '5개를 거꾸로' },
  rule: (m) => [`칸에 불이 ${m === 'easy' ? 3 : 5}번 켜져요. 켜지는 차례를 잘 보세요.`, m === 'hard' ? '마지막에 켜진 칸부터 거꾸로 누르세요.' : '켜졌던 차례대로 누르세요.', '모두 6번 해요.'],
  start(ctx) {
    const total = ctx.practice ? 2 : 6, len = ctx.practice || ctx.mode === 'easy' ? 3 : 5, rev = ctx.mode === 'hard', used = new Set();
    const f = memoryFrame(ctx, { look: '불이 켜지는 차례를 보세요', act: rev ? '마지막 불빛부터 거꾸로 누르세요' : '켜졌던 차례대로 누르세요' });
    let i = 0, correct = 0, want = [], k = 0, ready = false;
    const pads = PADS.map(([s, c], n) => h('button', { class: 'pad', style: `--c:${c}`, 'aria-label': s, 'data-t': 'key', 'data-k': n, onclick: () => press(n) }, h('i', { html: shape(s, true, '#fff') }), h('span', {})));
    f.box.append(h('div', { class: 'pads' }, pads));
    const tip = (j) => `${rev ? (j ? '그 앞에 켜진' : '마지막에 켜진') : (j ? '그다음 켜진' : '처음 켜진')} ‘${PADS[want[j]][0]}’ 칸을 누르세요.`;
    const lit = (n, ms) => { pads[n].classList.add('lit'); Sound.pad(n); ctx.clock.later(() => pads[n].classList.remove('lit'), ms); };
    const lock = (on) => { ready = !on; pads.forEach((p) => p.classList.toggle('lock', on)); };
    const round = () => {
      ctx.guide(i === 0);
      if (i >= total) return ctx.finish({ correct, total, rank: correct, text: `${total}번 중 ${correct}번` });
      const { seq } = ctx.fresh(() => { const seq = [ri(0, 3)]; while (seq.length < len) seq.push(pick([0, 1, 2, 3].filter((x) => x !== seq.at(-1)))); return { key: seq.join(''), seq }; }, used, 20);
      want = rev ? seq.slice().reverse() : seq; k = 0;
      ctx.progress(i / total, `${i + 1} / ${total}`); ctx.foot.replaceChildren(); pads.forEach((p) => { $('span', p).textContent = ''; });
      lock(true); f.looking(); peek({ kind: 'wait', tip: '불이 켜지는 차례를 외워 보세요.' });
      seq.forEach((n, j) => ctx.clock.later(() => lit(n, 560), 1100 + j * 850));
      ctx.clock.later(() => { lock(false); f.acting(); peek({ kind: 'fast', ans: want.slice(), tip: tip(0) }); }, 1100 + len * 850);
    };
    const press = (n) => {
      if (!ready) return;
      lit(n, 220);
      if (n === want[k]) { k++; if (k < want.length) { peek({ kind: 'fast', ans: want.slice(k), tip: tip(k) }); return; } }
      const ok = n === want[k - 1] && k === want.length; if (ok) correct++;
      i++; lock(true); peek({ kind: 'next' });
      pads.forEach((p, x) => { const at = want.map((w, j) => (w === x ? j + 1 : 0)).filter(Boolean); $('span', p).textContent = at.length ? at.join(', ') + '번' : ''; });
      feedback(ctx, ok, ok ? '차례가 모두 맞아요!' : '정답 차례를 알려 드릴게요', want.map((w) => PADS[w][0]).join(' → '), round);
    };
    round();
  },
});

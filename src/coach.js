/* ── 연습 안내 ───────────────────────────────────────────
   지금 문제의 정답(peek)을 보고, 다음에 누를 곳을 손가락으로 가리킨다 */
const HAND = '<svg viewBox="0 0 64 72" aria-hidden="true"><path d="M23 6c4 0 7 3 7 7v18l19 4c6 1 9 5 8 11l-3 14c-1 5-5 8-10 8H28c-4 0-7-2-9-5L6 43c-2-3-1-7 2-9s6-1 8 1V13c0-4 3-7 7-7Z" fill="#fff" stroke="#17191C" stroke-width="5" stroke-linejoin="round"/></svg>';
const at = (t, k) => $(`[data-t=${t}][data-k="${k}"]`);
const nameOf = (el) => ($('span', el)?.textContent || el.textContent || el.getAttribute('aria-label')).trim();

/* → { el: 누를 곳, text: 안내, own: 혼자 해 볼 차례 } */
function nextMove(x, guided) {
  const st = x.st, press = (el, text) => ({ el, text: text || (el ? `‘${josa(nameOf(el) + '’', '을', '를')} 눌러 보세요.` : '') });
  const mine = { own: true, text: '이번에는 혼자 해 보세요.' };
  switch (x.kind) {
    case 'wait': return { text: x.tip || '다음으로 넘어가요.' };
    case 'gate': return press($('[data-t=gate]'));
    case 'next': return press($('[data-t=next]'), '설명을 읽고 ‘다음’을 누르세요.');
    case 'choice': return guided ? press(at('opt', x.ans), `${(x.q.why ?? x.q.explain).replace(/\.?$/, '.')} ${josa(`‘${x.q.options[x.ans]}’`, '을', '를')} 누르세요.`) : mine;
    case 'fast': return guided ? press(at('key', x.ans[0]), x.tip) : mine;
    case 'pairs': {
      const cards = [...document.querySelectorAll('.flip')], open = cards.filter((c) => c.matches('.on:not(.got)')), shut = cards.filter((c) => !c.matches('.on'));
      if (x.busy || !shut.length) return { text: '그림을 잘 봐 두세요.' };
      if ($('.flip.got')) return mine;
      return open.length === 1 ? press(shut.find((c) => x.deck[c.dataset.k] === x.deck[open[0].dataset.k]), `${josa(x.deck[open[0].dataset.k], '이에요', '예요')}. 같은 그림은 여기 있어요.`) : press(shut[0], '카드를 한 장 뒤집어 보세요.');
    }
    case 'sudoku': {
      const i = st.v.findIndex((v, k) => v !== st.sol[k]);
      if (i < 0) return { text: '' };
      if (st.v.filter((v, k) => v !== st.sol[k]).length === 1) return mine;
      return st.sel === i ? press(at('num', st.sol[i]), `이 가로줄에 없는 숫자는 ${st.sol[i]}. 아래에서 누르세요.`) : press(at('cell', i), '빈칸을 누르세요.');
    }
    case 'trail': return st.at > 2 ? mine : press(at('node', st.at), st.at ? `다음은 ${nameOf(at('node', st.at))}. 눌러서 이어 보세요.` : '1부터 시작해요. 1을 누르세요.');
    case 'words': {
      if (st.got.length) return st.got.length < st.words.length ? mine : { text: '' };
      const w = st.where[0], first = at('cell', w[0]);
      return first.matches('.sel') ? press(at('cell', w.at(-1)), `이제 끝 글자 ‘${st.grid[w.at(-1)]}’를 누르세요.`.replace(/’를/, hasBatchim(st.grid[w.at(-1)]) ? '’을' : '’를')) : press(first, `‘${st.words[0]}’의 첫 글자를 누르세요.`);
    }
    case 'patch': {
      const s = st.want.findIndex((_, k) => !x.good(k)), piece = at('piece', s) || at('slot', st.put.indexOf(s));
      if (s < 0) return { text: '' };
      if (s > 1) return mine;
      if (st.sel !== s) return press(piece, '이 조각을 누르세요.');
      return st.rot[s] ? press($('[data-t=turn]'), '그림과 같은 방향이 되도록 돌리세요.') : press(at('slot', s), '이제 놓을 자리를 누르세요.');
    }
    default: return { text: '' };
  }
}

function startCoach(clock, main, line) {
  const hand = h('div', { class: 'hand', html: HAND, hidden: true });
  main.append(hand);
  let last = null;
  const api = { guided: true };
  const tick = () => {
    const m = nowState ? nextMove(nowState, api.guided) : { text: '' }, el = m.el && !m.el.disabled ? m.el : null;
    if (line.textContent !== m.text) line.textContent = m.text;
    if (el !== last) {
      if (last) last.classList.remove('coach-on');
      if (el) { el.classList.add('coach-on'); el.scrollIntoView({ block: 'nearest' }); }
      last = el;
    } else if (el) el.classList.add('coach-on'); // 판을 다시 그리면 표시가 지워진다
    hand.hidden = !el;
    if (el) { const r = el.getBoundingClientRect(), b = main.getBoundingClientRect(); hand.style.left = `${Math.min(b.width - 52, r.left - b.left + r.width * (r.width > 120 ? 0.72 : 0.5))}px`; hand.style.top = `${Math.min(b.height - 60, r.top - b.top + r.height * 0.55)}px`; }
    clock.later(tick, 150);
  };
  tick();
  return api;
}

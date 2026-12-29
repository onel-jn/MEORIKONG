/* ── 공통 틀 ─────────────────────────────────────────────
   ctx.practice면 짧은 연습판. ctx.guide(참/거짓)으로 손가락 안내를 켜고 끈다
   ctx: { mode, clock, stage, foot, say, progress(비율,글), finish(결과), save(상태), saved, fresh } */

/* 정답·오답 안내. 틀려도 같은 색과 같은 말투로 정답을 알려준다 */
function feedback(ctx, right, title, explain, onNext, nextLabel = '다음') {
  if (right) Sound.good();
  const btn = h('button', { class: 'btn dark', 'data-t': 'next', onclick: () => { Sound.tap(); onNext(); } }, nextLabel);
  ctx.foot.replaceChildren(h('div', { class: 'sheet', role: 'status' },
    h('div', { class: 'sheet-face', html: bean(ctx.group.bean, { mood: right ? 'cheer' : 'smile' }) }),
    h('div', { class: 'sheet-text' }, h('strong', {}, title), explain ? h('p', {}, explain) : null), btn));
  ctx.say(title + '. ' + (explain || ''));
}

/* 틀 1: 보기 고르기
   make() → { key, ask, body, options:[글], ans:번호, explain, cols, gate, say } */
function choiceFrame(ctx, cfg) {
  const { keep = 40 } = cfg, count = ctx.practice ? 2 : 8;
  const used = new Set();
  let i = 0, correct = 0;
  const next = () => {
    if (i >= count) return ctx.finish({ correct, total: count, rank: correct, text: `${count}문제 중 ${correct}문제` });
    ctx.guide(i === 0);
    const q = ctx.fresh(() => cfg.make(), used, keep);
    ctx.progress(i / count, `${i + 1} / ${count}`);
    const right = q.options[q.ans];
    const wide = q.options.some((o) => o.length > 7);
    const opts = h('div', { class: `opts c${q.cols || (wide ? 1 : 2)}` }, q.options.map((o, k) => h('button', { class: 'opt', 'data-t': 'opt', 'data-k': k, onclick: () => answer(k) }, h('span', {}, o))));
    const answer = (k) => {
      const ok = k === q.ans;
      if (ok) correct++;
      i++;
      [...opts.children].forEach((b, n) => {
        b.disabled = true;
        if (n === q.ans) { b.classList.add('right'); b.append(h('em', {}, '✓ 정답')); } else if (n === k) { b.classList.add('mine'); b.append(h('em', {}, '고른 답')); } else b.classList.add('rest');
      });
      peek({ kind: 'next' });
      feedback(ctx, ok, ok ? '맞아요!' : `정답은 ${ieyo(right)}`, q.explain, next);
      opts.children[q.ans].scrollIntoView({ block: 'nearest' });
    };
    ctx.foot.replaceChildren();
    ctx.stage.replaceChildren(h('div', { class: 'q' }, h('h2', {}, q.ask), h('div', { class: 'q-body', html: q.body || '' })));
    const open = () => { ctx.stage.append(opts); peek({ kind: 'choice', ans: q.ans, q }); };
    if (q.gate) {
      const g = h('button', { class: 'btn dark wide', 'data-t': 'gate', onclick: () => { g.remove(); open(); } }, q.gate);
      ctx.stage.append(g); peek({ kind: 'gate' });
    } else open();
    ctx.stage.scrollTop = 0;
    ctx.say(q.say || q.ask);
  };
  next();
}

/* 틀 2: 빠른 반응
   make(i) → { html, buttons:[{k,label}], ans:[k…], explain, cols, free, notice }
   개수(count) 또는 시간(seconds)으로 끝난다 */
function fastFrame(ctx, { count, seconds, tryCount, ask, make, onHit, setup }) {
  if (ctx.practice) { count = tryCount; seconds = 0; }
  let i = 0, judged = 0, correct = 0, over = false, rtSum = 0;
  const box = h('div', { class: 'fast-box' }), note = h('p', { class: 'note', role: 'status' }), title = h('h2', {});
  ctx.stage.replaceChildren(h('div', { class: 'q' }, title), box, note);
  if (setup) setup(box);
  const end = () => {
    if (over) return; over = true;
    ctx.foot.replaceChildren();
    ctx.finish(seconds
      ? { correct, total: judged, rank: correct * 100 - (judged - correct), text: `${correct}번 맞힘` }
      : { correct, total: judged, rank: correct, text: `${judged}장 중 ${correct}장`, extra: `한 장에 평균 ${(rtSum / Math.max(1, judged) / 1000).toFixed(1)}초 걸렸어요.` });
  };
  if (seconds) {
    const tick = () => { const left = seconds - ctx.clock.now() / 1000; if (left <= 0) return end(); ctx.progress(1 - left / seconds, `${Math.ceil(left)}초`); ctx.clock.later(tick, 250); };
    tick();
  }
  const next = () => {
    if (over) return;
    if (count && i >= count) return end();
    ctx.guide(i < count - 1);
    const q = make(i);
    if (count) ctx.progress(i / count, `${i + 1} / ${count}`);
    title.textContent = q.ask || ask;
    note.textContent = '';
    if (q.html != null) box.innerHTML = q.html;
    let t0 = ctx.clock.now(); const left = new Set(q.ans);
    let locked = false;
    const go = (ms) => { locked = true; peek({ kind: 'wait' }); [...row.children].forEach((b) => { b.disabled = true; }); ctx.clock.later(next, ms); };
    const press = (k) => {
      if (locked || over) return;
      if (q.free) { i++; Sound.tap(); return go(260); }
      if (!left.has(k)) { i++; judged++; rtSum += ctx.clock.now() - t0; note.textContent = q.explain; ctx.say(q.explain); return go(2300); }
      left.delete(k);
      if (onHit) onHit(k, box);
      if (left.size) { Sound.tap(); peek({ kind: 'fast', ans: [...left], tip: q.tip }); return; }
      i++; judged++; correct++; rtSum += ctx.clock.now() - t0;
      note.textContent = '✓ 맞아요'; Sound.good(); go(seconds ? 650 : 520);
    };
    const row = h('div', { class: `keys c${q.cols || q.buttons.length}` }, q.buttons.map((b) => h('button', { class: 'opt', 'data-t': 'key', 'data-k': b.k, onclick: () => press(b.k) }, h('span', {}, b.label))));
    ctx.foot.replaceChildren(row);
    if (q.notice) {
      box.innerHTML = `<div class="notice"><b>${q.notice}</b></div>`;
      peek({ kind: 'gate' }); ctx.say(q.notice);
      ctx.foot.replaceChildren(h('button', { class: 'btn dark wide', 'data-t': 'gate', onclick: () => { t0 = ctx.clock.now(); box.innerHTML = q.html; ctx.foot.replaceChildren(row); peek({ kind: 'fast', ans: q.ans, tip: q.tip }); } }, '알겠어요'));
    } else { peek({ kind: 'fast', ans: q.ans, tip: q.tip }); if (q.say) ctx.say(q.say); }
  };
  next();
}

/* 틀 3: 기억하기 — '보는 때'와 '누르는 때'를 또렷이 나눠 보여준다 */
function memoryFrame(ctx, { look, act }) {
  const tag = h('p', { class: 'phase' }), title = h('h2', {}), box = h('div', { class: 'mem-box' });
  ctx.stage.replaceChildren(h('div', { class: 'q' }, tag, title), box);
  return {
    box,
    looking(t) { tag.textContent = '보는 시간'; tag.className = 'phase look'; title.textContent = t || look; ctx.say(t || look); },
    acting(t) { tag.textContent = '누르는 시간'; tag.className = 'phase act'; title.textContent = t || act; ctx.say(t || act); },
  };
}

/* 틀 4: 판 채우기 — 시간제한 없음, 중간 저장, 힌트 */
function boardFrame(ctx, { ask, state, hint, total, left }) {
  const start = ctx.clock.now(), before = state.sec || 0;
  const sec = () => before + (ctx.clock.now() - start) / 1000;
  state.hints = state.hints || 0; state.miss = state.miss || 0;
  const note = h('p', { class: 'note', role: 'status' });
  const hintBtn = h('button', { class: 'btn light hint', 'data-t': 'hint', onclick: () => { const r = hint(); if (r) { state.hints++; api.tell(r); api.changed(); } } }, '힌트');
  const box = h('div', { class: 'board-box' });
  ctx.stage.replaceChildren(h('div', { class: 'board-top' }, h('h2', {}, ask), hintBtn), box, note);
  ctx.onLeave = () => { state.sec = sec(); ctx.save(state); };
  const api = {
    box, note,
    tell(t) { note.textContent = t; ctx.say(t); },
    changed() { state.sec = sec(); ctx.save(state); const n = left(); ctx.progress(1 - n / total, n ? `${n}개 남음` : '완성'); },
    done(rest) {
      ctx.onLeave = null; ctx.save(null); hintBtn.disabled = true; ctx.foot.replaceChildren(); ctx.progress(1, '완성');
      const s = sec(), acc = Math.max(0, 1 - (state.hints + state.miss) / total);
      api.tell('✓ 다 맞췄어요!'); Sound.good();
      ctx.clock.later(() => ctx.finish({ acc, rank: Math.round(acc * 100) * 1e5 - Math.round(s), text: secText(s) + (state.hints ? ` (힌트 ${state.hints}번)` : ''), extra: state.hints ? '' : '힌트 없이 해내셨어요.', ...rest }), 1300);
    },
  };
  api.changed();
  return api;
}

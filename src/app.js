/* ── 화면 ─────────────────────────────────────────────── */
const app = $('#app');
let live = null;      // 지금 하고 있는 게임
let here = { name: 'home' };
let guard = false;    // 휴대폰 뒤로 가기 단추용

function applySettings() {
  document.documentElement.dataset.font = Store.d.settings.font;
}
function show(name, tint, ...kids) {
  Voice.stop();
  const main = h('main', { class: `screen s-${name}`, 'data-tint': tint || 'pea' }, kids);
  app.replaceChildren(main);
  window.scrollTo(0, 0);
  const t = $('h1', main);
  if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
  return main;
}
function go(name, arg) {
  if (live) { live.stop(); live = null; }
  closeDialog();
  here = { name, arg };
  if (name !== 'home' && !guard) { try { history.pushState({ k: 1 }, ''); guard = true; } catch { /* 무시 */ } }
  SCREENS[name](arg);
}
function back() {
  if (dialog) { if (dialog.cancel) dialog.cancel(); return; }
  if (live) return live.askQuit();
  if (here.name === 'group') return go('games');
  if (here.name === 'practice') return go('intro', here.arg);
  if (here.name === 'intro' && !here.arg.daily) return go('group', GAMES[here.arg.id].group);
  if (here.name !== 'home') go('home');
}
window.addEventListener('popstate', () => {
  guard = false;
  back();
  if (here.name !== 'home') { try { history.pushState({ k: 1 }, ''); guard = true; } catch { /* 무시 */ } }
});
const topBack = (title, to) => h('header', { class: 'top' }, h('button', { class: 'btn light back', 'data-t': 'back', onclick: to || back }, '‹ 뒤로'), title ? h('h1', {}, title) : null);

/* 대화 상자 */
let dialog = null;
function closeDialog() { if (dialog) { dialog.el.remove(); app.inert = false; dialog = null; } }
function openDialog({ title, body, buttons, face = 'smile', cancel }) {
  closeDialog();
  const shut = (fn) => () => { closeDialog(); if (fn) fn(); };
  const el = h('div', { class: 'veil' }, h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('div', { class: 'dialog-face', html: bean('pea', { mood: face }) }), h('h2', {}, title), body,
    h('div', { class: 'stack' }, buttons.map((b) => h('button', { class: `btn ${b.kind || 'light'} wide`, 'data-t': b.t, onclick: shut(b.do) }, b.label)))));
  document.body.append(el);
  app.inert = true;
  dialog = { el, cancel: cancel ? shut(cancel) : null };
  $('button', el).focus({ preventScroll: true });
}

/* ── 오늘의 운동 ──────────────────────────────────────── */
const POOL_B = ['chosung', 'proverb', 'link', 'change', 'market', 'card'];
const POOL_C = ['stroop', 'sudoku', 'spot', 'words', 'pairs'];
function todayPlan() {
  const today = dayKey(), d = Store.d.daily;
  const usable = (p) => p.filter((id) => GAMES[id] && !(id === 'stroop' && Store.d.settings.noStroop));
  if (d && d.date === today && d.games.length === 3 && d.games.every((id) => GAMES[id])) {
    // 오늘 스트룹을 뺐다면 아직 하지 않은 자리만 바꾼다
    if (d.games[2] === 'stroop' && Store.d.settings.noStroop && d.step < 3) { d.games[2] = usable(POOL_C)[dayNum() % usable(POOL_C).length]; Store.save(); }
    return d;
  }
  const n = dayNum(), y = new Date(); y.setDate(y.getDate() - 1);
  const prev = d && d.date === dayKey(y) ? d.games : [];
  const choose = (pool, k) => { let i = k % pool.length; if (pool[i] === prev[1] || pool[i] === prev[2]) i = (i + 1) % pool.length; return pool[i]; };
  const B = usable(POOL_B), C = usable(POOL_C);
  Store.d.daily = { date: today, step: 0, games: ['flash', choose(B, n), choose(C, n + Math.floor(n / C.length))] };
  Store.save();
  return Store.d.daily;
}
function startDaily() {
  const p = todayPlan();
  if (p.step >= 3) p.step = 0;
  Store.save();
  go('intro', { id: p.games[p.step], daily: true });
}

/* ── 게임 실행 ────────────────────────────────────────── */
const rec = (id) => (Store.d.games[id] = Store.d.games[id] || { mode: 'easy', best: {}, last: {}, plays: 0 });
const ruleList = (g, mode) => h('ul', { class: 'rules' }, g.rule(mode).map((t) => h('li', {}, t)));

function play({ id, mode, daily, resume, practice }) {
  const g = GAMES[id], group = GROUPS.find((x) => x.id === g.group), slot = `${id}:${mode}`;
  if (live) live.stop();
  closeDialog();
  const clock = makeClock();
  const saved = resume ? Store.d.saves[slot] : null;
  peek(null);
  if (!resume && !practice) delete Store.d.saves[slot];
  const bar = h('i'), dot = h('b', { html: bean(group.bean) }), label = h('span', { class: 'prog-text' });
  const stage = h('section', { class: `stage g-${id}`, 'aria-label': g.name }), foot = h('footer', { class: 'foot' });
  const pause = () => { clock.pause(); Voice.stop(); };
  const cont = () => clock.resume();
  const askPause = () => { pause(); openDialog({ title: '잠시 쉬는 중이에요', face: 'sleep', cancel: cont, buttons: [{ label: '이어서 하기', kind: 'dark', do: cont, t: 'resume' }] }); };
  const askRule = () => { pause(); openDialog({ title: `${g.name} 규칙`, body: ruleList(g, mode), cancel: cont, buttons: [{ label: '알겠어요', kind: 'dark', do: cont, t: 'resume' }] }); };
  const toIntro = () => go('intro', { id, daily, mode });
  const quit = () => { if (practice) return toIntro(); if (ctx.onLeave) ctx.onLeave(); if (daily) go('home'); else go('group', g.group); };
  const askQuit = () => { if (practice) return quit(); pause(); openDialog({ title: '그만할까요?', body: h('p', {}, g.group === 'board' ? '지금까지 한 것은 저장해 둘게요. 다음에 이어서 할 수 있어요.' : '지금 하던 판은 기록에 남지 않아요.'), cancel: cont, buttons: [{ label: '계속하기', kind: 'dark', do: cont, t: 'resume' }, { label: '그만하기', do: quit, t: 'quit-yes' }] }); };
  const ctx = {
    practice, guide: (on) => { if (coach) coach.guided = on; },
    mode, group, clock, stage, foot, saved, onLeave: null,
    say: (t) => Voice.say(t),
    fresh: (make, used, keep) => { if (practice) return freshOnce(make, used); const q = fresh(slot, make, used, keep); Store.save(); return q; },
    progress(r, t) { bar.style.width = dot.style.left = `${Math.round(Math.min(1, Math.max(0, r)) * 100)}%`; label.textContent = t; },
    save(s) { if (practice) return; if (s) Store.d.saves[slot] = s; else delete Store.d.saves[slot]; Store.save(); },
    finish(r) { live.stop(); live = null; if (practice) return practiceDone({ id, mode, daily }); result({ id, mode, daily, r }); },
  };
  let coach = null;
  const tip = h('p', { role: 'status' });
  const main = show('play', group.bean,
    h('header', { class: 'play-top' },
      h('button', { class: 'btn light', 'data-t': 'quit', onclick: askQuit }, '그만하기'),
      h('button', { class: 'btn light', 'data-t': 'pause', onclick: askPause }, '일시정지'),
      h('button', { class: 'btn light', 'data-t': 'rule', onclick: askRule }, '규칙 보기')),
    practice ? h('div', { class: 'coach' }, h('b', {}, '연습'), tip) : h('div', { class: 'prog' }, h('div', { class: 'prog-bar' }, bar, dot), label), stage, foot);
  if (practice) coach = startCoach(clock, main, tip);
  live = { id, stop: () => { clock.stop(); Voice.stop(); }, askQuit, hide: () => { if (!dialog) askPause(); } };
  here = { name: 'play', arg: { id, mode, daily } };
  g.start(ctx);
}
/* 연습 문제는 최근 문제 목록에 남기지 않는다 */
function freshOnce(make, used = new Set()) { let q; for (let i = 0; i < 60; i++) { q = make(); if (!used.has(q.key)) break; } used.add(q.key); return q; }
function practiceDone({ id, mode, daily }) {
  const g = GAMES[id], group = GROUPS.find((x) => x.id === g.group), saved = Store.d.saves[`${id}:${mode}`];
  here = { name: 'practice', arg: { id, daily } };
  Sound.done();
  show('practice', group.bean, h('div', { class: 'result-face', html: bean(group.bean, { mood: 'cheer', felt: true }) }), h('h1', {}, '연습을 마치셨어요!'),
    h('p', {}, '이제 어떻게 하는지 아시겠지요? 연습은 기록에 남지 않아요.'),
    h('div', { class: 'stack' },
      // 하던 판이 있으면 지워지지 않도록 시작 화면에서 고르게 한다
      h('button', { class: 'btn dark wide big', 'data-t': 'practice-start', onclick: () => (saved ? go('intro', { id, daily, mode }) : play({ id, mode, daily })) }, saved ? '게임 하러 가기' : '시작하기'),
      h('button', { class: 'btn light wide', 'data-t': 'practice-again', onclick: () => play({ id, mode, daily, practice: true }) }, '한 번 더 연습하기'),
      h('button', { class: 'btn light wide', 'data-t': 'practice-back', onclick: () => go('intro', { id, daily, mode }) }, '설명 다시 보기')));
  Voice.say('연습을 마치셨어요. 이제 시작해 볼까요?');
}
document.addEventListener('visibilitychange', () => { if (document.hidden && live) { live.hide(); if (GAMES[live.id].group === 'board') Store.save(); } });

function result({ id, mode, daily, r }) {
  const g = GAMES[id], group = GROUPS.find((x) => x.id === g.group), book = rec(id);
  const acc = r.acc != null ? r.acc : r.total ? r.correct / r.total : 0;
  const last = book.last[mode], best = book.best[mode];
  const now = { rank: r.rank, text: r.text, date: dayKey() };
  const isBest = !best || r.rank > best.rank;
  book.plays++; book.last[mode] = now; if (isBest) book.best[mode] = now;
  const plan = daily ? todayPlan() : null;
  let stamped = false;
  if (daily && plan.games[plan.step] === id) {
    plan.step++;
    if (plan.step >= 3 && !Store.d.stamps.includes(dayKey())) { Store.d.stamps.push(dayKey()); stamped = true; }
  }
  Store.save();
  Sound.done();
  const praise = acc >= 0.9 ? '아주 잘하셨어요!' : acc >= 0.6 ? '잘하셨어요!' : '끝까지 해내셨어요!';
  const versus = !last ? '첫 기록이에요. 다음에 오늘의 나와 비교해 드릴게요.' : r.rank > last.rank ? `지난번(${last.text})보다 좋아졌어요.` : r.rank === last.rank ? '지난번과 똑같은 기록이에요.' : `지난번 기록은 ${ieyo(last.text)}.`;
  const up = MODES[MODES.indexOf(mode) + 1];
  const offer = acc >= 0.9 && up && !(daily && id === 'sudoku');
  here = { name: 'result', arg: { id, daily } };
  const setUp = () => { book.mode = up; Store.save(); };
  show('result', group.bean,
    h('div', { class: 'result-face', html: bean(group.bean, { mood: 'cheer', felt: true }) }),
    h('h1', {}, praise),
    h('p', { class: 'result-name' }, `${g.name} · ${MODE_NAME[mode]}`),
    h('div', { class: 'card score' }, h('strong', { class: 'score-num' }, r.text), r.extra ? h('p', {}, r.extra) : null, h('p', {}, versus), last && isBest ? h('p', { class: 'chip' }, '★ 나의 최고 기록') : null),
    offer ? h('div', { class: 'card offer' }, h('p', {}, `${josa(MODE_NAME[mode], '은', '는')} 이제 가뿐하시네요. ${MODE_NAME[up]} 모드도 해 보시겠어요?`),
      h('button', { class: 'btn light wide', 'data-t': 'up', onclick: (e) => { setUp(); if (daily) { e.target.disabled = true; e.target.textContent = `다음부터 ${josa(MODE_NAME[up], '으로', '로')} 할게요`; } else play({ id, mode: up }); } }, daily ? `다음부터 ${josa(MODE_NAME[up], '으로', '로')} 하기` : `${MODE_NAME[up]} 모드 해 보기`)) : null,
    h('div', { class: 'stack' }, daily
      ? [plan.step < 3
        ? h('button', { class: 'btn dark wide big', 'data-t': 'daily-next', onclick: () => go('intro', { id: plan.games[plan.step], daily: true }) }, `다음 운동 하기 (${plan.step + 1}/3)`)
        : h('button', { class: 'btn dark wide big', 'data-t': 'daily-next', onclick: () => go('stamp', stamped) }, '출석 도장 받기')]
      : [h('button', { class: 'btn dark wide big', 'data-t': 'again', onclick: () => play({ id, mode }) }, '한 판 더 하기'),
        h('button', { class: 'btn light wide', 'data-t': 'other', onclick: () => go('group', g.group) }, '다른 게임 고르기')],
      h('button', { class: 'btn light wide', 'data-t': 'home', onclick: () => go('home') }, '처음 화면으로')));
  Voice.say(`${praise} ${r.text}`);
}

/* ── 각 화면 ──────────────────────────────────────────── */
const DAYS = '일월화수목금토';
const stampBean = (key) => bean(Object.keys(BEANS)[Math.floor(Date.parse(key + 'T00:00:00Z') / 864e5) % 5], { mood: 'cheer', cls: 'stamp' });

const SCREENS = {
  home() {
    const p = todayPlan(), done = Store.d.stamps.includes(dayKey()), mid = p.step > 0 && p.step < 3;
    const now = new Date(), sun = new Date(now); sun.setDate(now.getDate() - now.getDay());
    const talk = done && !mid ? '해내셨네요!' : mid ? '이어서 해요!' : now.getHours() < 11 ? '좋은 아침이에요!' : '반가워요!';
    show('home', 'pea',
      h('header', { class: 'home-top' }, h('h1', { html: LOGO }), h('p', {}, `${now.getMonth() + 1}월 ${now.getDate()}일 ${DAYS[now.getDay()]}요일`)),
      h('section', { class: 'hero' },
        h('div', { class: 'hero-art' },
          h('div', { class: 'side l', html: bean('kidney', { felt: true }) }), h('div', { class: 'side r', html: bean('chick', { felt: true }) }),
          h('div', { class: 'main', html: bean('pea', { felt: true, mood: done && !mid ? 'cheer' : 'smile' }) }), h('p', { class: 'talk' }, talk)),
        h('p', { class: 'hero-sub' }, '매일 하는 두뇌 운동, 약 10분'),
        h('ol', { class: 'pod' }, p.games.map((id, i) => h('li', { class: i < p.step ? 'on' : '' }, h('span', { html: i < p.step ? bean('pea', { mood: 'cheer', sprout: false }) : `<b>${i + 1}</b>` }), h('em', {}, GAMES[id].name + (i < p.step ? ' ✓' : ''))))),
        h('button', { class: 'btn dark wide start', 'data-t': 'daily', onclick: startDaily }, mid ? `이어서 하기 (${p.step + 1}/3)` : done ? '오늘의 운동 한 번 더' : '오늘의 운동 시작')),
      h('section', { class: 'card week', 'aria-label': '이번 주 출석' }, range(7).map((i) => {
        const d = new Date(sun); d.setDate(sun.getDate() + i); const k = dayKey(d), on = Store.d.stamps.includes(k);
        return h('div', { class: k === dayKey() ? 'today' : '', 'aria-label': `${DAYS[i]}요일 ${on ? '출석' : ''}` }, h('span', {}, DAYS[i]), h('b', {}, d.getDate()), h('i', { html: on ? stampBean(k) : '' }));
      })),
      h('nav', { class: 'menu' },
        h('button', { class: 'tile pea', 'data-t': 'games', onclick: () => go('games') }, h('span', {}, '전체 게임'), h('i', { html: bean('fence') })),
        h('button', { class: 'tile', 'data-t': 'record', onclick: () => go('record') }, h('span', {}, '나의 기록'), h('i', { html: bean('kidney', { mood: 'cheer' }) })),
        h('button', { class: 'tile', 'data-t': 'settings', onclick: () => go('settings') }, h('span', {}, '설정'), h('i', { html: bean('black') }))),
      Store.works ? null : h('p', { class: 'small-note' }, '이 기기에서는 기록이 저장되지 않지만, 게임은 그대로 하실 수 있어요.'));
  },
  games() {
    show('games', 'pea', topBack('전체 게임'), h('div', { class: 'groups' }, GROUPS.map((g) => {
      const n = gameList().filter((x) => x.group === g.id).length;
      return n ? h('button', { class: `group-card ${g.bean}`, 'data-t': 'group', 'data-k': g.id, onclick: () => go('group', g.id) }, h('strong', {}, g.name), h('span', {}, g.line), h('em', {}, `게임 ${n}개`), h('i', { html: bean(g.bean, { felt: true }) })) : null;
    })));
  },
  group(id) {
    const g = GROUPS.find((x) => x.id === id);
    show('group', g.bean, topBack(null, () => go('games')),
      h('div', { class: `group-head ${g.bean}` }, h('h1', {}, g.name), h('p', {}, g.line), h('i', { html: bean(g.bean, { felt: true }) })),
      h('div', { class: 'stack' }, gameList().filter((x) => x.group === id).map((x) => h('button', { class: 'row', 'data-t': 'game', 'data-k': x.id, onclick: () => go('intro', { id: x.id }) }, h('strong', {}, x.name), h('span', {}, x.desc)))));
  },
  intro({ id, daily, mode: chosen }) {
    const g = GAMES[id], group = GROUPS.find((x) => x.id === g.group), book = rec(id);
    const fixed = daily && id === 'sudoku'; // 오늘의 운동에서는 4×4
    let mode = fixed ? 'easy' : chosen || book.mode;
    const rules = h('div'), actions = h('div', { class: 'stack' });
    const tabs = h('div', { class: 'modes', role: 'group', 'aria-label': '모드 고르기' }, MODES.map((m) => h('button', { 'data-t': 'mode', 'data-k': m, onclick: () => { mode = m; Sound.tap(); draw(); } }, h('strong', {}, MODE_NAME[m]), h('span', {}, g.modes[m]))));
    const start = (resume) => { if (!fixed) book.mode = mode; Store.save(); play({ id, mode, daily, resume }); };
    const practise = () => { if (!fixed) book.mode = mode; book.tried = true; Store.save(); play({ id, mode, daily, practice: true }); };
    const draw = () => {
      [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', MODES[i] === mode));
      rules.replaceChildren(ruleList(g, mode));
      const saved = Store.d.saves[`${id}:${mode}`];
      actions.replaceChildren(...(saved
        ? [h('button', { class: 'btn dark wide big', 'data-t': 'continue', onclick: () => start(true) }, '하던 것 이어서 하기'), pair(true, '새로 시작하기')]
        : [pair(!(book.plays || book.tried), '시작하기')]));
    };
    // 처음 하는 게임은 연습을, 해 본 게임은 시작을 진하게 보여 준다
    const pair = (quiet, label) => h('div', { class: 'two' },
      h('button', { class: `btn ${quiet && label === '시작하기' ? 'dark' : 'light'} big`, 'data-t': 'practice', onclick: practise }, '연습해 보기'),
      h('button', { class: `btn ${quiet ? 'light' : 'dark'} big`, 'data-t': 'start', onclick: () => start(false) }, label));
    draw();
    show('intro', group.bean, topBack(null, daily ? () => go('home') : null),
      h('div', { class: 'intro-head' }, h('div', { html: bean(group.bean, { felt: true }) }), h('div', {}, daily ? h('p', { class: 'chip' }, `오늘의 운동 ${todayPlan().step + 1}/3`) : null, h('h1', {}, g.name))),
      fixed ? null : tabs, h('div', { class: 'card' }, h('h2', {}, '이렇게 하세요'), rules), h('div', { class: 'cta' }, actions));
    Voice.say(`${g.name}. ${g.rule(mode).join(' ')}`);
  },
  stamp(isNew) {
    const m = dayKey().slice(0, 7), n = Store.d.stamps.filter((k) => k.startsWith(m)).length;
    show('stamp', 'pea', h('div', { class: 'big-stamp', html: stampBean(dayKey()) }), h('h1', {}, '오늘의 운동을 마치셨어요!'),
      h('p', {}, isNew ? `출석 도장을 콩! 찍어 드렸어요. 이번 달 ${n}번째 도장이에요.` : `오늘 도장은 이미 받으셨어요. 이번 달 도장은 ${n}개예요.`),
      h('p', {}, '세 가지를 모두 해내신 나를 칭찬해 주세요.'),
      h('div', { class: 'stack' }, h('button', { class: 'btn dark wide big', 'data-t': 'home', onclick: () => go('home') }, '처음 화면으로'), h('button', { class: 'btn light wide', onclick: () => go('record') }, '출석 달력 보기')));
    Voice.say('오늘의 운동을 마치셨어요. 정말 잘하셨어요.');
  },
  record(offset = 0) {
    const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + offset);
    const y = base.getFullYear(), m = base.getMonth(), days = new Date(y, m + 1, 0).getDate();
    const count = Store.d.stamps.filter((k) => k.startsWith(dayKey(base).slice(0, 7))).length;
    const cells = [...range(base.getDay()).map(() => h('div')), ...range(days, 1).map((d) => { const k = dayKey(new Date(y, m, d)), on = Store.d.stamps.includes(k); return h('div', { class: `day${k === dayKey() ? ' today' : ''}`, 'aria-label': `${d}일${on ? ' 출석' : ''}`, html: on ? stampBean(k) : `<span>${d}</span>` }); })];
    const played = Object.values(GAMES).filter((g) => (Store.d.games[g.id] || {}).plays);
    show('record', 'kidney', topBack('나의 기록', () => go('home')),
      h('section', { class: 'card' }, h('div', { class: 'cal-top' }, h('button', { class: 'btn light', 'aria-label': '지난달', onclick: () => go('record', offset - 1) }, '‹'), h('h2', {}, `${y}년 ${m + 1}월`), h('button', { class: 'btn light', 'aria-label': '다음 달', disabled: offset >= 0, onclick: () => go('record', offset + 1) }, '›')),
        h('div', { class: 'cal' }, [...DAYS].map((d) => h('div', { class: 'dow' }, d)), cells), h('p', { class: 'cal-sum' }, count ? `이번 달에 도장 ${count}개를 모으셨어요.` : '오늘의 운동을 마치면 도장이 찍혀요.')),
      h('h2', { class: 'sec' }, '게임별 최고 기록'),
      played.length ? played.map((g) => { const b = rec(g.id); return h('section', { class: 'card game-rec' }, h('h3', {}, g.name), MODES.filter((k) => b.best[k]).map((k) => h('dl', {}, h('dt', {}, MODE_NAME[k]), h('dd', {}, h('p', {}, h('b', {}, '최고'), b.best[k].text), h('p', {}, h('b', {}, '지난번'), b.last[k].text))))); }) : h('p', { class: 'card' }, '아직 기록이 없어요. 한 판 하시면 여기에 적어 드릴게요.'));
  },
  settings() {
    const s = Store.d.settings, save = () => { Store.save(); applySettings(); };
    const toggle = (key, title, sub, after) => { const b = h('button', { class: 'row switch', role: 'switch', 'aria-checked': String(!!s[key]), 'data-t': key, onclick: () => { s[key] = !s[key]; b.setAttribute('aria-checked', String(s[key])); $('em', b).textContent = s[key] ? '켜짐' : '꺼짐'; save(); if (after) after(); } }, h('strong', {}, title), h('span', {}, sub), h('em', {}, s[key] ? '켜짐' : '꺼짐')); return b; };
    const fonts = h('div', { class: 'modes fonts', role: 'group', 'aria-label': '글자 크기' }, ['보통', '크게', '더 크게'].map((t, i) => h('button', { 'data-t': 'font', 'data-k': i, 'aria-pressed': s.font === i, onclick: () => { s.font = i; save(); [...fonts.children].forEach((b, n) => b.setAttribute('aria-pressed', n === i)); } }, h('strong', { class: `f${i}` }, '가'), h('span', {}, t))));
    show('settings', 'black', topBack('설정', () => go('home')), h('h2', { class: 'sec' }, '글자 크기'), fonts,
      h('div', { class: 'stack' }, toggle('sound', '효과음', '맞혔을 때 소리가 나요', () => Sound.good()),
        toggle('voice', '음성 안내', '문제와 정답을 읽어 드려요', () => Voice.say('음성 안내를 켰어요.')),
        toggle('noStroop', '스트룹 게임 빼기', '색을 구분하기 어려우시면 켜 주세요')),
      h('button', { class: 'btn light wide', 'data-t': 'reset', onclick: () => openDialog({ title: '기록을 모두 지울까요?', body: h('p', {}, '출석 도장과 최고 기록이 사라지고, 되돌릴 수 없어요.'), cancel: () => {}, buttons: [{ label: '그대로 두기', kind: 'dark' }, { label: '모두 지우기', t: 'reset-yes', do: () => { Store.reset(); openDialog({ title: '기록을 지웠어요', cancel: () => {}, buttons: [{ label: '확인', kind: 'dark', t: 'ok' }] }); } }] }) }, '기록 초기화'),
      h('p', { class: 'card medical' }, '의료 목적의 앱이 아닙니다. 기억력이 걱정되면 가까운 치매안심센터나 병원에서 상담하세요.'));
  },
};

/* 콩들의 눈길이 누른 곳을 따라간다 */
document.addEventListener('pointerdown', (e) => {
  const x = (e.clientX / innerWidth - 0.5) * 12, y = (e.clientY / innerHeight - 0.5) * 14;
  document.documentElement.style.setProperty('--ex', x.toFixed(1) + 'px'); document.documentElement.style.setProperty('--ey', y.toFixed(1) + 'px');
}, { passive: true });

applySettings();
go('home');

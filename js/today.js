/* Today: the timer, the day line, tasks, goals, tools. */
(function () {
  'use strict';
  const SB = window.SB, $ = SB.$, esc = SB.esc, S = SB.stats, T = SB.tasks, K = SB.timer;
  const EMOJI = { study: '📚', assignment: '📝', project: '🔬', meeting: '👥', exam: '📋', personal: '🏠', general: '📌' };
  const QUOTES = [['Success is not final, failure is not fatal: it is the courage to continue that counts.', 'Winston Churchill'], ['The way to get started is to quit talking and begin doing.', 'Walt Disney'], ['Innovation distinguishes between a leader and a follower.', 'Steve Jobs'], ["Life is what happens to you while you're busy making other plans.", 'John Lennon'], ['The future belongs to those who believe in the beauty of their dreams.', 'Eleanor Roosevelt'], ["Don't watch the clock; do what it does. Keep going.", 'Sam Levenson'], ['Education is the most powerful weapon which you can use to change the world.', 'Nelson Mandela'], ['The only way to do great work is to love what you do.', 'Steve Jobs']];
  let quote = new Date().getDate() % QUOTES.length, clock = null, off = null;

  const tip = h => h >= 6 && h < 12 ? 'Morning energy. Great time for challenging topics.' : h >= 12 && h < 17 ? 'Afternoon focus. Time for review and practice.' : h >= 17 && h < 21 ? 'Evening study. Good for reading and notes.' : 'Late night? Consider a break and some rest.';

  /* ---------- pieces that redraw on their own ---------- */
  const controls = () => {
    const s = K.state(), b = (a, i, t, c) => '<button class="btn ' + (c || '') + '" data-act="' + a + '">' + SB.icon(i) + t + '</button>';
    return !s.isRunning ? b('t-start', 'play', s.mode === 'break' ? 'Start break' : 'Start studying', 'solid') : (s.isPaused ? b('t-start', 'play', 'Resume', 'solid') : b('t-pause', 'pause', 'Pause', 'solid')) + b('t-stop', 'stop', s.mode === 'break' ? 'End break' : 'Stop and save');
  };
  const modes = () => [['free', 'Open'], ['focus', 'Pomodoro 25'], ['break', 'Break 15']].map(m => '<button data-act="t-mode" data-m="' + m[0] + '" aria-pressed="' + (K.state().mode === m[0]) + '"' + (K.state().isRunning ? ' disabled' : '') + '>' + m[1] + '</button>').join('');
  const dayline = () => {
    const now = new Date(), k = SB.key(now), pos = t => { const p = t.split(':'); return (+p[0] * 60 + +p[1]) / 14.4; };
    let h = '';
    for (let i = 0; i <= 24; i++) h += '<i class="tick' + (i % 6 ? '' : ' big') + '" style="left:' + i / .24 + '%">' + (i % 6 || i === 24 ? '' : '<span>' + (i % 12 || 12) + (i < 12 ? ' AM' : ' PM') + '</span>') + '</i>';
    S.on(k).forEach(x => { const e = new Date(x.date), en = (e.getHours() * 60 + e.getMinutes()) / 14.4, w = x.duration / 864e3; h += '<i class="spent" style="left:' + Math.max(0, en - w) + '%;width:' + Math.max(.15, w) + '%"></i>'; });
    let lastEnd = -1;
    SB.cal.on(k).sort((a, b) => a.time.localeCompare(b.time)).forEach(x => { const l = pos(x.time), low = l < lastEnd + 1; lastEnd = Math.max(lastEnd, l + 16); h += '<button class="slot' + (low ? ' low' : '') + '" data-act="ses-open" data-id="' + esc(x.id) + '" style="left:' + l + '%;width:' + Math.min(100 - l, (+x.duration || 30) / 14.4) + '%" aria-label="' + esc(x.title + ', ' + SB.clock(x.time)) + '"><span>' + esc(x.title) + '</span></button>'; });
    return h + '<i class="now" style="left:' + (now.getHours() * 60 + now.getMinutes()) / 14.4 + '%"></i>';
  };
  const totals = () => {
    const l = S.today(), ms = S.sum(l), f = S.focus(l), p = Math.min(100, Math.round(ms / SB.GOAL.day * 100));
    return '<div><b>' + SB.span(ms) + '</b><span>studied today</span></div><div><b>' + l.length + '</b><span>' + (l.length === 1 ? 'session' : 'sessions') + '</span></div><div><b>' + (f === null ? '–' : f + '%') + '</b><span>focus score</span></div><div class="daygoal"><b>' + p + '%</b><span>of your 4h daily goal</span><div class="bar"><i style="width:' + p + '%"></i></div></div>';
  };
  const mark = n => '<span class="prio" title="Priority">' + [1, 2, 3, 4].map(i => '<i class="' + (i <= n ? 'on' : '') + '"></i>').join('') + '</span>';
  const taskRow = t => '<li class="row task' + (t.completed ? ' done' : '') + '" data-id="' + esc(t.id) + '"><button class="tick-box" data-act="task-tick" data-id="' + esc(t.id) + '" role="checkbox" aria-checked="' + !!t.completed + '" aria-label="' + esc(t.title) + '">' + SB.icon('check') + '</button><div class="row-main"><b><span>' + esc(t.title) + '</span></b><small>' + esc(T.when(t)) + (t.category ? ', ' + esc(t.category) : '') + '</small>' + (t.description ? '<small>' + esc(t.description) + '</small>' : '') + '</div><span class="prio-wrap">' + mark(T.rank(t)) + '<small>' + esc(SB.cap(t.priority)) + '</small></span><button class="btn-ic" data-act="task-edit" data-id="' + esc(t.id) + '" aria-label="Edit ' + esc(t.title) + '">' + SB.icon('edit') + '</button><button class="btn-ic" data-act="task-del" data-id="' + esc(t.id) + '" aria-label="Delete ' + esc(t.title) + '">' + SB.icon('x') + '</button></li>';
  const taskList = () => { const l = T.sorted(); return l.length ? '<ul class="rows">' + l.map(taskRow).join('') + '</ul>' : SB.empty('No tasks yet. Add the first thing you want to get done.'); };
  const goals = () => {
    const l = T.all(), pick = l.filter(t => t.completed).slice(0, 2).concat(l.filter(t => !t.completed).slice(0, 4));
    return pick.length ? pick.map(t => '<button class="goal' + (t.completed ? ' done' : '') + '" data-act="goal" data-id="' + esc(t.id) + '"' + (t.completed ? ' disabled' : '') + '><span>' + esc(t.title) + '</span><i class="bar"><i style="width:' + T.progress(t) + '%"></i></i></button>').join('') : SB.empty('Your tasks show up here as goals.');
  };
  const feed = () => { const f = SB.feed().slice(0, 5); return f.length ? f.map((u, i) => '<li class="' + (i ? '' : 'new') + '"><span>' + esc(u.text) + '</span><small>' + SB.ago(u.at) + '</small></li>').join('') : '<li><span>Nothing yet. Tick off a task or start the timer.</span></li>'; };
  const stats = () => {
    const w = S.sum(S.week()), last = S.sum(S.lastWeek()), diff = last ? Math.round((w - last) / last * 100) : null, n = T.all().length;
    const c = (v, l, s) => '<div><b>' + v + '</b><span>' + l + '</span><small>' + s + '</small></div>';
    return c(SB.hours(w), 'this week', Math.round(w / SB.GOAL.week * 100) + '% of your 25h goal' + (diff === null ? '' : ', ' + (diff >= 0 ? '+' : '') + diff + '% vs last week')) + c(S.streak(), S.streak() === 1 ? 'day streak' : 'days streak', S.streak() ? 'Keep it going' : 'Start a session to begin one') + c(S.pct() + '%', 'productivity', 'Share of tasks finished') + c(S.done() + '/' + n, 'tasks done', n - S.done() + ' still open');
  };
  const quoteHTML = () => '<blockquote><p>' + QUOTES[quote][0].split(' ').map((w, i) => '<span class="w" style="--i:' + i + '">' + esc(w) + '</span>').join(' ') + '</p><footer>' + QUOTES[quote][1] + '</footer></blockquote>';
  const count = () => { const n = T.all().length; return !n ? '' : n - S.done() + ' of ' + SB.plural(n, 'task') + ' remaining, ' + S.pct() + '% complete'; };

  const paint = () => {
    const r = $('#view .today'); if (!r) return;
    const set = (q, h) => { const e = $(q, r); if (e) e.innerHTML = h; };
    set('#tasks', taskList()); set('#goals', goals()); set('#feed', feed()); set('#qstats', stats()); set('#totals', totals()); set('#count', count());
  };
  SB.paintToday = paint;
  const paintTimer = what => {
    const mini = $('#mini'), s = K.state(), t = K.text(), here = !!$('#view .today');
    mini.hidden = here || !s.isRunning;
    if (!mini.hidden) mini.textContent = t.replace(/^00:/, '') + (s.isPaused ? ' paused' : '');
    if (here && clock) {
      clock.set(t); $('#clocktext').textContent = t;
      if (what !== 'tick') { $('#controls').innerHTML = controls(); $('#modes').innerHTML = modes(); $('#stage').classList.toggle('running', s.isRunning && !s.isPaused); }
      if (what === 'done') { $('#dayline').innerHTML = dayline(); paint(); }
    }
    document.title = s.isRunning ? t.replace(/^00:/, '') + ' · StudyBuddy' : SB.title || 'StudyBuddy';
  };
  K.on(paintTimer);

  SB.views.today = {
    title: 'Today',
    html: () => {
      const now = new Date(), g = SB.groups.all();
      return '<div class="today"><section class="stage" id="stage"><div class="stage-top"><p><b id="wall">' + SB.clock(now.getHours() + ':' + String(now.getMinutes()).padStart(2, '0')) + '</b> ' + now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) + '</p><p class="tip" id="tip">' + tip(now.getHours()) + '</p></div>' +
        '<h1 class="sr">Today</h1><div id="flip" class="flip" aria-hidden="true"></div><span class="sr" id="clocktext" role="timer"></span>' +
        '<div class="stage-form"><label class="subject"><span class="sr">What are you studying?</span><input id="subject" maxlength="50" placeholder="What are you studying?" value="' + esc(K.state().subject) + '" autocomplete="off"></label><div class="controls" id="controls">' + controls() + '</div><div class="seg" id="modes" role="group" aria-label="Timer type">' + modes() + '</div></div>' +
        '<div class="dayline-wrap"><div class="dayline" id="dayline" aria-label="Today\'s schedule">' + dayline() + '</div></div><div class="totals" id="totals">' + totals() + '</div></section>' +

        '<section class="split"><div class="col-a"><header class="sec"><h2>Tasks</h2><button class="btn solid" data-act="task-new">' + SB.icon('plus') + 'Add task</button></header><form class="quick" id="quick"><input name="t" maxlength="100" placeholder="Quick add: what needs to be done?" aria-label="Quick add a task" autocomplete="off"><button class="btn-ic" aria-label="Save task">' + SB.icon('plus') + '</button></form><div id="tasks">' + taskList() + '</div><p class="count" id="count">' + count() + '</p></div>' +
        '<div class="col-b"><section class="box"><h2>Today\'s goals</h2><div id="goals" class="goals">' + goals() + '</div></section><section class="box"><h2>Live updates</h2><ul class="feed" id="feed">' + feed() + '</ul></section></div></section>' +

        '<section class="band rv"><header class="sec"><h2>Quick stats</h2><button class="btn-ic" data-act="stats-refresh" aria-label="Refresh statistics">' + SB.icon('refresh') + '</button></header><div class="four" id="qstats">' + stats() + '</div><div class="acts left"><button class="btn" data-act="q-study">' + SB.icon('book') + 'Quick study</button><button class="btn" data-act="q-break">' + SB.icon('pause') + 'Take a break</button><button class="btn" data-act="q-review">' + SB.icon('refresh') + 'Review notes</button></div></section>' +

        '<section class="tools rv" aria-label="Quick study tools">' + [['tool-pomo', 'Pomodoro timer', '25 minute focus sessions'], ['tool-notes', 'Quick notes', 'Jot down ideas fast'], ['tool-calc', 'Calculator', 'Built-in math helper'], ['tool-cards', 'Flashcards', 'Quick review cards']].map(t => '<button data-act="' + t[0] + '"><b>' + t[1] + '</b><span>' + t[2] + '</span></button>').join('') + '</section>' +

        '<section class="split even"><div><header class="sec"><h2>My groups</h2><a class="more" href="#/groups">All groups</a></header><ul class="rows">' + (g.filter(x => SB.groups.mine(x.id)).map(x => '<li class="row"><span class="ava">' + esc(x.avatar) + '</span><a class="row-main" href="#/groups/' + esc(x.id) + '"><b>' + esc(x.name) + '</b><small>' + SB.plural(x.memberCount, 'member') + ', ' + (x.type === 'private' ? 'private' : 'active ' + esc(x.lastActivity)) + '</small></a>' + (x.newMessages ? '<span class="badge">' + x.newMessages + '</span>' : '') + '</li>').join('') || '<li>' + SB.empty('You have not joined a group yet.', '<a class="btn" href="#/groups">Create a group</a>') + '</li>') + '</ul></div>' +
        '<div><header class="sec"><h2>Shared resources</h2><button class="btn-ic" data-act="file-quick" aria-label="Upload a resource">' + SB.icon('plus') + '</button></header>' + (SB.lib.files.length ? '<ul class="rows">' + SB.lib.items().slice(0, 5).map(x => SB.lib.row(x, true)).join('') + '</ul>' : SB.empty('No files yet.', '<button class="btn" data-act="upload">Upload a file</button>')) + '</div></section>' +

        '<section class="quote rv"><div id="quote">' + quoteHTML() + '</div><div class="quote-side"><button class="btn" data-act="quote">' + SB.icon('refresh') + 'New quote</button><p><b>Level ' + S.level() + ' scholar</b></p><p><b>' + S.streak() + ' day streak</b></p></div></section>' +
        '<nav class="links rv" aria-label="Quick links"><a href="#/calendar">Study planner</a><a href="#/insights">Progress analytics</a><a href="#/library">Resource library</a><a href="#/groups">Study groups</a></nav></div>';
    },
    mount: root => {
      clock = new SB.Flip($('#flip', root)); clock.set(K.text());
      $('#subject', root).oninput = e => K.subject(e.target.value);
      $('#stage', root).classList.toggle('running', K.state().isRunning && !K.state().isPaused);
      $('#quick', root).onsubmit = e => { e.preventDefault(); const i = e.target.t, v = i.value.trim(); if (!v) { SB.toast('Type a task first', 'error'); return i.focus(); } T.put({ title: v }); i.value = ''; paint(); SB.puff($('#quick .btn-ic')); SB.toast('Task added'); };
      $('#quick input', root).onkeydown = e => { if (e.key === 'Escape') { e.target.value = ''; e.target.blur(); } };
      off = setInterval(() => { const n = new Date(), w = $('#wall'); if (!w) return; w.textContent = SB.clock(n.getHours() + ':' + String(n.getMinutes()).padStart(2, '0')); $('#tip').textContent = tip(n.getHours()); $('#dayline').innerHTML = dayline(); $('#feed').innerHTML = feed(); }, 60000);
      if (innerWidth < 900) { const w = $('.dayline-wrap', root), n = new Date(); w.scrollLeft = w.scrollWidth * (n.getHours() / 24) - w.clientWidth / 2; }
      paintTimer('state');
    },
    leave: () => { clearInterval(off); if (clock) clock.end(); clock = null; }
  };

  /* ---------- timer actions ---------- */
  SB.act['t-start'] = () => K.start(); SB.act['t-pause'] = () => K.pause(); SB.act['t-stop'] = () => K.stop();
  SB.act['t-mode'] = el => { K.mode(el.dataset.m); };
  const run = m => { if (K.state().isRunning) return SB.toast('A session is already running. Stop it first.', 'error'); K.mode(m); K.start(); window.scrollTo({ top: 0, behavior: SB.calm.matches ? 'auto' : 'smooth' }); SB.log(m === 'break' ? 'Taking a 15 minute break' : '25 minute study session started'); paint(); };
  SB.act['q-study'] = SB.act['tool-pomo'] = () => run('focus');
  SB.act['q-break'] = () => run('break');
  SB.act['q-review'] = () => { SB.log('Reviewing recent notes'); paint(); notes(); };
  SB.act['stats-refresh'] = el => { S.keepStreak(); T.reload(); paint(); if (!SB.calm.matches) el.animate([{ transform: 'none' }, { transform: 'rotate(360deg)' }], { duration: 500, easing: 'ease-out' }); SB.toast('Statistics refreshed'); };
  SB.act.quote = () => { quote = (quote + 1 + Math.floor(Math.random() * (QUOTES.length - 1))) % QUOTES.length; $('#quote').innerHTML = quoteHTML(); };

  /* ---------- task actions ---------- */
  SB.act['task-tick'] = el => {
    const t = T.toggle(el.dataset.id), row = el.closest('.row');
    if (t.completed) SB.puff(el);
    row.classList.toggle('done', t.completed); el.setAttribute('aria-checked', t.completed);
    setTimeout(paint, SB.calm.matches ? 0 : 480);
  };
  SB.act.goal = el => { const t = T.get(el.dataset.id); if (t && !t.completed) { T.toggle(t.id); SB.puff(el); paint(); } };
  SB.act['task-del'] = async el => { const t = T.get(el.dataset.id); if (await SB.confirm({ title: 'Delete task', text: 'Delete "' + t.title + '"?', yes: 'Delete task' })) { T.remove(t.id); paint(); SB.toast('Task deleted'); } };
  function taskForm(t) {
    const n = new Date(), v = t || { priority: 'medium', category: 'study', dueDate: SB.key(n), time: String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0') };
    const d = SB.modal({
      title: t ? 'Edit task' : 'New task',
      body: '<form class="form" id="taskForm"><label class="field">Title<input name="title" required maxlength="100" autofocus autocomplete="off" placeholder="What needs to be done?" value="' + esc(v.title) + '"></label>' + (t ? '' : '<div class="chips" role="group" aria-label="Suggestions">' + ['Complete Math Homework', 'Read Chapter 5', 'Prepare Presentation', 'Study for Test'].map(c => '<button type="button" data-chip>' + c + '</button>').join('') + '</div>') +
        '<div class="two"><label class="field">Due date <em>optional</em><input type="date" name="dueDate" value="' + (/^\d{4}-/.test(v.dueDate || '') ? v.dueDate : '') + '"></label><label class="field">Time <em>optional</em><input type="time" name="time" value="' + (/^\d{2}:\d{2}$/.test(v.time || '') ? v.time : '') + '"></label></div>' +
        '<div class="two"><label class="field">Priority<select name="priority">' + SB.opts([['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['urgent', 'Urgent']], v.priority) + '</select></label><label class="field">Category<select name="category">' + SB.opts(Object.keys(EMOJI).map(k => [k, EMOJI[k] + ' ' + SB.cap(k)]), v.category) + '</select></label></div>' +
        '<label class="field">Notes <em>optional</em><textarea name="description" rows="3" maxlength="300" placeholder="Any extra details">' + esc(v.description) + '</textarea></label></form>',
      foot: '<button class="btn" data-close>Cancel</button><button class="btn solid" form="taskForm">' + (t ? 'Save task' : 'Add task') + '</button>'
    });
    SB.$$('[data-chip]', d).forEach(b => { b.onclick = () => { $('[name=title]', d).value = b.textContent; $('[name=title]', d).focus(); }; });
    $('form', d).onsubmit = e => { e.preventDefault(); const x = Object.fromEntries(new FormData(e.target)); x.title = x.title.trim(); if (!x.title) return SB.toast('Give the task a title', 'error'); if (t) x.id = t.id; T.put(x); d.shut(); paint(); SB.toast(t ? 'Task saved' : 'Task added'); };
  }
  SB.act['task-new'] = () => taskForm(); SB.act['task-edit'] = el => taskForm(T.get(el.dataset.id));

  /* ---------- tools ---------- */
  function notes() {
    const d = SB.modal({ title: 'Quick notes', body: '<textarea class="pad" autofocus aria-label="Your notes" placeholder="Write your thoughts, ideas or reminders. Saved as you type.">' + esc(SB.read('studybuddy_notes', '')) + '</textarea>', foot: '<span class="count" id="padcount"></span><button class="btn solid" data-close>Done</button>' });
    const p = $('.pad', d), c = () => { $('#padcount', d).textContent = SB.plural(p.value.trim() ? p.value.trim().split(/\s+/).length : 0, 'word') + ', saved in this browser'; };
    p.oninput = () => { SB.write('studybuddy_notes', p.value); c(); }; c();
  }
  SB.act['tool-notes'] = notes;

  /* small expression parser: + - * / ^ % ( ) sqrt pi */
  SB.calc = src => {
    const t = src.toLowerCase().replace(/×/g, '*').replace(/÷/g, '/').replace(/√/g, 'sqrt').replace(/−/g, '-').match(/\d*\.?\d+|sqrt|pi|[-+*/^%()]|\S/g) || []; let i = 0;
    const sum = () => { let v = mul(); while (t[i] === '+' || t[i] === '-') v = t[i++] === '+' ? v + mul() : v - mul(); return v; };
    const mul = () => { let v = neg(); while (t[i] === '*' || t[i] === '/' || t[i] === '%') { const o = t[i++], r = neg(); v = o === '*' ? v * r : o === '/' ? v / r : v % r; } return v; };
    const neg = () => t[i] === '-' ? (i++, -neg()) : t[i] === '+' ? (i++, neg()) : pow();
    const pow = () => { const v = atom(); return t[i] === '^' ? (i++, Math.pow(v, neg())) : v; };
    const atom = () => {
      const k = t[i++];
      if (k === '(') { const v = sum(); if (t[i++] !== ')') throw 0; return v; }
      if (k === 'sqrt') return Math.sqrt(atom()); if (k === 'pi') return Math.PI;
      if (/^\d*\.?\d+$/.test(k || '')) return parseFloat(k); throw 0;
    };
    const v = sum(); if (i < t.length || !Number.isFinite(v)) throw 0;
    return +v.toPrecision(12);
  };
  SB.act['tool-calc'] = () => {
    const keys = ['7', '8', '9', '÷', '√', '4', '5', '6', '×', '^', '1', '2', '3', '-', '(', '0', '.', '⌫', '+', ')'];
    const d = SB.modal({ title: 'Calculator', cls: 'small', body: '<form class="calc"><input autofocus inputmode="text" aria-label="Expression" autocomplete="off" placeholder="2+2, 10*5, sqrt(16)"><output aria-live="polite">0</output><div class="keys">' + keys.map(k => '<button type="button" data-k="' + k + '"' + (k === '⌫' ? ' aria-label="Delete"' : '') + '>' + k + '</button>').join('') + '<button type="button" data-k="C">Clear</button><button class="eq">=</button></div></form>' });
    const f = $('form', d), i = $('input', f), o = $('output', f), live = () => { if (!i.value.trim()) { o.textContent = '0'; return; } try { o.textContent = SB.calc(i.value); } catch (e) { /* still typing */ } };
    i.oninput = live;
    f.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; i.value = k === 'C' ? '' : k === '⌫' ? i.value.slice(0, -1) : i.value + k; live(); };
    f.onsubmit = e => { e.preventDefault(); try { const v = SB.calc(i.value); o.textContent = v; i.value = v; } catch (x) { o.textContent = 'Check the expression'; } };
  };
  SB.act['tool-cards'] = () => {
    let l = SB.read('studybuddy_flashcards', null) || [], n = 0, flip = false;
    const d = SB.modal({ title: 'Flashcards', body: '<div data-c></div><form class="form cardform"><div class="two"><label class="field">Question<input name="q" required maxlength="160"></label><label class="field">Answer<input name="a" required maxlength="240"></label></div><button class="btn">' + SB.icon('plus') + 'Add card</button></form>' }), box = $('[data-c]', d);
    const draw = () => {
      box.innerHTML = l.length ? '<button class="card' + (flip ? ' flip' : '') + '" data-f aria-live="polite"><span class="face"><small>Question</small>' + esc(l[n].q) + '</span><span class="face back"><small>Answer</small>' + esc(l[n].a) + '</span></button><div class="acts between"><button class="btn-ic" data-p aria-label="Previous card">' + SB.icon('left') + '</button><span class="count">' + (n + 1) + ' of ' + l.length + '</span><button class="btn-ic" data-x aria-label="Delete this card">' + SB.icon('trash') + '</button><button class="btn-ic" data-n aria-label="Next card">' + SB.icon('right') + '</button></div>' : SB.empty('No cards yet. Write your first one below.');
      if (!l.length) return;
      $('[data-f]', box).onclick = e => { flip = !flip; e.currentTarget.classList.toggle('flip', flip); };
      const go = k => { n = (n + k + l.length) % l.length; flip = false; draw(); };
      $('[data-p]', box).onclick = () => go(-1); $('[data-n]', box).onclick = () => go(1);
      $('[data-x]', box).onclick = () => { l.splice(n, 1); SB.write('studybuddy_flashcards', l); n = Math.max(0, Math.min(n, l.length - 1)); flip = false; draw(); };
    };
    $('form', d).onsubmit = e => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)); l.push(v); SB.write('studybuddy_flashcards', l); n = l.length - 1; flip = false; e.target.reset(); draw(); };
    draw();
  };
})();

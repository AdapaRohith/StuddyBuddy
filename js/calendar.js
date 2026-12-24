/* Study sessions: month grid, week agenda, two-step form, reminders. */
(function () {
  'use strict';
  const SB = window.SB, $ = SB.$, esc = SB.esc, icon = SB.icon;
  const TYPES = { study: ['Study session', 'Individual or group focused study time', 'book', 'Focus timer, study notes, resource links'], meeting: ['Group meeting', 'Discussions and planning', 'groups', 'Video call, screen sharing, agenda'], exam: ['Exam or test', 'Assessments and deadlines', 'flag', 'Countdown, reminders, prep checklist'], assignment: ['Assignment', 'Project work and homework', 'edit', 'Due dates, progress updates, attachments'], project: ['Project', 'Longer pieces of work', 'library', ''] };
  const PLACES = { zoom: 'Zoom Meeting', teams: 'Microsoft Teams', meet: 'Google Meet', discord: 'Discord', skype: 'Skype', library: 'University Library', classroom: 'Classroom', 'study-room': 'Study Room', home: 'Home', cafe: 'Coffee shop' };
  const SUBJ = ['mathematics', 'physics', 'chemistry', 'engineering', 'computer-science', 'biology', 'literature', 'history', 'other'], nice = s => SB.cap(String(s || '').replace(/-/g, ' '));
  const REM = { '5min': [5, '5 minutes before'], '15min': [15, '15 minutes before'], '30min': [30, '30 minutes before'], '1hour': [60, '1 hour before'], '2hour': [120, '2 hours before'], '1day': [1440, '1 day before'] };
  let list, month = new Date(), view = 'month', show = { study: true, meeting: true, exam: true, assignment: true };
  const load = () => {
    list = SB.read('studyBuddySessions', null);
    if (!Array.isArray(list)) list = [];
  };
  const save = () => SB.write('studyBuddySessions', list);
  const vis = s => show[s.type === 'project' ? 'assignment' : s.type] !== false;
  /* repeats are worked out on the fly from the stored rule */
  const hits = (s, k) => {
    if (s.date === k) return true;
    if (!s.recurring || !s.recurringFrequency || k < s.date || (s.recurringEnd && k > s.recurringEnd)) return false;
    const a = SB.at(s.date), b = SB.at(k), n = Math.round((b - a) / 864e5), f = s.recurringFrequency;
    return f === 'daily' || (f === 'weekly' && n % 7 === 0) || (f === 'biweekly' && n % 14 === 0) || (f === 'monthly' && a.getDate() === b.getDate());
  };
  const C = SB.cal = {
    all: () => list, reload: () => { list = SB.read('studyBuddySessions', []) || []; },
    on: k => list.filter(s => hits(s, k)).map(s => s.date === k ? s : Object.assign({}, s, { date: k })),
    range: (from, n) => { let o = []; for (let i = 0; i < n; i++) o = o.concat(C.on(SB.key(SB.day(from, i))).sort((a, b) => a.time.localeCompare(b.time))); return o; },
    start: s => SB.at(s.date, s.time), icon: t => (TYPES[t] || TYPES.study)[2]
  };
  load();
  const len = m => { m = +m || 0; return m < 60 ? m + ' min' : (m % 60 ? (m / 60).toFixed(1) : m / 60) + 'h'; };
  const cell = (d, m) => {
    const k = SB.key(d), l = C.on(k).filter(vis).sort((a, b) => a.time.localeCompare(b.time));
    return '<div class="cell' + (d.getMonth() !== m ? ' out' : '') + (k === SB.key(new Date()) ? ' is-today' : '') + '"><button class="cell-n" data-act="ses-new" data-date="' + k + '" aria-label="Add a session on ' + d.toDateString() + '">' + d.getDate() + '</button>' + l.slice(0, 3).map(s => '<div class="chip t-' + esc(s.type) + '"><button data-act="ses-open" data-id="' + esc(s.id) + '" data-date="' + k + '" title="' + esc(s.title) + '"><span>' + esc(s.title) + '</span></button><button class="chip-x" data-act="ses-del" data-id="' + esc(s.id) + '" aria-label="Delete ' + esc(s.title) + '">' + icon('x') + '</button></div>').join('') + (l.length > 3 ? '<small>+' + (l.length - 3) + ' more</small>' : '') + '</div>';
  };
  const grid = () => { const y = month.getFullYear(), m = month.getMonth(), f = new Date(y, m, 1), s = SB.day(f, -f.getDay()); let h = ''; for (let i = 0; i < 42; i++) h += cell(SB.day(s, i), m); return '<div class="dow">' + ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => '<span>' + d + '</span>').join('') + '</div><div class="grid" id="grid">' + h + '</div>'; };
  const item = s => { const past = C.start(s) < new Date(), today = s.date === SB.key(new Date()); return '<li class="row ses t-' + esc(s.type) + '"><div class="ses-t"><b>' + SB.clock(s.time) + '</b><small>' + SB.dayName(s.date) + '</small></div><button class="row-main" data-act="ses-open" data-id="' + esc(s.id) + '" data-date="' + s.date + '"><b>' + esc(s.title) + '</b><small>' + esc(nice(s.subject)) + (s.group ? ', ' + esc(s.group) : '') + ', ' + len(s.duration) + ', ' + esc(s.priority) + ' priority</small></button><button class="btn" data-act="ses-join" data-id="' + esc(s.id) + '"' + (past ? ' disabled' : '') + '>' + (past ? 'Past' : s.rsvp ? 'Going' : today ? 'Join' : 'RSVP') + '</button><button class="btn-ic" data-act="ses-del" data-id="' + esc(s.id) + '" aria-label="Delete ' + esc(s.title) + '">' + icon('x') + '</button></li>'; };
  const agenda = () => { const l = C.range(SB.weekStart(new Date()), 7).filter(vis); return '<header class="sec"><h2>Sessions this week</h2><span class="count">' + SB.plural(l.length, 'session') + '</span></header>' + (l.length ? '<ul class="rows">' + l.map(item).join('') + '</ul>' : SB.empty('Nothing planned this week.', '<button class="btn" data-act="ses-new">Plan a session</button>')); };
  const rail = () => {
    const now = new Date(), l = C.range(SB.weekStart(now), 7), done = l.filter(s => C.start(s) < now), min = l.reduce((n, s) => n + (+s.duration || 0), 0), meet = l.filter(s => s.type === 'meeting').length, as = done.filter(s => s.type === 'assignment' || s.type === 'project').length, t = C.on(SB.key(now)).sort((a, b) => a.time.localeCompare(b.time));
    const g = (n, v, max, u) => '<div class="goalbar"><span>' + n + '</span><b>' + v + '/' + max + ' ' + u + '</b><i class="bar"><i style="width:' + Math.min(100, v / max * 100) + '%"></i></i></div>';
    return '<h2>Today</h2>' + (t.length ? '<ol class="todayl">' + t.map(s => '<li><small>' + SB.clock(s.time) + '</small><button data-act="ses-open" data-id="' + esc(s.id) + '" data-date="' + s.date + '">' + esc(s.title) + '</button></li>').join('') + '</ol>' : SB.empty('No sessions today.', '<button class="btn" data-act="ses-new" data-date="' + SB.key(now) + '">Add session</button>')) + '<h2>This week</h2><div class="mini4"><div><b>' + l.length + '</b><span>sessions</span></div><div><b>' + len(min).replace(' min', 'm') + '</b><span>planned</span></div><div><b>' + done.length + '</b><span>completed</span></div><div><b>' + (l.length - done.length) + '</b><span>upcoming</span></div></div><h2>Weekly goals</h2>' + g('Study hours', Math.floor(min / 60), 25, 'hours') + g('Group sessions', meet, 3, 'sessions') + g('Assignments', as, 5, 'completed');
  };
  const paint = dir => { if (!$('#view .calendar')) return SB.refresh(); $('#period').textContent = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }); const b = $('#calbody'); b.innerHTML = view === 'month' ? grid() : agenda(); $('#rail').innerHTML = rail(); if (dir && !SB.calm.matches) b.animate([{ opacity: 0, transform: 'translateX(' + dir * 40 + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' }); };
  SB.views.calendar = {
    title: 'Calendar',
    html: () => '<section class="page calendar"><header class="head"><h1>' + SB.lines('Calendar') + '</h1><p>Plan your study sessions and stay organised</p></header><div class="calbar"><div class="calnav"><button class="btn-ic" data-act="cal-go" data-n="-1" aria-label="Previous month">' + icon('left') + '</button><h2 id="period" aria-live="polite">' + month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) + '</h2><button class="btn-ic" data-act="cal-go" data-n="1" aria-label="Next month">' + icon('right') + '</button><button class="btn" data-act="cal-go" data-n="0">Today</button></div><div class="seg" role="group" aria-label="View"><button data-act="cal-view" data-v="month" aria-pressed="' + (view === 'month') + '">Month</button><button data-act="cal-view" data-v="list" aria-pressed="' + (view === 'list') + '">Week list</button></div><button class="btn solid" data-act="ses-new">' + icon('plus') + 'New session</button></div><div class="legend">' + [['study', 'Study'], ['meeting', 'Meetings'], ['exam', 'Exams'], ['assignment', 'Assignments']].map(f => '<label class="check t-' + f[0] + '"><input type="checkbox" data-f="' + f[0] + '"' + (show[f[0]] ? ' checked' : '') + '><i class="key"></i>' + f[1] + '</label>').join('') + '</div><div class="calwrap"><div id="calbody">' + (view === 'month' ? grid() : agenda()) + '</div><aside id="rail" class="rail">' + rail() + '</aside></div></section>',
    mount: root => {
      SB.$$('[data-f]', root).forEach(c => { c.onchange = () => { show[c.dataset.f] = c.checked; paint(); }; });
      const b = $('#calbody', root); let x = 0; b.addEventListener('touchstart', e => { x = e.changedTouches[0].screenX; }, { passive: true }); b.addEventListener('touchend', e => { const d = x - e.changedTouches[0].screenX; if (view === 'month' && Math.abs(d) > 60) go(d > 0 ? 1 : -1); });
      root.addEventListener('click', e => { if (e.target.classList.contains('cell')) form({ date: $('.cell-n', e.target).dataset.date }); });
    }
  };
  const go = n => { month = n ? new Date(month.getFullYear(), month.getMonth() + n, 1) : new Date(); paint(n || 1); };
  const A = SB.act;
  A['cal-go'] = el => go(+el.dataset.n);
  A['cal-view'] = el => { view = el.dataset.v; SB.$$('[data-act=cal-view]').forEach(b => b.setAttribute('aria-pressed', b === el)); paint(1); };
  A['ses-new'] = el => form({ date: el.dataset.date });
  A['ses-del'] = async el => { const s = list.find(x => x.id === el.dataset.id); if (!await SB.confirm({ title: 'Delete session', text: 'Delete "' + s.title + '"?' + (s.recurringFrequency ? ' Every repeat goes with it.' : ''), yes: 'Delete session' })) return; list = list.filter(x => x !== s); save(); SB.closeAll(); SB.toast('Session deleted'); paint(); };
  A['ses-join'] = el => { const s = list.find(x => x.id === el.dataset.id); if (el.textContent === 'Join') { SB.timer.subject(s.title); location.hash = '#/today'; SB.toast('Timer set to ' + s.title); } else { s.rsvp = !s.rsvp; save(); paint(); SB.toast(s.rsvp ? 'You are going' : 'RSVP removed'); } };
  A['ses-open'] = el => {
    const base = list.find(x => x.id === el.dataset.id); if (!base) return; const s = Object.assign({}, base, el.dataset.date ? { date: el.dataset.date } : {}), f = (t, v) => v ? '<div><dt>' + t + '</dt><dd>' + esc(v) + '</dd></div>' : '', diff = C.start(s) - Date.now();
    const d = SB.modal({ title: s.title, body: '<p class="lede">' + SB.dayName(s.date) + ' at ' + SB.clock(s.time) + '</p><dl class="facts">' + f('Type', (TYPES[s.type] || TYPES.study)[0]) + f('Subject', nice(s.subject)) + f('Duration', len(s.duration)) + f('Priority', SB.cap(s.priority)) + f('Study group', s.group) + f('Location', PLACES[s.location] || s.location || 'Not set') + f('Starts in', diff > 0 ? (diff > 1728e5 ? Math.floor(diff / 864e5) + ' days' : SB.span(diff)) : '') + f('Reminders', (s.reminders || []).map(r => (REM[r] || [0, r])[1]).join(', ') || 'None set') + f('Repeats', s.recurringFrequency ? SB.cap(s.recurringFrequency) + (s.recurringEnd ? ' until ' + s.recurringEnd : '') : '') + '</dl>' + (s.description ? '<p class="prose">' + esc(s.description) + '</p>' : ''), foot: '<button class="btn danger" data-act="ses-del" data-id="' + esc(s.id) + '">' + icon('trash') + 'Delete</button><button class="btn solid" data-ed>' + icon('edit') + 'Edit session</button>' });
    $('[data-ed]', d).onclick = () => { d.shut(); form(base); };
  };
  function form(v) {
    const edit = !!v.id; let type = v.type; const nxt = new Date(); nxt.setHours(nxt.getHours() + 2, 0, 0, 0); if (nxt.getHours() < 6) nxt.setHours(9);
    const D = Object.assign({ date: SB.key(SB.day(new Date(), 1)), time: String(nxt.getHours()).padStart(2, '0') + ':00', priority: 'medium', reminders: ['15min'], title: '', subject: '', duration: '' }, Object.fromEntries(Object.entries(v).filter(e => e[1] !== undefined)));
    const d = SB.modal({ title: edit ? 'Edit session' : 'New session', body: '<div data-s></div>' }), box = $('[data-s]', d);
    const one = () => { box.innerHTML = '<p class="stepno">Step 1 of 2: what kind of session?</p><div class="choices four-up">' + Object.keys(TYPES).filter(t => t !== 'project' || type === 'project').map(t => '<button class="choice" data-t="' + t + '" aria-pressed="' + (t === type) + '">' + icon(TYPES[t][2]) + '<b>' + TYPES[t][0] + '</b><span>' + TYPES[t][1] + '</span><small>' + TYPES[t][3] + '</small></button>').join('') + '</div>'; SB.$$('[data-t]', box).forEach(b => { b.onclick = () => { type = b.dataset.t; two(); }; }); };
    const two = () => {
      const durs = ['15', '30', '45', '60', '90', '120', '180', '240'], cust = D.duration && !durs.includes(String(D.duration)), loc = D.location && !PLACES[D.location], groups = [...new Set(SB.groups.all().filter(g => SB.groups.mine(g.id)).map(g => g.name).concat(D.group || []))], subs = [...new Set(SUBJ.concat(D.subject || []))];
      box.innerHTML = '<p class="stepno">Step 2 of 2: ' + TYPES[type][0].toLowerCase() + '</p><form class="form" id="sesForm"><label class="field">Title<input name="title" required maxlength="120" autofocus value="' + esc(D.title) + '" placeholder="Make it clear and specific"></label><div class="two"><label class="field">Subject<select name="subject" required>' + SB.opts([['', 'Choose a subject']].concat(subs.map(s => [s, nice(s)])), D.subject) + '</select></label><label class="field">Priority<select name="priority">' + SB.opts(['low', 'medium', 'high', 'urgent'].map(p => [p, SB.cap(p)]), D.priority) + '</select></label></div><div class="three"><label class="field">Date<input type="date" name="date" required value="' + D.date + '"></label><label class="field">Start time<input type="time" name="time" required value="' + D.time + '"></label><label class="field">Duration<select name="duration" required>' + SB.opts([['', 'Select']].concat(durs.map(x => [x, len(x)]), [['custom', 'Custom']]), cust ? 'custom' : D.duration) + '</select></label></div><label class="field" data-cd' + (cust ? '' : ' hidden') + '>Custom duration in minutes<input type="number" name="custom" min="5" max="720" value="' + (cust ? esc(D.duration) : '') + '"></label><div class="two"><label class="field">Location<select name="location"><option value="">Select a location</option><optgroup label="Online">' + SB.opts(Object.entries(PLACES).slice(0, 5), D.location) + '</optgroup><optgroup label="In person">' + SB.opts(Object.entries(PLACES).slice(5), D.location) + '</optgroup>' + SB.opts([['other', 'Other']], loc ? 'other' : '') + '</select></label><label class="field">Study group<select name="group">' + SB.opts([['', 'Individual session']].concat(groups.map(g => [g, g])), D.group) + '</select></label></div><label class="field" data-cl' + (loc ? '' : ' hidden') + '>Location or meeting link<input name="place" maxlength="200" value="' + (loc ? esc(D.location) : '') + '"></label><label class="field">Notes <em>optional</em><textarea name="description" rows="3" placeholder="Goals, agenda, what to prepare">' + esc(D.description) + '</textarea></label><fieldset class="checks"><legend>Remind me</legend>' + Object.keys(REM).filter(r => ['5min', '15min', '1hour', '1day'].includes(r) || D.reminders.includes(r)).map(r => '<label class="check"><input type="checkbox" name="rem" value="' + r + '"' + (D.reminders.includes(r) ? ' checked' : '') + '>' + REM[r][1] + '</label>').join('') + '</fieldset><label class="check"><input type="checkbox" name="recurring"' + (D.recurring && D.recurringFrequency ? ' checked' : '') + '>Repeat this session</label><div class="two" data-rp' + (D.recurring && D.recurringFrequency ? '' : ' hidden') + '><label class="field">Repeat<select name="freq">' + SB.opts([['daily', 'Daily'], ['weekly', 'Weekly'], ['biweekly', 'Every 2 weeks'], ['monthly', 'Monthly']], D.recurringFrequency || 'weekly') + '</select></label><label class="field">Until <em>optional</em><input type="date" name="until" value="' + esc(D.recurringEnd) + '"></label></div></form><div class="acts"><button class="btn" data-b>' + icon('left') + 'Back</button><button class="btn solid" form="sesForm">' + (edit ? 'Save session' : 'Create session') + '</button></div>';
      const f = $('form', box), sync = () => { $('[data-cd]', f).hidden = f.duration.value !== 'custom'; f.custom.required = f.duration.value === 'custom'; $('[data-cl]', f).hidden = f.location.value !== 'other'; $('[data-rp]', f).hidden = !f.recurring.checked; }; f.onchange = sync; sync();
      f.title.focus(); $('[data-b]', box).onclick = one;
      f.onsubmit = e => {
        e.preventDefault(); const x = new FormData(f), g = n => (x.get(n) || '').trim(), rp = f.recurring.checked;
        const s = { id: edit ? v.id : 'session_' + Date.now(), type: type, title: g('title'), subject: g('subject'), date: g('date'), time: g('time'), duration: g('duration') === 'custom' ? g('custom') : g('duration'), priority: g('priority'), location: g('location') === 'other' ? g('place') || 'Other' : g('location'), group: g('group'), description: g('description'), reminders: x.getAll('rem'), recurring: rp, createdAt: v.createdAt || new Date().toISOString() };
        if (!s.title) return SB.toast('Give the session a title', 'error'); if (rp) { s.recurringFrequency = g('freq'); s.recurringEnd = g('until'); }
        if (edit) list = list.map(y => y.id === s.id ? Object.assign(s, { rsvp: y.rsvp }) : y); else list.push(s);
        save(); SB.log((edit ? 'Updated session: ' : 'Planned: ') + s.title); d.shut(); month = SB.at(s.date); SB.toast(edit ? 'Session saved' : 'Session created'); paint();
      };
    };
    if (type) two(); else one();
  }
  C.form = form;

  /* reminders fire while the app is open in a tab */
  const sent = new Set();
  setInterval(() => {
    const p = SB.profile.get(); if (!p.settings.reminders || !('Notification' in window) || Notification.permission !== 'granted') return;
    const now = Date.now();
    C.range(new Date(), 2).forEach(s => (s.reminders && s.reminders.length ? s.reminders : ['15min']).forEach(r => { const m = (REM[r] || [15])[0], due = C.start(s) - m * 60000, k = s.id + s.date + r; if (now >= due && now < due + 60000 && !sent.has(k)) { sent.add(k); try { new Notification(s.title, { body: 'Starts at ' + SB.clock(s.time) + (s.location ? ', ' + (PLACES[s.location] || s.location) : '') }); } catch (e) { SB.toast(s.title + ' starts at ' + SB.clock(s.time)); } } }));
  }, 20000);
})();

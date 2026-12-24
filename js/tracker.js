/* Tasks, focus sessions and the numbers derived from them. */
(function () {
  'use strict';
  const SB = window.SB;

  /* ---------- activity feed ---------- */
  SB.log = text => {
    const q = SB.read('quickStatsData', {}) || {};
    q.recentUpdates = [{ text: text, at: new Date().toISOString() }].concat((q.recentUpdates || []).filter(u => u.at)).slice(0, 12);
    SB.write('quickStatsData', q);
  };
  SB.feed = () => ((SB.read('quickStatsData', {}) || {}).recentUpdates || []).filter(u => u.at);

  /* ---------- tasks ---------- */
  let tasks = SB.read('studyBuddyTasks', null);
  if (!Array.isArray(tasks)) tasks = [];
  const RANK = { urgent: 4, high: 3, medium: 2, low: 1 };
  const old12 = /^(\d{1,2}):(\d{2})\s*([AP])M$/i;
  const T = SB.tasks = {
    all: () => tasks,
    get: id => tasks.find(t => String(t.id) === String(id)),
    rank: t => RANK[String(t.priority).toLowerCase()] || 2,
    sorted: () => tasks.slice().sort((a, b) => (a.completed - b.completed) || (T.rank(b) - T.rank(a)) || String(a.dueDate || '9') .localeCompare(String(b.dueDate || '9')) || String(a.time || '99').localeCompare(String(b.time || '99'))),
    when: t => {
      if (old12.test(t.dueDate || '')) return t.dueDate; /* tasks saved by the old version */
      const time = t.time ? (old12.test(t.time) ? t.time : SB.clock(t.time)) : '';
      const d = t.dueDate ? SB.dayName(t.dueDate) : '';
      return [d, time].filter(Boolean).join(', ') || 'No due date';
    },
    save: () => SB.write('studyBuddyTasks', tasks),
    put: d => {
      const have = d.id && T.get(d.id);
      if (have) { Object.assign(have, d); SB.log('Updated: ' + have.title); }
      else { tasks.unshift(Object.assign({ description: '', priority: 'medium', dueDate: '', time: '', category: 'general' }, d, { id: 'task_' + Date.now(), completed: false, completedAt: null, createdAt: new Date().toISOString() })); SB.log('Added: ' + d.title); }
      T.save();
    },
    toggle: id => { const t = T.get(id); if (!t) return null; t.completed = !t.completed; t.completedAt = t.completed ? new Date().toISOString() : null; SB.log((t.completed ? 'Completed: ' : 'Reopened: ') + t.title); T.save(); return t; },
    remove: id => { const t = T.get(id); tasks = tasks.filter(x => x !== t); if (t) SB.log('Removed: ' + t.title); T.save(); return t; },
    reload: () => { const r = SB.read('studyBuddyTasks', []); tasks = Array.isArray(r) ? r : []; },
    progress: t => {
      if (t.completed) return 100;
      const now = Date.now(), age = (now - new Date(t.createdAt)) / 864e5; let p = 0;
      if (age >= 1) p += 25; if (age >= 3) p += 25;
      p += T.rank(t) >= 3 ? 20 : T.rank(t) === 2 ? 10 : 0;
      const due = t.dueDate && !old12.test(t.dueDate) ? (SB.at(t.dueDate) - now) / 864e5 : null;
      if (due !== null) p += due <= 1 ? 30 : due <= 3 ? 15 : 0;
      return Math.min(p, 95);
    }
  };

  /* ---------- focus timer ---------- */
  const KEY = 'currentStudySession', LEN = { focus: 25 * 60000, break: 15 * 60000 };
  const blank = () => ({ isRunning: false, isPaused: false, startTime: null, elapsedTime: 0, subject: '', mode: 'free', pausedMs: 0, pausedAt: null, date: new Date().toDateString() });
  let s = Object.assign(blank(), SB.read(KEY, null));
  if (s.date !== new Date().toDateString()) { s = blank(); SB.drop(KEY); }
  const listeners = new Set();
  const tell = what => listeners.forEach(f => f(what));
  const K = SB.timer = {
    state: () => s,
    on: f => { listeners.add(f); return () => listeners.delete(f); },
    elapsed: () => s.isRunning && !s.isPaused ? Date.now() - s.startTime : s.elapsedTime,
    text: () => {
      let ms = K.elapsed(); if (LEN[s.mode]) ms = Math.max(0, LEN[s.mode] - ms) + (s.isRunning ? 999 : 0);
      const t = Math.floor(ms / 1000), z = n => String(n).padStart(2, '0');
      return z(Math.floor(t / 3600) % 100) + ':' + z(Math.floor(t / 60) % 60) + ':' + z(t % 60);
    },
    mode: m => { if (s.isRunning) return false; s = Object.assign(blank(), { subject: s.subject, mode: m }); tell('state'); return true; },
    subject: v => { s.subject = v; if (s.isRunning) SB.write(KEY, s); },
    start: () => {
      if (s.isPaused) s.pausedMs += Date.now() - s.pausedAt;
      s.isRunning = true; s.isPaused = false; s.pausedAt = null; s.date = new Date().toDateString(); s.startTime = Date.now() - s.elapsedTime;
      SB.write(KEY, s); tell('state');
    },
    pause: () => { s.elapsedTime = K.elapsed(); s.isPaused = true; s.pausedAt = Date.now(); SB.write(KEY, s); tell('state'); },
    stop: done => {
      if (s.isPaused) s.pausedMs += Date.now() - s.pausedAt;
      const ms = LEN[s.mode] ? Math.min(K.elapsed(), LEN[s.mode]) : K.elapsed(), kind = s.mode, subject = s.subject.trim() || 'General Study';
      if (kind !== 'break' && ms >= 1000) {
        const list = SB.read('studySessions', []);
        list.push({ date: new Date().toISOString(), duration: ms, subject: subject, endTime: Date.now(), pausedMs: s.pausedMs });
        SB.write('studySessions', list);
        SB.log('Study session: ' + subject + ', ' + (ms < 60000 ? Math.round(ms / 1000) + 's' : SB.span(ms)));
        SB.stats.keepStreak();
      }
      if (kind === 'break') SB.log('Break finished');
      s = Object.assign(blank(), { subject: s.subject }); SB.drop(KEY);
      SB.toast(done ? (kind === 'break' ? 'Break over. Ready when you are.' : '25 minutes done. Session saved.') : kind === 'break' ? 'Break ended' : ms >= 1000 ? 'Session saved' : 'Timer reset');
      tell('done');
    }
  };
  setInterval(() => {
    if (!s.isRunning || s.isPaused) return;
    if (LEN[s.mode] && K.elapsed() >= LEN[s.mode]) K.stop(true); else tell('tick');
  }, 250);

  /* ---------- stats, all worked out from saved data ---------- */
  SB.GOAL = { day: 4 * 36e5, week: 25 * 36e5 };
  const S = SB.stats = {
    tracked: () => { const a = SB.read('studySessions', []); return (Array.isArray(a) ? a : []).filter(x => x && x.duration && !isNaN(new Date(x.date))); },
    on: k => S.tracked().filter(x => SB.key(new Date(x.date)) === k),
    sum: l => l.reduce((n, x) => n + x.duration, 0),
    focus: l => { const a = S.sum(l), p = l.reduce((n, x) => n + (x.pausedMs || 0), 0); return a ? Math.round(a / (a + p) * 100) : null; },
    today: () => S.on(SB.key(new Date())),
    week: () => { const w = SB.weekStart(new Date()); return S.tracked().filter(x => new Date(x.date) >= w); },
    lastWeek: () => { const w = SB.weekStart(new Date()), p = SB.day(w, -7); return S.tracked().filter(x => new Date(x.date) >= p && new Date(x.date) < w); },
    days: () => { const w = SB.weekStart(new Date()); return [0, 1, 2, 3, 4, 5, 6].map(i => S.sum(S.on(SB.key(SB.day(w, i))))); },
    subjects: l => { const m = {}; l.forEach(x => { (m[x.subject || 'General Study'] = m[x.subject || 'General Study'] || []).push(x); }); return Object.keys(m).map(k => ({ name: k, ms: S.sum(m[k]), focus: S.focus(m[k]) })).sort((a, b) => b.ms - a.ms); },
    streak: () => { const k = new Set(S.tracked().map(x => SB.key(new Date(x.date)))); let d = new Date(), n = 0; if (!k.has(SB.key(d))) d = SB.day(d, -1); while (k.has(SB.key(d))) { n++; d = SB.day(d, -1); } return n; },
    keepStreak: () => { const q = SB.read('quickStatsData', {}) || {}; q.currentStreak = S.streak(); q.todayStudyTime = Math.round(S.sum(S.today()) / 1000); SB.write('quickStatsData', q); },
    done: () => tasks.filter(t => t.completed).length,
    pct: () => tasks.length ? Math.round(S.done() / tasks.length * 100) : 0,
    level: () => 1 + Math.floor(S.sum(S.tracked()) / 36e5 / 5 + S.done() / 10)
  };
})();

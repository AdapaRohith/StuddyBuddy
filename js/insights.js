/* Insights: charts from your tracked sessions. */
(function () {
  'use strict';
  const SB = window.SB, $ = SB.$, esc = SB.esc, S = SB.stats, H = 36e5;
  const D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const data = () => {
    const w = S.week();
    const l = w.length ? w : S.tracked();
    return { streak: S.streak(), focus: S.focus(l), ms: S.sum(w), days: S.days(), subj: S.subjects(l).slice(0, 6), trend: [6, 5, 4, 3, 2, 1, 0].map(n => S.focus(S.on(SB.key(SB.day(new Date(), -n))))) };
  };
  const none = '<div class="empty"><p>Save a study session and your subjects show up here.</p><a class="btn" href="#/today">Start studying</a></div>';
  SB.awards = () => {
    const t = S.tracked(), o = [];
    const long = t.filter(x => x.duration >= 5 * H).pop(); if (long) o.push(['Study Marathon', 'Studied 5 hours straight', SB.ago(long.date)]);
    const by = {}; SB.tasks.all().filter(x => x.completedAt).forEach(x => { const k = SB.key(new Date(x.completedAt)); (by[k] = by[k] || []).push(x.completedAt); });
    const big = Object.keys(by).filter(k => by[k].length >= 10).sort().pop(); if (big) o.push(['Task Master', 'Completed 10 tasks in one day', SB.dayName(big)]);
    if (S.streak() >= 7) o.push(['Study Streak', S.streak() + ' consecutive days of studying', 'Now']);
    if (S.focus(S.today()) >= 90) o.push(['Focus Champion', 'Kept a focus score above 90%', 'Today']);
    if (S.days().every((ms, i) => i > new Date().getDay() || ms >= SB.GOAL.day)) o.push(['Perfect Week', 'Met every daily goal', 'This week']);
    if (S.done() >= 50) o.push(['Knowledge Seeker', 'Completed 50 tasks', 'All time']);
    return o;
  };
  const NEXT = [['Task Master', 'Complete 10 tasks in one day'], ['Study Streak', 'Study 7 days in a row'], ['Focus Champion', 'Keep a focus score above 90%'], ['Study Marathon', 'Study 5 hours straight'], ['Perfect Week', 'Meet every daily goal'], ['Knowledge Seeker', 'Complete 50 tasks']];
  SB.views.insights = {
    title: 'Insights',
    html: () => {
      const d = data(), max = Math.max.apply(null, d.days.concat(H)), today = new Date().getDay(), top = Math.max.apply(null, d.subj.map(s => s.ms).concat(1)), sum = d.subj.reduce((n, s) => n + s.ms, 0) || 1, aw = SB.awards(), got = aw.map(a => a[0]);
      return '<section class="page insights"><header class="head"><h1>' + SB.lines('Insights') + '</h1><p>Where your study time goes</p></header><div class="strip big3"><div><b>' + SB.hours(d.ms) + '</b><span>this week, target 25h</span></div><div><b>' + d.streak + '</b><span>day streak</span></div><div><b>' + (d.focus === null ? '–' : d.focus + '%') + '</b><span>focus score</span></div></div>' +
        '<section class="box"><h2>This week</h2><div class="week grow">' + d.days.map((ms, i) => '<div class="' + (i === today ? 'cur' : '') + (i > today ? ' later' : '') + '"><b>' + SB.hours(ms) + '</b><i style="--h:' + ms / max * 100 + '%;--i:' + i + '"></i><span>' + D[i] + '</span></div>').join('') + '</div></section>' +
        '<div class="split even"><div class="grow"><h2>Subject breakdown</h2>' + d.subj.map((s, i) => '<div class="hbar"><span>' + esc(s.name) + '</span><b>' + SB.span(s.ms) + ', ' + Math.round(s.ms / sum * 100) + '%</b><i style="--w:' + s.ms / top * 100 + '%;--i:' + i + '"></i></div>').join('') + (d.subj.length ? '' : none) + '</div><div class="grow"><h2>Focus by subject</h2>' + d.subj.map((s, i) => '<div class="hbar line"><span>' + esc(s.name) + '</span><b>' + s.focus + '%</b><i style="--w:' + s.focus + '%;--i:' + i + '"></i></div>').join('') + (d.subj.length ? '' : '<div class="empty"><p>Focus is the share of a session you spent studying, not paused.</p></div>') + '</div></div>' +
        '<div class="acts left"><button class="btn solid" data-act="report">' + SB.icon('insights') + 'View detailed report</button><button class="btn" data-act="stats-export">' + SB.icon('down') + 'Export data</button><button class="btn" data-act="ins-refresh">' + SB.icon('refresh') + 'Refresh</button></div>' +
        '<section class="box"><h2>Recent achievements</h2><ul class="awards">' + aw.map(a => '<li class="got"><b>' + a[0] + '</b><span>' + a[1] + '</span><small>' + a[2] + '</small></li>').join('') + NEXT.filter(n => !got.includes(n[0])).slice(0, Math.max(0, 3 - aw.length) || (aw.length ? 0 : 3)).map(n => '<li><b>' + n[0] + '</b><span>' + n[1] + '</span><small>Not yet earned</small></li>').join('') + '</ul></section></section>';
    }
  };
  SB.act['ins-refresh'] = () => { SB.refresh(); SB.toast('Insights refreshed'); };
  SB.act.report = () => {
    const d = data(), t = d.trend, W = 700, HH = 240, x = i => 40 + i * (W - 70) / 6, y = v => 20 + (100 - v) / 60 * (HH - 60), lab = [6, 5, 4, 3, 2, 1, 0].map(n => D[SB.day(new Date(), -n).getDay()]), pts = t.map((v, i) => v === null ? null : [x(i), y(Math.max(40, v)), v, i]).filter(Boolean), avg = pts.reduce((n, p) => n + p[2], 0) / (pts.length || 1), best = pts.slice().sort((a, b) => b[2] - a[2])[0], dir = pts.length > 1 ? pts[pts.length - 1][2] - pts[0][2] : 0, sum = d.subj.reduce((n, s) => n + s.ms, 0) || 1, done = S.done(), foc = d.focus || 0;
    const g = (n, v, s) => '<div class="goalbar"><span>' + n + '</span><b>' + s + '</b><i class="bar"><i style="width:' + Math.min(100, v) + '%"></i></i></div>';
    SB.modal({ title: 'Detailed analytics report', cls: 'wide', body: '<h3>Daily focus trend</h3><svg class="trend" viewBox="0 0 ' + W + ' ' + HH + '" role="img" aria-label="Focus score for the last seven days">' + [100, 80, 60, 40].map(v => '<line x1="40" x2="' + (W - 30) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="30" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>').join('') + lab.map((l, i) => '<text x="' + x(i) + '" y="' + (HH - 8) + '" text-anchor="middle">' + l + '</text>').join('') + '<path pathLength="1" d="' + pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ') + '"/>' + pts.map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4.500"><title>' + lab[p[3]] + ': ' + p[2] + '%</title></circle>').join('') + '</svg><dl class="facts tri"><div><dt>Peak day</dt><dd>' + (best ? lab[best[3]] + ', ' + best[2] + '%' : '–') + '</dd></div><div><dt>Average</dt><dd>' + (pts.length ? avg.toFixed(1) + '%' : '–') + '</dd></div><div><dt>Trend</dt><dd>' + (pts.length < 2 ? '–' : dir > 0 ? 'Improving' : dir < 0 ? 'Slipping' : 'Steady') + '</dd></div></dl><div class="split even"><div><h3>Study time distribution</h3><dl class="facts">' + d.subj.map(s => '<div><dt>' + esc(s.name) + '</dt><dd>' + SB.span(s.ms) + ', ' + Math.round(s.ms / sum * 100) + '%</dd></div>').join('') + '</dl>' + (d.subj.length ? '' : '<p class="count">No sessions yet.</p>') + '</div><div><h3>Weekly goals progress</h3>' + g('Study 25 hours', d.ms / SB.GOAL.week * 100, SB.hours(d.ms) + ' of 25h') + g('Complete 50 tasks', done * 2, done + ' of 50') + g('Keep focus above 85%', foc / 85 * 100, foc + '%') + '</div></div>' });
  };
  SB.act['stats-export'] = () => {
    const d = data(); SB.save(new Blob([JSON.stringify({ exportDate: new Date().toISOString(), studyStreak: d.streak, focusScore: d.focus === null ? null : d.focus + '%', weeklyProgress: SB.hours(d.ms), subjects: d.subj.map(s => ({ name: s.name, focus: s.focus + '%', hoursStudied: SB.hours(s.ms) })), achievements: SB.awards().map(a => ({ title: a[0], description: a[1], date: a[2] })) }, null, 2)], { type: 'application/json' }), 'study-analytics-' + SB.key(new Date()) + '.json'); SB.toast('Study data exported');
  };
})();

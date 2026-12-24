/* Profile, achievements, settings, and the demo sign-in. */
(function () {
  'use strict';
  const SB = window.SB, $ = SB.$, esc = SB.esc, S = SB.stats, PK = 'studybuddy_profile', UK = 'studybuddy_user';
  const KEYS = ['studyBuddyTasks', 'studyBuddySessions', 'studySessions', 'studybuddy_members', 'studyBuddyGroups', 'quickStatsData', 'currentStudySession', 'selectedGroupId', 'studybuddy_notes', 'studybuddy_flashcards'];
  const base = () => ({ name: '', university: '', bio: '', avatar: '', joined: new Date().toISOString(), settings: { toasts: true, reminders: false } });
  let p, user, tab = 'overview', cat = 'all';
  const load = () => { const s = SB.read(PK, null) || {}, b = base(); p = Object.assign(b, s, { settings: Object.assign(b.settings, s.settings) }); user = SB.read(UK, null); };
  load(); const save = () => SB.write(PK, p);
  SB.profile = { get: () => p, user: () => user, reload: load };
  const ini = n => { const a = (n || '').trim().split(/\s+/).filter(Boolean); return !a.length ? 'SB' : (a.length === 1 ? a[0].slice(0, 2) : a[0][0] + a[a.length - 1][0]).toUpperCase(); };
  const face = c => '<span class="face-av ' + (c || '') + '">' + (p.avatar ? '<img src="' + esc(p.avatar) + '" alt="">' : esc(ini(p.name || (user && user.name)))) + '</span>';
  const num = () => { const past = SB.cal.all().filter(s => SB.cal.start(s) <= new Date()).reduce((n, s) => n + (+s.duration || 0) * 6e4, 0); return { groups: SB.groups.all().filter(g => SB.groups.mine(g.id)).length, files: SB.lib.files.length, done: S.done(), plan: SB.cal.all().length, streak: S.streak(), hours: (S.sum(S.tracked()) + past) / 36e5 }; };
  const ACH = [['First Contact', 'Join your first study group', 'social', 'groups', 1, 'group'], ['Community Builder', 'Be a member of 5 study groups', 'social', 'groups', 5, 'groups'], ['Resource Sharer', 'Upload 10 resources for your peers', 'social', 'files', 10, 'files'], ['Librarian', 'Build a library of 25 resources', 'social', 'files', 25, 'files'], ['Getting Started', 'Complete your first task', 'study', 'done', 1, 'task'], ['Focused', 'Complete 25 tasks', 'study', 'done', 25, 'tasks'], ['Planner', 'Schedule 10 study sessions', 'study', 'plan', 10, 'sessions'], ['Streak Master', 'Study 7 days in a row', 'study', 'streak', 7, 'days'], ['Ten Hours In', 'Log 10 hours of study time', 'milestone', 'hours', 10, 'hours'], ['Study Champion', 'Log 50 hours of study time', 'milestone', 'hours', 50, 'hours'], ['Study Legend', 'Log 200 hours of study time', 'milestone', 'hours', 200, 'hours'], ['Goal Crusher', 'Complete 100 tasks', 'milestone', 'done', 100, 'tasks']];
  const earned = n => ACH.filter(a => n[a[3]] >= a[4]).length;
  const joined = () => { const d = Math.floor((Date.now() - new Date(p.joined)) / 864e5); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 30 ? d + ' days ago' : new Date(p.joined).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }); };
  const fields = pre => '<label class="field">Display name<input name="name" maxlength="60" placeholder="Your name" value="' + esc(p.name) + '"' + (pre ? ' autofocus' : '') + '></label><label class="field">University or course<input name="university" maxlength="80" placeholder="BSc Computer Science, VIT" value="' + esc(p.university) + '"></label><label class="field">Bio<textarea name="bio" maxlength="280" rows="3" placeholder="What are you studying right now?">' + esc(p.bio) + '</textarea><small data-bio>' + p.bio.length + '/280</small></label>';
  const PAN = {
    overview: n => {
      const w = SB.weekStart(new Date()), days = [0, 1, 2, 3, 4, 5, 6].map(i => SB.cal.on(SB.key(SB.day(w, i))).reduce((a, s) => a + (+s.duration || 0), 0) * 6e4), max = Math.max.apply(null, days.concat(36e5)), up = SB.cal.range(new Date(), 60).filter(s => SB.cal.start(s) > new Date()), open = SB.tasks.sorted().filter(t => !t.completed);
      return '<div class="split even"><div><header class="sec"><h2>This week</h2><span class="count">' + SB.hours(days.reduce((a, b) => a + b, 0)) + ' scheduled</span></header><div class="week short grow">' + days.map((d, i) => '<div class="' + (i === new Date().getDay() ? 'cur' : '') + '"><b>' + SB.hours(d) + '</b><i style="--h:' + d / max * 100 + '%;--i:' + i + '"></i><span>' + 'SMTWTFS'[i] + '</span></div>').join('') + '</div></div><div><h2>Study streak</h2><p class="huge">' + n.streak + '</p><p>' + (n.streak === 0 ? 'Start a session to begin a streak' : n.streak === 1 ? 'day so far, keep it going' : 'days in a row') + '</p></div></div><div class="split even"><div><header class="sec"><h2>Upcoming sessions</h2><span class="count">' + (up.length ? up.length + ' scheduled' : '') + '</span></header>' + (up.length ? '<ul class="rows">' + up.slice(0, 4).map(s => '<li class="row"><span class="row-ic">' + SB.icon(SB.cal.icon(s.type)) + '</span><button class="row-main" data-act="ses-open" data-id="' + esc(s.id) + '" data-date="' + s.date + '"><b>' + esc(s.title) + '</b><small>' + SB.dayName(s.date) + ', ' + SB.clock(s.time) + '</small></button></li>').join('') + '</ul>' : SB.empty('Nothing scheduled.', '<a class="btn" href="#/calendar">Plan a session</a>')) + '</div><div><header class="sec"><h2>Open tasks</h2><span class="count">' + (open.length ? open.length + ' open' : '') + '</span></header>' + (open.length ? '<ul class="rows">' + open.slice(0, 5).map(t => '<li class="row"><div class="row-main"><b>' + esc(t.title) + '</b><small>' + esc(SB.tasks.when(t)) + '</small></div><span class="pill">' + esc(t.priority) + '</span></li>').join('') + '</ul>' : SB.empty(SB.tasks.all().length ? 'All caught up. Every task is done.' : 'No tasks yet.', '<a class="btn" href="#/today">Add a task</a>')) + '</div></div>';
    },
    achievements: n => '<header class="sec"><div class="seg" role="group" aria-label="Filter achievements">' + [['all', 'All'], ['study', 'Study'], ['social', 'Social'], ['milestone', 'Milestones']].map(c => '<button data-act="ach" data-c="' + c[0] + '" aria-pressed="' + (cat === c[0]) + '">' + c[1] + '</button>').join('') + '</div><span class="count">' + earned(n) + ' of ' + ACH.length + ' unlocked</span></header><ul class="awards">' + ACH.filter(a => cat === 'all' || a[2] === cat).map(a => { const v = n[a[3]], ok = v >= a[4]; return '<li class="' + (ok ? 'got' : '') + '"><b>' + a[0] + '</b><span>' + a[1] + '</span><i class="bar"><i style="width:' + Math.min(100, v / a[4] * 100) + '%"></i></i><small>' + (ok ? 'Earned' : Math.floor(v * 10) / 10 + ' / ' + a[4] + ' ' + a[5]) + '</small></li>'; }).join('') + '</ul>',
    settings: () => { const sw = (k, t, s) => '<div class="toggle"><div><b>' + t + '</b><small>' + s + '</small></div><button class="switch" role="switch" aria-checked="' + p.settings[k] + '" aria-label="' + t + '" data-act="set" data-k="' + k + '"></button></div>', row = (t, s, a, l, c) => '<div class="toggle"><div><b>' + t + '</b><small>' + s + '</small></div><button class="btn ' + (c || '') + '" data-act="' + a + '">' + l + '</button></div>'; return '<div class="split even"><div><h2>Profile details</h2><form class="form" id="setForm">' + fields() + '<button class="btn solid">Save changes</button></form></div><div><h2>Notifications</h2>' + sw('toasts', 'In-app messages', 'Short confirmations when you save or change something') + sw('reminders', 'Session reminders', 'Browser notifications before a session, while StudyBuddy is open') + '<h2 class="mt">Your data</h2>' + row('Export everything', 'Profile, tasks, sessions and groups as a JSON file', 'data-export', 'Export') + row('Clear study data', 'Removes tasks, sessions, notes and memberships. Your profile stays.', 'data-clear', 'Clear', 'danger') + row('Reset profile', 'Clears your name, photo and bio from this browser', 'data-reset', 'Reset', 'danger') + '</div></div>'; }
  };
  SB.views.profile = {
    title: 'Profile',
    html: arg => {
      if (PAN[arg]) tab = arg; const n = num(), c = (v, t, s) => '<div><b>' + v + '</b><span>' + t + '</span><small>' + s + '</small></div>';
      return '<section class="page profile"><header class="who"><button class="who-av" data-act="photo" aria-label="Change photo">' + face('xl') + '<i>' + SB.icon('camera') + '</i></button><div><h1>' + SB.lines(esc(p.name || (user && user.name) || 'Your name')) + '</h1><p>' + esc(p.university || 'Add your university') + '</p><p class="bio">' + esc(p.bio || 'Add a short bio so your study partners know what you are working on.') + '</p><small>Joined ' + joined() + ', ' + SB.plural(n.groups, 'group') + ', ' + SB.plural(earned(n), 'achievement') + '</small></div><button class="btn" data-act="p-edit">' + SB.icon('edit') + 'Edit profile</button></header><div class="four">' + c(n.groups, 'study groups', n.groups ? 'Active memberships' : 'Join a group to get started') + c(SB.hours(n.hours * 36e5), 'study hours', 'Tracked and scheduled so far') + c(n.done, 'tasks done', SB.tasks.all().length ? SB.tasks.all().length - n.done + ' still open' : 'No tasks yet') + c(n.files, 'resources', n.files ? 'Files you uploaded' : 'Upload from the Library') + '</div><div class="tabs" role="tablist">' + Object.keys(PAN).map(t => '<button role="tab" data-act="p-tab" data-t="' + t + '" aria-selected="' + (tab === t) + '">' + SB.cap(t) + '</button>').join('') + '</div><div class="panel" id="ppanel" role="tabpanel">' + PAN[tab](n) + '</div></section>';
    },
    mount: () => wire()
  };
  const wire = () => { const f = $('#setForm'); if (f) bind(f, () => { SB.refresh(); }); };
  const bind = (f, done) => { f.bio.oninput = () => { $('[data-bio]', f).textContent = f.bio.value.length + '/280'; }; f.onsubmit = e => { e.preventDefault(); ['name', 'university', 'bio'].forEach(k => { p[k] = f[k].value.trim(); }); if (save()) { account(); done(); SB.toast('Profile saved'); } }; };
  const A = SB.act;
  A['p-tab'] = el => { tab = el.dataset.t; SB.$$('[data-act=p-tab]').forEach(b => b.setAttribute('aria-selected', b === el)); const x = $('#ppanel'); x.innerHTML = PAN[tab](num()); wire(); SB.reveal(x); };
  A.ach = el => { cat = el.dataset.c; $('#ppanel').innerHTML = PAN.achievements(num()); };
  A['p-edit'] = () => { const d = SB.modal({ title: 'Edit profile', body: '<form class="form" id="pf">' + fields(true) + '</form>', foot: '<button class="btn" data-close>Cancel</button><button class="btn solid" form="pf">Save</button>' }); bind($('form', d), () => { d.shut(); SB.refresh(); }); };
  A.photo = () => SB.lib.pick('image/*', f => {
    if (!/^image\//.test(f.type)) return SB.toast('That file is not an image', 'error');
    const u = URL.createObjectURL(f), i = new Image(); i.onerror = () => SB.toast('Could not read that image', 'error');
    i.onload = () => { const c = document.createElement('canvas'), s = Math.min(i.width, i.height); c.width = c.height = 256; c.getContext('2d').drawImage(i, (i.width - s) / 2, (i.height - s) / 2, s, s, 0, 0, 256, 256); URL.revokeObjectURL(u); p.avatar = c.toDataURL('image/jpeg', .82); if (save()) { account(); SB.refresh(); SB.toast('Photo updated'); } }; i.src = u;
  });
  A.set = async el => {
    const k = el.dataset.k; let v = !p.settings[k];
    if (k === 'reminders' && v) { if (!('Notification' in window)) return SB.toast('This browser does not support notifications', 'error'); v = await Notification.requestPermission() === 'granted'; if (!v) SB.toast('Notifications are blocked in your browser settings', 'error'); }
    p.settings[k] = v; save(); el.setAttribute('aria-checked', v); if (v) SB.toast(k === 'toasts' ? 'In-app messages on' : 'Session reminders on');
  };
  A['data-export'] = () => { const o = { exportedAt: new Date().toISOString(), profile: p, data: {} }; KEYS.forEach(k => { o.data[k] = SB.read(k, null); }); SB.save(new Blob([JSON.stringify(o, null, 2)], { type: 'application/json' }), 'studybuddy-export.json'); SB.toast('Export downloaded'); };
  A['data-clear'] = async () => { if (!await SB.confirm({ title: 'Clear study data', text: 'Delete all tasks, sessions, notes and group memberships? Your profile and uploaded files are kept. This cannot be undone.', yes: 'Clear data' })) return; KEYS.forEach(SB.drop); SB.write('studyBuddyTasks', []); SB.write('studyBuddySessions', []); SB.write('studybuddy_members', {}); location.reload(); };
  A['data-reset'] = async () => { if (!await SB.confirm({ title: 'Reset profile', text: 'Clear your name, photo and bio from this browser?', yes: 'Reset profile' })) return; SB.drop(PK); load(); account(); SB.refresh(); SB.toast('Profile reset'); };

  /* ---------- account ---------- */
  function account() {
    $('#account').innerHTML = user ? '<button class="acct" data-act="acct" aria-haspopup="menu">' + face() + '<span>' + esc(p.name || user.name) + '</span></button>' : '<button class="btn ghost" data-act="login">Sign in</button><button class="btn solid" data-act="signup">Get started</button>';
  }
  SB.account = account;
  A.acct = el => SB.menu(el, '<a href="#/profile/overview">' + SB.icon('profile') + 'My profile</a><a href="#/profile/settings">' + SB.icon('edit') + 'Settings</a><a href="#/profile/settings">' + SB.icon('bell') + 'Notifications</a><hr><button data-act="logout">' + SB.icon('leave') + 'Log out</button>');
  SB.menu = (el, html) => {
    const o = $('.menu'); if (o) return o.remove();
    const m = document.createElement('div'); m.className = 'menu'; m.innerHTML = html; document.body.append(m);
    const r = el.getBoundingClientRect(); m.style.top = r.bottom + 6 + 'px'; m.style.left = Math.max(12, r.right - m.offsetWidth) + 'px'; m.firstChild.focus();
    const shut = e => {
      if (e.type === 'keydown' && e.key !== 'Escape') return;
      if (e.type === 'pointerdown' && (el.contains(e.target) || m.contains(e.target))) return;
      setTimeout(() => m.remove(), 0); ['pointerdown', 'keydown', 'click'].forEach(t => removeEventListener(t, shut, true));
    };
    setTimeout(() => ['pointerdown', 'keydown', 'click'].forEach(t => addEventListener(t, shut, true)));
  };
  A.logout = () => { user = null; SB.drop(UK); account(); SB.refresh(); SB.toast('Logged out'); };
  const pw = (n, l, a) => '<label class="field">' + l + '<span class="pw"><input type="password" name="' + n + '" required minlength="6" autocomplete="' + a + '"><button type="button" class="btn-ic" data-eye aria-label="Show password">' + SB.icon('eye') + '</button></span></label>';
  function auth(up) {
    const d = SB.modal({ title: up ? 'Join StudyBuddy' : 'Welcome back', cls: up ? '' : 'small', body: '<form class="form" id="auth">' + (up ? '<div class="two"><label class="field">First name<input name="first" required autofocus autocomplete="given-name"></label><label class="field">Last name<input name="last" required autocomplete="family-name"></label></div>' : '') + '<label class="field">Email<input type="email" name="email" required autocomplete="email"' + (up ? '' : ' autofocus') + '></label>' + pw('password', 'Password', up ? 'new-password' : 'current-password') + (up ? '<div class="strength"><i class="bar"><i style="width:0"></i></i><small>At least 6 characters</small></div>' + pw('confirm', 'Confirm password', 'new-password') + '<label class="field">Field of study<select name="field" required>' + SB.opts([['', 'Select your field'], 'Engineering', 'Medicine', 'Computer Science', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Other']) + '</select></label><label class="check"><input type="checkbox" required>I agree to the Terms of Service and Privacy Policy</label>' : '<div class="acts between"><label class="check"><input type="checkbox" name="remember" checked>Remember me</label><button type="button" class="linkish" data-forgot>Forgot password?</button></div>') + '<p class="count">Demo sign-in: there is no server yet, so any details work and your password is not saved.</p><button class="btn solid full">' + (up ? 'Create account' : 'Sign in') + '</button><p class="swap">' + (up ? 'Already have an account?' : "Don't have an account?") + ' <button type="button" class="linkish" data-swap>' + (up ? 'Sign in' : 'Sign up') + '</button></p></form>' }), f = $('form', d);
    SB.$$('[data-eye]', d).forEach(b => { b.onclick = () => { const i = b.previousElementSibling, s = i.type === 'password'; i.type = s ? 'text' : 'password'; b.setAttribute('aria-label', s ? 'Hide password' : 'Show password'); }; });
    $('[data-swap]', d).onclick = () => { d.shut(); auth(!up); };
    const fg = $('[data-forgot]', d); if (fg) fg.onclick = () => SB.toast('Demo sign-in: any password works');
    if (up) f.password.oninput = () => { const v = f.password.value, s = (v.length >= 6) + (v.length >= 10) + (/[A-Z]/.test(v) && /[a-z]/.test(v)) + /\d/.test(v) + /[^\w]/.test(v); $('.strength .bar i', d).style.width = s * 20 + '%'; $('.strength small', d).textContent = v.length < 6 ? 'At least 6 characters' : ['Weak', 'Weak', 'Fair', 'Good', 'Strong', 'Very strong'][s]; };
    f.onsubmit = e => {
      e.preventDefault(); const v = Object.fromEntries(new FormData(f)); if (up && v.password !== v.confirm) { SB.toast('Passwords do not match', 'error'); return f.confirm.focus(); }
      user = { name: up ? (v.first + ' ' + v.last).trim() : p.name || v.email.split('@')[0], email: v.email }; if (up || v.remember) SB.write(UK, user);
      if (up) { p.name = user.name; if (!p.university) p.university = v.field; save(); }
      d.shut(); account(); SB.refresh(); SB.toast(up ? 'Account created. Welcome to StudyBuddy.' : 'Signed in');
    };
  }
  A.login = () => auth(false); A.signup = () => auth(true);
  SB.KEYS = KEYS;
})();

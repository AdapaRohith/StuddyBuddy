/* Study groups: an index on the left, the open room on the right. */
(function () {
  'use strict';
  const SB = window.SB, $ = SB.$, esc = SB.esc, icon = SB.icon;
  const SUBJECTS = ['Mathematics', 'Computer Science', 'Physics', 'Chemistry', 'Biology', 'Engineering', 'Medical', 'Business', 'Languages', 'Arts & Humanities', 'Other'];
  const FACES = ['📚', '🎓', '📖', '✏️', '🔬', '🧮', '💻', '⚗️', '🧪', '📐', '📊', '🎯', '🏆', '⭐', '🌟', '💡', '🧠', '📝', '📋', '🗂️'];
  let list, member, filter = 'all', query = '', open = null, tab = 'members';
  const load = () => {
    list = SB.read('studyBuddyGroups', null) || [];
    member = SB.read('studybuddy_members', null) || {};
  };
  load();
  const save = () => { SB.write('studyBuddyGroups', list); SB.write('studybuddy_members', member); };
  const by = id => list.find(g => g.id === id), mine = id => !!member[id], admin = g => g.currentUserRole === 'Admin' && mine(g.id);
  const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const url = g => location.href.split('#')[0] + '#/groups/' + g.id;
  SB.groups = { all: () => list, mine: mine, reload: load };

  const shown = () => list.filter(g => (filter === 'all' || (filter === 'mine' ? mine(g.id) : g.type === filter)) && (g.name + ' ' + g.description + ' ' + g.subject + ' ' + (g.tags || []).join(' ')).toLowerCase().includes(query.toLowerCase()));
  const index = () => shown().map(g => '<li class="g' + (open === g.id ? ' cur' : '') + '"><button class="g-main" data-act="g-open" data-id="' + esc(g.id) + '"><span class="ava">' + esc(g.avatar) + '</span><span class="g-txt"><b>' + esc(g.name) + '</b><small>' + SB.plural(g.memberCount, 'member') + ', ' + esc(g.subject) + (g.type === 'private' ? ' ' + icon('lock') + 'Private' : '') + '</small><span class="g-desc">' + esc(g.description) + '</span><small>Active ' + esc(g.lastActivity) + (g.newMessages ? ', ' + g.newMessages + ' new messages' : '') + '</small></span></button><div class="g-side"><button class="btn" data-act="' + (mine(g.id) ? 'g-open' : 'g-join') + '" data-id="' + esc(g.id) + '">' + (mine(g.id) ? 'View' : g.type === 'private' ? 'Request to join' : 'Join') + '</button><button class="btn-ic" data-act="g-menu" data-id="' + esc(g.id) + '" aria-label="Options for ' + esc(g.name) + '" aria-haspopup="menu">' + icon('more') + '</button></div></li>').join('') || '<li>' + (list.length ? SB.empty('No groups match. Try another word or filter.') : SB.empty('No groups yet. Create one to share files, notes and plans.', '<button class="btn" data-act="g-new">Create your first group</button>')) + '</li>';

  const TYPE = { pdf: 'doc', doc: 'doc', video: 'video', code: 'code', excel: 'insights', zip: 'library' };
  const panels = {
    members: g => '<ul class="rows">' + g.members.map(m => '<li class="row"><span class="ava txt">' + esc(m.avatar) + '</span><div class="row-main"><b>' + esc(m.name) + '</b><small>' + esc(m.role) + '</small></div><span class="state ' + esc(m.status) + '">' + esc(SB.cap(m.status)) + '</span>' + (admin(g) && m.role !== 'Admin' && m.name !== 'You' ? '<button class="btn-ic" data-act="m-remove" data-id="' + esc(m.id) + '" aria-label="Remove ' + esc(m.name) + '">' + icon('x') + '</button>' : '') + '</li>').join('') + '</ul>',
    resources: g => {
      const offd = g.adminSettings && !g.adminSettings.resourceSharing;
      return '<header class="sec"><h3>Shared resources</h3>' + (mine(g.id) && !offd ? '<button class="btn" data-act="r-add">' + icon('plus') + 'Add resource</button>' : '') + '</header>' + (offd ? '<p class="warn">Resource downloads are turned off by the admin.</p>' : '') +
        (g.resources.length ? '<ul class="rows">' + g.resources.map(r => '<li class="row"><span class="row-ic">' + icon(TYPE[r.type]) + '</span><div class="row-main"><b>' + esc(r.name) + '</b><small>' + esc(r.size) + ', ' + esc(r.uploadedBy) + ', ' + esc(r.uploadDate) + '</small><small>' + esc(r.description) + '</small></div><button class="btn-ic" data-act="r-view" data-id="' + esc(r.id) + '" aria-label="Preview ' + esc(r.name) + '">' + icon('eye') + '</button><button class="btn-ic" data-act="r-get" data-id="' + esc(r.id) + '"' + (offd ? ' disabled' : '') + ' aria-label="Download ' + esc(r.name) + '">' + icon('down') + '</button></li>').join('') + '</ul>' : SB.empty('Nothing shared yet.'));
    },
    messages: g => '<div class="msgs" id="msgs">' + g.messages.map(m => '<div class="msg' + (m.isOwn ? ' own' : '') + '"><small>' + esc(m.sender) + ', ' + esc(m.time) + '</small><p>' + esc(m.content) + '</p></div>').join('') + '</div>' +
      (g.adminSettings && !g.adminSettings.messageSharing ? '<p class="warn">Messages are turned off by the admin.</p>' : mine(g.id) ? '<form class="say" id="say"><input name="m" maxlength="500" autocomplete="off" placeholder="Write a message" aria-label="Message"><button class="btn-ic solid" aria-label="Send">' + icon('send') + '</button></form>' : '<div class="warn row"><span class="row-main">Join this group to send messages.</span><button class="btn" data-act="g-join" data-id="' + esc(g.id) + '">' + (g.type === 'private' ? 'Request access' : 'Join group') + '</button></div>'),
    admin: g => { const a = g.adminSettings, sw = (k, t, s) => '<div class="toggle"><div><b>' + t + '</b><small>' + s + '</small></div><button class="switch" role="switch" aria-checked="' + !!a[k] + '" aria-label="' + t + '" data-act="a-set" data-k="' + k + '" data-id="' + esc(g.id) + '"></button></div>'; return sw('messageSharing', 'Message sharing', 'Members can send messages in this group') + sw('resourceSharing', 'Resource sharing', 'Members can upload and download resources') + '<div class="toggle"><div><b>Delete group</b><small>Removes all messages, resources and members</small></div><button class="btn danger" data-act="g-delete" data-id="' + esc(g.id) + '">Delete group</button></div>'; }
  };
  const room = () => {
    const g = by(open); if (!g) return '<div class="room-none"><p>' + (list.length ? 'Pick a group to step inside.' : 'Your group opens here.') + '</p></div>';
    if (tab === 'admin' && !admin(g)) tab = 'members';
    return '<button class="btn back" data-act="g-close">' + icon('left') + 'All groups</button><header class="room-top"><span class="ava big">' + esc(g.avatar) + '</span><div><h2>' + esc(g.name) + '</h2><small>' + SB.plural(g.memberCount, 'member') + ', ' + esc(g.subject) + ', ' + g.type + (g.studyLevel ? ', ' + esc(g.studyLevel.replace('-', ' ')) : '') + '</small></div></header><p class="lede">' + esc(g.description) + '</p>' + (g.tags && g.tags.length ? '<p class="tags">' + g.tags.map(t => '<i>' + esc(t) + '</i>').join('') + '</p>' : '') +
      '<div class="acts left">' + (mine(g.id) ? '<button class="btn" data-act="call" data-k="video">' + icon('video') + 'Video call</button><button class="btn" data-act="call" data-k="audio">' + icon('phone') + 'Audio call</button>' : '<button class="btn solid" data-act="g-join" data-id="' + esc(g.id) + '">' + icon('plus') + 'Join group</button>') + '<button class="btn-ic" data-act="g-menu" data-id="' + esc(g.id) + '" aria-label="Group options" aria-haspopup="menu">' + icon('more') + '</button></div>' +
      '<div class="tabs" role="tablist">' + ['members', 'resources', 'messages'].concat(admin(g) ? ['admin'] : []).map(t => '<button role="tab" data-act="g-tab" data-t="' + t + '" aria-selected="' + (tab === t) + '">' + SB.cap(t) + '</button>').join('') + '</div><div class="panel" role="tabpanel">' + panels[tab](g) + '</div>';
  };
  const wire = () => {
    const m = $('#msgs'), f = $('#say'); if (m) m.scrollTop = m.scrollHeight;
    if (f) f.onsubmit = e => { e.preventDefault(); const v = f.m.value.trim(); if (!v) return SB.toast('Write a message first', 'error'); send(by(open), v); };
  };
  const paint = part => {
    const r = $('#view .groups'); if (!r) return;
    if (part !== 'room') { $('#gindex').innerHTML = index(); $('#gstats').innerHTML = nums(); }
    if (part !== 'index') { $('#room').innerHTML = room(); wire(); }
    r.classList.toggle('inroom', !!open);
  };
  function send(g, text) {
    g.messages.push({ id: Date.now(), sender: 'You', content: text, time: now(), isOwn: true }); g.lastActivity = 'just now'; save(); paint('room'); $('#say input').focus();
  }
  const nums = () => '<div><b>' + list.length + '</b><span>groups</span></div><div><b>' + list.filter(g => mine(g.id)).length + '</b><span>joined</span></div><div><b>' + list.reduce((n, g) => n + (mine(g.id) ? g.newMessages : 0), 0) + '</b><span>new messages</span></div><div><b>' + SB.hours(SB.stats.sum(SB.stats.week())) + '</b><span>studied this week</span></div>';
  const recent = () => { return SB.feed().filter(u => /group/i.test(u.text)).slice(0, 5).map(u => [u.text, SB.ago(u.at)]); };

  SB.views.groups = {
    title: 'Groups',
    html: arg => {
      if (arg && by(arg)) { const g = by(arg); if (mine(arg) || g.type === 'public') { if (open !== arg) tab = 'members'; open = arg; if (mine(arg) && g.newMessages) { g.newMessages = 0; save(); } } else { open = null; setTimeout(() => ask(g), 500); } } else open = null;
      return '<section class="page groups' + (open ? ' inroom' : '') + '"><header class="head"><h1>' + SB.lines('Groups') + '</h1><p>Join a study group, share files and talk things through</p></header><div class="strip" id="gstats">' + nums() + '</div><div class="gwrap"><div class="glist"><div class="gtools"><label class="find">' + icon('search') + '<input id="gsearch" type="search" placeholder="Search groups" aria-label="Search groups" value="' + esc(query) + '"></label><button class="btn solid" data-act="g-new">' + icon('plus') + 'Create group</button></div><div class="seg" role="group" aria-label="Filter groups">' + [['all', 'All'], ['mine', 'Mine'], ['public', 'Public'], ['private', 'Private']].map(f => '<button data-act="g-filter" data-f="' + f[0] + '" aria-pressed="' + (filter === f[0]) + '">' + f[1] + '</button>').join('') + '</div><ul class="gindex" id="gindex">' + index() + '</ul><section class="box"><h2>Recent activity</h2><ul class="feed">' + (recent().map(r => '<li><span>' + esc(r[0]) + '</span><small>' + esc(r[1]) + '</small></li>').join('') || '<li><span>Nothing yet.</span></li>') + '</ul></section></div><aside class="room" id="room">' + room() + '</aside></div></section>';
    },
    mount: root => { $('#gsearch', root).oninput = e => { query = e.target.value; $('#gindex').innerHTML = index(); }; wire(); if (open && innerWidth < 1000) window.scrollTo(0, 0); }
  };

  /* ---------- joining ---------- */
  function join(g) {
    if (mine(g.id)) return;
    member[g.id] = true; g.memberCount++; if (!g.members.some(m => m.name === 'You')) g.members.push({ id: 'you', name: 'You', role: 'Member', avatar: 'ME', status: 'online' });
    save(); SB.log('Joined group ' + g.name); SB.toast('Welcome to ' + g.name); tab = 'messages'; open = g.id;
    if (location.hash === '#/groups/' + g.id) paint(); else location.hash = '#/groups/' + g.id;
  }
  function ask(g) {
    const d = SB.modal({ title: 'Private group', cls: 'small', body: '<form class="form" id="codeForm"><p class="lede">Enter the access code for ' + esc(g.name) + '.</p><label class="field">Access code<input type="password" name="c" required maxlength="20" autofocus autocomplete="off"></label><p class="err" role="alert"></p>' + '</form>', foot: '<button class="btn" data-close>Cancel</button><button class="btn solid" form="codeForm">Open group</button>' });
    $('form', d).onsubmit = e => { e.preventDefault(); if (e.target.c.value === g.accessCode) { d.shut(); join(g); } else { $('.err', d).textContent = "That code doesn't match. Check it and try again."; e.target.c.select(); if (!SB.calm.matches) $('.modal-in', d).animate([0, -8, 8, -5, 5, 0].map(x => ({ transform: 'translateX(' + x + 'px)' })), 320); } };
  }
  const A = SB.act;
  A['g-open'] = el => { const g = by(el.dataset.id); if (!mine(g.id) && g.type === 'private') return ask(g); if (open === g.id) return $('#room').scrollIntoView({ block: 'nearest' }); location.hash = '#/groups/' + g.id; };
  A['g-close'] = () => { location.hash = '#/groups'; };
  A['g-join'] = el => { const g = by(el.dataset.id); g.type === 'private' ? ask(g) : join(g); };
  A['g-tab'] = el => { tab = el.dataset.t; paint('room'); const t = $('#room [aria-selected=true]'); if (t) t.focus({ preventScroll: true }); };
  A['g-filter'] = el => { filter = el.dataset.f; SB.$$('[data-act=g-filter]').forEach(b => b.setAttribute('aria-pressed', b === el)); $('#gindex').innerHTML = index(); };

  /* ---------- options menu ---------- */
  A['g-menu'] = el => {
    const old = $('.menu'); if (old) { const same = old.dataset.id === el.dataset.id; old.remove(); if (same) return; }
    const g = by(el.dataset.id), m = document.createElement('div'), it = (a, i, t, c, k) => '<button role="menuitem" class="' + (c || '') + '" data-act="' + a + '" data-id="' + esc(g.id) + '"' + (k ? ' data-k="' + k + '"' : '') + '>' + icon(i) + t + '</button>';
    m.className = 'menu'; m.dataset.id = g.id; m.setAttribute('role', 'menu');
    m.innerHTML = it('g-share', 'share', 'Share group') + it('g-copy', 'link', 'Copy link') + (g.type === 'public' ? it('g-cal', 'calendar', 'Add to calendar') : '') + it('g-report', 'flag', 'Report group') + (admin(g) ? '<hr>' + it('a-set', 'send', (g.adminSettings.messageSharing ? 'Turn off' : 'Turn on') + ' messages', '', 'messageSharing') + it('a-set', 'library', (g.adminSettings.resourceSharing ? 'Turn off' : 'Turn on') + ' resources', '', 'resourceSharing') + it('g-delete', 'trash', 'Delete group', 'bad') : '') + (mine(g.id) ? '<hr>' + it('g-leave', 'leave', 'Leave group') : '');
    document.body.append(m);
    const r = el.getBoundingClientRect(), h = m.offsetHeight, w = m.offsetWidth;
    m.style.left = Math.max(12, Math.min(r.right - w, innerWidth - w - 12)) + 'px'; m.style.top = Math.max(12, r.bottom + h + 14 > innerHeight ? r.top - h - 6 : r.bottom + 6) + 'px';
    m.firstChild.focus();
    const shut = e => { if (e.type === 'keydown') { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const b = SB.$$('button', m), i = b.indexOf(document.activeElement); return b[(i + (e.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length].focus(); } if (e.key !== 'Escape' && e.key !== 'Tab') return; el.focus(); } else if (e.type === 'pointerdown' && (m.contains(e.target) || el.contains(e.target))) return; m.remove(); ['pointerdown', 'keydown', 'scroll'].forEach(t => removeEventListener(t, shut, true)); };
    ['pointerdown', 'keydown', 'scroll'].forEach(t => addEventListener(t, shut, true));
  };
  A['g-share'] = el => { const g = by(el.dataset.id), text = 'Join me in the ' + g.name + ' study group!'; if (navigator.share) navigator.share({ title: g.name, text: text, url: url(g) }).catch(e => { if (e.name !== 'AbortError') SB.copy(text + ' ' + url(g)); }); else SB.copy(text + ' ' + url(g)); };
  A['g-copy'] = el => SB.copy(url(by(el.dataset.id)));
  A['g-cal'] = el => { const g = by(el.dataset.id); SB.cal.form({ type: 'meeting', title: g.name, group: g.name, subject: g.subject.toLowerCase().replace(' ', '-') }); };
  A['g-leave'] = async el => { const g = by(el.dataset.id); if (!await SB.confirm({ title: 'Leave group', text: 'Leave ' + g.name + '? You will lose access to its messages and resources.', yes: 'Leave group' })) return; delete member[g.id]; g.memberCount = Math.max(0, g.memberCount - 1); g.members = g.members.filter(m => m.name !== 'You'); save(); SB.log('Left group ' + g.name); SB.toast('You left ' + g.name); if (open === g.id) location.hash = '#/groups'; else paint(); };
  A['g-report'] = el => {
    const g = by(el.dataset.id), d = SB.modal({ title: 'Report group', cls: 'small', body: '<form class="form" id="rep"><p class="lede">Why are you reporting ' + esc(g.name) + '?</p><label class="field">Reason<select name="r" required>' + SB.opts([['', 'Select a reason'], ['inappropriate', 'Inappropriate content'], ['spam', 'Spam or fake group'], ['harassment', 'Harassment or abuse'], ['copyright', 'Copyright violation'], ['other', 'Other']]) + '</select></label></form>', foot: '<button class="btn" data-close>Cancel</button><button class="btn solid" form="rep">Submit report</button>' });
    $('form', d).onsubmit = e => { e.preventDefault(); d.shut(); SB.toast('Report noted (demo, nothing is sent)'); };
  };
  A['a-set'] = el => { const g = by(el.dataset.id), k = el.dataset.k; g.adminSettings[k] = !g.adminSettings[k]; save(); paint(); SB.toast((k === 'messageSharing' ? 'Messages ' : 'Resources ') + (g.adminSettings[k] ? 'on' : 'off') + ' for ' + g.name); };
  A['g-delete'] = async el => { const g = by(el.dataset.id); if (!await SB.confirm({ title: 'Delete group', text: 'Delete ' + g.name + '? All messages, resources and members will be permanently lost.', yes: 'Delete group', type: 'DELETE' })) return; list = list.filter(x => x !== g); delete member[g.id]; save(); SB.log('Deleted group ' + g.name); SB.toast(g.name + ' deleted'); if (open === g.id) location.hash = '#/groups'; else paint(); };
  A['m-remove'] = async el => { const g = by(open), m = g.members.find(x => String(x.id) === el.dataset.id); if (!await SB.confirm({ title: 'Remove member', text: 'Remove ' + m.name + ' from ' + g.name + '? They will need to rejoin to take part again.', yes: 'Remove member' })) return; g.members = g.members.filter(x => x !== m); g.memberCount--; save(); paint(); SB.toast(m.name + ' removed'); };

  /* ---------- group files ---------- */
  A['r-add'] = () => { const g = by(open); SB.lib.pick('', f => SB.lib.add(f, { description: 'Shared in ' + g.name }).then(r => { const t = { documents: 'pdf', code: 'code', videos: 'video' }[r.category]; g.resources.unshift({ id: r.id, name: f.name, type: t, size: SB.size(f.size), uploadedBy: 'You', uploadDate: SB.key(new Date()), description: 'Shared from your device' }); save(); paint('room'); SB.toast('Shared ' + f.name + ' with the group'); }, () => SB.toast('Upload failed', 'error'))); };
  const res = id => by(open).resources.find(r => String(r.id) === id);
  const getRes = r => { if (String(r.id).startsWith('resource_')) { if (SB.lib.files.some(f => f.id === r.id)) SB.lib.get(r.id); else SB.toast('That file was deleted from the library', 'error'); } else SB.toast('That file is no longer available', 'error'); };
  A['r-get'] = el => getRes(res(el.dataset.id));
  A['r-view'] = async el => {
    const r = res(el.dataset.id), f = SB.lib.files.find(x => x.id === r.id); let body = 'That file is no longer in this browser.';
    if (f) body = f.category === 'code' || /\.txt$/i.test(f.originalName) ? (await f.fileBlob.text()).slice(0, 6000) : f.originalName + '\n' + SB.size(f.size) + '\n\nDownload the file to open it.';
    const blocked = by(open).adminSettings && !by(open).adminSettings.resourceSharing;
    const d = SB.modal({ title: r.name, body: '<pre class="preview">' + esc(body) + '</pre>', foot: '<button class="btn solid" data-go' + (blocked ? ' disabled' : '') + '>' + icon('down') + 'Download</button>' }); $('[data-go]', d).onclick = () => getRes(r);
  };

  /* ---------- calls (simulated, as in the original) ---------- */
  A.call = el => {
    const v = el.dataset.k === 'video', g = by(open); let t0 = 0, iv, to;
    const b = (k, i, l) => '<button class="callbtn" data-b="' + k + '" aria-pressed="false" aria-label="' + l + '">' + icon(i) + '</button>';
    const d = SB.modal({ title: v ? 'Video call' : 'Audio call', cls: v ? 'wide' : 'small', body: '<div class="call"><div class="rings"><i></i><i></i><i></i><span class="ava big">' + esc(g.avatar) + '</span></div><b>' + esc(g.name) + '</b><p data-s aria-live="polite">Connecting</p><small>Call simulation, no one is really on the line</small><div class="callbar">' + b('mic', 'mic', 'Mute microphone') + (v ? b('cam', 'video', 'Turn camera off') + b('scr', 'screen', 'Share screen') : b('spk', 'speaker', 'Turn speaker off')) + '<button class="callbtn end" data-close aria-label="End call">' + icon('phone') + '</button></div></div>', onClose: () => { clearInterval(iv); clearTimeout(to); SB.toast((v ? 'Video' : 'Audio') + ' call ended'); } });
    const say = { mic: ['Microphone unmuted', 'Microphone muted'], cam: ['Camera on', 'Camera off'], scr: ['Screen sharing stopped', 'Screen sharing started'], spk: ['Speaker on', 'Speaker off'] };
    SB.$$('[data-b]', d).forEach(x => { x.onclick = () => { const on = x.getAttribute('aria-pressed') !== 'true'; x.setAttribute('aria-pressed', on); SB.toast(say[x.dataset.b][+on]); }; });
    to = setTimeout(() => { const s = $('[data-s]', d); d.classList.add('live'); s.removeAttribute('aria-live'); const z = n => String(n).padStart(2, '0'), f = () => { s.textContent = 'Connected ' + z(t0 / 60 | 0) + ':' + z(t0 % 60); t0++; }; f(); iv = setInterval(f, 1000); }, 2000);
  };

  /* ---------- create ---------- */
  A['g-new'] = () => {
    let tags = [], face = FACES[0];
    const chk = (n, t) => '<label class="check"><input type="checkbox" name="' + n + '" checked>' + t + '</label>';
    const d = SB.modal({
      title: 'Create a study group',
      body: '<form class="form" id="newG" novalidate><div class="facepick"><span class="ava big" id="face">' + face + '</span><div class="faces" role="group" aria-label="Group icon">' + FACES.map(f => '<button type="button" data-face="' + f + '" aria-pressed="' + (f === face) + '">' + f + '</button>').join('') + '</div></div><label class="field">Group name<input name="name" maxlength="50" autofocus placeholder="Advanced Mathematics Study Circle"><small data-n="50">0/50</small></label><div class="two"><label class="field">Subject<select name="subject">' + SB.opts([['', 'Select a subject']].concat(SUBJECTS.map(s => [s, s]))) + '</select></label><label class="field">Study level<select name="studyLevel">' + SB.opts([['', 'Any level'], ['high-school', 'High school'], ['undergraduate', 'Undergraduate'], ['graduate', 'Graduate'], ['professional', 'Professional'], ['mixed', 'Mixed levels']]) + '</select></label></div><label class="field">Description<textarea name="description" maxlength="200" rows="3" placeholder="What the group is about, goals, meeting times"></textarea><small data-n="200">0/200</small></label><fieldset class="two radios"><legend class="sr">Group type</legend><label class="pick"><input type="radio" name="type" value="public" checked><b>Public</b><span>Anyone can find and join</span></label><label class="pick"><input type="radio" name="type" value="private"><b>Private</b><span>Needs an access code</span></label></fieldset><label class="field" id="codeRow" hidden>Access code<input name="accessCode" maxlength="20" autocomplete="off" placeholder="At least 3 characters"></label><label class="field">Member limit<select name="memberLimit">' + SB.opts([['50', '50 members'], ['100', '100 members'], ['250', '250 members'], ['500', '500 members'], ['unlimited', 'Unlimited']], '100') + '</select></label><div class="checks">' + chk('files', 'File sharing') + chk('events', 'Study events') + chk('talk', 'Group discussions') + '</div><label class="field">Topics <em>press Enter to add, up to 10</em><input id="tagIn" placeholder="calculus"></label><p class="tags" id="tagBox"></p></form>',
      foot: '<button class="btn" data-close>Cancel</button><button class="btn solid" form="newG">Create group</button>'
    }), f = $('form', d);
    f.onclick = e => { const b = e.target.closest('[data-face]'), x = e.target.closest('[data-tag]'); if (b) { face = b.dataset.face; $('#face', d).textContent = face; SB.$$('[data-face]', d).forEach(q => q.setAttribute('aria-pressed', q === b)); } if (x) { tags = tags.filter(t => t !== x.dataset.tag); drawTags(); } };
    f.oninput = e => { const s = e.target.parentElement.querySelector('[data-n]'); if (s) s.textContent = e.target.value.length + '/' + s.dataset.n; $('#codeRow', d).hidden = f.type.value !== 'private'; };
    const drawTags = () => { $('#tagBox', d).innerHTML = tags.map(t => '<button type="button" data-tag="' + esc(t) + '" aria-label="Remove ' + esc(t) + '">' + esc(t) + icon('x') + '</button>').join(''); };
    $('#tagIn', d).onkeydown = e => { if (e.key !== 'Enter') return; e.preventDefault(); const t = e.target.value.trim().toLowerCase(); if (t && !tags.includes(t) && tags.length < 10) { tags.push(t); drawTags(); } e.target.value = ''; };
    f.onsubmit = e => {
      e.preventDefault(); const v = Object.fromEntries(new FormData(f)), no = (n, m) => { SB.toast(m, 'error'); f[n].focus(); };
      if (!v.name.trim()) return no('name', 'Give the group a name'); if (!v.subject) return no('subject', 'Pick a subject'); if (!v.description.trim()) return no('description', 'Add a short description');
      if (v.type === 'private' && v.accessCode.trim().length < 3) return no('accessCode', 'Access code needs at least 3 characters');
      const g = { id: 'group_' + Date.now(), name: v.name.trim(), description: v.description.trim(), subject: v.subject, memberCount: 1, type: v.type, avatar: face, lastActivity: 'just now', newMessages: 0, accessCode: v.type === 'private' ? v.accessCode.trim() : undefined, memberLimit: v.memberLimit, studyLevel: v.studyLevel, features: { files: !!v.files, events: !!v.events, discussions: !!v.talk }, tags: tags, members: [{ id: 1, name: 'You', role: 'Admin', avatar: 'ME', status: 'online' }], resources: [], messages: [{ id: 1, sender: 'StudyBuddy', content: 'Welcome to ' + v.name.trim() + '. You are the admin of this group.', time: now(), isOwn: false }], adminSettings: { messageSharing: !!v.talk, resourceSharing: !!v.files }, currentUserRole: 'Admin' };
      list.unshift(g); member[g.id] = true; save(); SB.log('Created group ' + g.name); d.shut(); SB.toast(g.name + ' created'); location.hash = '#/groups/' + g.id;
    };
  };
})();

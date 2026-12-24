/* Resources: uploads live in IndexedDB, same database as the original app. */
(function () {
  'use strict';
  const SB = window.SB, $ = SB.$, esc = SB.esc;
  const CATS = {
    documents: { name: 'Documents', icon: 'doc', ext: ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.txt'], say: 'PDFs, Word docs, presentations' },
    code: { name: 'Code files', icon: 'code', ext: ['.py', '.js', '.html', '.css', '.java', '.cpp', '.c', '.ipynb', '.json', '.ts'], say: 'Programs, scripts, notebooks' },
    videos: { name: 'Video lectures', icon: 'video', ext: ['.mp4', '.avi', '.mkv', '.mov', '.wmv', '.webm'], say: 'Recorded lectures, tutorials' }
  };
  const ext = n => '.' + n.split('.').pop().toLowerCase();
  const catOf = n => Object.keys(CATS).find(c => CATS[c].ext.includes(ext(n)));
  const store = (mode, fn) => new Promise((ok, no) => {
    const r = indexedDB.open('StudyBuddyResourcesDB', 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('resources')) r.result.createObjectStore('resources', { keyPath: 'id' }); };
    r.onerror = () => no(r.error);
    r.onsuccess = () => { const db = r.result, tx = db.transaction('resources', mode), q = fn(tx.objectStore('resources')); tx.oncomplete = () => { db.close(); ok(q.result); }; tx.onerror = () => { db.close(); no(tx.error); }; };
  });
  const L = SB.lib = {
    CATS: CATS, files: [],
    load: () => store('readonly', s => s.getAll()).then(a => { L.files = a.sort((x, y) => new Date(y.createdAt) - new Date(x.createdAt)); return L.files; }).catch(() => (L.files = [])),
    add: (file, d) => {
      const r = Object.assign({ id: 'resource_' + Date.now(), title: file.name, originalName: file.name, description: '', tags: '', size: file.size, category: catOf(file.name) || 'documents', fileBlob: file, createdAt: new Date().toISOString() }, d);
      return store('readwrite', s => s.put(r)).then(() => L.load()).then(() => { SB.log('Uploaded: ' + r.title); return r; });
    },
    pick: (accept, fn) => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept || ''; i.onchange = () => i.files[0] && fn(i.files[0]); i.click(); },
    items: () => L.files.map(r => ({ id: r.id, name: r.title, c: r.category, meta: SB.size(r.size) + ', uploaded ' + SB.ago(r.createdAt).toLowerCase(), note: r.description, tags: r.tags, p: 100 })),
    row: (x, ring) => {
      const C = CATS[x.c] || CATS.documents;
      return '<li class="row file"><span class="row-ic">' + SB.icon(C.icon) + '</span><button class="row-main" data-act="file-open" data-id="' + esc(x.id) + '"><b>' + esc(x.name) + '</b><small>' + esc(x.meta) + '</small>' + (!ring && x.note ? '<small>' + esc(x.note) + '</small>' : '') + '</button>' +
        (!ring && x.tags ? '<span class="tags">' + x.tags.split(',').filter(t => t.trim()).slice(0, 4).map(t => '<i>' + esc(t.trim()) + '</i>').join('') + '</span>' : '') +
        (ring && x.p ? '<button class="ring" style="--p:' + x.p + '" data-act="file-progress" data-id="' + esc(x.id) + '" aria-label="Study progress ' + x.p + ' percent">' + (x.p === 100 ? SB.icon('check') : '<span>' + x.p + '</span>') + '</button>' : '') +
        (!ring && x.c === 'videos' ? '<button class="btn-ic" data-act="file-play" data-id="' + esc(x.id) + '" aria-label="Play ' + esc(x.name) + '">' + SB.icon('play') + '</button>' : '') +
        '<button class="btn-ic" data-act="file-get" data-id="' + esc(x.id) + '" aria-label="Download ' + esc(x.name) + '">' + SB.icon('down') + '</button>' +
        (!ring ? '<button class="btn-ic" data-act="file-del" data-id="' + esc(x.id) + '" aria-label="Delete ' + esc(x.name) + '">' + SB.icon('trash') + '</button>' : '') + '</li>';
    }
  };
  const find = id => L.items().find(x => x.id === id);
  const get = id => { const f = L.files.find(r => r.id === id); if (f) { SB.save(f.fileBlob, f.originalName || f.title); SB.toast('Download started'); } else SB.toast('That file is no longer in this browser', 'error'); };
  L.get = get;
  const rerender = () => SB.refresh();
  SB.act['file-get'] = el => get(el.dataset.id);
  SB.act['file-open'] = el => {
    const x = find(el.dataset.id); if (!x) return;
    const d = SB.modal({ title: 'Download file', cls: 'small', body: '<div class="bigfile">' + SB.icon(CATS[x.c].icon) + '<b>' + esc(x.name) + '</b><small>' + esc(x.meta) + '</small></div><div class="bar" hidden><i></i></div>', foot: '<button class="btn" data-close>Cancel</button><button class="btn solid" data-go>' + SB.icon('down') + 'Download</button>' });
    $('[data-go]', d).onclick = e => {
      e.currentTarget.disabled = true; const b = $('.bar', d); b.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => { b.firstChild.style.width = '100%'; }));
      setTimeout(() => { get(x.id); d.shut(); }, SB.calm.matches ? 0 : 700);
    };
  };
  SB.act['file-progress'] = el => {
    const x = find(el.dataset.id); if (!x) return;
    const d = SB.modal({ title: 'Study progress', cls: 'small', body: '<div class="bigfile"><span class="ring big" style="--p:' + x.p + '"><span>' + x.p + '%</span></span><b>' + esc(x.name) + '</b></div><dl class="facts"><div><dt>Hours studied</dt><dd>' + SB.hours(SB.stats.sum(SB.stats.week())) + ' this week</dd></div><div><dt>Goals completed</dt><dd>' + SB.stats.done() + ' / ' + SB.tasks.all().length + '</dd></div><div><dt>Study streak</dt><dd>' + SB.plural(SB.stats.streak(), 'day') + '</dd></div></dl>', foot: '<button class="btn solid" data-go>' + SB.icon('plus') + 'Add study session</button>' });
    $('[data-go]', d).onclick = () => { d.shut(); SB.cal.form({ type: 'study', title: 'Study ' + x.name }); };
  };
  SB.act['file-play'] = el => {
    const f = L.files.find(r => r.id === el.dataset.id), x = find(el.dataset.id), url = f && URL.createObjectURL(f.fileBlob);
    SB.modal({ title: x.name, cls: 'wide', body: '<video class="player" controls autoplay src="' + url + '"></video>', onClose: () => url && URL.revokeObjectURL(url) });
  };
  SB.act['file-del'] = async el => {
    const x = find(el.dataset.id);
    if (!await SB.confirm({ title: 'Delete file', text: 'Delete "' + x.name + '" from this browser? This cannot be undone.', yes: 'Delete file' })) return;
    await store('readwrite', s => s.delete(x.id)); await L.load(); SB.toast('File deleted'); rerender();
  };
  SB.act['file-quick'] = () => L.pick('', f => L.add(f).then(() => { SB.toast('Uploaded ' + f.name); rerender(); }, () => SB.toast('Upload failed', 'error')));

  /* ---------- upload: category, then file ---------- */
  function upload(first) {
    let cat = null, file = null;
    const d = SB.modal({ title: 'Upload a resource', body: '<div data-step></div>' }), box = $('[data-step]', d);
    const one = () => {
      box.innerHTML = '<p class="stepno">Step 1 of 2: choose a category</p><div class="choices">' + Object.keys(CATS).map(c => '<button class="choice" data-c="' + c + '">' + SB.icon(CATS[c].icon) + '<b>' + CATS[c].name + '</b><span>' + CATS[c].say + '</span><small>' + CATS[c].ext.join(' ') + '</small></button>').join('') + '</div>';
      SB.$$('[data-c]', box).forEach(b => { b.onclick = () => { cat = b.dataset.c; two(); }; });
    };
    const two = () => {
      const C = CATS[cat], wrong = file && !C.ext.includes(ext(file.name)), fits = file && catOf(file.name);
      box.innerHTML = '<p class="stepno">Step 2 of 2: ' + C.name.toLowerCase() + '</p>' + (!file ? '<button class="drop" data-pick>' + SB.icon('up') + '<b>Drop your file here</b><span>or press to browse</span></button>' :
        '<div class="picked">' + SB.icon(C.icon) + '<div><b>' + esc(file.name) + '</b><small>' + SB.size(file.size) + '</small></div><button class="btn-ic" data-clear aria-label="Remove file">' + SB.icon('x') + '</button></div>') +
        (wrong ? '<div class="warn"><b>' + esc(ext(file.name)) + ' files don\'t belong in ' + C.name.toLowerCase() + '</b><p>Accepted here: ' + C.ext.join(' ') + '</p>' + (fits ? '<button class="btn" data-switch>Move to ' + CATS[fits].name.toLowerCase() + '</button>' : '<button class="btn" data-back>Choose another category</button>') + '</div>' : '') +
        (file && !wrong ? '<form class="form" id="upForm"><label class="field">Title<input name="title" required maxlength="120" value="' + esc(file.name) + '"></label><label class="field">Description <em>optional</em><textarea name="description" rows="3" maxlength="300"></textarea></label><label class="field">Tags <em>optional, separated by commas</em><input name="tags" placeholder="thermodynamics, physics"></label></form>' : '') +
        '<div class="acts"><button class="btn" data-back>' + SB.icon('left') + 'Back</button><button class="btn solid" form="upForm"' + (file && !wrong ? '' : ' disabled') + '>' + SB.icon('up') + 'Upload resource</button></div>';
      const take = f => { file = f; two(); }, p = $('[data-pick]', box);
      if (p) p.onclick = () => L.pick(C.ext.join(','), take);
      const on = (q, f) => SB.$$(q, box).forEach(b => { b.onclick = f; });
      on('[data-back]', one); on('[data-clear]', () => take(null)); on('[data-switch]', () => { cat = fits; two(); });
      const form = $('form', box);
      if (form) form.onsubmit = e => {
        e.preventDefault(); const v = Object.fromEntries(new FormData(form));
        L.add(file, { title: v.title.trim() || file.name, description: v.description.trim(), tags: v.tags.trim(), category: cat }).then(r => { d.shut(); SB.toast('Uploaded ' + r.title); rerender(); }, () => SB.toast('Upload failed', 'error'));
      };
    };
    d.addEventListener('dragover', e => { e.preventDefault(); d.classList.add('over'); });
    d.addEventListener('dragleave', () => d.classList.remove('over'));
    d.addEventListener('drop', e => { e.preventDefault(); d.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) { file = f; cat = cat || catOf(f.name) || 'documents'; two(); } });
    if (first) { file = first; cat = catOf(first.name) || 'documents'; two(); } else one();
  }
  SB.act.upload = () => upload();

  let shelf = 'all';
  SB.act.shelf = el => { shelf = el.dataset.c; rerender(); };
  SB.views.library = {
    title: 'Library',
    html: () => {
      const all = L.items(), n = c => all.filter(x => x.c === c).length;
      return '<section class="page"><header class="head"><h1>' + SB.lines('Library') + '</h1><p>' + (all.length ? SB.plural(all.length, 'file') + ' for you and your groups' : 'Upload files to keep them close while you study') + '</p></header>' +
        '<div class="shelves"><div class="shelf-nav" role="group" aria-label="Category">' + [['all', 'Everything', all.length]].concat(Object.keys(CATS).map(c => [c, CATS[c].name, n(c)])).map(c => '<button data-act="shelf" data-c="' + c[0] + '" aria-pressed="' + (shelf === c[0]) + '"><span>' + c[1] + '</span><b>' + c[2] + '</b></button>').join('') +
        '<button class="drop slim" data-act="upload" id="dropzone">' + SB.icon('up') + '<b>Upload new resource</b><span>or drop a file here</span></button></div>' +
        '<div class="shelf-list">' + Object.keys(CATS).filter(c => shelf === 'all' || shelf === c).map(c => '<section class="box"><h2>' + CATS[c].name + '</h2>' + (n(c) ? '<ul class="rows">' + all.filter(x => x.c === c).map(x => L.row(x)).join('') + '</ul>' : SB.empty('No ' + CATS[c].name.toLowerCase() + ' yet.')) + '</section>').join('') + '</div></div></section>';
    },
    mount: root => {
      const z = $('#dropzone', root);
      z.addEventListener('dragover', e => { e.preventDefault(); z.classList.add('over'); });
      z.addEventListener('dragleave', () => z.classList.remove('over'));
      z.addEventListener('drop', e => { e.preventDefault(); z.classList.remove('over'); if (e.dataTransfer.files[0]) upload(e.dataTransfer.files[0]); });
    }
  };
})();

/* Học theo đợt — chọn giáo trình + số từ mỗi đợt → học như flashcard (Quên/Thuộc) → hết đợt tự chuyển sang quiz hỗn hợp
   ôn đúng các từ đó → tính vào tiến độ giáo trình. Lưu localStorage "acc_hoc" (đồng bộ theo tài khoản trong tai-khoan.js).
   © 2026 Học TOCFL cùng Thịnh & Loan */
(function () {
  'use strict';
  var panel = document.getElementById('panel-hoc'); if (!panel) return;
  var root = document.createElement('div'); root.id = 'hc-root'; panel.appendChild(root); /* thanh ngang + banner do index.html dựng bên ngoài root */
  var KEY = 'acc_hoc', NS = [5, 10, 15, 20];
  var S = { learned: {}, cfg: { n: 10, book: '', lesson: '' }, sess: null, rs: {}, log: {}, t: 0 };
  var flip = false, busy = false, view = 'dash', idxCache = null;

  function load() { try { var j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && j.learned) S = Object.assign({ learned: {}, cfg: { n: 10, book: '', lesson: '' }, sess: null, rs: {}, log: {}, t: 0 }, j); S.cfg = Object.assign({ n: 10, book: '', lesson: '' }, S.cfg || {}); } catch (e) {} }
  function save() { S.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  load();
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function dayKey(t) { var d = new Date(t || Date.now()); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function shuf(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function kOf(d) { return d.lesson + '|' + (d.stt == null ? '' : d.stt) + '|' + d.han; }
  function bookOf(l) { var m = String(l).match(/^\[([^\]]+)\]/); return m ? m[1] : ''; }
  function bookName(b) { var o = document.querySelector('#bookFilter-flash option[value="' + b + '"]'); return o ? o.textContent : b; }
  function say(it, btn) { try { if (typeof playWord === 'function') playWord(it.han, btn || document.createElement('button'), { rate: 1 }); } catch (e) {} }
  function miss(it) { try { window.srsMiss && window.srsMiss(it); } catch (e) {} }

  /* ---------- dữ liệu giáo trình ---------- */
  function index() {
    if (idxCache) return idxCache;
    var G = window.ACC_GATE, by = {}, words = [], lessons = [], seen = {}, books = [], bs = {};
    (typeof DATA !== 'undefined' ? DATA : []).forEach(function (d) {
      if (d.type !== 'word' || !d.lesson || !d.han || /^\[GP\]/.test(d.lesson)) return;
      if (G && G.locked && G.locked(d.lesson)) return;
      var k = kOf(d); if (by[k]) return; by[k] = d; words.push(d);
      if (!seen[d.lesson]) { seen[d.lesson] = 1; lessons.push(d.lesson); }
      var b = bookOf(d.lesson); if (!bs[b]) { bs[b] = 1; books.push(b); }
    });
    return (idxCache = { by: by, words: words, lessons: lessons, books: books });
  }
  function scopeWords(book, lesson) {
    var I = index();
    return I.words.filter(function (d) { return lesson ? d.lesson === lesson : (!book || bookOf(d.lesson) === book); });
  }
  function nDone(arr) { var n = 0; arr.forEach(function (d) { if (S.learned[kOf(d)]) n++; }); return n; }
  function curBook() { var I = index(); return I.books.indexOf(S.cfg.book) >= 0 ? S.cfg.book : (I.books[0] || ''); }
  function curLesson() { var b = curBook(); return S.cfg.lesson && index().lessons.indexOf(S.cfg.lesson) >= 0 && bookOf(S.cfg.lesson) === b ? S.cfg.lesson : ''; }

  /* ---------- giao diện ---------- */
  var css = document.createElement('style');
  css.textContent = ''
    + '#panel-hoc .hc-wrap{max-width:860px;margin:0 auto;padding:18px 16px 120px}'
    + '#panel-hoc h2{margin:0 0 4px;font-size:24px;color:var(--text)}#panel-hoc .hc-sub{color:var(--text-secondary);margin:0 0 16px;font-size:14.5px;line-height:1.55}'
    + '.hc-card{background:var(--surface);border:1px solid var(--border-soft);border-radius:20px;padding:16px;margin-bottom:14px}.hc-card h3{margin:0 0 10px;font-size:15.5px;color:var(--text)}'
    + '.hc-books{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}'
    + '.hc-book{text-align:left;border:1.5px solid var(--border-soft);background:var(--surface-2,#f6f7fb);border-radius:16px;padding:12px;cursor:pointer;font:inherit;color:var(--text);display:flex;flex-direction:column;gap:6px;min-width:0}'
    + '.hc-book b{font-size:16px;line-height:1.25}.hc-book small{color:var(--text-secondary);font-size:12.5px}.hc-book.on{border-color:var(--c);background:color-mix(in srgb,var(--c) 10%,var(--surface))}'
    + '.hc-bar{height:7px;border-radius:99px;background:color-mix(in srgb,var(--c) 14%,transparent);overflow:hidden}.hc-bar i{display:block;height:100%;background:var(--c);border-radius:99px;transition:width .25s}.hc-book .hc-bar i{background:#16a34a}'
    + '.hc-seg{display:flex;gap:4px;padding:4px;border-radius:14px;background:var(--surface-2,#eef0f5)}.hc-seg button{flex:1;height:42px;border:0;border-radius:11px;background:transparent;color:var(--text-secondary);font:inherit;font-weight:700;cursor:pointer}.hc-seg button.on{background:var(--surface);color:var(--text);box-shadow:0 1px 5px rgba(0,0,0,.14)}'
    + '.hc-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.hc-sel{height:42px;border-radius:12px;border:1px solid var(--border-soft);background:var(--surface-2,#fff);color:var(--text);padding:0 12px;font:inherit;max-width:100%}'
    + '.hc-btn{height:44px;padding:0 22px;border-radius:999px;border:0;background:var(--c);color:#fff;font:inherit;font-weight:800;font-size:15px;cursor:pointer}.hc-btn.ghost{background:var(--surface-2,#f1f3f8);color:var(--text);border:1px solid var(--border-soft)}.hc-btn.big{height:52px;font-size:16.5px;padding:0 32px}.hc-btn:disabled{opacity:.5;cursor:not-allowed}.hc-btn.danger{background:#dc2626}'
    + '.hc-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:12px}.hc-st{background:var(--surface-2,#f6f7fb);border-radius:14px;padding:10px 12px}.hc-st b{display:block;font-size:24px;font-weight:800;color:var(--text);line-height:1.1}.hc-st span{font-size:12.5px;color:var(--text-secondary)}'
    + '.hc-lsn{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--border-soft)}.hc-lsn:first-child{border-top:0}.hc-lsn .nm{flex:1;min-width:0;font-size:14px;color:var(--text)}.hc-lsn .nm small{display:block;color:var(--text-secondary);font-size:12px}.hc-lsn .hc-bar{width:90px;flex:none}'
    + '.hc-top{display:flex;align-items:center;gap:10px;margin-bottom:10px}.hc-top h3{margin:0;font-size:16px;flex:1;color:var(--text)}.hc-top .cnt{font-weight:800;color:var(--c);font-size:14px}'
    + '.hc-prog{height:8px;border-radius:99px;background:color-mix(in srgb,var(--c) 14%,transparent);overflow:hidden;margin-bottom:14px}.hc-prog i{display:block;height:100%;background:var(--c);transition:width .25s}'
    + '.hc-face{background:var(--surface);border:1px solid var(--border-soft);border-radius:24px;min-height:300px;padding:22px 14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;cursor:pointer;user-select:none;box-shadow:0 14px 34px -22px color-mix(in srgb,var(--c) 50%,transparent)}'
    + '.hc-han{font-family:var(--han-font,"Noto Serif TC","PMingLiU",serif);font-size:clamp(56px,13vw,104px);font-weight:600;line-height:1.15;color:var(--pcl,var(--text));word-break:break-all}'
    + ':root[data-theme="dark"] .hc-han{color:var(--pcd,var(--text))}@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .hc-han{color:var(--pcd,var(--text))}}'
    + '.hc-pos{display:inline-block;border-radius:999px;padding:3px 12px;font-size:12.5px;font-weight:700;background:color-mix(in srgb,var(--pc,var(--c)) 14%,var(--surface));color:var(--pcl,var(--text-secondary))}'
    + '.hc-py{font-weight:800;font-size:22px;color:var(--pcl,var(--c))}.hc-vi{font-size:20px;color:var(--text);font-weight:600;line-height:1.5;max-width:560px}.hc-tap{font-size:13px;color:var(--text-secondary)}'
    + '.hc-ex{margin-top:6px;padding:10px 14px;border-radius:14px;background:var(--surface-2,#f4f6fa);text-align:left;max-width:560px;width:100%;box-sizing:border-box}.hc-ex .z{font-size:18px;font-weight:700;color:var(--text)}.hc-ex .p{font-size:13.5px;color:var(--c)}.hc-ex .v{font-size:14px;color:var(--text-secondary)}'
    + '.hc-spk{width:46px;height:46px;border-radius:50%;border:1px solid var(--border-soft);background:var(--surface-2,#fff);cursor:pointer;font-size:19px}'
    + '.hc-grade{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}.hc-g{height:54px;border:0;border-radius:16px;font:inherit;font-weight:800;font-size:16px;color:#fff;cursor:pointer}.hc-g.no{background:#d9473f}.hc-g.yes{background:#2f9e5b}'
    + '.hc-dots{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:0 0 12px}.hc-dot{width:12px;height:12px;border-radius:50%;background:color-mix(in srgb,var(--c) 20%,transparent)}.hc-dot.ok{background:#16a34a}.hc-dot.on{background:var(--c);box-shadow:0 0 0 3px color-mix(in srgb,var(--c) 30%,transparent)}'
    + '.hc-q{background:var(--surface);border:1px solid var(--border-soft);border-radius:22px;padding:20px 14px;text-align:center;margin-bottom:12px}.hc-q .lb{font-size:12.5px;font-weight:700;color:var(--c);margin-bottom:8px}.hc-q .pr{font-size:clamp(26px,6vw,44px);font-weight:700;color:var(--text);line-height:1.3;font-family:var(--han-font,inherit)}.hc-q .pr.vi{font-family:inherit;font-size:clamp(20px,4.5vw,28px)}'
    + '.hc-opts{display:grid;grid-template-columns:1fr 1fr;gap:10px}.hc-o{min-height:58px;border:1.5px solid var(--border-soft);border-radius:16px;background:var(--surface);color:var(--text);font:inherit;font-size:16px;font-weight:600;cursor:pointer;padding:8px 12px;line-height:1.35;text-align:center}.hc-o.zh{font-family:var(--han-font,inherit);font-size:24px}.hc-o:hover:not(:disabled){border-color:var(--c)}.hc-o.ok{border-color:#16a34a;background:#16a34a1f;color:#15803d}.hc-o.bad{border-color:#dc2626;background:#dc26261f;color:#b91c1c}.hc-o:disabled{cursor:default}'
    + ':root[data-theme="dark"] .hc-o.ok{color:#4ade80}:root[data-theme="dark"] .hc-o.bad{color:#f87171}@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .hc-o.ok{color:#4ade80}:root:not([data-theme="light"]) .hc-o.bad{color:#f87171}}'
    + '.hc-fb{min-height:24px;text-align:center;font-weight:700;margin:6px 0 10px}.hc-fb.ok{color:#16a34a}.hc-fb.bad{color:#dc2626}'
    + '.hc-res{text-align:center;padding:10px 0 4px}.hc-res .big{font-size:56px;font-weight:800;color:var(--c);line-height:1.1}.hc-wl{display:grid;gap:6px;margin:14px 0}.hc-w{display:flex;align-items:center;gap:10px;border:1px solid var(--border-soft);border-radius:14px;padding:8px 12px;text-align:left;background:var(--surface)}.hc-w .z{font-family:var(--han-font,inherit);font-size:22px;font-weight:700;min-width:70px}.hc-w .m{flex:1;min-width:0;font-size:14px;color:var(--text-secondary)}.hc-w .m b{display:block;color:var(--c);font-size:13.5px}.hc-w.ng{border-color:#dc262655;background:#dc26260d}.hc-w .s{font-size:18px}'
    + '.hc-note{font-size:12.5px;color:var(--text-secondary);margin-top:8px}'
    + '@media(max-width:640px){.hc-stats{grid-template-columns:repeat(3,1fr)}.hc-opts{grid-template-columns:1fr}.hc-lsn .hc-bar{width:64px}}';
  document.head.appendChild(css);

  /* ---------- trang chọn ---------- */
  function posVars(it) {
    var c = window.TVPos && it && it.wordTypeLabel ? window.TVPos.get(it.wordTypeLabel) : null;
    return c ? ' style="--pc:' + c.hex + ';--pcl:' + c.dark + ';--pcd:' + c.light + '"' : '';
  }
  function dash() {
    view = 'dash'; var I = index(), book = curBook(), lesson = curLesson(), n = NS.indexOf(S.cfg.n) >= 0 ? S.cfg.n : 10;
    var pool = scopeWords(book, lesson), done = nDone(pool), left = pool.length - done, pct = pool.length ? Math.round(100 * done / pool.length) : 0;
    var today = S.log[dayKey()] || 0, sess = S.sess;
    var bookCards = I.books.map(function (b) {
      var p = scopeWords(b, ''), d = nDone(p);
      return '<button class="hc-book' + (b === book ? ' on' : '') + '" data-a="book" data-b="' + esc(b) + '"><b>' + esc(bookName(b)) + '</b><small>' + p.length + ' từ</small><div class="hc-bar"><i style="width:' + (p.length ? 100 * d / p.length : 0) + '%"></i></div><small>Đã học ' + d + '/' + p.length + '</small></button>';
    }).join('');
    var lsOpts = '<option value="">Toàn bộ giáo trình</option>' + I.lessons.filter(function (l) { return bookOf(l) === book; }).map(function (l) {
      return '<option value="' + esc(l) + '"' + (l === lesson ? ' selected' : '') + '>' + esc(l.replace(/^\[[^\]]+\]\s*📖?\s*/, '')) + '</option>';
    }).join('');
    var lsList = I.lessons.filter(function (l) { return bookOf(l) === book; }).map(function (l) {
      var p = scopeWords('', l), d = nDone(p), nm = l.replace(/^\[[^\]]+\]\s*📖?\s*/, '');
      return '<div class="hc-lsn"><div class="nm">' + esc(nm) + '<small>' + d + '/' + p.length + ' từ' + (d === p.length && p.length ? ' ✓' : '') + '</small></div><div class="hc-bar"><i style="width:' + (p.length ? 100 * d / p.length : 0) + '%"></i></div><button class="hc-btn ghost" style="height:34px;padding:0 14px;font-size:13px" data-a="lesson" data-l="' + esc(l) + '">Học bài</button></div>';
    }).join('');
    var resume = sess ? '<div class="hc-card" style="border-color:var(--c)"><h3>Đang có một đợt học dở</h3><p class="hc-sub" style="margin:0 0 10px">' + sess.words.length + ' từ · ' + (sess.phase === 'quiz' ? 'đang ở phần Quiz (câu ' + Math.min(sess.qi + 1, sess.qs.length) + '/' + sess.qs.length + ')' : 'đang học từ mới (còn ' + sess.queue.length + ' từ)') + '</p><div class="hc-row"><button class="hc-btn" data-a="resume">Tiếp tục</button><button class="hc-btn ghost" data-a="drop">Bỏ đợt này</button></div></div>' : '';
    root.innerHTML = '<div class="hc-wrap"><p class="hc-sub">Chọn giáo trình và số từ mỗi đợt. Học từng từ như flashcard; hết đợt, web tự chuyển sang quiz hỗn hợp để ôn đúng những từ đó, rồi tính vào tiến độ của giáo trình.</p>'
      + resume
      + '<div class="hc-card"><h3>Chọn giáo trình đang học</h3><div class="hc-books">' + bookCards + '</div></div>'
      + '<div class="hc-card"><h3>Mục tiêu từ mới mỗi đợt</h3><div class="hc-seg">' + NS.map(function (x) { return '<button data-a="n" data-n="' + x + '" class="' + (x === n ? 'on' : '') + '">' + x + ' từ</button>'; }).join('') + '</div></div>'
      + '<div class="hc-card"><h3>Tiến độ' + (lesson ? ' bài này' : ' giáo trình này') + '</h3><div class="hc-stats"><div class="hc-st"><b>' + done + '/' + pool.length + '</b><span>Từ đã học (' + pct + '%)</span></div><div class="hc-st"><b>' + left + '</b><span>Còn lại · ~' + Math.ceil(left / n) + ' đợt</span></div><div class="hc-st"><b>' + today + '</b><span>Từ mới hôm nay</span></div></div>'
      + '<div class="hc-bar" style="height:10px;margin-bottom:12px"><i style="width:' + pct + '%;background:#16a34a"></i></div>'
      + '<div class="hc-row"><select class="hc-sel" id="hc-lesson">' + lsOpts + '</select>'
      + (left ? '<button class="hc-btn big" data-a="start"' + (sess ? ' disabled title="Hãy xong hoặc bỏ đợt đang học dở"' : '') + '>▶ Bắt đầu đợt mới (' + Math.min(n, left) + ' từ)</button>' : '<button class="hc-btn big" disabled>🎉 Đã học hết</button>')
      + (done ? '<button class="hc-btn ghost" data-a="reset">Đặt lại tiến độ</button>' : '') + '</div>'
      + (sess && left ? '<div class="hc-note">Xong hoặc bỏ đợt đang học dở thì mới bắt đầu đợt mới được.</div>' : '') + '</div>'
      + (lsList ? '<div class="hc-card"><h3>Tiến độ từng bài</h3>' + lsList + '</div>' : '') + '</div>';
  }

  /* ---------- bắt đầu một đợt ---------- */
  function start(book, lesson) {
    var pool = scopeWords(book, lesson).filter(function (d) { return !S.learned[kOf(d)]; }), n = NS.indexOf(S.cfg.n) >= 0 ? S.cfg.n : 10;
    var pick = pool.slice(0, n); if (!pick.length) return dash();
    var keys = pick.map(kOf);
    S.sess = { words: keys, queue: keys.slice(), phase: 'learn', qs: [], qi: 0, wrong: [], scope: { book: book, lesson: lesson || '' } };
    flip = false; save(); drawLearn();
  }
  function item(k) { return index().by[k]; }

  /* ---------- học từng từ (giống flashcard) ---------- */
  function dots() {
    var s = S.sess; return '<div class="hc-dots">' + s.words.map(function (k) { var c = s.queue.indexOf(k) < 0 ? 'ok' : (k === s.queue[0] ? 'on' : ''); return '<i class="hc-dot ' + c + '"></i>'; }).join('') + '</div>';
  }
  function drawLearn() {
    view = 'learn'; var s = S.sess; if (!s) return dash();
    var it = item(s.queue[0]); if (!it) { s.queue.shift(); save(); return s.queue.length ? drawLearn() : startQuiz(); }
    var done = s.words.length - s.queue.length, ex = it.examples && it.examples[0];
    var front = '<div class="hc-han">' + esc(it.han) + '</div>' + (it.wordTypeLabel ? '<span class="hc-pos">' + esc(String(it.wordTypeLabel).split(',')[0]) + '</span>' : '') + '<div class="hc-tap">Chạm thẻ để xem nghĩa</div>';
    var back = '<div class="hc-han" style="font-size:clamp(40px,9vw,68px)">' + esc(it.han) + '</div><div class="hc-py">' + esc(it.pinyin || '') + '</div><div class="hc-vi">' + esc(it.nghia || '') + '</div>'
      + '<button class="hc-spk" data-a="spk" aria-label="Nghe">🔊</button>'
      + (ex && ex.han ? '<div class="hc-ex"><div class="z">' + esc(ex.han) + '</div>' + (ex.pinyin ? '<div class="p">' + esc(ex.pinyin) + '</div>' : '') + (ex.vi ? '<div class="v">' + esc(ex.vi) + '</div>' : '') + '</div>' : '');
    root.innerHTML = '<div class="hc-wrap"><div class="hc-top"><button class="hc-btn ghost" style="height:36px;padding:0 14px;font-size:13px" data-a="exit">← Thoát</button><h3>Học từ mới</h3><span class="cnt">' + done + '/' + s.words.length + '</span></div>'
      + '<div class="hc-prog"><i style="width:' + (100 * done / s.words.length) + '%"></i></div>' + dots()
      + '<div class="hc-face" data-a="flip"' + posVars(it) + '>' + (flip ? back : front) + '</div>'
      + '<div class="hc-grade"><button class="hc-g no" data-a="no">✗ Quên</button><button class="hc-g yes" data-a="yes">✓ Thuộc</button></div>'
      + '<div class="hc-note" style="text-align:center">Phím: Space lật · ← hoặc 1 = Quên · → hoặc 2 = Thuộc. Từ quên sẽ quay lại sau vài thẻ; học hết cả đợt thì chuyển sang quiz.</div></div>';
  }
  function grade(ok) {
    var s = S.sess; if (!s || s.phase !== 'learn' || !s.queue.length) return;
    var k = s.queue.shift(), it = item(k);
    if (ok) { /* thuộc: ra khỏi hàng đợi */ }
    else { if (it) miss(it); s.queue.splice(Math.min(3, s.queue.length), 0, k); }
    flip = false; save();
    if (!s.queue.length) startQuiz(); else drawLearn();
  }

  /* ---------- quiz hỗn hợp ---------- */
  var TYPES = ['zh2vi', 'vi2zh', 'listen', 'py2zh', 'zh2py'];
  function okType(it, t) { return !!(t === 'zh2py' || t === 'py2zh' ? it.pinyin : it.nghia); }
  function txt(it, t, asOpt) {
    if (t === 'zh2vi' || t === 'listen') return String(it.nghia || '').replace(/\s+/g, ' ').slice(0, 70);
    if (t === 'zh2py') return it.pinyin || '';
    return it.han;                      /* vi2zh, py2zh: đáp án là chữ Hán */
  }
  function distract(it, t, poolKeys) {
    var want = txt(it, t), seen = {}; seen[want] = 1;
    var same = [], other = [];
    shuf(poolKeys).forEach(function (k) {
      var d = item(k); if (!d || d === it || !okType(d, t)) return;
      var x = txt(d, t); if (!x || seen[x]) return; seen[x] = 1;
      (d.wordTypeLabel === it.wordTypeLabel ? same : other).push(k);
    });
    return same.concat(other).slice(0, 3);
  }
  function startQuiz() {
    var s = S.sess; s.phase = 'quiz'; s.qi = 0; s.wrong = [];
    var I = index(), pool = scopeWords(s.scope.book, s.scope.lesson).map(kOf), all = I.words.map(kOf), qs = [];
    s.words.forEach(function (k) {
      var it = item(k); if (!it) return;
      var ts = shuf(TYPES).filter(function (t) { return okType(it, t); }).slice(0, 2);
      if (!ts.length) ts = ['zh2vi'];
      ts.forEach(function (t) {
        var d = distract(it, t, pool); if (d.length < 3) d = d.concat(distract(it, t, all).filter(function (x) { return d.indexOf(x) < 0; })).slice(0, 3);
        qs.push({ k: k, t: t, o: shuf([k].concat(d)), r: 0 });
      });
    });
    s.qs = shuf(qs); save(); drawQuiz();
  }
  var LB = { zh2vi: 'Chữ Hán → nghĩa', vi2zh: 'Nghĩa → chữ Hán', listen: 'Nghe → chọn nghĩa', py2zh: 'Pinyin → chữ Hán', zh2py: 'Chữ Hán → pinyin' };
  function drawQuiz() {
    view = 'quiz'; busy = false; var s = S.sess; if (!s) return dash();
    if (s.qi >= s.qs.length) return finish();
    var q = s.qs[s.qi], it = item(q.k), t = q.t, total = s.qs.length;
    var prompt = t === 'zh2vi' || t === 'zh2py' ? '<div class="pr">' + esc(it.han) + '</div>' : t === 'listen' ? '<button class="hc-spk" data-a="qspk" style="width:70px;height:70px;font-size:30px" aria-label="Nghe">🔊</button>' : t === 'vi2zh' ? '<div class="pr vi">' + esc(it.nghia) + '</div>' : '<div class="pr vi" style="color:var(--c)">' + esc(it.pinyin) + '</div>';
    var zh = t === 'vi2zh' || t === 'py2zh';
    root.innerHTML = '<div class="hc-wrap"><div class="hc-top"><button class="hc-btn ghost" style="height:36px;padding:0 14px;font-size:13px" data-a="exit">← Thoát</button><h3>Quiz hỗn hợp</h3><span class="cnt">' + (s.qi + 1) + '/' + total + '</span></div>'
      + '<div class="hc-prog"><i style="width:' + (100 * s.qi / total) + '%"></i></div>'
      + '<div class="hc-q"><div class="lb">' + LB[t] + '</div>' + prompt + '</div>'
      + '<div class="hc-opts">' + q.o.map(function (k, i) { var d = item(k); return '<button class="hc-o' + (zh ? ' zh' : '') + '" data-a="opt" data-i="' + i + '">' + esc(txt(d, t)) + '</button>'; }).join('') + '</div>'
      + '<div class="hc-fb" id="hc-fb"></div><div class="hc-row" style="justify-content:center"><button class="hc-btn" data-a="qnext" id="hc-qn" hidden>Câu tiếp ›</button></div>'
      + '<div class="hc-note" style="text-align:center">Phím 1–4 chọn đáp án · Enter sang câu tiếp. Câu sai sẽ được hỏi lại một lần ở cuối.</div></div>';
    if (t === 'listen') setTimeout(function () { if (view === 'quiz') say(it); }, 250);
  }
  function answer(i) {
    var s = S.sess; if (!s || s.phase !== 'quiz' || busy) return; var q = s.qs[s.qi]; if (!q) return;
    busy = true; var it = item(q.k), chosen = q.o[i], ok = chosen === q.k;
    var btns = panel.querySelectorAll('.hc-o');
    btns.forEach(function (b, j) { b.disabled = true; if (q.o[j] === q.k) b.classList.add('ok'); else if (j === i) b.classList.add('bad'); });
    var fb = document.getElementById('hc-fb'); fb.className = 'hc-fb ' + (ok ? 'ok' : 'bad');
    fb.textContent = ok ? 'Chính xác! ✓' : 'Chưa đúng — đáp án: ' + it.han + ' (' + (it.pinyin || '') + ') ' + (it.nghia || '').slice(0, 50);
    try { if (window.AnsSFX) { if (ok) { window.AnsSFX.ok(); } else { window.AnsSFX.bad(); } } } catch (e) {}
    if (q.t !== 'listen') say(it);
    if (!ok) {
      miss(it); q.r = 2;
      if (!q.retry) { if (s.wrong.indexOf(q.k) < 0) s.wrong.push(q.k); var d = q.o.filter(function (k) { return k !== q.k; }); s.qs.push({ k: q.k, t: q.t === 'zh2vi' ? 'vi2zh' : 'zh2vi', o: shuf([q.k].concat(d.slice(0, 3))), r: 0, retry: 1 }); }
    } else q.r = 1;
    save();
    var nx = document.getElementById('hc-qn'); nx.hidden = false; nx.focus();
  }
  function nextQ() { var s = S.sess; if (!s || s.phase !== 'quiz') return; s.qi++; save(); drawQuiz(); }

  /* ---------- kết thúc đợt ---------- */
  function finish() {
    view = 'done'; var s = S.sess; if (!s) return dash();
    var first = s.qs.filter(function (q) { return !q.retry; }), good = first.filter(function (q) { return q.r === 1; }).length, pct = first.length ? Math.round(100 * good / first.length) : 100;
    try { if (window.AnsSFX) setTimeout(function () { window.AnsSFX.done(pct); }, 300); } catch (e) {}
    var ts = Date.now(), added = 0;
    s.words.forEach(function (k) { S.learned[k] = ts; var it = item(k); try { if (it && window.SRS && window.SRS.add(it)) added++; } catch (e) {} });
    var dk = dayKey(); S.log[dk] = (S.log[dk] || 0) + s.words.length;
    var words = s.words.slice(), wrong = s.wrong.slice(), scope = s.scope; S.sess = null; save();
    var pool = scopeWords(scope.book, scope.lesson), done = nDone(pool), left = pool.length - done, n = NS.indexOf(S.cfg.n) >= 0 ? S.cfg.n : 10;
    root.innerHTML = '<div class="hc-wrap"><div class="hc-card hc-res"><div style="font-size:42px">' + (pct >= 80 ? '🎉' : '💪') + '</div><div class="big">' + pct + '%</div><div class="hc-sub" style="margin:4px 0 0">Đúng ngay lần đầu ' + good + '/' + first.length + ' câu · đã thêm ' + words.length + ' từ vào tiến độ</div></div>'
      + '<div class="hc-card"><h3>Các từ trong đợt này</h3><div class="hc-wl">' + words.map(function (k) { var it = item(k), bad = wrong.indexOf(k) >= 0; return '<div class="hc-w' + (bad ? ' ng' : '') + '"><span class="z">' + esc(it.han) + '</span><span class="m"><b>' + esc(it.pinyin || '') + '</b>' + esc((it.nghia || '').slice(0, 80)) + '</span><span class="s">' + (bad ? '✗' : '✓') + '</span></div>'; }).join('') + '</div>'
      + '<div class="hc-note">' + (wrong.length ? wrong.length + ' từ làm sai đã vào lịch Ôn tập ngắt quãng để ôn lại sớm.' : 'Tất cả các từ đã vào lịch Ôn tập ngắt quãng.') + '</div></div>'
      + '<div class="hc-card"><h3>Tiến độ</h3><div class="hc-bar" style="height:10px;margin-bottom:8px"><i style="width:' + (pool.length ? 100 * done / pool.length : 0) + '%;background:#16a34a"></i></div><p class="hc-sub" style="margin:0 0 12px">Đã học ' + done + '/' + pool.length + ' từ' + (left ? ' · còn ' + left + ' từ (~' + Math.ceil(left / n) + ' đợt)' : ' — bạn đã học hết phần này! 🎉') + '</p>'
      + '<div class="hc-row">' + (left ? '<button class="hc-btn big" data-a="start">▶ Đợt tiếp theo (' + Math.min(n, left) + ' từ)</button>' : '') + '<button class="hc-btn ghost" data-a="home">Về trang chọn</button></div></div></div>';
    window.scrollTo({ top: 0 });
  }

  /* ---------- sự kiện ---------- */
  panel.addEventListener('click', function (e) {
    var t = e.target.closest('[data-a]'); if (!t || !panel.contains(t)) return; var a = t.dataset.a, s = S.sess;
    if (a === 'book') { S.cfg.book = t.dataset.b; S.cfg.lesson = ''; save(); dash(); }
    else if (a === 'n') { S.cfg.n = +t.dataset.n; save(); dash(); }
    else if (a === 'lesson') { S.cfg.lesson = t.dataset.l; save(); if (!S.sess) start(curBook(), t.dataset.l); else dash(); }
    else if (a === 'start') start(curBook(), curLesson());
    else if (a === 'resume') { if (s && s.phase === 'quiz') drawQuiz(); else drawLearn(); }
    else if (a === 'drop') { if (window.confirm('Bỏ đợt học đang dở? Các từ trong đợt chưa được tính vào tiến độ.')) { S.sess = null; save(); dash(); } }
    else if (a === 'reset') {
      var l = curLesson(), b = curBook(), pool = scopeWords(b, l);
      if (!window.confirm('Đặt lại tiến độ ' + (l ? 'bài này' : 'giáo trình này') + '?\nSẽ xóa trạng thái "đã học" của ' + nDone(pool) + ' từ (lịch Ôn tập ngắt quãng không bị ảnh hưởng).')) return;
      pool.forEach(function (d) { delete S.learned[kOf(d)]; }); S.rs[l || ('[' + b + ']')] = Date.now(); S.sess = null; save(); dash();
    }
    else if (a === 'exit') { if (window.confirm('Thoát đợt học? Tiến độ đợt này được giữ lại, bạn có thể tiếp tục sau.')) dash(); }
    else if (a === 'home') dash();
    else if (a === 'flip') { if (e.target.closest('.hc-spk,.hc-ex')) return; flip = !flip; drawLearn(); if (flip && s) say(item(s.queue[0])); }
    else if (a === 'spk') { e.stopPropagation(); if (s) say(item(s.queue[0]), t); }
    else if (a === 'yes') grade(true);
    else if (a === 'no') grade(false);
    else if (a === 'opt') answer(+t.dataset.i);
    else if (a === 'qnext') nextQ();
    else if (a === 'qspk') { var q = s && s.qs[s.qi]; if (q) say(item(q.k), t); }
  });
  panel.addEventListener('change', function (e) {
    if (e.target.id === 'hc-lesson') { S.cfg.lesson = e.target.value; save(); dash(); }
  });
  document.addEventListener('keydown', function (e) {
    if (!panel.classList.contains('active') || !S.sess || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) return;
    if (view === 'learn') {
      if (e.key === ' ') { e.preventDefault(); flip = !flip; drawLearn(); if (flip) say(item(S.sess.queue[0])); }
      else if (e.key === 'ArrowLeft' || e.key === '1') grade(false);
      else if (e.key === 'ArrowRight' || e.key === '2') grade(true);
    } else if (view === 'quiz') {
      if (/^[1-4]$/.test(e.key)) answer(+e.key - 1);
      else if (e.key === 'Enter' && busy) { e.preventDefault(); nextQ(); }
    }
  });

  function open() {
    load(); idxCache = null;
    if (S.sess && (view === 'learn' || view === 'quiz')) { S.sess.phase === 'quiz' ? drawQuiz() : drawLearn(); } else dash();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.tab-btn[data-tab="hoc"]'); if (b) setTimeout(function () { if (view === 'dash' || !S.sess) { load(); idxCache = null; dash(); } }, 0);
  }, true);
  window.addEventListener('acc-synced', function () { if (view === 'dash') { load(); idxCache = null; dash(); } });
  if (typeof DATA !== 'undefined') dash(); else window.addEventListener('load', dash);
})();

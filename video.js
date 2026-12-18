/* Học qua video — dán link YouTube → phụ đề tiếng Trung, pinyin theo từ, nghĩa Việt, luyện lặp câu / tự dừng.
   Lưu theo tài khoản: localStorage "acc_videos" (đồng bộ trong tai-khoan.js). © 2026 Học TOCFL cùng Thịnh & Loan */
(function () {
  'use strict';
  var KEY = 'acc_videos', CFG = 'vdCfg', MAXV = 8, BATCH = 25;
  var API = window.TRO_LY_API || 'https://tro-ly-tocfl.tranducthinh210401.workers.dev';
  var root, S, cfg, lesson = null, player = null, ytReady = null, poll = 0, translating = false, saveT = 0;
  var cur = -1, lockIdx = -1, stopIdx = -1, lastT = 0;

  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(i) { return root.querySelector('#' + i); }

  /* ---------- lưu trữ ---------- */
  function load() { try { var j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && Array.isArray(j.videos)) return j; } catch (e) {} return { videos: [], t: 0 }; }
  function save() { S.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function saveSoon() { clearTimeout(saveT); saveT = setTimeout(save, 600); }
  function loadCfg() { try { return Object.assign({ py: true, vi: true, col: true, loop: false, stop: false, rate: 1 }, JSON.parse(localStorage.getItem(CFG) || '{}')); } catch (e) { return { py: true, vi: true, col: true, loop: false, stop: false, rate: 1 }; } }
  function saveCfg() { try { localStorage.setItem(CFG, JSON.stringify(cfg)); } catch (e) {} }
  function vids() { return S.videos.filter(function (v) { return !v.x; }).sort(function (a, b) { return (b.u || b.a || 0) - (a.u || a.a || 0); }); }

  /* ---------- gọi máy chủ ---------- */
  function api(task, body) {
    body = Object.assign({ task: task }, body);
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'fail' }; }).then(function (j) { j.status = r.status; return j; }); })
      .catch(function () { return { ok: false, error: 'net' }; });
  }
  var ERR = {
    bad_url: 'Link chưa đúng. Hãy dán link YouTube dạng youtube.com/watch?v=… hoặc youtu.be/…',
    not_zh: 'Video này không có phụ đề tiếng Trung. Hãy chọn video có phụ đề tiếng Trung (CC).',
    no_caption: 'Web không lấy được phụ đề của video này. Nếu video có phụ đề tiếng Trung thì bạn dán thủ công ở khung bên dưới.',
    too_long: 'Video dài hơn giới hạn (tối đa 20 phút/video). Hãy chọn video ngắn hơn.',
    limit: 'Hôm nay bạn đã dùng hết lượt tạo video. Mai quay lại nhé.',
    quota: 'Lượt lấy phụ đề tự động của hệ thống đã hết (dịch vụ lấy phụ đề hết hạn mức). Bạn nhắn Admin để nạp thêm lượt, trong lúc chờ vẫn dán phụ đề thủ công ở khung bên dưới được.',
    unavailable: 'Video này không còn hoặc bị riêng tư.',
    key: 'Khóa Supadata trên máy chủ bị từ chối (sai hoặc hết hạn). Admin kiểm tra lại SUPADATA_KEY trong Cloudflare. Trong lúc chờ, bạn dán phụ đề thủ công ở khung bên dưới nhé.',
    blocked: 'YouTube đang chặn máy chủ của web khi lấy phụ đề tự động. Bạn dán phụ đề thủ công ở khung bên dưới nhé (30 giây là xong).',
    caption_fail: 'Lấy phụ đề tự động thất bại. Bạn dán phụ đề thủ công ở khung bên dưới nhé.',
    net: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.',
    fail: 'Có lỗi khi xử lý, bạn thử lại sau nhé.'
  };

  /* ---------- chữ giản thể → phồn thể Đài Loan (OpenCC, chạy ngay trên máy, không cần mạng/AI) ---------- */
  var CC = null, ccP = null;
  function ensureCC() {
    if (CC) return Promise.resolve();
    if (ccP) return ccP;
    ccP = new Promise(function (res) {
      var done = function () { try { if (window.OpenCC) CC = window.OpenCC.Converter({ from: 'cn', to: 'twp' }); } catch (e) {} res(); };
      if (window.OpenCC) return done();
      var sc = document.createElement('script'); sc.src = 'opencc-cn2t.js?v=1'; sc.onload = done; sc.onerror = function () { ccP = null; res(); };
      document.head.appendChild(sc);
      setTimeout(res, 8000);
    });
    return ccP;
  }
  function toTW(t) {
    if (!CC || !t) return t;
    try {
      var c = CC(t).replace(/臺/g, '台'), a = t.replace(/臺/g, '台');
      return c === a ? t : c;            /* câu đã là phồn thể thì giữ nguyên */
    } catch (e) { return t; }
  }
  function normalizeVideo(v) {
    if (v.cv || !CC) return false;
    v.lines.forEach(function (l) { l[2] = toTW(l[2]); });
    v.cv = 1; save(); return true;
  }

  /* ---------- pinyin theo từ ---------- */
  var htmlCache = {};
  function wordsOf(zh) {
    var T = window.HZ_TOOLS, out = [];
    if (!T) return [{ t: zh, han: false }];
    try { T.segmentHan(zh).forEach(function (g) { out.push(g.han ? { t: g.t, han: true, py: cleanPy(T.wordPy(g.t)), pos: posOf(g.t) } : { t: g.t, han: false }); }); } catch (e) { return [{ t: zh, han: false }]; }
    /* gộp các ký tự không biết liên tiếp thành từng chữ riêng (đã đúng) */
    return out;
  }
  /* từ loại của từng từ (lấy từ từ điển của web) → màu giống Flashcard (bảng màu TVPos) */
  var posCache = {};
  function posOf(w) {
    if (w in posCache) return posCache[w];
    var T = window.HZ_TOOLS, p = '';
    try { var g = T && T.localGroup(w); p = (g && g.pos) || ''; } catch (e) {}
    return (posCache[w] = p);
  }
  function posVars(label) {
    var c = window.TVPos && label ? window.TVPos.get(label) : null;
    return c ? ' style="--pc:' + c.hex + ';--pcl:' + c.dark + ';--pcd:' + c.light + '"' : '';
  }
  function posShort(label) { return String(label || '').split(',')[0].trim(); }
  function cleanPy(p) { return String(p || '').replace(/\([^)]*\)/g, '').replace(/\s*[\/,;].*$/, '').replace(/\s+/g, ' ').trim(); }
  function zhHtml(zh, withPy) {
    var col = cfg.col, k = (withPy ? 'p' : 'n') + (col ? 'c' : 'm') + zh; if (htmlCache[k]) return htmlCache[k];
    var h = wordsOf(zh).map(function (w) {
      if (!w.han) return /^\s+$/.test(w.t) ? '<span class="vd-sp"> </span>' : '<span class="vd-pn">' + esc(w.t) + '</span>';
      var pv = col ? posVars(w.pos) : '';
      return '<span class="vd-w' + (pv ? ' col' : '') + '" data-w="' + esc(w.t) + '" data-py="' + esc(w.py) + '" data-pos="' + esc(w.pos) + '"' + pv + '>' + (withPy ? '<i>' + esc(w.py) + '</i>' : '') + '<b>' + esc(w.t) + '</b></span>';
    }).join('');
    if (Object.keys(htmlCache).length > 3000) htmlCache = {};
    return (htmlCache[k] = h);
  }

  /* ---------- giao diện ---------- */
  function css() {
    if (document.getElementById('vd-css')) return;
    var st = document.createElement('style'); st.id = 'vd-css';
    st.textContent = [
      '#panel-video{--vd:var(--c,#1b79c8)}',
      '.vd{max-width:1180px;margin:0 auto;padding:14px 16px 40px}',
      '.vd-h{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:4px 0 14px}',
      '.vd-h h2{margin:0;font-size:22px}.vd-h small{color:var(--text-secondary,#6e6e73);font-size:13.5px}',
      '.vd-card{background:var(--surface,#fff);border:1px solid var(--border,#e5e7eb);border-radius:20px;padding:16px;box-shadow:var(--shadow-sm,0 1px 3px rgba(0,0,0,.06))}',
      '.vd-create{background:linear-gradient(135deg,color-mix(in srgb,var(--vd) 14%,var(--surface,#fff)),var(--surface,#fff));margin-bottom:18px}',
      '.vd-create b.t{font-size:16px}.vd-create p{margin:4px 0 12px;font-size:13.5px;color:var(--text-secondary,#6e6e73)}',
      '.vd-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}',
      '.vd-in{flex:1 1 260px;min-width:0;height:44px;border-radius:14px;border:1px solid var(--border,#d6d9df);background:var(--surface,#fff);color:inherit;padding:0 14px;font-size:15px}',
      '.vd-btn{height:44px;border-radius:14px;border:1px solid var(--border,#d6d9df);background:var(--surface,#fff);color:inherit;padding:0 16px;font-weight:700;cursor:pointer;font-size:14.5px;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap}',
      '.vd-btn.pri{background:var(--vd);border-color:var(--vd);color:#fff}.vd-btn:disabled{opacity:.55;cursor:wait}',
      '.vd-btn.sm{height:34px;padding:0 12px;font-size:13px;border-radius:999px}.vd-btn.on{background:color-mix(in srgb,var(--vd) 16%,var(--surface,#fff));border-color:var(--vd);color:var(--vd)}',
      '.vd-msg{font-size:13.5px;margin-top:10px;font-weight:600}.vd-msg.err{color:#d93025}.vd-msg.ok{color:#1e8e3e}',
      '.vd-bar{height:8px;border-radius:99px;background:color-mix(in srgb,var(--vd) 15%,transparent);overflow:hidden;margin-top:10px}.vd-bar i{display:block;height:100%;width:0;background:var(--vd);transition:width .3s}',
      '.vd-more{margin-top:12px}.vd-more summary{cursor:pointer;font-weight:700;font-size:13.5px;color:var(--vd)}.vd-steps{margin:8px 0 10px;padding-left:20px;font-size:13px;line-height:1.55;color:var(--text-secondary,#6e6e73)}',
      '.vd-ta{width:100%;box-sizing:border-box;border-radius:14px;border:1px solid var(--border,#d6d9df);background:var(--surface,#fff);color:inherit;padding:10px 12px;font-size:14px;font-family:inherit;resize:vertical}',
      '.vd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}',
      '.vd-item{position:relative;cursor:pointer;padding:0;overflow:hidden;transition:transform .12s}.vd-item:hover{transform:translateY(-2px)}',
      '.vd-th{width:100%;aspect-ratio:16/9;object-fit:cover;display:block;background:#0003}',
      '.vd-it{padding:10px 12px 12px}.vd-it b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:14.5px;line-height:1.35}.vd-it small{display:block;margin-top:4px;color:var(--text-secondary,#6e6e73);font-size:12.5px}',
      '.vd-del{position:absolute;top:8px;right:8px;width:30px;height:30px;border-radius:50%;border:0;background:rgba(0,0,0,.55);color:#fff;cursor:pointer;font-size:14px}',
      '.vd-empty{text-align:center;color:var(--text-secondary,#6e6e73);padding:30px 10px;font-size:14.5px}',
      /* lesson */
      '.vd-top{display:flex;align-items:center;gap:10px;margin-bottom:12px}.vd-top h3{margin:0;font-size:17px;line-height:1.3;flex:1;min-width:0}',
      '.vd-main{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(300px,1fr);gap:16px;align-items:start}',
      '.vd-pl{position:relative;aspect-ratio:16/9;background:#000;border-radius:18px;overflow:hidden}.vd-pl>div,.vd-pl iframe{position:absolute;inset:0;width:100%;height:100%}',
      '.vd-plerr{color:#fff;display:flex;align-items:center;justify-content:center;text-align:center;padding:20px;font-size:14px}.vd-plerr a{color:#8ccbff}',
      '.vd-sub{margin-top:12px;text-align:center;min-height:118px;padding:14px 12px}',
      '.vd-sub .z{font-size:clamp(24px,3.2vw,34px);line-height:1.2}.vd-sub .v{margin-top:8px;font-size:16px;color:var(--text-secondary,#555)}.vd-sub .z .vd-w i{font-size:.46em}',
      '.vd-ctl{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:12px}',
      '.vd-pp{width:48px;height:48px;border-radius:50%;border:0;background:var(--vd);color:#fff;font-size:18px;cursor:pointer}',
      '.vd-w{display:inline-flex;flex-direction:column;align-items:center;margin:0 2px;cursor:pointer;border-radius:8px;padding:1px 3px;vertical-align:bottom}.vd-w:hover{background:color-mix(in srgb,var(--vd) 14%,transparent)}',
      '.vd-w.col b,.vd-w.col i{color:var(--pcl)}:root[data-theme="dark"] .vd-w.col b,:root[data-theme="dark"] .vd-w.col i{color:var(--pcd)}@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .vd-w.col b,:root:not([data-theme="light"]) .vd-w.col i{color:var(--pcd)}}',
      '.vd-lg{display:flex;flex-wrap:wrap;gap:6px 10px;justify-content:center;margin-top:10px;font-size:12px}.vd-lg span{display:inline-flex;align-items:center;gap:5px;color:var(--text-secondary,#6e6e73)}.vd-lg i{width:10px;height:10px;border-radius:50%;background:var(--pc)}',
      '.vd-w i{font-style:normal;font-size:.62em;color:var(--vd);line-height:1.2;white-space:nowrap}.vd-w b{font-weight:600;font-family:var(--han-font,inherit)}.vd-pn{margin:0 1px;vertical-align:bottom}.vd-sp{display:inline-block;width:.3em}',
      '.vd-side{display:flex;flex-direction:column;max-height:calc(100vh - 150px);min-height:340px}',
      '.vd-sh{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}.vd-sh .cnt{font-size:13px;font-weight:700;color:var(--vd);margin-right:auto}',
      '.vd-search{width:100%;height:38px;border-radius:12px;border:1px solid var(--border,#d6d9df);background:var(--surface,#fff);color:inherit;padding:0 12px;margin-bottom:8px;font-size:14px}',
      '.vd-list{overflow:auto;flex:1;min-height:0;margin:0 -6px;padding:0 6px;-webkit-overflow-scrolling:touch}',
      '.vd-ln{padding:10px 12px;border-radius:14px;cursor:pointer;margin-bottom:4px;border:1.5px solid transparent;text-align:left}.vd-ln:hover{background:color-mix(in srgb,var(--vd) 7%,transparent)}',
      '.vd-ln.on{background:color-mix(in srgb,var(--vd) 13%,transparent);border-color:color-mix(in srgb,var(--vd) 45%,transparent)}',
      '.vd-ln .z{font-size:20px;line-height:1.25}.vd-ln .v{margin-top:4px;font-size:13.5px;color:var(--text-secondary,#6e6e73)}.vd-ln .v.wait{opacity:.5;font-style:italic}.vd-ln .tm{font-size:11px;color:var(--text-secondary,#8a8a8f);margin-bottom:2px}',
      '.vd-pop{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9000;width:min(420px,calc(100vw - 24px));background:var(--surface,#fff);color:var(--text,#1d1d1f);border:1px solid var(--border,#d6d9df);border-radius:18px;padding:14px 16px;box-shadow:0 14px 40px rgba(0,0,0,.28)}',
      '.vd-pop .hw{font-size:26px;font-weight:700;display:flex;align-items:center;gap:10px}.vd-pop .py{color:var(--vd);font-weight:700;margin-top:2px}.vd-pop .gl{margin:8px 0 12px;font-size:14.5px;line-height:1.5}.vd-pop .x{position:absolute;top:8px;right:10px;border:0;background:transparent;font-size:20px;color:inherit;cursor:pointer}',
      '.vd-note{font-size:12.5px;color:var(--text-secondary,#6e6e73);margin-top:6px}',
      '@media(max-width:900px){.vd-top,.vd-h{padding-right:54px}.vd-main{grid-template-columns:1fr}.vd-side{max-height:520px}.vd-sub{min-height:96px}}',
      '@media(max-width:560px){.vd{padding:10px 12px 36px}.vd-sub .v{font-size:15px}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function isPro() { return !window.ACC_GATE || !!window.ACC_GATE.pro; }
  function lockTab() { var t = document.querySelector('.tab-btn[data-tab="video"] .tt'); if (t) t.textContent = (isPro() ? '' : '🔒 ') + 'Học qua video'; }
  function locked() {
    stopPlayer(); lesson = null; cur = -1; lockTab();
    root.innerHTML = '<div class="vd"><div class="vd-h"><h2>Học qua video</h2></div><div class="vd-card vd-create" style="text-align:center;padding:28px 18px"><div style="font-size:44px">🔒</div><b class="t">Học qua video dành cho tài khoản Pro</b>'
      + '<p style="max-width:520px;margin:8px auto 16px">Dán link YouTube để có bài luyện nghe với phụ đề tiếng Trung phồn thể, pinyin từng từ, nghĩa Việt, lặp câu và tự dừng. Bản Pro tạo video không giới hạn.</p>'
      + '<button class="vd-btn pri" id="vd-up">Nâng cấp Pro</button></div></div>';
    $('vd-up').onclick = function () { if (window.ACC_GATE && ACC_GATE.upsell) ACC_GATE.upsell('video'); };
  }
  function home() {
    if (!isPro()) return locked();
    lockTab();
    stopPlayer(); lesson = null; cur = -1;
    var list = vids();
    root.innerHTML = '<div class="vd">'
      + '<div class="vd-h"><h2>Học qua video</h2><small>' + list.length + ' video của tôi</small></div>'
      + '<div class="vd-card vd-create"><b class="t">Biến video YouTube thành bài luyện nghe</b>'
      + '<p>Dán link video có phụ đề tiếng Trung. Web tách câu, thêm pinyin từng từ, dịch nghĩa tiếng Việt và lưu vào tài khoản của bạn. Tối đa 20 phút/video.</p>'
      + '<div class="vd-row"><input class="vd-in" id="vd-url" placeholder="Dán link YouTube (vd: https://www.youtube.com/watch?v=...)" autocomplete="off" inputmode="url"><button class="vd-btn pri" id="vd-go">✨ Tạo bài học</button></div>'
      + '<div class="vd-bar" id="vd-bar" hidden><i></i></div><div class="vd-msg" id="vd-msg"></div>'
      + '<details class="vd-more" id="vd-manual"><summary>Không lấy được tự động? Dán phụ đề thủ công</summary>'
      + '<ol class="vd-steps"><li>Mở video trên YouTube, bấm <b>…Thêm</b> dưới video → <b>Hiện bản chép lời</b>.</li><li>Chọn ngôn ngữ chép lời là tiếng Trung, rồi bôi đen toàn bộ chữ (có cả mốc thời gian) và sao chép.</li><li>Dán vào khung dưới đây (cũng nhận file .srt / .vtt dán vào) rồi bấm Tạo.</li></ol>'
      + '<textarea class="vd-ta" id="vd-paste" rows="7" placeholder="0:00&#10;大家好，我叫麥克。&#10;0:03&#10;我今年二十二歲。"></textarea>'
      + '<div class="vd-row" style="margin-top:8px"><button class="vd-btn pri" id="vd-mgo">Tạo từ phụ đề đã dán</button></div><div class="vd-msg" id="vd-mmsg"></div></details></div>'
      + (list.length ? '<div class="vd-grid">' + list.map(function (v) {
        var done = v.lines.filter(function (l) { return l[3]; }).length;
        return '<div class="vd-card vd-item" data-id="' + esc(v.id) + '"><img class="vd-th" loading="lazy" alt="" src="https://i.ytimg.com/vi/' + esc(v.id) + '/mqdefault.jpg"><button class="vd-del" data-del="' + esc(v.id) + '" aria-label="Xóa video">✕</button>'
          + '<div class="vd-it"><b>' + esc(v.t || v.id) + '</b><small>' + v.lines.length + ' câu · ' + (done >= v.lines.length ? 'đã dịch đủ' : 'dịch ' + Math.round(done * 100 / Math.max(1, v.lines.length)) + '%') + (v.au ? ' · ' + esc(v.au) : '') + '</small></div></div>';
      }).join('') + '</div>' : '<div class="vd-empty">Chưa có video nào. Dán link YouTube ở trên để tạo bài học đầu tiên.</div>')
      + '</div>';
    var go = $('vd-go'), inp = $('vd-url');
    $('vd-mgo').onclick = createManual;
    go.onclick = create; inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); create(); } };
    root.querySelectorAll('.vd-item').forEach(function (el) {
      el.onclick = function (e) { if (e.target.closest('[data-del]')) return; openLesson(el.dataset.id); };
    });
    root.querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        if (!confirm('Xóa video này khỏi danh sách của bạn?')) return;
        var v = S.videos.filter(function (x) { return x.id === b.dataset.del; })[0]; if (v) { v.x = 1; v.u = Date.now(); v.lines = []; save(); home(); }
      };
    });
  }

  function setBar(p, txt, kind) {
    var b = $('vd-bar'), m = $('vd-msg'); if (!b || !m) return;
    b.hidden = p == null; if (p != null) b.firstChild.style.width = Math.max(4, Math.min(100, p)) + '%';
    m.className = 'vd-msg' + (kind ? ' ' + kind : ''); m.textContent = txt || '';
  }


  /* ---------- dán phụ đề thủ công (SRT / VTT / bản chép lời của YouTube) ---------- */
  function toSec(x) { var p = x.replace(',', '.').split(':').map(parseFloat), t = 0; p.forEach(function (n) { t = t * 60 + (n || 0); }); return t; }
  var TS = '(?:\\d{1,2}:)?\\d{1,2}:\\d{2}(?:[.,]\\d{1,3})?';
  function parseTranscript(text) {
    var cues = [], lines = String(text || '').replace(/\r/g, '').split('\n'), i, m;
    var arrow = new RegExp('^\\s*(' + TS + ')\\s*-->\\s*(' + TS + ')');
    var hasArrow = lines.some(function (l) { return arrow.test(l); });
    if (hasArrow) {                                   /* SRT / VTT: có "00:00:01,000 --> 00:00:03,000" */
      var cur = null;
      lines.forEach(function (l) {
        if ((m = l.match(arrow))) { cur = { s: toSec(m[1]), e: toSec(m[2]), t: '' }; cues.push(cur); return; }
        if (!cur) return;
        if (!l.trim()) { cur = null; return; }
        if (/^\d+$/.test(l.trim()) || /^WEBVTT|^NOTE/.test(l)) return;
        cur.t += (cur.t ? ' ' : '') + l.replace(/<[^>]+>/g, '').trim();
      });
    } else {                                          /* chép lời YouTube: "0:05" rồi dòng chữ, hoặc "0:05 chữ" */
      var lone = new RegExp('^\\s*(' + TS + ')\\s*$'), inl = new RegExp('^\\s*(' + TS + ')\\s+(\\S.*)$'), c2 = null;
      lines.forEach(function (l) {
        if ((m = l.match(lone))) { c2 = { s: toSec(m[1]), t: '' }; cues.push(c2); return; }
        if ((m = l.match(inl))) { c2 = { s: toSec(m[1]), t: m[2].trim() }; cues.push(c2); return; }
        if (c2 && l.trim()) c2.t += (c2.t ? ' ' : '') + l.trim();
      });
      cues.forEach(function (c, k) { var nx = cues[k + 1]; c.e = nx && nx.s > c.s ? nx.s : c.s + 4; });
    }
    cues = cues.filter(function (c) { return c.t && /[㐀-鿿豈-﫿]/.test(c.t); });
    /* ghép mảnh ngắn chưa có dấu câu thành câu */
    var out = [], prev = null, END = /[。！？!?….]["”」』）)]?$/;
    cues.forEach(function (c) {
      if (prev && !END.test(prev.t) && prev.t.length < 22 && c.s - prev.e < 1.0) { prev.t += c.t; prev.e = c.e; return; }
      prev = { s: c.s, e: c.e, t: c.t }; out.push(prev);
    });
    return out.slice(0, 500).map(function (c) { return [Math.round(c.s * 10) / 10, Math.round(c.e * 10) / 10, c.t, '']; });
  }
  function idOf(u) { u = String(u || '').trim(); if (/^[\w-]{11}$/.test(u)) return u; var m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([\w-]{11})/); return m ? m[1] : ''; }
  function addVideo(id, title, author, lines) {
    var old = S.videos.filter(function (v) { return v.id === id && !v.x; })[0];
    var v = old || { id: id, a: Date.now() };
    v.t = title || v.t || ('Video ' + id); v.au = author || v.au || ''; v.u = Date.now(); v.x = 0; v.sp = 1;
    v.lines = lines;
    S.videos = S.videos.filter(function (x) { return x.id !== v.id; });
    S.videos.unshift(v);
    var keep = vids(); if (keep.length > MAXV) { var drop = {}; keep.slice(MAXV).forEach(function (x) { drop[x.id] = 1; }); S.videos = S.videos.filter(function (x) { return !drop[x.id]; }); }
    save(); openLesson(v.id);
  }
  function createManual() {
    if (!isPro()) return locked();
    var id = idOf($('vd-url').value), txt = $('vd-paste').value, mm = $('vd-mmsg');
    if (!id) { mm.className = 'vd-msg err'; mm.textContent = 'Dán link YouTube vào ô phía trên trước nhé.'; return; }
    var lines = parseTranscript(txt);
    if (lines.length < 2) { mm.className = 'vd-msg err'; mm.textContent = 'Chưa đọc được phụ đề. Cần có mốc thời gian (0:05) và chữ Hán. Bạn kiểm tra lại đoạn đã dán.'; return; }
    var b = $('vd-mgo'); b.disabled = true; mm.className = 'vd-msg'; mm.textContent = 'Đang tạo bài học…';
    var done = function (t, a) { b.disabled = false; addVideo(id, t, a, lines); };
    /* lấy tên video (nếu mạng cho phép), không được thì đặt tên mặc định */
    var tm = setTimeout(function () { done('', ''); done = function () {}; }, 3500);
    fetch('https://noembed.com/embed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id)).then(function (r) { return r.json(); })
      .then(function (j) { clearTimeout(tm); done(j && j.title || '', j && j.author_name || ''); }).catch(function () { clearTimeout(tm); done('', ''); });
  }
  function create() {
    if (!isPro()) return locked();
    var inp = $('vd-url'), go = $('vd-go'), url = (inp.value || '').trim();
    if (!url) { setBar(null, 'Dán link YouTube vào ô trên nhé.', 'err'); return; }
    go.disabled = true; setBar(15, 'Đang lấy phụ đề từ YouTube…');
    api('yt', { url: url }).then(function (j) {
      if (!j.ok) { go.disabled = false; setBar(null, (ERR[j.error] || ERR.fail) + (j.error === 'blocked' && j.diag === 'nokey' ? ' [Máy chủ chưa có khóa SUPADATA_KEY]' : j.error === 'blocked' && /^sd_/.test(j.diag || '') ? ' [Supadata: ' + j.diag.slice(3) + ']' : ''), 'err'); if (/blocked|key|quota|no_caption|caption_fail|net|fail/.test(j.error || 'fail')) { var d0 = $('vd-manual'); if (d0) d0.open = true; } return; }
      var d = j.data, old = S.videos.filter(function (v) { return v.id === d.id && !v.x; })[0];
      var v = old || { id: d.id, a: Date.now() };
      v.t = d.title; v.au = d.author; v.sc = d.secs; v.sp = d.simp ? 1 : 0; v.u = Date.now(); v.x = 0;
      if (!old) v.lines = d.lines.map(function (l) { return [l[0], l[1], l[2], '']; });
      S.videos = S.videos.filter(function (x) { return x.id !== v.id; });
      S.videos.unshift(v);
      var keep = vids(); if (keep.length > MAXV) { var drop = {}; keep.slice(MAXV).forEach(function (x) { drop[x.id] = 1; }); S.videos = S.videos.filter(function (x) { return !drop[x.id]; }); }
      save(); go.disabled = false; openLesson(v.id);
    });
  }

  /* ---------- dịch nghĩa Việt theo lô ---------- */
  function translateAll(v) {
    if (translating) return; translating = true;
    var todo = []; v.lines.forEach(function (l, i) { if (!l[3]) todo.push(i); });
    var total = v.lines.length, batches = [];
    for (var i = 0; i < todo.length; i += BATCH) batches.push(todo.slice(i, i + BATCH));
    var failed = 0, errCode = '', bi = 0;
    function status() {
      var c = $('vd-trs'); if (!c || !lesson || lesson.id !== v.id) return;
      var done = v.lines.filter(function (l) { return l[3]; }).length;
      if (done >= total) { c.innerHTML = ''; return; }
      c.innerHTML = translating ? '<span class="vd-note">Đang dịch nghĩa tiếng Việt… ' + Math.round(done * 100 / total) + '%</span>'
        : '<span class="vd-note">' + (errCode === 'limit' ? 'Hôm nay Lona đã hết lượt dịch. ' : 'Còn ' + (total - done) + ' câu chưa dịch. ') + '</span><button class="vd-btn sm" id="vd-retry">Dịch tiếp</button>';
      var r = $('vd-retry'); if (r) r.onclick = function () { translateAll(v); status(); };
    }
    function paint(i) {
      if (!lesson || lesson.id !== v.id) return;
      var el = root.querySelector('.vd-ln[data-i="' + i + '"]');
      if (el) { var z = el.querySelector('.z'), vv = el.querySelector('.v'); if (vv) { vv.textContent = v.lines[i][3] || '…'; vv.classList.toggle('wait', !v.lines[i][3]); } }
      if (i === cur) showSub(i);
    }
    function run(idxs, attempt) {
      var payload = idxs.map(function (i) { return v.lines[i][2]; });
      return api('vtrans', { lines: payload, trad: false }).then(function (j) {
        if (!j.ok) { errCode = j.error || 'fail'; failed++; return fallback(idxs); }   /* AI lỗi/hết lượt → dịch từng câu bằng Google Dịch để vẫn có nghĩa Việt */
        var items = j.data.items || [];
        if (items.length !== idxs.length && attempt < 1 && idxs.length > 1) {      /* lệch số dòng: chia đôi thử lại */
          var m = Math.ceil(idxs.length / 2);
          return run(idxs.slice(0, m), attempt + 1).then(function () { return run(idxs.slice(m), attempt + 1); });
        }
        idxs.forEach(function (li, k) {
          var it = items[k]; if (!it || !it.v) return;
          v.lines[li][3] = it.v;
          paint(li);
        });
        v.u = Date.now(); saveSoon();
      });
    }
    function fallback(idxs) {
      var tr = window.TRO_TRANSLATE; if (!tr) return;
      var q = idxs.slice(), ok = 0;
      function worker() {
        if (!q.length) return Promise.resolve();
        var li = q.shift();
        return tr(v.lines[li][2].slice(0, 160), 'zh2vi').then(function (r) {
          if (r && r.text) { v.lines[li][3] = String(r.text); ok++; paint(li); }
        }).catch(function () {}).then(worker);
      }
      return Promise.all([worker(), worker(), worker(), worker()]).then(function () { if (ok) { errCode = ''; v.u = Date.now(); saveSoon(); } });
    }
    function next() {
      if (bi >= batches.length) { translating = false; saveSoon(); status(); return; }
      var b = batches[bi++];
      status(); run(b, 0).then(function () { next(); });
    }
    status(); next();
  }

  /* ---------- bài học ---------- */
  function openLesson(id) {
    if (!isPro()) return locked();
    var v0 = S.videos.filter(function (x) { return x.id === id && !x.x; })[0]; if (!v0) return home();
    if (!v0.cv && !CC) { root.innerHTML = '<div class="vd"><div class="vd-empty">Đang chuẩn bị chữ phồn thể…</div></div>'; ensureCC().then(function () { drawLesson(id); }); return; }
    drawLesson(id);
  }
  function drawLesson(id) {
    var v = S.videos.filter(function (x) { return x.id === id && !x.x; })[0]; if (!v) return home();
    normalizeVideo(v); v.t = toTW(v.t);
    lesson = v; cur = -1; lockIdx = -1; stopIdx = -1;
    root.innerHTML = '<div class="vd">'
      + '<div class="vd-top"><button class="vd-btn sm" id="vd-back">← Quay lại</button><h3>' + esc(v.t || v.id) + '</h3></div>'
      + '<div class="vd-main"><div>'
      + '<div class="vd-pl" id="vd-plwrap"><div id="vd-yt"></div></div>'
      + '<div class="vd-card vd-sub" id="vd-sub"><div class="z"></div><div class="v"></div><div class="vd-lg" id="vd-lg"></div></div>'
      + '<div class="vd-ctl"><button class="vd-btn sm" id="vd-prev" title="Câu trước">⏮ Câu trước</button><button class="vd-pp" id="vd-pp" aria-label="Phát/Tạm dừng">▶</button><button class="vd-btn sm" id="vd-next" title="Câu sau">Câu sau ⏭</button></div>'
      + '<div class="vd-ctl"><button class="vd-btn sm" id="vd-loop">🔁 Lặp câu</button><button class="vd-btn sm" id="vd-stop">⏸ Tự dừng sau mỗi câu</button>'
      + [0.5, 0.75, 1].map(function (r) { return '<button class="vd-btn sm vd-rate" data-r="' + r + '">' + r + '×</button>'; }).join('') + '</div>'
      + '<div id="vd-trs" style="text-align:center;margin-top:8px"></div>'
      + '</div><div class="vd-card vd-side"><div class="vd-sh"><span class="cnt">' + v.lines.length + ' câu</span><button class="vd-btn sm" id="vd-tpy">Pinyin</button><button class="vd-btn sm" id="vd-tcol">Màu</button><button class="vd-btn sm" id="vd-tvi">Dịch</button></div>'
      + '<input class="vd-search" id="vd-q" placeholder="Tìm câu trong phụ đề…" autocomplete="off"><div class="vd-list" id="vd-list"></div></div></div></div>';
    $('vd-back').onclick = home;
    renderList();
    bindControls();
    syncToggles();
    showSub(0, true);
    startPlayer(v.id);
    translateAll(v);
  }

  function renderList() {
    var q = ($('vd-q') && $('vd-q').value || '').trim().toLowerCase();
    var h = lesson.lines.map(function (l, i) {
      if (q && l[2].toLowerCase().indexOf(q) < 0 && (l[3] || '').toLowerCase().indexOf(q) < 0) return '';
      return '<div class="vd-ln" data-i="' + i + '"><div class="tm">' + fmt(l[0]) + '</div><div class="z">' + zhHtml(l[2], cfg.py) + '</div><div class="v' + (l[3] ? '' : ' wait') + '"' + (cfg.vi ? '' : ' hidden') + '>' + esc(l[3] || '…') + '</div></div>';
    }).join('');
    $('vd-list').innerHTML = h || '<div class="vd-empty">Không có câu nào khớp.</div>';
    markCur();
  }
  function fmt(t) { t = Math.max(0, Math.floor(t)); var m = Math.floor(t / 60), s = t % 60; return m + ':' + (s < 10 ? '0' : '') + s; }

  function syncToggles() {
    $('vd-tcol').classList.toggle('on', cfg.col); legend();
    $('vd-tpy').classList.toggle('on', cfg.py); $('vd-tvi').classList.toggle('on', cfg.vi);
    $('vd-loop').classList.toggle('on', cfg.loop); $('vd-stop').classList.toggle('on', cfg.stop);
    root.querySelectorAll('.vd-rate').forEach(function (b) { b.classList.toggle('on', +b.dataset.r === cfg.rate); });
  }
  function bindControls() {
    var list = $('vd-list');
    list.onclick = function (e) {
      var w = e.target.closest('.vd-w'); if (w) { e.stopPropagation(); wordPop(w); return; }
      var ln = e.target.closest('.vd-ln'); if (ln) seekTo(+ln.dataset.i, true);
    };
    $('vd-sub').onclick = function (e) { var w = e.target.closest('.vd-w'); if (w) wordPop(w); };
    $('vd-q').oninput = renderList;
    $('vd-pp').onclick = toggle;
    $('vd-prev').onclick = function () { seekTo(Math.max(0, (cur < 0 ? 0 : cur) - 1), true); };
    $('vd-next').onclick = function () { seekTo(Math.min(lesson.lines.length - 1, (cur < 0 ? -1 : cur) + 1), true); };
    $('vd-loop').onclick = function () { cfg.loop = !cfg.loop; lockIdx = cfg.loop ? cur : -1; saveCfg(); syncToggles(); };
    $('vd-stop').onclick = function () { cfg.stop = !cfg.stop; stopIdx = -1; saveCfg(); syncToggles(); };
    $('vd-tcol').onclick = function () { cfg.col = !cfg.col; saveCfg(); syncToggles(); renderList(); showSub(cur < 0 ? 0 : cur, true); };
    $('vd-tpy').onclick = function () { cfg.py = !cfg.py; saveCfg(); syncToggles(); renderList(); showSub(cur < 0 ? 0 : cur, true); };
    $('vd-tvi').onclick = function () { cfg.vi = !cfg.vi; saveCfg(); syncToggles(); renderList(); showSub(cur < 0 ? 0 : cur, true); };
    root.querySelectorAll('.vd-rate').forEach(function (b) { b.onclick = function () { cfg.rate = +b.dataset.r; saveCfg(); syncToggles(); if (player && player.setPlaybackRate) try { player.setPlaybackRate(cfg.rate); } catch (e) {} }; });
  }

  /* chú thích màu: chỉ liệt kê các từ loại đang có trong câu hiện tại */
  function legend() {
    var box = $('vd-lg'); if (!box) return;
    var l = lesson && lesson.lines[cur < 0 ? 0 : cur];
    if (!cfg.col || !l) { box.innerHTML = ''; return; }
    var seen = {}, out = [];
    wordsOf(l[2]).forEach(function (w) { var p = w.han && posShort(w.pos); if (p && !seen[p] && window.TVPos && window.TVPos.get(p)) { seen[p] = 1; out.push('<span' + posVars(p) + '><i></i>' + esc(p) + '</span>'); } });
    box.innerHTML = out.join('');
  }
  function showSub(i, force) {
    var l = lesson && lesson.lines[i], sub = $('vd-sub'); if (!l || !sub) return;
    sub.querySelector('.z').innerHTML = zhHtml(l[2], cfg.py);
    var v = sub.querySelector('.v'); v.textContent = cfg.vi ? (l[3] || '') : ''; v.style.display = cfg.vi ? '' : 'none';
    legend();
  }
  function markCur() {
    root.querySelectorAll('.vd-ln.on').forEach(function (e) { e.classList.remove('on'); });
    var el = root.querySelector('.vd-ln[data-i="' + cur + '"]'); if (!el) return;
    el.classList.add('on');
    var L = $('vd-list'); if (L) { var top = el.offsetTop - L.offsetTop - (L.clientHeight - el.offsetHeight) / 2; L.scrollTo ? L.scrollTo({ top: top, behavior: 'smooth' }) : (L.scrollTop = top); }
  }
  function setCur(i) { if (i === cur) return; cur = i; showSub(i); markCur(); }

  /* ---------- trình phát YouTube ---------- */
  function loadYT() {
    if (window.YT && window.YT.Player) return Promise.resolve();
    if (ytReady) return ytReady;
    ytReady = new Promise(function (res, rej) {
      var prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () { try { prev && prev(); } catch (e) {} res(); };
      var sc = document.createElement('script'); sc.src = 'https://www.youtube.com/iframe_api'; sc.onerror = function () { ytReady = null; rej(new Error('yt')); };
      document.head.appendChild(sc);
      setTimeout(function () { if (!(window.YT && window.YT.Player)) { ytReady = null; rej(new Error('yt')); } }, 10000);
    });
    return ytReady;
  }
  function startPlayer(id) {
    loadYT().then(function () {
      if (!lesson || lesson.id !== id || !$('vd-yt')) return;
      player = new window.YT.Player('vd-yt', {
        videoId: id, width: '100%', height: '100%',
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1, cc_load_policy: 0, iv_load_policy: 3, hl: 'zh-TW' },
        events: {
          onReady: function () { try { player.setPlaybackRate(cfg.rate); } catch (e) {} startPoll(); },
          onStateChange: function (e) { setPP(e.data === 1); },
          onError: function () { playerErr(id); }
        }
      });
    }).catch(function () { playerErr(id); });
  }
  function playerErr(id) {
    var w = $('vd-plwrap'); if (!w) return;
    w.innerHTML = '<div class="vd-plerr">Không phát được video trong web (có thể bị chặn nhúng hoặc mạng không vào được YouTube).<br><a href="https://www.youtube.com/watch?v=' + esc(id) + '" target="_blank" rel="noopener">Mở trên YouTube</a></div>';
  }
  function stopPlayer() { clearInterval(poll); poll = 0; if (player && player.destroy) try { player.destroy(); } catch (e) {} player = null; }
  function setPP(on) { var b = $('vd-pp'); if (b) b.textContent = on ? '⏸' : '▶'; }
  function toggle() {
    if (!player || !player.getPlayerState) return;
    try { if (player.getPlayerState() === 1) player.pauseVideo(); else { if (stopIdx >= 0 && cfg.stop) stopIdx = cur; player.playVideo(); } } catch (e) {}
  }
  function seekTo(i, play) {
    var l = lesson && lesson.lines[i]; if (!l) return;
    setCur(i); stopIdx = -1; lastT = l[0];
    if (cfg.loop) lockIdx = i;
    if (player && player.seekTo) try { player.seekTo(l[0], true); if (play) player.playVideo(); } catch (e) {}
  }
  function indexAt(t) {
    var L = lesson.lines, lo = 0, hi = L.length - 1, ans = -1;
    while (lo <= hi) { var m = (lo + hi) >> 1; if (L[m][0] <= t + 0.05) { ans = m; lo = m + 1; } else hi = m - 1; }
    return ans;
  }
  function startPoll() {
    clearInterval(poll);
    poll = setInterval(function () {
      if (!player || !player.getCurrentTime || !lesson) return;
      var t; try { t = player.getCurrentTime(); } catch (e) { return; }
      var playing = false; try { playing = player.getPlayerState() === 1; } catch (e) {}
      var i = indexAt(t);
      if (cfg.loop && lockIdx >= 0 && playing) {
        var L = lesson.lines[lockIdx];
        if (t >= L[1] - 0.05 || i !== lockIdx && t > L[0] + 0.3) { try { player.seekTo(L[0], true); } catch (e) {} setCur(lockIdx); return; }
      }
      if (cfg.stop && !cfg.loop && playing && cur >= 0 && stopIdx !== cur) {
        var E = lesson.lines[cur][1];
        if (t >= E - 0.1 && t < E + 1.5) { try { player.pauseVideo(); } catch (e) {} stopIdx = cur; return; }
      }
      if (i >= 0 && i !== cur) { if (cfg.loop && lockIdx < 0) lockIdx = i; setCur(i); }
      lastT = t;
    }, 100);
  }

  /* ---------- bấm từ để xem nghĩa ---------- */
  function wordPop(el) {
    var w = el.dataset.w, py = el.dataset.py, T = window.HZ_TOOLS, g = null;
    try { g = T && T.localGroup(w); } catch (e) {}
    closePop();
    var p = document.createElement('div'); p.className = 'vd-pop'; p.id = 'vd-pop';
    var gloss = g && g.gloss ? g.gloss : '';
    p.innerHTML = '<button class="x" aria-label="Đóng">×</button><div class="hw">' + esc(w) + '<button class="vd-btn sm" id="vd-say" aria-label="Nghe">🔊</button></div><div class="py">' + esc(py) + (g && g.tocfl ? ' · ' + esc(g.tocfl) : '') + '</div>' + (g && g.pos ? '<div class="vd-lg" style="justify-content:flex-start;margin:6px 0 0;font-size:13px"><span' + posVars(g.pos) + '><i></i>' + esc(g.pos) + '</span></div>' : '')
      + '<div class="gl" id="vd-gl">' + (gloss ? esc(gloss) : '<i style="opacity:.65">Chưa có trong từ điển của web…</i>') + '</div>'
      + '<div class="vd-row"><button class="vd-btn sm mw-addbtn" data-han="' + esc(w) + '" data-py="' + esc(py) + '" data-vi="' + esc(gloss) + '" data-pos="' + esc(g && g.pos || '') + '" id="vd-add">＋ Từ của tôi</button>' + (gloss ? '' : '<button class="vd-btn sm" id="vd-ask">✨ Hỏi Lona</button>') + '</div>';
    document.body.appendChild(p);
    p.querySelector('.x').onclick = closePop;
    p.querySelector('#vd-say').onclick = function (e) { try { if (typeof playWord === 'function') playWord(w, e.currentTarget, { silent: true }); } catch (x) {} };
    var ask = p.querySelector('#vd-ask');
    if (ask) ask.onclick = function () {
      ask.disabled = true; ask.textContent = 'Đang tra…';
      var tr = window.TRO_TRANSLATE; if (!tr) { ask.textContent = 'Không tra được'; return; }
      tr(w, 'zh2vi').then(function (r) {
        var m = [r.text].concat(r.alts || []).filter(Boolean).slice(0, 3).join('; ');
        p.querySelector('#vd-gl').textContent = m || 'Chưa tra được'; var a = p.querySelector('#vd-add'); if (a) a.dataset.vi = m; ask.remove();
      }).catch(function () { ask.disabled = false; ask.textContent = '✨ Hỏi Lona'; });
    };
    try { if (typeof playWord === 'function') playWord(w, p.querySelector('#vd-say'), { silent: true }); } catch (x) {}
  }
  function closePop() { var p = document.getElementById('vd-pop'); if (p) p.remove(); }

  document.addEventListener('click', function (e) { var p = document.getElementById('vd-pop'); if (p && !p.contains(e.target) && !e.target.closest('.vd-w')) closePop(); });
  document.addEventListener('keydown', function (e) {
    var panel = document.getElementById('panel-video'); if (!panel || !panel.classList.contains('active') || !lesson) return;
    if (/INPUT|TEXTAREA|SELECT/.test((e.target.tagName || ''))) return;
    if (e.key === ' ') { e.preventDefault(); toggle(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); seekTo(Math.max(0, (cur < 0 ? 0 : cur) - 1), true); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); seekTo(Math.min(lesson.lines.length - 1, cur + 1), true); }
    else if (e.key === 'Escape') closePop();
  });

  /* ---------- khởi tạo ---------- */
  function init() {
    root = document.getElementById('panel-video'); if (!root) return;
    S = load(); cfg = loadCfg(); css(); home();
    /* khi rời tab: dừng video; khi đồng bộ tài khoản đổi dữ liệu: nạp lại danh sách */
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.tab-btn[data-tab]'); if (!b) return;
      if (b.dataset.tab !== 'video') { if (player && player.pauseVideo) try { player.pauseVideo(); } catch (x) {} closePop(); }
      else if (!lesson) { S = load(); home(); }
    }, true);
    window.addEventListener('acc-synced', function () { if (!lesson) { S = load(); home(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

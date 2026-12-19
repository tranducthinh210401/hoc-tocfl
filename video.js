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
  function loadCfg() { try { return Object.assign({ py: true, vi: true, col: true, loop: false, stop: false, rate: 1, mode: 'shadow', lmode: 'dict', hide: false, kar: true }, JSON.parse(localStorage.getItem(CFG) || '{}')); } catch (e) { return { py: true, vi: true, col: true, loop: false, stop: false, rate: 1 }; } }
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
    try { T.segmentHan(zh).forEach(function (g) { out.push(g.han ? { t: g.t, han: true, py: safePy(g.t, T.wordPy(g.t)), pos: posOf(g.t) } : { t: g.t, han: false }); }); } catch (e) { return [{ t: zh, han: false }]; }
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
  /* chỉ nhận pinyin thật (chữ cái có dấu thanh); bản ghi ngữ pháp như "那 + Số lượng + N" thì bỏ và tự đọc từng chữ */
  function pyValid(s) {
    if (!s || !/^[\p{L}'’\-\s·]+$/u.test(s) || /[\u3400-\u9fff]/.test(s) || /[ơưđƠƯĐ]/.test(s)) return false;
    if (/[\u031b\u0323\u0309\u0303]/.test(s.normalize('NFD'))) return false;      /* dấu tiếng Việt: không phải pinyin */
    return !/(^|\s)[A-Z](\s|$)/.test(s);
  }
  function safePy(w, raw) {
    var segs = String(raw || '').replace(/\([^)]*\)/g, '').split(/[\/,;]/);
    for (var i = 0; i < segs.length; i++) { var p = segs[i].replace(/\s+/g, ' ').trim(); if (pyValid(p)) return p; }
    var T = window.HZ_TOOLS, f = (T && T.pinyinOf) || window.pinyinOf, r = '';
    try { r = f ? f(w) : ''; } catch (e) {}
    segs = String(r || '').replace(/\([^)]*\)/g, '').split(/[\/,;]/);
    for (i = 0; i < segs.length; i++) { p = segs[i].replace(/\s+/g, ' ').trim(); if (pyValid(p)) return p; }
    return '';
  }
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
      '.vd-sub.kar .vd-w{transition:opacity .18s,background-color .18s,transform .18s}.vd-sub.kar .vd-w.kw{opacity:.38}.vd-sub.kar .vd-w.kd{opacity:1}.vd-sub.kar .vd-w.kn{opacity:1;transform:translateY(-1px) scale(1.07);background:linear-gradient(90deg,color-mix(in srgb,var(--vd) 34%,transparent) var(--k,0%),color-mix(in srgb,var(--vd) 9%,transparent) var(--k,0%))}',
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
      '.vd-modes{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px}.vd-modes button{height:42px;padding:0 18px;border-radius:14px;border:1px solid var(--border,#d6d9df);background:var(--surface,#fff);color:inherit;font-weight:700;font-size:14.5px;cursor:pointer}.vd-modes button.on{background:var(--vd);border-color:var(--vd);color:#fff}',
      '.vd-pl.cover::after{content:"🎧 Video đang ẩn — hãy nghe thật kỹ";position:absolute;inset:0;z-index:2;background:#0b1320;color:#cfe3f5;display:flex;align-items:center;justify-content:center;text-align:center;padding:12px;font-weight:700}',
      '.vd-prac{min-width:0}.vd-ph{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}.vd-ph b{font-size:16px}.vd-ph .cnt{font-size:12.5px;font-weight:700;color:var(--vd);background:color-mix(in srgb,var(--vd) 12%,transparent);padding:3px 10px;border-radius:999px}',
      '.vd-pgl{display:flex;justify-content:space-between;font-size:13px;color:var(--text-secondary,#6e6e73);margin-bottom:5px}.vd-prog{height:8px;border-radius:99px;background:color-mix(in srgb,var(--vd) 14%,transparent);overflow:hidden;margin-bottom:12px}.vd-prog i{display:block;height:100%;background:var(--vd);border-radius:99px;transition:width .3s}',
      '.vd-seg{display:flex;gap:4px;padding:4px;border-radius:14px;background:color-mix(in srgb,var(--vd) 9%,transparent);margin-bottom:12px}.vd-seg button{flex:1;height:36px;border:0;border-radius:10px;background:transparent;color:inherit;font-weight:700;font-size:13px;cursor:pointer}.vd-seg button.on{background:var(--surface,#fff);color:var(--vd);box-shadow:0 1px 4px rgba(0,0,0,.12)}',
      '.vd-chips{position:relative;display:flex;gap:6px;overflow-x:auto;padding:2px 2px 8px;margin-bottom:6px;-webkit-overflow-scrolling:touch}.vd-chip{flex:none;width:36px;height:36px;border-radius:50%;border:1.5px solid var(--border,#d6d9df);background:var(--surface,#fff);color:inherit;font-weight:700;font-size:13px;cursor:pointer}.vd-chip.on{background:var(--vd);border-color:var(--vd);color:#fff}.vd-chip.done:not(.on){border-color:#16a34a;color:#16a34a;background:color-mix(in srgb,#16a34a 10%,transparent)}',
      '.vd-tools{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}.vd-pcard{border:1px solid var(--border,#d6d9df);border-radius:16px;padding:14px;background:var(--surface,#fff);margin-bottom:12px}',
      '.vd-pz{font-size:clamp(24px,3vw,32px);line-height:1.3;text-align:center;padding:6px 0}.vd-pz.sm{font-size:clamp(22px,2.6vw,28px);margin-bottom:10px}.vd-pv{text-align:center;color:var(--text-secondary,#6e6e73);font-size:15px;margin-top:6px}',
      '.vd-mask{letter-spacing:.15em;color:#dc2626;font-size:18px;text-align:center;margin-bottom:8px;word-break:break-all}.vd-ta{width:100%;box-sizing:border-box;border:1px solid var(--border,#d6d9df);border-radius:12px;padding:10px 12px;font-size:18px;background:var(--surface,#fff);color:inherit;font-family:var(--han-font,inherit);resize:vertical}.vd-hint{margin-top:8px;font-size:14px;color:var(--vd);text-align:center}',
      '.vd-fl{font-size:clamp(22px,2.6vw,28px);line-height:2.3;text-align:center}.vd-fi{font:inherit;font-size:.85em;text-align:center;border:0;border-bottom:2.5px solid var(--vd);background:color-mix(in srgb,var(--vd) 8%,transparent);color:inherit;border-radius:8px 8px 0 0;margin:0 3px;padding:2px 4px;font-family:var(--han-font,inherit);min-width:0}.vd-fi.ok{border-color:#16a34a;color:#16a34a}.vd-fi.bad{border-color:#dc2626;color:#dc2626;text-decoration:line-through}.vd-fa{font-style:normal;color:#16a34a;font-size:.8em;margin:0 3px;font-weight:700}',
      '.vd-acts{display:flex;gap:8px;flex-wrap:wrap}.vd-acts .vd-btn{flex:1;min-width:90px}.vd-btn.rec{background:#dc2626;border-color:#dc2626;color:#fff;animation:vdp 1.2s infinite}@keyframes vdp{50%{opacity:.7}}.vd-res{margin-bottom:12px}',
      '.vd-score{display:flex;align-items:center;gap:12px;padding:10px 14px;border-radius:14px;margin-bottom:8px}.vd-score b{font-size:30px}.vd-score span{font-weight:700}.vd-score.ok{background:#16a34a1f;color:#15803d}.vd-score.mid{background:#d977061f;color:#b45309}.vd-score.bad{background:#dc26261f;color:#b91c1c}',
      ':root[data-theme="dark"] .vd-score.ok{color:#4ade80}:root[data-theme="dark"] .vd-score.mid{color:#fbbf24}:root[data-theme="dark"] .vd-score.bad{color:#f87171}@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .vd-score.ok{color:#4ade80}:root:not([data-theme="light"]) .vd-score.mid{color:#fbbf24}:root:not([data-theme="light"]) .vd-score.bad{color:#f87171}}',
      '.vd-diff{font-size:clamp(22px,2.6vw,28px);line-height:2;text-align:center;font-family:var(--han-font,inherit)}.vd-d{display:inline-flex;flex-direction:column;align-items:center;line-height:1.2}.vd-d.ok{color:#16a34a}.vd-d.bad{color:#dc2626;font-weight:700}.vd-d i{font-style:normal;font-size:.45em}',
      '.vd-heard,.vd-ansline{margin-top:8px;padding:10px 12px;border-radius:12px;background:color-mix(in srgb,var(--vd) 7%,transparent);font-size:15px}.vd-heard small,.vd-ansline small{display:block;color:var(--text-secondary,#6e6e73);font-size:11.5px;margin-bottom:2px}.vd-rmsg{padding:10px 12px;border-radius:12px;background:#d977061f;font-size:14px;margin-bottom:8px}',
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
    return out.slice(0, 1500).map(function (c) { return [Math.round(c.s * 10) / 10, Math.round(c.e * 10) / 10, c.t, '']; });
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
        : '<span class="vd-note">' + (errCode === 'limit' ? 'Hôm nay Tilo đã hết lượt dịch. ' : 'Còn ' + (total - done) + ' câu chưa dịch. ') + '</span><button class="vd-btn sm" id="vd-retry">Dịch tiếp</button>';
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
      + '<div class="vd-modes">' + [['shadow', '🎬 Shadowing'], ['pron', '🎤 Phát âm'], ['listen', '🎧 Luyện nghe']].map(function (x) { return '<button data-m="' + x[0] + '"' + (mode() === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>'
      + '<div class="vd-main"><div>'
      + '<div class="vd-pl" id="vd-plwrap"><div id="vd-yt"></div></div>'
      + '<div id="vd-lsh">'
      + '<div class="vd-card vd-sub" id="vd-sub"><div class="z"></div><div class="v"></div><div class="vd-lg" id="vd-lg"></div></div>'
      + '<div class="vd-ctl"><button class="vd-btn sm" id="vd-prev" title="Câu trước">⏮ Câu trước</button><button class="vd-pp" id="vd-pp" aria-label="Phát/Tạm dừng">▶</button><button class="vd-btn sm" id="vd-next" title="Câu sau">Câu sau ⏭</button></div>'
      + '<div class="vd-ctl"><button class="vd-btn sm" id="vd-loop">🔁 Lặp câu</button><button class="vd-btn sm" id="vd-stop">⏸ Tự dừng sau mỗi câu</button>'
      + [0.5, 0.75, 1].map(function (r) { return '<button class="vd-btn sm vd-rate" data-r="' + r + '">' + r + '×</button>'; }).join('') + '</div>'
      + '<div id="vd-trs" style="text-align:center;margin-top:8px"></div>'
      + '</div></div><div class="vd-card vd-side" id="vd-right"></div></div></div>';
    $('vd-back').onclick = function () { stopListen(); stopLine(); home(); };
    bindControls();
    $('vd-right').onclick = practiceClick;
    root.querySelector('.vd-modes').onclick = function (e) { var b = e.target.closest('button[data-m]'); if (b && b.dataset.m !== mode()) setMode(b.dataset.m); };
    pi = 0; showSub(0, true); setMode(mode());
    startPlayer(v.id);
    translateAll(v);
  }

  function drawSide() {
    var R = $('vd-right'); if (!R) return; R.className = 'vd-card vd-side';
    R.innerHTML = '<div class="vd-sh"><span class="cnt">' + lesson.lines.length + ' câu</span><button class="vd-btn sm" id="vd-tpy">Pinyin</button><button class="vd-btn sm" id="vd-tcol">Màu</button><button class="vd-btn sm" id="vd-tkar" title="Chữ sáng dần theo lời nói như karaoke">Karaoke</button><button class="vd-btn sm" id="vd-tvi">Dịch</button></div>'
      + '<input class="vd-search" id="vd-q" placeholder="Tìm câu trong phụ đề…" autocomplete="off"><div class="vd-list" id="vd-list"></div>';
    renderList(); bindSide(); syncToggles(); showSub(cur < 0 ? 0 : cur, true); markCur();
  }
  function renderList() {
    if (!$('vd-list')) return;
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
    if ($('vd-tcol')) { $('vd-tcol').classList.toggle('on', cfg.col); $('vd-tpy').classList.toggle('on', cfg.py); $('vd-tvi').classList.toggle('on', cfg.vi); if ($('vd-tkar')) $('vd-tkar').classList.toggle('on', cfg.kar); } legend();
    $('vd-loop').classList.toggle('on', cfg.loop); $('vd-stop').classList.toggle('on', cfg.stop);
    root.querySelectorAll('.vd-rate').forEach(function (b) { b.classList.toggle('on', +b.dataset.r === cfg.rate); });
  }
  function bindSide() {
    var list = $('vd-list');
    list.onclick = function (e) {
      var w = e.target.closest('.vd-w'); if (w) { e.stopPropagation(); wordPop(w); return; }
      var ln = e.target.closest('.vd-ln'); if (ln) seekTo(+ln.dataset.i, true);
    };
    $('vd-q').oninput = renderList;
    if ($('vd-tkar')) $('vd-tkar').onclick = function () { cfg.kar = !cfg.kar; saveCfg(); syncToggles(); kLast = ''; if (!cfg.kar) karClear(); };
    $('vd-tcol').onclick = function () { cfg.col = !cfg.col; saveCfg(); syncToggles(); renderList(); showSub(cur < 0 ? 0 : cur, true); };
    $('vd-tpy').onclick = function () { cfg.py = !cfg.py; saveCfg(); syncToggles(); renderList(); showSub(cur < 0 ? 0 : cur, true); };
    $('vd-tvi').onclick = function () { cfg.vi = !cfg.vi; saveCfg(); syncToggles(); renderList(); showSub(cur < 0 ? 0 : cur, true); };
  }
  function bindControls() {
    $('vd-sub').onclick = function (e) { var w = e.target.closest('.vd-w'); if (w) wordPop(w); };
    $('vd-pp').onclick = toggle;
    $('vd-prev').onclick = function () { seekTo(Math.max(0, (cur < 0 ? 0 : cur) - 1), true); };
    $('vd-next').onclick = function () { seekTo(Math.min(lesson.lines.length - 1, (cur < 0 ? -1 : cur) + 1), true); };
    $('vd-loop').onclick = function () { cfg.loop = !cfg.loop; lockIdx = cfg.loop ? cur : -1; saveCfg(); syncToggles(); };
    $('vd-stop').onclick = function () { cfg.stop = !cfg.stop; stopIdx = -1; saveCfg(); syncToggles(); };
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
  /* ---------- Karaoke: chữ sáng dần theo lời nói ---------- */
  var syncT = 0, syncAt = 0, syncPlay = false, syncRate = 1, kRaf = 0, kLast = '';
  function karClear() {
    var sub = $('vd-sub'); if (!sub) return;
    sub.classList.remove('kar');
    sub.querySelectorAll('.vd-w.kw,.vd-w.kd,.vd-w.kn').forEach(function (e) { e.classList.remove('kw', 'kd', 'kn'); e.style.removeProperty('--k'); });
  }
  function karFrame() {
    kRaf = requestAnimationFrame(karFrame);
    if (!lesson || document.hidden) return;
    var sub = $('vd-sub'); if (!sub) return;
    var l = cur >= 0 && lesson.lines[cur];
    if (!cfg.kar || !syncPlay || !l || mode() !== 'shadow') { if (kLast !== 'off') { karClear(); kLast = 'off'; } return; }
    var t = syncT + (performance.now() - syncAt) / 1000 * syncRate, d = Math.max(.3, l[1] - l[0]), p = (t - l[0]) / d;
    if (p < 0) p = 0; if (p > 1) p = 1;
    var ws = sub.querySelectorAll('.z .vd-w'); if (!ws.length) return;
    var tot = 0, i, n = [];
    for (i = 0; i < ws.length; i++) { n[i] = Math.max(1, (ws[i].dataset.w || '').length); tot += n[i]; }
    sub.classList.add('kar');
    var acc = 0, key = cur + ':';
    for (i = 0; i < ws.length; i++) {
      var a = acc / tot, b = (acc + n[i]) / tot, st, k = 0; acc += n[i];
      if (p >= b) st = 'kd'; else if (p <= a) st = 'kw'; else { st = 'kn'; k = Math.round((p - a) / (b - a) * 100); }
      key += st + (st === 'kn' ? k : '') + ',';
      if (st === 'kn') ws[i].style.setProperty('--k', k + '%'); else ws[i].style.removeProperty('--k');
      if (!ws[i].classList.contains(st)) { ws[i].classList.remove('kw', 'kd', 'kn'); ws[i].classList.add(st); }
    }
    kLast = key;
  }
  function startPoll() {
    clearInterval(poll); cancelAnimationFrame(kRaf); kRaf = requestAnimationFrame(karFrame);
    poll = setInterval(function () {
      if (!player || !player.getCurrentTime || !lesson) return;
      var t; try { t = player.getCurrentTime(); } catch (e) { return; }
      var playing = false; try { playing = player.getPlayerState() === 1; } catch (e) {}
      syncT = t; syncAt = performance.now(); syncPlay = playing; try { syncRate = player.getPlaybackRate() || 1; } catch (e) { syncRate = 1; }
      var i = indexAt(t), sh = mode() === 'shadow';
      if (pEnd > 0 && playing && t >= pEnd - 0.05) { try { player.pauseVideo(); } catch (e) {} stopLine(); }
      if (sh && cfg.loop && lockIdx >= 0 && playing) {
        var L = lesson.lines[lockIdx];
        if (t >= L[1] - 0.05 || i !== lockIdx && t > L[0] + 0.3) { try { player.seekTo(L[0], true); } catch (e) {} setCur(lockIdx); return; }
      }
      if (sh && cfg.stop && !cfg.loop && playing && cur >= 0 && stopIdx !== cur) {
        var E = lesson.lines[cur][1];
        if (t >= E - 0.1 && t < E + 1.5) { try { player.pauseVideo(); } catch (e) {} stopIdx = cur; return; }
      }
      if (i >= 0 && i !== cur) { if (sh && cfg.loop && lockIdx < 0) lockIdx = i; setCur(i); }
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
      + '<div class="vd-row"><button class="vd-btn sm mw-addbtn" data-han="' + esc(w) + '" data-py="' + esc(py) + '" data-vi="' + esc(gloss) + '" data-pos="' + esc(g && g.pos || '') + '" id="vd-add">＋ Từ của tôi</button>' + (gloss ? '' : '<button class="vd-btn sm" id="vd-ask">✨ Hỏi Tilo</button>') + '</div>';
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
      }).catch(function () { ask.disabled = false; ask.textContent = '✨ Hỏi Tilo'; });
    };
    try { if (typeof playWord === 'function') playWord(w, p.querySelector('#vd-say'), { silent: true }); } catch (x) {}
  }
  function closePop() { var p = document.getElementById('vd-pop'); if (p) p.remove(); }

  document.addEventListener('click', function (e) { var p = document.getElementById('vd-pop'); if (p && !p.contains(e.target) && !e.target.closest('.vd-w')) closePop(); });
  document.addEventListener('keydown', function (e) {
    var panel = document.getElementById('panel-video'); if (!panel || !panel.classList.contains('active') || !lesson) return;
    if (/INPUT|TEXTAREA|SELECT/.test((e.target.tagName || '')) || mode() !== 'shadow') return;
    if (e.key === ' ') { e.preventDefault(); toggle(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); seekTo(Math.max(0, (cur < 0 ? 0 : cur) - 1), true); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); seekTo(Math.min(lesson.lines.length - 1, cur + 1), true); }
    else if (e.key === 'Escape') closePop();
  });

  /* ================= Luyện tập: Phát âm + Luyện nghe (chép chính tả / điền từ / luyện dịch) ================= */
  var pi = 0, pEnd = 0, pTimer = 0, recog = null, recOn = false, seeds = {}, hintOn = false;
  var PK = { pron: 'p', dict: 'c', fill: 'f', tran: 't' };
  var HAN = /[\u3400-\u9fffA-Za-z0-9]/;
  function mode() { return cfg.mode === 'pron' || cfg.mode === 'listen' ? cfg.mode : 'shadow'; }
  function kindNow() { return mode() === 'pron' ? 'p' : PK[cfg.lmode || 'dict']; }
  function pScore(k, i) { return (lesson.pg && lesson.pg[k] && lesson.pg[k][i]) || 0; }
  function doneCount(k) { var n = 0; lesson.lines.forEach(function (l, i) { if (pScore(k, i) >= 80) n++; }); return n; }
  function record(k, i, s) {
    try { if (window.AnsSFX) { if (s >= 80) { window.AnsSFX.ok(); } else { window.AnsSFX.bad(); } } } catch (e) {}
    lesson.pg = lesson.pg || {}; var o = lesson.pg[k] = lesson.pg[k] || {};
    if (s > (o[i] || 0)) { o[i] = s; lesson.u = Date.now(); saveSoon(); }
    refreshProg();
  }
  function normZh(s) { return (String(s || '').match(/[\u3400-\u9fffA-Za-z0-9]/g) || []).join(''); }
  function lcsMask(a, b) {
    var n = a.length, m = b.length, d = [], i, j;
    for (i = 0; i <= n; i++) d.push(new Array(m + 1).fill(0));
    for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) d[i][j] = a[i - 1] === b[j - 1] ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1]);
    var mask = new Array(n).fill(false); i = n; j = m;
    while (i > 0 && j > 0) { if (a[i - 1] === b[j - 1]) { mask[i - 1] = true; i--; j--; } else if (d[i - 1][j] >= d[i][j - 1]) i--; else j--; }
    return { mask: mask, lcs: d[n][m] };
  }
  function compareZh(target, said) {
    var a = Array.from(normZh(target)), b = Array.from(normZh(toTW(said)));
    var r = lcsMask(a, b), tot = a.length + b.length;
    return { mask: r.mask, score: tot ? Math.round(200 * r.lcs / tot) : 0, said: b.join('') };
  }
  function diffHtml(target, mask) {
    var k = 0, out = '';
    Array.from(target).forEach(function (ch) {
      if (HAN.test(ch)) {
        var ok = mask[k++], py = '';
        if (!ok && cfg.py) { try { py = cleanPy(window.pinyinOf ? window.pinyinOf(ch) : ''); } catch (e) {} }
        out += '<span class="vd-d ' + (ok ? 'ok' : 'bad') + '">' + (py ? '<i>' + esc(py) + '</i>' : '') + esc(ch) + '</span>';
      } else out += '<span class="vd-pn">' + esc(ch) + '</span>';
    });
    return out;
  }
  /* từ nào có chữ sai → tự đưa vào lịch Ôn tập ngắt quãng */
  function missWords(target, mask) {
    var k = 0, seen = {};
    wordsOf(target).forEach(function (w) {
      if (!w.han) return; var bad = false;
      Array.from(w.t).forEach(function (ch) { if (HAN.test(ch) && !mask[k++]) bad = true; });
      if (bad && !seen[w.t]) { seen[w.t] = 1; try { window.srsMiss && window.srsMiss({ han: w.t }); } catch (e) {} }
    });
  }
  function pyLine(zh) { return wordsOf(zh).map(function (w) { return w.han ? w.py : w.t; }).join(' ').replace(/\s+([,.!?;:，。！？；：])/g, '$1'); }
  function msg(t) { var r = $('vd-res'); if (r) r.innerHTML = '<div class="vd-rmsg">' + t + '</div>'; }

  function playLine(i) {
    var l = lesson && lesson.lines[i]; if (!l || !player || !player.seekTo) return;
    clearTimeout(pTimer); pEnd = l[1];
    try { player.setPlaybackRate(cfg.rate); player.seekTo(l[0], true); player.playVideo(); } catch (e) {}
    pTimer = setTimeout(function () { if (pEnd === l[1]) { pEnd = 0; try { player.pauseVideo(); } catch (e) {} } }, ((l[1] - l[0]) / cfg.rate + 1.2) * 1000);
  }
  function stopLine() { clearTimeout(pTimer); pEnd = 0; }

  function progHtml(k) {
    var n = lesson.lines.length, d = doneCount(k);
    return '<div class="vd-pgl"><span>Đã hoàn thành ' + d + '/' + n + '</span><span>' + Math.round(100 * d / n) + '%</span></div><div class="vd-prog"><i style="width:' + (100 * d / n) + '%"></i></div>';
  }
  function refreshProg() {
    var b = $('vd-pgbox'); if (b) b.innerHTML = progHtml(kindNow());
    var k = kindNow(); root.querySelectorAll('#vd-chips .vd-chip').forEach(function (c) { c.classList.toggle('done', pScore(k, +c.dataset.i) >= 80); });
  }
  function chipsHtml(k) {
    return '<div class="vd-chips" id="vd-chips">' + lesson.lines.map(function (l, i) { return '<button class="vd-chip' + (i === pi ? ' on' : '') + (pScore(k, i) >= 80 ? ' done' : '') + '" data-a="go" data-i="' + i + '">' + (i + 1) + '</button>'; }).join('') + '</div>';
  }
  function headHtml(title, k) { return '<div class="vd-ph"><b>' + title + '</b><span class="cnt">' + (pi + 1) + '/' + lesson.lines.length + '</span></div><div id="vd-pgbox">' + progHtml(k) + '</div>'; }

  function pronHtml() {
    var l = lesson.lines[pi];
    return headHtml('Luyện phát âm', 'p') + chipsHtml('p')
      + '<div class="vd-pcard"><div class="vd-tools"><button class="vd-btn sm' + (cfg.py ? ' on' : '') + '" data-a="py">Pinyin</button><button class="vd-btn sm' + (cfg.vi ? ' on' : '') + '" data-a="vi">Dịch</button><button class="vd-btn sm" data-a="speed">⚡ ' + cfg.rate + '×</button></div>'
      + '<div class="vd-pz">' + zhHtml(l[2], cfg.py) + '</div>' + (cfg.vi ? '<div class="vd-pv">' + esc(l[3] || '…') + '</div>' : '') + '</div>'
      + '<div class="vd-res" id="vd-res"></div>'
      + '<div class="vd-acts"><button class="vd-btn" data-a="play">▶ Nghe mẫu</button><button class="vd-btn pri" data-a="mic" id="vd-mic">🎤 Đọc & kiểm tra</button><button class="vd-btn" data-a="next">Tiếp ›</button></div>';
  }
  /* chọn các từ để khuyết trong "Điền từ" (ổn định theo từng câu, bấm 🔄 để đổi) */
  function fillPlan(i) {
    var l = lesson.lines[i], ws = wordsOf(l[2]), cand = [], seed = (seeds[i] || 0) * 7919 + i * 131 + 17;
    ws.forEach(function (w, k) { if (w.han && normZh(w.t)) cand.push(k); });
    if (!cand.length) return { ws: ws, pick: {} };
    var pref = cand.filter(function (k) { return /Danh|Động|Tính|Phó|Trạng/.test(ws[k].pos || ''); }), rest = cand.filter(function (k) { return pref.indexOf(k) < 0; });
    function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
    function shuf(a) { a = a.slice(); for (var x = a.length - 1; x > 0; x--) { var y = Math.floor(rnd() * (x + 1)), t = a[x]; a[x] = a[y]; a[y] = t; } return a; }
    var cnt = Math.max(1, Math.min(4, Math.round(cand.length * 0.35))), order = shuf(pref).concat(shuf(rest)), pick = {};
    order.slice(0, cnt).forEach(function (k) { pick[k] = 1; });
    return { ws: ws, pick: pick };
  }
  function listenHtml() {
    var m = cfg.lmode || 'dict', k = PK[m], l = lesson.lines[pi], body = '';
    var tools = '<div class="vd-tools"><button class="vd-btn sm' + (cfg.hide ? ' on' : '') + '" data-a="hide">🙈 Ẩn video</button><button class="vd-btn sm' + (hintOn ? ' on' : '') + '" data-a="hint">💡 Gợi ý</button><button class="vd-btn sm" data-a="show">👁 Đáp án</button><button class="vd-btn sm" data-a="speed">⚡ ' + cfg.rate + '×</button></div>';
    var hint = '<div class="vd-hint" id="vd-hint"' + (hintOn ? '' : ' hidden') + '>' + esc(pyLine(l[2])) + '</div>';
    if (m === 'dict') {
      body = '<div class="vd-mask">' + Array.from(normZh(l[2])).map(function () { return '＊'; }).join(' ') + '</div><textarea id="vd-ans" class="vd-ta" rows="2" placeholder="Nhập những gì bạn nghe được (chữ Hán)…" autocomplete="off" autocapitalize="off" spellcheck="false" lang="zh-TW"></textarea>' + hint;
    } else if (m === 'fill') {
      var plan = fillPlan(pi);
      body = '<div class="vd-fl">' + plan.ws.map(function (w, x) {
        if (plan.pick[x]) return '<input class="vd-fi" data-k="' + x + '" data-a-w="' + esc(w.t) + '" style="width:' + Math.max(2.6, w.t.length * 1.5 + 1.2) + 'em" autocomplete="off" autocapitalize="off" spellcheck="false" lang="zh-TW" aria-label="Từ cần điền">';
        return w.han ? '<span class="vd-fw">' + esc(w.t) + '</span>' : '<span class="vd-pn">' + esc(w.t) + '</span>';
      }).join('') + '</div>' + hint;
    } else {
      body = '<div class="vd-pz sm">' + zhHtml(l[2], hintOn) + '</div><textarea id="vd-ans" class="vd-ta" rows="3" placeholder="Nhập bản dịch tiếng Việt của bạn…" autocomplete="off" spellcheck="false"></textarea>';
    }
    var seg = '<div class="vd-seg">' + [['dict', 'Chép chính tả'], ['fill', 'Điền từ'], ['tran', 'Luyện dịch']].map(function (x) { return '<button data-a="lm" data-m="' + x[0] + '" class="' + (m === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
    return headHtml('Luyện nghe', k) + seg + chipsHtml(k) + tools + '<div class="vd-pcard">' + body + '</div><div class="vd-res" id="vd-res"></div>'
      + '<div class="vd-acts"><button class="vd-btn" data-a="play">▶ Phát lại</button>' + (m === 'fill' ? '<button class="vd-btn" data-a="redo" title="Đổi từ khuyết">🔄</button>' : '') + '<button class="vd-btn pri" data-a="check">✓ Kiểm tra</button><button class="vd-btn" data-a="next">Câu tiếp ›</button></div>';
  }
  function drawPractice() {
    var R = $('vd-right'); if (!R) return;
    R.classList.remove('vd-side'); R.classList.add('vd-prac');
    R.innerHTML = mode() === 'pron' ? pronHtml() : listenHtml();
    var ch = $('vd-chips'), on = ch && ch.querySelector('.on'); if (on) ch.scrollLeft = on.offsetLeft - ch.clientWidth / 2 + on.offsetWidth / 2;
    var pl = $('vd-plwrap'); if (pl) pl.classList.toggle('cover', mode() === 'listen' && !!cfg.hide);
  }
  function goTo(i, auto) {
    if (i < 0 || i >= lesson.lines.length) { if (i >= lesson.lines.length) msg('🎉 Bạn đã đến câu cuối của video.'); return; }
    stopListen(); pi = i; hintOn = false; drawPractice();
    if (auto && mode() === 'listen') playLine(pi);
    else if (mode() === 'listen' && !('ontouchstart' in window)) { var a = $('vd-ans') || root.querySelector('.vd-fi'); if (a) a.focus(); }
  }

  /* ---- kiểm tra ---- */
  function verdict(s) { return s >= 90 ? 'Rất tốt! 🎉' : s >= 70 ? 'Khá ổn, thử thêm lần nữa nhé 👍' : s >= 40 ? 'Cần luyện thêm 💪' : 'Nghe/đọc lại kỹ hơn nhé'; }
  function resHtml(score, extra) { return '<div class="vd-score ' + (score >= 80 ? 'ok' : score >= 50 ? 'mid' : 'bad') + '"><b>' + score + '%</b><span>' + verdict(score) + '</span></div>' + extra; }
  function checkDict() {
    var l = lesson.lines[pi], v = ($('vd-ans') || {}).value || '';
    if (!normZh(v)) return msg('Hãy gõ câu bạn nghe được rồi bấm Kiểm tra.');
    var r = compareZh(l[2], v); record('c', pi, r.score); if (r.score < 100) missWords(l[2], r.mask);
    $('vd-res').innerHTML = resHtml(r.score, '<div class="vd-diff">' + diffHtml(l[2], r.mask) + '</div><div class="vd-ansline">' + esc(l[3] || '') + '</div>');
  }
  function checkFill() {
    var l = lesson.lines[pi], ins = root.querySelectorAll('.vd-fi'), ok = 0, miss = [];
    if (ins.length && ins[0].disabled) return;
    if (![].some.call(ins, function (i) { return i.value.trim(); })) return msg('Hãy điền các chỗ trống rồi bấm Kiểm tra.');
    ins.forEach(function (i) {
      var w = i.getAttribute('data-a-w'), good = normZh(toTW(i.value)) === normZh(w);
      i.classList.toggle('ok', good); i.classList.toggle('bad', !good); i.disabled = true;
      if (good) ok++; else { miss.push(w); var s = document.createElement('em'); s.className = 'vd-fa'; s.textContent = w; i.insertAdjacentElement('afterend', s); try { window.srsMiss && window.srsMiss({ han: w }); } catch (e) {} }
    });
    var sc = Math.round(100 * ok / ins.length); record('f', pi, sc);
    $('vd-res').innerHTML = resHtml(sc, '<div class="vd-ansline">' + zhHtml(l[2], true) + '</div><div class="vd-ansline">' + esc(l[3] || '') + '</div>');
  }
  function vnTok(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean); }
  function checkTran() {
    var l = lesson.lines[pi], v = ($('vd-ans') || {}).value || '', a = vnTok(v), b = vnTok(l[3]);
    if (!a.length) return msg('Hãy gõ bản dịch của bạn rồi bấm Kiểm tra.');
    if (!b.length) return msg('Câu này chưa có bản dịch mẫu (đang dịch). Thử lại sau vài giây.');
    var cnt = {}; b.forEach(function (x) { cnt[x] = (cnt[x] || 0) + 1; }); var hit = 0;
    a.forEach(function (x) { if (cnt[x] > 0) { cnt[x]--; hit++; } });
    var p = hit / a.length, r = hit / b.length, sc = hit ? Math.round(200 * p * r / (p + r)) : 0;
    record('t', pi, sc);
    $('vd-res').innerHTML = resHtml(sc, '<div class="vd-ansline"><small>Bản dịch mẫu</small>' + esc(l[3]) + '</div><div class="vd-ansline">' + zhHtml(l[2], true) + '</div><div class="vd-note">Điểm so khớp từ ngữ với bản dịch mẫu, chỉ mang tính tham khảo: dịch khác chữ nhưng đúng nghĩa vẫn được.</div>');
  }
  function showAnswer() {
    var l = lesson.lines[pi]; $('vd-res').innerHTML = '<div class="vd-ansline">' + zhHtml(l[2], true) + '</div><div class="vd-ansline">' + esc(l[3] || '') + '</div>';
  }

  /* ---- phát âm: nhận dạng giọng nói của trình duyệt (Chrome/Edge/Safari) ---- */
  function stopListen() { if (recog) { try { recog.abort(); } catch (e) {} } recog = null; recOn = false; var b = $('vd-mic'); if (b) { b.classList.remove('rec'); b.textContent = '🎤 Đọc & kiểm tra'; } }
  function pronFinish(alts) {
    var l = lesson.lines[pi], best = null;
    alts.forEach(function (t) { var r = compareZh(l[2], t); r.raw = t; if (!best || r.score > best.score) best = r; });
    if (!best || !normZh(best.raw)) return msg('Không nghe rõ giọng của bạn. Thử đọc to và gần micro hơn nhé.');
    record('p', pi, best.score); if (best.score < 100) missWords(l[2], best.mask);
    $('vd-res').innerHTML = resHtml(best.score, '<div class="vd-diff">' + diffHtml(l[2], best.mask) + '</div><div class="vd-heard"><small>Máy nghe được</small>' + esc(best.raw) + '</div>');
  }
  function micToggle() {
    if (recOn) { try { recog.stop(); } catch (e) {} return; }
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, b = $('vd-mic');
    if (!SR) {
      $('vd-res').innerHTML = '<div class="vd-rmsg">Trình duyệt này chưa hỗ trợ nhận dạng giọng nói (dùng Chrome, Edge hoặc Safari mới). Bạn tự chấm nhé:</div><div class="vd-acts"><button class="vd-btn" data-a="self" data-s="100">😊 Đọc tốt</button><button class="vd-btn" data-a="self" data-s="50">😕 Cần luyện thêm</button></div>';
      return;
    }
    try { if (player && player.pauseVideo) player.pauseVideo(); } catch (e) {} stopLine();
    var r = recog = new SR(), got = false; r.lang = 'zh-TW'; r.interimResults = false; r.maxAlternatives = 3; r.continuous = false;
    r.onstart = function () { recOn = true; b.classList.add('rec'); b.textContent = '⏹ Đang nghe… (bấm để dừng)'; msg('🎙 Hãy đọc câu trên…'); };
    r.onresult = function (e) { got = true; var alts = []; for (var k = 0; k < e.results[0].length; k++) alts.push(e.results[0][k].transcript); pronFinish(alts); };
    r.onerror = function (e) { got = true; var c = e && e.error; if (c === 'aborted') return; msg(c === 'not-allowed' || c === 'service-not-allowed' ? 'Web chưa được dùng micro. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ → cho phép Micro, rồi thử lại.' : c === 'no-speech' ? 'Không nghe thấy giọng nói. Thử lại nhé.' : c === 'network' ? 'Nhận dạng giọng nói cần mạng. Kiểm tra kết nối rồi thử lại.' : 'Không nhận dạng được (' + esc(c || 'lỗi') + '). Thử lại nhé.'); };
    r.onend = function () { recOn = false; if (recog === r) recog = null; var m = $('vd-mic'); if (m) { m.classList.remove('rec'); m.textContent = '🎤 Đọc & kiểm tra'; } if (!got) msg('Không nghe thấy giọng nói. Thử lại nhé.'); };
    try { r.start(); } catch (e) { msg('Không bật được micro. Thử lại nhé.'); }
  }

  function setMode(m) {
    var was = mode(); stopListen(); stopLine(); cfg.mode = m; saveCfg(); if (m !== 'shadow') { cfg.loop = false; lockIdx = -1; }
    root.querySelectorAll('.vd-modes button').forEach(function (b) { b.classList.toggle('on', b.dataset.m === m); });
    var sh = $('vd-lsh'); if (sh) sh.hidden = m !== 'shadow';
    var pl = $('vd-plwrap'); if (pl) pl.classList.toggle('cover', m === 'listen' && !!cfg.hide);
    if (m === 'shadow') { drawSide(); } else { try { if (player && player.pauseVideo) player.pauseVideo(); } catch (e) {} if (was === 'shadow') pi = Math.max(0, cur); drawPractice(); }
  }
  function practiceClick(e) {
    var t = e.target.closest('[data-a]'); if (!t) return; var a = t.dataset.a;
    if (a === 'go') goTo(+t.dataset.i, mode() === 'listen');
    else if (a === 'next') goTo(pi + 1, true);
    else if (a === 'play') playLine(pi);
    else if (a === 'mic') micToggle();
    else if (a === 'self') { record('p', pi, +t.dataset.s); msg('Đã ghi nhận.'); }
    else if (a === 'py') { cfg.py = !cfg.py; saveCfg(); drawPractice(); }
    else if (a === 'vi') { cfg.vi = !cfg.vi; saveCfg(); drawPractice(); }
    else if (a === 'speed') { cfg.rate = cfg.rate === 1 ? 0.75 : cfg.rate === 0.75 ? 0.5 : 1; saveCfg(); t.textContent = '⚡ ' + cfg.rate + '×'; try { player.setPlaybackRate(cfg.rate); } catch (x) {} }
    else if (a === 'hide') { cfg.hide = !cfg.hide; saveCfg(); t.classList.toggle('on', cfg.hide); var pl = $('vd-plwrap'); if (pl) pl.classList.toggle('cover', !!cfg.hide); }
    else if (a === 'hint') { hintOn = !hintOn; if ((cfg.lmode || 'dict') === 'tran') drawPractice(); else { t.classList.toggle('on', hintOn); var h = $('vd-hint'); if (h) h.hidden = !hintOn; } }
    else if (a === 'show') showAnswer();
    else if (a === 'lm') { cfg.lmode = t.dataset.m; saveCfg(); hintOn = false; drawPractice(); }
    else if (a === 'redo') { seeds[pi] = (seeds[pi] || 0) + 1; drawPractice(); }
    else if (a === 'check') { var lm = cfg.lmode || 'dict'; (lm === 'dict' ? checkDict : lm === 'fill' ? checkFill : checkTran)(); }
  }
  function practiceKey(e) {
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || e.shiftKey) return;
    var t = e.target; if (!t || !t.closest || !t.closest('.vd-prac')) return;
    if (t.classList.contains('vd-fi')) {
      e.preventDefault(); var all = [].slice.call(root.querySelectorAll('.vd-fi')), n = all.indexOf(t);
      if (n >= 0 && n < all.length - 1) all[n + 1].focus(); else checkFill();
    } else if (t.id === 'vd-ans') { e.preventDefault(); var lm = cfg.lmode || 'dict'; (lm === 'dict' ? checkDict : checkTran)(); }
  }

  document.addEventListener('keydown', practiceKey);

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

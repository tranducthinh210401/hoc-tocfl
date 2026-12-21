/* Bảo vệ hiệu năng: tự phát hiện máy yếu / trang bị giật / bị tải lại liên tục rồi chuyển sang "Chế độ nhẹ"
   (nền tĩnh, hoạt hình chạy 20 khung/giây, tắt hiệu ứng CSS nặng). Có thể bật/tắt thủ công ở chân trang Trang chủ. */
(function () {
  'use strict';
  var KEY = 'hoctocfl-lite', root = document.documentElement;
  var rawRaf = window.requestAnimationFrame.bind(window), lite = false;
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function put(v) { try { v === null ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, v); } catch (e) {} }
  function toast(t) {
    try { var d = document.createElement('div'); d.textContent = t;
      d.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:9800;padding:10px 16px;border-radius:999px;background:rgba(30,30,50,.92);color:#fff;font:600 13.5px system-ui,sans-serif;max-width:calc(100vw - 24px);text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.3)';
      document.body.appendChild(d); setTimeout(function () { d.style.transition = 'opacity .5s'; d.style.opacity = 0; setTimeout(function () { d.remove(); }, 600); }, 5000); } catch (e) {}
  }
  var css = 'html.lite *,html.lite *::before,html.lite *::after{animation:none!important;transition-duration:.01ms!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}' +
    'html.lite .ex-emw::after,html.lite .ex-emw i{display:none}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function apply(on) {
    if (on === lite) return; lite = on;
    root.classList.toggle('lite', on);
    /* hoạt hình canvas: 20 khung/giây; tắt hẳn nền động (giữ ảnh nền tĩnh) */
    window.requestAnimationFrame = on ? function (f) { return setTimeout(function () { f(performance.now()); }, 50); } : rawRaf;
    window.__LITE = on;
    try { document.dispatchEvent(new CustomEvent('lite-change', { detail: on })); } catch (e) {}
  }
  var api = window.PerfGuard = {
    isLite: function () { return lite; },
    set: function (on) { put(on ? 'on' : 'off'); apply(!!on); },
    auto: function () { put(null); }
  };

  /* 1) quyết định ban đầu */
  var pref = get();
  var weak = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  if (pref === 'on' || (pref === null && weak)) apply(true);

  /* 2) bị tải lại liên tục (trình duyệt hết bộ nhớ, tự tải lại tab): từ lần thứ 3 trong 3 phút thì bật chế độ nhẹ */
  try {
    var arr = JSON.parse(sessionStorage.getItem('hoctocfl-loads') || '[]').filter(function (t) { return Date.now() - t < 180000; });
    arr.push(Date.now()); sessionStorage.setItem('hoctocfl-loads', JSON.stringify(arr));
    if (arr.length >= 3 && pref !== 'off') { put('on'); apply(true); setTimeout(function () { toast('Trang vừa tải lại nhiều lần nên đã bật Chế độ nhẹ để chạy ổn định hơn'); }, 1500); }
  } catch (e) {}

  /* 3) đo độ mượt: nếu dưới ~35 khung/giây trong lúc đang xem thì tự bật chế độ nhẹ */
  function sample(label, ms) {
    var n = 0, t0 = 0, bad = 0, total = 0;
    (function f(t) {
      if (document.hidden) { n = 0; t0 = 0; return rawRaf(f); }
      if (!t0) { t0 = t; n = 0; return rawRaf(f); }
      n++;
      if (t - t0 >= ms) {
        var fps = n / ((t - t0) / 1000);
        if (!lite && get() !== 'off' && fps < 35) { put('on'); apply(true); toast('Máy đang hơi giật nên đã bật Chế độ nhẹ. Bạn có thể tắt ở chân trang Trang chủ'); }
        return;
      }
      rawRaf(f);
    })(0);
  }
  if (pref !== 'off') {
    setTimeout(function () { sample('a', 4000); }, 6000);
    setTimeout(function () { sample('b', 4000); }, 45000);
  }
})();

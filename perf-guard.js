/* Chế độ nhẹ (nền tĩnh, hoạt hình chạy 20 khung/giây, tắt hiệu ứng CSS nặng). Chỉ bật/tắt thủ công ở chân trang Trang chủ. */
(function () {
  'use strict';
  var KEY = 'hoctocfl-lite-v2', root = document.documentElement;
  var rawRaf = window.requestAnimationFrame.bind(window), lite = false;
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function put(v) { try { v === null ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, v); } catch (e) {} }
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

  /* Chỉ bật khi người dùng tự bấm ở chân trang. Không tự bật theo cấu hình máy, số lần tải lại hay tốc độ khung hình,
     vì đo nhầm sẽ làm mất toàn bộ hiệu ứng động. */
  if (get() === 'on') apply(true);
})();

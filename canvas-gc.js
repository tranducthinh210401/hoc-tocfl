/* Giải phóng bộ nhớ đồ họa: canvas hoạt hình nằm ở tab đang ẩn / ngoài màn hình thì thu về 1×1 px, hiện lại thì trả đúng kích thước.
   Tránh tích tụ hàng chục canvas lớn sau khi chuyển nhiều chức năng (gây giật, hỏng nền, trình duyệt tự tải lại trang). */
(function () {
  'use strict';
  var SEL = 'canvas.pr-cv,canvas.pr-hero-cv,canvas.pr-card-cv,canvas.pr-fb-cv,canvas.fc-xmas,canvas.hg-cv,canvas.mr-cv,canvas.fs-cv';
  var seen = new WeakSet(), timers = new WeakMap();
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var cv = e.target;
      clearTimeout(timers.get(cv));
      if (e.isIntersecting) { restore(cv); return; }
      timers.set(cv, setTimeout(function () { shrink(cv); }, 2500));   /* ẩn quá 2,5 giây mới thu nhỏ */
    });
  }, { rootMargin: '200px' }) : null;
  function shrink(cv) {
    if (cv.width <= 2 || !cv.isConnected) return;
    cv.dataset.gw = cv.width; cv.dataset.gh = cv.height;
    var c = cv.getContext('2d'); if (c && c.getTransform) cv._tf = c.getTransform();   /* đổi kích thước canvas sẽ xóa tỉ lệ vẽ, phải nhớ lại */
    cv.width = 1; cv.height = 1;
  }
  function restore(cv) {
    if (!cv.dataset.gw || cv.width > 2) return;
    cv.width = +cv.dataset.gw; cv.height = +cv.dataset.gh;
    if (cv._tf) cv.getContext('2d').setTransform(cv._tf); delete cv.dataset.gw; delete cv.dataset.gh;
  }
  function watch(root) {
    if (!io) return;
    (root.matches && root.matches(SEL) ? [root] : []).concat([].slice.call(root.querySelectorAll ? root.querySelectorAll(SEL) : [])).forEach(function (cv) {
      if (!seen.has(cv)) { seen.add(cv); io.observe(cv); }
    });
  }
  function init() {
    watch(document);
    new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) watch(n); }); }); }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

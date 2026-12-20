/* Hiệu ứng động + âm thanh nhỏ cho toàn bộ giao diện: nhấn nút (gợn sóng + tiếng), đổi tab, lật thẻ, mở/đóng hộp thoại, đổi lựa chọn, hiện dần khi cuộn. */
(function () {
  'use strict';
  var S = function () { return window.AnsSFX || {}; };
  function snd(n) { try { var f = S()[n]; f && f(); } catch (e) {} }
  var reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;

  var css = '\
.fx-rip{position:absolute;border-radius:50%;pointer-events:none;background:radial-gradient(circle,rgba(255,255,255,.75),rgba(255,255,255,.0) 70%);transform:scale(0);opacity:.9;animation:fxRip .6s ease-out forwards;z-index:2}\
html[data-theme="dark"] .fx-rip,.dark .fx-rip{background:radial-gradient(circle,rgba(255,236,170,.6),rgba(255,236,170,0) 70%)}\
@keyframes fxRip{to{transform:scale(1);opacity:0}}\
.fx-hostrel{position:relative;overflow:hidden}\
button,.tab-btn,.fr-ib,.fr-pb,.vr-chip,[role=button]{transition:transform .16s cubic-bezier(.3,1.5,.5,1),box-shadow .2s,filter .2s}\
button:not(:disabled):hover,.tab-btn:hover{transform:translateY(-1px)}\
button:not(:disabled):active,.tab-btn:active{transform:scale(.955) translateY(0)}\
.tab-btn.active{animation:fxTabPop .5s cubic-bezier(.2,1.6,.4,1)}\
@keyframes fxTabPop{0%{transform:scale(.88)}60%{transform:scale(1.07)}100%{transform:scale(1)}}\
.panel.active{animation:fxPanelIn .5s cubic-bezier(.2,.9,.3,1)}\
@keyframes fxPanelIn{0%{opacity:0;transform:translateY(14px) scale(.992)}100%{opacity:1;transform:none}}\
.fx-rev{opacity:0;transform:translateY(18px) scale(.985);transition:opacity .6s ease,transform .7s cubic-bezier(.2,.9,.3,1)}\
.fx-rev.fx-in{opacity:1;transform:none}\
.ry-ov .ry-card{animation:fxModal .55s cubic-bezier(.2,1.3,.4,1) both}\
@keyframes fxModal{0%{opacity:0;transform:translateY(24px) scale(.9)}100%{opacity:1;transform:none}}\
select{transition:box-shadow .2s,transform .16s}select:focus{box-shadow:0 0 0 3px color-mix(in srgb,var(--c,#6b8cff) 30%,transparent)}\
.fx-wiggle{animation:fxWig .5s ease}\
@keyframes fxWig{0%,100%{transform:none}20%{transform:rotate(-4deg) scale(1.05)}50%{transform:rotate(4deg) scale(1.05)}80%{transform:rotate(-2deg)}}\
@media (prefers-reduced-motion:reduce){.fx-rev{opacity:1;transform:none;transition:none}.panel.active,.tab-btn.active,.ry-ov .ry-card{animation:none}.fx-rip{display:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* không phát tiếng bấm ở các nút đáp án (đã có tiếng đúng/sai riêng) */
  var NOSOUND = '.mt-opt,.qz-opt,.optlist button,.dc-opt,.tk-opt,.wr-opt,.qg-opts button,.fs-opts button,.ex-opt,[data-nosfx]';
  var BTN = 'button,.tab-btn,[role=button],.vr-chip,.fr-ib,.fr-pb,a.ry-btn,summary,label.seg,.chip';

  function ripple(el, e) {
    if (reduce) return;
    var r = el.getBoundingClientRect(); if (r.width < 24 || r.height < 18 || r.width > 520) return;
    var cs = getComputedStyle(el);
    if (cs.position === 'static') { el.classList.add('fx-hostrel'); } else if (cs.overflow === 'visible') { el.style.overflow = 'hidden'; }
    var d = Math.max(r.width, r.height) * 2, s = document.createElement('span'); s.className = 'fx-rip';
    s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
    el.appendChild(s); setTimeout(function () { s.remove(); }, 650);
  }

  document.addEventListener('pointerdown', function (e) {
    var el = e.target.closest && e.target.closest(BTN); if (!el || el.disabled) return;
    if (el.closest('canvas,.fc-card')) return;
    var ans = el.matches(NOSOUND) || el.closest(NOSOUND);
    if (!el.closest('.fc-main .fc-stage')) ripple(el, e);
    if (ans || el.classList.contains('tab-btn') || el.closest('.fc-rate')) return;
    snd(el.matches('.royal,.gold,.ry-btn.royal,.ry-btn.gold') ? 'pop' : 'tap');
  }, true);

  /* đổi tab → âm "tab" */
  document.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('.tab-btn'); if (t && !t.classList.contains('active')) setTimeout(function () { snd('tab'); }, 0); }, true);

  /* chọn trong danh sách / công tắc */
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.matches) return;
    if (t.matches('select')) snd('tap'); else if (t.matches('input[type=checkbox],input[type=radio]')) snd('toggle');
  }, true);

  /* lật thẻ flashcard */
  function watchFlip(card) {
    if (!card || card._fx) return; card._fx = 1; var was = card.classList.contains('flipped');
    new MutationObserver(function () { var now = card.classList.contains('flipped'); if (now !== was) { snd('flip'); } was = now; })
      .observe(card, { attributes: true, attributeFilter: ['class'] });
  }

  /* hộp thoại Royal mở / đóng */
  var mo = new MutationObserver(function (list) {
    list.forEach(function (m) {
      m.addedNodes.forEach(function (n) { if (n.nodeType === 1 && n.classList && n.classList.contains('ry-ov')) snd('open'); });
      m.removedNodes.forEach(function (n) { if (n.nodeType === 1 && n.classList && n.classList.contains('ry-ov')) snd('close'); });
    });
  });

  /* hiện dần khi cuộn tới */
  function reveal() {
    if (reduce || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('fx-in'); io.unobserve(en.target); } }); }, { threshold: .08 });
    var sel = '.hm-card,.hm-tile,.stk-card,.hm-sec,.mt-card,.tp-card,.vr-card,.lc-card,.sr-card,.dk-card';
    function scan() { document.querySelectorAll(sel).forEach(function (el, i) {
      if (el._fx || el.closest('.fc-main')) return; el._fx = 1;
      var r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) return;   /* đã thấy sẵn thì để yên */
      el.classList.add('fx-rev'); el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el); }); }
    scan(); document.addEventListener('click', function () { setTimeout(scan, 120); }, true);
  }

  function init() {
    watchFlip(document.getElementById('fc-card'));
    mo.observe(document.body, { childList: true });
    reveal();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* Màn "Hoàn thành lượt học" của Thẻ ghi nhớ: huy hiệu bật ra, pháo giấy, vòng tiến độ chạy, số đếm lên, kèm âm thanh chúc mừng. */
(function () {
  'use strict';
  var css = '\
#panel-flash .fc-done{position:relative;overflow:hidden;}\
#panel-flash .fc-done>*:not(.fcx-cv){position:relative;z-index:1;}\
.fcx-cv{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3!important;}\
#panel-flash .fc-done.fcx-go .fc-party{animation:fcxPop .9s cubic-bezier(.2,1.5,.4,1) both,fcxFloat 3.2s ease-in-out .9s infinite;transform-origin:50% 60%;}\
#panel-flash .fc-done.fcx-go .fc-party circle:nth-of-type(3){transform-origin:85px 52px;animation:fcxPulse 2.2s ease-in-out 1s infinite;}\
#panel-flash .fc-done.fcx-go .fc-party path:nth-of-type(1){transform-origin:62px 66px;animation:fcxSwingL 2.6s ease-in-out 1s infinite;}\
#panel-flash .fc-done.fcx-go .fc-party path:nth-of-type(2){transform-origin:108px 66px;animation:fcxSwingR 2.6s ease-in-out 1s infinite;}\
#panel-flash .fc-done.fcx-go .fc-party path[stroke]{animation:fcxTw 1.6s ease-in-out infinite;}\
#panel-flash .fc-done.fcx-go .fc-party path:last-of-type{transform-origin:150px 108px;animation:fcxSpin 3s linear infinite;}\
#panel-flash .fc-done.fcx-go .fc-done-eyebrow{animation:fcxDrop .6s cubic-bezier(.2,1.2,.4,1) .05s both;}\
#panel-flash .fc-done.fcx-go .fc-done-head h2{animation:fcxRise .6s ease .18s both;}\
#panel-flash .fc-done.fcx-go .fc-done-sub{animation:fcxRise .6s ease .3s both;}\
#panel-flash .fc-done.fcx-go .fc-done-col:nth-child(1){animation:fcxRise .65s ease .42s both;}\
#panel-flash .fc-done.fcx-go .fc-done-col:nth-child(2){animation:fcxRise .65s ease .56s both;}\
#panel-flash .fc-done.fcx-go .fc-ring{animation:fcxRingPop .8s cubic-bezier(.2,1.4,.4,1) .55s both;}\
#panel-flash .fc-done.fcx-go .fc-ring .rg-fg{filter:drop-shadow(0 0 6px color-mix(in srgb,var(--c) 60%,transparent));}\
#panel-flash .fc-done.fcx-go .fc-pill{animation:fcxSlide .5s ease both;}\
#panel-flash .fc-done.fcx-go .fc-pill:nth-child(1){animation-delay:.7s}#panel-flash .fc-done.fcx-go .fc-pill:nth-child(2){animation-delay:.85s}\
#panel-flash .fc-done:not(.has-left).fcx-go .fc-done-head h2{background:linear-gradient(100deg,var(--c) 30%,#f2b84b 50%,var(--c) 70%);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:fcxRise .6s ease .18s both,fcxShine 3.2s linear 1s infinite;}\
@keyframes fcxPop{0%{transform:scale(0) rotate(-25deg);opacity:0}100%{transform:scale(1) rotate(0);opacity:1}}\
@keyframes fcxFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}\
@keyframes fcxPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}\
@keyframes fcxSwingL{0%,100%{transform:rotate(0)}50%{transform:rotate(-7deg)}}\
@keyframes fcxSwingR{0%,100%{transform:rotate(0)}50%{transform:rotate(7deg)}}\
@keyframes fcxTw{0%,100%{opacity:1}50%{opacity:.35}}\
@keyframes fcxSpin{to{transform:rotate(360deg)}}\
@keyframes fcxDrop{0%{transform:translateY(-14px) scale(.7);opacity:0}100%{transform:none;opacity:1}}\
@keyframes fcxRise{0%{transform:translateY(16px);opacity:0}100%{transform:none;opacity:1}}\
@keyframes fcxSlide{0%{transform:translateX(-14px);opacity:0}100%{transform:none;opacity:1}}\
@keyframes fcxRingPop{0%{transform:scale(.4) rotate(-90deg);opacity:0}100%{transform:none;opacity:1}}\
@keyframes fcxShine{0%{background-position:120% 0}100%{background-position:-120% 0}}\
@media (prefers-reduced-motion:reduce){#panel-flash .fc-done.fcx-go *{animation-duration:.01s!important;animation-iteration-count:1!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var raf = 0;
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function countUp(el, to, suffix, delay, dur) {
    var t0 = 0; el.textContent = '0' + (suffix || '');
    setTimeout(function () {
      t0 = performance.now();
      (function step(now) {
        var k = Math.min(1, (now - t0) / dur); el.textContent = Math.round(to * ease(k)) + (suffix || '');
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    }, delay);
  }
  function confetti(box, big) {
    var old = box.querySelector('.fcx-cv'); if (old) old.remove();
    var cv = document.createElement('canvas'); cv.className = 'fcx-cv'; box.appendChild(cv);
    var dpr = Math.min(2, devicePixelRatio || 1), W = box.clientWidth, H = box.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; var x = cv.getContext('2d'); x.scale(dpr, dpr);
    var cols = ['#f2b84b', '#e57f9f', '#6bb0e0', '#8fcf8a', '#b79cf5', '#ff8a5c', '#fff3b0'];
    var ps = [], t = 0, last = performance.now(), i;
    function burst(cx, cy, n) {
      for (i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2, v = 160 + Math.random() * 380;
        ps.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 220, w: 6 + Math.random() * 7, h: 3 + Math.random() * 5,
          r: Math.random() * 6, vr: (Math.random() - .5) * 14, c: cols[i % cols.length], life: 2.4 + Math.random() * 1.4, age: 0, star: Math.random() < .22 });
      }
    }
    function sparkle(cx, cy) {
      for (i = 0; i < 26; i++) { var a = i / 26 * 6.283, v = 90 + Math.random() * 120;
        ps.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 3, h: 3, r: 0, vr: 0, c: '#fff3b0', life: .9, age: 0, star: true, g: 0 }); }
    }
    burst(W * .5, H * .18, big ? 90 : 55);
    var shots = big ? [[.2, .3, 450], [.8, .28, 750], [.5, .12, 1100], [.12, .55, 1500], [.88, .5, 1800]] : [[.3, .25, 500], [.7, .25, 850]];
    var fired = [];
    (function frame(now) {
      var dt = Math.min(.04, (now - last) / 1000); last = now; t += dt * 1000;
      shots.forEach(function (s, k) { if (!fired[k] && t >= s[2]) { fired[k] = 1; sparkle(W * s[0], H * s[1]); burst(W * s[0], H * s[1], big ? 34 : 22); } });
      x.clearRect(0, 0, W, H);
      ps = ps.filter(function (p) { return p.age < p.life; });
      ps.forEach(function (p) {
        p.age += dt; p.vy += (p.g == null ? 520 : p.g) * dt; p.vx *= .992; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        var a = Math.max(0, Math.min(1, (p.life - p.age) / .6));
        x.save(); x.globalAlpha = a; x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c;
        if (p.star) { x.beginPath(); for (var j = 0; j < 8; j++) { var rr = j % 2 ? 2 : 5.5; x.lineTo(Math.cos(j * .785) * rr, Math.sin(j * .785) * rr); } x.closePath(); x.fill(); }
        else x.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.r * 2)) - .5, p.w, p.h * Math.max(.25, Math.abs(Math.cos(p.r * 2))));
        x.restore();
      });
      if (ps.length || t < 2000) cancelAnimationFrame(raf), raf = requestAnimationFrame(frame); else cv.remove();
    })(performance.now());
  }

  function play() {
    var box = document.getElementById('fc-done'); if (!box) return;
    var pct = parseInt((document.getElementById('fc-ring-pct') || {}).textContent, 10) || 0;
    var fg = document.getElementById('fc-ring-fg'), target = fg ? fg.style.strokeDashoffset : '0';
    var n = document.getElementById('fc-done-n'), l = document.getElementById('fc-done-left'), pe = document.getElementById('fc-ring-pct');
    var nv = parseInt(n.textContent, 10) || 0, lv = parseInt(l.textContent, 10) || 0;
    box.classList.remove('fcx-go'); void box.offsetWidth; box.classList.add('fcx-go');
    if (fg) { fg.style.transition = 'none'; fg.style.strokeDashoffset = '314.16'; void fg.getBoundingClientRect();
      setTimeout(function () { fg.style.transition = 'stroke-dashoffset 1.4s cubic-bezier(.2,.8,.2,1)'; fg.style.strokeDashoffset = target; }, 700); }
    countUp(pe, pct, '%', 700, 1400); countUp(n, nv, '', 750, 1000); countUp(l, lv, '', 850, 800);
    confetti(box, pct >= 70);
    try { if (window.AnsSFX) window.AnsSFX.done(pct); } catch (e) {}
  }

  function init() {
    var main = document.querySelector('#panel-flash .fc-main'); if (!main) return;
    var was = main.classList.contains('done');
    new MutationObserver(function () {
      var now = main.classList.contains('done');
      if (now && !was) requestAnimationFrame(play);
      was = now;
    }).observe(main, { attributes: true, attributeFilter: ['class'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* Âm thanh đúng / sai / chúc mừng — tổng hợp bằng Web Audio, không cần file âm thanh.
   Tự gắn vào các thanh báo Đúng/Sai (.mt-info) và các màn tổng kết; các chức năng khác gọi window.AnsSFX.ok() / bad() / done(pct). */
(function () {
  'use strict';
  var KEY = 'sfx_off', ctx = null, master = null;
  function isOff() { return false; } /* âm thanh luôn bật, không có nút tắt */
  function getCtx() {
    if (isOff()) return null;
    try {
      if (!ctx) {
        var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
        ctx = new C(); master = ctx.createGain(); master.gain.value = .55;
        var comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (e) { return null; }
  }
  /* mở khóa âm thanh ở lần chạm đầu tiên (trình duyệt yêu cầu) */
  ['pointerdown', 'keydown', 'touchend'].forEach(function (ev) { document.addEventListener(ev, function () { if (!isOff()) getCtx(); }, { passive: true }); });

  function tone(c, f, t0, dur, type, vol, f2) {
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || .3, t0 + .012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + .03);
  }
  function noise(c, t0, dur, vol, hp) {
    var n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), i;
    for (i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; f.type = 'highpass'; f.frequency.value = hp || 5000; g.gain.value = vol || .08;
    s.connect(f); f.connect(g); g.connect(master); s.start(t0);
  }
  var last = 0;
  function guard(ms) { var n = Date.now(); if (n - last < (ms || 120)) return false; last = n; return true; }

  var SFX = {
    /* đúng: hai nốt chuông đi lên + lấp lánh */
    ok: function () {
      var c = getCtx(); if (!c || !guard()) return; var t = c.currentTime + .01;
      tone(c, 659.25, t, .22, 'sine', .32); tone(c, 1318.5, t, .22, 'sine', .07);
      tone(c, 987.77, t + .11, .5, 'sine', .34); tone(c, 1975.5, t + .11, .4, 'sine', .08);
      tone(c, 1318.5, t + .2, .55, 'triangle', .16);
      noise(c, t + .12, .25, .025, 7000);
    },
    /* sai: hai nốt trầm đi xuống, nhẹ nhàng (không chói tai) */
    bad: function () {
      var c = getCtx(); if (!c || !guard()) return; var t = c.currentTime + .01;
      tone(c, 233, t, .2, 'triangle', .32, 190); tone(c, 175, t + .16, .36, 'triangle', .3, 130);
      tone(c, 116, t + .16, .34, 'sine', .22);
    },
    /* chúc mừng: pct >= 70 kèn mừng + pháo giấy; 40–69 vui vừa; còn lại động viên nhẹ */
    done: function (pct) {
      var c = getCtx(); if (!c) return; last = 0; var t = c.currentTime + .02;
      if (pct == null) pct = 100;
      if (pct >= 70) {
        var N = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
        N.forEach(function (f, i) {
          var tt = t + i * .11, len = i === N.length - 1 ? .9 : .2;
          tone(c, f, tt, len, 'triangle', .26); tone(c, f * 2, tt, len, 'sine', .07);
        });
        [523.25, 659.25, 783.99, 1046.5].forEach(function (f) { tone(c, f, t + .78, 1.1, 'sine', .15); });
        for (var k = 0; k < 6; k++) { noise(c, t + .75 + k * .09, .22, .05, 4500 + k * 600); tone(c, 1568 + k * 220, t + .8 + k * .09, .25, 'sine', .07); }
      } else if (pct >= 40) {
        [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(c, f, t + i * .12, i === 3 ? .6 : .18, 'triangle', .24); });
        noise(c, t + .4, .25, .03, 6000);
      } else {
        [392, 523.25, 659.25].forEach(function (f, i) { tone(c, f, t + i * .16, i === 2 ? .7 : .22, 'sine', .26); });
      }
    },
    /* âm thanh giao diện (nhẹ, ngắn) */
    tap: function () { var c = getCtx(); if (!c || !guard(45)) return; var t = c.currentTime + .005; tone(c, 880, t, .07, 'sine', .11, 660); tone(c, 1760, t, .05, 'sine', .03); },
    pop: function () { var c = getCtx(); if (!c || !guard(60)) return; var t = c.currentTime + .005; tone(c, 420, t, .12, 'sine', .2, 900); tone(c, 1200, t + .05, .1, 'triangle', .06); },
    tab: function () { var c = getCtx(); if (!c || !guard(80)) return; var t = c.currentTime + .005; tone(c, 523.25, t, .1, 'triangle', .12); tone(c, 784, t + .06, .16, 'sine', .13); noise(c, t, .12, .02, 6500); },
    flip: function () { var c = getCtx(); if (!c || !guard(120)) return; var t = c.currentTime + .005; noise(c, t, .16, .06, 1800); tone(c, 300, t, .14, 'triangle', .1, 620); tone(c, 1400, t + .1, .1, 'sine', .05); },
    open: function () { var c = getCtx(); if (!c || !guard(150)) return; var t = c.currentTime + .005; [523.25, 659.25, 880, 1318.5].forEach(function (f, i) { tone(c, f, t + i * .06, .3, 'sine', .1); }); noise(c, t, .3, .03, 7000); },
    close: function () { var c = getCtx(); if (!c || !guard(150)) return; var t = c.currentTime + .005; tone(c, 784, t, .1, 'sine', .1, 523); tone(c, 523.25, t + .07, .16, 'sine', .09); },
    toggle: function () { var c = getCtx(); if (!c || !guard(80)) return; var t = c.currentTime + .005; tone(c, 660, t, .06, 'square', .05); tone(c, 990, t + .05, .09, 'sine', .1); },
    sparkle: function () { var c = getCtx(); if (!c || !guard(200)) return; var t = c.currentTime + .005; [1568, 1976, 2349, 2637].forEach(function (f, i) { tone(c, f, t + i * .05, .18, 'sine', .05); }); },
    enabled: function () { return true; }
  };
  window.AnsSFX = SFX;

  /* ---- gắn tự động vào thanh Đúng/Sai và màn tổng kết ---- */
  function watchInfo(el) {
    if (el._sfx) return; el._sfx = true; var was = !el.hidden;
    new MutationObserver(function () {
      var vis = !el.hidden;
      if (vis && !was) setTimeout(function () { if (el.hidden) return; el.classList.contains('bad') ? SFX.bad() : SFX.ok(); }, 0);
      was = vis;
    }).observe(el, { attributes: true, attributeFilter: ['hidden'] });
  }
  function watchEnd(el, pctSel) {
    if (!el || el._sfx) return; el._sfx = true; var was = !el.hidden;
    new MutationObserver(function () {
      var vis = !el.hidden;
      if (vis && !was) setTimeout(function () { var p = document.querySelector(pctSel); SFX.done(p ? parseInt(p.textContent, 10) : 100); }, 350);
      was = vis;
    }).observe(el, { attributes: true, attributeFilter: ['hidden'] });
  }
  function init() {
    document.querySelectorAll('.mt-info').forEach(watchInfo);
    ['ls', 'ty', 'rx', 'mt', 'qg', 'sp'].forEach(function (p) { watchEnd(document.getElementById(p + '-end'), '#' + p + '-pct'); });
    var ex = document.getElementById('ex-scrResult');
    if (ex && !ex._sfx) {
      ex._sfx = true; var was = !ex.classList.contains('xhide');
      new MutationObserver(function () {
        var vis = !ex.classList.contains('xhide');
        if (vis && !was) setTimeout(function () { var r = document.getElementById('ex-resRaw'); SFX.done(r ? Math.round(parseInt(r.textContent, 10) / 50 * 100) : 100); }, 350);
        was = vis;
      }).observe(ex, { attributes: true, attributeFilter: ['class'] });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

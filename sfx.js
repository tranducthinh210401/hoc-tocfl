/* Âm thanh đúng / sai / chúc mừng — tổng hợp bằng Web Audio, không cần file âm thanh.
   Tự gắn vào các thanh báo Đúng/Sai (.mt-info) và các màn tổng kết; các chức năng khác gọi window.AnsSFX.ok() / bad() / done(pct). */
(function () {
  'use strict';
  var KEY = 'sfx_off', ctx = null, master = null;
  function isOff() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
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
    enabled: function () { return !isOff(); },
    set: function (on) { try { localStorage.setItem(KEY, on ? '0' : '1'); } catch (e) {} paintBtn(); if (on) { var c = getCtx(); if (c) SFX.ok(); } },
    toggle: function () { SFX.set(isOff()); }
  };
  window.AnsSFX = SFX;

  /* ---- nút bật/tắt âm ---- */
  var btn = null;
  function paintBtn() {
    if (!btn) return; var off = isOff();
    btn.textContent = off ? '🔇' : '🔊'; btn.title = off ? 'Âm thanh đúng/sai: đang tắt' : 'Âm thanh đúng/sai: đang bật';
    btn.setAttribute('aria-pressed', off ? 'false' : 'true'); btn.setAttribute('aria-label', btn.title);
  }
  function mkBtn() {
    var st = document.createElement('style');
    st.textContent = '.sfx-btn{appearance:none;border:0;cursor:pointer;display:block;width:34px;height:28px;margin:8px auto 0;border-radius:99px;font-size:15px;line-height:28px;padding:0;background:var(--surface,#fff);box-shadow:0 0 0 1.5px var(--border,rgba(0,0,0,.12)),0 2px 6px rgba(0,0,0,.08)}.sfx-btn:hover{transform:scale(1.08)}.sfx-btn.fl{position:fixed;left:10px;bottom:10px;z-index:90;margin:0}';
    document.head.appendChild(st);
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'sfx-btn';
    btn.addEventListener('click', function () { SFX.toggle(); });
    var sw = document.querySelector('.theme-sw');
    if (sw && sw.parentNode) sw.insertAdjacentElement('afterend', btn); else { btn.classList.add('fl'); document.body.appendChild(btn); }
    paintBtn();
  }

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
    mkBtn();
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

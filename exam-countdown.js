/* Ngày thi mục tiêu: thẻ đếm ngược ở Trang chủ, nằm ngay dưới thẻ chuỗi. Lưu theo tài khoản (khóa acc_exam, đồng bộ). */
(function () {
  'use strict';
  var KEY = 'acc_exam';
  /* Hạng mục tiêu theo thứ tự từ cao xuống thấp, kiểu bảng xếp hạng game */
  var RANKS = [
    { k: 'C2', n: 'Thách Đấu', d: 'Thành thạo', a: '#ffe08a', b: '#ff5a4a', g: '#ffb347', w: 3, crown: 2 },
    { k: 'C1', n: 'Kim Cương', d: 'Cao cấp', a: '#b8e4ff', b: '#6a5cff', g: '#7fb8ff', w: 3, crown: 1 },
    { k: 'B2', n: 'Bạch Kim', d: 'Trung cao', a: '#a6f5e6', b: '#1fa39a', g: '#4fe0cf', w: 2, crown: 0 },
    { k: 'B1', n: 'Vàng', d: 'Trung cấp', a: '#ffe69a', b: '#d9960b', g: '#ffc940', w: 2, crown: 0 },
    { k: 'A2', n: 'Bạc', d: 'Cơ bản', a: '#eef2f8', b: '#8996ad', g: '#c9d3e6', w: 1, crown: 0 },
    { k: 'A1', n: 'Đồng', d: 'Sơ cấp', a: '#f0b27a', b: '#8a4f24', g: '#d98a4c', w: 0, crown: 0 }
  ];
  function rank(k) { for (var i = 0; i < RANKS.length; i++) if (RANKS[i].k === k) return RANKS[i]; return null; }
  var uid = 0;
  function emblem(r, size) {
    var id = 'rk' + (++uid), w = '', i;
    for (i = 0; i < r.w; i++) {
      var y = 40 + i * 9, sp = 15 + i * 7, up = 6 + i * 2;
      var pL = 'M50 ' + y + ' C ' + (50 - sp) + ' ' + (y - up) + ', ' + (50 - sp - 10) + ' ' + (y - up - 3) + ', ' + (50 - sp - 17) + ' ' + (y - up - 12) + ' C ' + (50 - sp - 10) + ' ' + (y + 3) + ', ' + (50 - sp + 2) + ' ' + (y + 7) + ', 50 ' + (y + 10) + 'Z';
      var pR = 'M50 ' + y + ' C ' + (50 + sp) + ' ' + (y - up) + ', ' + (50 + sp + 10) + ' ' + (y - up - 3) + ', ' + (50 + sp + 17) + ' ' + (y - up - 12) + ' C ' + (50 + sp + 10) + ' ' + (y + 3) + ', ' + (50 + sp - 2) + ' ' + (y + 7) + ', 50 ' + (y + 10) + 'Z';
      w += '<path class="wg wl" style="animation-delay:' + (i * .15) + 's" d="' + pL + '" fill="url(#' + id + 'w)" opacity="' + (.95 - i * .12) + '"/><path class="wg wr" style="animation-delay:' + (i * .15) + 's" d="' + pR + '" fill="url(#' + id + 'w)" opacity="' + (.95 - i * .12) + '"/>';
    }
    var crown = r.crown ? '<path d="M33 30 L38 14 L45 24 L50 10 L55 24 L62 14 L67 30Z" fill="url(#' + id + 'c)" stroke="#fff6" stroke-width="1"/><circle cx="50" cy="12" r="2.4" fill="#fff"/>' : '';
    var flame = r.crown === 2 ? '<path class="fl" d="M50 2 C44 12 40 14 42 22 C46 18 48 20 50 26 C52 20 54 18 58 22 C60 14 56 12 50 2Z" fill="#ff7a45" opacity=".85"/>' : '';
    return '<svg class="ex-em" viewBox="0 0 100 100" width="' + size + '" height="' + size + '" aria-hidden="true"><defs>' +
      '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + r.a + '"/><stop offset="1" stop-color="' + r.b + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + r.a + '"/><stop offset="1" stop-color="' + r.b + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="1" stop-color="#f2a900"/></linearGradient>' +
      '<clipPath id="' + id + 'k"><path d="M50 30 L72 46 L64 76 L50 86 L36 76 L28 46Z"/></clipPath></defs>' +
      '<circle class="au" cx="50" cy="55" r="38" fill="' + r.g + '" opacity=".3"/><ellipse class="sh2" cx="50" cy="90" rx="26" ry="5" fill="' + r.g + '" opacity=".4"/>' + w + flame + crown +
      '<path d="M50 30 L72 46 L64 76 L50 86 L36 76 L28 46Z" fill="url(#' + id + 'g)" stroke="rgba(255,255,255,.7)" stroke-width="2"/>' +
      '<g clip-path="url(#' + id + 'k)"><rect class="shn" x="-30" y="20" width="16" height="80" fill="#fff" opacity=".55" transform="rotate(25 50 55)"/></g>' +
      (r.w >= 2 ? '<g class="orb"><path d="M50 8 l1.6 4.4 4.4 1.6 -4.4 1.6 -1.6 4.4 -1.6 -4.4 -4.4 -1.6 4.4 -1.6z" fill="#fff"/></g>' : '') +
      (r.w >= 3 ? '<g class="orb o2"><circle cx="50" cy="96" r="2.2" fill="' + r.a + '"/></g>' : '') +
      '<path d="M50 30 L72 46 L50 56 L28 46Z" fill="#fff" opacity=".28"/><path d="M50 56 L64 76 L50 86 L36 76Z" fill="#000" opacity=".12"/>' +
      '<text x="50" y="68" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="20" fill="#fff" stroke="' + r.b + '" stroke-width="1.2" paint-order="stroke">' + r.k + '</text>' +
      '<path class="sp" d="M78 26 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z" fill="#fff"/></svg>';
  }
  var reduce = matchMedia('(prefers-reduced-motion:reduce)').matches, tick = 0, card;
  function get() { try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && o.d ? o : null; } catch (e) { return null; } }
  function put(o) {
    var v = o ? JSON.stringify(o) : '';
    if (window.ACC_SYNC) window.ACC_SYNC.set(KEY, v); else { try { localStorage.setItem(KEY, v); } catch (e) {} render(); }
  }
  function target(o) { var p = o.d.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 8, 0, 0).getTime(); }
  function snd(n) { try { window.AnsSFX && window.AnsSFX[n] && window.AnsSFX[n](); } catch (e) {} }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtDate(o) { var p = o.d.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }

  var css = '\
.ex-cd{--ec:#7b5cd6;--ec2:#b79cf5;position:relative;margin:12px 0 6px;border-radius:26px;padding:18px 20px;overflow:hidden;color:var(--text);\
background:linear-gradient(135deg,color-mix(in srgb,var(--ec) 12%,var(--surface)),var(--surface) 65%);border:1.5px solid color-mix(in srgb,var(--ec) 30%,var(--border-soft));box-shadow:var(--shadow-sm,0 6px 22px rgba(0,0,0,.08));text-align:left}\
.ex-cd.empty{border-style:dashed;background:color-mix(in srgb,var(--ec) 8%,var(--surface))}\
.ex-cd.t30{--ec:#e8930c;--ec2:#ffcf6b}.ex-cd.t7{--ec:#e5484d;--ec2:#ff9aa0}.ex-cd.t0{--ec:#e5a50a;--ec2:#ffe08a}.ex-cd.past{--ec:#8a8fa0;--ec2:#c7cad6}\
.ex-in{position:relative;z-index:1;display:grid;grid-template-columns:auto 1fr auto auto;grid-template-areas:\'ic t u s\' \'bar bar bar bar\';gap:12px 18px;align-items:center}\
.ex-ic{grid-area:ic}.ex-t{grid-area:t}.ex-units{grid-area:u}.ex-side{grid-area:s}.ex-bar{grid-area:bar}.ex-cta{grid-area:u / u / u / s}\
.ex-ic{width:68px;height:68px;border-radius:20px;display:grid;place-items:center;background:var(--surface);box-shadow:0 4px 14px color-mix(in srgb,var(--ec) 30%,transparent)}\
.ex-ic svg{width:44px;height:44px;overflow:visible}\
.ex-ic .r1{transform-origin:22px 22px;animation:exPulse 2.4s ease-in-out infinite}.ex-ic .r2{transform-origin:22px 22px;animation:exPulse 2.4s ease-in-out .3s infinite}\
.ex-ic .arr{transform-origin:22px 22px;animation:exSpin 6s linear infinite}\
@keyframes exPulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.1);opacity:.7}}@keyframes exSpin{to{transform:rotate(360deg)}}\
.ex-t h3{margin:0;font-size:19px;font-weight:800;color:var(--ec);letter-spacing:-.01em}\
.ex-t p{margin:4px 0 0;font-size:14px;line-height:1.5;color:var(--text-secondary);max-width:520px}\
.ex-btn{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:8px;padding:12px 22px;border-radius:16px;font-weight:800;font-size:15px;color:#fff;background:var(--ec);box-shadow:0 4px 0 color-mix(in srgb,var(--ec) 65%,#000);transition:transform .12s,box-shadow .12s}\
.ex-btn:hover{transform:translateY(-1px)}.ex-btn:active{transform:translateY(3px);box-shadow:0 1px 0 color-mix(in srgb,var(--ec) 65%,#000)}\
.ex-btn:focus-visible,.ex-mini:focus-visible{outline:3px solid color-mix(in srgb,var(--ec) 45%,transparent);outline-offset:2px}\
.ex-btn svg{width:18px;height:18px}\
.ex-units{display:flex;gap:8px}\
.ex-u{min-width:62px;padding:8px 6px 6px;border-radius:16px;text-align:center;background:var(--surface);border:1px solid color-mix(in srgb,var(--ec) 25%,var(--border-soft));box-shadow:0 3px 10px color-mix(in srgb,var(--ec) 14%,transparent)}\
.ex-u b{display:block;font-size:28px;line-height:1.05;font-weight:800;font-variant-numeric:tabular-nums;color:var(--ec)}\
.ex-u span{font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--text-tertiary)}\
.ex-u.big b{font-size:36px}.ex-u.sec b.pop{animation:exPop .45s cubic-bezier(.2,1.6,.4,1)}\
@keyframes exPop{0%{transform:scale(.7);opacity:.4}100%{transform:none;opacity:1}}\
.ex-bar{height:9px;border-radius:99px;background:color-mix(in srgb,var(--ec) 14%,transparent);overflow:hidden;position:relative}\
.ex-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--ec),var(--ec2),var(--ec));background-size:200% 100%;animation:exFlow 3s linear infinite;transition:width 1s cubic-bezier(.2,.8,.2,1)}\
@keyframes exFlow{to{background-position:-200% 0}}\
.ex-side{display:flex;flex-direction:column;gap:6px;align-items:flex-end}\
.ex-mini{all:unset;cursor:pointer;font-size:12.5px;font-weight:700;color:var(--text-secondary);padding:4px 8px;border-radius:8px}.ex-mini:hover{background:color-mix(in srgb,var(--ec) 12%,transparent);color:var(--ec)}\
.ex-sp{position:absolute;inset:0;pointer-events:none;z-index:0}\
.ex-cd.t7 .ex-ic,.ex-cd.t0 .ex-ic{animation:exShake 2.6s ease-in-out infinite}@keyframes exShake{0%,86%,100%{transform:none}90%{transform:rotate(-8deg)}94%{transform:rotate(8deg)}97%{transform:rotate(-4deg)}}\
.ex-cd.t0{animation:exGlow 1.8s ease-in-out infinite}@keyframes exGlow{0%,100%{box-shadow:0 0 0 0 color-mix(in srgb,var(--ec) 45%,transparent)}50%{box-shadow:0 0 0 8px transparent}}\
.ex-ov{position:fixed;inset:0;z-index:9750;display:grid;place-items:center;padding:16px;background:rgba(20,16,40,.5);backdrop-filter:blur(4px);animation:exFade .25s ease}\
@keyframes exFade{from{opacity:0}}\
.ex-md{width:min(380px,100%);border-radius:26px;padding:22px 20px 18px;background:var(--surface);color:var(--text);border:1px solid var(--border-soft);box-shadow:0 20px 60px rgba(0,0,0,.35);animation:exUp .45s cubic-bezier(.2,1.3,.4,1);text-align:left}\
@keyframes exUp{from{opacity:0;transform:translateY(24px) scale(.92)}}\
.ex-md h3{margin:0 0 4px;font-size:20px;font-weight:800;color:#7b5cd6}.ex-md p{margin:0 0 14px;font-size:14px;color:var(--text-secondary)}\
.ex-md label{display:block;margin:10px 0 6px;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--text-tertiary)}\
.ex-md input,.ex-md select{width:100%;box-sizing:border-box;height:48px;padding:0 14px;border-radius:14px;border:1.5px solid var(--border-soft);background:var(--surface-2,var(--surface));color:var(--text);font:600 16px system-ui,sans-serif}\
.ex-md input:focus,.ex-md select:focus{outline:none;border-color:#7b5cd6;box-shadow:0 0 0 3px rgba(123,92,214,.25)}\
.ex-chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.ex-chips button{all:unset;cursor:pointer;padding:7px 12px;border-radius:99px;font-size:13px;font-weight:700;background:rgba(123,92,214,.12);color:#7b5cd6}\
.ex-chips button:hover{background:rgba(123,92,214,.22)}\
.ex-act{display:flex;gap:10px;margin-top:18px}.ex-act .ex-btn{flex:1;justify-content:center;--ec:#7b5cd6}.ex-act .ex-btn.ghost{background:transparent;color:var(--text-secondary);box-shadow:inset 0 0 0 1.5px var(--border-soft)}\
.ex-cal{margin-top:6px;border-radius:18px;padding:10px 10px 8px;background:var(--surface-2,rgba(120,120,160,.06));border:1px solid var(--border-soft)}\
.ex-ch{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}.ex-ch b{font-size:15.5px;font-weight:800;text-transform:capitalize}\
.ex-ch button{all:unset;cursor:pointer;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;font-size:18px;font-weight:800;color:#7b5cd6;transition:background .15s,transform .15s}\
.ex-ch button:hover{background:rgba(123,92,214,.14)}.ex-ch button:active{transform:scale(.88)}.ex-ch button[disabled]{opacity:.25;pointer-events:none}\
.ex-gd{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center}.ex-gd.fx{animation:exMon .3s ease}@keyframes exMon{from{opacity:0;transform:translateX(var(--dx,12px))}}\
.ex-wd{font-size:11px;font-weight:800;color:var(--text-tertiary);padding:4px 0}\
.ex-gd button{all:unset;cursor:pointer;aspect-ratio:1;border-radius:11px;display:grid;place-items:center;font-size:14.5px;font-weight:700;color:var(--text);transition:background .12s,transform .12s}\
.ex-gd button:hover{background:rgba(123,92,214,.16);transform:scale(1.08)}\
.ex-gd button.td{box-shadow:inset 0 0 0 1.5px #f2b84b}.ex-gd button.sel{background:linear-gradient(135deg,#9a7be8,#7b5cd6);color:#fff;box-shadow:0 3px 10px rgba(123,92,214,.5);animation:exSel .35s cubic-bezier(.2,1.6,.4,1)}\
@keyframes exSel{0%{transform:scale(.6)}100%{transform:scale(1)}}.ex-gd button.dis{opacity:.28;pointer-events:none}.ex-gd button:focus-visible{outline:2px solid #7b5cd6}\
.ex-pick{margin:8px 2px 0;font-size:13.5px;font-weight:700;color:#7b5cd6;min-height:20px}\
.ex-md{max-height:92vh;overflow:auto;overscroll-behavior:contain}\
.ex-rk{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}\
.ex-rk button{all:unset;box-sizing:border-box;cursor:pointer;position:relative;padding:8px 4px 8px;border-radius:16px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:1px;background:var(--surface-2,rgba(120,120,160,.06));border:1.5px solid var(--border-soft);transition:transform .18s cubic-bezier(.3,1.5,.5,1),box-shadow .2s,border-color .2s}\
.ex-rk button:hover{transform:translateY(-3px)}.ex-rk button:focus-visible{outline:2px solid var(--rc);outline-offset:2px}\
.ex-rk b{font-size:13px;font-weight:800;line-height:1.15;color:var(--text)}.ex-rk small{font-size:10.5px;font-weight:600;color:var(--text-tertiary)}\
.ex-rk button.on{border-color:var(--rc);background:color-mix(in srgb,var(--rc) 14%,var(--surface));box-shadow:0 0 0 2px color-mix(in srgb,var(--rc) 35%,transparent),0 8px 22px color-mix(in srgb,var(--rc) 45%,transparent);animation:exRk .5s cubic-bezier(.2,1.6,.4,1)}\
.ex-rk button.on b{color:var(--rc)}@keyframes exRk{0%{transform:scale(.9)}100%{transform:scale(1)}}\
.ex-em{overflow:visible;filter:drop-shadow(0 3px 6px rgba(0,0,0,.25))}.ex-em .sp{transform-origin:82px 32px;animation:exTw 2.2s ease-in-out infinite}.ex-em .fl{transform-origin:50px 24px;animation:exFl .9s ease-in-out infinite alternate}.ex-em .wg{transform-origin:50px 50px;animation:exWg 3s ease-in-out infinite}\
@keyframes exTw{0%,100%{transform:scale(.4) rotate(0);opacity:.3}50%{transform:scale(1.2) rotate(45deg);opacity:1}}@keyframes exFl{to{transform:scaleY(1.18) translateY(-2px);opacity:1}}@keyframes exWg{0%,100%{transform:rotate(0)}50%{transform:rotate(2deg)}}\
.ex-rk button.on .ex-em{animation:exFloat 2.4s ease-in-out infinite}@keyframes exFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}\
.ex-ic.rk{background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--rc) 28%,var(--surface)),var(--surface))}.ex-ic.rk svg{width:58px;height:58px}\
.ex-em .au{transform-origin:50px 55px;animation:exAu 2.8s ease-in-out infinite}@keyframes exAu{0%,100%{transform:scale(.85);opacity:.22}50%{transform:scale(1.08);opacity:.5}}\
.ex-em .shn{animation:exShn 3.2s ease-in-out infinite}@keyframes exShn{0%,55%{transform:translateX(0)}100%{transform:translateX(130px)}}\
.ex-em .orb{transform-origin:50px 55px;animation:exOrb 5s linear infinite}.ex-em .orb.o2{animation-duration:3.4s;animation-direction:reverse}@keyframes exOrb{to{transform:rotate(360deg)}}\
.ex-em .wg{animation:none}.ex-em .wl{transform-origin:50px 55px;animation:exFlapL 2.4s ease-in-out infinite}.ex-em .wr{transform-origin:50px 55px;animation:exFlapR 2.4s ease-in-out infinite}\
@keyframes exFlapL{0%,100%{transform:rotate(0)}50%{transform:rotate(-7deg)}}@keyframes exFlapR{0%,100%{transform:rotate(0)}50%{transform:rotate(7deg)}}\
.ex-rk button{animation:exTile .55s cubic-bezier(.2,1.5,.4,1) both;animation-delay:calc(var(--i,0)*70ms + .15s)}@keyframes exTile{from{opacity:0;transform:translateY(16px) scale(.8)}}\
.ex-rk button .ex-em{animation:exFloat 3s ease-in-out infinite;animation-delay:calc(var(--i,0)*-.4s)}\
.ex-rk button:hover .ex-em{animation-duration:1s}\
.ex-gd button{animation:exDay .4s ease both;animation-delay:calc(var(--n,0)*14ms)}@keyframes exDay{from{opacity:0;transform:scale(.6)}}\
.ex-gd.fx button{animation-delay:calc(var(--n,0)*10ms)}\
.ex-md h3{display:flex;align-items:center;gap:6px}.ex-md h3 .em{display:inline-block;animation:exBob 1.6s ease-in-out infinite}@keyframes exBob{0%,100%{transform:rotate(-10deg) scale(1)}50%{transform:rotate(10deg) scale(1.15)}}\
.ex-pick{animation:exFade .4s ease}.ex-ch b{display:inline-block;animation:exFade .35s ease}\
.ex-act .ex-btn:not(.ghost){background-image:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.35) 50%,transparent 70%);background-size:250% 100%;background-repeat:no-repeat;animation:exBtn 3.2s ease-in-out infinite}@keyframes exBtn{0%{background-position:150% 0}60%,100%{background-position:-50% 0}}\
.ex-t h3{background:linear-gradient(100deg,var(--ec) 40%,var(--ec2) 50%,var(--ec) 60%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:exTxt 4.5s linear infinite}@keyframes exTxt{to{background-position:-250% 0}}\
.ex-cd{animation:exCardIn .6s cubic-bezier(.2,1,.3,1)}@keyframes exCardIn{from{opacity:0;transform:translateY(14px)}}\
.ex-u{animation:exFloat 4s ease-in-out infinite}.ex-u:nth-child(2){animation-delay:-.7s}.ex-u:nth-child(3){animation-delay:-1.4s}.ex-u:nth-child(4){animation-delay:-2.1s}\
.ex-ic{animation:exFloat 3.4s ease-in-out infinite}\
@media(max-width:860px){.ex-in{grid-template-columns:auto 1fr;grid-template-areas:\'ic t\' \'u u\' \'s s\' \'bar bar\'}.ex-cta{grid-area:s}.ex-side{flex-direction:row;justify-content:space-between;align-items:center}.ex-units{justify-content:space-between}.ex-u{flex:1;min-width:0}.ex-u b{font-size:24px}.ex-u.big b{font-size:30px}.ex-btn{width:100%;justify-content:center}}\
@media(prefers-reduced-motion:reduce){.ex-cd *,.ex-md,.ex-ov{animation:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var ICON = '<svg viewBox="0 0 44 44" aria-hidden="true"><circle class="r1" cx="22" cy="22" r="18" fill="none" stroke="#7b5cd6" stroke-width="4"/><circle class="r2" cx="22" cy="22" r="10" fill="none" stroke="#b79cf5" stroke-width="4"/><circle cx="22" cy="22" r="3.5" fill="#e57f9f"/><g class="arr"><path d="M22 22 L36 8" stroke="#f2b84b" stroke-width="3" stroke-linecap="round"/><path d="M36 8 l-1 6 M36 8 l-6 1" stroke="#f2b84b" stroke-width="3" stroke-linecap="round"/></g></svg>';
  var CAL = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2H7zm-2 8h14v10H5V10z"/></svg>';

  function sparkles() {
    var cv = card.querySelector('.ex-sp'); if (!cv || reduce) return;
    var W = card.clientWidth, H = card.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; var x = cv.getContext('2d'); x.scale(dpr, dpr);
    var col = getComputedStyle(card).getPropertyValue('--ec2').trim() || '#b79cf5', ps = [], i;
    for (i = 0; i < 16; i++) ps.push({ x: Math.random() * W, y: Math.random() * H, r: 1.5 + Math.random() * 2.5, p: Math.random() * 6.28, s: .6 + Math.random() * 1.2 });
    var run = function (t) {
      if (!document.body.contains(cv)) return; x.clearRect(0, 0, W, H);
      ps.forEach(function (q) { var a = .25 + .75 * Math.abs(Math.sin(t / 1000 * q.s + q.p)); x.globalAlpha = a * .8; x.fillStyle = col; x.beginPath();
        for (var j = 0; j < 8; j++) { var rr = j % 2 ? q.r * .45 : q.r * 1.7; x.lineTo(q.x + Math.cos(j * .785) * rr, q.y + Math.sin(j * .785) * rr); } x.closePath(); x.fill(); });
      requestAnimationFrame(run);
    }; requestAnimationFrame(run);
  }

  function render() {
    if (!card) return; clearInterval(tick);
    var o = get();
    if (!o) {
      card.className = 'ex-cd empty';
      card.innerHTML = '<div class="ex-in"><div class="ex-ic">' + ICON + '</div><div class="ex-t"><h3>Ngày thi mục tiêu</h3><p>Có ngày thi, việc học có đích đến. Đồng hồ đếm ngược sẽ hiện ở đầu Trang chủ.</p></div><div class="ex-cta"><button type="button" class="ex-btn" data-ex="set">' + CAL + 'Chọn ngày thi</button></div></div>';
      return;
    }
    var T = target(o);
    var rkk = rank(o.lv);
    card.innerHTML = '<canvas class="ex-sp" aria-hidden="true"></canvas><div class="ex-in"><div class="ex-ic' + (rkk ? ' rk" style="--rc:' + rkk.b : '') + '">' + (rkk ? emblem(rkk, 58) : ICON) + '</div><div class="ex-t"><h3 id="ex-h"></h3><p id="ex-p"></p></div>' +
      '<div class="ex-side"><button type="button" class="ex-mini" data-ex="set">Đổi ngày</button><button type="button" class="ex-mini" data-ex="del">Xóa</button></div>' +
      '<div class="ex-units" id="ex-units" role="timer" aria-label="Đếm ngược tới ngày thi"></div><div class="ex-bar" aria-hidden="true"><i id="ex-bar"></i></div></div>';
    if (!card.dataset.since) card.dataset.since = String(o.s || Date.now());
    var lastS = -1;
    function upd() {
      var ms = T - Date.now(), past = ms <= 0, d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3);
      var cls = 'ex-cd' + (past ? (Date.now() - T < 864e5 ? ' t0' : ' past') : d <= 7 ? ' t7' : d <= 30 ? ' t30' : '');
      if (card.className !== cls) { card.className = cls; sparkles(); }
      var rr = rank(o.lv), lv = rr ? ' · 🎯 Mục tiêu ' + rr.k + ' ' + rr.n : '';
      document.getElementById('ex-h').textContent = past ? (Date.now() - T < 864e5 ? 'Hôm nay là ngày thi!' : 'Đã qua ngày thi') : 'Còn ' + d + ' ngày tới kỳ thi';
      document.getElementById('ex-p').textContent = (past ? (Date.now() - T < 864e5 ? 'Chúc bạn bình tĩnh và làm bài thật tốt. Tilo tin ở bạn! 🍀' : 'Bạn có thể chọn ngày thi mới để tiếp tục mục tiêu.') :
        d > 60 ? 'Còn nhiều thời gian, mỗi ngày một ít là đủ.' : d > 30 ? 'Giữ nhịp đều đặn, điểm danh mỗi ngày nhé.' : d > 7 ? 'Giai đoạn nước rút! Làm thi thử và ôn các từ hay quên.' : 'Sát ngày thi rồi! Ôn lại từ sai và nghỉ ngơi đủ.') + '  📅 ' + fmtDate(o) + lv;
      var u = document.getElementById('ex-units');
      if (past) { u.innerHTML = ''; u.style.display = 'none'; document.getElementById('ex-bar').parentNode.style.display = 'none'; return; }
      var html = [[d, 'Ngày', 'big'], [pad(h), 'Giờ', ''], [pad(m), 'Phút', ''], [pad(s), 'Giây', 'sec']].map(function (x) { return '<div class="ex-u ' + x[2] + '"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('');
      if (lastS < 0) u.innerHTML = html; else { var bs = u.querySelectorAll('b'); [d, pad(h), pad(m), pad(s)].forEach(function (v, i) { if (bs[i].textContent !== String(v)) { bs[i].textContent = v; if (i === 3 && !reduce) { bs[i].classList.remove('pop'); void bs[i].offsetWidth; bs[i].classList.add('pop'); } } }); }
      lastS = s;
      var total = Math.max(1, T - (+card.dataset.since)), pct = Math.max(2, Math.min(100, (1 - ms / total) * 100));
      document.getElementById('ex-bar').style.width = pct + '%';
    }
    upd(); tick = setInterval(function () { if (document.hidden) return; upd(); }, 1000);
  }

  function dlg() {
    var o = get(), today = new Date(), min = today.getFullYear() + '-' + pad(today.getMonth() + 1) + '-' + pad(today.getDate());
    var ov = document.createElement('div'); ov.className = 'ex-ov';
    ov.innerHTML = '<div class="ex-md" role="dialog" aria-modal="true" aria-label="Chọn ngày thi"><h3><span class="em">🎯</span> Chọn ngày thi</h3><p>Ngày bạn dự định thi TOCFL. Có thể đổi bất cứ lúc nào.</p>' +
      '<label>Ngày thi</label><div class="ex-cal" id="ex-cal"><div class="ex-ch"><button type="button" data-m="-1" aria-label="Tháng trước">‹</button><b id="ex-mt"></b><button type="button" data-m="1" aria-label="Tháng sau">›</button></div><div class="ex-gd" id="ex-wd"></div><div class="ex-gd" id="ex-gd" role="grid"></div></div><div class="ex-pick" id="ex-pick" aria-live="polite"></div>' +
      '<label>Mục tiêu bạn muốn đạt</label><div class="ex-rk" id="ex-rk" role="radiogroup" aria-label="Hạng mục tiêu">' + RANKS.map(function (r) { return '<button type="button" role="radio" data-rk="' + r.k + '" aria-checked="false" style="--rc:' + r.b + ';--i:' + RANKS.indexOf(r) + '" title="' + r.k + ' · ' + r.d + '">' + emblem(r, 54) + '<b>' + r.k + ' ' + r.n + '</b><small>' + r.d + '</small></button>'; }).join('') + '</div>' +
      '<div class="ex-act"><button type="button" class="ex-btn ghost" data-x="no">Hủy</button><button type="button" class="ex-btn" data-x="ok">Lưu ngày thi</button></div></div>';
    document.body.appendChild(ov); snd('open');
    var inp = { value: o && o.d >= min ? o.d : '', focus: function () {}, style: {} };
    var base = inp.value ? new Date(+inp.value.slice(0, 4), +inp.value.slice(5, 7) - 1, 1) : new Date(today.getFullYear(), today.getMonth(), 1);
    var goal = o && rank(o.lv) ? o.lv : '';
    function marks() { ov.querySelectorAll('[data-rk]').forEach(function (b) { var on = b.dataset.rk === goal; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); }
    marks();
    var MIN = new Date(today.getFullYear(), today.getMonth(), 1), WD = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    ov.querySelector('#ex-wd').innerHTML = WD.map(function (w) { return '<div class="ex-wd">' + w + '</div>'; }).join('');
    function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function cal(dir) {
      var y = base.getFullYear(), m = base.getMonth(), first = new Date(y, m, 1), lead = (first.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate(), h = '', i;
      ov.querySelector('#ex-mt').textContent = 'Tháng ' + (m + 1) + ', ' + y;
      ov.querySelector('[data-m="-1"]').disabled = base <= MIN;
      for (i = 0; i < lead; i++) h += '<span></span>';
      for (i = 1; i <= days; i++) { var k = y + '-' + pad(m + 1) + '-' + pad(i), c = (k < min ? 'dis ' : '') + (k === min ? 'td ' : '') + (k === inp.value ? 'sel' : '');
        h += '<button type="button" style="--n:' + (lead + i) + '" class="' + c + '" data-day="' + k + '" aria-label="' + i + '/' + (m + 1) + '/' + y + '"' + (k === inp.value ? ' aria-pressed="true"' : '') + '>' + i + '</button>'; }
      var g = ov.querySelector('#ex-gd'); g.innerHTML = h;
      if (dir) { g.style.setProperty('--dx', dir * 14 + 'px'); g.classList.remove('fx'); void g.offsetWidth; g.classList.add('fx'); }
      pick();
    }
    function pick() {
      var el = ov.querySelector('#ex-pick'); if (!inp.value) { el.textContent = 'Chạm vào một ngày trong lịch'; return; }
      var t = new Date(+inp.value.slice(0, 4), +inp.value.slice(5, 7) - 1, +inp.value.slice(8, 10)), n = Math.floor((target({ d: inp.value }) - Date.now()) / 864e5);
      el.textContent = '📅 ' + ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'][t.getDay()] + ', ' + pad(t.getDate()) + '/' + pad(t.getMonth() + 1) + '/' + t.getFullYear() + (n < 0 ? ' (hôm nay)' : ' · còn ' + n + ' ngày');
    }
    cal();
    function close() { ov.remove(); snd('close'); }
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('[data-x="no"]')) return close();
      var mv = e.target.closest('[data-m]'); if (mv) { base = new Date(base.getFullYear(), base.getMonth() + +mv.dataset.m, 1); cal(+mv.dataset.m); snd('tap'); return; }
      var dy = e.target.closest('[data-day]'); if (dy) { inp.value = dy.dataset.day; cal(); snd('tap'); return; }
      var rk = e.target.closest('[data-rk]'); if (rk) { goal = goal === rk.dataset.rk ? '' : rk.dataset.rk; marks(); snd(goal ? 'sparkle' : 'tap'); return; }
      if (e.target.closest('[data-x="ok"]')) {
        if (!inp.value || inp.value < min) { var pk = ov.querySelector('#ex-pick'); pk.textContent = 'Hãy chọn một ngày trong lịch'; pk.style.color = '#e5484d'; snd('bad'); return; }
        card.dataset.since = ''; put({ d: inp.value, lv: goal, s: Date.now() });
        close(); snd('sparkle');
      }
    });
    ov.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  var force = false;
  function mount() {
    var wrap = document.querySelector('#panel-home .hm-wrap'); if (!wrap || wrap.querySelector('.ex-cd')) return !!(wrap && wrap.querySelector('.ex-cd'));
    var anchor = wrap.querySelector('.stk-card') || (force ? wrap.querySelector('.hm-hero') : null); if (!anchor) return false;
    card = document.createElement('section'); card.className = 'ex-cd empty'; card.setAttribute('aria-label', 'Ngày thi mục tiêu');
    anchor.insertAdjacentElement('afterend', card); render();
    card.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ex]'); if (!b) return;
      if (b.dataset.ex === 'set') dlg(); else if (b.dataset.ex === 'del' && confirm('Xóa ngày thi mục tiêu?')) { put(null); snd('close'); }
    });
    document.addEventListener('acc-exam', render);
    return true;
  }
  function init() {
    if (mount()) return;
    var wrap = document.querySelector('#panel-home'); if (!wrap) return;
    var mo = new MutationObserver(function () { if (mount()) mo.disconnect(); }); mo.observe(wrap, { childList: true, subtree: true });
    setTimeout(function () { force = true; if (mount()) mo.disconnect(); }, 3000);
  }
  /* streak.js chèn thẻ chuỗi sau khi tải; đợi một nhịp để thẻ này nằm ngay dưới thẻ chuỗi */
  function boot() { setTimeout(init, 0); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.addEventListener('storage', function (e) { if (e.key === KEY) render(); });
})();

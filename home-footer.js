/* Chân trang của Trang chủ: giới thiệu web, lối tắt tới các chức năng, tài khoản & Pro, cài như ứng dụng, nguồn dữ liệu. */
(function () {
  'use strict';
  var ZALO = (window.ACC_GATE && window.ACC_GATE.ZALO) || '0939509695';
  var css = '\
.hf{text-align:left;margin:34px 0 8px;padding:28px 26px 18px;border-radius:24px;position:relative;overflow:hidden;color:var(--text);\
background:linear-gradient(160deg,color-mix(in srgb,var(--c,#6b8cff) 9%,var(--surface)),var(--surface) 60%);border:1px solid var(--border-soft);box-shadow:var(--shadow-sm,0 6px 22px rgba(0,0,0,.08))}\
.hf::before{content:"";position:absolute;left:0;right:0;top:0;height:4px;background:linear-gradient(90deg,#f2b84b,#e57f9f,#b79cf5,#6bb0e0,#8fcf8a,#f2b84b);background-size:200% 100%;animation:hfBar 8s linear infinite}\
@keyframes hfBar{to{background-position:-200% 0}}\
.hf-top{display:flex;gap:18px;align-items:center;flex-wrap:wrap;padding-bottom:18px;border-bottom:1px solid var(--border-soft)}\
.hf-logo{width:58px;height:58px;border-radius:18px;flex:none;display:grid;place-items:center;font-size:30px;background:linear-gradient(145deg,#fff3c4,#f2b84b);box-shadow:0 6px 16px rgba(232,147,12,.35);animation:hfBob 3.6s ease-in-out infinite}\
@keyframes hfBob{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-4px) rotate(3deg)}}\
.hf-top b{display:block;font-size:20px;font-weight:800;letter-spacing:-.01em}\
.hf-top b em{font-style:normal;color:var(--c,#6b8cff)}\
.hf-top p{margin:4px 0 0;font-size:14px;line-height:1.5;color:var(--text-secondary);max-width:560px}\
.hf-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:22px 18px;padding:22px 0 8px}\
.hf h4{margin:0 0 10px;font-size:12px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--text-tertiary)}\
.hf ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}\
.hf li button,.hf li a{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;padding:6px 0;min-height:32px;font-size:14.5px;font-weight:500;color:var(--text-secondary);cursor:pointer;transition:color .15s,transform .15s}\
.hf li button:hover,.hf li a:hover{color:var(--c,#6b8cff);transform:translateX(3px)}\
.hf li button:focus-visible,.hf li a:focus-visible{outline:2px solid var(--c,#6b8cff);outline-offset:2px;border-radius:6px}\
.hf li .pro{font-size:10px;font-weight:800;padding:2px 6px;border-radius:999px;background:linear-gradient(135deg,#f2b84b,#e8930c);color:#3a2500}\
.hf-app{margin-top:16px;padding:16px 18px;border-radius:18px;background:var(--surface-2,rgba(120,120,160,.08));border:1px dashed color-mix(in srgb,var(--c,#6b8cff) 40%,transparent);display:grid;gap:6px;font-size:13.5px;line-height:1.55;color:var(--text-secondary)}\
.hf-app b{color:var(--text);font-size:14.5px}\
.hf-src{margin-top:14px;font-size:12.5px;line-height:1.6;color:var(--text-tertiary)}\
.hf-src a{color:inherit;text-decoration:underline}\
.hf-bot{margin-top:14px;padding-top:14px;border-top:1px solid var(--border-soft);display:flex;gap:10px 18px;flex-wrap:wrap;justify-content:space-between;font-size:12.5px;color:var(--text-tertiary)}\
.hf-bot button{all:unset;cursor:pointer;text-decoration:underline}\
@media(max-width:560px){.hf{padding:22px 18px 14px;border-radius:20px}.hf-grid{grid-template-columns:1fr 1fr}}\
@media(prefers-reduced-motion:reduce){.hf::before,.hf-logo{animation:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function L(tab, label, pro) { return '<li><button type="button" data-hf-tab="' + tab + '">' + label + (pro ? ' <span class="pro">PRO</span>' : '') + '</button></li>'; }
  var html =
    '<div class="hf-top"><div class="hf-logo" aria-hidden="true">🐻</div><div><b>Học TOCFL <em>cùng Tilo</em></b>' +
    '<p>Web học tiếng Trung phồn thể và luyện thi TOCFL cho người Việt: từ điển, thẻ ghi nhớ, ôn tập ngắt quãng, luyện nghe nói, thi thử, và gia sư AI Tilo bên cạnh bạn.</p></div></div>' +
    '<div class="hf-grid">' +
    '<div><h4>Học từ vựng</h4><ul>' + L('dict', 'Từ điển') + L('flash', 'Flashcard') + L('hoc', 'Học theo đợt') + L('srs', 'Ôn tập ngắt quãng') + L('mywords', 'Từ của tôi') + L('list', 'Danh sách từ vựng') + '</ul></div>' +
    '<div><h4>Luyện kỹ năng</h4><ul>' + L('video', 'Học qua video', 1) + L('talk', 'Hội thoại') + L('reflex', 'Luyện phản xạ', 1) + L('listen', 'Nghe viết') + L('type', 'Gõ từ') + L('match', 'Ghép cặp') + L('quiz', 'Quiz') + '</ul></div>' +
    '<div><h4>Thi TOCFL</h4><ul>' + L('exam', 'Thi thử') + L('score', 'Tính điểm') + L('special', 'Trò chơi từ vựng') + '</ul></div>' +
    '<div><h4>Tài khoản</h4><ul>' +
    '<li><button type="button" data-hf="login">Đăng nhập / tài khoản</button></li>' +
    '<li><button type="button" data-hf="pro">Nâng cấp Pro <span class="pro">PRO</span></button></li>' +
    '<li><a href="https://zalo.me/' + ZALO + '" target="_blank" rel="noopener">Nhắn Zalo để lấy mã Pro</a></li>' +
    '<li><button type="button" data-hf="top">Lên đầu trang ↑</button></li></ul></div></div>' +
    '<div class="hf-app"><b>📱 Dùng như một ứng dụng</b><span><b>iPhone / iPad (Safari):</b> bấm nút Chia sẻ → "Thêm vào Màn hình chính".<br><b>Android / máy tính (Chrome, Edge):</b> menu ⋮ → "Cài đặt ứng dụng" hoặc "Thêm vào màn hình chính". Từ vựng đã mở một lần vẫn xem được khi mất mạng.</span></div>' +
    '<p class="hf-src">Nguồn dữ liệu: nghĩa tiếng Việt, ví dụ và cấp độ do Tilo biên soạn theo giáo trình; từ điển dùng <a href="https://language.moe.gov.tw/" target="_blank" rel="noopener">《重編國語辭典修訂本》</a> (Bộ Giáo dục Đài Loan, CC BY-ND 3.0 TW) và <a href="https://cc-cedict.org/" target="_blank" rel="noopener">CC-CEDICT</a> (CC BY-SA 4.0). Web không phải trang chính thức của TOCFL hay Bộ Giáo dục Đài Loan.</p>' +
    '<div class="hf-bot"><span>© 2026 Học TOCFL cùng Tilo</span><button type="button" data-hf="lite" id="hf-lite"></button><span>Tiến độ học được lưu theo tài khoản và đồng bộ giữa các thiết bị</span></div>';

  function mount() {
    var home = document.getElementById('panel-home'); if (!home || home.querySelector('.hf')) return;
    var f = document.createElement('footer'); f.className = 'hf'; f.setAttribute('aria-label', 'Thông tin về web'); f.innerHTML = html; home.appendChild(f);
    f.addEventListener('click', function (e) {
      var b = e.target.closest('[data-hf-tab],[data-hf]'); if (!b) return;
      if (b.dataset.hfTab) { var t = document.querySelector('.tab-btn[data-tab="' + b.dataset.hfTab + '"]'); if (t) { t.click(); window.scrollTo({ top: 0, behavior: 'smooth' }); } return; }
      var k = b.dataset.hf;
      if (k === 'lite') { var P = window.PerfGuard; if (P) { P.set(!P.isLite()); litelbl(); } return; }
      if (k === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
      else if (k === 'login') { var A = window.ACC_API; if (A) { A.loggedIn() ? A.info() : A.login(); } }
      else if (k === 'pro') { var G = window.ACC_GATE; if (G && !G.pro) G.upsell('pro'); else if (G) { var A2 = window.ACC_API; A2 && A2.loggedIn() && A2.info(); } }
    });
  }
  function litelbl() { var b = document.getElementById('hf-lite'), P = window.PerfGuard; if (b && P) b.textContent = P.isLite() ? '⚡ Chế độ nhẹ: đang bật (bấm để tắt)' : '⚡ Chế độ nhẹ: tắt (bấm để bật nếu máy giật)'; }
  document.addEventListener('lite-change', litelbl);
  function mount2() { mount(); litelbl(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount2); else mount2();
})();

/* Ôn tập ngắt quãng (spaced repetition) — © 2026 Học TOCFL cùng Thịnh & Loan
   Thuật toán: SM-2 (SuperMemo 2) biến thể giống Anki: Lại / Khó / Tốt / Dễ, hệ số dễ (ease) 1.3–3.0, khoảng ôn tăng dần.
   Dữ liệu lưu ở localStorage khóa "acc_srs" và được đồng bộ theo tài khoản đăng nhập (xem tai-khoan.js). */
(function(){
'use strict';
var KEY='acc_srs',DAY=86400000,MIN=60000;
var S={cards:{},newPerDay:10,log:{},rs:0};   /* log[yyyy-mm-dd]={r:số lượt ôn,n:từ mới} */
function load(){try{var j=JSON.parse(localStorage.getItem(KEY)||'null');if(j&&j.cards)S=Object.assign(S,j)}catch(e){}}
function save(){S.t=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
load();
function sod(t){var d=new Date(t);d.setHours(0,0,0,0);return d.getTime()}
function dayKey(t){var d=new Date(t||Date.now());return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

/* ---------- Thuật toán ---------- */
/* c: {e: ease, i: khoảng ôn (ngày), n: số lần nhớ liên tiếp, l: số lần quên, d: hạn ôn (ms), t: lần ôn cuối} */
function fresh(w){return {h:w.han,p:w.pinyin||'',m:(w.nghia||'').slice(0,160),w:w.wordTypeLabel||'',x:(w.examples&&w.examples[0])||null,e:2.5,i:0,n:0,l:0,d:Date.now(),t:0,a:Date.now()}}
function preview(c,g){   /* trả về {d: hạn mới, i: số ngày, lbl: nhãn} KHÔNG ghi */
  var now=Date.now(),e=c.e,i=c.i,n=c.n;
  if(g===0){return {d:now+10*MIN,i:0,e:Math.max(1.3,e-0.2),n:0,lapse:1,lbl:'10 phút'}}
  if(g===1){i=n===0?1:Math.max(1,Math.round(i*1.2));e=Math.max(1.3,e-0.15)}
  else if(g===2){i=n===0?1:n===1?3:Math.round(i*e)}
  else {i=n===0?4:n===1?6:Math.round(i*e*1.3);e=Math.min(3,e+0.15)}
  i=Math.min(365,Math.max(1,i));
  return {d:sod(now)+i*DAY,i:i,e:e,n:n+1,lbl:i===1?'1 ngày':i<30?i+' ngày':i<365?Math.round(i/30)+' tháng':'1 năm'}
}
function grade(c,g){
  var p=preview(c,g);c.e=p.e;c.i=p.i;c.n=p.n;c.d=p.d;c.t=Date.now();if(p.lapse)c.l=(c.l||0)+1;
  var k=dayKey();S.log[k]=S.log[k]||{r:0,n:0};S.log[k].r++;
  return c;
}
function due(){var now=Date.now();return Object.keys(S.cards).map(function(k){return S.cards[k]}).filter(function(c){return c.d<=now}).sort(function(a,b){return a.d-b.d})}

/* ---------- Cầu nối với Flashcard: Quên → học lại, Thuộc → tính là "Tốt" (chỉ khi thẻ đã đến hạn) ---------- */
window.SRS={
  fromFlash:function(it,g){
    try{var w=it&&(it.w||it);if(!w||!w.han)return;var c=S.cards[w.han];
      if(!c){c=S.cards[w.han]=fresh(w);var k=dayKey();S.log[k]=S.log[k]||{r:0,n:0};S.log[k].n++}
      if(g==='quen')grade(c,0);else if(c.d<=Date.now())grade(c,2);
      save();refreshBadge()}catch(e){}
  },
  add:function(w){if(!w||!w.han||S.cards[w.han])return false;S.cards[w.han]=fresh(w);var k=dayKey();S.log[k]=S.log[k]||{r:0,n:0};S.log[k].n++;save();refreshBadge();return true},
  reindex:function(){IDX=null},
  count:function(){return due().length}
};

/* ---------- Mọi chức năng khác: làm sai / hết giờ / bỏ lỡ một từ → tự đưa vào lịch ôn (học lại sau 10 phút) ---------- */
var IDX=null;
function normPy(p){return String(p||'').toLowerCase().replace(/\s+/g,'')}
function resolveWord(x){
  if(!x)return null;
  if(x.it&&x.it.han)x=x.it;
  var h=x.han||x.h||(x.w&&x.w.han)||(x.c&&x.c.h)||(x.d&&x.d.han);if(!h)return null;
  if(!IDX&&typeof DATA!=='undefined'){IDX={};DATA.forEach(function(d){if(d.type==='word'&&d.han){(IDX[d.han]=IDX[d.han]||[]).push(d)}})}
  var c=IDX&&IDX[h];if(!c)return null;
  var py=normPy(x.pinyin||x.py||(x.w&&(x.w.pinyin||x.w.py)));
  if(py){for(var i=0;i<c.length;i++){if(normPy(c[i].pinyin)===py)return c[i]}}
  return c[0];
}
var pendingBadge=0;
window.srsMiss=function(x){
  try{
    var w=resolveWord(x);if(!w)return;
    var c=S.cards[w.han];
    if(!c){c=S.cards[w.han]=fresh(w);var k=dayKey();S.log[k]=S.log[k]||{r:0,n:0};S.log[k].n++}
    /* trong 1 phút chỉ tính 1 lần, tránh một từ sai liên tục bị phạt nhiều lần */
    if(c.t&&Date.now()-c.t<MIN&&c.d-Date.now()<=10*MIN&&c.l>0&&c.n===0)return;
    grade(c,0);save();
    if(!pendingBadge){pendingBadge=setTimeout(function(){pendingBadge=0;refreshBadge()},800)}
  }catch(e){}
};

/* ---------- Giao diện ---------- */
var panel=document.getElementById('panel-srs'),root,queue=[],cur=null,shown=false,sess={done:0,again:0};
if(!panel)return;
var css=document.createElement('style');css.textContent=''
+'#panel-srs .sr-wrap{max-width:860px;margin:0 auto;padding:18px 16px 120px;}'
+'#panel-srs h2{margin:0 0 4px;font-size:24px;color:var(--text)}#panel-srs .sr-sub{color:var(--text-secondary);margin:0 0 16px;font-size:14.5px;line-height:1.55}'
+'.sr-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px}'
+'.sr-st{background:var(--surface);border:1px solid var(--border-soft);border-radius:16px;padding:12px 14px}.sr-st b{display:block;font-size:26px;font-weight:800;color:var(--text);line-height:1.1}.sr-st span{font-size:12.5px;color:var(--text-secondary);font-weight:600}'
+'.sr-st.due b{color:var(--c,#2a7fbf)}'
+'.sr-card{background:var(--surface);border:1px solid var(--border-soft);border-radius:20px;padding:16px;margin-bottom:14px}.sr-card h3{margin:0 0 10px;font-size:15.5px;color:var(--text)}'
+'.sr-bars{display:flex;align-items:flex-end;gap:8px;height:96px}.sr-bar{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;height:100%}.sr-bar i{display:block;width:100%;max-width:44px;border-radius:8px 8px 3px 3px;background:var(--c,#2a7fbf);min-height:3px;opacity:.85}.sr-bar em{font-style:normal;font-size:11.5px;color:var(--text-secondary);font-weight:700}.sr-bar u{text-decoration:none;font-size:11.5px;font-weight:800;color:var(--text)}'
+'.sr-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.sr-row select,.sr-row input{height:40px;border-radius:12px;border:1px solid var(--border-soft);background:var(--surface-2,#fff);color:var(--text);padding:0 12px;font:inherit;font-size:14px;min-width:0}.sr-row input[type=number]{width:74px}'
+'.sr-btn{height:42px;padding:0 20px;border-radius:999px;border:0;background:var(--c,#2a7fbf);color:#fff;font:inherit;font-weight:800;font-size:14.5px;cursor:pointer}.sr-btn.ghost{background:var(--surface-2,#f4f6fa);color:var(--text);border:1px solid var(--border-soft)}.sr-btn[disabled]{opacity:.45;cursor:default}'
+'.sr-big{height:50px;font-size:16px;padding:0 30px}'
+'.sr-face{text-align:center;padding:26px 12px 18px;min-height:230px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px}'
+'.sr-han{font-family:var(--han-font,"Noto Serif TC","PMingLiU",serif);font-size:clamp(44px,9vw,76px);font-weight:600;line-height:1.2;color:var(--text);word-break:break-all}'
+'.sr-py{font-weight:800;font-size:20px;color:var(--c,#2a7fbf)}.sr-vi{font-size:19px;color:var(--text);font-weight:600;line-height:1.5;max-width:560px}.sr-ty{display:inline-block;background:var(--surface-2,#f4f6fa);border:1px solid var(--border-soft);border-radius:999px;padding:2px 12px;font-size:12.5px;font-weight:700;color:var(--text-secondary)}'
+'.sr-exh{display:flex;align-items:center;justify-content:space-between;gap:10px}.sr-ex .v:empty{display:none}'
+'.sr-ex{margin-top:6px;padding:10px 14px;border-radius:14px;background:var(--surface-2,#f4f6fa);text-align:left;max-width:560px;width:100%}.sr-ex .z{font-size:18px;font-weight:700;color:var(--text)}.sr-ex .p{font-size:13.5px;color:var(--c,#2a7fbf);font-weight:700}.sr-ex .v{font-size:14px;color:var(--text-secondary)}'
+'.sr-spk{width:44px;height:44px;border-radius:50%;border:1px solid var(--border-soft);background:var(--surface-2,#fff);cursor:pointer;font-size:18px}'
+'.sr-grades{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:6px}.sr-g{border:0;border-radius:16px;padding:10px 4px 9px;cursor:pointer;font:inherit;color:#fff;display:flex;flex-direction:column;gap:2px;align-items:center}.sr-g b{font-size:15px}.sr-g span{font-size:12px;opacity:.92;font-weight:700}'
+'.sr-g.g0{background:#d9473f}.sr-g.g1{background:#e08a2b}.sr-g.g2{background:#2f9e5b}.sr-g.g3{background:#2a7fbf}'
+'.sr-prog{height:8px;border-radius:99px;background:var(--surface-2,#e8ecf3);overflow:hidden;margin-bottom:12px}.sr-prog i{display:block;height:100%;background:var(--c,#2a7fbf);transition:width .25s}'
+'.sr-hint{font-size:12.5px;color:var(--text-secondary);text-align:center;margin-top:10px}'
+'.sr-empty{text-align:center;padding:28px 12px}.sr-empty .e{font-size:44px}'
+'@media (max-width:640px){.sr-stats{grid-template-columns:repeat(2,1fr)}.sr-g b{font-size:14px}}';
document.head.appendChild(css);

function lessons(){   /* danh sách bài chọn được, gom theo giáo trình; chỉ lấy bài người dùng đang được phép học */
  var G=window.ACC_GATE,seen={},out=[];
  (typeof DATA!=="undefined"?DATA:[]).forEach(function(d){
    if(d.type!=='word'||!d.lesson||seen[d.lesson])return;
    if(/^\[GP\]/.test(d.lesson))return;
    if(G&&G.locked&&G.locked(d.lesson))return;
    seen[d.lesson]=1;out.push(d.lesson)});
  return out;
}
function bookOf(l){var m=l.match(/^\[([^\]]+)\]/);return m?m[1]:''}
function bookName(b){var o=document.querySelector('#bookFilter-flash option[value="'+b+'"]');return o?o.textContent:b}

function dash(){
  var now=Date.now(),all=Object.keys(S.cards).map(function(k){return S.cards[k]}),dueN=due().length,mature=all.filter(function(c){return c.i>=21}).length;
  var tk=S.log[dayKey()]||{r:0,n:0},bars=[],max=1,t0=sod(now);
  for(var k=0;k<7;k++){var a=t0+k*DAY,b=a+DAY,n=all.filter(function(c){return k===0?c.d<b:(c.d>=a&&c.d<b)}).length;bars.push(n);if(n>max)max=n}
  var days=['Hôm nay','Mai'],lbl=function(k){return k<2?days[k]:['CN','T2','T3','T4','T5','T6','T7'][new Date(t0+k*DAY).getDay()]};
  var ls=lessons(),books={},bo='';ls.forEach(function(l){var b=bookOf(l);if(!books[b]){books[b]=1;bo+='<option value="'+esc(b)+'">'+esc(bookName(b))+'</option>'}});
  var cur=(window.LESSON_SYNC&&LESSON_SYNC[0]&&LESSON_SYNC[0].bookSel.value)||'';
  root.innerHTML='<h2>Ôn tập ngắt quãng</h2><p class="sr-sub">Từ nào bạn nhớ tốt thì sẽ hiện lại sau ngày càng lâu; từ nào quên thì hiện lại sớm. Lịch ôn được lưu theo tài khoản đăng nhập, đổi máy vẫn giữ nguyên.</p><div class="sr-row" style="margin:0 0 10px">'+fontSel()+'</div>'
  +'<div class="sr-stats"><div class="sr-st due"><b>'+dueN+'</b><span>Cần ôn bây giờ</span></div><div class="sr-st"><b>'+all.length+'</b><span>Đã vào lịch ôn</span></div><div class="sr-st"><b>'+mature+'</b><span>Nhớ lâu (từ 21 ngày)</span></div><div class="sr-st"><b>'+tk.r+'</b><span>Đã ôn hôm nay</span></div></div>'
  +'<div class="sr-card"><div class="sr-row" style="justify-content:space-between"><h3 style="margin:0">Bắt đầu ôn</h3><button class="sr-btn sr-big" id="sr-go"'+(dueN?'':' disabled')+'>'+(dueN?'Ôn '+dueN+' từ':'Chưa có từ đến hạn')+'</button></div>'
  +(dueN?'':'<p class="sr-sub" style="margin:10px 0 0">'+(all.length?'Bạn đã ôn xong hôm nay! Quay lại khi có từ đến hạn, hoặc thêm từ mới bên dưới.':'Hãy thêm từ vào lịch ôn bên dưới, hoặc học Flashcard — mỗi từ bạn chấm Quên/Thuộc sẽ tự vào lịch.')+'</p>')+'</div>'
  +'<div class="sr-card"><h3>Lịch ôn 7 ngày tới</h3><div class="sr-bars">'+bars.map(function(n,k){return '<div class="sr-bar"><u>'+n+'</u><i style="height:'+Math.max(3,Math.round(n/max*70))+'px"></i><em>'+lbl(k)+'</em></div>'}).join('')+'</div></div>'
  +'<div class="sr-card"><h3>Thêm từ mới vào lịch ôn</h3><div class="sr-row"><select id="sr-book">'+bo+'</select><select id="sr-lesson"></select><input type="number" id="sr-num" min="1" max="100" value="'+S.newPerDay+'" title="Số từ thêm mỗi lần"><button class="sr-btn" id="sr-add">Thêm</button></div><p class="sr-sub" style="margin:10px 0 0" id="sr-addmsg"></p></div>'
  +'<div class="sr-card"><h3>Đặt lại lịch ôn</h3><p class="sr-sub" style="margin:0 0 10px">Xóa toàn bộ '+all.length+' từ trong lịch ôn và thống kê để bắt đầu lại từ đầu. Dữ liệu ở Flashcard, Từ của tôi và các chức năng khác không bị ảnh hưởng.</p><div class="sr-row"><button class="sr-btn" id="sr-reset" style="background:#dc2626;border-color:#dc2626;color:#fff"'+(all.length?'':' disabled')+'>🗑 Đặt lại</button><span class="sr-sub" id="sr-rsmsg" style="margin:0"></span></div></div>';
  var bs=root.querySelector('#sr-book'),ls2=root.querySelector('#sr-lesson');
  function fill(){var b=bs.value;ls2.innerHTML=ls.filter(function(l){return bookOf(l)===b}).map(function(l){return '<option value="'+esc(l)+'">'+esc(l.replace(/^\[[^\]]+\]\s*📖?\s*/,''))+'</option>'}).join('')}
  if(cur&&bs.querySelector('option[value="'+cur+'"]'))bs.value=cur;fill();bs.onchange=fill;
  root.querySelector('#sr-go').onclick=startSession;
  root.querySelector('#sr-reset').onclick=function(){
    var n=all.length;if(!n)return;
    if(!window.confirm('Đặt lại toàn bộ lịch ôn tập ngắt quãng?\n\nSẽ xóa '+n+' từ và thống kê ôn tập. Không thể hoàn tác.'))return;
    S.cards={};S.log={};S.rs=Date.now();save();refreshBadge();dash();
    var m=root.querySelector('#sr-rsmsg');if(m)m.textContent='Đã đặt lại. Lịch ôn đang trống.'};
  bindFont();
  root.querySelector('#sr-add').onclick=function(){
    var n=Math.max(1,Math.min(100,parseInt(root.querySelector('#sr-num').value,10)||10)),l=ls2.value,added=0;S.newPerDay=n;
    (typeof DATA!=="undefined"?DATA:[]).forEach(function(d){if(added<n&&d.type==='word'&&d.lesson===l&&d.han&&!S.cards[d.han]){S.cards[d.han]=fresh(d);added++}});
    var k=dayKey();S.log[k]=S.log[k]||{r:0,n:0};S.log[k].n+=added;save();refreshBadge();
    root.querySelector('#sr-addmsg').textContent=added?('Đã thêm '+added+' từ mới, ôn được ngay.'):'Bài này không còn từ nào chưa có trong lịch ôn.';
    if(added)setTimeout(dash,900)};
}
function startSession(){queue=due().map(function(c){return c.h});sess={done:0,again:0,total:queue.length};next()}
function next(){
  var now=Date.now();
  /* thẻ vừa "Lại" (hạn +10 phút) vẫn có thể đến hạn ngay trong phiên nếu hết thẻ khác */
  while(queue.length&&!S.cards[queue[0]])queue.shift();
  if(!queue.length){var more=due().map(function(c){return c.h});if(more.length&&sess.again)queue=more}
  if(!queue.length)return finish();
  cur=S.cards[queue.shift()];shown=false;drawCard();
}
function exPy(x){
  var p=(x.pinyin||'').trim();if(p)return p;
  try{if(typeof window.pinyinOf==='function')return window.pinyinOf(x.han)||''}catch(e){}
  return '';
}
function ex(c){var x=c.x;if(!x||!x.han)return '';
  var p=exPy(x);
  return '<div class="sr-ex"><div class="sr-exh"><div class="z">'+esc(x.han)+'</div><button class="sr-spk sr-exspk" id="sr-exspk" aria-label="Nghe câu ví dụ" style="width:34px;height:34px;font-size:14px;flex:none">🔊</button></div>'
   +(p?'<div class="p">'+esc(p)+'</div>':'')+'<div class="v" id="sr-exv">'+esc(x.vi||'')+'</div></div>';
}
/* Ví dụ chưa có nghĩa tiếng Việt thì nhờ chuỗi dịch của Tilo điền, rồi lưu lại */
function fillExVi(){
  var c=cur;if(!c||!c.x||!c.x.han||c.x.vi||!window.TRO_TRANSLATE)return;
  window.TRO_TRANSLATE(c.x.han.slice(0,120),'zh2vi').then(function(r){
    if(!r||!r.text)return;c.x.vi=String(r.text);save();
    if(cur===c){var e=root.querySelector('#sr-exv');if(e)e.textContent=c.x.vi}
  }).catch(function(){});
}
function fontSel(){
  var v=(window.__getHanFont&&window.__getHanFont())||'serif';
  return '<select class="han-font-sel sr-font" aria-label="Kiểu chữ Hán"><option value="serif"'+(v==='serif'?' selected':'')+'>字 Chữ Hán đẹp</option><option value="ming"'+(v==='ming'?' selected':'')+'>字 Giống đề TOCFL</option><option value="sans"'+(v==='sans'?' selected':'')+'>字 Hắc thể</option></select>';
}
function bindFont(){
  root.querySelectorAll('.sr-font').forEach(function(s){s.onchange=function(){if(window.__setHanFont)window.__setHanFont(s.value);s.blur()}});
}
function drawCard(){
  var pct=sess.total?Math.round(sess.done/sess.total*100):0;
  var h='<div class="sr-prog"><i style="width:'+pct+'%"></i></div><div class="sr-row" style="justify-content:space-between;margin-bottom:6px"><span class="sr-sub" style="margin:0">Còn '+(queue.length+1)+' thẻ</span>'+fontSel()+'<button class="sr-btn ghost" id="sr-quit" style="height:34px;padding:0 14px">Thoát</button></div>';
  h+='<div class="sr-card"><div class="sr-face"><div class="sr-han" id="sr-hanb" role="button" tabindex="0" title="Bấm để nghe" style="cursor:pointer">'+esc(cur.h)+'</div><button class="sr-spk" id="sr-spk" aria-label="Nghe phát âm">🔊</button>';
  if(shown)h+='<div class="sr-py">'+esc(cur.p)+'</div>'+(cur.w?'<span class="sr-ty">'+esc(cur.w)+'</span>':'')+'<div class="sr-vi">'+esc(cur.m)+'</div>'+ex(cur);
  h+='</div>';
  if(!shown)h+='<div style="text-align:center"><button class="sr-btn sr-big" id="sr-show">Hiện đáp án</button></div><div class="sr-hint">Phím Space để hiện đáp án</div>';
  else{var L=['Lại','Khó','Tốt','Dễ'];h+='<div class="sr-grades">'+L.map(function(n,g){return '<button class="sr-g g'+g+'" data-g="'+g+'"><b>'+n+'</b><span>'+preview(cur,g).lbl+'</span></button>'}).join('')+'</div><div class="sr-hint">Phím 1 · 2 · 3 · 4 để chọn</div>'}
  h+='</div>';root.innerHTML=h;
  root.querySelector('#sr-quit').onclick=function(){cur=null;dash()};
  root.querySelector('#sr-spk').onclick=function(e){speak(e.currentTarget)};
  root.querySelector('#sr-hanb').onclick=function(){speak(root.querySelector('#sr-spk'))};
  var sh=root.querySelector('#sr-show');if(sh)sh.onclick=reveal;
  root.querySelectorAll('.sr-g').forEach(function(b){b.onclick=function(){rate(+b.dataset.g)}});
  bindFont();
  var es=root.querySelector('#sr-exspk');if(es){es.onclick=function(e){e.stopPropagation();try{if(typeof playWord==='function')playWord(cur.x.han,es,{rate:1})}catch(_){}};fillExVi()}
}
function speak(btn,quiet){try{if(typeof playWord==='function')playWord(cur.h,btn,{silent:!!quiet,rate:1})}catch(e){}}
function reveal(){if(!cur||shown)return;shown=true;drawCard();speak(root.querySelector('#sr-spk'))}
function rate(g){
  if(!cur)return;var c=cur;grade(c,g);save();refreshBadge();sess.done++;
  if(g===0){sess.again++;var at=Math.min(queue.length,3);queue.splice(at,0,c.h);sess.total++;}   /* thẻ "Lại" quay lại sau vài thẻ nữa */
  next();
}
function finish(){
  cur=null;var all=Object.keys(S.cards).length;
  root.innerHTML='<div class="sr-card sr-empty"><div class="e">🎉</div><h2>Hoàn thành!</h2><p class="sr-sub">Bạn vừa ôn '+sess.done+' lượt'+(sess.again?', trong đó '+sess.again+' lần quên cần gặp lại':'')+'. Tổng '+all+' từ đang trong lịch ôn.</p><button class="sr-btn sr-big" id="sr-back">Về tổng quan</button></div>';
  root.querySelector('#sr-back').onclick=dash;
}
document.addEventListener('keydown',function(e){
  if(!panel.classList.contains('active')||!cur||e.ctrlKey||e.metaKey||e.altKey)return;
  var t=e.target&&e.target.tagName;if(t==='INPUT'||t==='SELECT'||t==='TEXTAREA')return;
  if(!shown&&(e.code==='Space'||e.key==='Enter')){e.preventDefault();reveal()}
  else if(shown&&/^[1-4]$/.test(e.key)){e.preventDefault();rate(+e.key-1)}
});
function refreshBadge(){
  try{var n=due().length,b=document.querySelector('.tab-btn[data-tab="srs"]');if(!b)return;
    var el=b.querySelector('.sr-badge');if(!n){if(el)el.remove();return}
    if(!el){el=document.createElement('span');el.className='sr-badge';el.style.cssText='position:absolute;top:2px;right:2px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#d9473f;color:#fff;font:800 11px/18px sans-serif;text-align:center;pointer-events:none';b.style.position='relative';b.appendChild(el)}
    el.textContent=n>99?'99+':n}catch(e){}
}
panel.innerHTML='<div class="toolbar"><div class="tb-brand mid"><b>Học TOCFL<em>cùng Thịnh &amp; Loan</em></b></div></div><div class="sr-wrap" id="sr-root"></div>';
root=panel.querySelector('#sr-root');
/* mở tab: vẽ lại tổng quan (trừ khi đang giữa phiên ôn) */
var tb=document.querySelector('.tab-btn[data-tab="srs"]');
if(tb)tb.addEventListener('click',function(){load();if(!cur)dash();else drawCard()});
/* dữ liệu vừa được đồng bộ từ tài khoản → nạp lại */
window.addEventListener('storage',function(e){if(e.key===KEY){load();refreshBadge()}});
dash();refreshBadge();setInterval(refreshBadge,60000);
})();

/* Tài khoản & đồng bộ tiến độ (Firebase Auth + Firestore) — © 2026 Học TOCFL cùng Thịnh & Loan
   - Không đăng nhập vẫn dùng bình thường; đăng nhập chỉ để đồng bộ giữa các thiết bị.
   - Cấu hình nằm trong firebase-config.js. Chưa cấu hình thì nút đăng nhập bị ẩn. */
(function(){
'use strict';
var CFG=window.FIREBASE_CONFIG;
if(!CFG||!CFG.apiKey)return;
var FB='https://www.gstatic.com/firebasejs/10.14.1/';
var ZALO='0939509695';

/* Các khóa localStorage được đồng bộ */
function synced(k){return /^(tv_flashcard_v1|tv_talk_v1|tv_dict_v1|td_fav_v1|td_hist_v1|wrCfg|ta_chat|ta_hist|hg-hide3|hg-mus|acc_study|acc_checkin|acc_gender|acc_exam|acc_state|acc_srs|acc_hoc|acc_mywords|acc_videos|hoctocfl-theme|hoctocfl-hanfont|vdCfg|[a-z]{2}-best)$/.test(k)}
var BEST=/-best$/;
var TKEY='tk_t';             /* mốc thời gian sửa cục bộ từng khóa */
function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
var rawSet=Storage.prototype.setItem,rawRemove=Storage.prototype.removeItem;
function lsSet(k,v){try{rawSet.call(localStorage,k,v)}catch(e){}}
function tmap(){try{return JSON.parse(lsGet(TKEY)||'{}')}catch(e){return {}}}
function setT(k,t){var m=tmap();m[k]=t;lsSet(TKEY,JSON.stringify(m))}

var act=null,user=null,db=null,api=null,pushTimer=0,applying=false,lastSync=0;

/* Theo dõi thay đổi để đẩy lên */
Storage.prototype.setItem=function(k,v){
  rawSet.call(this,k,v);
  if(this===window.localStorage&&!applying&&synced(k)){setT(k,Date.now());schedulePush()}
};
Storage.prototype.removeItem=function(k){
  rawRemove.call(this,k);
  if(this===window.localStorage&&!applying&&synced(k)){setT(k,Date.now());schedulePush()}
};

function localSnapshot(){
  var o={},t=tmap(),i,k;
  for(i=0;i<localStorage.length;i++){k=localStorage.key(i);if(synced(k))o[k]={v:localStorage.getItem(k),t:t[k]||0}}
  return o;
}

/* Gộp hai bản của thẻ ghi nhớ: hợp các từ, trùng thì lấy bản mới hơn */
function mergeFlash(a,b,aNewer){
  try{
    var A=JSON.parse(a),B=JSON.parse(b),out=Object.assign({},aNewer?B:A,aNewer?A:B);
    ['prog','bm','notes','flags'].forEach(function(f){
      out[f]=Object.assign({},(aNewer?B:A)[f]||{},(aNewer?A:B)[f]||{});
    });
    return JSON.stringify(out);
  }catch(e){return aNewer?a:b}
}
function pick(k,l,r){      /* l = cục bộ {v,t}, r = từ xa {v,t}; trả về giá trị chọn */
  if(l.v===r.v)return l.v;
  if(BEST.test(k)){var x=parseInt(l.v,10)||0,y=parseInt(r.v,10)||0;return String(Math.max(x,y))}
  if(k==='acc_study'||k==='acc_checkin'){try{var A=JSON.parse(l.v),B=JSON.parse(r.v),o={};Object.keys(A).concat(Object.keys(B)).forEach(function(d){o[d]=Math.max(A[d]||0,B[d]||0)});return JSON.stringify(o)}catch(e){return l.v}}
  if(k==='tv_flashcard_v1')return mergeFlash(l.v,r.v,l.t>=r.t);
  if(k==='td_fav_v1'){try{var FA=JSON.parse(l.v),FB=JSON.parse(r.v),fi={},fg=[];[FA,FB].forEach(function(X){Object.keys(X.items||{}).forEach(function(w){var a=X.items[w],b=fi[w];if(!b||(a.ts||0)>=(b.ts||0))fi[w]=a});(X.groups||[]).forEach(function(g){if(fg.indexOf(g)<0)fg.push(g)})});return JSON.stringify({items:fi,groups:fg})}catch(e){return l.t>r.t?l.v:r.v}}
  if(k==='acc_videos'){try{var A=JSON.parse(l.v),B=JSON.parse(r.v),m={};(A.videos||[]).concat(B.videos||[]).forEach(function(x){var y=m[x.id];if(!y||(x.u||x.a||0)>=(y.u||y.a||0))m[x.id]=x});var vs=Object.keys(m).map(function(i){return m[i]}).sort(function(a,b){return (b.u||b.a||0)-(a.u||a.a||0)});return JSON.stringify({videos:vs.slice(0,8),t:Math.max(A.t||0,B.t||0)})}catch(e){return l.t>r.t?l.v:r.v}}
  if(k==='acc_mywords'){try{var A=JSON.parse(l.v),B=JSON.parse(r.v);function um(a,b){var m={};(a||[]).concat(b||[]).forEach(function(x){var y=m[x.id];if(!y||(x.u||x.a||0)>=(y.u||y.a||0))m[x.id]=x});return Object.keys(m).map(function(i){return m[i]})}return JSON.stringify({lists:um(A.lists,B.lists),words:um(A.words,B.words),last:(A.t||0)>=(B.t||0)?A.last:B.last,t:Math.max(A.t||0,B.t||0)})}catch(e){return l.t>r.t?l.v:r.v}}
  if(k==='acc_hoc'){try{var HA=JSON.parse(l.v),HB=JSON.parse(r.v),hrs={},hln={},hlg={};
    [HA,HB].forEach(function(X){Object.keys(X.rs||{}).forEach(function(q){hrs[q]=Math.max(hrs[q]||0,X.rs[q])})});
    [HA,HB].forEach(function(X){Object.keys(X.learned||{}).forEach(function(w){var ts=X.learned[w],L=w.split('|')[0],bk=(L.match(/^\[([^\]]+)\]/)||[])[1]||'';if(Math.max(hrs[L]||0,hrs['['+bk+']']||0)>=ts)return;hln[w]=Math.max(hln[w]||0,ts)})});
    [HA,HB].forEach(function(X){Object.keys(X.log||{}).forEach(function(d){hlg[d]=Math.max(hlg[d]||0,X.log[d])})});
    var HN=(HA.t||0)>=(HB.t||0)?HA:HB;return JSON.stringify({learned:hln,cfg:HN.cfg,sess:HN.sess||null,rs:hrs,log:hlg,t:Math.max(HA.t||0,HB.t||0)})}catch(e){return l.t>=r.t?l.v:r.v}}
  if(k==='acc_srs'){try{var A=JSON.parse(l.v),B=JSON.parse(r.v),c={},rs=Math.max(A.rs||0,B.rs||0);Object.keys(A.cards||{}).concat(Object.keys(B.cards||{})).forEach(function(w){var a=(A.cards||{})[w],b=(B.cards||{})[w];var z=!a?b:!b?a:((a.t||0)>=(b.t||0)?a:b);if(rs&&Math.max(z.t||0,z.a||0)<=rs)return;c[w]=z});var lg={};[A,B].forEach(function(X){if(rs&&(X.rs||0)<rs)return;Object.keys(X.log||{}).forEach(function(d){var x=lg[d]||{r:0,n:0},y=X.log[d];lg[d]={r:Math.max(x.r,y.r),n:Math.max(x.n,y.n)}})});return JSON.stringify({cards:c,log:lg,rs:rs,newPerDay:(A.t||0)>=(B.t||0)?A.newPerDay:B.newPerDay,t:Math.max(A.t||0,B.t||0)})}catch(e){return l.t>r.t?l.v:r.v}}
  return l.t>r.t?l.v:r.v;
}

/* Trạng thái Pro: lưu cờ để lần sau trang mở đúng ngay; đổi trạng thái thì tải lại trang một lần */
function syncPro(isPro){
  var G=window.ACC_GATE;if(!G)return false;
  if(G.pro===isPro)return false;
  G.setPro(isPro);
  var tag='acc_pro_reload';
  try{ if(sessionStorage.getItem(tag)===String(isPro))return false; sessionStorage.setItem(tag,String(isPro)); }catch(e){}
  location.reload();return true;
}
window.ACC_API={login:function(){showLogin()},info:function(){if(user)showInfo()},loggedIn:function(){return !!user}};
var userActive=false;
['pointerdown','keydown','touchstart'].forEach(function(ev){window.addEventListener(ev,function(){userActive=true},{once:true,capture:true,passive:true})});
function updateBanner(){
  if(document.getElementById('acc-upd'))return;
  var d=document.createElement('div');d.id='acc-upd';
  d.style.cssText='position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:9700;display:flex;gap:10px;align-items:center;padding:10px 12px 10px 16px;border-radius:999px;background:var(--surface,#fff);color:var(--text,#222);border:1px solid var(--border-soft,#ddd);box-shadow:0 8px 28px rgba(0,0,0,.22);font:600 13.5px system-ui,sans-serif;max-width:calc(100vw - 24px)';
  d.innerHTML='<span>Có tiến độ mới từ thiết bị khác</span><button type="button" style="border:0;border-radius:999px;padding:7px 14px;font:700 13px system-ui;background:linear-gradient(135deg,#f2b84b,#e8930c);color:#3a2500;cursor:pointer">Tải lại</button><button type="button" aria-label="Đóng" style="border:0;background:none;font-size:18px;color:inherit;opacity:.6;cursor:pointer">×</button>';
  d.children[1].onclick=function(){location.reload()};d.children[2].onclick=function(){d.remove()};
  document.body.appendChild(d);
}
async function pull(force){
  if(!user||!db)return;
  var ref=api.doc(db,'users',user.uid),snap=await api.getDoc(ref);
  act=(snap.exists()&&snap.data().activated)||null;
  if(syncPro(!!(act&&act.code)))return;
  var remote=snap.exists()?(snap.data().items||{}):{},local=localSnapshot(),changedLocal=false,out={},keys={};
  Object.keys(remote).concat(Object.keys(local)).forEach(function(k){keys[k]=1});
  applying=true;
  Object.keys(keys).forEach(function(k){
    if(!synced(k))return;
    var l=local[k],r=remote[k],v;
    if(!r){out[k]=l;return}
    if(!l){lsSet(k,r.v);setT(k,r.t||Date.now());out[k]=r;changedLocal=true;return}
    v=pick(k,l,r);
    var t=Math.max(l.t||0,r.t||0)||Date.now();
    if(v!==l.v){lsSet(k,v);changedLocal=true}
    setT(k,t);out[k]={v:v,t:t};
  });
  applying=false;
  await api.setDoc(ref,{items:out,updated:Date.now(),email:user.email||''},{merge:true});
  lastSync=Date.now();lastPushed=JSON.stringify(localSnapshot());
  if(changedLocal){
    /* Không tự tải lại trang khi bạn đang dùng web (gây giật/mất bài đang làm): chỉ tải lại một lần lúc vừa mở và chưa thao tác; còn lại hiện nút mời tải lại */
    var tag='tk_reload_'+user.uid,fresh=false;
    try{ fresh=!userActive&&!sessionStorage.getItem(tag); if(fresh){sessionStorage.setItem(tag,'1');location.reload();return} }catch(e){}
    updateBanner();
  }
  render();
}
/* Giảm số lần ghi lên máy chủ (gói miễn phí có hạn mức ghi mỗi ngày): gộp thay đổi, tối đa 1 lần / 3 phút khi đang học,
   ghi ngay khi rời trang / chuyển tab; không ghi nếu dữ liệu không đổi. */
var PUSH_EVERY=180000,lastPushed='';
function schedulePush(){
  if(!user||pushTimer)return;pushTimer=setTimeout(function(){pushTimer=0;push()},PUSH_EVERY);
}
async function push(){
  if(!user||!db)return;
  try{
    var ref=api.doc(db,'users',user.uid),items=localSnapshot(),sig=JSON.stringify(items);
    if(sig===lastPushed){lastSync=Date.now();return}
    /* gộp với bản trên máy chủ trước khi ghi: một tab/thiết bị cũ không được xóa tiến độ mới hơn của thiết bị khác */
    var snap=await api.getDoc(ref),remote=snap.exists()?(snap.data().items||{}):{},out={};
    Object.keys(items).forEach(function(k){
      var l=items[k],r=remote[k];
      if(!r){out[k]=l;return}
      out[k]={v:pick(k,l,r),t:Math.max(l.t||0,r.t||0)||Date.now()};
    });
    await api.setDoc(ref,{items:out,updated:Date.now(),email:user.email||''},{merge:true});
    lastPushed=sig;lastSync=Date.now();
  }catch(e){}
}
window.addEventListener('pagehide',function(){if(pushTimer){clearTimeout(pushTimer);pushTimer=0;push()}});
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden'&&pushTimer){clearTimeout(pushTimer);pushTimer=0;push()}});
/* quay lại sau một lúc: kéo tiến độ mới từ thiết bị khác (chỉ khi máy này không còn thay đổi chưa đẩy lên) */
var hiddenAt=0;
document.addEventListener('visibilitychange',function(){
  if(document.visibilityState==='hidden'){hiddenAt=Date.now();return}
  if(user&&hiddenAt&&Date.now()-hiddenAt>300000&&!pushTimer){hiddenAt=0;pull(true).catch(function(){})}
});

/* ---------- Giao diện ---------- */
var css='\
.acc-wrap{position:absolute;top:10px;right:14px;z-index:8500;font-family:"Be Vietnam Pro",system-ui,-apple-system,sans-serif}\
.acc-btn{display:flex;align-items:center;gap:8px;border:1px solid var(--border,rgba(0,0,0,.14));background:var(--surface,#fff);color:var(--text,#1d1d1f);border-radius:999px;padding:7px 14px 7px 8px;font-family:inherit;font-weight:600;font-size:14px;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.1);max-width:min(70vw,340px)}\
.acc-btn:hover{box-shadow:0 4px 14px rgba(0,0,0,.16)}\
.acc-btn.in{padding:4px 12px 4px 4px}\
.acc-btn .acc-g{width:22px;height:22px;flex:none}\
.acc-avw{position:relative;display:inline-flex;flex:none}\
.acc-pro{position:relative;display:inline-flex;align-items:center;gap:3px;flex:none;overflow:hidden;font-style:normal;font-weight:900;font-size:12px;line-height:1;letter-spacing:.09em;padding:5px 9px 5px 8px;border-radius:999px;color:#5a3500;background:linear-gradient(135deg,#ffe58f,#f6b02a 55%,#ea8f12);box-shadow:0 3px 10px -3px rgba(230,140,20,.8),inset 0 1px 0 rgba(255,255,255,.7);animation:accProBob 2.4s ease-in-out infinite}\
.acc-pro::before{content:"✦";font-size:10px;animation:accProSpin 3s linear infinite}\
.acc-pro::after{content:"";position:absolute;top:0;left:-70%;width:45%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.85),transparent);transform:skewX(-20deg);animation:accProSweep 2.8s ease-in-out infinite}\
@keyframes accProBob{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-1.5px) scale(1.06)}}\
@keyframes accProSweep{0%,55%{left:-70%}100%{left:140%}}\
@keyframes accProSpin{to{transform:rotate(360deg)}}\
.acc-av{width:30px;height:30px;border-radius:50%;object-fit:cover;background:linear-gradient(135deg,#0071e3,#4f46e5);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;flex:none;overflow:hidden}\
.acc-hi{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.acc-hi small{font-weight:500;font-size:13px;color:var(--text-secondary,#6e6e73);margin-right:4px}\
.acc-caret{font-size:10px;color:var(--text-tertiary,#86868b);flex:none}\
.acc-menu{position:absolute;right:0;top:calc(100% + 8px);min-width:240px;background:var(--surface,#fff);color:var(--text,#1d1d1f);border:1px solid var(--border,rgba(0,0,0,.12));border-radius:14px;box-shadow:0 14px 40px rgba(0,0,0,.22);overflow:hidden;display:none;animation:acc-in .15s}\
.acc-menu.open{display:block}\
.acc-menu button,.acc-menu a{display:block;width:100%;text-align:left;border:0;background:none;color:inherit;font-family:inherit;font-weight:500;font-size:15px;padding:13px 18px;cursor:pointer;text-decoration:none;box-sizing:border-box}\
.acc-menu button+button,.acc-menu a+button,.acc-menu button+a{border-top:1px solid var(--border-soft,rgba(0,0,0,.07))}\
.acc-menu button:hover,.acc-menu a:hover{background:var(--surface-2,#f2f2f5)}\
.acc-menu .out{color:#d12c2c}.acc-mh{display:none;padding:12px 18px;font-size:13px;color:var(--text-secondary,#6e6e73);border-bottom:1px solid var(--border-soft,rgba(0,0,0,.07))}.acc-mh b{color:var(--text,#1d1d1f)}\
@keyframes acc-in{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}\
.acc-ov{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9600;display:flex;align-items:center;justify-content:center;padding:16px}\
.acc-box{background:var(--surface,#fff);color:var(--text,#1d1d1f);border-radius:20px;width:100%;max-width:440px;max-height:90vh;overflow:auto;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,.35);font-family:"Be Vietnam Pro",system-ui,sans-serif;position:relative}\
.acc-box h3{margin:0 0 14px;font-size:18px}\
.acc-x{position:absolute;right:12px;top:12px;border:0;background:var(--surface-2,#f2f2f5);color:inherit;width:32px;height:32px;border-radius:50%;font-size:18px;cursor:pointer}\
.acc-prof{display:flex;align-items:center;gap:14px;margin-bottom:14px}.acc-prof .acc-av{width:58px;height:58px;font-size:24px}\
.acc-prof b{display:block;font-size:17px}.acc-prof span{color:var(--text-secondary,#6e6e73);font-size:14px;word-break:break-all}\
.acc-row{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid var(--border-soft,rgba(0,0,0,.07));font-size:14.5px}.acc-row span:first-child{color:var(--text-secondary,#6e6e73)}\
.acc-stats{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.acc-st{background:var(--surface-2,#f5f5f7);border-radius:14px;padding:12px 14px}.acc-st b{display:block;font-size:24px;color:var(--blue,#0071e3)}.acc-st span{font-size:12.5px;color:var(--text-secondary,#6e6e73)}\
.acc-act{display:flex;flex-direction:column;gap:8px;margin-top:16px}.acc-act button{border:1px solid var(--border,rgba(0,0,0,.14));background:var(--surface,#fff);color:inherit;border-radius:12px;padding:11px;font-family:inherit;font-weight:600;font-size:14px;cursor:pointer}.acc-act .danger{color:#d12c2c;border-color:rgba(209,44,44,.4)}\
.acc-note{font-size:12.5px;color:var(--text-secondary,#6e6e73);line-height:1.5;margin-top:12px}\
.acc-toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#1d1d1f;color:#fff;padding:10px 16px;border-radius:12px;font:600 13.5px system-ui;z-index:9700;max-width:88vw;text-align:center}\
.acc-code{display:flex;gap:8px;margin-top:10px}.acc-code input{flex:1;min-width:0;border:1.5px solid var(--border,rgba(0,0,0,.14));border-radius:12px;padding:11px 12px;font-family:inherit;font-weight:600;font-size:15px;line-height:1.2;background:var(--surface-2,#f5f5f7);color:inherit;text-transform:uppercase;letter-spacing:.05em;outline:none}.acc-code input:focus{border-color:var(--blue,#0071e3)}.acc-code button{border:0;background:linear-gradient(135deg,#0071e3,#4f46e5);color:#fff;border-radius:12px;padding:0 16px;font-family:inherit;font-weight:700;font-size:14px;cursor:pointer}\
.acc-msg{min-height:18px;margin:6px 0 0;font-size:13px}.acc-note a{color:var(--blue,#0071e3);font-weight:600}\
.acc-streak{display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:18px;background:var(--surface-2,#f5f5f7)}.acc-streak.live{background:linear-gradient(135deg,#fff1dc,#ffd9c2);color:#5a2a0a}.acc-fire{font-size:44px;line-height:1}.acc-sn b{display:block;font-size:38px;line-height:1;font-weight:800}.acc-sn span{font-size:13px;opacity:.8}.acc-sr{margin-left:auto;text-align:center}.acc-sr small{display:block;font-size:11px;opacity:.7}.acc-sr b{font-size:20px}\
.acc-week{display:flex;justify-content:space-between;gap:6px;margin:12px 0}.acc-wd{flex:1;text-align:center;font-size:20px;line-height:1.2;opacity:.45}.acc-wd.on{opacity:1}.acc-wd.td{opacity:1}.acc-wd small{display:block;font-size:11px;color:var(--text-secondary,#6e6e73);margin-top:2px}.acc-wd.td small{color:var(--blue,#0071e3);font-weight:700}\
.acc-today{background:var(--surface-2,#f5f5f7);border-radius:14px;padding:12px 14px;margin-bottom:12px}.acc-tl{display:flex;justify-content:space-between;font-size:13.5px;font-weight:700}.acc-pb{height:10px;border-radius:99px;background:var(--border,rgba(0,0,0,.1));margin:8px 0;overflow:hidden}.acc-pb i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#ff9a3c,#ff5e3a);transition:width .4s}.acc-today p{margin:0;font-size:13px;color:var(--text-secondary,#6e6e73)}\
.acc-h4{margin:18px 0 8px;font-size:13px;color:var(--text-secondary,#6e6e73);text-transform:uppercase;letter-spacing:.04em}.acc-chart{display:flex;align-items:flex-end;justify-content:space-between;gap:8px;height:110px;padding:0 4px}.acc-bar{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:5px;height:100%}.acc-bar i{display:block;width:100%;max-width:34px;border-radius:8px 8px 3px 3px;background:linear-gradient(180deg,#4f46e5,#0071e3)}.acc-bar small{font-size:11px;color:var(--text-secondary,#6e6e73)}\
@media (min-width:701px){.toolbar{padding-right:var(--acc-w,0px)!important}}\
.acc-wrap.cp .acc-hi,.acc-wrap.cp .acc-caret{display:none}.acc-wrap.cp .acc-btn.in{padding:4px}.acc-wrap.cp .acc-btn:not(.in){padding:6px 8px}.acc-wrap.cp .acc-btn:not(.in) .acc-t{display:none}.acc-wrap.cp .acc-mh{display:block!important}\
@media (max-width:700px){.acc-wrap{top:8px;right:10px}.acc-btn{padding:6px 10px 6px 6px;font-size:13px}.acc-btn.in .acc-hi{display:none}.acc-btn.in{padding:4px 10px 4px 4px}.acc-mh{display:block!important}}\
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .acc-toast{background:#f5f5f7;color:#1d1d1f}}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

var wrap=document.createElement('div');wrap.className='acc-wrap';document.body.appendChild(wrap);
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function toast(t){var d=document.createElement('div');d.className='acc-toast';d.textContent=t;document.body.appendChild(d);setTimeout(function(){d.remove()},3200)}
var GICON='<svg class="acc-g" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-7.9-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>';

function displayName(){return (user&&(user.displayName||(user.email||'').split('@')[0]))||'bạn'}
function isPro(){return !!((act&&act.code)||(window.ACC_GATE&&window.ACC_GATE.pro))}
function avatar(){
  var inner=(user&&user.photoURL)?'<img class="acc-av" referrerpolicy="no-referrer" src="'+esc(user.photoURL)+'" alt="">'
    :'<span class="acc-av">'+esc(displayName().charAt(0).toUpperCase())+'</span>';
  return '<span class="acc-avw">'+inner+'</span>';
}
function render(){
  if(!user){
    wrap.innerHTML='<button class="acc-btn" type="button">'+GICON+'<span class="acc-t">Đăng nhập</span></button>';
    wrap.firstChild.onclick=showLogin;return;
  }
  wrap.innerHTML='<button class="acc-btn in" type="button" aria-haspopup="true">'+avatar()+'<span class="acc-hi"><small>Chào mừng,</small><b>'+esc(displayName())+'</b></span>'+(isPro()?'<i class="acc-pro" title="Tài khoản Pro">PRO</i>':'')+'<span class="acc-caret">▼</span></button>'
   +'<div class="acc-menu" role="menu"><div class="acc-mh">Chào mừng, <b>'+esc(displayName())+'</b></div><button type="button" data-a="info"><span class="mi">👤</span>Thông tin tài khoản</button><button type="button" data-a="prog"><span class="mi">📊</span>Bảng tiến độ</button>'
   +'<a href="https://zalo.me/'+ZALO+'" target="_blank" rel="noopener"><span class="mi">💬</span>Liên hệ Zalo hỗ trợ</a>'
   +'<button type="button" class="out" data-a="out"><span class="mi">🚪</span>Đăng xuất</button></div>';
  var btn=wrap.firstChild,menu=wrap.querySelector('.acc-menu');
  btn.onclick=function(e){e.stopPropagation();menu.classList.toggle('open')};
  menu.onclick=function(e){
    var a=e.target.closest('[data-a]');menu.classList.remove('open');if(!a)return;
    ({info:showInfo,prog:showProg,out:logout})[a.dataset.a]();
  };
}
/* Chỉ hiện ở Trang chủ */
var home=document.getElementById('panel-home');
/* Trang chủ: hiện đủ lời chào + tên. Các chức năng khác: chỉ còn ảnh nhỏ gọn trên thanh chọn bài */
function vis(){wrap.classList.toggle('cp',!!home&&!home.classList.contains('active'));fit()}
if(home&&window.MutationObserver)new MutationObserver(vis).observe(home,{attributes:true,attributeFilter:['class']});
vis();
function fit(){try{document.documentElement.style.setProperty('--acc-w',(wrap.offsetWidth+28)+'px')}catch(e){}}
var _r=render;render=function(){_r();fit()};
window.addEventListener('resize',fit);
document.addEventListener('click',function(e){var m=wrap.querySelector('.acc-menu');if(m&&!wrap.contains(e.target))m.classList.remove('open')});

function modal(html,kind,medal){
  if(window.Royal){
    var R=window.Royal.open({kind:kind||'acct',html:html,medal:medal||'',bodyClass:'acc-body'});
    var xb=R.card.querySelector('.ry-x');if(xb)xb.classList.add('acc-x');
    return {el:R.el,close:R.close};
  }
  var ov=document.createElement('div');ov.className='acc-ov';
  ov.innerHTML='<div class="acc-box"><button class="acc-x" type="button" aria-label="Đóng">×</button>'+html+'</div>';
  document.body.appendChild(ov);
  function close(){ov.remove()}
  ov.addEventListener('click',function(e){if(e.target===ov||e.target.classList.contains('acc-x'))close()});
  return {el:ov,close:close};
}
function fmtTime(t){return t?new Date(t).toLocaleString('vi-VN'):'Chưa đồng bộ'}
function showLogin(){
  if(!window.Royal){login();return}
  var G=window.Royal.open({kind:'login',medal:'<div class="ry-medal ic"><div>'+window.Royal.crown.replace('class="ry-crown"','class="ry-crown" style="display:none"')+'🏰</div></div>',
    html:'<h3 class="ry-h">Chào mừng đến <em>Học TOCFL cùng Tilo</em></h3><p class="ry-sub">Đăng nhập để lưu tiến độ học và dùng tiếp trên mọi thiết bị.</p>'
    +'<ul class="ry-list"><li><i>✓</i><div><b>Tiến độ đồng bộ</b><span>Học trên điện thoại, mở máy tính vẫn còn nguyên.</span></div></li>'
    +'<li><i>✓</i><div><b>Lịch ôn tập ngắt quãng</b><span>Từ làm sai hoặc quên tự vào lịch ôn của bạn.</span></div></li>'
    +'<li><i>✓</i><div><b>Từ của tôi và từ điển đã lưu</b><span>Danh sách từ riêng được giữ theo tài khoản.</span></div></li>'
    +'<li><i>✓</i><div><b>Mở khóa Pro bằng mã kích hoạt</b><span>Nhập mã một lần, dùng được trên mọi thiết bị.</span></div></li></ul>'
    +'<button type="button" class="ry-btn google" data-a="go">'+GICON+'Tiếp tục với Google</button><button type="button" class="ry-btn ghost" data-a="x">Để sau</button>'
    +'<p class="ry-note">Chỉ dùng tên, email và ảnh đại diện từ tài khoản Google của bạn để tạo tài khoản.</p>'});
  G.el.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('[data-a]');if(!a)return;
    if(a.dataset.a==='x')G.close();if(a.dataset.a==='go'){G.close();login()}});
}
function perkList(lock){
  var ic=lock?'<i class="lock">🔒</i>':'<i>✓</i>';
  return '<ul class="ry-list">'+[['Toàn bộ bài học và Level 1–5','Cả TOCFL Band A đầy đủ'],['Học qua video','Dán link YouTube thành bài luyện nghe'],['Luyện phản xạ','Luyện dịch câu theo giáo trình'],['Trò chuyện với Tilo','Gia sư AI cho từ vựng và ngữ pháp']]
    .map(function(x){return '<li>'+ic+'<div><b>'+x[0]+'</b><span>'+x[1]+'</span></div></li>'}).join('')+'</ul>';
}
function showInfo(){
  var pro=isPro();
  var actHtml=pro
    ?'<div class="ry-ticket" style="border-style:solid"><label>✨ Tài khoản Pro đang hoạt động</label><div class="acc-row" style="border:0;padding:4px 0 0"><span>Mã kích hoạt</span><span>'+esc(act&&act.code||'')+'</span></div></div>'+perkList(false).replace('<ul class="ry-list">','<ul class="ry-list" style="margin-top:14px">')
    :'<div class="ry-sep">Mở khóa Pro</div>'+perkList(true).replace('<ul class="ry-list">','<ul class="ry-list" style="margin-top:10px">')
     +'<div class="ry-ticket"><label>🎟 Nhập mã kích hoạt</label><div class="acc-code"><input type="text" id="acc-code" placeholder="VD: TILO-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false"><button type="button" data-a="act">Kích hoạt</button></div>'
     +'<p class="acc-msg" id="acc-msg"></p></div>';
  var medal='<div class="ry-medal">'+(user.photoURL?'<img referrerpolicy="no-referrer" src="'+esc(user.photoURL)+'" alt="">':'<div>'+esc(displayName().charAt(0).toUpperCase())+'</div>')+'</div>';
  var m=modal('<div style="text-align:center"><h3 class="ry-h" style="display:block">'+esc(displayName())+'</h3><div class="ry-sub" style="margin-bottom:6px">'+esc(user.email||'')+'</div>'
   +(pro?'<i class="acc-pro" style="font-size:13px;padding:6px 12px">PRO</i> <span style="font-weight:700;font-size:13px">Tài khoản Pro</span>':'<span class="ry-pill free">✨ Dùng thử</span>')+'</div>'
   +'<div class="ry-stat"><div>Đăng nhập bằng<b>Google</b></div><div>Đồng bộ gần nhất<b>'+esc(fmtTime(lastSync))+'</b></div></div>'
   +actHtml
   +'<div class="acc-act"><button type="button" data-a="sync">🔄 Đồng bộ ngay</button><button type="button" class="danger" data-a="del">🗑 Xóa tài khoản và dữ liệu</button></div>'
   +'<p class="acc-note">Cần mã kích hoạt? Nhắn Zalo Admin: <a href="https://zalo.me/'+ZALO+'" target="_blank" rel="noopener">'+ZALO+'</a>.<br>Tiến độ học được lưu theo tài khoản để dùng trên nhiều thiết bị. Chỉ bạn đọc được dữ liệu này.</p>','acct',medal);
  m.el.onclick=async function(e){
    if(e.target===m.el||e.target.classList.contains('acc-x')){m.close();return}
    var a=e.target.getAttribute&&e.target.getAttribute('data-a');
    if(a==='sync'){try{await push();toast('Đã đồng bộ ✓');m.close()}catch(x){toast('Chưa đồng bộ được, thử lại nhé')}}
    if(a==='act'){
      var inp=m.el.querySelector('#acc-code'),msg=m.el.querySelector('#acc-msg'),code=(inp.value||'').trim().toUpperCase();
      if(!/^[A-Z0-9-]{4,32}$/.test(code)){msg.style.color='#d12c2c';msg.textContent='Mã không hợp lệ.';return}
      msg.style.color='';msg.textContent='Đang kiểm tra…';
      try{var r=await activate(code);msg.style.color='#1a9d4a';msg.textContent=r;setTimeout(function(){m.close();showInfo()},900)}
      catch(x){msg.style.color='#d12c2c';msg.textContent='Mã không hợp lệ.'}
    }
    if(a==='del'){
      if(!confirm('Xóa vĩnh viễn tài khoản và toàn bộ dữ liệu đã đồng bộ? Dữ liệu trên thiết bị này vẫn giữ lại.'))return;
      try{await deleteAccount();m.close();toast('Đã xóa tài khoản')}catch(x){toast('Chưa xóa được, bạn đăng xuất, đăng nhập lại rồi thử nữa nhé')}
    }
  };
}
/* Kích hoạt: mỗi mã (do Admin tạo trong Firestore, collection "codes") dùng được cho một tài khoản */
async function activate(code){
  var cref=api.doc(db,'codes',code),snap=await api.getDoc(cref);
  if(!snap.exists())throw new Error('invalid');
  var d=snap.data()||{};
  if(d.usedBy&&d.usedBy!==user.uid)throw new Error('invalid');
  if(!d.usedBy)await api.updateDoc(cref,{usedBy:user.uid,usedAt:Date.now()});
  await api.setDoc(api.doc(db,'users',user.uid),{activated:{code:code,at:Date.now()}},{merge:true});
  act={code:code,at:Date.now()};
  if(window.ACC_GATE){window.ACC_GATE.setPro(true);try{sessionStorage.removeItem('acc_pro_reload')}catch(e){}setTimeout(function(){location.reload()},1100)}
  return 'Kích hoạt Pro thành công 🎉 Đang mở khóa…';
}

/* ---------- Đếm thời gian học mỗi ngày (chỉ tính lúc đang mở trang và có thao tác) ---------- */
function dayKey(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function studyMap(){try{return JSON.parse(lsGet('acc_study')||'{}')||{}}catch(e){return {}}}
var lastAct=0,pend=0,flushAt=0;
/* Chỉ tính khi có thao tác học thật (bấm, chạm, gõ phím) ở một chức năng học — không phải Trang chủ, không phải thao tác với tài khoản.
   Cuộn / rê chuột / mở web để đó thì không tính. */
function learningPanelOpen(){var h=document.getElementById('panel-home');return !h||!h.classList.contains('active')}
['pointerdown','keydown','touchstart'].forEach(function(ev){window.addEventListener(ev,function(e){
  var t=e.target;if(t&&t.closest&&t.closest('.acc-wrap,.acc-ov,.gt-ov'))return;
  if(!learningPanelOpen())return;
  lastAct=Date.now();
},{passive:true,capture:true})});
setInterval(function(){
  if(document.visibilityState!=='visible'||!learningPanelOpen()||Date.now()-lastAct>60000)return;
  pend+=5;
  if(pend>=30)flushStudy();
},5000);
function flushStudy(){
  if(!pend)return;
  var m=studyMap(),k=dayKey();m[k]=(m[k]||0)+pend;pend=0;
  var v=JSON.stringify(m);rawSet.call(localStorage,'acc_study',v);setT('acc_study',Date.now());schedulePush();try{document.dispatchEvent(new Event('acc-streak'))}catch(e){}
}
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')flushStudy()});
window.addEventListener('pagehide',flushStudy);
function fmtDur(s){
  s=Math.round(s);var h=Math.floor(s/3600),mi=Math.round((s%3600)/60);
  if(mi===60){h++;mi=0}
  if(h>0)return h+' giờ'+(mi?' '+mi+' phút':'');
  if(mi>0)return mi+' phút';
  return s>0?'<1 phút':'0 phút';
}
var DAY_MIN=300;   /* một ngày được tính là "đã học" khi học từ 5 phút trở lên */
/* Điểm danh: mỗi ngày bấm một lần là giữ chuỗi (chỉ tính điểm danh, không tính thời gian học). */
function ckMap(){try{return JSON.parse(lsGet('acc_checkin')||'{}')||{}}catch(e){return {}}}
function dayActive(d){return !!ckMap()[dayKey(d)]}
function streakInfo(){
  var sm=studyMap(),cm=ckMap(),i,d=new Date(),tk=dayKey(),lab=['CN','T2','T3','T4','T5','T6','T7'];
  var streak=0;d=new Date();if(!dayActive(d))d.setDate(d.getDate()-1);
  while(dayActive(d)){streak++;d.setDate(d.getDate()-1)}
  var keys={};Object.keys(cm).forEach(function(k){if(cm[k])keys[k]=1});
  var ks=Object.keys(keys).sort(),best=0,run=0,prev=null;
  ks.forEach(function(k){var c=new Date(k+'T00:00:00');if(prev&&Math.round((c-prev)/864e5)===1)run++;else run=1;if(run>best)best=run;prev=c});
  best=Math.max(best,streak);
  var week=[];for(i=6;i>=0;i--){var dd=new Date();dd.setDate(dd.getDate()-i);var k2=dayKey(dd);
    week.push({key:k2,lab:i===0?'Nay':lab[dd.getDay()],today:i===0,on:dayActive(dd),checked:!!cm[k2]})}
  var ts=sm[tk]||0;
  return {streak:streak,best:best,checked:!!cm[tk],todaySec:ts,week:week,days:ks.length};
}
function checkIn(){
  var m=ckMap(),k=dayKey();if(m[k])return false;
  m[k]=1;rawSet.call(localStorage,'acc_checkin',JSON.stringify(m));setT('acc_checkin',Date.now());schedulePush();
  try{document.dispatchEvent(new Event('acc-streak'))}catch(e){}
  return true;
}
function gender(){var g=lsGet('acc_gender');return g==='m'||g==='f'?g:''}
window.ACC_SYNC={set:function(k,v){rawSet.call(localStorage,k,v);setT(k,Date.now());schedulePush();try{document.dispatchEvent(new Event('acc-exam'))}catch(e){}}};
function setGender(g){if(g!=='m'&&g!=='f')return;rawSet.call(localStorage,'acc_gender',g);setT('acc_gender',Date.now());schedulePush();try{document.dispatchEvent(new Event('acc-streak'))}catch(e){}}
window.ACC_STREAK={info:streakInfo,checkIn:checkIn,fmtDur:fmtDur,gender:gender,setGender:setGender};
function showProg(){
  flushStudy();
  var m=studyMap(),i,total=0;
  Object.keys(m).forEach(function(k){total+=m[k]||0});
  var SI=streakInfo(),streak=SI.streak,best=SI.best;
  var days=Object.keys(m).filter(function(k){return m[k]>=DAY_MIN});
  var today=m[dayKey()]||0,avg=days.length?total/days.length:0,doneToday=SI.checked;
  var left=Math.max(0,DAY_MIN-today),pct=Math.min(100,Math.round(today*100/DAY_MIN));
  var msg=doneToday?'Hôm nay bạn đã điểm danh, giữ vững chuỗi nhé! 🎉':(streak>0?'Hôm nay chưa điểm danh. Về Trang chủ bấm Điểm danh để giữ chuỗi '+streak+' ngày':'Về Trang chủ bấm Điểm danh để bắt đầu chuỗi mới');
  /* 7 ngày gần nhất: ngọn lửa nếu đủ 5 phút */
  var week='',max=1,list=[],lab=['CN','T2','T3','T4','T5','T6','T7'];
  for(i=6;i>=0;i--){var dd=new Date();dd.setDate(dd.getDate()-i);var s=m[dayKey(dd)]||0;list.push({d:dd,s:s,t:i===0});if(s>max)max=s}
  list.forEach(function(x){
    var on=SI.week[list.indexOf(x)].on;
    week+='<div class="acc-wd'+(on?' on':'')+(x.t?' td':'')+'"><span>'+(on?'🔥':(x.t?'•':'○'))+'</span><small>'+(x.t?'Nay':lab[x.d.getDay()])+'</small></div>';
  });
  var bars='';
  list.forEach(function(x){
    var h=Math.max(3,Math.round(x.s*84/max));
    bars+='<div class="acc-bar"><i style="height:'+(x.s?h:3)+'px" title="'+esc(fmtDur(x.s))+'"></i><small>'+lab[x.d.getDay()]+'</small></div>';
  });
  var S={};try{S=JSON.parse(lsGet('tv_flashcard_v1')||'{}')}catch(e){}
  var prog=S.prog||{},thuoc=0;Object.keys(prog).forEach(function(k){if(prog[k]&&prog[k].s==='thuoc')thuoc++});
  modal('<h3>Bảng tiến độ</h3>'
   +'<div class="acc-streak'+(streak>0?' live':'')+'"><div class="acc-fire">'+(streak>0?'🔥':'🕯️')+'</div><div class="acc-sn"><b>'+streak+'</b><span>ngày liên tiếp</span></div>'
   +'<div class="acc-sr"><small>Kỷ lục</small><b>'+best+'</b></div></div>'
   +'<div class="acc-week">'+week+'</div>'
   +'<div class="acc-today"><div class="acc-tl"><span>Hôm nay</span><span>Đã học '+fmtDur(today)+'</span></div><p>'+msg+'</p></div>'
   +'<div class="acc-stats">'
   +'<div class="acc-st"><b>'+fmtDur(total)+'</b><span>Tổng thời gian học</span></div>'
   +'<div class="acc-st"><b>'+days.length+'</b><span>Số ngày đã học (từ 5 phút)</span></div>'
   +'<div class="acc-st"><b>'+fmtDur(today)+'</b><span>Hôm nay</span></div>'
   +'<div class="acc-st"><b>'+fmtDur(avg)+'</b><span>Trung bình mỗi ngày học</span></div>'
   +'<div class="acc-st"><b>'+thuoc+'</b><span>Từ đã thuộc</span></div>'
   +'<div class="acc-st"><b>'+best+'</b><span>Chuỗi dài nhất</span></div></div>'
   +'<h4 class="acc-h4">7 ngày gần nhất</h4><div class="acc-chart">'+bars+'</div>'
   +'<p class="acc-note">Chuỗi tăng 1 mỗi ngày bạn bấm <b>Điểm danh</b> ở Trang chủ; bỏ lỡ một ngày là chuỗi về 0. Thời gian chỉ tính khi bạn đang học và có thao tác (bấm, gõ, chọn đáp án…) trong các chức năng học. Mở web mà không làm gì thì không tính.</p>');
}

/* ---------- Đăng nhập / đăng xuất / xóa ---------- */
var provider,authApi;
async function login(){
  try{
    await ensure();
    try{ await authApi.signInWithPopup(auth,provider) }
    catch(e){
      var c=e&&e.code;
      if(c==='auth/popup-blocked'||c==='auth/operation-not-supported-in-this-environment'){await authApi.signInWithRedirect(auth,provider)}
      else if(c!=='auth/popup-closed-by-user'&&c!=='auth/cancelled-popup-request')throw e;
    }
  }catch(e){toast('Đăng nhập chưa được: '+((e&&e.code)||'lỗi mạng').replace('auth/',''))}
}
async function logout(){
  try{await push()}catch(e){}
  await authApi.signOut(auth);
  if(window.ACC_GATE&&window.ACC_GATE.pro){window.ACC_GATE.setPro(false);try{sessionStorage.removeItem('acc_pro_reload')}catch(e){}location.reload();return}
  toast('Đã đăng xuất');
}
async function deleteAccount(){
  var uid=user.uid;
  await api.deleteDoc(api.doc(db,'users',uid));
  try{await authApi.deleteUser(auth.currentUser)}
  catch(e){
    if(e&&e.code==='auth/requires-recent-login'){await authApi.reauthenticateWithPopup(auth.currentUser,provider);await authApi.deleteUser(auth.currentUser)}
    else throw e;
  }
}

var auth,ready;
function ensure(){
  if(ready)return ready;
  ready=(async function(){
    var app=await import(FB+'firebase-app.js'),a=await import(FB+'firebase-auth.js'),f=await import(FB+'firebase-firestore.js');
    var inst=app.initializeApp(CFG);
    authApi=a;auth=a.getAuth(inst);provider=new a.GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});
    api=f;db=f.getFirestore(inst);
    a.onAuthStateChanged(auth,async function(u){
      user=u||null;render();
      if(!user&&window.ACC_GATE&&window.ACC_GATE.pro){window.ACC_GATE.setPro(false);try{sessionStorage.removeItem('acc_pro_reload')}catch(e){}location.reload();return}
      if(user){try{await pull()}catch(e){toast('Chưa đồng bộ được dữ liệu')}}
    });
    a.getRedirectResult(auth).catch(function(){});
  })();
  ready.catch(function(e){ready=null;console.warn('acc init',e&&e.message)});
  return ready;
}

render();
/* Khởi tạo sớm để nhận lại phiên đăng nhập đã lưu (sau khi trang rảnh) */
(window.requestIdleCallback||function(f){setTimeout(f,1200)})(function(){ensure().catch(function(){})});
})();

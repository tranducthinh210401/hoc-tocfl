/* Từ của tôi — tự tạo giáo trình riêng — © 2026 Học TOCFL cùng Thịnh & Loan
   Từ người dùng tự thêm được lưu ở localStorage "acc_mywords" (đồng bộ theo tài khoản, xem tai-khoan.js) và được đưa vào DATA như một
   giáo trình tên "MY" → mọi chức năng (Flashcard, Quiz, Nghe viết, Gõ từ, Ghép cặp, game…) dùng được ngay như giáo trình thường. */
(function(){
'use strict';
var KEY='acc_mywords',BOOK='MY',PFX='['+BOOK+'] 📖 ';
var S={lists:[],words:[],last:'',t:0};
function load(){try{var j=JSON.parse(localStorage.getItem(KEY)||'null');if(j&&j.words)S=Object.assign({lists:[],words:[],last:'',t:0},j)}catch(e){}}
function save(){S.t=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
load();
function liveLists(){return S.lists.filter(function(l){return !l.x})}
function liveWords(){return S.words.filter(function(w){return !w.x})}
function listTitle(l){return PFX+l.name}

/* ---------- đưa vào DATA ---------- */
function inject(){
  if(typeof DATA==='undefined')return;
  for(var i=DATA.length-1;i>=0;i--){var d=DATA[i];if((d.type==='word'&&/^\[MY\]/.test(d.lesson))||(d.type==='lesson'&&/^\[MY\]/.test(d.title)))DATA.splice(i,1)}
  var ls=liveLists();
  ls.forEach(function(l){
    DATA.push({type:'lesson',title:listTitle(l)});
    var ws=liveWords().filter(function(w){return w.l===l.id});
    ws.forEach(function(w,k){
      var ex=(w.ex||[]).filter(function(e){return e&&e.han});
      DATA.push({type:'word',stt:k+1,han:w.han,pinyin:w.py||'',nghia:w.vi||'',lesson:listTitle(l),wordType:w.pos||'',wordTypeLabel:w.pos||'',
        tocfl:'Từ của tôi',exampleHan:ex[0]?ex[0].han:'',examples:ex,mine:w.id});
    });
  });
}
inject();
window.MYW={
  state:function(){return S},
  words:liveWords,lists:liveLists
};

/* ---------- Thao tác ---------- */
function ensureList(id){
  var l=liveLists().filter(function(x){return x.id===(id||S.last)})[0]||liveLists()[0];
  if(!l){l={id:uid(),name:'Từ mới của tôi',a:Date.now()};S.lists.push(l)}
  S.last=l.id;return l;
}
function addWord(o,listId){
  var han=String(o.han||'').trim();if(!han)return null;
  var l=ensureList(listId);
  var dup=liveWords().filter(function(w){return w.l===l.id&&w.han===han})[0];
  if(dup){dup.py=o.pinyin||o.py||dup.py;dup.vi=o.nghia||o.vi||dup.vi;dup.pos=o.pos||dup.pos;if(o.ex&&o.ex.length)dup.ex=o.ex;dup.u=Date.now();save();refresh();return {w:dup,l:l,dup:true}}
  var w={id:uid(),l:l.id,han:han,py:String(o.pinyin||o.py||'').trim(),vi:String(o.nghia||o.vi||'').trim(),pos:String(o.pos||'').trim(),ex:(o.ex||[]).slice(0,2),a:Date.now(),u:Date.now()};
  S.words.push(w);save();refresh();
  try{var it=DATA.filter(function(d){return d.mine===w.id})[0];if(it&&window.SRS&&SRS.add)SRS.add(it)}catch(e){}
  return {w:w,l:l,dup:false};
}
function delWord(id){S.words.forEach(function(w){if(w.id===id){w.x=1;w.u=Date.now()}});save();refresh()}
function delList(id){S.lists.forEach(function(l){if(l.id===id){l.x=1;l.u=Date.now()}});S.words.forEach(function(w){if(w.l===id){w.x=1;w.u=Date.now()}});save();refresh()}

/* nạp lại DATA + bộ chọn bài của các chức năng, giữ nguyên lựa chọn hiện tại */
function refresh(){
  inject();
  try{
    PART_OF; var g={};DATA.forEach(function(d){if(d.type==='word'&&/^\[MY\]/.test(d.lesson))(g[d.lesson]=g[d.lesson]||[]).push(d)});
    Object.keys(g).forEach(function(k){var a=g[k],h=Math.ceil(a.length/2);a.forEach(function(d,i){PART_OF.set(d,i<h?'first':'second')})});
  }catch(e){}
  try{
    LESSON_SYNC.forEach(function(e){
      if(e.bookSel.value!==BOOK)return;
      var keep=e.selectEl.value;e.fill(BOOK);
      var has=Array.prototype.some.call(e.selectEl.options,function(o){return o.value===keep});
      e.selectEl.value=has?keep:('@'+BOOK);
    });
    refreshParts();
  }catch(e){}
  render();
  try{if(window.SRS&&SRS.reindex)SRS.reindex()}catch(e){}
}
window.MYW.add=function(o,listId){
  var r=addWord(o,listId);if(!r)return null;
  toast(r.dup?('Đã cập nhật “'+r.w.han+'” trong “'+r.l.name+'”'):('Đã thêm “'+r.w.han+'” vào “'+r.l.name+'” và lịch ôn tập'));
  return r;
};
function toast(msg){
  var t=document.getElementById('mw-toast');
  if(!t){t=document.createElement('div');t.id='mw-toast';t.style.cssText='position:fixed;left:50%;bottom:92px;transform:translateX(-50%);background:#1b2a4e;color:#fff;padding:10px 18px;border-radius:999px;font:700 14px/1.3 system-ui,sans-serif;z-index:99999;box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:88vw;text-align:center;opacity:0;transition:opacity .2s;pointer-events:none';document.body.appendChild(t)}
  t.textContent=msg;t.style.opacity='1';clearTimeout(t._t);t._t=setTimeout(function(){t.style.opacity='0'},2600);
}

/* ---------- Giao diện ---------- */
var panel,root,fillSeq=0,curList='',q='';
function localLookup(han){
  var hit=null;DATA.forEach(function(d){if(!hit&&d.type==='word'&&d.han===han&&!/^\[MY\]/.test(d.lesson))hit=d});
  return hit;
}
function localVi(t){
  var k=t.trim().toLowerCase();if(!k)return null;var best=null;
  DATA.forEach(function(d){if(d.type!=='word'||/^\[(MY|GP)\]/.test(d.lesson||'')||!d.nghia)return;
    var parts=String(d.nghia).toLowerCase().split(/\s*[;,/，；]\s*/).map(function(x){return x.replace(/\(.*?\)/g,'').replace(/^(là|to be)\s+/,'').trim()});
    if(parts.indexOf(k)>=0&&(!best||d.han.length<best.han.length))best=d});
  return best;
}
function fromData(d){return {han:d.han,pinyin:d.pinyin||'',nghia:d.nghia||'',pos:d.wordTypeLabel||'',ex:(d.examples||[]).slice(0,1)}}
/* Nhập chữ Hán hoặc nghĩa Việt → trả về đủ Hán/pinyin/nghĩa (giáo trình trước, AI sau) */
function resolve(text){
  var t=text.trim(),isHan=/^[㐀-鿿豈-﫿]+$/.test(t),d=isHan?localLookup(t):localVi(t);
  if(d)return Promise.resolve(fromData(d));
  return aiFill(t).then(function(r){var l=r.han&&localLookup(r.han);if(l&&isHan===false)return fromData(l);r.pos=r.pos||'';r.ex=(l&&l.examples||[]).slice(0,1);return r});
}
function aiFill(text){
  var API=(window.TRO_LY_API||'https://tro-ly-tocfl.tranducthinh210401.workers.dev').replace(/\/$/,'');
  return fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({task:'translate',q:text.slice(0,120)})})
   .then(function(r){return r.json()}).then(function(j){
     if(!j||!j.ok||!j.data)throw new Error(j&&j.error||'fail');var d=j.data,zh=/^[㐀-鿿豈-﫿]/.test(text.trim())||d.direction==='zh2vi';
     return zh?{han:d.traditional||text.trim(),pinyin:d.pinyin||'',nghia:[d.translation].concat(d.alternatives||[]).filter(Boolean).slice(0,3).join('; ')}
              :{han:d.translation||'',pinyin:d.pinyin||'',nghia:text.trim()};
   });
}
function render(){
  if(!root)return;
  var ls=liveLists();if(!curList||!ls.some(function(l){return l.id===curList}))curList=(ls[0]||{}).id||'';
  var cur=ls.filter(function(l){return l.id===curList})[0],ws=liveWords().filter(function(w){return w.l===curList});
  var qq=q.trim().toLowerCase();if(qq)ws=ws.filter(function(w){return (w.han+' '+w.py+' '+w.vi).toLowerCase().indexOf(qq)>=0});
  var keep={han:val('mw-han'),py:val('mw-py'),vi:val('mw-vi'),pos:val('mw-pos'),smart:val('mw-smart')};
  var h='<h2>Từ của tôi</h2><p class="mw-sub">Gặp từ nào chưa biết thì thêm vào đây. Mỗi danh sách là một “giáo trình” riêng: học bằng Flashcard, Quiz, Nghe viết, Gõ từ, Ghép cặp… như giáo trình thường, và từ mới tự vào lịch Ôn tập ngắt quãng. Lưu theo tài khoản đăng nhập.</p>';
  h+='<div class="mw-card"><div class="mw-row"><select id="mw-list" aria-label="Danh sách">'+ls.map(function(l){return '<option value="'+l.id+'"'+(l.id===curList?' selected':'')+'>'+esc(l.name)+' ('+liveWords().filter(function(w){return w.l===l.id}).length+')</option>'}).join('')+'</select>'
   +'<button class="mw-btn ghost" id="mw-newl">＋ Danh sách mới</button>'+(cur?'<button class="mw-btn ghost" id="mw-ren">Đổi tên</button><button class="mw-btn ghost danger" id="mw-dell">Xóa danh sách</button>':'')+'</div></div>';
  h+='<div class="mw-card"><h3>Thêm từ mới</h3><div class="mw-row"><input id="mw-smart" placeholder="Gõ chữ Hán hoặc nghĩa tiếng Việt, rồi bấm Enter" autocomplete="off"><button class="mw-btn big" id="mw-quick">✨ Thêm tự động</button></div><div class="mw-hint">Chỉ cần gõ chữ Hán <i>hoặc</i> nghĩa tiếng Việt — pinyin, nghĩa và ví dụ sẽ tự điền từ giáo trình hoặc nhờ Lona dịch.</div><details class="mw-more"><summary>Muốn tự điền/chỉnh tay?</summary><div class="mw-row" style="margin:8px 0"><button class="mw-btn" id="mw-fill">✨ Chỉ tra &amp; điền (xem trước)</button></div>'
   +'<div class="mw-grid"><label>Chữ Hán<input id="mw-han" placeholder="例：學習" autocomplete="off"></label><label>Pinyin<input id="mw-py" placeholder="xuéxí" autocomplete="off"></label><label class="w2">Nghĩa tiếng Việt<input id="mw-vi" placeholder="học tập" autocomplete="off"></label><label>Loại từ (tuỳ chọn)<input id="mw-pos" placeholder="động từ" autocomplete="off"></label></div><div class="mw-row" style="margin-top:10px"><button class="mw-btn" id="mw-add">Thêm bản đã điền</button></div></details><div class="mw-row" style="margin-top:6px"><span class="mw-msg" id="mw-msg"></span></div></div>'
   ;
  if(cur){
    h+='<div class="mw-card"><div class="mw-row" style="justify-content:space-between"><h3 style="margin:0">'+esc(cur.name)+' · '+liveWords().filter(function(w){return w.l===curList}).length+' từ</h3><input id="mw-q" class="mw-q" placeholder="Tìm trong danh sách…" value="'+esc(q)+'"></div>';
    if(liveWords().some(function(w){return w.l===curList})){
      h+='<div class="mw-study"><b>Học danh sách này:</b>'+[['flash','Flashcard'],['quiz','Quiz'],['listen','Nghe viết'],['type','Gõ từ'],['match','Ghép cặp'],['list','Danh sách từ']].map(function(t){return '<button class="mw-chip" data-go="'+t[0]+'">'+t[1]+'</button>'}).join('')+'<button class="mw-chip srs" data-go="srs">＋ Cả danh sách vào Ôn tập</button></div>';
    }
    h+='<div class="mw-list">'+(ws.length?ws.map(function(w){return '<div class="mw-w"><button class="mw-spk" data-say="'+esc(w.han)+'" aria-label="Nghe">🔊</button><div class="mw-wt"><span class="mw-h">'+esc(w.han)+'</span><span class="mw-p">'+esc(w.py)+'</span><div class="mw-v">'+esc(w.vi)+(w.pos?' <i>· '+esc(w.pos)+'</i>':'')+'</div></div><button class="mw-x" data-del="'+w.id+'" aria-label="Xóa">✕</button></div>'}).join(''):'<div class="mw-empty">'+(qq?'Không có từ nào khớp.':'Chưa có từ nào. Thêm từ đầu tiên ở khung phía trên, hoặc bấm nút “＋” ở thẻ từ của Lona / Từ điển.')+'</div>')+'</div></div>';
  }
  root.innerHTML=h;
  set('mw-han',keep.han);set('mw-py',keep.py);set('mw-vi',keep.vi);set('mw-pos',keep.pos);set('mw-smart',keep.smart);
  wire();
}
function val(id){var e=document.getElementById(id);return e?e.value:''}
function set(id,v){var e=document.getElementById(id);if(e&&v)e.value=v}
function msg(t,bad){var m=document.getElementById('mw-msg');if(m){m.textContent=t;m.style.color=bad?'#d9473f':'var(--c,#c9892b)'}}
function wire(){
  var $=function(i){return document.getElementById(i)};
  $('mw-list')&&($('mw-list').onchange=function(){curList=this.value;S.last=curList;save();q='';render()});
  $('mw-newl')&&($('mw-newl').onclick=function(){var n=prompt('Tên danh sách mới:','');if(!n||!n.trim())return;var l={id:uid(),name:n.trim().slice(0,40),a:Date.now()};S.lists.push(l);curList=l.id;S.last=l.id;save();refresh()});
  $('mw-ren')&&($('mw-ren').onclick=function(){var l=liveLists().filter(function(x){return x.id===curList})[0];var n=prompt('Tên mới:',l.name);if(!n||!n.trim())return;l.name=n.trim().slice(0,40);l.u=Date.now();save();refresh()});
  $('mw-dell')&&($('mw-dell').onclick=function(){var l=liveLists().filter(function(x){return x.id===curList})[0];if(!confirm('Xóa danh sách “'+l.name+'” và toàn bộ từ trong đó?'))return;delList(curList);curList=''});
  $('mw-q')&&($('mw-q').oninput=function(){q=this.value;var p=this.selectionStart;render();var n=document.getElementById('mw-q');if(n){n.focus();n.setSelectionRange(p,p)}});
  /* gõ chữ Hán có sẵn trong giáo trình → tự điền */
  $('mw-han').oninput=function(){var v=this.value.trim();if(!v)return;var d=localLookup(v);if(d){if(!$('mw-py').value)$('mw-py').value=d.pinyin||'';if(!$('mw-vi').value)$('mw-vi').value=d.nghia||'';if(!$('mw-pos').value)$('mw-pos').value=d.wordTypeLabel||''; msg('Từ này có trong giáo trình, đã điền sẵn.')}};
  var run=function(){
    var t=$('mw-smart').value.trim()||$('mw-han').value.trim();if(!t){msg('Hãy nhập chữ Hán hoặc nghĩa tiếng Việt vào ô tra.',1);return}
    var b=$('mw-fill');b.disabled=true;b.textContent='Đang tra…';var my=++fillSeq;msg('');
    resolve(t).then(function(r){if(my!==fillSeq)return;$('mw-han').value=r.han||'';$('mw-py').value=r.pinyin||'';$('mw-vi').value=r.nghia||'';$('mw-pos').value=r.pos||'';msg('Đã điền — kiểm tra lại rồi bấm Thêm.')})
     .catch(function(e){msg(e&&/limit/.test(e.message)?'Hôm nay Lona đã hết lượt tra miễn phí, bạn tự điền nhé.':'Chưa tra được, bạn tự điền nhé.',1)})
     .then(function(){b.disabled=false;b.innerHTML='✨ Chỉ tra &amp; điền (xem trước)'});
  };
  $('mw-fill').onclick=run;
  var busy=false;
  function finishAdd(r){
    ['mw-han','mw-py','mw-vi','mw-pos','mw-smart'].forEach(function(i){var e=$(i);if(e)e.value=''});
    if(r)msg('');var e=$('mw-smart');e&&e.focus();
  }
  var quick=function(){
    if(busy)return;var t=$('mw-smart').value.trim();
    if(!t){msg('Gõ chữ Hán hoặc nghĩa tiếng Việt vào ô trên nhé.',1);return}
    var qb=$('mw-quick');busy=true;qb.disabled=true;qb.textContent='Đang thêm…';msg('');
    resolve(t).then(function(r){
      if(!r.han||!r.nghia){msg('Chưa tra ra từ này, bạn mở "tự điền/chỉnh tay" để nhập nhé.',1);return}
      var rr=window.MYW.add({han:r.han,pinyin:r.pinyin,nghia:r.nghia,pos:r.pos,ex:r.ex||[]},curList);finishAdd(rr);
    }).catch(function(e){msg(e&&/limit/.test(e.message)?'Hôm nay Lona đã hết lượt tra miễn phí, bạn mở "tự điền/chỉnh tay" để nhập nhé.':'Chưa tra được (mạng?), bạn mở "tự điền/chỉnh tay" để nhập nhé.',1)})
     .then(function(){busy=false;var q2=$('mw-quick');if(q2){q2.disabled=false;q2.innerHTML='✨ Thêm tự động'}});
  };
  $('mw-quick').onclick=quick;$('mw-smart').onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();quick()}};
  $('mw-add').onclick=function(){
    var han=$('mw-han').value.trim(),vi=$('mw-vi').value.trim();
    if(!han){msg('Cần nhập chữ Hán.',1);return}if(!vi){msg('Cần nhập nghĩa tiếng Việt.',1);return}
    var ex=[],d=localLookup(han);if(d&&d.examples)ex=d.examples.slice(0,1);
    var r=window.MYW.add({han:han,pinyin:$('mw-py').value,nghia:vi,pos:$('mw-pos').value,ex:ex},curList);
    finishAdd(r);
  };
  root.querySelectorAll('[data-del]').forEach(function(b){b.onclick=function(){delWord(b.dataset.del)}});
  root.querySelectorAll('.mw-spk').forEach(function(b){b.onclick=function(){try{playWord(b.dataset.say,b,{silent:true})}catch(e){}}});
  root.querySelectorAll('[data-go]').forEach(function(b){b.onclick=function(){go(b.dataset.go)}});
}
function go(tab){
  if(tab==='srs'){
    var n=0;DATA.forEach(function(d){if(d.type==='word'&&d.lesson&&d.lesson===PFX+(liveLists().filter(function(l){return l.id===curList})[0]||{}).name){try{if(SRS.add(d))n++}catch(e){}}});
    toast(n?('Đã thêm '+n+' từ vào lịch Ôn tập'):'Các từ này đã có trong lịch Ôn tập');return;
  }
  var l=liveLists().filter(function(x){return x.id===curList})[0];if(!l)return;
  try{
    LESSON_SYNC.forEach(function(e){if(e.bookSel.value!==BOOK){e.bookSel.value=BOOK;e.fill(BOOK)}e.selectEl.value=listTitle(l)});
    var e0=LESSON_SYNC.filter(function(e){return e.selectEl.id==='lessonFilter-'+tab})[0];
    if(e0){e0.selectEl.dispatchEvent(new Event('change'))}
  }catch(e){}
  var b=document.querySelector('.tab-btn[data-tab="'+tab+'"]');if(b)b.click();
}

function css(){
  var s=document.createElement('style');s.textContent=''
  +'#panel-mywords .mw-wrap{max-width:860px;margin:0 auto;padding:18px 16px 120px}#panel-mywords h2{margin:0 0 4px;font-size:24px;color:var(--text)}#panel-mywords h3{margin:0 0 10px;font-size:15.5px;color:var(--text)}'
  +'.mw-sub{color:var(--text-secondary);margin:0 0 14px;font-size:14.5px;line-height:1.55}.mw-card{background:var(--surface);border:1px solid var(--border-soft);border-radius:20px;padding:16px;margin-bottom:14px}'
  +'.mw-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.mw-row select,#panel-mywords input{height:42px;border-radius:12px;border:1px solid var(--border-soft);background:var(--surface-2,#fff);color:var(--text);padding:0 12px;font:inherit;font-size:14.5px;min-width:0;box-sizing:border-box}'
  +'.mw-row select{flex:1 1 200px}.mw-row #mw-smart{flex:1 1 220px}.mw-q{flex:1 1 160px;max-width:260px}'
  +'.mw-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}.mw-grid label{display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:700;color:var(--text-secondary)}.mw-grid .w2{grid-column:1/-1}.mw-grid input{width:100%}'
  +'.mw-btn{height:42px;padding:0 18px;border-radius:999px;border:0;background:var(--c,#c9892b);color:#fff;font:inherit;font-weight:800;font-size:14px;cursor:pointer}.mw-btn.ghost{background:var(--surface-2,#f4f6fa);color:var(--text);border:1px solid var(--border-soft)}.mw-btn.danger{color:#d9473f}.mw-btn.big{height:46px;padding:0 26px;font-size:15px}.mw-btn[disabled]{opacity:.5}'
  +'.mw-hint{font-size:13px;color:var(--text-tertiary,#888);margin:8px 2px 0}.mw-more{margin-top:10px}.mw-more summary{cursor:pointer;font-weight:700;font-size:13.5px;color:var(--text-secondary,#666)}'
  +'.mw-msg{font-size:13.5px;font-weight:700}.mw-study{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px;font-size:13.5px;color:var(--text)}.mw-chip{border:1px solid var(--border-soft);background:var(--surface-2,#f4f6fa);color:var(--text);border-radius:999px;padding:7px 14px;font:inherit;font-weight:700;font-size:13px;cursor:pointer}.mw-chip.srs{background:var(--c,#c9892b);color:#fff;border-color:transparent}'
  +'.mw-w{display:flex;align-items:center;gap:10px;padding:10px 4px;border-top:1px solid var(--border-soft)}.mw-w:first-child{border-top:0}.mw-wt{flex:1;min-width:0}.mw-h{font-size:20px;font-weight:800;color:var(--text);margin-right:8px}.mw-p{font-weight:700;color:var(--c,#c9892b);font-size:14px}.mw-v{color:var(--text-secondary);font-size:14.5px;line-height:1.45}.mw-v i{font-style:normal;opacity:.8}'
  +'.mw-spk{width:36px;height:36px;border-radius:50%;border:1px solid var(--border-soft);background:var(--surface-2,#fff);cursor:pointer;flex:none}.mw-x{width:32px;height:32px;border-radius:50%;border:0;background:transparent;color:var(--text-secondary);font-size:16px;cursor:pointer;flex:none}.mw-x:hover{color:#d9473f;background:var(--surface-2,#f4f6fa)}.mw-empty{padding:18px 4px;color:var(--text-secondary);font-size:14.5px;line-height:1.55}'
  +'@media (max-width:560px){.mw-grid{grid-template-columns:1fr}}';
  document.head.appendChild(s);
}
/* nút “＋ Từ của tôi” ở Từ điển và Lona */
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('.mw-addbtn');if(!b)return;e.preventDefault();e.stopPropagation();
  var d=b.dataset;window.MYW.add({han:d.han,pinyin:d.py,nghia:d.vi,pos:d.pos,ex:d.exh?[{han:d.exh,pinyin:d.exp||'',vi:d.exv||''}]:[]});
  b.textContent='✓ Đã thêm';b.disabled=true;
},true);
function init(){
  panel=document.getElementById('panel-mywords');if(!panel)return;css();
  panel.innerHTML='<div class="toolbar"><div class="tb-brand mid"><b>Học TOCFL<em>cùng Thịnh &amp; Loan</em></b></div></div><div class="mw-wrap" id="mw-root"></div>';
  root=panel.querySelector('#mw-root');render();
  window.addEventListener('storage',function(ev){if(ev.key===KEY){load();refresh()}});
  var tb=document.querySelector('.tab-btn[data-tab="mywords"]');if(tb)tb.addEventListener('click',function(){load();render()});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

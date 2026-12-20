/* ============ Tilo Dictionary — từ điển tiếng Trung Đài Loan ============
   Hoàn toàn miễn phí, không cần đăng nhập, không gọi AI trả phí.
   Dữ liệu (thư mục dict/, do tools/build_dict.py dựng sẵn, tải theo từng mảnh nhỏ):
     • Kho từ vựng TOCFL của Tilo: nghĩa tiếng Việt, ví dụ, cấp độ TOCFL
     • 教育部《重編國語辭典修訂本》: định nghĩa tiếng Trung, loại từ, zhuyin, bộ thủ (CC BY-ND 3.0 TW)
     • CC-CEDICT: nghĩa tiếng Anh, chữ giản thể (CC BY-SA 4.0)
   Từ không có trong kho của Tilo chỉ có nghĩa Anh + định nghĩa Trung và được ghi rõ "chưa có nghĩa tiếng Việt". */
(function(){
'use strict';
var root = document.getElementById('td-root');
if(!root) return;
var BASE = 'dict/';

/* ---------- tiện ích ---------- */
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function $(sel, r){ return (r || root).querySelector(sel); }
function lsGet(k, d){ try{ var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; } }
function lsSet(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
function bkt(ch, bits){ return Math.imul(ch.codePointAt(0), 0x9E3779B1) >>> (32 - bits); }
function hex(n, w){ var s = n.toString(16); while(s.length < w) s = '0' + s; return s; }
function first(w){ return String.fromCodePoint(w.codePointAt(0)); }
function chars(w){ return Array.from(w); }
function vnorm(s){ return String(s).toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }
function pkey(s){ return String(s).replace(/ü/gi, 'u').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, ''); }
function uniq(a){ var o = [], s = {}; a.forEach(function(x){ if(x && !s[x]){ s[x] = 1; o.push(x); } }); return o; }
var HAN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]|[\ud840-\ud87f][\udc00-\udfff]/;
var PYONLY = /[āēīōūǎěǐǒǔǖǘǚǜü]/i;
var VIONLY = /[ảãạăằắẳẵặâầấẩẫậẻẽẹêềếểễệỉĩịỏõọôồốổỗộơờớởỡợủũụưừứửữựỳýỷỹỵđ]/i;
var AMBIG = /[áàéèíìóòúù]/i;
var POS = { n:'Danh từ', v:'Động từ', a:'Tính từ', adv:'Phó từ', pron:'Đại từ', m:'Lượng từ', prep:'Giới từ', conj:'Liên từ', ptc:'Trợ từ', o:'Khác' };
var POSORD = ['n', 'v', 'a', 'adv', 'pron', 'm', 'prep', 'conj', 'ptc', 'o'];
var MOEPOS = { '名':'n', '動':'v', '形':'a', '副':'adv', '助':'ptc', '連':'conj', '代':'pron', '介':'prep', '量':'m', '擬':'o', '歎':'o', '嘆':'o', '綴':'o' };
function moePosLabel(t){ return uniq(String(t || '').split(/[、,，]/).map(function(c){ return POS[MOEPOS[c.trim()]] || ''; })).join(', '); }

/* ---------- tải dữ liệu theo mảnh (có bộ nhớ đệm) ---------- */
var cache = {};
function J(path){
  if(cache[path]) return cache[path];
  var p = fetch(BASE + path).then(function(r){ if(!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  cache[path] = p;
  p.catch(function(){ delete cache[path]; });
  return p;
}
function shardH(ch){ return J('h/' + hex(bkt(ch, 10), 3) + '.json'); }
function getEntry(w){ return shardH(first(w)).then(function(s){ return s[w] || null; }); }
function ownRows(){ return J('own.json'); }
function meta(){ return J('meta.json'); }

/* ---------- lưu trên máy (đồng bộ theo tài khoản qua tai-khoan.js) ---------- */
var FAV = lsGet('td_fav_v1', { items:{}, groups:[] });
if(!FAV.items) FAV = { items:{}, groups:[] };
function saveFav(){ lsSet('td_fav_v1', FAV); }
var HIST = lsGet('td_hist_v1', []);
function pushHist(q){ HIST = [q].concat(HIST.filter(function(x){ return x !== q; })).slice(0, 15); lsSet('td_hist_v1', HIST); }
function isFav(w){ return !!FAV.items[w]; }

/* ---------- trạng thái ---------- */
var S = { view:'home', q:'', mode:'', cands:[], pos:0, shown:0, lvl:'', pg:'', note:'', token:0,
          levelSel:null, levelPage:0, levelPg:'', savedGroup:'*', savedQ:'' };
var hyCache = {};

/* ---------- khung giao diện ---------- */
root.innerHTML =
  '<header class="td-head">' +
    '<div class="td-logo"><span class="td-logo-han">字</span><span><b>Tilo Dictionary</b><i>Từ điển tiếng Trung Đài Loan</i></span></div>' +
    '<nav class="td-nav" aria-label="Điều hướng từ điển">' +
      '<button type="button" data-v="home">Trang chủ</button>' +
      '<button type="button" data-v="search">Từ điển</button>' +
      '<button type="button" data-v="saved">Từ đã lưu <span class="td-n" id="td-favn"></span></button>' +
      '<button type="button" data-v="levels">Từ vựng TOCFL</button>' +
    '</nav>' +
    '<button type="button" class="td-back" id="td-back">← Trang chủ Tilo</button>' +
  '</header>' +
  '<section class="td-searchbox" id="td-sb">' +
    '<form class="td-form" id="td-form" autocomplete="off" role="search">' +
      '<span class="td-mag" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg></span>' +
      '<input id="td-input" type="text" enterkeyhint="search" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Nhập từ tiếng Trung, Pinyin hoặc nghĩa tiếng Việt..." aria-label="Tra từ điển">' +
      '<button type="button" class="td-clear" id="td-clear" aria-label="Xóa" hidden>✕</button>' +
      '<button type="submit" class="td-go">Tra</button>' +
      '<ul class="td-sug" id="td-sug" role="listbox" hidden></ul>' +
    '</form>' +
  '</section>' +
  '<main id="td-main" aria-live="polite"></main>' +
  '<footer class="td-foot">Dữ liệu: 教育部《重編國語辭典修訂本》· CC-CEDICT · kho từ vựng TOCFL do Tilo biên soạn. <a href="#" id="td-src">Nguồn &amp; giấy phép</a></footer>';
var elMain = $('#td-main'), elIn = $('#td-input'), elSug = $('#td-sug'), elClear = $('#td-clear');

var sheet = document.createElement('div');
sheet.className = 'td-sheet'; sheet.id = 'td-detail'; sheet.hidden = true;
sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-label', 'Chi tiết từ');
sheet.innerHTML = '<div class="td-sheet-bg" data-close="1"></div><div class="td-sheet-box"><button type="button" class="td-x" data-close="1" aria-label="Đóng">✕</button><div class="td-sheet-in" id="td-sheet-in"></div></div>';
document.body.appendChild(sheet);
var elSheetIn = sheet.querySelector('#td-sheet-in');

/* ---------- mảnh ghép giao diện ---------- */
function spk(txt){ return '<button type="button" class="td-ib td-spk" data-say="' + esc(txt) + '" aria-label="Nghe phát âm">🔊</button>'; }
function heart(w, py, vi){
  var on = isFav(w);
  return '<button type="button" class="td-ib td-fav' + (on ? ' on' : '') + '" data-fav="' + esc(w) + '" data-py="' + esc(py || '') + '" data-vi="' + esc(vi || '') + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Bỏ lưu từ' : 'Lưu từ') + '">' + (on ? '♥' : '♡') + '</button>';
}
function tags(pg, lv){
  var h = '';
  (pg || []).forEach(function(g){ if(POS[g]) h += '<span class="td-tag td-pos">' + POS[g] + '</span>'; });
  uniq(lv || []).forEach(function(l){ h += '<span class="td-tag td-lv">' + esc(l) + '</span>'; });
  return h;
}
function loading(msg){ return '<div class="td-state"><div class="td-spin" aria-hidden="true"></div><p>' + esc(msg || 'Đang tải…') + '</p></div>'; }
function errBox(retry){
  return '<div class="td-state td-err"><p><b>Không tải được dữ liệu từ điển.</b><br>Kiểm tra kết nối mạng rồi thử lại.</p><button type="button" class="td-btn" data-retry="' + esc(retry || '') + '">Thử lại</button></div>';
}

/* ---------- nhận diện loại truy vấn ---------- */
function detect(q){
  if(HAN.test(q)) return 'han';
  if(PYONLY.test(q) || /[a-z]+[1-5]\b/i.test(q)) return 'py';
  if(VIONLY.test(q)) return 'vi';
  if(AMBIG.test(q)) return 'both';
  return 'both';
}

/* ---------- tìm kiếm ---------- */
function cand(t, o){ o = o || {}; o.t = t; return o; }

async function searchHan(q){
  q = q.replace(/\s+/g, '');
  var out = [], seen = {};
  function add(t, o){ if(!seen[t]){ seen[t] = 1; out.push(cand(t, o)); } }
  var s0 = await shardH(first(q));
  var bases = [];
  if(s0[q]){ add(q, { e: s0[q], mark: 'exact' }); bases.push(q); }
  else {
    var sm = await J('s/' + hex(bkt(first(q), 8), 2) + '.json').catch(function(){ return {}; });
    (sm[q] || []).forEach(function(t){ bases.push(t); });
    for(var i = 0; i < bases.length; i++){ var e = await getEntry(bases[i]); if(e) add(bases[i], { e: e, mark: 'exact', simp: q }); }
  }
  /* từ bắt đầu bằng cụm đã nhập (cùng chữ đầu nên nằm cùng một mảnh dữ liệu) */
  var pre = [], shs = {};
  var bs = bases.length ? bases : [q];
  for(var bi = 0; bi < bs.length; bi++){
    var b = bs[bi], sh = shs[first(b)] || (shs[first(b)] = await shardH(first(b)));
    Object.keys(sh).forEach(function(k){ if(k !== b && k.indexOf(b) === 0){ pre.push(k); s0[k] = sh[k]; } });
  }
  if(!bases.length && !pre.length){
    /* chữ giản thể ở đầu: tìm các từ giản thể bắt đầu bằng cụm này rồi đổi ra phồn thể */
    var sm2 = await J('s/' + hex(bkt(first(q), 8), 2) + '.json').catch(function(){ return {}; });
    Object.keys(sm2).forEach(function(k){ if(k.indexOf(q) === 0) (sm2[k] || []).forEach(function(t){ pre.push(t); }); });
  }
  pre.sort(function(a, b){
    var ea = s0[a], eb = s0[b];
    var oa = ea && ea.o ? 0 : 1, ob = eb && eb.o ? 0 : 1;
    return oa - ob || a.length - b.length || (a < b ? -1 : 1);
  });
  pre.slice(0, 80).forEach(function(t){ add(t, s0[t] ? { e: s0[t] } : {}); });
  /* từ trong kho TOCFL có chứa cụm này ở giữa/cuối */
  try{
    var rows = await ownRows();
    var qs = bases.length ? bases : [q];
    rows.forEach(function(r){ if(qs.some(function(b){ return r[0].indexOf(b) > 0; })) add(r[0], { row: r }); });
  }catch(e){}
  /* không có gì: tách từng chữ */
  if(!out.length && chars(q).length > 1){
    var cs = uniq(chars(q));
    for(var j = 0; j < cs.length; j++){ var ce = await getEntry(cs[j]); if(ce) add(cs[j], { e: ce }); }
    if(out.length) S.note = 'Không có từ 「' + q + '」 trong từ điển. Dưới đây là từng chữ riêng lẻ.';
  }
  return out;
}

function pyShards(k, m){
  if(k.length === 1) return [k];
  var p2 = k.slice(0, 2);
  if(m.deep && m.deep[p2]){
    if(k.length >= 3) return [k.slice(0, 3)];
    return m.deep[p2].slice(0, 14);
  }
  return [p2];
}
async function searchPy(q){
  var k = pkey(q); if(!k) return [];
  var m = await meta();
  var lists = await Promise.all(pyShards(k, m).map(function(n){ return J('p/' + n + '.json').catch(function(){ return []; }); }));
  var rows = [].concat.apply([], lists);
  var ex = [], pre = [];
  rows.forEach(function(r){ if(r[1] === k) ex.push(r); else if(r[1].indexOf(k) === 0) pre.push(r); });
  var seen = {}, out = [];
  ex.concat(pre).slice(0, 120).forEach(function(r){ if(!seen[r[0]]){ seen[r[0]] = 1; out.push(cand(r[0])); } });
  return out;
}

async function searchVi(q){
  var nq = vnorm(q); if(!nq) return [];
  var rows = await ownRows();
  var sc = [];
  rows.forEach(function(r){
    var n = r[5], s;
    if(n === nq) s = 0;
    else if(n.indexOf(nq) === 0) s = 1;
    else if((' ' + n).indexOf(' ' + nq) >= 0) s = 2;
    else if(n.indexOf(nq) >= 0) s = 3;
    else return;
    sc.push([s, r[2].length, r]);
  });
  sc.sort(function(a, b){ return a[0] - b[0] || a[1] - b[1]; });
  var seen = {}, out = [];
  sc.forEach(function(x){ var r = x[2]; var k = r[0] + '|' + r[2]; if(!seen[k]){ seen[k] = 1; out.push(cand(r[0], { row: r, vs: x[0] })); } });
  return out.slice(0, 150);
}

async function runSearch(q){
  var kind = detect(q);
  if(kind === 'han') return searchHan(q);
  if(kind === 'py') return searchPy(q);
  if(kind === 'vi') return searchVi(q);
  var res = await Promise.all([searchPy(q).catch(function(){ return []; }), searchVi(q).catch(function(){ return []; })]);
  var p = res[0], v = res[1], seen = {}, out = [];
  function add(c){ var k = c.row ? c.t + '|' + c.row[2] : c.t; if(!seen[k]){ seen[k] = 1; out.push(c); } }
  var k = pkey(q);
  /* pinyin khớp đúng → tiếng Việt khớp tốt → phần còn lại */
  var pe = [], pr = [];
  p.forEach(function(c){ pe.push(c); });
  v.filter(function(c){ return c.vs <= 1; }).forEach(add);
  pe.slice(0, 20).forEach(add);
  v.forEach(add);
  pe.slice(20).forEach(add);
  return out;
}

/* ---------- dựng dữ liệu hiển thị cho từng kết quả ---------- */
async function hydrate(c){
  var key = c.row ? c.t + '|' + c.row[2] : c.t;
  if(hyCache[key]) return hyCache[key];
  var d;
  if(c.row){
    d = { t: c.row[0], py: c.row[1], vi: c.row[2], pg: c.row[3] || [], lv: c.row[4] ? [c.row[4]] : [], own: true };
  } else {
    var e = c.e || await getEntry(c.t);
    if(!e){ d = { t: c.t, py: '', vi: '', pg: [], lv: [], missing: true }; }
    else {
      var own = e.o || [];
      var vi = uniq(own.map(function(o){ return o.n; })).slice(0, 2).join('; ');
      var en = e.e && e.e[0] ? e.e[0].g.slice(0, 3).join('; ') : '';
      var zh = '';
      if(e.m && e.m[0] && e.m[0].d && e.m[0].d[0]) zh = e.m[0].d[0].d;
      d = { t: e.t, py: (e.p || []).slice(0, 2).join(' · '), vi: vi, en: en, zh: zh, pg: e.g || [],
            lv: uniq(own.map(function(o){ return o.lv; })), own: !!own.length, simp: e.s || '' };
    }
  }
  hyCache[key] = d;
  return d;
}

function passes(d){
  if(S.lvl){
    if(S.lvl === '__none'){ if(d.lv.length) return false; }
    else if(d.lv.indexOf(S.lvl) < 0) return false;
  }
  if(S.pg && d.pg.indexOf(S.pg) < 0) return false;
  return true;
}

function resCard(d){
  var meaning;
  if(d.vi) meaning = '<div class="td-vi">' + esc(d.vi) + '</div>';
  else meaning = '<div class="td-novi">Chưa có nghĩa tiếng Việt</div>';
  var sub = '';
  if(!d.vi && d.en) sub += '<div class="td-en">' + esc(d.en) + '</div>';
  else if(d.vi && d.en) sub += '<div class="td-en td-faint">' + esc(d.en) + '</div>';
  if(!d.vi && !d.en && d.zh) sub += '<div class="td-zh">' + esc(d.zh) + '</div>';
  return '<article class="td-res" data-open="' + esc(d.t) + '" tabindex="0">' +
    '<div class="td-res-main"><div class="td-han">' + esc(d.t) + '</div>' + (d.simp ? '<div class="td-simp">' + esc(d.simp) + '</div>' : '') + '<div class="td-py">' + esc(d.py) + '</div></div>' +
    '<div class="td-res-body">' + meaning + sub + '<div class="td-tags">' + tags(d.pg, d.lv) + '</div></div>' +
    '<div class="td-res-act">' + spk(d.t) + heart(d.t, d.py, d.vi || d.en) + '</div>' +
  '</article>';
}

/* nạp thêm kết quả vào danh sách (có lọc cấp độ / loại từ) */
async function fillPage(n, token){
  var list = $('#td-list'); if(!list) return;
  var added = 0, BATCH = 24;
  while(added < n && S.pos < S.cands.length){
    var part = S.cands.slice(S.pos, S.pos + BATCH);
    var ds = await Promise.all(part.map(function(c){ return hydrate(c).catch(function(){ return null; }); }));
    if(token !== S.token) return;
    S.pos += part.length;
    ds.forEach(function(d){
      if(!d || d.missing || !passes(d)) return;
      list.insertAdjacentHTML('beforeend', resCard(d)); added++; S.shown++;
    });
  }
  var more = $('#td-more');
  if(more) more.hidden = !(S.pos < S.cands.length);
  var empty = $('#td-empty');
  if(empty) empty.hidden = S.shown > 0 || S.pos < S.cands.length;
  var cnt = $('#td-count');
  if(cnt) cnt.textContent = S.shown + (S.pos < S.cands.length ? '+' : '') + ' kết quả';
}

function filterBar(m){
  var lvs = Object.keys(m.lv || {}).filter(function(x){ return x; }).sort(lvSort);
  var h = '<div class="td-filters"><label class="td-sel"><span>Cấp độ</span><select id="td-flv"><option value="">Tất cả</option>';
  lvs.forEach(function(l){ h += '<option value="' + esc(l) + '"' + (S.lvl === l ? ' selected' : '') + '>' + esc(l) + '</option>'; });
  h += '<option value="__none"' + (S.lvl === '__none' ? ' selected' : '') + '>Chưa gắn cấp độ</option></select></label><div class="td-chips" id="td-fpg" role="group" aria-label="Loại từ">';
  h += '<button type="button" data-pg="" class="' + (!S.pg ? 'on' : '') + '">Tất cả</button>';
  POSORD.forEach(function(g){ h += '<button type="button" data-pg="' + g + '" class="' + (S.pg === g ? 'on' : '') + '">' + POS[g] + '</button>'; });
  return h + '</div></div>';
}
var LVORDER = ['TOCFL A1', 'TOCFL A2', 'TOCFL 1', 'TOCFL 2', 'TOCFL 3', 'TOCFL 4', 'TOCFL 5', 'TOCFL 6', 'TOCFL chuẩn bị 1', 'TOCFL chuẩn bị 2'];
function lvSort(a, b){ var x = LVORDER.indexOf(a), y = LVORDER.indexOf(b); if(x < 0) x = 99; if(y < 0) y = 99; return x - y || (a < b ? -1 : 1); }

/* ---------- các màn hình ---------- */
function setNav(v){
  root.querySelectorAll('.td-nav button').forEach(function(b){ b.classList.toggle('on', b.dataset.v === v); });
  $('#td-sb').hidden = !(v === 'home' || v === 'search');
}
function updateFavCount(){
  var n = Object.keys(FAV.items).length, el = $('#td-favn');
  if(el) el.textContent = n ? n : '';
}

async function showHome(){
  S.view = 'home'; setNav('home');
  elMain.innerHTML =
    '<div class="td-hero"><h2>Tra từ nhanh, đúng, miễn phí</h2>' +
    '<p>Gõ chữ Hán (phồn thể hoặc giản thể), pinyin có hoặc không dấu, hoặc nghĩa tiếng Việt. Không cần đăng nhập, không giới hạn số lần tra.</p></div>' +
    '<div class="td-quick" id="td-quick"></div>' +
    '<div id="td-hist-box"></div>' +
    '<div id="td-today"></div>' +
    '<h3 class="td-h3">Từ vựng theo cấp độ TOCFL</h3><div class="td-lvgrid" id="td-lvgrid">' + loading('Đang tải…') + '</div>' +
    '<div class="td-about" id="td-about" hidden></div>';
  var quick = [['學習', 'học tập'], ['xuexi', 'pinyin'], ['cảm ơn', 'tiếng Việt'], ['谢谢', 'giản thể'], ['朋友', 'bạn bè']];
  $('#td-quick').innerHTML = '<span class="td-lab">Thử tra:</span>' + quick.map(function(x){ return '<button type="button" class="td-chip" data-q="' + esc(x[0]) + '">' + esc(x[0]) + '<i>' + esc(x[1]) + '</i></button>'; }).join('');
  renderHist();
  try{
    var m = await meta();
    var h = '';
    Object.keys(m.lv || {}).sort(lvSort).forEach(function(l){ h += lvCard(l, m.lv[l]); });
    $('#td-lvgrid').innerHTML = (h ? lvNote() + h : '') || '<p class="td-faint">Chưa có dữ liệu cấp độ.</p>';
    var rows = await ownRows();
    var day = Math.floor(Date.now() / 864e5), r = rows[day % rows.length];
    if(r){
      var d = { t: r[0], py: r[1], vi: r[2], pg: r[3] || [], lv: r[4] ? [r[4]] : [] };
      $('#td-today').innerHTML = '<h3 class="td-h3">Từ hôm nay</h3><div class="td-list">' + resCard(d) + '</div>';
    }
  }catch(e){
    var g = $('#td-lvgrid'); if(g) g.innerHTML = errBox('home');
  }
}
function renderHist(){
  var box = $('#td-hist-box'); if(!box) return;
  if(!HIST.length){ box.innerHTML = ''; return; }
  box.innerHTML = '<div class="td-hist"><span class="td-lab">Đã tra gần đây:</span>' +
    HIST.map(function(q){ return '<button type="button" class="td-chip" data-q="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') +
    '<button type="button" class="td-link" id="td-hclear">Xóa lịch sử</button></div>';
}

async function doSearch(q, keepFilters){
  q = (q || '').trim();
  if(!q){ showHome(); return; }
  S.view = 'search'; S.q = q; setNav('search');
  if(!keepFilters){ S.lvl = ''; S.pg = ''; }
  elIn.value = q; elClear.hidden = false; hideSug();
  pushHist(q);
  var token = ++S.token;
  S.note = ''; S.cands = []; S.pos = 0; S.shown = 0;
  elMain.innerHTML = loading('Đang tra “' + q + '”…');
  try{
    var m = await meta();
    var cands = await runSearch(q);
    if(token !== S.token) return;
    S.cands = cands;
    elMain.innerHTML =
      filterBar(m) +
      (S.note ? '<p class="td-note">' + esc(S.note) + '</p>' : '') +
      '<div class="td-bar"><span id="td-count" class="td-faint"></span></div>' +
      '<div class="td-list" id="td-list"></div>' +
      '<div class="td-state" id="td-empty" hidden><p><b>Không tìm thấy kết quả cho “' + esc(q) + '”.</b><br>Thử gõ pinyin không dấu (xuexi), chữ Hán, hoặc một phần của từ tiếng Việt. Bỏ bớt bộ lọc cũng có thể giúp.</p></div>' +
      '<div class="td-morewrap"><button type="button" class="td-btn" id="td-more" hidden>Xem thêm</button></div>';
    await fillPage(20, token);
  }catch(e){
    if(token === S.token) elMain.innerHTML = errBox('search');
  }
}

/* ---------- gợi ý khi gõ ---------- */
var sugItems = [], sugIdx = -1, sugTimer = 0, sugTok = 0;
function hideSug(){ clearTimeout(sugTimer); sugTok++; elSug.hidden = true; elSug.innerHTML = ''; sugItems = []; sugIdx = -1; }
async function showSug(){
  var q = elIn.value.trim(), tok = ++sugTok;
  elClear.hidden = !elIn.value;
  if(!q){
    if(!HIST.length){ hideSug(); return; }
    sugItems = HIST.slice(0, 6).map(function(h){ return { t: h, label: h, hist: 1 }; });
  } else {
    var cs;
    try{ cs = (await runSearch(q)).slice(0, 7); }catch(e){ return; }
    if(tok !== sugTok) return;
    var ds = await Promise.all(cs.map(function(c){ return hydrate(c).catch(function(){ return null; }); }));
    if(tok !== sugTok) return;
    sugItems = ds.filter(function(d){ return d && !d.missing; }).map(function(d){ return { t: d.t, label: d.t, py: d.py, vi: d.vi || d.en || '' }; });
  }
  if(!sugItems.length){ hideSug(); return; }
  sugIdx = -1;
  elSug.innerHTML = sugItems.map(function(s, i){
    return '<li role="option" data-i="' + i + '"><b>' + esc(s.label) + '</b>' + (s.py ? '<span class="td-s-py">' + esc(s.py) + '</span>' : '') + '<span class="td-s-vi">' + esc(s.hist ? 'đã tra' : s.vi) + '</span></li>';
  }).join('');
  elSug.hidden = false;
}
elIn.addEventListener('input', function(){ clearTimeout(sugTimer); sugTimer = setTimeout(showSug, 170); elClear.hidden = !elIn.value; });
elIn.addEventListener('focus', function(){ if(!elIn.value && HIST.length) showSug(); });
elIn.addEventListener('keydown', function(ev){
  if(elSug.hidden || !sugItems.length) return;
  if(ev.key === 'ArrowDown' || ev.key === 'ArrowUp'){
    ev.preventDefault();
    sugIdx = (sugIdx + (ev.key === 'ArrowDown' ? 1 : -1) + sugItems.length) % sugItems.length;
    elSug.querySelectorAll('li').forEach(function(li, i){ li.classList.toggle('on', i === sugIdx); });
  } else if(ev.key === 'Enter' && sugIdx >= 0){
    ev.preventDefault(); var s = sugItems[sugIdx]; hideSug();
    if(s.hist) doSearch(s.t); else openWord(s.t);
  } else if(ev.key === 'Escape'){ hideSug(); }
});
elSug.addEventListener('mousedown', function(ev){
  var li = ev.target.closest('li'); if(!li) return;
  ev.preventDefault();
  var s = sugItems[+li.dataset.i]; hideSug();
  if(s.hist) doSearch(s.t); else openWord(s.t);
});
document.addEventListener('click', function(ev){ if(!ev.target.closest('.td-form')) hideSug(); });
elClear.addEventListener('click', function(){ elIn.value = ''; elClear.hidden = true; hideSug(); elIn.focus(); });
$('#td-form').addEventListener('submit', function(ev){ ev.preventDefault(); if(ev.isComposing) return; hideSug(); doSearch(elIn.value); });

/* ---------- chi tiết một từ ---------- */
var lastTitle = document.title;
function zhuyinChips(e){
  return uniq((e.m || []).map(function(m){ return m.z; })).map(function(z){ return '<span class="td-zy">' + esc(z) + '</span>'; }).join('');
}
function chipsOf(str, cls){
  return uniq(String(str || '').split(/[,，、]/).map(function(x){ return x.trim(); })).map(function(w){
    return '<button type="button" class="td-chip ' + (cls || '') + '" data-open="' + esc(w) + '">' + esc(w) + '</button>';
  }).join('');
}
function sectionOwn(e){
  var own = e.o || [];
  if(!own.length){
    return '<section class="td-sec"><h3>Nghĩa tiếng Việt</h3><p class="td-nov">Từ này chưa có nghĩa tiếng Việt trong kho của Tilo. Dưới đây là nghĩa tiếng Anh và định nghĩa tiếng Trung từ nguồn mở. Bạn có thể bấm “＋ Từ của tôi” để tự thêm nghĩa.</p></section>';
  }
  var h = '<section class="td-sec"><h3>Nghĩa tiếng Việt <small>do Tilo biên soạn</small></h3>';
  own.forEach(function(o, i){
    h += '<div class="td-sense">' +
      '<div class="td-sense-h"><span class="td-num">' + (own.length > 1 ? (i + 1) : '•') + '</span>' +
      (o.pl ? '<span class="td-tag td-pos">' + esc(o.pl) + '</span>' : '') +
      (o.lv ? '<span class="td-tag td-lv">' + esc(o.lv) + '</span>' : '') +
      (o.p ? '<span class="td-py2">' + esc(o.p) + '</span>' : '') + '</div>' +
      '<p class="td-meaning">' + esc(o.n) + '</p>' +
      (o.hv ? '<p class="td-hv">Âm Hán Việt: <b>' + esc(o.hv) + '</b></p>' : '') +
      (o.ls ? '<p class="td-ls">' + esc(o.ls.replace(/^\[[^\]]*\]\s*/, '').replace(/^📖\s*/, '')) + '</p>' : '');
    if(o.x && o.x.length){
      h += '<ul class="td-ex">';
      o.x.forEach(function(x){
        h += '<li><div class="td-ex-h">' + esc(x[0]) + ' ' + spk(x[0]) + '</div>' + (x[1] ? '<div class="td-ex-py">' + esc(x[1]) + '</div>' : '') + (x[2] ? '<div class="td-ex-vi">' + esc(x[2]) + '</div>' : '') + '</li>';
      });
      h += '</ul>';
    }
    h += '</div>';
  });
  return h + '</section>';
}
function sectionMoe(e){
  if(!e.m || !e.m.length) return '';
  var syn = [], ant = [];
  var h = '<section class="td-sec"><h3>Định nghĩa tiếng Trung <small>教育部《重編國語辭典修訂本》</small></h3>';
  e.m.forEach(function(m){
    h += '<div class="td-reading"><div class="td-reading-h"><b>' + esc(m.p || '') + '</b>' + (m.z ? '<span class="td-zy">' + esc(m.z) + '</span>' : '') + '</div><ol class="td-defs">';
    m.d.forEach(function(d){
      h += '<li><div>' + (d.t ? '<span class="td-tag td-pos">' + esc(moePosLabel(d.t) || d.t) + '</span> ' : '') + esc(d.d) + '</div>';
      (d.e || []).forEach(function(x){ h += '<div class="td-zex">' + esc(x) + '</div>'; });
      if(d.s){ h += '<div class="td-rel"><span>Đồng nghĩa:</span>' + chipsOf(d.s, 'td-sm') + '</div>'; syn.push(d.s); }
      if(d.a){ h += '<div class="td-rel"><span>Trái nghĩa:</span>' + chipsOf(d.a, 'td-sm') + '</div>'; ant.push(d.a); }
      h += '</li>';
    });
    h += '</ol></div>';
  });
  return h + '</section>';
}
function sectionEn(e){
  if(!e.e || !e.e.length) return '';
  var h = '<section class="td-sec"><h3>English <small>CC-CEDICT</small></h3>';
  e.e.forEach(function(x){
    h += '<div class="td-reading"><div class="td-reading-h"><b>' + esc(x.p) + '</b></div><ul class="td-gl">' + x.g.map(function(g){ return '<li>' + esc(g) + '</li>'; }).join('') + '</ul></div>';
  });
  return h + '</section>';
}
async function sectionChars(e, m){
  var cs = uniq(chars(e.t)).slice(0, 8);
  if(e.t.length < 2 && cs.length < 2 && !e.r) return '';
  var items = await Promise.all(cs.map(function(c){ return getEntry(c).then(function(x){ return { c: c, e: x }; }).catch(function(){ return { c: c, e: null }; }); }));
  var h = '<section class="td-sec"><h3>Các chữ trong từ</h3><div class="td-chars">';
  items.forEach(function(it){
    var ce = it.e || {};
    var rad = ce.r ? (m.rad && m.rad[ce.r] ? ce.r + ' (' + m.rad[ce.r][1].toLowerCase() + ')' : ce.r) : '';
    var meta2 = [];
    if(rad) meta2.push('Bộ ' + rad);
    if(ce.sc) meta2.push(ce.sc + ' nét');
    h += '<button type="button" class="td-char" data-open="' + esc(it.c) + '"><b>' + esc(it.c) + '</b><span>' + esc((ce.p || [])[0] || '') + '</span><i>' + esc(meta2.join(' · ')) + '</i></button>';
  });
  return h + '</div></section>';
}
async function sectionMore(e){
  var f = first(e.t);
  if(chars(e.t).length !== 1) return '';
  try{
    var sh = await shardH(f);
    var ks = Object.keys(sh).filter(function(k){ return k !== e.t && k.indexOf(f) === 0; });
    ks.sort(function(a, b){ var oa = sh[a].o ? 0 : 1, ob = sh[b].o ? 0 : 1; return oa - ob || a.length - b.length; });
    if(!ks.length) return '';
    return '<section class="td-sec"><h3>Từ bắt đầu bằng 「' + esc(f) + '」</h3><div class="td-rel">' + ks.slice(0, 24).map(function(w){
      return '<button type="button" class="td-chip td-sm" data-open="' + esc(w) + '">' + esc(w) + '</button>';
    }).join('') + '</div></section>';
  }catch(x){ return ''; }
}

async function openWord(w, noUrl){
  w = (w || '').trim(); if(!w) return;
  sheet.hidden = false; document.documentElement.classList.add('td-lock');
  elSheetIn.innerHTML = loading('Đang tải “' + w + '”…');
  sheet.querySelector('.td-sheet-box').scrollTop = 0;
  try{
    var m = await meta();
    var e = await getEntry(w);
    if(!e){
      /* thử bản phồn thể của từ giản thể */
      var sm = await J('s/' + hex(bkt(first(w), 8), 2) + '.json').catch(function(){ return {}; });
      if(sm[w] && sm[w][0]){ e = await getEntry(sm[w][0]); }
    }
    if(!e){
      var parts = '';
      if(chars(w).length > 1){
        parts = '<p>Bạn có thể xem từng chữ:</p><div class="td-rel">' + uniq(chars(w)).map(function(c){ return '<button type="button" class="td-chip" data-open="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>';
      }
      elSheetIn.innerHTML = '<div class="td-state"><p><b>Chưa có mục “' + esc(w) + '” trong từ điển.</b></p>' + parts + '<p><button type="button" class="td-btn mw-addbtn" data-han="' + esc(w) + '" data-py="" data-vi="">＋ Từ của tôi</button></p></div>';
      return;
    }
    var own = e.o || [];
    var vi1 = own.length ? own[0].n : '';
    var py1 = (e.p || [])[0] || '';
    var lvs = uniq(own.map(function(o){ return o.lv; }));
    var ex0 = own.length && own[0].x && own[0].x[0] ? own[0].x[0] : null;
    var ask = 'Giải thích từ 「' + e.t + '」' + (py1 ? ' (' + py1 + ')' : '') + ' cho mình: nghĩa, cách dùng, 3 câu ví dụ (1 câu A1, 1 câu A2–B1, 1 câu giao tiếp ở Đài Loan) và khác biệt với cách nói ở đại lục nếu có.';
    var head =
      '<header class="td-dh"><div class="td-dh-han">' + esc(e.t) + '</div>' +
      '<div class="td-dh-meta">' +
        (e.s ? '<div class="td-dh-simp">Giản thể: <b>' + esc(e.s) + '</b></div>' : '') +
        '<div class="td-dh-py">' + esc((e.p || []).slice(0, 4).join(' · ')) + '</div>' +
        '<div class="td-dh-zy">' + zhuyinChips(e) + '</div>' +
        '<div class="td-tags">' + tags(e.g, lvs) + '</div>' +
      '</div>' +
      '<div class="td-dh-act">' + spk(e.t) + heart(e.t, py1, vi1 || (e.e && e.e[0] ? e.e[0].g[0] : '')) + '</div></header>' +
      '<div class="td-dh-btns">' +
        '<button type="button" class="td-btn mw-addbtn" data-han="' + esc(e.t) + '" data-py="' + esc(py1) + '" data-vi="' + esc(vi1 || (e.e && e.e[0] ? e.e[0].g.slice(0, 3).join('; ') : '')) + '" data-pos="' + esc((e.g || []).map(function(g){ return POS[g]; }).join(', ')) + '"' +
          (ex0 ? ' data-exh="' + esc(ex0[0]) + '" data-exp="' + esc(ex0[1]) + '" data-exv="' + esc(ex0[2]) + '"' : '') + '>＋ Từ của tôi</button>' +
        '<button type="button" class="td-btn td-ghost" data-ask="' + esc(ask) + '">💬 Hỏi Tilo AI về từ này</button>' +
      '</div>';
    elSheetIn.innerHTML = head + sectionOwn(e) + sectionMoe(e) + sectionEn(e) + '<div id="td-chars"></div><div id="td-more-w"></div>' + sourceBlock(e);
    document.title = e.t + ' – Tilo Dictionary';
    if(!noUrl){ try{ var u = new URL(location.href); u.searchParams.set('tu', e.t); history.replaceState(history.state, '', u); }catch(x){} }
    sectionChars(e, m).then(function(h){ var el = elSheetIn.querySelector('#td-chars'); if(el) el.innerHTML = h; });
    sectionMore(e).then(function(h){ var el = elSheetIn.querySelector('#td-more-w'); if(el) el.innerHTML = h; });
  }catch(err){
    elSheetIn.innerHTML = errBox('word:' + w);
  }
}
function sourceBlock(e){
  var s = [];
  if(e.o && e.o.length) s.push('nghĩa tiếng Việt &amp; ví dụ: Tilo biên soạn');
  if(e.m && e.m.length) s.push('định nghĩa tiếng Trung: 教育部《重編國語辭典修訂本》');
  if(e.e && e.e.length) s.push('nghĩa tiếng Anh: CC-CEDICT');
  return '<p class="td-srcline">Nguồn dữ liệu của mục này — ' + s.join(' · ') + '.</p>';
}
function closeSheet(){
  sheet.hidden = true; document.documentElement.classList.remove('td-lock');
  document.title = lastTitle;
  try{ var u = new URL(location.href); if(u.searchParams.has('tu')){ u.searchParams.delete('tu'); history.replaceState(history.state, '', u); } }catch(x){}
}

/* ---------- từ đã lưu ---------- */
function showSaved(){
  S.view = 'saved'; setNav('saved');
  var items = Object.keys(FAV.items).map(function(w){ var o = FAV.items[w]; o.t = w; return o; });
  var groups = FAV.groups || [];
  var q = vnorm(S.savedQ || '');
  var list = items.filter(function(o){
    if(S.savedGroup === '*') return true;
    if(S.savedGroup === '') return !o.g;
    return o.g === S.savedGroup;
  }).filter(function(o){ return !q || vnorm(o.t + ' ' + (o.py || '') + ' ' + (o.vi || '')).indexOf(q) >= 0; })
    .sort(function(a, b){ return (b.ts || 0) - (a.ts || 0); });
  var h = '<div class="td-saved-h"><h2>Từ đã lưu</h2><span class="td-faint">' + items.length + ' từ</span></div>';
  if(!items.length){
    elMain.innerHTML = h + '<div class="td-state"><p><b>Bạn chưa lưu từ nào.</b><br>Bấm ♡ trên một kết quả để lưu vào sổ từ của bạn. Danh sách được nhớ trên thiết bị này' + ' (và theo tài khoản nếu bạn đã đăng nhập).</p></div>';
    return;
  }
  h += '<div class="td-chips td-gtabs" id="td-gtabs"><button type="button" data-g="*" class="' + (S.savedGroup === '*' ? 'on' : '') + '">Tất cả</button>' +
       '<button type="button" data-g="" class="' + (S.savedGroup === '' ? 'on' : '') + '">Chưa phân nhóm</button>' +
       groups.map(function(g){ return '<button type="button" data-g="' + esc(g) + '" class="' + (S.savedGroup === g ? 'on' : '') + '">' + esc(g) + '</button>'; }).join('') +
       '<button type="button" class="td-addg" id="td-addg">＋ Nhóm mới</button></div>';
  h += '<div class="td-saved-tools"><input type="search" id="td-sq" class="td-sq" placeholder="Tìm trong từ đã lưu…" value="' + esc(S.savedQ || '') + '" aria-label="Tìm trong từ đã lưu">' +
       '<button type="button" class="td-btn td-ghost" id="td-export">⬇ Xuất CSV</button>' +
       (S.savedGroup !== '*' && S.savedGroup !== '' ? '<button type="button" class="td-btn td-ghost" id="td-delg">Xóa nhóm</button>' : '') + '</div>';
  h += '<div class="td-list">';
  if(!list.length) h += '<div class="td-state"><p>Không có từ nào khớp.</p></div>';
  list.forEach(function(o){
    h += '<article class="td-res td-saved" data-open="' + esc(o.t) + '" tabindex="0">' +
      '<div class="td-res-main"><div class="td-han">' + esc(o.t) + '</div><div class="td-py">' + esc(o.py || '') + '</div></div>' +
      '<div class="td-res-body"><div class="td-vi">' + esc(o.vi || '') + '</div>' +
      '<label class="td-gsel" data-stop="1"><span>Nhóm</span><select data-gset="' + esc(o.t) + '"><option value="">Chưa phân nhóm</option>' +
        groups.map(function(g){ return '<option value="' + esc(g) + '"' + (o.g === g ? ' selected' : '') + '>' + esc(g) + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="td-res-act">' + spk(o.t) + '<button type="button" class="td-ib td-del" data-del="' + esc(o.t) + '" aria-label="Xóa khỏi danh sách đã lưu">🗑</button></div></article>';
  });
  h += '</div>';
  elMain.innerHTML = h;
  var sq = $('#td-sq');
  if(sq) sq.addEventListener('input', function(){ S.savedQ = sq.value; var pos = sq.selectionStart; showSaved(); var n = $('#td-sq'); if(n){ n.focus(); try{ n.setSelectionRange(pos, pos); }catch(e){} } });
}
function exportCsv(){
  var rows = [['Chữ Hán', 'Pinyin', 'Nghĩa', 'Nhóm']];
  Object.keys(FAV.items).forEach(function(w){ var o = FAV.items[w]; rows.push([w, o.py || '', o.vi || '', o.g || '']); });
  var csv = '\ufeff' + rows.map(function(r){ return r.map(function(c){ return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
  var a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = 'tu-da-luu-tilo.csv';
  document.body.appendChild(a); a.click();
  setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function toggleFav(w, py, vi){
  if(FAV.items[w]) delete FAV.items[w];
  else FAV.items[w] = { py: py || '', vi: vi || '', g: '', ts: Date.now() };
  saveFav(); updateFavCount();
  document.querySelectorAll('.td-fav').forEach(function(b){
    if(b.dataset.fav !== w) return;
    var on = isFav(w); b.classList.toggle('on', on); b.textContent = on ? '♥' : '♡';
    b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Bỏ lưu từ' : 'Lưu từ');
  });
}

/* ---------- từ vựng theo cấp độ (chỉ dành cho Pro) ---------- */
function isPro(){ return !!(window.ACC_GATE && window.ACC_GATE.pro); }
function lvCard(l, n){
  var lock = !isPro();
  return '<button type="button" class="td-lvcard' + (lock ? ' lock' : '') + '" data-lv="' + esc(l) + '"><b>' + esc(l || 'Chưa gắn cấp độ') + '</b><span>' + n.toLocaleString('vi-VN') + ' từ</span>' + (lock ? '<i class="td-lk" aria-hidden="true">🔒</i>' : '') + '</button>';
}
function lvNote(){ return isPro() ? '' : '<p class="td-lknote">🔒 Duyệt từ vựng theo cấp độ dành cho tài khoản <b>Pro</b>. Tra từ vẫn miễn phí.</p>'; }
async function showLevels(){
  S.view = 'levels'; setNav('levels');
  if(!isPro()) S.levelSel = null;   /* không Pro thì không vào được danh sách từ của cấp độ */
  if(S.levelSel === null){
    elMain.innerHTML = '<h2 class="td-h2">Từ vựng TOCFL</h2><div class="td-lvgrid" id="td-lvgrid">' + loading() + '</div>';
    try{
      var m = await meta(), h = '';
      Object.keys(m.lv || {}).sort(lvSort).forEach(function(l){ h += lvCard(l, m.lv[l]); });
      $('#td-lvgrid').innerHTML = lvNote() + h;
    }catch(e){ $('#td-lvgrid').innerHTML = errBox('levels'); }
    return;
  }
  elMain.innerHTML = '<div class="td-lvhead"><button type="button" class="td-link" id="td-lvback">← Tất cả cấp độ</button><h2 class="td-h2">' + esc(S.levelSel || 'Chưa gắn cấp độ') + '</h2></div>' + loading();
  try{
    var rows = await ownRows();
    var list = rows.filter(function(r){ return r[4] === S.levelSel && (!S.levelPg || (r[3] || []).indexOf(S.levelPg) >= 0); });
    var PER = 40, pages = Math.max(1, Math.ceil(list.length / PER));
    if(S.levelPage >= pages) S.levelPage = pages - 1;
    var part = list.slice(S.levelPage * PER, S.levelPage * PER + PER);
    var h = '<div class="td-lvhead"><button type="button" class="td-link" id="td-lvback">← Tất cả cấp độ</button><h2 class="td-h2">' + esc(S.levelSel || 'Chưa gắn cấp độ') + '</h2><span class="td-faint">' + list.length + ' từ</span></div>';
    h += '<div class="td-chips" id="td-lpg"><button type="button" data-pg="" class="' + (!S.levelPg ? 'on' : '') + '">Tất cả</button>' +
      POSORD.map(function(g){ return '<button type="button" data-pg="' + g + '" class="' + (S.levelPg === g ? 'on' : '') + '">' + POS[g] + '</button>'; }).join('') + '</div>';
    h += '<div class="td-list">' + (part.length ? part.map(function(r){ return resCard({ t: r[0], py: r[1], vi: r[2], pg: r[3] || [], lv: r[4] ? [r[4]] : [] }); }).join('') : '<div class="td-state"><p>Không có từ nào.</p></div>') + '</div>';
    if(pages > 1){
      h += '<div class="td-pager"><button type="button" class="td-btn td-ghost" data-lp="-1"' + (S.levelPage === 0 ? ' disabled' : '') + '>‹ Trước</button><span>Trang ' + (S.levelPage + 1) + ' / ' + pages + '</span><button type="button" class="td-btn td-ghost" data-lp="1"' + (S.levelPage >= pages - 1 ? ' disabled' : '') + '>Sau ›</button></div>';
    }
    elMain.innerHTML = h;
  }catch(e){ elMain.innerHTML = errBox('levels'); }
}

function showAbout(){
  var box = $('#td-about'); if(!box){ showHome().then(showAbout); return; }
  box.hidden = !box.hidden;
  if(box.hidden) return;
  box.innerHTML = '<h3 class="td-h3">Nguồn dữ liệu &amp; giấy phép</h3><ul>' +
    '<li><b>教育部《重編國語辭典修訂本》</b> (Bộ Giáo dục Đài Loan) — định nghĩa tiếng Trung, loại từ, zhuyin, bộ thủ. Giấy phép <a href="https://creativecommons.org/licenses/by-nd/3.0/tw/" target="_blank" rel="noopener">CC BY-ND 3.0 TW</a>. Lấy qua <a href="https://github.com/g0v/moedict-data" target="_blank" rel="noopener">g0v/moedict-data</a>. Nội dung định nghĩa được giữ nguyên, chỉ chuyển định dạng.</li>' +
    '<li><b>CC-CEDICT</b> — nghĩa tiếng Anh, chữ giản thể. Giấy phép <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>. <a href="https://www.mdbg.net/chinese/dictionary?page=cc-cedict" target="_blank" rel="noopener">Trang gốc</a>.</li>' +
    '<li><b>Kho từ vựng TOCFL của Tilo</b> — nghĩa tiếng Việt, ví dụ, cấp độ do đội Tilo biên soạn. Cấp độ giữ đúng như trong giáo trình, không tự quy đổi.</li></ul>' +
    '<p class="td-faint">Từ điển không gọi AI trả phí và không cần đăng nhập. Từ không có trong kho của Tilo chỉ có nghĩa tiếng Anh và định nghĩa tiếng Trung, không có bản dịch máy sang tiếng Việt.</p>';
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/* ---------- sự kiện chung ---------- */
function onClick(ev){
  var t = ev.target;
  var b;
  if((b = t.closest('[data-say]'))){ ev.stopPropagation(); if(typeof window.playWord === 'function') window.playWord(b.dataset.say, b); return; }
  if((b = t.closest('[data-fav]'))){ ev.stopPropagation(); toggleFav(b.dataset.fav, b.dataset.py, b.dataset.vi); if(S.view === 'saved' && !isFav(b.dataset.fav)) showSaved(); return; }
  if((b = t.closest('[data-del]'))){ ev.stopPropagation(); delete FAV.items[b.dataset.del]; saveFav(); updateFavCount(); showSaved(); return; }
  if(t.closest('[data-stop]')) return;
  if((b = t.closest('[data-ask]'))){
    closeSheet();
    if(typeof window.taOpen === 'function') window.taOpen(b.dataset.ask);
    else alert('Trợ lý Tilo chưa sẵn sàng. Hãy thử lại sau giây lát.');
    return;
  }
  if((b = t.closest('[data-retry]'))){
    var r = b.dataset.retry;
    if(r === 'home') showHome(); else if(r === 'levels') showLevels(); else if(r === 'search') doSearch(S.q, true);
    else if(r.indexOf('word:') === 0) openWord(r.slice(5));
    return;
  }
  if((b = t.closest('[data-q]'))){ doSearch(b.dataset.q); return; }
  if((b = t.closest('[data-lv]'))){ if(!isPro()){ ev.preventDefault(); if(window.ACC_GATE) window.ACC_GATE.upsell('levels'); return; } S.levelSel = b.dataset.lv; S.levelPage = 0; S.levelPg = ''; showLevels(); if(S.view !== 'levels') setNav('levels'); window.scrollTo && root.scrollIntoView && root.scrollIntoView(); return; }
  if((b = t.closest('[data-open]'))){ openWord(b.dataset.open); return; }
  if((b = t.closest('#td-fpg [data-pg]'))){ S.pg = b.dataset.pg; doSearch(S.q, true); return; }
  if((b = t.closest('#td-lpg [data-pg]'))){ S.levelPg = b.dataset.pg; S.levelPage = 0; showLevels(); return; }
  if((b = t.closest('[data-lp]'))){ S.levelPage += +b.dataset.lp; showLevels(); root.scrollIntoView(); return; }
  if((b = t.closest('#td-gtabs [data-g]'))){ S.savedGroup = b.dataset.g; showSaved(); return; }
  if(t.closest('#td-addg')){
    var name = (prompt('Tên nhóm mới:') || '').trim();
    if(name && FAV.groups.indexOf(name) < 0){ FAV.groups.push(name); saveFav(); S.savedGroup = name; showSaved(); }
    return;
  }
  if(t.closest('#td-delg')){
    if(confirm('Xóa nhóm “' + S.savedGroup + '”? Các từ trong nhóm vẫn được giữ lại, chỉ chuyển về “Chưa phân nhóm”.')){
      FAV.groups = FAV.groups.filter(function(g){ return g !== S.savedGroup; });
      Object.keys(FAV.items).forEach(function(w){ if(FAV.items[w].g === S.savedGroup) FAV.items[w].g = ''; });
      saveFav(); S.savedGroup = '*'; showSaved();
    }
    return;
  }
  if(t.closest('#td-export')){ exportCsv(); return; }
  if(t.closest('#td-hclear')){ HIST = []; lsSet('td_hist_v1', HIST); renderHist(); return; }
  if(t.closest('#td-more')){ fillPage(20, S.token); return; }
  if(t.closest('#td-lvback')){ S.levelSel = null; showLevels(); return; }
  if(t.closest('#td-src')){ ev.preventDefault(); showAbout(); return; }
  if(t.closest('#td-back')){ var hb = document.querySelector('.tab-btn[data-tab="home"]'); if(hb) hb.click(); return; }
  if((b = t.closest('.td-nav [data-v]'))){
    var v = b.dataset.v;
    if(v === 'home') showHome();
    else if(v === 'search'){ if(S.q) doSearch(S.q, true); else { S.view = 'search'; setNav('search'); elMain.innerHTML = '<div class="td-state"><p>Nhập từ cần tra vào ô tìm kiếm phía trên.</p></div>'; elIn.focus(); } }
    else if(v === 'saved') showSaved();
    else if(v === 'levels'){ S.levelSel = null; showLevels(); }
    return;
  }
}
root.addEventListener('click', onClick);
sheet.addEventListener('click', function(ev){
  if(ev.target.closest('[data-close]')){ closeSheet(); return; }
  onClick(ev);
});
root.addEventListener('keydown', function(ev){
  if((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList && ev.target.classList.contains('td-res')){ ev.preventDefault(); openWord(ev.target.dataset.open); }
});
root.addEventListener('change', function(ev){
  var s = ev.target;
  if(s.id === 'td-flv'){ S.lvl = s.value; doSearch(S.q, true); }
  else if(s.dataset && s.dataset.gset){ if(FAV.items[s.dataset.gset]){ FAV.items[s.dataset.gset].g = s.value; saveFav(); if(S.savedGroup !== '*') showSaved(); } }
});
document.addEventListener('keydown', function(ev){ if(ev.key === 'Escape' && !sheet.hidden) closeSheet(); });

/* ---------- khởi động ---------- */
updateFavCount();
showHome();
document.querySelectorAll('.tab-btn').forEach(function(b){
  b.addEventListener('click', function(){
    if(b.dataset.tab !== 'dict') return;
    setTimeout(function(){
      var f = document.getElementById('footerNote');
      if(f) f.textContent = 'Tilo Dictionary: gõ chữ Hán, pinyin hoặc nghĩa tiếng Việt · miễn phí, không cần đăng nhập';
      if(window.innerWidth > 760 && S.view !== 'saved' && S.view !== 'levels') elIn.focus();
    }, 30);
    ownRows().catch(function(){});
  });
});
/* mở thẳng một từ bằng liên kết ?tu=學習 */
try{
  var tu = new URL(location.href).searchParams.get('tu');
  if(tu){
    var go = function(){
      var tb = document.querySelector('.tab-btn[data-tab="dict"]'); if(tb) tb.click();
      openWord(tu, true);
    };
    if(document.readyState === 'complete') setTimeout(go, 200); else window.addEventListener('load', function(){ setTimeout(go, 200); });
  }
}catch(e){}
window.TiloDict = { open: openWord, search: doSearch, fav: function(){ return FAV; } };
})();

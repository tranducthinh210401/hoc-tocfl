/* A11Y — (1) vai trò tab/aria-selected cho thanh chuyển chức năng, (2) gắn lang="zh-TW" cho chữ Hán
   để trình đọc màn hình đọc đúng giọng và trình duyệt chọn đúng kiểu chữ Đài Loan. */
(function(){
  'use strict';
  var HAN=/[\u3400-\u9fff]/;
  /* ---- tabs ---- */
  function tabs(){
    var box=document.querySelector('.tabs');if(!box)return;
    box.setAttribute('role','tablist');box.setAttribute('aria-label','Chức năng');
    function sync(){box.querySelectorAll('.tab-btn').forEach(function(b){
      b.setAttribute('role','tab');var on=b.classList.contains('active');b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1;
      var id='panel-'+b.dataset.tab;if(document.getElementById(id))b.setAttribute('aria-controls',id)})}
    sync();new MutationObserver(sync).observe(box,{attributes:true,attributeFilter:['class'],subtree:true});
    box.addEventListener('keydown',function(e){
      if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft'&&e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
      var all=[].slice.call(box.querySelectorAll('.tab-btn')),i=all.indexOf(document.activeElement);if(i<0)return;
      var n=all[(i+(e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1)+all.length)%all.length];n.focus();e.preventDefault()});
    document.querySelectorAll('.panel').forEach(function(p){p.setAttribute('role','tabpanel')});
  }
  /* ---- lang cho chữ Hán ---- */
  var SKIP={SCRIPT:1,STYLE:1,CANVAS:1,SVG:1,TEXTAREA:1,INPUT:1,OPTION:0,NOSCRIPT:1};
  function hanRatio(s){var n=0,h=0;for(var i=0;i<s.length;i++){var c=s.charCodeAt(i);if(c<=32)continue;n++;if(c>=0x3400&&c<=0x9fff)h++}return n?h/n:0}
  function label(root){
    var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),n,cnt=0;
    while((n=w.nextNode())){
      var t=n.nodeValue;if(!t||!HAN.test(t))continue;
      var p=n.parentElement;if(!p||SKIP[p.tagName]===1||p.closest('[lang]')&&p.closest('[lang]')!==document.documentElement)continue;
      if(hanRatio(p.textContent||'')>=.5)p.setAttribute('lang','zh-TW');
      if(++cnt>1500)break;
    }
  }
  var q=[],sched=false;
  function flush(){sched=false;var b=q.splice(0,40);b.forEach(function(el){if(el.isConnected)label(el)});if(q.length)plan()}
  function plan(){if(sched)return;sched=true;(window.requestIdleCallback||function(f){setTimeout(f,60)})(flush,{timeout:600})}
  function init(){
    var fp=document.querySelector('.panel'),mn=fp&&fp.parentElement;if(mn){if(!mn.id)mn.id='main-content';var sk=document.querySelector('.sr-skip');if(sk)sk.setAttribute('href','#'+mn.id);mn.setAttribute('tabindex','-1')}
    tabs();label(document.body);
    new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(function(a){if(a.nodeType===1&&SKIP[a.tagName]!==1)q.push(a);else if(a.nodeType===3&&a.parentElement)q.push(a.parentElement)})});if(q.length)plan()})
      .observe(document.body,{childList:true,subtree:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

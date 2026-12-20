/* STREAK — thẻ "Chuỗi ngày học" + Điểm danh ngay ở Trang chủ.
   Dữ liệu lấy từ window.ACC_STREAK (tai-khoan.js): đã điểm danh HOẶC học đủ 5 phút thì ngày đó được tính. */
(function(){
  'use strict';
  var S=window.ACC_STREAK,wrap=document.querySelector('#panel-home .hm-wrap'),hero=wrap&&wrap.querySelector('.hm-hero');
  if(!S||!wrap||!hero)return;
  var TAU=Math.PI*2,root=document.documentElement;
  var mq=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)');
  function isDark(){var t=root.getAttribute('data-theme');return t==='dark'||(t!=='light'&&mq&&mq.matches);}
  function rnd(a,b){return a+Math.random()*(b-a)}
  var MS=[3,7,14,30,60,100,200,365];
  /* mỗi cột mốc một màu lửa: hi, mid, lo, viền tối, tên */
  var TS=[0,1,3,7,14,30,60,100,200,365];
  var TIERS=[
    {n:'Tro tàn',h:'#e3e6f6',m:'#a7aed3',l:'#767ead',s:'#454b7a'},
    {n:'Lửa Cam',h:'#ffe58a',m:'#ffa724',l:'#ff6a13',s:'#a83a00'},
    {n:'Lửa Đỏ',h:'#ffb9a3',m:'#ff5a3c',l:'#df2020',s:'#8a0f0f'},
    {n:'Lửa Hồng',h:'#ffc6d4',m:'#ff4d7d',l:'#e6154f',s:'#8a0b30'},
    {n:'Lửa Tím',h:'#f3cdff',m:'#b86dff',l:'#7a3cf0',s:'#47199c'},
    {n:'Lửa Xanh',h:'#cdeeff',m:'#4aa9ff',l:'#1c62ff',s:'#0a37a6'},
    {n:'Lửa Ngọc',h:'#dcfffd',m:'#25f4ee',l:'#0fb2c6',s:'#066678'},
    {n:'Lửa Vàng Kim',h:'#fff8bf',m:'#ffd43f',l:'#f09a0a',s:'#7f5000'},
    {n:'Lửa Lục Bảo',h:'#dcffd6',m:'#52e38c',l:'#13a24e',s:'#0a5c2c'},
    {n:'Lửa Cầu Vồng',h:'#ffffff',m:'#ff7ad9',l:'#7a5cff',s:'#3b2a99'}];
  function tierIdx(n){var i=0;for(var k=0;k<TS.length;k++)if(n>=TS[k])i=k;return i}
  function hexA(h,a){var m=/^#(..)(..)(..)$/.exec(h);return m?'rgba('+parseInt(m[1],16)+','+parseInt(m[2],16)+','+parseInt(m[3],16)+','+a+')':h}
  function hsl(h,sa,l){return 'hsl('+((h%360+360)%360)+','+sa+'%,'+l+'%)'}
  function tierAt(n,t){
    var i=tierIdx(n),T=TIERS[i];
    if(i===9){var h=t*70;return {i:i,n:T.n,h:hsl(h+40,100,88),m:hsl(h,95,62),l:hsl(h+240,90,52),s:hsl(h+250,70,28)};}
    return {i:i,n:T.n,h:T.h,m:T.m,l:T.l,s:T.s};
  }

  var css='\
.stk-card{position:relative;margin:18px 0 6px;border-radius:26px;padding:18px 20px;display:grid;grid-template-columns:190px 1fr auto;gap:8px 20px;align-items:center;overflow:hidden;\
background:linear-gradient(135deg,#fff6dc 0%,#ffe9f3 55%,#e9eeff 100%);border:1.5px solid rgba(232,170,50,.5);box-shadow:0 14px 34px -16px rgba(200,130,20,.5),inset 0 1px 0 rgba(255,255,255,.8)}\
:root[data-theme="dark"] .stk-card{background:linear-gradient(135deg,#2b2056 0%,#2a2670 55%,#1c2b66 100%);border-color:rgba(255,205,110,.45);box-shadow:0 14px 34px -16px rgba(0,0,20,.8),inset 0 1px 0 rgba(255,255,255,.08)}\
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .stk-card{background:linear-gradient(135deg,#2b2056 0%,#2a2670 55%,#1c2b66 100%);border-color:rgba(255,205,110,.45)}}\
.stk-card::before{content:"";position:absolute;inset:0;background:radial-gradient(60% 90% at 8% 50%,var(--fg,rgba(255,190,70,.3)),transparent 70%);opacity:.55;pointer-events:none;animation:stkGlow 3s ease-in-out infinite}\
@keyframes stkGlow{0%,100%{opacity:.4}50%{opacity:.7}}\
.stk-fire{position:relative;width:190px;height:136px;flex:none}.stk-fire canvas{position:absolute;inset:0;width:100%;height:100%}\
.stk-main{position:relative;min-width:0}\
.stk-top{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;flex-wrap:wrap}\
.stk-num{display:flex;align-items:center;gap:10px}\
.stk-num b{display:inline-block;font-size:68px;line-height:.92;font-weight:900;letter-spacing:-.04em;padding:0 2px;\
background:linear-gradient(115deg,transparent 38%,rgba(255,255,255,.9) 50%,transparent 62%) 150% 0/260% 100% no-repeat,linear-gradient(180deg,var(--fh,#ffe58a) 0%,var(--fm,#ffa724) 48%,var(--fl,#ff6a13) 100%);\
-webkit-background-clip:text;background-clip:text;color:transparent;\
filter:drop-shadow(2px 0 0 var(--fs,#a83a00)) drop-shadow(-2px 0 0 var(--fs,#a83a00)) drop-shadow(0 2px 0 var(--fs,#a83a00)) drop-shadow(0 -2px 0 var(--fs,#a83a00)) drop-shadow(0 5px 0 var(--fs,#a83a00)) drop-shadow(0 0 16px var(--fg,rgba(255,150,40,.6)));\
animation:stkBreath 2.6s ease-in-out infinite,stkShimmer 3.4s ease-in-out infinite;transform-origin:50% 70%}\
.stk-num b.bump{animation:stkBump .8s cubic-bezier(.2,1.4,.4,1) both,stkShimmer 3.4s ease-in-out infinite}\
@keyframes stkBreath{0%,100%{transform:scale(1) translateY(0)}50%{transform:scale(1.045) translateY(-2px)}}\
@keyframes stkShimmer{0%,35%{background-position:150% 0,0 0}75%,100%{background-position:-60% 0,0 0}}\
@keyframes stkBump{0%{transform:scale(.3) rotate(-12deg);opacity:0}55%{transform:scale(1.5) rotate(5deg);opacity:1}100%{transform:scale(1) rotate(0)}}\
.stk-tier{display:inline-flex;align-items:center;gap:6px;margin-top:6px;padding:4px 12px;border-radius:999px;font-size:12.5px;font-weight:800;color:var(--fs,#a83a00);background:linear-gradient(135deg,var(--fh,#ffe58a),var(--fm,#ffa724));box-shadow:0 4px 12px -4px var(--fg,rgba(255,150,40,.6));animation:stkTierPulse 2.6s ease-in-out infinite}\
@keyframes stkTierPulse{0%,100%{box-shadow:0 4px 12px -4px var(--fg)}50%{box-shadow:0 4px 18px 0 var(--fg)}}\
.stk-rec{font-size:13px;font-weight:700;color:var(--text-secondary,#6e6e73);background:rgba(255,255,255,.6);border:1px solid rgba(232,170,50,.4);padding:5px 11px;border-radius:999px}\
:root[data-theme="dark"] .stk-rec{background:rgba(255,255,255,.08);color:#ffe3a3}\
.stk-week{display:flex;gap:6px;margin:12px 0 10px}\
.stk-d{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:4px}\
.stk-d i{width:100%;max-width:38px;aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:17px;background:rgba(120,120,160,.12);border:1.5px dashed rgba(120,120,170,.35);color:var(--text-tertiary,#86868b)}\
.stk-d.on i{background:linear-gradient(135deg,var(--fh,#ffe28a),var(--fm,#ffa724) 60%,var(--fl,#f5a623));border:0;box-shadow:0 4px 10px -2px var(--fg,rgba(230,140,20,.6));animation:stkPop .5s both}\
.stk-d.td i{border:2px solid var(--fm,#f5a623);border-style:solid;animation:stkPulse 1.8s ease-in-out infinite}\
.stk-d.td.on i{animation:stkPop .5s both}\
.stk-d small{font-size:11px;font-weight:700;color:var(--text-secondary,#6e6e73)}.stk-d.td small{color:var(--fl,#d9830a)}\
@keyframes stkPulse{0%,100%{box-shadow:0 0 0 0 var(--fg,rgba(245,166,35,.55))}50%{box-shadow:0 0 0 7px rgba(255,255,255,0)}}\
@keyframes stkPop{0%{transform:scale(.4);opacity:0}70%{transform:scale(1.15)}100%{transform:scale(1);opacity:1}}\
.stk-ms{display:flex;align-items:center;gap:10px;font-size:12.5px;font-weight:600;color:var(--text-secondary,#6e6e73)}\
.stk-msbar{flex:0 0 38%;height:8px;border-radius:99px;background:rgba(120,120,160,.18);overflow:hidden}\
.stk-msbar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--fh,#ffd35e),var(--fm,#ffa724),var(--fl,#ff8a2b));transition:width .8s cubic-bezier(.2,.9,.3,1);position:relative;overflow:hidden}\
.stk-msbar i::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.7),transparent);transform:translateX(-100%);animation:stkShine 2.6s ease-in-out infinite}\
@keyframes stkShine{to{transform:translateX(100%)}}\
.stk-act{position:relative;display:flex;flex-direction:column;align-items:stretch;gap:8px;min-width:190px}\
.stk-btn{position:relative;overflow:hidden;border:0;border-radius:18px;padding:15px 20px;font-family:inherit;font-weight:900;font-size:16px;cursor:pointer;color:#4a2c00;background:linear-gradient(135deg,#ffe58f,#f6b02a 55%,#ea8f12);box-shadow:0 10px 22px -8px rgba(220,130,10,.8),inset 0 1px 0 rgba(255,255,255,.65);transition:transform .15s,filter .15s}\
.stk-btn:hover{transform:translateY(-2px);filter:brightness(1.05)}.stk-btn:active{transform:translateY(1px) scale(.98)}\
.stk-btn::after{content:"";position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.65),transparent);transform:skewX(-20deg);animation:stkSweep 3s ease-in-out infinite}\
@keyframes stkSweep{0%,60%{left:-60%}100%{left:130%}}\
.stk-btn.done{cursor:default;background:linear-gradient(135deg,#d9f7d0,#8fdc8a);color:#14501c;box-shadow:0 8px 18px -8px rgba(40,150,60,.6),inset 0 1px 0 rgba(255,255,255,.7)}\
.stk-btn.done::after,.stk-btn.done:hover{animation:none;transform:none;filter:none}\
.stk-act small{text-align:center;font-size:12px;font-weight:600;color:var(--text-secondary,#6e6e73)}\
.stk-say{position:relative;margin:0;padding:10px 13px;border-radius:16px;background:var(--surface,#fff);border:1.5px solid rgba(232,170,50,.5);font-size:13.5px;font-weight:700;line-height:1.4;text-align:center;color:var(--text,#1d1d1f);box-shadow:0 6px 14px -8px rgba(200,130,20,.6)}\
.stk-say::after{content:"";position:absolute;left:-8px;top:50%;width:13px;height:13px;margin-top:-6px;background:inherit;border-left:1.5px solid rgba(232,170,50,.5);border-bottom:1.5px solid rgba(232,170,50,.5);transform:rotate(45deg)}\
.stk-who{display:flex;gap:6px;justify-content:center}\
.stk-who button{flex:1;border:1.5px solid rgba(232,170,50,.45);background:rgba(255,255,255,.55);color:var(--text-secondary,#6e6e73);border-radius:999px;padding:6px 8px;font-family:inherit;font-weight:700;font-size:12px;cursor:pointer;transition:all .15s}\
:root[data-theme="dark"] .stk-who button{background:rgba(255,255,255,.07)}\
.stk-who button.on{background:linear-gradient(135deg,#ffe58f,#f6b02a);color:#4a2c00;border-color:transparent;box-shadow:0 4px 10px -4px rgba(220,130,10,.7)}\
@media (max-width:760px){.stk-say::after{left:50%;top:-8px;margin:0 0 0 -6px;border:0;border-left:1.5px solid rgba(232,170,50,.5);border-top:1.5px solid rgba(232,170,50,.5)}}\
.stk-float{position:absolute;left:50%;top:30%;z-index:5;font-weight:900;font-size:30px;color:#ff8a1f;text-shadow:0 2px 0 #fff,0 0 18px rgba(255,170,40,.8);pointer-events:none;animation:stkFloat 1.4s ease-out forwards}\
@keyframes stkFloat{0%{transform:translate(-50%,10px) scale(.6);opacity:0}25%{opacity:1;transform:translate(-50%,-10px) scale(1.2)}100%{transform:translate(-50%,-70px) scale(1);opacity:0}}\
@media (max-width:760px){.stk-card{grid-template-columns:140px 1fr;padding:14px 14px 16px;border-radius:22px}.stk-fire{width:140px;height:102px}.stk-num b{font-size:42px}.stk-act{grid-column:1/-1;min-width:0}.stk-rec{display:none}.stk-ms{flex-wrap:wrap}.stk-msbar{flex:1 1 40%}}';
  var st=document.createElement('style');st.id='stk-css';st.textContent=css;document.head.appendChild(st);

  var card=document.createElement('div');card.className='stk-card';card.id='stk-card';
  card.innerHTML='<div class="stk-fire"><canvas aria-hidden="true"></canvas></div>'
    +'<div class="stk-main"><div class="stk-top"><div><div class="stk-num"><b>0</b><span>ngày liên tiếp</span></div><div class="stk-tier"></div></div><div class="stk-rec">🏆 Kỷ lục <b>0</b></div></div>'
    +'<div class="stk-week"></div><div class="stk-ms"><div class="stk-msbar"><i></i></div><span class="stk-mt"></span></div></div>'
    +'<div class="stk-act"><p class="stk-say"></p><button type="button" class="stk-btn">✨ Điểm danh hôm nay</button><div class="stk-who"><button type="button" data-g="m">🤴 Hoàng tử</button><button type="button" data-g="f">👸 Công chúa</button></div></div>';
  hero.insertAdjacentElement('afterend',card);
  var el={num:card.querySelector('.stk-num b'),tier:card.querySelector('.stk-tier'),rec:card.querySelector('.stk-rec b'),week:card.querySelector('.stk-week'),bar:card.querySelector('.stk-msbar i'),
    mt:card.querySelector('.stk-mt'),btn:card.querySelector('.stk-btn'),say:card.querySelector('.stk-say'),who:card.querySelectorAll('.stk-who button'),cv:card.querySelector('canvas')};

  /* ---------- màu lửa theo cột mốc ---------- */
  var TR=tierAt(0,0),lastTier=-1,t=0;
  function glowCss(m){return m.charAt(0)==='#'?hexA(m,.55):m.replace('hsl(','hsla(').replace(')',',.55)')}
  function applyTier(force){
    TR=tierAt(cur.streak||0,t);
    if(!force&&TR.i!==9&&TR.i===lastTier)return;
    lastTier=TR.i;
    var st=card.style;st.setProperty('--fh',TR.h);st.setProperty('--fm',TR.m);st.setProperty('--fl',TR.l);st.setProperty('--fs',TR.s);
    st.setProperty('--fg',TR.i===0?'rgba(150,160,220,.4)':glowCss(TR.m));
    el.tier.textContent=(TR.i===0?'🕯️ ':'🔥 ')+TR.n+(TR.i>0?' · từ '+TS[TR.i]+' ngày':'');
  }
  /* ---------- dữ liệu → giao diện ---------- */
  var cur={streak:0,checked:false,studied:false};
  function render(firstTime){
    var I=S.info(),next=0,i;
    for(i=0;i<MS.length;i++)if(MS[i]>I.streak){next=MS[i];break}
    var prevS=cur.streak;cur=I;
    if(!firstTime&&I.streak>prevS){el.num.classList.remove('bump');void el.num.offsetWidth;el.num.classList.add('bump')}
    el.num.textContent=I.streak;el.rec.textContent=I.best;
    card.classList.toggle('cold',I.streak===0);applyTier(true);
    el.week.innerHTML=I.week.map(function(x){return '<div class="stk-d'+(x.on?' on':'')+(x.today?' td':'')+'"><i>'+(x.on?'🔥':(x.today?'•':''))+'</i><small>'+x.lab+'</small></div>'}).join('');
    var base=0;for(i=0;i<MS.length;i++){if(MS[i]<=I.streak)base=MS[i]}
    el.bar.style.width=(next?Math.max(4,Math.round((I.streak-base)*100/(next-base))):100)+'%';
    el.mt.textContent=next?'Còn '+(next-I.streak)+' ngày tới '+TIERS[tierIdx(next)].n+' ('+next+' ngày) 🎁':'Bạn đã đạt Lửa Cầu Vồng, quá đỉnh! 👑';
    var done=I.checked,g=S.gender(),nm=g==='f'?'Công chúa':g==='m'?'Hoàng tử':'Hoàng tử và Công chúa',em=g==='f'?'👸':g==='m'?'🤴':'🤴👸';
    el.btn.classList.toggle('done',done);el.btn.disabled=done;
    el.btn.textContent=done?'✓ Đã điểm danh hôm nay':'✨ Điểm danh hôm nay';
    el.say.textContent=done?em+' '+nm+' cảm ơn bạn! Mai nhớ quay lại nhé.':em+' '+nm+(g?' mời':' mời')+' bạn điểm danh'+(I.streak>0?' để giữ chuỗi '+I.streak+' ngày!':' để bắt đầu chuỗi mới!');
    el.who.forEach(function(b){b.classList.toggle('on',b.dataset.g===g)});
    if(!firstTime&&I.streak>prevS)flare=1.4;
  }
  el.who.forEach(function(b){b.onclick=function(){S.setGender(b.dataset.g);render();cheer=1.2}});
  el.btn.onclick=function(){
    if(el.btn.disabled)return;
    if(S.checkIn()){
      render();burst=1;flare=2;cheer=2;
      var f=document.createElement('div');f.className='stk-float';f.textContent='+1 🔥';card.appendChild(f);setTimeout(function(){f.remove()},1500);
      try{if(window.AnsSFX&&AnsSFX.done)AnsSFX.done(100)}catch(e){}
    }
  };
  document.addEventListener('acc-streak',function(){render()});
  document.addEventListener('visibilitychange',function(){if(!document.hidden)render()});
  setInterval(function(){if(!document.hidden&&document.getElementById('panel-home').classList.contains('active'))render()},15000);

  /* ---------- ngọn lửa phép (canvas) ---------- */
  var c=el.cv.getContext('2d'),W=0,H=0,D=Math.min(window.devicePixelRatio||1,2),last=0,flare=0,burst=0,cheer=0,sparks=[],orb=[],vis=false;
  for(var q=0;q<5;q++)orb.push({a:q/5*TAU,r:rnd(.42,.5),s:rnd(.5,1),ph:rnd(0,TAU)});
  function size(){var r=el.cv.getBoundingClientRect();var w=Math.round(r.width)||190,h=Math.round(r.height)||136;if(w===W&&h===H)return;W=w;H=h;el.cv.width=W*D;el.cv.height=H*D;}
  /* ngọn lửa kiểu biểu tượng TikTok: giọt lửa tròn đầy, ngọn cong, 3 lớp màu, bóng sáng */
  function fpath(u,sw,wb){
    c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(-.42*u,0,-.5*u,-.3*u,-.36*u,-.52*u);
    c.bezierCurveTo(-.3*u,-.62*u,-.21*u,-.66*u-wb,-.17*u,-.86*u);
    c.bezierCurveTo(-.02*u,-.72*u,-.02*u+sw*.5,-.94*u,.08*u+sw,-1.1*u);
    c.bezierCurveTo(.2*u+sw,-.88*u,.5*u,-.72*u+wb,.44*u,-.34*u);
    c.bezierCurveTo(.42*u,-.1*u,.27*u,0,0,0);c.closePath();
  }
  function drawFlame(cx,by,u,boost,live){
    var sw=Math.sin(t*4.2)*u*.07+Math.sin(t*7.1)*u*.03,wb=Math.sin(t*5.3)*u*.025,br=1+Math.sin(t*3.1)*.025+(boost-1);
    c.save();c.translate(cx,by);c.scale(br,br*(1+Math.sin(t*6)*.015));
    var g=c.createLinearGradient(0,0,0,-u*1.05);g.addColorStop(0,TR.l);g.addColorStop(.6,TR.m);g.addColorStop(1,TR.h);
    c.shadowColor=TR.m;c.shadowBlur=live?u*.28:u*.1;c.fillStyle=g;fpath(u,sw,wb);c.fill();c.shadowBlur=0;
    c.lineWidth=Math.max(1.4,u*.035);c.strokeStyle=TR.s;c.globalAlpha=.55;c.stroke();c.globalAlpha=1;
    c.save();c.translate(0,-u*.02);c.scale(.66,.66);
    g=c.createLinearGradient(0,0,0,-u*1.05);g.addColorStop(0,TR.m);g.addColorStop(1,TR.h);c.fillStyle=g;fpath(u,sw*1.25,-wb);c.fill();c.restore();
    c.save();c.translate(0,-u*.03);c.scale(.36,.36);
    g=c.createLinearGradient(0,0,0,-u*1.05);g.addColorStop(0,TR.h);g.addColorStop(1,'#ffffff');c.fillStyle=g;fpath(u,sw*1.5,wb);c.fill();c.restore();
    c.globalAlpha=.55;c.strokeStyle='#fff';c.lineWidth=Math.max(1.6,u*.05);c.lineCap='round';
    c.beginPath();c.moveTo(-u*.34,-u*.2);c.quadraticCurveTo(-u*.42,-u*.36,-u*.33,-u*.5);c.stroke();
    c.beginPath();c.arc(-u*.3,-u*.56,u*.025,0,TAU);c.fillStyle='#fff';c.fill();
    c.globalAlpha=1;c.restore();
  }
  function draw(dt){
    var dk=isDark(),s=cur.streak,live=s>0;
    c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);
    var g=S.gender(),k=Math.min(1,.78+Math.min(s,60)/60*.22);
    var cx=g?W*.66:W*.5,fh=H*.64*k*(live?1:.5),fw=fh*.5,bob=Math.sin(t*2.2)*H*.015,by=H*.86+bob;
    if(flare>0)flare-=dt;var fa=Math.max(0,flare),boost=1+fa*.12;
    applyTier(false);
    var gr=c.createRadialGradient(cx,by-fh*.45,2,cx,by-fh*.45,H*Math.min(.5,.38+fa*.06+Math.sin(t*3)*.02));
    gr.addColorStop(0,TR.i===0?'rgba(170,175,230,.3)':glowCss(TR.m));gr.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=gr;c.fillRect(0,0,W,H);
    c.fillStyle=dk?'rgba(0,0,20,.35)':'rgba(120,80,40,.22)';c.beginPath();c.ellipse(cx,H*.9,fw*(.55-bob/H*2),H*.03,0,0,TAU);c.fill();
    drawFlame(cx,by,fh,boost,live);
    if(window.Fairy&&TR.i>=7){c.save();c.translate(cx+Math.sin(t*2)*2,by-fh*1.1-Math.sin(t*3)*2);Fairy.crown(c,0,0,H*.11);c.restore();}
    // nhân vật mời điểm danh
    var F=window.Fairy;
    if(F){
      if(cheer>0)cheer-=dt;var jy=cheer>0?-Math.abs(Math.sin(t*9))*H*.07*Math.min(1,cheer):0,cs=H*.66,gb=by+H*.1;
      c.globalCompositeOperation='source-over';c.globalAlpha=1;
      var pal={d1:'#b79cf5',d2:'#8f6fe6',top:'#a183ef',belt:'#ffd35e',hair:'#f4c062'};
      if(g==='m')F.prince(c,W*.24,gb+jy,cs,t);
      else if(g==='f')F.princess(c,W*.24,gb+jy,cs,t,pal);
      else{F.prince(c,W*.14,gb+jy,cs*.92,t);F.princess(c,W*.86,gb+jy,cs*.92,t,pal);}
    }
    // sao bay quanh
    c.globalCompositeOperation='lighter';
    for(var i=0;i<orb.length;i++){var o=orb[i];o.a+=dt*o.s*(live?.9:.3);
      var ox=cx+Math.cos(o.a)*H*o.r*1.1,oy=by-fh*.5+Math.sin(o.a*1.3)*H*.28;
      c.globalAlpha=(live?.9:.4)*(.5+.5*Math.sin(t*3+o.ph));c.fillStyle=TR.h;
      if(window.Fairy){Fairy.star5(c,ox,oy,4.5,1.9);c.fill();}else{c.beginPath();c.arc(ox,oy,2,0,TAU);c.fill();}}
    // tàn lửa bay lên
    if(live&&Math.random()<.35+fa*.4)sparks.push({x:cx+rnd(-fw*.35,fw*.35),y:by-fh*rnd(.25,.8),vx:rnd(-10,10),vy:-rnd(30,70),l:0,m:rnd(.8,1.5),r:rnd(1,2.6)});
    if(burst>0){for(i=0;i<28;i++){var a=rnd(0,TAU),sp=rnd(60,150);sparks.push({x:cx,y:by-fh*.5,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-30,l:0,m:rnd(.8,1.5),r:rnd(1.5,3.2),star:1})}burst=0;}
    for(i=sparks.length-1;i>=0;i--){var p=sparks[i];p.l+=dt;if(p.l>p.m){sparks.splice(i,1);continue}
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.star?70:-8)*dt;c.globalAlpha=1-p.l/p.m;c.fillStyle=p.star?TR.h:TR.m;
      if(p.star&&window.Fairy){Fairy.star5(c,p.x,p.y,p.r*2,p.r*.9);c.fill();}else{c.beginPath();c.arc(p.x,p.y,p.r,0,TAU);c.fill();}}
    c.globalAlpha=1;c.globalCompositeOperation='source-over';
  }
  function frame(now){
    requestAnimationFrame(frame);
    if(document.hidden||!vis)return;
    var dt=(now-last)/1000;if(dt<1/40)return;last=now;if(dt>.1)dt=.1;t+=dt;size();draw(dt);
  }
  if('IntersectionObserver' in window)new IntersectionObserver(function(es){vis=es[0].isIntersecting}).observe(card);else vis=true;
  render(true);size();requestAnimationFrame(frame);
})();

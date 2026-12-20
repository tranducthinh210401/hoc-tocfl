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

  var css='\
.stk-card{position:relative;margin:18px 0 6px;border-radius:26px;padding:18px 20px;display:grid;grid-template-columns:190px 1fr auto;gap:8px 20px;align-items:center;overflow:hidden;\
background:linear-gradient(135deg,#fff6dc 0%,#ffe9f3 55%,#e9eeff 100%);border:1.5px solid rgba(232,170,50,.5);box-shadow:0 14px 34px -16px rgba(200,130,20,.5),inset 0 1px 0 rgba(255,255,255,.8)}\
:root[data-theme="dark"] .stk-card{background:linear-gradient(135deg,#2b2056 0%,#2a2670 55%,#1c2b66 100%);border-color:rgba(255,205,110,.45);box-shadow:0 14px 34px -16px rgba(0,0,20,.8),inset 0 1px 0 rgba(255,255,255,.08)}\
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .stk-card{background:linear-gradient(135deg,#2b2056 0%,#2a2670 55%,#1c2b66 100%);border-color:rgba(255,205,110,.45)}}\
.stk-card::before{content:"";position:absolute;inset:0;background:radial-gradient(60% 90% at 8% 50%,rgba(255,190,70,.28),transparent 70%);pointer-events:none}\
.stk-card.cold::before{background:radial-gradient(60% 90% at 8% 50%,rgba(150,160,220,.22),transparent 70%)}\
.stk-fire{position:relative;width:190px;height:136px;flex:none}.stk-fire canvas{position:absolute;inset:0;width:100%;height:100%}\
.stk-main{position:relative;min-width:0}\
.stk-top{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;flex-wrap:wrap}\
.stk-num{display:flex;align-items:baseline;gap:8px}.stk-num b{font-size:54px;line-height:.95;font-weight:900;letter-spacing:-.03em;background:linear-gradient(180deg,#ff9a1f,#e8431a);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 rgba(255,255,255,.5))}\
.stk-card.cold .stk-num b{background:linear-gradient(180deg,#9aa2d6,#6b72b0);-webkit-background-clip:text;background-clip:text}\
.stk-num span{font-size:15px;font-weight:700;color:var(--text,#1d1d1f)}\
.stk-rec{font-size:13px;font-weight:700;color:var(--text-secondary,#6e6e73);background:rgba(255,255,255,.6);border:1px solid rgba(232,170,50,.4);padding:5px 11px;border-radius:999px}\
:root[data-theme="dark"] .stk-rec{background:rgba(255,255,255,.08);color:#ffe3a3}\
.stk-week{display:flex;gap:6px;margin:12px 0 10px}\
.stk-d{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:4px}\
.stk-d i{width:100%;max-width:38px;aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:17px;background:rgba(120,120,160,.12);border:1.5px dashed rgba(120,120,170,.35);color:var(--text-tertiary,#86868b)}\
.stk-d.on i{background:linear-gradient(135deg,#ffe28a,#f5a623);border:0;box-shadow:0 4px 10px -2px rgba(230,140,20,.6);animation:stkPop .5s both}\
.stk-d.td i{border:2px solid #f5a623;border-style:solid;animation:stkPulse 1.8s ease-in-out infinite}\
.stk-d.td.on i{animation:stkPop .5s both}\
.stk-d small{font-size:11px;font-weight:700;color:var(--text-secondary,#6e6e73)}.stk-d.td small{color:#d9830a}\
@keyframes stkPulse{0%,100%{box-shadow:0 0 0 0 rgba(245,166,35,.55)}50%{box-shadow:0 0 0 7px rgba(245,166,35,0)}}\
@keyframes stkPop{0%{transform:scale(.4);opacity:0}70%{transform:scale(1.15)}100%{transform:scale(1);opacity:1}}\
.stk-ms{display:flex;align-items:center;gap:10px;font-size:12.5px;font-weight:600;color:var(--text-secondary,#6e6e73)}\
.stk-msbar{flex:0 0 38%;height:8px;border-radius:99px;background:rgba(120,120,160,.18);overflow:hidden}\
.stk-msbar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#ffd35e,#ff8a2b);transition:width .8s cubic-bezier(.2,.9,.3,1);position:relative;overflow:hidden}\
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
    +'<div class="stk-main"><div class="stk-top"><div class="stk-num"><b>0</b><span>ngày liên tiếp</span></div><div class="stk-rec">🏆 Kỷ lục <b>0</b></div></div>'
    +'<div class="stk-week"></div><div class="stk-ms"><div class="stk-msbar"><i></i></div><span class="stk-mt"></span></div></div>'
    +'<div class="stk-act"><p class="stk-say"></p><button type="button" class="stk-btn">✨ Điểm danh hôm nay</button><div class="stk-who"><button type="button" data-g="m">🤴 Hoàng tử</button><button type="button" data-g="f">👸 Công chúa</button></div></div>';
  hero.insertAdjacentElement('afterend',card);
  var el={num:card.querySelector('.stk-num b'),rec:card.querySelector('.stk-rec b'),week:card.querySelector('.stk-week'),bar:card.querySelector('.stk-msbar i'),
    mt:card.querySelector('.stk-mt'),btn:card.querySelector('.stk-btn'),say:card.querySelector('.stk-say'),who:card.querySelectorAll('.stk-who button'),cv:card.querySelector('canvas')};

  /* ---------- dữ liệu → giao diện ---------- */
  var cur={streak:0,checked:false,studied:false};
  function render(firstTime){
    var I=S.info(),next=0,i;
    for(i=0;i<MS.length;i++)if(MS[i]>I.streak){next=MS[i];break}
    var prevS=cur.streak;cur=I;
    el.num.textContent=I.streak;el.rec.textContent=I.best;
    card.classList.toggle('cold',I.streak===0);
    el.week.innerHTML=I.week.map(function(x){return '<div class="stk-d'+(x.on?' on':'')+(x.today?' td':'')+'"><i>'+(x.on?'🔥':(x.today?'•':''))+'</i><small>'+x.lab+'</small></div>'}).join('');
    var base=0;for(i=0;i<MS.length;i++){if(MS[i]<=I.streak)base=MS[i]}
    el.bar.style.width=(next?Math.max(4,Math.round((I.streak-base)*100/(next-base))):100)+'%';
    el.mt.textContent=next?'Còn '+(next-I.streak)+' ngày tới mốc '+next+' ngày 🎁':'Bạn đã vượt mọi mốc, quá đỉnh! 👑';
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
  var c=el.cv.getContext('2d'),W=0,H=0,D=Math.min(window.devicePixelRatio||1,2),t=0,last=0,flare=0,burst=0,cheer=0,sparks=[],orb=[],vis=false;
  for(var q=0;q<5;q++)orb.push({a:q/5*TAU,r:rnd(.42,.5),s:rnd(.5,1),ph:rnd(0,TAU)});
  function size(){var r=el.cv.getBoundingClientRect();var w=Math.round(r.width)||190,h=Math.round(r.height)||136;if(w===W&&h===H)return;W=w;H=h;el.cv.width=W*D;el.cv.height=H*D;}
  function flame(cx,by,h,wdt,col,ph,flick){
    // một ngọn lửa: thân giọt nước + đỉnh uốn lượn
    var sw=Math.sin(t*5+ph)*wdt*.12*flick,sw2=Math.sin(t*7.3+ph*2)*wdt*.08*flick,top=by-h*(1+Math.sin(t*6+ph)*.05*flick);
    var g=c.createLinearGradient(0,by,0,top);g.addColorStop(0,col[0]);g.addColorStop(.55,col[1]);g.addColorStop(1,col[2]);
    c.fillStyle=g;c.beginPath();c.moveTo(cx,by);
    c.bezierCurveTo(cx-wdt*.62,by-h*.1,cx-wdt*.58,by-h*.55+sw2,cx+sw*.4,top);
    c.bezierCurveTo(cx+wdt*.58,by-h*.55-sw2,cx+wdt*.62,by-h*.1,cx,by);c.fill();
  }
  function draw(dt){
    var dk=isDark(),s=cur.streak,live=s>0;
    c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);
    var g=S.gender(),k=Math.min(1,.55+Math.min(s,30)/30*.45);          // lửa to dần theo chuỗi
    var cx=g?W*.66:W*.5,by=H*.86,fh=H*.58*k*(live?1:.34),fw=H*.46*k*(live?1:.55),fl=live?1:.35;
    if(flare>0)flare-=dt;var fa=Math.max(0,flare),boost=1+fa*.28;
    // quầng sáng
    var gr=c.createRadialGradient(cx,by-fh*.45,2,cx,by-fh*.45,H*Math.min(.5,.4+fa*.05));
    gr.addColorStop(0,live?'rgba(255,190,70,'+(.5+fa*.2)+')':'rgba(170,175,230,.28)');gr.addColorStop(1,'rgba(255,190,70,0)');
    c.fillStyle=gr;c.fillRect(0,0,W,H);
    // đế: ngọn nến / bệ đá
    var bw=H*.34;c.fillStyle=dk?'#4a4f9a':'#e6dcc3';c.strokeStyle=dk?'rgba(200,205,255,.4)':'rgba(150,110,40,.5)';c.lineWidth=1.2;
    c.beginPath();c.roundRect?c.roundRect(cx-bw/2,by,bw,H*.1,5):c.rect(cx-bw/2,by,bw,H*.1);c.fill();c.stroke();
    c.fillStyle=dk?'#363b80':'#d4c7a6';c.beginPath();c.ellipse(cx,by+H*.1,bw*.62,H*.035,0,0,TAU);c.fill();
    // lửa
    var f=live?1:.25;
    if(live){
      c.globalCompositeOperation='lighter';
      flame(cx-fw*.34,by,fh*.7*boost,fw*.55,['rgba(255,80,40,.85)','rgba(255,140,40,.85)','rgba(255,200,80,0)'],1.3,f);
      flame(cx+fw*.34,by,fh*.76*boost,fw*.55,['rgba(255,70,50,.85)','rgba(255,150,40,.85)','rgba(255,210,90,0)'],2.7,f);
      c.globalCompositeOperation='source-over';
      flame(cx,by,fh*boost,fw,['#ff4e1f','#ff9a1f','#ffd66b'],0,f);
      flame(cx,by,fh*.66*boost,fw*.66,['#ff9a1f','#ffd24d','#fff3b0'],.8,f);
      flame(cx,by,fh*.36*boost,fw*.38,['#ffe27a','#fff6c8','#ffffff'],1.6,f);
      if(s>=30){c.globalCompositeOperation='lighter';flame(cx,by,fh*.3,fw*.26,['rgba(90,170,255,.9)','rgba(160,210,255,.8)','rgba(255,255,255,0)'],.3,f);c.globalCompositeOperation='source-over';}
    }else{
      // chưa có chuỗi: đóm than nhỏ, nhấp nháy
      flame(cx,by,fh*(1+Math.sin(t*3)*.1),fw*.5,['#c9b8a0','#ff9a1f','rgba(255,214,120,0)'],0,.6);
    }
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
      c.globalAlpha=(live?.9:.4)*(.5+.5*Math.sin(t*3+o.ph));c.fillStyle='#ffe9a0';
      if(window.Fairy){Fairy.star5(c,ox,oy,4.5,1.9);c.fill();}else{c.beginPath();c.arc(ox,oy,2,0,TAU);c.fill();}}
    // tàn lửa bay lên
    if(live&&Math.random()<.35+fa*.4)sparks.push({x:cx+rnd(-fw*.3,fw*.3),y:by-fh*rnd(.2,.7),vx:rnd(-8,8),vy:-rnd(26,60),l:0,m:rnd(.7,1.4),r:rnd(1,2.4)});
    if(burst>0){for(i=0;i<28;i++){var a=rnd(0,TAU),sp=rnd(60,150);sparks.push({x:cx,y:by-fh*.5,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-30,l:0,m:rnd(.8,1.5),r:rnd(1.5,3.2),star:1})}burst=0;}
    for(i=sparks.length-1;i>=0;i--){var p=sparks[i];p.l+=dt;if(p.l>p.m){sparks.splice(i,1);continue}
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.star?70:-8)*dt;c.globalAlpha=1-p.l/p.m;c.fillStyle=p.star?'#fff0a8':'#ffb347';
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

/* ROYAL UI — khung đăng nhập / tài khoản / mời nâng cấp Pro theo chủ đề cổ tích.
   Cung cấp: Royal.open(opts) dựng hộp thoại có banner canvas động (lâu đài, hoàng tử, công chúa, rồng, đèn trời),
   Royal.banner(host, kind) vẽ banner vào một khung bất kỳ. CSS dùng chung cho gate.js và tai-khoan.js. */
(function(){
  'use strict';
  var TAU=Math.PI*2,root=document.documentElement;
  var mq=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)');
  function isDark(){var t=root.getAttribute('data-theme');return t==='dark'||(t!=='light'&&mq&&mq.matches);}
  function rnd(a,b){return a+Math.random()*(b-a)}

  /* ---------- CSS ---------- */
  var css='\
.ry-ov{position:fixed;inset:0;z-index:9800;display:flex;align-items:center;justify-content:center;padding:16px;background:radial-gradient(70% 60% at 50% 30%,rgba(70,90,200,.45),rgba(8,10,40,.72));backdrop-filter:blur(7px) saturate(1.2);-webkit-backdrop-filter:blur(7px) saturate(1.2);animation:ryFade .22s ease both;overflow:auto}\
@keyframes ryFade{from{opacity:0}to{opacity:1}}@keyframes ryPop{from{opacity:0;transform:translateY(18px) scale(.94)}to{opacity:1;transform:none}}\
.ry-card{position:relative;width:100%;max-width:430px;max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);overflow:auto;border-radius:28px;background:var(--surface,#fff);color:var(--text,#1d1d1f);font-family:"Be Vietnam Pro",system-ui,-apple-system,sans-serif;box-shadow:0 0 0 1.5px rgba(222,170,60,.55),0 30px 70px -10px rgba(20,24,90,.6),0 0 60px rgba(120,140,255,.25);animation:ryPop .3s cubic-bezier(.2,.9,.3,1.15) both;-webkit-overflow-scrolling:touch}\
.ry-card::-webkit-scrollbar{width:0}\
.ry-hero{position:relative;height:150px;overflow:hidden;border-radius:28px 28px 0 0;flex:none}\
.ry-hero .ry-cv{position:absolute;inset:0;width:100%;height:100%;display:block}\
.ry-hero::after{content:"";position:absolute;left:0;right:0;bottom:0;height:46px;background:linear-gradient(to bottom,transparent,var(--surface,#fff));pointer-events:none}\
.ry-card .ry-x,.ry-card .acc-x{position:absolute;right:12px;top:12px;z-index:5;width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.5);background:rgba(20,26,90,.35);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);color:#fff;font-size:19px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;transition:background .15s,transform .15s}\
.ry-card .ry-x:hover,.ry-card .acc-x:hover{background:rgba(20,26,90,.6);transform:rotate(90deg)}\
.ry-medal{position:relative;z-index:3;width:82px;height:82px;margin:-52px auto 0;border-radius:50%;padding:4px;background:conic-gradient(from 200deg,#ffe28a,#e9a521,#fff2b8,#d98f12,#ffe28a);box-shadow:0 8px 22px -4px rgba(150,100,10,.55),0 0 0 4px var(--surface,#fff);display:flex;align-items:center;justify-content:center}\
.ry-medal>*{width:100%;height:100%;border-radius:50%;object-fit:cover;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#5b7bea,#8b5cf6);color:#fff;font-weight:800;font-size:32px;border:3px solid var(--surface,#fff);box-sizing:border-box}\
.ry-medal.ic>*{background:linear-gradient(160deg,#fff7d6,#ffe08a);font-size:34px;border-color:var(--surface,#fff)}\
.ry-medal .ry-crown{position:absolute;left:50%;top:-22px;transform:translateX(-50%) rotate(-7deg);width:38px;height:auto;background:none;border:0;filter:drop-shadow(0 3px 4px rgba(120,80,0,.45));animation:ryBob 2.4s ease-in-out infinite}\
@keyframes ryBob{0%,100%{transform:translateX(-50%) rotate(-7deg) translateY(0)}50%{transform:translateX(-50%) rotate(-3deg) translateY(-3px)}}\
.ry-body{padding:10px 24px 24px;text-align:center}\
.ry-h{margin:10px 0 6px;font-size:21px;line-height:1.25;font-weight:800;letter-spacing:-.01em}\
.ry-h em{font-style:normal;background:linear-gradient(90deg,#d99016,#8b5cf6);-webkit-background-clip:text;background-clip:text;color:transparent}\
.ry-sub{margin:0 auto 14px;max-width:340px;font-size:14.5px;line-height:1.55;color:var(--text-secondary,#6e6e73)}\
.ry-pill{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:5px 13px;font-size:12.5px;font-weight:800;letter-spacing:.02em;margin:2px 0 6px}\
.ry-pill.pro{background:linear-gradient(135deg,#ffe28a,#f0a81a);color:#5a3500;box-shadow:0 3px 10px rgba(220,150,20,.4)}\
.ry-pill.free{background:rgba(139,92,246,.12);color:#6d3fd6;border:1px solid rgba(139,92,246,.35)}\
:root[data-theme="dark"] .ry-pill.free{color:#cdb8ff}\
.ry-list{list-style:none;margin:4px 0 16px;padding:0;text-align:left;display:grid;gap:8px}\
.ry-list li{display:flex;gap:11px;align-items:flex-start;font-size:14px;line-height:1.45;padding:10px 12px;border-radius:14px;background:var(--surface-2,#f5f5f9);border:1px solid var(--border-soft,rgba(0,0,0,.06))}\
.ry-list li i{flex:none;width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:12px;font-weight:800;background:linear-gradient(135deg,#ffe28a,#f0a81a);color:#5a3500;margin-top:1px}\
.ry-list li i.lock{background:linear-gradient(135deg,#c9d4ff,#a99bff);color:#3b2f9a}\
.ry-list li b{display:block;font-size:14px}.ry-list li span{color:var(--text-secondary,#6e6e73);font-size:13px}\
.ry-btn,.ry-card a.ry-btn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;box-sizing:border-box;border-radius:16px;padding:14px 16px;margin-top:10px;font-family:inherit;font-weight:800;font-size:15.5px;cursor:pointer;text-decoration:none;border:1.5px solid var(--border,rgba(0,0,0,.14));background:var(--surface,#fff);color:var(--text,#1d1d1f);transition:transform .15s,box-shadow .15s,filter .15s}\
.ry-btn:hover{transform:translateY(-1px)}.ry-btn:active{transform:translateY(1px)}\
.ry-card a.ry-btn.gold,.ry-btn.gold{border:0;color:#4a2c00;background:linear-gradient(135deg,#ffe58f,#f3b02b 55%,#e79a14);box-shadow:0 8px 20px -6px rgba(214,140,10,.65),inset 0 1px 0 rgba(255,255,255,.6)}\
.ry-btn.gold:hover{filter:brightness(1.05);box-shadow:0 12px 26px -6px rgba(214,140,10,.75),inset 0 1px 0 rgba(255,255,255,.6)}\
.ry-card a.ry-btn.royal,.ry-btn.royal{border:0;color:#fff;background:linear-gradient(135deg,#4d73ea,#7b5cf0);box-shadow:0 8px 20px -6px rgba(90,80,230,.65)}\
.ry-btn.google{border:1.5px solid rgba(80,100,200,.3);box-shadow:0 6px 18px -8px rgba(60,80,200,.45)}.ry-btn.google:hover{border-color:#5b7bea}\
.ry-btn.google svg{width:22px;height:22px;flex:none}\
.ry-btn.ghost{border:0;background:none;color:var(--text-secondary,#6e6e73);font-weight:600;font-size:14px;margin-top:4px}\
.ry-note{margin:14px 0 0;font-size:12.5px;line-height:1.55;color:var(--text-secondary,#6e6e73)}.ry-note a{color:#5b6ee8;font-weight:700}\
.ry-sep{display:flex;align-items:center;gap:10px;margin:16px 0 4px;font-size:12px;font-weight:700;color:var(--text-tertiary,#86868b);text-transform:uppercase;letter-spacing:.06em}.ry-sep::before,.ry-sep::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,transparent,rgba(214,165,52,.55),transparent)}\
.ry-ticket{position:relative;margin-top:10px;padding:14px;border-radius:18px;text-align:left;background:linear-gradient(135deg,rgba(255,226,138,.28),rgba(139,92,246,.10));border:1.5px dashed rgba(214,150,30,.6)}\
.ry-ticket label{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:800;margin-bottom:8px}\
.ry-ticket .acc-code{margin-top:0}\
.ry-ticket .acc-code input{background:var(--surface,#fff);color:var(--text,#1d1d1f);letter-spacing:.12em;font-weight:800;text-transform:uppercase;border-radius:12px;border:1.5px solid rgba(214,150,30,.5)}\
.ry-ticket .acc-code input:focus{outline:0;border-color:#e79a14;box-shadow:0 0 0 3px rgba(240,170,30,.25)}\
.ry-ticket .acc-code button{border:0;border-radius:12px;padding:0 18px;font-family:inherit;font-weight:800;color:#4a2c00;background:linear-gradient(135deg,#ffe58f,#f0a81a);cursor:pointer;box-shadow:0 4px 12px -3px rgba(214,140,10,.6)}\
.ry-stat{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0 4px;text-align:left}\
.ry-stat div{padding:10px 12px;border-radius:14px;background:var(--surface-2,#f5f5f9);border:1px solid var(--border-soft,rgba(0,0,0,.06));font-size:12.5px;color:var(--text-secondary,#6e6e73)}.ry-stat b{display:block;margin-top:2px;font-size:14px;color:var(--text,#1d1d1f);word-break:break-all}\
.ry-card .acc-body{padding:6px 22px 22px;text-align:left}\
.ry-card .acc-body>h3:first-child{margin:8px 0 10px;text-align:center;font-size:21px;font-weight:800}\
.ry-card .acc-row{border-top:1px dashed rgba(214,165,52,.4)}\
.ry-card .acc-act button{border-radius:14px;font-weight:700}\
.ry-card .acc-stats .acc-st{border:1px solid var(--border-soft,rgba(0,0,0,.06))}\
@media (max-width:480px){.ry-hero{height:132px}.ry-body{padding:10px 18px 20px}.ry-card{border-radius:24px}.ry-hero{border-radius:24px 24px 0 0}}\
:root[data-theme="dark"] .ry-card{box-shadow:0 0 0 1.5px rgba(222,170,60,.45),0 30px 70px -10px rgba(0,0,10,.8),0 0 60px rgba(110,100,255,.22)}\
.acc-menu{border-radius:18px!important;overflow:hidden;box-shadow:0 18px 44px -10px rgba(40,50,140,.4),0 0 0 1px rgba(222,170,60,.35)!important}\
.acc-menu button,.acc-menu a{display:flex!important;align-items:center;gap:12px}.acc-menu .mi{width:26px;text-align:center;font-size:16px}\
.acc-btn{box-shadow:0 0 0 1.5px rgba(222,170,60,.4),0 6px 16px -8px rgba(60,80,200,.5)!important;transition:box-shadow .2s,transform .2s}\
.acc-btn:hover{transform:translateY(-1px);box-shadow:0 0 0 1.5px rgba(222,170,60,.85),0 10px 22px -8px rgba(60,80,200,.6)!important}\
.acc-avw.pro .acc-av{box-shadow:0 0 0 2px #f3b02b}';
  var st=document.createElement('style');st.id='royal-ui-css';st.textContent=css;(document.head||document.documentElement).appendChild(st);

  /* ---------- banner canvas ---------- */
  function banner(host,kind){
    var F=window.Fairy;if(!F||!host)return null;
    var cv=document.createElement('canvas');cv.className='ry-cv';cv.setAttribute('aria-hidden','true');host.insertBefore(cv,host.firstChild);
    var c=cv.getContext('2d');if(!c)return null;
    var w=0,h=0,d=Math.min(window.devicePixelRatio||1,2),t=Math.random()*5,last=0,dk=isDark();
    var stars=[],clouds=[],lants=[],sparks=[];
    var i;for(i=0;i<26;i++)stars.push({x:Math.random(),y:Math.random()*.62,r:rnd(.6,1.6),ph:rnd(0,TAU),sp:rnd(1,2.6)});
    for(i=0;i<3;i++)clouds.push({x:rnd(0,1),y:rnd(.12,.45),s:rnd(.16,.3),v:rnd(.006,.016),a:rnd(.5,.9)});
    for(i=0;i<3;i++)lants.push({x:rnd(.05,.95),y:rnd(.3,1.1),v:rnd(.02,.045),ph:rnd(0,TAU)});
    for(i=0;i<16;i++)sparks.push({x:Math.random(),y:Math.random(),ph:rnd(0,TAU),sp:rnd(1.2,3),s:rnd(1.5,3.6)});
    function size(){var r=host.getBoundingClientRect();var nw=Math.round(r.width)||420,nh=Math.round(r.height)||140;if(nw===w&&nh===h)return;w=nw;h=nh;cv.width=w*d;cv.height=h*d;}
    function draw(){
      dk=isDark();c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
      var g=c.createLinearGradient(0,0,0,h);
      if(dk){g.addColorStop(0,'#0a0f40');g.addColorStop(.6,'#2b2478');g.addColorStop(1,'#5b3a8c');}
      else{g.addColorStop(0,'#a9c7ff');g.addColorStop(.55,'#dcd4ff');g.addColorStop(1,'#ffe6d2');}
      c.fillStyle=g;c.fillRect(0,0,w,h);
      // sao
      c.fillStyle=dk?'#fff':'#ffd978';
      for(var i=0;i<stars.length;i++){var s=stars[i];c.globalAlpha=(dk?.9:.5)*(.3+.7*Math.abs(Math.sin(t*s.sp+s.ph)));c.beginPath();c.arc(s.x*w,s.y*h,s.r,0,TAU);c.fill();}
      c.globalAlpha=1;
      // trăng / mặt trời
      if(dk)F.moon(c,w*.14,h*.3,h*.1,true);
      else{var sg=c.createRadialGradient(w*.14,h*.28,2,w*.14,h*.28,h*.3);sg.addColorStop(0,'rgba(255,240,180,1)');sg.addColorStop(.35,'rgba(255,225,140,.55)');sg.addColorStop(1,'rgba(255,225,140,0)');c.fillStyle=sg;c.fillRect(0,0,w*.5,h);}
      // mây
      c.fillStyle=dk?'#9a96ee':'#fff';
      for(i=0;i<clouds.length;i++){var o=clouds[i];var cx=((o.x+t*o.v)%1.3-.15)*w;F.cloud(c,cx,o.y*h,o.s*h*1.1,o.a*(dk?.2:.7));}
      // núi
      c.fillStyle=dk?'#2d2f84':'#c1c8f1';c.beginPath();c.moveTo(0,h);
      for(var x=0;x<=w;x+=12)c.lineTo(x,h*.72-Math.abs(Math.sin(x*.016+1))*h*.2);c.lineTo(w,h);c.fill();
      // lâu đài
      var big=kind==='pro',cs=h*(big?.62:.52),ccx=w*.5,gb=h*.96;
      F.castle(c,ccx,gb-h*.02,cs,[77,107,214],1,t,dk);
      // đồi + thông
      c.fillStyle=dk?'#243483':'#a8d8b4';c.beginPath();c.moveTo(0,h);
      for(x=0;x<=w;x+=10)c.lineTo(x,h*.93+Math.sin(x*.03+.5)*h*.025);c.lineTo(w,h);c.fill();
      var pc=dk?'#18246a':'#7fbf95';F.pine(c,w*.06,h,h*.34,pc);F.pine(c,w*.14,h,h*.24,pc);F.pine(c,w*.9,h,h*.3,pc);F.pine(c,w*.97,h,h*.22,pc);
      // nhân vật
      if(kind!=='pro'){F.prince(c,w*.27,gb,h*.4,t);F.princess(c,w*.73,gb,h*.4,t,{d1:'#b79cf5',d2:'#8f6fe6',top:'#a183ef',belt:'#ffd35e',hair:'#f4c062'});}
      // đèn trời
      for(i=0;i<lants.length;i++){var l=lants[i];var ly=((1.15-((l.y+t*l.v)%1.3))+.05)*h;if(ly>h*1.05)continue;F.lantern(c,l.x*w+Math.sin(t+l.ph)*4,ly,h*.055,t,l.ph);}
      // rồng bay (khung Pro)
      if(kind==='pro'||kind==='acct'){var p=((t*.09)%1.5)-.25,dx=p*w,dy=h*.32+Math.sin(t*1.4)*h*.05;F.dragon(c,dx,dy,h*.3,t);}
      // vương miện nổi (Pro)
      if(kind==='pro'){c.save();c.translate(w*.5,h*.13+Math.sin(t*1.8)*3);F.crown(c,0,0,h*.2);c.restore();}
      // bụi tiên
      c.globalCompositeOperation='lighter';
      for(i=0;i<sparks.length;i++){var k=sparks[i],a=Math.abs(Math.sin(t*k.sp+k.ph));c.globalAlpha=a*.9;c.fillStyle='#ffe9a0';F.star5(c,k.x*w,((k.y-t*.01*k.sp)%1+1)%1*h,k.s*(.6+a),k.s*.3);c.fill();}
      c.globalAlpha=1;c.globalCompositeOperation='source-over';
    }
    function frame(now){
      if(!host.isConnected)return;requestAnimationFrame(frame);
      var dt=(now-last)/1000;if(dt<1/30)return;last=now;if(dt>.1)dt=.1;t+=dt;size();draw();
    }
    size();draw();requestAnimationFrame(frame);
    return {redraw:function(){size();draw()}};
  }

  /* ---------- hộp thoại ---------- */
  /* opts: {kind:'login'|'pro'|'acct', html, medal:'<…>', cardClass, onClose} → {el,card,close} */
  function open(opts){
    var ov=document.createElement('div');ov.className='ry-ov';
    ov.innerHTML='<div class="ry-card '+(opts.cardClass||'')+'" role="dialog" aria-modal="true"><button class="ry-x" type="button" aria-label="Đóng">×</button><div class="ry-hero"></div>'+(opts.medal||'')+'<div class="'+(opts.bodyClass||'ry-body')+'">'+opts.html+'</div></div>';
    document.body.appendChild(ov);
    var card=ov.firstChild;banner(card.querySelector('.ry-hero'),opts.kind||'login');
    function close(){document.removeEventListener('keydown',onKey);ov.remove();if(opts.onClose)opts.onClose()}
    function onKey(e){if(e.key==='Escape')close()}
    document.addEventListener('keydown',onKey);
    ov.addEventListener('click',function(e){if(e.target===ov||(e.target.closest&&e.target.closest('.ry-x')))close()});
    return {el:ov,card:card,close:close};
  }
  var CROWN='<svg class="ry-crown" viewBox="0 0 64 44"><defs><linearGradient id="ryg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset="1" stop-color="#f0a81a"/></linearGradient></defs><path d="M6 38 2 10l16 14L32 4l14 20L62 10l-4 28z" fill="url(#ryg)" stroke="#b9780c" stroke-width="2.2" stroke-linejoin="round"/><circle cx="32" cy="27" r="3.6" fill="#5aa9ff"/><circle cx="14" cy="30" r="2.4" fill="#ff7a9a"/><circle cx="50" cy="30" r="2.4" fill="#8bd35b"/></svg>';
  window.Royal={open:open,banner:banner,crown:CROWN,isDark:isDark};
})();

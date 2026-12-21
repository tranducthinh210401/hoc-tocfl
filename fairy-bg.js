/* FAIRY BG — nền canvas chuyển động toàn trang: bầu trời cổ tích, lâu đài, rồng, đèn trời, đom đóm,
   sao băng, pháo hoa, tiên bay, vệt sáng theo ngón tay/chuột... Chỉ trang trí, không chặn bấm (pointer-events:none).
   Phần tĩnh (trời, núi, đồi, lâu đài) vẽ một lần vào canvas phụ; phần động vẽ ~30–40 khung/giây. */
(function(){
  'use strict';
  var F=window.Fairy;if(!F||!document.body)return;
  var root=document.documentElement,TAU=Math.PI*2;
  var mqDark=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)');
  function isDark(){var t=root.getAttribute('data-theme');return t==='dark'||(t!=='light'&&mqDark&&mqDark.matches);}
  function rnd(a,b){return a+Math.random()*(b-a)}
  function pick(a){return a[(Math.random()*a.length)|0]}
  function clamp(v,a,b){return v<a?a:v>b?b:v}

  var cv=document.createElement('canvas');cv.id='fb-bg';cv.setAttribute('aria-hidden','true');
  cv.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;z-index:-1;pointer-events:none;display:block';
  document.body.insertBefore(cv,document.body.firstChild);
  var c=cv.getContext('2d');if(!c){cv.remove();return;}
  var st=document.createElement('canvas'),sc=st.getContext('2d');
  var W=0,H=0,D=1,dark=false,scale=1,HZ=0;      // HZ = đường chân trời
  var glow={};                                   // sprite phát sáng dựng sẵn

  /* ---------- sprite phát sáng ---------- */
  function mkGlow(rgb){
    var s=document.createElement('canvas');s.width=s.height=64;var g=s.getContext('2d');
    var r=g.createRadialGradient(32,32,0,32,32,32);
    r.addColorStop(0,'rgba('+rgb+',1)');r.addColorStop(.25,'rgba('+rgb+',.55)');r.addColorStop(1,'rgba('+rgb+',0)');
    g.fillStyle=r;g.fillRect(0,0,64,64);return s;
  }
  glow.gold=mkGlow('255,214,110');glow.blue=mkGlow('140,190,255');glow.pink=mkGlow('255,170,210');
  glow.white=mkGlow('255,255,255');glow.green=mkGlow('190,255,170');glow.violet=mkGlow('200,160,255');
  function G(name,x,y,r,a){c.globalAlpha=a;c.drawImage(glow[name],x-r,y-r,r*2,r*2);}

  /* ---------- cảnh tĩnh ---------- */
  function hills(g,base,amp,col,ph,fq,top){
    g.fillStyle=col;g.beginPath();g.moveTo(0,H);
    for(var x=0;x<=W+10;x+=10){g.lineTo(x,base-Math.sin(x*fq+ph)*amp-Math.sin(x*fq*2.3+ph*1.7)*amp*.4);}
    g.lineTo(W+10,H);g.closePath();g.fill();
  }
  function buildStatic(){
    var g=sc;g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);
    HZ=H*.80;
    // trời
    var sk=g.createLinearGradient(0,0,0,H);
    if(dark){sk.addColorStop(0,'#080c2c');sk.addColorStop(.45,'#1a1a5c');sk.addColorStop(.75,'#3a2a78');sk.addColorStop(1,'#5a3a86');}
    else{sk.addColorStop(0,'#b4cdff');sk.addColorStop(.42,'#d8d6ff');sk.addColorStop(.72,'#ffe6dc');sk.addColorStop(1,'#fff0d2');}
    g.fillStyle=sk;g.fillRect(0,0,W,H);
    // quầng sáng chân trời
    var hg=g.createRadialGradient(W*.5,HZ,0,W*.5,HZ,Math.max(W,H)*.7);
    hg.addColorStop(0,dark?'rgba(255,150,200,.30)':'rgba(255,214,150,.50)');hg.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=hg;g.fillRect(0,0,W,H);
    // núi xa
    var mt=dark?['#2a2c7a','#242668']:['#c3c9f2','#aeb7ec'];
    g.fillStyle=mt[0];g.beginPath();g.moveTo(0,H);
    for(var x=0;x<=W+20;x+=16){var y=HZ-H*.11-Math.abs(Math.sin(x*.004+1.2))*H*.12-Math.sin(x*.011)*H*.02;g.lineTo(x,y);}
    g.lineTo(W+20,H);g.closePath();g.fill();
    g.fillStyle=mt[1];g.beginPath();g.moveTo(0,H);
    for(x=0;x<=W+20;x+=16){y=HZ-H*.05-Math.abs(Math.sin(x*.0065+3.1))*H*.1-Math.sin(x*.015)*H*.015;g.lineTo(x,y);}
    g.lineTo(W+20,H);g.closePath();g.fill();
    // lâu đài (bên phải; trên màn nhỏ dịch vào giữa)
    var cs=clamp(Math.min(W*.2,H*.34),90,230),cx=W>760?W*.86:W*.74,cb=HZ+H*.012;
    g.globalAlpha=dark?.95:.9;F.castle(g,cx,cb,cs,[77,107,214],1,0,dark);g.globalAlpha=1;
    // đồi
    hills(g,HZ+H*.015,H*.018,dark?'#2a3a86':'#bfe3c4',1,.0042);
    hills(g,HZ+H*.06,H*.022,dark?'#233070':'#a8d8b4',4,.0052);
    // thông xa
    var pc=dark?'#1c2760':'#7fbf95',n=Math.round(W/70);
    for(var i=0;i<n;i++){var px=(i+.5)*W/n+Math.sin(i*7.3)*18,ph=H*(.05+((i*37)%11)/11*.05);
      if(Math.abs(px-cx)<cs*.8)continue;F.pine(g,px,HZ+H*.05,ph,pc);}
    hills(g,HZ+H*.11,H*.02,dark?'#1a2562':'#8fcca3',8,.0063);
    // cánh cổng cây phía trước
    var pf=dark?'#121a4e':'#6fb48a';
    for(i=0;i<Math.round(W/150);i++){px=(i+.3)*W/Math.round(W/150)+Math.sin(i*5.1)*30;ph=H*(.09+((i*53)%7)/7*.05);
      if(Math.abs(px-cx)<cs*.9)continue;F.pine(g,px,H+4,ph,pf);}
    // hoa cỏ nhỏ
    for(i=0;i<Math.round(W/16);i++){var fx=rnd(0,W),fy=rnd(HZ+H*.10,H-2);g.fillStyle=pick(dark?['#ffd98a','#a9c0ff','#ffb0d6']:['#ffffff','#ffd36e','#ffa7cf','#c6b0ff']);
      g.globalAlpha=.8;g.beginPath();g.arc(fx,fy,rnd(1,2.2),0,TAU);g.fill();}
    g.globalAlpha=1;
  }

  /* ---------- đối tượng động ---------- */
  var stars=[],clouds=[],flies=[],lants=[],petals=[],birds=[],shoot=[],bursts=[],trail=[],dragon=null,fairy=null;
  var timers={dragon:rnd(8,16),shoot:rnd(2,5),fw:rnd(4,8),fairy:rnd(1,4)};
  function init(){
    var k=clamp(W*H/(1400*800),.45,1.3);stars.length=clouds.length=flies.length=lants.length=petals.length=birds.length=0;
    var ns=Math.round((dark?110:26)*k);
    for(var i=0;i<ns;i++)stars.push({x:rnd(0,W),y:rnd(0,HZ*.9),r:rnd(.6,1.8),ph:rnd(0,TAU),sp:rnd(.8,2.6),big:Math.random()<.14});
    var nc=Math.round(7*k)+2;
    for(i=0;i<nc;i++)clouds.push({x:rnd(-100,W),y:rnd(H*.04,H*.55),s:rnd(50,130)*scale,v:rnd(4,14),a:rnd(.35,.8)});
    var nf=Math.round((dark?28:12)*k);
    for(i=0;i<nf;i++)flies.push({x:rnd(0,W),y:rnd(H*.35,H),a:rnd(0,TAU),sp:rnd(8,22),ph:rnd(0,TAU),r:rnd(5,11),c:pick(dark?['gold','gold','blue','green','pink']:['white','gold','pink'])});
    for(i=0;i<Math.round(7*k)+2;i++)lants.push(mkLant(true));
    var np=Math.round(24*k);
    for(i=0;i<np;i++)petals.push(mkPetal(true));
    for(i=0;i<(dark?2:3);i++)birds.push(mkBird(true));
  }
  function mkLant(init){return{x:rnd(0,W),y:init?rnd(H*.1,H):H+30,s:rnd(9,17)*scale,v:rnd(10,22),ph:rnd(0,TAU),sw:rnd(.4,1)};}
  function mkPetal(init){return{x:rnd(0,W),y:init?rnd(-20,H):-14,s:rnd(2.5,6)*scale,v:rnd(14,36),sw:rnd(10,40),ph:rnd(0,TAU),rot:rnd(0,TAU),vr:rnd(-1.4,1.4),col:pick(dark?['#ffe3a3','#cfe0ff','#f0d4ff','#ffffff']:['#ffffff','#ffe08a','#ffc2de','#d9c8ff']),a:rnd(.55,.95),star:Math.random()<.45};}
  function mkBird(init){var ltr=Math.random()<.5;return{x:init?rnd(0,W):(ltr?-60:W+60),y:rnd(H*.1,H*.45),dir:ltr?1:-1,v:rnd(26,48),ph:rnd(0,TAU),s:rnd(6,10)*scale,n:3+((Math.random()*4)|0),wob:rnd(0,TAU)};}

  function resize(){
    var w=innerWidth,h=innerHeight,d=Math.min(window.devicePixelRatio||1,w*h>1.6e6?1:1.5);   /* màn hình lớn: giữ DPR 1 để đỡ tốn bộ nhớ đồ họa */
    if(w===W&&h===H&&d===D&&dark===isDark())return;
    W=w;H=h;D=d;dark=isDark();scale=clamp(Math.min(W,H)/700,.65,1.25);
    cv.width=st.width=Math.round(W*D);cv.height=st.height=Math.round(H*D);
    buildStatic();init();
  }

  /* ---------- vẽ từng lớp ---------- */
  function drawSunMoon(t){
    if(dark){
      var mx=W>560?W*.18:W*.2,my=H*.17,mr=clamp(Math.min(W,H)*.05,22,46);F.moon(c,mx,my,mr,true);
      // vòng sáng thở
      G('white',mx,my,mr*(3.4+Math.sin(t*.6)*.25),.18);
    }else{
      var sx=W*.14,sy=H*.14,sr=clamp(Math.min(W,H)*.05,22,44);
      c.save();c.translate(sx,sy);c.rotate(t*.05);
      for(var i=0;i<12;i++){c.rotate(TAU/12);var L=sr*(5+((i%2)?1.6:.4)+Math.sin(t*.7+i)*.5);
        var g=c.createLinearGradient(0,0,L,0);g.addColorStop(0,'rgba(255,214,120,.20)');g.addColorStop(1,'rgba(255,214,120,0)');
        c.fillStyle=g;c.beginPath();c.moveTo(0,-sr*.45);c.lineTo(L,-sr*.12);c.lineTo(L,sr*.12);c.lineTo(0,sr*.45);c.fill();}
      c.restore();
      var sg=c.createRadialGradient(sx,sy,sr*.3,sx,sy,sr*3.2);sg.addColorStop(0,'rgba(255,236,170,.95)');sg.addColorStop(.3,'rgba(255,220,130,.6)');sg.addColorStop(1,'rgba(255,220,130,0)');
      c.fillStyle=sg;c.fillRect(sx-sr*3.2,sy-sr*3.2,sr*6.4,sr*6.4);
      c.fillStyle='#fff1b8';c.beginPath();c.arc(sx,sy,sr,0,TAU);c.fill();
    }
  }
  function drawAurora(t){
    c.globalCompositeOperation=dark?'lighter':'source-over';
    var cols=dark?[['70,240,200','120,120,255'],['255,120,220','90,160,255'],['150,255,170','200,120,255']]:[['255,210,150','255,170,210'],['170,200,255','210,170,255']];
    for(var k=0;k<cols.length;k++){
      var base=H*(.14+k*.09),amp=H*.05,a=dark?.17:.07;
      var g=c.createLinearGradient(0,base-amp*2,0,base+H*.22);g.addColorStop(0,'rgba('+cols[k][0]+',0)');g.addColorStop(.3,'rgba('+cols[k][0]+','+a+')');g.addColorStop(.7,'rgba('+cols[k][1]+','+a*.7+')');g.addColorStop(1,'rgba('+cols[k][1]+',0)');
      c.fillStyle=g;c.beginPath();c.moveTo(0,base+H*.22);
      for(var x=0;x<=W;x+=14){c.lineTo(x,base+Math.sin(x*.004+t*(.35+k*.12)+k*2)*amp+Math.sin(x*.011-t*.5+k)*amp*.4);}
      c.lineTo(W,base+H*.22);c.closePath();c.fill();
    }
    c.globalCompositeOperation='source-over';
  }
  function drawStars(t){
    c.fillStyle=dark?'#ffffff':'#ffd978';
    for(var i=0;i<stars.length;i++){var s=stars[i],a=.35+.65*Math.abs(Math.sin(t*s.sp+s.ph));
      if(!dark)a*=.7;
      c.globalAlpha=a;
      if(s.big){F.spark(c,s.x,s.y,s.r*(2.6+Math.sin(t*s.sp+s.ph)));}
      else{c.beginPath();c.arc(s.x,s.y,s.r,0,TAU);c.fill();}
    }
    c.globalAlpha=1;
  }
  function drawClouds(dt){
    c.fillStyle=dark?'#9a96ee':'#ffffff';
    for(var i=0;i<clouds.length;i++){var o=clouds[i];o.x+=o.v*dt;if(o.x>W+20)o.x=-o.s*2.2;
      F.cloud(c,o.x,o.y,o.s,o.a*(dark?.20:.55));}
    c.globalAlpha=1;
  }
  function drawBirds(t,dt){
    c.strokeStyle=dark?'rgba(210,215,255,.7)':'rgba(80,90,150,.55)';c.lineWidth=1.6;c.lineCap='round';
    for(var i=0;i<birds.length;i++){var b=birds[i];b.x+=b.v*b.dir*dt;
      if((b.dir>0&&b.x>W+80)||(b.dir<0&&b.x<-80)){birds[i]=mkBird(false);continue;}
      for(var k=0;k<b.n;k++){
        var bx=b.x-b.dir*k*b.s*3.2,by=b.y+Math.sin(b.wob+t*.6)*8+k*b.s*1.1*(k%2?1:-1)*.6;
        var f=Math.sin(t*(dark?7:9)+b.ph+k*.7)*b.s*.7;
        c.beginPath();c.moveTo(bx-b.s,by-f*.2);c.quadraticCurveTo(bx-b.s*.4,by-f-b.s*.5,bx,by);c.quadraticCurveTo(bx+b.s*.4,by-f-b.s*.5,bx+b.s,by-f*.2);c.stroke();}
    }
  }
  function drawFlies(t,dt){
    c.globalCompositeOperation='lighter';
    for(var i=0;i<flies.length;i++){var f=flies[i];
      f.a+=Math.sin(t*.8+f.ph)*dt*1.4;f.x+=Math.cos(f.a)*f.sp*dt;f.y+=Math.sin(f.a)*f.sp*dt*.7-3*dt;
      if(f.x<-20)f.x=W+20;else if(f.x>W+20)f.x=-20;if(f.y<H*.25)f.y=H+10;else if(f.y>H+14)f.y=H*.3;
      var a=.35+.65*Math.abs(Math.sin(t*1.6+f.ph));G(f.c,f.x,f.y,f.r*scale*(1+.15*Math.sin(t*3+f.ph)),dark?a:a*.6);}
    c.globalAlpha=1;c.globalCompositeOperation='source-over';
  }
  function drawLanterns(t,dt){
    for(var i=0;i<lants.length;i++){var l=lants[i];l.y-=l.v*dt;l.x+=Math.sin(t*l.sw+l.ph)*8*dt;
      if(l.y<-40){lants[i]=mkLant(false);continue;}
      var fade=clamp((H-l.y)/60,0,1)*clamp((l.y+40)/120,0,1);c.globalAlpha=fade*(dark?1:.92);
      F.lantern(c,l.x,l.y,l.s,t,l.ph);}
    c.globalAlpha=1;
  }
  function drawPetals(t,dt){
    for(var i=0;i<petals.length;i++){var p=petals[i];p.y+=p.v*dt;p.x+=Math.sin(t*.9+p.ph)*p.sw*dt;p.rot+=p.vr*dt;
      if(p.y>H+14){petals[i]=mkPetal(false);continue;}
      c.globalAlpha=p.a;c.fillStyle=p.col;
      if(p.star){F.star5(c,p.x,p.y,p.s*1.2,p.s*.5);c.fill();}
      else{c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.beginPath();c.ellipse(0,0,p.s,p.s*.5,0,0,TAU);c.fill();c.restore();}
    }
    c.globalAlpha=1;
  }
  function drawShoot(t,dt){
    timers.shoot-=dt;
    if(timers.shoot<=0){timers.shoot=dark?rnd(3,8):rnd(9,18);var a=rnd(.35,.7);
      shoot.push({x:rnd(W*.15,W*1.05),y:rnd(0,H*.3),vx:-Math.cos(a)*rnd(520,760),vy:Math.sin(a)*rnd(520,760),life:0,max:rnd(.8,1.3)});}
    c.globalCompositeOperation='lighter';
    for(var i=shoot.length-1;i>=0;i--){var s=shoot[i];s.life+=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
      if(s.life>s.max){shoot.splice(i,1);continue;}
      var al=Math.sin(s.life/s.max*Math.PI),L=130*scale,len=Math.hypot(s.vx,s.vy),ux=s.vx/len,uy=s.vy/len;
      var g=c.createLinearGradient(s.x,s.y,s.x-ux*L,s.y-uy*L);g.addColorStop(0,'rgba(255,245,200,'+al+')');g.addColorStop(1,'rgba(255,200,120,0)');
      c.strokeStyle=g;c.lineWidth=2.2;c.lineCap='round';c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.x-ux*L,s.y-uy*L);c.stroke();
      G('gold',s.x,s.y,9*scale,al);}
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
  }
  function drawFireworks(t,dt){
    timers.fw-=dt;
    if(timers.fw<=0){timers.fw=dark?rnd(5,11):rnd(12,22);
      var bx=W>760?rnd(W*.55,W*.95):rnd(W*.15,W*.85),by=rnd(H*.1,H*.38),col=pick(dark?[['255,214,110','255,150,70'],['140,190,255','200,160,255'],['255,150,200','255,210,120']]:[['255,190,80','255,140,160'],['120,160,255','190,140,255']]);
      var n=Math.round(30*clamp(scale,.8,1.2)),parts=[];
      for(var i=0;i<n;i++){var a=i/n*TAU+rnd(-.08,.08),sp=rnd(70,150)*scale;parts.push({vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,c:col[i%2]});}
      bursts.push({x:bx,y:by,age:0,parts:parts});}
    c.globalCompositeOperation='lighter';
    for(var j=bursts.length-1;j>=0;j--){var b=bursts[j];b.age+=dt;if(b.age>2.2){bursts.splice(j,1);continue;}
      var life=1-b.age/2.2,dr=1-Math.exp(-b.age*1.6);
      for(i=0;i<b.parts.length;i++){var p=b.parts[i],px=b.x+p.vx*dr/1.6,py=b.y+p.vy*dr/1.6+b.age*b.age*28;
        c.fillStyle='rgba('+p.c+','+(life*.9)+')';c.beginPath();c.arc(px,py,1.3+life*1.7,0,TAU);c.fill();
        if(life>.5){c.fillStyle='rgba('+p.c+','+(life*.25)+')';c.beginPath();c.arc(px-p.vx*.018,py-p.vy*.018,1.2,0,TAU);c.fill();}}
      if(b.age<.25){G('white',b.x,b.y,60*scale*(1-b.age*3),1-b.age*3.4);}}
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
  }
  function drawDragon(t,dt){
    timers.dragon-=dt;
    if(!dragon&&timers.dragon<=0){var ltr=Math.random()<.5;dragon={x:ltr?-140:W+140,y:rnd(H*.12,H*.4),dir:ltr?1:-1,v:rnd(60,90),ph:rnd(0,TAU),s:clamp(Math.min(W,H)*.1,56,110)};}
    if(!dragon)return;
    dragon.x+=dragon.v*dragon.dir*dt;
    if((dragon.dir>0&&dragon.x>W+160)||(dragon.dir<0&&dragon.x<-160)){dragon=null;timers.dragon=rnd(25,50);return;}
    var y=dragon.y+Math.sin(t*.8+dragon.ph)*H*.03;
    c.save();c.translate(dragon.x,y);if(dragon.dir<0)c.scale(-1,1);
    c.globalAlpha=dark?.92:.95;F.dragon(c,0,0,dragon.s,t);c.restore();c.globalAlpha=1;
    // vệt sao phía sau
    if(Math.random()<.5)trail.push({x:dragon.x-dragon.dir*dragon.s*.5,y:y+dragon.s*.05,vx:rnd(-12,12),vy:rnd(8,26),life:0,max:rnd(.8,1.5),s:rnd(2,4)*scale,g:1});
  }
  function drawFairy(t,dt){
    timers.fairy-=dt;
    if(!fairy&&timers.fairy<=0){var ltr=Math.random()<.5;fairy={x:ltr?-40:W+40,y:rnd(H*.3,H*.8),dir:ltr?1:-1,ph:rnd(0,TAU),v:rnd(70,110),amp:rnd(H*.06,H*.14)};}
    if(!fairy)return;
    fairy.x+=fairy.v*fairy.dir*dt;var y0=fairy.y+Math.sin(t*1.3+fairy.ph)*fairy.amp;
    if((fairy.dir>0&&fairy.x>W+60)||(fairy.dir<0&&fairy.x<-60)){fairy=null;timers.fairy=rnd(14,28);return;}
    // cánh + thân sáng
    c.globalCompositeOperation='lighter';G('gold',fairy.x,y0,26*scale,dark?.85:.6);G(dark?'white':'gold',fairy.x,y0,10*scale,1);
    var fl=Math.sin(t*28)*.5+.5;c.fillStyle='rgba(200,230,255,.55)';
    c.beginPath();c.ellipse(fairy.x-3,y0-6*scale,10*scale,4*scale*(.4+fl),-.6,0,TAU);c.ellipse(fairy.x+3,y0-6*scale,10*scale,4*scale*(.4+fl),.6,0,TAU);c.fill();
    c.globalCompositeOperation='source-over';
    trail.push({x:fairy.x-fairy.dir*6,y:y0+2,vx:rnd(-10,10),vy:rnd(6,20),life:0,max:rnd(.9,1.6),s:rnd(1.6,3.4)*scale,g:0});
  }
  function drawTrail(t,dt){
    c.globalCompositeOperation='lighter';
    for(var i=trail.length-1;i>=0;i--){var p=trail[i];p.life+=dt;if(p.life>p.max){trail.splice(i,1);continue;}
      p.x+=p.vx*dt;p.y+=p.vy*dt;var a=1-p.life/p.max;
      c.fillStyle=p.g?'rgba(255,225,140,'+a+')':'rgba(255,240,190,'+a+')';
      F.star5(c,p.x,p.y,p.s*(1+a),p.s*.45);c.fill();}
    c.globalCompositeOperation='source-over';
  }
  var ptr={x:-99,y:-99,t:0};
  function onMove(e){var now=performance.now();if(now-ptr.t<34)return;ptr.t=now;var p=e.touches?e.touches[0]:e;if(!p)return;
    if(trail.length<160)trail.push({x:p.clientX+rnd(-4,4),y:p.clientY+rnd(-4,4),vx:rnd(-24,24),vy:rnd(-10,36),life:0,max:rnd(.6,1.1),s:rnd(2,4.5)*scale,g:Math.random()<.6?1:0});}
  addEventListener('pointermove',onMove,{passive:true});addEventListener('touchmove',onMove,{passive:true});

  /* ---------- vòng lặp ---------- */
  var hchk=0,onHome=true,last=0,acc=0,run=true,base=1/(matchMedia&&matchMedia('(pointer:coarse)').matches?30:40),minDt=base,T=0,cost=8,lvl=0;
  function frame(now){
    requestAnimationFrame(frame);
    if(!run||document.hidden||window.__LITE)return;
    /* chỉ chuyển động ở Trang chủ; các chức năng học giữ nền tĩnh để nhẹ máy (đặc biệt khi học Flashcard/Quiz lâu) */
    if(now-hchk>400){hchk=now;var hp=document.getElementById('panel-home');onHome=!hp||hp.classList.contains('active')||hp.offsetParent!==null;}
    if(!onHome)return;   /* chế độ nhẹ: giữ nền tĩnh, không vẽ lại */
    var dt=(now-last)/1000;if(dt<minDt)return;last=now;if(dt>.1)dt=.1;T+=dt;
    if(dark!==isDark()||W!==innerWidth||H!==innerHeight)resize();
    var t0=performance.now();
    c.setTransform(D,0,0,D,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
    c.clearRect(0,0,W,H);   /* xóa sạch khung trước, tránh vệt mờ chồng lên nhau */
    c.drawImage(st,0,0,W,H);
    if(lvl<2&&dark)drawAurora(T);
    drawSunMoon(T);drawStars(T);drawClouds(dt);
    if(lvl<2&&!dark)drawAurora(T);
    drawBirds(T,dt);drawShoot(T,dt);if(lvl<2)drawFireworks(T,dt);drawDragon(T,dt);
    drawLanterns(T,dt);drawFlies(T,dt);drawPetals(T,dt);drawFairy(T,dt);if(lvl<2)drawTrail(T,dt);
    /* tự giảm chất lượng nếu máy yếu: đo thời gian vẽ trung bình */
    cost=cost*.92+(performance.now()-t0)*.08;
    if(lvl<1&&cost>9){lvl=1;minDt=1/30;}
    else if(lvl<2&&cost>15){lvl=2;minDt=1/24;}
  }
  resize();c.setTransform(D,0,0,D,0,0);c.drawImage(st,0,0,W,H);
  root.classList.add('fb-on');
  addEventListener('resize',function(){resize()});
  /* quay lại tab / từ cache: dựng lại nền (sửa trường hợp canvas bị trình duyệt xóa hoặc hỏng khi thiếu bộ nhớ đồ họa) */
  function repair(){W=-1;resize();c.setTransform(D,0,0,D,0,0);c.drawImage(st,0,0,W,H);}
  document.addEventListener('visibilitychange',function(){if(!document.hidden)repair()});
  addEventListener('pageshow',function(e){if(e.persisted)repair()});
  if(window.MutationObserver)new MutationObserver(function(){resize()}).observe(root,{attributes:true,attributeFilter:['data-theme']});
  requestAnimationFrame(frame);
})();

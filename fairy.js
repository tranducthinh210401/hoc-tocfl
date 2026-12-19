/* FAIRY — bộ hình vẽ canvas chủ đề cổ tích (lâu đài, hoàng tử, công chúa, rồng, đèn trời…).
   Dùng chung cho banner, thẻ, thanh dọc/ngang và trợ lý Tilo. Chỉ vẽ trang trí, không có nhân vật có bản quyền. */
(function(){
'use strict';
var TAU=Math.PI*2;
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function spark(c,x,y,s){c.beginPath();c.moveTo(x,y-s);c.quadraticCurveTo(x,y,x+s,y);c.quadraticCurveTo(x,y,x,y+s);c.quadraticCurveTo(x,y,x-s,y);c.quadraticCurveTo(x,y,x,y-s);c.closePath();}
function star5(c,x,y,R,r){c.beginPath();for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,q=i%2?r:R;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}c.closePath();}
function mixc(a,b,t){return [Math.round(a[0]+(b[0]-a[0])*t),Math.round(a[1]+(b[1]-a[1])*t),Math.round(a[2]+(b[2]-a[2])*t)];}
function rgb(a,al){return al==null?'rgb('+a[0]+','+a[1]+','+a[2]+')':'rgba('+a[0]+','+a[1]+','+a[2]+','+al+')';}
var GOLD='#f4c96b',GOLD2='#c99a2e';

/* ---------- lâu đài: (x)=giữa, (b)=đáy, s=cỡ; roof=[r,g,b]; v=0/1/2 kiểu tháp ---------- */
function castle(c,x,b,s,roof,v,t,dk){
  roof=roof||[77,107,214];
  var wall=dk?'#4a4f88':'#f1f3ff',wall2=dk?'#383c70':'#d2d9f3',line=dk?'rgba(190,200,255,.38)':'rgba(70,84,150,.5)';
  var rA=rgb(roof),rB=rgb(mixc(roof,[70,120,235],.5)),rC=rgb(mixc(roof,[140,84,220],.5));
  c.lineWidth=1.2;c.strokeStyle=line;
  function tower(cx,tw,th,rh,dome,flag,rf){
    var g=c.createLinearGradient(cx-tw/2,0,cx+tw/2,0);g.addColorStop(0,wall);g.addColorStop(1,wall2);
    c.fillStyle=g;c.fillRect(cx-tw/2,b-th,tw,th);c.strokeRect(cx-tw/2,b-th,tw,th);
    c.fillStyle=wall;for(var k=0;k<3;k++)c.fillRect(cx-tw/2+k*tw/2.6,b-th-s*.025,tw/4,s*.03);
    /* gạch */
    c.strokeStyle=dk?'rgba(190,200,255,.12)':'rgba(70,84,150,.14)';c.lineWidth=.8;
    for(var r=1;r<6;r++){var yy=b-th+th*r/6;c.beginPath();c.moveTo(cx-tw/2,yy);c.lineTo(cx+tw/2,yy);c.stroke();}
    c.strokeStyle=line;c.lineWidth=1.2;
    c.fillStyle=rf;c.beginPath();
    if(dome){c.moveTo(cx-tw*.62,b-th);c.quadraticCurveTo(cx-tw*.62,b-th-rh*1.1,cx,b-th-rh*1.25);c.quadraticCurveTo(cx+tw*.62,b-th-rh*1.1,cx+tw*.62,b-th);}
    else{c.moveTo(cx-tw*.66,b-th);c.lineTo(cx,b-th-rh);c.lineTo(cx+tw*.66,b-th);}
    c.closePath();c.fill();c.stroke();
    c.fillStyle='rgba(255,255,255,.26)';c.beginPath();c.moveTo(cx-tw*.1,b-th-(dome?rh*1.05:rh*.85));c.lineTo(cx-tw*.5,b-th);c.lineTo(cx-tw*.2,b-th);c.closePath();c.fill();
    var gl=.65+.35*Math.sin(t*2+cx);c.fillStyle='rgba(255,214,110,'+gl+')';c.beginPath();c.ellipse(cx,b-th*.62,tw*.15,tw*.22,0,0,TAU);c.fill();
    if(flag){var fy=b-th-(dome?rh*1.25:rh),w1=Math.sin(t*3+cx)*s*.02;
      c.strokeStyle='#8a7a5a';c.lineWidth=1.2;c.beginPath();c.moveTo(cx,fy);c.lineTo(cx,fy-s*.17);c.stroke();
      c.fillStyle=GOLD;c.beginPath();c.moveTo(cx,fy-s*.17);c.quadraticCurveTo(cx+s*.07,fy-s*.19+w1,cx+s*.15,fy-s*.15+w1*1.4);c.quadraticCurveTo(cx+s*.07,fy-s*.14+w1,cx,fy-s*.1);c.closePath();c.fill();
      c.lineWidth=1.2;c.strokeStyle=line;}
  }
  var kw=s*.62,kh=s*.36,g2=c.createLinearGradient(x-kw/2,0,x+kw/2,0);g2.addColorStop(0,wall);g2.addColorStop(1,wall2);
  c.fillStyle=g2;c.fillRect(x-kw/2,b-kh,kw,kh);c.strokeRect(x-kw/2,b-kh,kw,kh);
  c.fillStyle=wall;for(var i=0;i<7;i++)c.fillRect(x-kw/2+i*kw/6.4,b-kh-s*.03,kw/14,s*.035);
  tower(x-kw*.5,s*.17,s*.58,s*.22,v===2,false,rB);tower(x+kw*.5,s*.17,s*.5,s*.2,v===2,false,rC);
  if(v===1){tower(x-kw*.82,s*.12,s*.38,s*.15,false,false,rC);tower(x+kw*.82,s*.12,s*.34,s*.14,false,false,rB);}
  tower(x,s*.2,s*.78,s*.27,v===2,true,rA);
  c.fillStyle=dk?'#2a2450':'#7a5a3a';c.beginPath();c.moveTo(x-s*.07,b);c.lineTo(x-s*.07,b-s*.1);c.arc(x,b-s*.1,s*.07,Math.PI,0);c.lineTo(x+s*.07,b);c.closePath();c.fill();c.stroke();
  c.fillStyle='rgba(255,214,110,.55)';c.beginPath();c.moveTo(x-s*.045,b);c.lineTo(x-s*.045,b-s*.1);c.arc(x,b-s*.1,s*.045,Math.PI,0);c.lineTo(x+s*.045,b);c.closePath();c.fill();
  for(i=-2;i<=2;i+=1){if(i===0)continue;var gl2=.6+.4*Math.sin(t*1.7+i);c.fillStyle='rgba(255,214,110,'+gl2+')';c.beginPath();c.ellipse(x+i*kw*.2,b-kh*.6,s*.025,s*.04,0,0,TAU);c.fill();}
}

/* ---------- hoàng tử: (x,b)=giữa bàn chân, s=chiều cao ---------- */
function prince(c,x,b,s,t){
  var k=s/100,sw=Math.sin(t*2)*2.2*k,bob=Math.sin(t*2.2+1)*.9*k,wv=Math.sin(t*2.6)*2*k;
  c.save();c.translate(x,b+bob);c.lineJoin='round';c.lineCap='round';
  c.lineWidth=Math.max(.8,k*.9);c.strokeStyle='rgba(40,50,110,.42)';
  /* áo choàng đỏ bay phía sau */
  c.fillStyle='#c93a4f';c.beginPath();c.moveTo(-7*k,-62*k);c.bezierCurveTo(-18*k+sw,-52*k,-26*k+sw*1.6,-30*k,-30*k+sw*2.2,-8*k);
  c.quadraticCurveTo(-18*k+sw,-3*k,-6*k,-12*k);c.lineTo(5*k,-58*k);c.closePath();c.fill();c.stroke();
  c.strokeStyle=GOLD;c.lineWidth=Math.max(1,k*1.2);c.beginPath();c.moveTo(-30*k+sw*2.2,-8*k);c.quadraticCurveTo(-18*k+sw,-3*k,-6*k,-12*k);c.stroke();
  c.strokeStyle='rgba(40,50,110,.42)';c.lineWidth=Math.max(.8,k*.9);
  /* chân + ủng */
  c.fillStyle='#34408a';c.fillRect(-7*k,-30*k,6*k,24*k);c.fillRect(1*k,-30*k,6*k,24*k);
  c.fillStyle='#6b4423';c.beginPath();c.ellipse(-4.5*k,-3.5*k,6.4*k,3.2*k,0,0,TAU);c.fill();c.stroke();c.beginPath();c.ellipse(4.5*k,-3.5*k,6.4*k,3.2*k,0,0,TAU);c.fill();c.stroke();
  /* áo chùng xanh hoàng gia + viền vàng + đai */
  var g=c.createLinearGradient(0,-62*k,0,-26*k);g.addColorStop(0,'#4a7be6');g.addColorStop(1,'#2f55b8');
  c.fillStyle=g;c.beginPath();c.moveTo(-9*k,-62*k);c.quadraticCurveTo(0,-59*k,9*k,-62*k);c.lineTo(11*k,-26*k);c.quadraticCurveTo(0,-22*k,-11*k,-26*k);c.closePath();c.fill();c.stroke();
  c.fillStyle=GOLD;c.fillRect(-10.4*k,-26.6*k,20.8*k,2.6*k);c.fillRect(-10*k,-40*k,20*k,3.2*k);
  c.fillStyle=GOLD2;c.fillRect(-2*k,-40.4*k,4*k,4*k);
  c.fillStyle='#fff';c.globalAlpha=.9;star5(c,0,-52*k,3.4*k,1.5*k);c.fill();c.globalAlpha=1;
  /* tay: trái buông, phải giơ kiếm */
  var hx=21*k,hy=-70*k+wv;
  c.strokeStyle='#3f6ad0';c.lineWidth=3.6*k;
  c.beginPath();c.moveTo(-9*k,-59*k);c.lineTo(-15*k,-44*k+wv*.3);c.stroke();
  c.beginPath();c.moveTo(9*k,-59*k);c.lineTo(hx,hy);c.stroke();
  c.fillStyle='#f7d9c2';c.beginPath();c.arc(-15.3*k,-43*k+wv*.3,2.5*k,0,TAU);c.fill();c.beginPath();c.arc(hx,hy,2.6*k,0,TAU);c.fill();
  /* kiếm */
  var tx=hx+3*k,ty=hy-30*k;
  c.strokeStyle='#e8eefc';c.lineWidth=Math.max(1.4,k*2.1);c.beginPath();c.moveTo(hx,hy-1*k);c.lineTo(tx,ty);c.stroke();
  c.strokeStyle=GOLD2;c.lineWidth=Math.max(1.4,k*2);c.beginPath();c.moveTo(hx-5*k,hy-4*k);c.lineTo(hx+6*k,hy-4*k);c.stroke();
  var gl=.4+.6*Math.abs(Math.sin(t*3));c.globalAlpha=gl;c.fillStyle='#fff';spark(c,tx,ty,3+gl*4*k);c.fill();c.globalAlpha=1;
  /* đầu */
  c.strokeStyle='rgba(40,50,110,.42)';c.lineWidth=Math.max(.8,k*.9);
  c.fillStyle='#f7d9c2';c.beginPath();c.arc(0,-74*k,11.5*k,0,TAU);c.fill();c.stroke();
  c.fillStyle='#6a4426';c.beginPath();c.moveTo(-12*k,-75*k);c.quadraticCurveTo(-12*k,-90*k,0,-89*k);c.quadraticCurveTo(12*k,-90*k,12*k,-75*k);c.quadraticCurveTo(9*k,-80*k,4*k,-79*k);c.quadraticCurveTo(-4*k,-83*k,-9*k,-77*k);c.closePath();c.fill();
  var bl=(t%4.6)>4.45?.15:1;c.fillStyle='#2b3354';
  c.beginPath();c.ellipse(-4.2*k,-73*k,1.4*k,2*k*bl,0,0,TAU);c.fill();c.beginPath();c.ellipse(4.2*k,-73*k,1.4*k,2*k*bl,0,0,TAU);c.fill();
  c.fillStyle='rgba(255,130,130,.4)';c.beginPath();c.arc(-7.4*k,-69.4*k,2.1*k,0,TAU);c.fill();c.beginPath();c.arc(7.4*k,-69.4*k,2.1*k,0,TAU);c.fill();
  c.strokeStyle='#b5503f';c.lineWidth=Math.max(.8,k*.9);c.beginPath();c.arc(0,-69.6*k,2.4*k,.15*Math.PI,.85*Math.PI);c.stroke();
  /* vương miện nhỏ */
  c.fillStyle=GOLD;c.strokeStyle='rgba(150,100,10,.6)';c.lineWidth=Math.max(.8,k*.8);c.beginPath();
  c.moveTo(-6*k,-86.5*k);c.lineTo(-6.6*k,-93*k);c.lineTo(-3*k,-90*k);c.lineTo(0,-95.5*k);c.lineTo(3*k,-90*k);c.lineTo(6.6*k,-93*k);c.lineTo(6*k,-86.5*k);c.closePath();c.fill();c.stroke();
  c.fillStyle='#5aa9ff';c.beginPath();c.arc(0,-88.2*k,1.3*k,0,TAU);c.fill();
  c.restore();
}

/* ---------- công chúa: váy tím/xanh hoàng gia (không còn chỉ hồng) ---------- */
function princess(c,x,b,s,t,pal){
  pal=pal||{d1:'#b79bff',d2:'#7d5ce0',top:'#9a7cf0',belt:'#ffd35e',hair:'#f4c062'};
  var k=s/100,sw=Math.sin(t*1.6)*1.8*k,bob=Math.sin(t*2.2)*.9*k,hair=pal.hair;
  c.save();c.translate(x,b+bob);c.lineJoin='round';c.lineCap='round';
  c.lineWidth=Math.max(.8,k*.9);c.strokeStyle='rgba(70,50,140,.4)';
  c.fillStyle='#ffd35e';c.beginPath();c.ellipse(-9*k,-2.5*k,5.2*k,2.6*k,0,0,TAU);c.fill();c.beginPath();c.ellipse(9*k,-2.5*k,5.2*k,2.6*k,0,0,TAU);c.fill();
  c.fillStyle=hair;c.beginPath();c.ellipse(0,-74*k,15.5*k,17*k,0,0,TAU);c.fill();
  c.beginPath();c.moveTo(-14*k,-72*k);c.bezierCurveTo(-21*k+sw,-58*k,-19*k+sw*1.4,-44*k,-14*k+sw*1.6,-36*k);c.lineTo(-6*k,-46*k);c.lineTo(-4*k,-70*k);c.closePath();c.fill();
  c.beginPath();c.moveTo(14*k,-72*k);c.bezierCurveTo(21*k+sw,-58*k,19*k+sw*1.4,-44*k,14*k+sw*1.6,-36*k);c.lineTo(6*k,-46*k);c.lineTo(4*k,-70*k);c.closePath();c.fill();
  var g=c.createLinearGradient(0,-52*k,0,-4*k);g.addColorStop(0,pal.d1);g.addColorStop(1,pal.d2);
  var hl=-31*k-sw,hr=31*k+sw,sc=5,i;
  c.fillStyle=g;c.beginPath();c.moveTo(-8*k,-50*k);c.bezierCurveTo(-12*k,-30*k,hl,-16*k,hl,-6*k);
  for(i=0;i<sc;i++){var x0=hl+i*(hr-hl)/sc,x1=hl+(i+1)*(hr-hl)/sc;c.quadraticCurveTo((x0+x1)/2,3*k,x1,-6*k);}
  c.bezierCurveTo(hr,-16*k,12*k,-30*k,8*k,-50*k);c.closePath();c.fill();c.stroke();
  c.fillStyle='rgba(255,255,255,.26)';c.beginPath();c.moveTo(-4*k,-48*k);c.bezierCurveTo(-8*k,-32*k,-20*k-sw,-20*k,-22*k-sw,-9*k);c.lineTo(-14*k-sw,-9*k);c.bezierCurveTo(-11*k,-24*k,-6*k,-36*k,-4*k,-48*k);c.closePath();c.fill();
  c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=Math.max(1,k*1.6);c.beginPath();c.moveTo(hl,-6*k);
  for(i=0;i<sc;i++){var xa=hl+i*(hr-hl)/sc,xb=hl+(i+1)*(hr-hl)/sc;c.quadraticCurveTo((xa+xb)/2,3*k,xb,-6*k);}c.stroke();
  c.strokeStyle='rgba(70,50,140,.4)';c.lineWidth=Math.max(.8,k*.9);
  for(i=0;i<4;i++){c.fillStyle='rgba(255,255,255,'+(.5+.4*Math.sin(t*2.4+i*1.7))+')';spark(c,(-17+i*11)*k+sw*.3,(-24+(i%2)*9)*k,1.7*k+.3);c.fill();}
  c.fillStyle=pal.top;c.beginPath();c.moveTo(-8*k,-50*k);c.lineTo(-7*k,-62*k);c.quadraticCurveTo(0,-59*k,7*k,-62*k);c.lineTo(8*k,-50*k);c.closePath();c.fill();c.stroke();
  c.fillStyle=pal.belt;c.fillRect(-8.4*k,-52.5*k,16.8*k,3.6*k);
  var wv=Math.sin(t*3)*2*k,hx=23*k,hy=-70*k+wv;
  c.strokeStyle='#f7d9c2';c.lineWidth=3.3*k;
  c.beginPath();c.moveTo(-11*k,-59*k);c.lineTo(-18*k,-46*k+wv*.4);c.stroke();
  c.beginPath();c.moveTo(11*k,-59*k);c.lineTo(hx,hy);c.stroke();
  c.fillStyle='#f7d9c2';c.beginPath();c.arc(-18*k,-45.5*k+wv*.4,2.4*k,0,TAU);c.fill();c.beginPath();c.arc(hx,hy,2.4*k,0,TAU);c.fill();
  c.fillStyle=pal.top;c.strokeStyle='rgba(70,50,140,.3)';c.lineWidth=Math.max(.8,k*.8);
  c.beginPath();c.arc(-10.5*k,-61*k,5*k,0,TAU);c.fill();c.stroke();c.beginPath();c.arc(10.5*k,-61*k,5*k,0,TAU);c.fill();c.stroke();
  var tx=hx+9*k,ty=hy-17*k;
  c.strokeStyle='#fff';c.lineWidth=Math.max(1.2,k*1.8);c.beginPath();c.moveTo(hx-2*k,hy+3*k);c.lineTo(tx,ty);c.stroke();
  c.fillStyle=GOLD;c.strokeStyle=GOLD2;c.lineWidth=Math.max(.8,k*.8);star5(c,tx,ty,5.4*k,2.3*k);c.fill();c.stroke();
  for(i=0;i<4;i++){var a=t*2+i*1.57,r2=(8+2*Math.sin(t*3+i))*k,al=.35+.55*Math.abs(Math.sin(t*3+i));c.globalAlpha=al;c.fillStyle=i%2?'#bda8ff':'#ffe08a';spark(c,tx+Math.cos(a)*r2,ty+Math.sin(a)*r2*.8,(1.6+al*2)*k+.4);c.fill();}c.globalAlpha=1;
  c.strokeStyle='rgba(70,50,140,.4)';c.lineWidth=Math.max(.8,k*.9);
  c.fillStyle='#ffe6d6';c.beginPath();c.arc(0,-74*k,12*k,0,TAU);c.fill();c.stroke();
  c.fillStyle=hair;c.beginPath();c.moveTo(-12*k,-76*k);c.quadraticCurveTo(-8*k,-90*k,0,-87*k);c.quadraticCurveTo(8*k,-90*k,12*k,-76*k);c.quadraticCurveTo(6*k,-80*k,0,-77*k);c.quadraticCurveTo(-6*k,-80*k,-12*k,-76*k);c.closePath();c.fill();
  var bl=(t%4.3)>4.15?.15:1;c.fillStyle='#3a3050';
  c.beginPath();c.ellipse(-4.4*k,-72*k,1.5*k,2.1*k*bl,0,0,TAU);c.fill();c.beginPath();c.ellipse(4.4*k,-72*k,1.5*k,2.1*k*bl,0,0,TAU);c.fill();
  c.fillStyle='rgba(255,130,150,.42)';c.beginPath();c.arc(-7.6*k,-68.4*k,2.3*k,0,TAU);c.fill();c.beginPath();c.arc(7.6*k,-68.4*k,2.3*k,0,TAU);c.fill();
  c.strokeStyle='#c4506f';c.lineWidth=Math.max(.8,k*.9);c.beginPath();c.arc(0,-68.4*k,2.3*k,.15*Math.PI,.85*Math.PI);c.stroke();
  c.fillStyle=GOLD;c.strokeStyle='rgba(150,100,10,.6)';c.lineWidth=Math.max(.8,k*.8);c.beginPath();
  c.moveTo(-6*k,-86.5*k);c.lineTo(-7*k,-93.5*k);c.lineTo(-3*k,-90.5*k);c.lineTo(0,-96*k);c.lineTo(3*k,-90.5*k);c.lineTo(7*k,-93.5*k);c.lineTo(6*k,-86.5*k);c.closePath();c.fill();c.stroke();
  c.fillStyle='#8f6bff';c.beginPath();c.arc(0,-88.4*k,1.3*k,0,TAU);c.fill();
  c.restore();
}

/* ---------- rồng nhỏ thân thiện: (x,y)=tâm thân, s=chiều dài thân; hướng sang phải ---------- */
function dragon(c,x,y,s,t,col){
  col=col||{b:'#59cfa0',d:'#33a37a',belly:'#fff0c4',wing:'#8f7cf0'};
  var fl=Math.sin(t*5),ln='rgba(20,80,70,.4)';
  c.save();c.translate(x,y+Math.sin(t*2)*s*.04);c.lineJoin='round';c.lineCap='round';c.lineWidth=Math.max(.8,s*.018);c.strokeStyle=ln;
  /* đuôi uốn lượn */
  var tw=Math.sin(t*3)*s*.09;
  c.strokeStyle=col.d;c.lineWidth=s*.2;c.beginPath();c.moveTo(-s*.5,s*.02);c.bezierCurveTo(-s*.9,s*.06+tw,-s*1.1,-s*.18-tw,-s*1.4,-s*.06+tw*.6);c.stroke();
  c.strokeStyle=col.b;c.lineWidth=s*.13;c.beginPath();c.moveTo(-s*.5,s*.02);c.bezierCurveTo(-s*.9,s*.06+tw,-s*1.1,-s*.18-tw,-s*1.4,-s*.06+tw*.6);c.stroke();
  c.fillStyle='#ffd35e';c.beginPath();c.moveTo(-s*1.4,-s*.06+tw*.6);c.lineTo(-s*1.56,-s*.2+tw*.6);c.lineTo(-s*1.5,-s*.02+tw*.6);c.lineTo(-s*1.58,s*.1+tw*.6);c.closePath();c.fill();
  c.strokeStyle=ln;c.lineWidth=Math.max(.8,s*.018);
  /* cánh sau */
  function wing(sx,al,ang){c.save();c.translate(-s*.08,-s*.26);c.rotate(ang);c.globalAlpha=al;c.fillStyle=col.wing;c.beginPath();c.moveTo(0,0);
    c.quadraticCurveTo(-s*.1,-s*.5,-s*.5,-s*.62);c.quadraticCurveTo(-s*.42,-s*.42,-s*.52,-s*.26);c.quadraticCurveTo(-s*.36,-s*.28,-s*.34,-s*.08);c.quadraticCurveTo(-s*.2,-s*.14,0,0);c.closePath();c.fill();c.stroke();c.globalAlpha=1;c.restore();}
  wing(1,.7,-.1-fl*.55);
  /* thân + bụng + chân */
  var g=c.createLinearGradient(0,-s*.4,0,s*.4);g.addColorStop(0,col.b);g.addColorStop(1,col.d);
  c.fillStyle=col.d;c.beginPath();c.ellipse(-s*.22,s*.34,s*.1,s*.13,.3,0,TAU);c.fill();c.stroke();
  c.fillStyle=g;c.beginPath();c.ellipse(0,0,s*.62,s*.38,0,0,TAU);c.fill();c.stroke();
  c.fillStyle=col.belly;c.beginPath();c.ellipse(s*.06,s*.1,s*.46,s*.24,0,0,TAU);c.fill();
  c.strokeStyle='rgba(20,80,70,.18)';c.lineWidth=1;for(var i=-2;i<=2;i++){c.beginPath();c.moveTo(s*(.06+i*.16)-s*.05,s*.0);c.quadraticCurveTo(s*(.06+i*.16),s*.14,s*(.06+i*.16)-s*.05,s*.3);c.stroke();}
  c.strokeStyle=ln;c.lineWidth=Math.max(.8,s*.018);
  c.fillStyle=col.b;c.beginPath();c.ellipse(s*.26,s*.36,s*.1,s*.13,-.2,0,TAU);c.fill();c.stroke();
  /* gai lưng */
  c.fillStyle='#ffd35e';for(i=0;i<5;i++){var sx=-s*.4+i*s*.17,sy=-s*.34+Math.abs(i-2)*s*.03;c.beginPath();c.moveTo(sx-s*.05,sy+s*.02);c.lineTo(sx,sy-s*.1);c.lineTo(sx+s*.05,sy+s*.02);c.closePath();c.fill();}
  /* cổ + đầu */
  c.strokeStyle=col.b;c.lineWidth=s*.24;c.beginPath();c.moveTo(s*.42,-s*.1);c.quadraticCurveTo(s*.62,-s*.2,s*.7,-s*.34);c.stroke();
  c.strokeStyle=ln;c.lineWidth=Math.max(.8,s*.018);
  var hx=s*.74,hy=-s*.4+Math.sin(t*2.4)*s*.02;
  c.fillStyle=col.b;c.beginPath();c.arc(hx,hy,s*.27,0,TAU);c.fill();c.stroke();
  c.beginPath();c.ellipse(hx+s*.25,hy+s*.06,s*.2,s*.15,.1,0,TAU);c.fill();c.stroke();
  c.fillStyle=col.belly;c.beginPath();c.ellipse(hx+s*.27,hy+s*.12,s*.15,s*.08,.1,0,TAU);c.fill();
  c.fillStyle='#ffd35e';c.beginPath();c.moveTo(hx-s*.14,hy-s*.2);c.lineTo(hx-s*.2,hy-s*.42);c.lineTo(hx-s*.02,hy-s*.26);c.closePath();c.fill();c.stroke();
  c.beginPath();c.moveTo(hx+s*.04,hy-s*.25);c.lineTo(hx+s*.04,hy-s*.47);c.lineTo(hx+s*.16,hy-s*.22);c.closePath();c.fill();c.stroke();
  c.fillStyle='#fff';c.beginPath();c.arc(hx+s*.1,hy-s*.05,s*.075,0,TAU);c.fill();c.stroke();
  var bl=(t%3.8)>3.65?.2:1;c.fillStyle='#2b2f4a';c.beginPath();c.ellipse(hx+s*.12,hy-s*.04,s*.036,s*.05*bl,0,0,TAU);c.fill();
  c.fillStyle='rgba(255,130,150,.45)';c.beginPath();c.arc(hx+s*.05,hy+s*.1,s*.05,0,TAU);c.fill();
  c.strokeStyle='#2b6a58';c.lineWidth=Math.max(1,s*.02);c.beginPath();c.arc(hx+s*.32,hy+s*.1,s*.06,.1*Math.PI,.9*Math.PI);c.stroke();
  c.fillStyle='#2b6a58';c.beginPath();c.arc(hx+s*.4,hy+s*.02,s*.02,0,TAU);c.fill();
  /* cánh trước */
  wing(1,.95,.05-fl*.6);
  /* hơi ấm lấp lánh từ mũi */
  c.globalCompositeOperation='lighter';
  for(i=0;i<4;i++){var p=((t*.9+i*.25)%1);c.globalAlpha=(1-p)*.8;c.fillStyle=i%2?'#ffcf70':'#ff9a5a';spark(c,hx+s*.46+p*s*.5,hy-s*.02-p*s*.16+Math.sin(p*9+i)*s*.02,s*(.03+.04*(1-p)));c.fill();}
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
  c.restore();
}

/* ---------- đèn trời (thay bóng bay): (x,y)=tâm, s=bán kính ---------- */
function lantern(c,x,y,s,t,ph){
  var fl=.75+.25*Math.sin(t*7+ph),sway=Math.sin(t*1.3+ph)*s*.08;
  c.save();c.translate(x+sway,y);
  var gl=c.createRadialGradient(0,0,s*.2,0,0,s*2.4);gl.addColorStop(0,'rgba(255,200,100,'+(.5*fl)+')');gl.addColorStop(1,'rgba(255,200,100,0)');
  c.fillStyle=gl;c.fillRect(-s*2.4,-s*2.4,s*4.8,s*4.8);
  var g=c.createLinearGradient(0,-s,0,s);g.addColorStop(0,'#ffe9a8');g.addColorStop(1,'#ff9f4d');
  c.fillStyle=g;c.strokeStyle='rgba(160,80,20,.5)';c.lineWidth=Math.max(.8,s*.06);
  c.beginPath();c.moveTo(-s*.62,s*.8);c.quadraticCurveTo(-s*.95,-s*.1,-s*.5,-s*.85);c.quadraticCurveTo(0,-s*1.15,s*.5,-s*.85);c.quadraticCurveTo(s*.95,-s*.1,s*.62,s*.8);c.closePath();c.fill();c.stroke();
  c.strokeStyle='rgba(160,80,20,.3)';c.beginPath();c.moveTo(0,-s*1.0);c.lineTo(0,s*.8);c.moveTo(-s*.36,-s*.9);c.quadraticCurveTo(-s*.5,0,-s*.36,s*.8);c.moveTo(s*.36,-s*.9);c.quadraticCurveTo(s*.5,0,s*.36,s*.8);c.stroke();
  c.fillStyle='#fff6d0';c.globalAlpha=fl;c.beginPath();c.ellipse(0,s*.45,s*.18,s*.28,0,0,TAU);c.fill();c.globalAlpha=1;
  c.restore();
}

/* ---------- cây thông, núi, trăng ---------- */
function pine(c,x,b,h,col){c.fillStyle=col;c.beginPath();c.moveTo(x,b-h);c.lineTo(x-h*.28,b-h*.55);c.lineTo(x-h*.14,b-h*.55);c.lineTo(x-h*.36,b-h*.2);c.lineTo(x-h*.12,b-h*.2);c.lineTo(x-h*.12,b);c.lineTo(x+h*.12,b);c.lineTo(x+h*.12,b-h*.2);c.lineTo(x+h*.36,b-h*.2);c.lineTo(x+h*.14,b-h*.55);c.lineTo(x+h*.28,b-h*.55);c.closePath();c.fill();}
function moon(c,x,y,r,dk){
  var gl=c.createRadialGradient(x,y,r*.5,x,y,r*3);gl.addColorStop(0,dk?'rgba(255,240,200,.35)':'rgba(255,240,200,.45)');gl.addColorStop(1,'rgba(255,240,200,0)');c.fillStyle=gl;c.fillRect(x-r*3,y-r*3,r*6,r*6);
  c.fillStyle=dk?'#fff3c8':'#fff6d6';c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  c.fillStyle=dk?'rgba(220,200,150,.5)':'rgba(230,210,160,.45)';c.beginPath();c.arc(x-r*.3,y-r*.2,r*.18,0,TAU);c.arc(x+r*.25,y+r*.25,r*.12,0,TAU);c.fill();
}
function cloud(c,x,y,s,al){c.globalAlpha=al;c.beginPath();c.arc(x,y,s*.5,0,TAU);c.arc(x+s*.5,y-s*.18,s*.6,0,TAU);c.arc(x+s*1.05,y,s*.48,0,TAU);c.rect(x,y,s*1.05,s*.48);c.fill();c.globalAlpha=1;}

/* ---------- vương miện nhỏ (dùng làm huy hiệu) ---------- */
function crown(c,x,y,s){c.fillStyle=GOLD;c.strokeStyle='rgba(150,100,10,.6)';c.lineWidth=Math.max(.8,s*.06);c.beginPath();
  c.moveTo(x-s*.5,y);c.lineTo(x-s*.56,y-s*.55);c.lineTo(x-s*.25,y-s*.3);c.lineTo(x,y-s*.7);c.lineTo(x+s*.25,y-s*.3);c.lineTo(x+s*.56,y-s*.55);c.lineTo(x+s*.5,y);c.closePath();c.fill();c.stroke();
  c.fillStyle='#5aa9ff';c.beginPath();c.arc(x,y-s*.14,s*.07,0,TAU);c.fill();}


/* ---------- đầu nhân vật (cho thẻ & thanh phản hồi): kind 0 hoàng tử · 1 công chúa · 2 rồng nhỏ ---------- */
function head(c,x,y,r,t,mood,kind,wave){
  var ln='rgba(40,50,110,.42)',skin=kind===2?'#59cfa0':'#f7d9c2',ok=mood!=='bad';
  c.save();c.translate(x,y);c.lineJoin='round';c.lineCap='round';c.lineWidth=Math.max(1,r*.05);c.strokeStyle=ln;
  function E(px,py,rx,ry,f){c.fillStyle=f;c.beginPath();c.ellipse(px,py,rx,ry,0,0,TAU);c.fill();c.stroke();}
  /* tóc sau / tai rồng */
  if(kind===1){c.fillStyle='#f4c062';c.beginPath();c.ellipse(0,r*.15,r*1.12,r*1.15,0,0,TAU);c.fill();c.stroke();}
  if(kind===2){E(-r*.95,-r*.2,r*.3,r*.45,'#33a37a');E(r*.95,-r*.2,r*.3,r*.45,'#33a37a');}
  /* tay: giơ lên khi đúng, ôm má khi sai */
  var up=Math.sin(t*7)*r*.16*(wave===false?0:1);
  c.fillStyle=skin;
  if(ok){E(-r*1.18,-r*.5+up,r*.28,r*.32,skin);E(r*1.18,-r*.5-up,r*.28,r*.32,skin);}
  else{E(-r*1.0,r*.45,r*.28,r*.32,skin);E(r*1.0,r*.45,r*.28,r*.32,skin);}
  E(0,0,r,r*.96,skin);
  /* tóc / sừng */
  if(kind===0){c.fillStyle='#6a4426';c.beginPath();c.moveTo(-r*1.0,-r*.1);c.quadraticCurveTo(-r*1.05,-r*1.05,0,-r*1.0);c.quadraticCurveTo(r*1.05,-r*1.05,r*1.0,-r*.1);c.quadraticCurveTo(r*.8,-r*.5,r*.35,-r*.42);c.quadraticCurveTo(-r*.3,-r*.62,-r*.74,-r*.3);c.closePath();c.fill();c.stroke();}
  if(kind===1){c.fillStyle='#f4c062';c.beginPath();c.moveTo(-r*1.0,-r*.1);c.quadraticCurveTo(-r*.8,-r*1.1,0,-r*1.0);c.quadraticCurveTo(r*.8,-r*1.1,r*1.0,-r*.1);c.quadraticCurveTo(r*.5,-r*.5,0,-r*.4);c.quadraticCurveTo(-r*.5,-r*.5,-r*1.0,-r*.1);c.closePath();c.fill();c.stroke();}
  if(kind===2){c.fillStyle='#ffd35e';c.beginPath();c.moveTo(-r*.55,-r*.8);c.lineTo(-r*.7,-r*1.35);c.lineTo(-r*.15,-r*.95);c.closePath();c.fill();c.stroke();c.beginPath();c.moveTo(r*.55,-r*.8);c.lineTo(r*.7,-r*1.35);c.lineTo(r*.15,-r*.95);c.closePath();c.fill();c.stroke();
    E(0,r*.34,r*.52,r*.34,'#fff0c4');c.fillStyle='#2b6a58';c.beginPath();c.arc(-r*.16,r*.26,r*.05,0,TAU);c.arc(r*.16,r*.26,r*.05,0,TAU);c.fill();}
  else{crown(c,0,-r*.86,r*.9);}
  /* mắt + miệng */
  c.strokeStyle='#2b3354';c.fillStyle='#2b3354';
  if(ok){c.lineWidth=Math.max(1.4,r*.08);c.beginPath();c.arc(-r*.4,-r*.06,r*.13,Math.PI*1.1,Math.PI*1.9);c.stroke();c.beginPath();c.arc(r*.4,-r*.06,r*.13,Math.PI*1.1,Math.PI*1.9);c.stroke();
    c.strokeStyle='#b5503f';c.lineWidth=Math.max(1.2,r*.07);c.beginPath();c.moveTo(-r*.25,r*.48);c.quadraticCurveTo(0,r*.78,r*.25,r*.48);c.stroke();}
  else{c.beginPath();c.ellipse(-r*.4,-r*.08,r*.09,r*.12,0,0,TAU);c.fill();c.beginPath();c.ellipse(r*.4,-r*.08,r*.09,r*.12,0,0,TAU);c.fill();
    c.lineWidth=Math.max(1.2,r*.06);c.beginPath();c.moveTo(-r*.6,-r*.34);c.lineTo(-r*.24,-r*.24);c.moveTo(r*.6,-r*.34);c.lineTo(r*.24,-r*.24);c.stroke();
    c.strokeStyle='#b5503f';c.beginPath();c.moveTo(-r*.2,r*.6);c.quadraticCurveTo(0,r*.42,r*.2,r*.6);c.stroke();
    var ty=((t*1.4)%1);c.fillStyle='rgba(120,200,255,'+(1-ty)+')';c.beginPath();c.ellipse(-r*.46,r*.04+ty*r*.8,r*.06,r*.1,0,0,TAU);c.fill();}
  c.fillStyle='rgba(255,130,150,.45)';c.beginPath();c.arc(-r*.66,r*.22,r*.13,0,TAU);c.fill();c.beginPath();c.arc(r*.66,r*.22,r*.13,0,TAU);c.fill();
  c.restore();
}
/* thân + đầu (thẻ): đầu ở (0,0), thân hướng xuống như chú gấu cũ; có xoay (rot) để ló ra từ mép thẻ */
function bust(c,x,y,r,t,rot,wave,kind){
  c.save();c.translate(x,y);c.rotate(rot||0);c.lineJoin='round';c.lineCap='round';c.lineWidth=Math.max(1,r*.05);c.strokeStyle='rgba(40,50,110,.42)';
  var col=kind===0?['#4a7be6','#2f55b8']:kind===1?['#9a7cf0','#7d5ce0']:['#59cfa0','#33a37a'];
  var g=c.createLinearGradient(0,r*.9,0,r*2.8);g.addColorStop(0,col[0]);g.addColorStop(1,col[1]);
  c.fillStyle=g;c.beginPath();c.moveTo(-r*.8,r*1.0);c.quadraticCurveTo(0,r*.8,r*.8,r*1.0);c.lineTo(r*1.05,r*2.7);c.lineTo(-r*1.05,r*2.7);c.closePath();c.fill();c.stroke();
  if(kind===2){c.fillStyle='#fff0c4';c.beginPath();c.ellipse(0,r*1.85,r*.55,r*.75,0,0,TAU);c.fill();}
  else{c.fillStyle=GOLD;c.fillRect(-r*1.0,r*2.0,r*2.0,r*.2);c.fillStyle='#fff';star5(c,0,r*1.45,r*.28,r*.12);c.fill();}
  var sw=Math.sin(t*4)*(wave===false?0:1),skin=kind===2?'#59cfa0':'#f7d9c2';
  c.strokeStyle=col[0];c.lineWidth=r*.45;c.beginPath();c.moveTo(-r*.8,r*1.2);c.lineTo(-r*1.05,r*2.1);c.stroke();
  c.beginPath();c.moveTo(r*.8,r*1.2);c.lineTo(r*1.3,r*.35-sw*r*.25);c.stroke();
  c.fillStyle=skin;c.strokeStyle='rgba(40,50,110,.42)';c.lineWidth=Math.max(1,r*.05);c.beginPath();c.arc(-r*1.07,r*2.18,r*.24,0,TAU);c.fill();c.stroke();c.beginPath();c.arc(r*1.32,r*.28-sw*r*.25,r*.25,0,TAU);c.fill();c.stroke();
  head(c,0,0,r*.95,t,'ok',kind,false);
  c.restore();
}

window.Fairy={head:head,bust:bust,castle:castle,prince:prince,princess:princess,dragon:dragon,lantern:lantern,pine:pine,moon:moon,cloud:cloud,crown:crown,
  spark:spark,star5:star5,rr:rr,mix:mixc,rgb:rgb,GOLD:GOLD,GOLD2:GOLD2};
})();

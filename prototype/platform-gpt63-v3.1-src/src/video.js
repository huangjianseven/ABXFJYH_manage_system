// 模拟监控画面（canvas 程序化绘制，原型演示用，接入后替换为视频平台实时流）
// 每类摄像机对应真实场地视角：出入口、走廊、主控室、高压室、主变区、储能舱内外、泵房、电缆夹层、周界围栏、库房、屋顶
import {mulberry32} from './data.js';
import {pad} from './ui.js';
const tiles=new Set();let raf=0,last=0;
function loop(t){raf=requestAnimationFrame(loop);if(t-last<90)return;last=t;tiles.forEach(v=>{if(!v.cv.isConnected){tiles.delete(v);return}if(!v.paused)draw(v,t/1000)});if(!tiles.size){cancelAnimationFrame(raf);raf=0}}
export function stopAll(){tiles.clear();cancelAnimationFrame(raf);raf=0}
export function detachVideo(cv){tiles.forEach(v=>{if(v.cv===cv)tiles.delete(v)})}
const KINDS=['gate','corridor','control','switch','trans','fence','pump','cable','essout','essin','ware','roof','pgate'];
export function attachVideo(cv,cam){detachVideo(cv);const r=mulberry32(cam.seed||7);const kind=cam.kind||KINDS[(cam.seed||7)%KINDS.length];
  const v={cv,cam,kind,r,seed:cam.seed||7,paused:false,j:{vx:.5+(r()-.5)*.16,vy:.42+(r()-.5)*.08,a:r(),b:r(),c:r()},t0:r()*40};tiles.add(v);draw(v,performance.now()/1000);if(!raf)raf=requestAnimationFrame(loop);return v}
export const pauseVideo=(cv,p)=>{tiles.forEach(v=>{if(v.cv===cv)v.paused=p})};
/* ---------- 工具 ---------- */
const L=(a,b,k)=>a+(b-a)*k;
const rgb=(r,g,b,a=1)=>`rgba(${r|0},${g|0},${b|0},${a})`;
const poly=(g,pts,fill)=>{g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.closePath();if(fill){g.fillStyle=fill;g.fill()}};
const lg=(g,x0,y0,x1,y1,stops)=>{const gr=g.createLinearGradient(x0,y0,x1,y1);stops.forEach(([o,c])=>gr.addColorStop(o,c));return gr};
let NOISE=null;function noise(){if(NOISE)return NOISE;const c=document.createElement('canvas');c.width=c.height=160;const g=c.getContext('2d');const id=g.createImageData(160,160);
  for(let i=0;i<id.data.length;i+=4){const n=Math.random()*255;id.data[i]=id.data[i+1]=id.data[i+2]=n;id.data[i+3]=Math.random()*60}g.putImageData(id,0,0);return NOISE=c}
/** 透视盒子（走廊 / 室内）：返回深度 d∈[0,1] 处的截面 */
function room(W,H,vx,vy,bw,bh){const bx0=vx-bw/2,bx1=vx+bw/2,by0=vy-bh*.42,by1=vy+bh*.58;
  const at=d=>({x0:L(0,bx0,d),x1:L(W,bx1,d),y0:L(0,by0,d),y1:L(H,by1,d)});return{bx0,bx1,by0,by1,at}}
const dz=z=>z/(z+1.4);// 深度非线性
function sky(g,W,H,hz,tone=0){g.fillStyle=lg(g,0,0,0,hz,[[0,rgb(118+tone,160+tone,205)],[.7,rgb(170,196,222)],[1,rgb(205,214,220)]]);g.fillRect(0,0,W,hz+1);
  g.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<4;i++){const x=(i*.31+.1)*W,y=hz*(.2+i%2*.18);g.beginPath();g.ellipse(x,y,W*.09,hz*.06,0,0,7);g.fill();g.beginPath();g.ellipse(x+W*.05,y+hz*.02,W*.07,hz*.05,0,0,7);g.fill()}}
function hills(g,W,H,hz,r){g.fillStyle=rgb(104,124,118);g.beginPath();g.moveTo(0,hz);for(let x=0;x<=W;x+=W/24)g.lineTo(x,hz-H*(.03+.04*Math.abs(Math.sin(x/W*5+r*6))));g.lineTo(W,hz);g.fill()}
function trees(g,W,H,y,n,r,sc=1){for(let i=0;i<n;i++){const x=(i+r()*0.8)/n*W,h=H*(.08+r()*.06)*sc,w=h*.75;g.fillStyle=rgb(58+r()*20,92+r()*25,58+r()*15);g.beginPath();g.ellipse(x,y-h*.55,w*.5,h*.55,0,0,7);g.fill();
  g.fillStyle=rgb(46+r()*15,78+r()*15,48);g.beginPath();g.ellipse(x-w*.15,y-h*.45,w*.3,h*.35,0,0,7);g.fill();g.fillStyle=rgb(70,55,40);g.fillRect(x-1.5,y-h*.12,3,h*.14)}}
function ground(g,W,H,hz,c1,c2,grain=0){g.fillStyle=lg(g,0,hz,0,H,[[0,c1],[1,c2]]);g.fillRect(0,hz,W,H-hz);if(grain){const r=mulberry32(grain);for(let i=0;i<W*H/90;i++){const y=hz+Math.pow(r(),.7)*(H-hz);g.fillStyle=rgb(80+r()*90,80+r()*85,78+r()*80,.25);g.fillRect(r()*W,y,1+ (y-hz)/(H-hz)*2,1)}}}
function lightPanel(g,cx,cy,w,h){g.fillStyle='rgba(255,252,240,.95)';g.fillRect(cx-w/2,cy-h/2,w,h);g.fillStyle='rgba(255,250,230,.12)';g.fillRect(cx-w,cy-h*1.5,w*2,h*3)}
function person(g,x,y,s,col='#2a2e36',shirt='#3a5a8a'){const h=s;g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(x,y,h*.16,h*.04,0,0,7);g.fill();
  g.fillStyle=col;g.fillRect(x-h*.07,y-h*.46,h*.06,h*.46);g.fillRect(x+h*.01,y-h*.46,h*.06,h*.46);g.fillStyle=shirt;g.fillRect(x-h*.11,y-h*.82,h*.22,h*.4);
  g.fillStyle='#d9b08c';g.beginPath();g.arc(x,y-h*.9,h*.08,0,7);g.fill();g.fillStyle='#1b1b1b';g.beginPath();g.arc(x,y-h*.93,h*.08,Math.PI,0);g.fill()}
function car(g,x,y,w,col){const h=w*.42;g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(x,y,w*.55,h*.12,0,0,7);g.fill();g.fillStyle=col;g.beginPath();g.roundRect(x-w/2,y-h*.62,w,h*.5,w*.05);g.fill();
  g.fillStyle=col;g.beginPath();g.roundRect(x-w*.32,y-h,w*.64,h*.45,w*.06);g.fill();g.fillStyle='rgba(30,45,60,.85)';g.fillRect(x-w*.27,y-h*.93,w*.54,h*.3);
  g.fillStyle='#ffe7a8';g.fillRect(x-w*.44,y-h*.42,w*.12,h*.08);g.fillRect(x+w*.32,y-h*.42,w*.12,h*.08);g.fillStyle='#f0f0f0';g.fillRect(x-w*.1,y-h*.3,w*.2,h*.1);g.fillStyle='#111';g.fillRect(x-w*.42,y-h*.15,w*.16,h*.16);g.fillRect(x+w*.26,y-h*.15,w*.16,h*.16)}
/* ---------- 静态背景（按画面尺寸缓存） ---------- */
const BG={
gate(g,W,H,v){const r=mulberry32(v.seed),hz=H*.42;sky(g,W,H,hz);hills(g,W,H,hz,r());
  g.fillStyle=rgb(205,200,190);g.fillRect(W*.55,hz-H*.2,W*.35,H*.2);g.fillStyle=rgb(150,160,170);for(let i=0;i<8;i++)g.fillRect(W*.57+i*W*.042,hz-H*.16,W*.026,H*.05),g.fillRect(W*.57+i*W*.042,hz-H*.09,W*.026,H*.05);
  g.fillStyle=rgb(170,60,50);g.fillRect(W*.55,hz-H*.22,W*.35,H*.02);trees(g,W,H,hz,9,r,.9);
  ground(g,W,H,hz,rgb(130,136,128),rgb(96,102,96),v.seed);
  poly(g,[[W*.47,hz],[W*.53,hz],[W*.98,H],[W*.02,H]],lg(g,0,hz,0,H,[[0,rgb(120,122,124)],[1,rgb(78,80,84)]]));
  g.strokeStyle='rgba(240,240,230,.85)';g.lineWidth=2;g.setLineDash([H*.04,H*.04]);g.beginPath();g.moveTo(W*.5,hz);g.lineTo(W*.5,H);g.stroke();g.setLineDash([]);
  g.strokeStyle='rgba(240,220,90,.9)';g.lineWidth=3;g.beginPath();g.moveTo(W*.2,H*.78);g.lineTo(W*.8,H*.78);g.stroke();
  // 岗亭
  g.fillStyle=rgb(225,225,220);g.fillRect(W*.08,hz-H*.02,W*.16,H*.3);g.fillStyle=rgb(70,100,130);g.fillRect(W*.1,hz+H*.03,W*.12,H*.1);g.fillStyle=rgb(60,70,85);g.fillRect(W*.06,hz-H*.05,W*.2,H*.035);
  // 电动伸缩门轨道
  g.fillStyle=rgb(160,165,170);for(let i=0;i<10;i++){g.fillRect(W*(.62+i*.034),hz+H*.12,W*.006,H*.12)}g.fillRect(W*.62,hz+H*.12,W*.34,H*.012);g.fillRect(W*.62,hz+H*.23,W*.34,H*.01);
  g.fillStyle=rgb(70,75,80);g.fillRect(W*.27,hz+H*.1,W*.03,H*.14)},
pgate(g,W,H,v){const R=room(W,H,W*v.j.vx,H*.4,W*.36,H*.38);poly(g,[[0,0],[W,0],[R.bx1,R.by0],[R.bx0,R.by0]],rgb(225,226,222));poly(g,[[0,0],[R.bx0,R.by0],[R.bx0,R.by1],[0,H]],rgb(214,210,200));poly(g,[[W,0],[R.bx1,R.by0],[R.bx1,R.by1],[W,H]],rgb(206,203,196));
  g.fillStyle=lg(g,0,R.by0,0,R.by1,[[0,rgb(175,205,225)],[1,rgb(150,170,180)]]);g.fillRect(R.bx0,R.by0,R.bx1-R.bx0,R.by1-R.by0);
  poly(g,[[0,H],[W,H],[R.bx1,R.by1],[R.bx0,R.by1]],lg(g,0,R.by1,0,H,[[0,rgb(170,170,168)],[1,rgb(130,128,126)]]));
  for(let i=0;i<4;i++){const x=L(W*.2,W*.8,i/3),y=H*.74;g.fillStyle=rgb(190,195,200);g.fillRect(x-W*.03,y-H*.2,W*.06,H*.2);g.fillStyle=rgb(60,180,90);g.fillRect(x-W*.012,y-H*.18,W*.024,H*.02);g.fillStyle='rgba(200,230,255,.35)';g.fillRect(x+W*.03,y-H*.16,W*.1,H*.12)}
  for(let k=1;k<5;k++)lightPanel(g,W*v.j.vx,L(0,R.by0,dz(k*.7)),W*.12*(1-dz(k*.7)),H*.012)},
corridor(g,W,H,v){const R=room(W,H,W*v.j.vx,H*v.j.vy,W*.16,H*.22);
  poly(g,[[0,0],[W,0],[R.bx1,R.by0],[R.bx0,R.by0]],lg(g,0,0,0,R.by0,[[0,rgb(232,232,228)],[1,rgb(214,212,206)]]));
  poly(g,[[0,0],[R.bx0,R.by0],[R.bx0,R.by1],[0,H]],lg(g,0,0,R.bx0,0,[[0,rgb(222,214,198)],[1,rgb(196,188,172)]]));
  poly(g,[[W,0],[R.bx1,R.by0],[R.bx1,R.by1],[W,H]],lg(g,W,0,R.bx1,0,[[0,rgb(216,208,192)],[1,rgb(190,182,168)]]));
  g.fillStyle=rgb(160,152,140);g.fillRect(R.bx0,R.by0,R.bx1-R.bx0,R.by1-R.by0);g.fillStyle=rgb(120,150,170);g.fillRect(R.bx0+(R.bx1-R.bx0)*.3,R.by0+(R.by1-R.by0)*.15,(R.bx1-R.bx0)*.4,(R.by1-R.by0)*.6);
  poly(g,[[0,H],[W,H],[R.bx1,R.by1],[R.bx0,R.by1]],lg(g,0,R.by1,0,H,[[0,rgb(176,174,170)],[1,rgb(205,204,200)]]));
  // 地面反光与地砖线
  g.strokeStyle='rgba(120,118,112,.35)';g.lineWidth=1;for(let k=1;k<9;k++){const s=R.at(dz(k*.35));g.beginPath();g.moveTo(s.x0,s.y1);g.lineTo(s.x1,s.y1);g.stroke()}
  for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(W/2+i*W*.16,H);g.lineTo(R.bx0+(R.bx1-R.bx0)*(.5+i/7),R.by1);g.stroke()}
  for(let k=0;k<7;k++){const d=dz(k*.5+.2),s=R.at(d),cx=(s.x0+s.x1)/2,w=(s.x1-s.x0)*.18;lightPanel(g,cx,L(s.y0,s.y1,.04),w,(s.y1-s.y0)*.012+1);g.fillStyle='rgba(255,255,245,.18)';g.beginPath();g.ellipse(cx,L(s.y1,H,0)-(s.y1-s.y0)*.01,w*.9,(s.y1-s.y0)*.02+1,0,0,7);g.fill()}
  // 门
  for(let k=0;k<4;k++){const d0=dz(k*.8+.3),d1=dz(k*.8+.55),a=R.at(d0),b=R.at(d1);
    const side=k%2?1:0;const x0=side?a.x1:a.x0,x1=side?b.x1:b.x0;poly(g,[[x0,L(a.y0,a.y1,.28)],[x1,L(b.y0,b.y1,.28)],[x1,b.y1],[x0,a.y1]],rgb(140,105,72));poly(g,[[x0,L(a.y0,a.y1,.28)],[x1,L(b.y0,b.y1,.28)],[x1,L(b.y0,b.y1,.31)],[x0,L(a.y0,a.y1,.31)]],rgb(90,70,50))}
  const a=R.at(dz(.35));g.fillStyle=rgb(200,40,40);g.fillRect(a.x0+W*.012,L(a.y0,a.y1,.6),W*.022,H*.07);g.fillStyle=rgb(40,170,90);g.fillRect((R.bx0+R.bx1)/2-W*.02,R.by0-H*.035,W*.04,H*.018);
  // 盆栽
  [[W*.07,H*.96,1],[W*.9,H*.93,.8]].forEach(([x,y,s])=>{g.fillStyle=rgb(70,70,72);g.fillRect(x-W*.02*s,y-H*.08*s,W*.04*s,H*.08*s);g.fillStyle=rgb(50,110,60);for(let i=0;i<9;i++){g.beginPath();g.ellipse(x+(i-4)*W*.006*s,y-H*(.14+(i%3)*.03)*s,W*.008*s,H*.05*s,(i-4)*.25,0,7);g.fill()}})},
control(g,W,H,v){g.fillStyle=lg(g,0,0,0,H*.55,[[0,rgb(58,62,70)],[1,rgb(80,84,92)]]);g.fillRect(0,0,W,H*.56);
  g.fillStyle=rgb(30,32,36);g.fillRect(W*.06,H*.1,W*.88,H*.36);
  g.fillStyle=lg(g,0,H*.56,0,H,[[0,rgb(118,116,112)],[1,rgb(92,90,88)]]);g.fillRect(0,H*.56,W,H*.44);
  for(let i=0;i<6;i++)lightPanel(g,W*(.12+i*.155),H*.035,W*.08,H*.012);
  // 操作台
  g.fillStyle=rgb(70,74,82);g.beginPath();g.moveTo(W*.02,H*.86);g.quadraticCurveTo(W*.5,H*.66,W*.98,H*.86);g.lineTo(W*.98,H*.95);g.quadraticCurveTo(W*.5,H*.76,W*.02,H*.95);g.fill();
  g.fillStyle=rgb(45,48,54);g.beginPath();g.moveTo(W*.02,H*.95);g.quadraticCurveTo(W*.5,H*.76,W*.98,H*.95);g.lineTo(W*.98,H);g.lineTo(W*.02,H);g.fill();
  for(let i=0;i<7;i++){const x=W*(.1+i*.13),y=H*(.8-Math.sin(i/6*Math.PI)*.1);g.fillStyle=rgb(25,28,32);g.fillRect(x-W*.035,y-H*.09,W*.07,H*.075);g.fillStyle=rgb(40,90,140);g.fillRect(x-W*.031,y-H*.085,W*.062,H*.062)}},
switch(g,W,H,v){const R=room(W,H,W*v.j.vx,H*.4,W*.2,H*.26);
  poly(g,[[0,0],[W,0],[R.bx1,R.by0],[R.bx0,R.by0]],rgb(228,230,232));g.fillStyle=rgb(205,208,210);g.fillRect(R.bx0,R.by0,R.bx1-R.bx0,R.by1-R.by0);
  poly(g,[[0,0],[R.bx0,R.by0],[R.bx0,R.by1],[0,H]],rgb(210,212,214));poly(g,[[W,0],[R.bx1,R.by0],[R.bx1,R.by1],[W,H]],rgb(206,208,210));
  poly(g,[[0,H],[W,H],[R.bx1,R.by1],[R.bx0,R.by1]],lg(g,0,R.by1,0,H,[[0,rgb(160,168,166)],[1,rgb(190,196,194)]]));
  g.fillStyle='rgba(230,200,60,.85)';poly(g,[[W*.28,H],[W*.31,H],[L(R.bx0,R.bx1,.35),R.by1],[L(R.bx0,R.bx1,.34),R.by1]],'rgba(230,200,60,.85)');poly(g,[[W*.69,H],[W*.72,H],[L(R.bx0,R.bx1,.66),R.by1],[L(R.bx0,R.bx1,.65),R.by1]],'rgba(230,200,60,.85)');
  for(let side=0;side<2;side++)for(let k=0;k<9;k++){const a=R.at(dz(k*.42)),b=R.at(dz(k*.42+.4));const xa=side?L(a.x1,R.bx1,.0):a.x0,xb=side?b.x1:b.x0;
    const ia=side?L(xa,(a.x0+a.x1)/2,.22):L(xa,(a.x0+a.x1)/2,.22),ib=side?L(xb,(b.x0+b.x1)/2,.22):L(xb,(b.x0+b.x1)/2,.22);
    const ya0=L(a.y0,a.y1,.12),yb0=L(b.y0,b.y1,.12);poly(g,[[ia,ya0],[ib,yb0],[ib,b.y1],[ia,a.y1]],rgb(178-k*3,186-k*3,184-k*3));poly(g,[[ia,ya0],[ib,yb0],[ib,L(yb0,b.y1,.08)],[ia,L(ya0,a.y1,.08)]],rgb(120,128,132));
    g.strokeStyle='rgba(120,125,130,.6)';g.lineWidth=1;g.beginPath();g.moveTo(ib,yb0);g.lineTo(ib,b.y1);g.stroke();
    g.fillStyle=rgb(70,80,90);const mx=L(ia,ib,.3),my=L(L(ya0,a.y1,.25),L(yb0,b.y1,.25),.3);g.fillRect(mx-2,my,Math.max(3,Math.abs(ib-ia)*.35),Math.max(2,(a.y1-ya0)*.06))}
  for(let k=0;k<5;k++){const s=R.at(dz(k*.6+.1));lightPanel(g,(s.x0+s.x1)/2,L(s.y0,s.y1,.03),(s.x1-s.x0)*.25,2)}},
trans(g,W,H,v){const r=mulberry32(v.seed),hz=H*.45;sky(g,W,H,hz,-8);hills(g,W,H,hz,r());ground(g,W,H,hz,rgb(150,146,136),rgb(118,114,106),v.seed+3);
  g.strokeStyle=rgb(150,155,160);g.lineWidth=Math.max(2,W*.006);[[.12,.9],[.5,.75],[.86,.92]].forEach(([x,s])=>{g.beginPath();g.moveTo(W*x-W*.03,hz+H*.02);g.lineTo(W*x,H*.06);g.lineTo(W*x+W*.03,hz+H*.02);g.stroke()});
  g.lineWidth=1.5;g.beginPath();g.moveTo(W*.1,H*.09);g.lineTo(W*.88,H*.09);g.stroke();g.strokeStyle='rgba(60,60,60,.6)';g.lineWidth=1;for(let i=0;i<3;i++){g.beginPath();g.moveTo(0,H*(.12+i*.02));g.quadraticCurveTo(W*.5,H*(.2+i*.02),W,H*(.12+i*.02));g.stroke()}
  const tf=(x,y,s)=>{g.fillStyle=rgb(130,136,138);g.fillRect(x,y-H*.22*s,W*.22*s,H*.22*s);g.fillStyle=rgb(110,116,118);for(let i=0;i<10;i++)g.fillRect(x+W*.012*s+i*W*.02*s,y-H*.2*s,W*.008*s,H*.17*s);
    g.fillStyle=rgb(150,155,158);g.fillRect(x+W*.04*s,y-H*.32*s,W*.14*s,H*.1*s);g.fillStyle=rgb(200,190,170);for(let i=0;i<3;i++){g.fillRect(x+W*(.06+i*.045)*s,y-H*.42*s,W*.012*s,H*.1*s)}g.fillStyle=rgb(80,80,80);g.fillRect(x-W*.01*s,y,W*.24*s,H*.02*s)};
  tf(W*.08,H*.8,1.15);tf(W*.6,H*.68,.85)},
fence(g,W,H,v){const r=mulberry32(v.seed),hz=H*.38;sky(g,W,H,hz);trees(g,W,H,hz+H*.03,14,r,1.2);ground(g,W,H,hz,rgb(98,132,78),rgb(70,104,58),v.seed+7);
  poly(g,[[W*.52,hz],[W*.6,hz],[W*1.0,H],[W*.58,H]],lg(g,0,hz,0,H,[[0,rgb(150,145,128)],[1,rgb(120,114,98)]]));
  // 围栏：从左近处延伸到右远处
  const P=k=>({x:L(W*.02,W*.5,k),yb:L(H*.98,hz+H*.02,k),h:L(H*.62,H*.05,k)});
  g.strokeStyle='rgba(70,90,80,.55)';g.lineWidth=1;for(let i=0;i<=40;i++){const k=dz(i*.12)*1.05;if(k>1)break;const p=P(k);g.beginPath();g.moveTo(p.x,p.yb);g.lineTo(p.x,p.yb-p.h);g.stroke()}
  for(let j=0;j<=10;j++){g.beginPath();for(let i=0;i<=40;i++){const k=Math.min(1,dz(i*.12)*1.05),p=P(k);const y=p.yb-p.h*j/10;i?g.lineTo(p.x,y):g.moveTo(p.x,y)}g.stroke()}
  g.fillStyle=rgb(60,80,70);for(let i=0;i<=12;i++){const k=dz(i*.45)*1.05;if(k>1)break;const p=P(k);g.fillRect(p.x-Math.max(1,p.h*.02),p.yb-p.h*1.06,Math.max(2,p.h*.04),p.h*1.06)}
  g.strokeStyle='rgba(180,180,170,.7)';for(let j=0;j<3;j++){g.beginPath();for(let i=0;i<=40;i++){const k=Math.min(1,dz(i*.12)*1.05),p=P(k);const y=p.yb-p.h*(1.02+j*.025);i?g.lineTo(p.x,y):g.moveTo(p.x,y)}g.stroke()}},
pump(g,W,H,v){g.fillStyle=lg(g,0,0,0,H*.62,[[0,rgb(215,215,210)],[1,rgb(200,200,195)]]);g.fillRect(0,0,W,H*.62);g.fillStyle=lg(g,0,H*.62,0,H,[[0,rgb(90,140,110)],[1,rgb(70,118,90)]]);g.fillRect(0,H*.62,W,H*.38);
  for(let i=0;i<4;i++)lightPanel(g,W*(.15+i*.23),H*.03,W*.1,H*.012);
  g.fillStyle=rgb(190,30,34);g.fillRect(0,H*.16,W,H*.05);g.fillRect(0,H*.27,W,H*.035);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(0,H*.165,W,H*.01);
  for(let i=0;i<3;i++){const x=W*(.18+i*.3);g.fillStyle=rgb(195,32,36);g.fillRect(x-W*.025,H*.2,W*.05,H*.42);g.fillStyle='rgba(255,255,255,.22)';g.fillRect(x-W*.018,H*.2,W*.008,H*.42);
    g.fillStyle=rgb(175,28,32);g.beginPath();g.ellipse(x,H*.7,W*.08,H*.06,0,0,7);g.fill();g.fillStyle=rgb(60,90,140);g.fillRect(x+W*.03,H*.62,W*.1,H*.1);g.fillStyle=rgb(80,110,160);g.fillRect(x+W*.03,H*.62,W*.1,H*.02);
    g.fillStyle=rgb(80,82,86);g.fillRect(x-W*.11,H*.76,W*.26,H*.03);g.fillStyle=rgb(235,235,235);g.beginPath();g.arc(x-W*.045,H*.36,H*.04,0,7);g.fill();g.strokeStyle=rgb(40,40,40);g.lineWidth=1.5;g.beginPath();g.arc(x-W*.045,H*.36,H*.04,0,7);g.stroke()}
  g.fillStyle=rgb(200,205,210);g.fillRect(W*.86,H*.26,W*.12,H*.4);g.fillStyle=rgb(60,180,90);g.fillRect(W*.88,H*.3,W*.02,H*.02);g.fillStyle=rgb(220,60,60);g.fillRect(W*.92,H*.3,W*.02,H*.02)},
cable(g,W,H,v){const R=room(W,H,W*v.j.vx,H*.45,W*.12,H*.16);poly(g,[[0,0],[W,0],[R.bx1,R.by0],[R.bx0,R.by0]],rgb(150,152,150));poly(g,[[0,0],[R.bx0,R.by0],[R.bx0,R.by1],[0,H]],rgb(165,166,162));poly(g,[[W,0],[R.bx1,R.by0],[R.bx1,R.by1],[W,H]],rgb(160,161,158));
  g.fillStyle=lg(g,0,R.by0,0,R.by1,[[0,rgb(95,98,98)],[1,rgb(70,72,72)]]);g.fillRect(R.bx0,R.by0,R.bx1-R.bx0,R.by1-R.by0);poly(g,[[0,H],[W,H],[R.bx1,R.by1],[R.bx0,R.by1]],lg(g,0,R.by1,0,H,[[0,rgb(110,110,106)],[1,rgb(140,140,136)]]));
  for(let side=0;side<2;side++)for(let j=0;j<5;j++){const t0=.15+j*.15;g.strokeStyle=rgb(28,28,30);g.lineWidth=Math.max(2,H*.018);g.beginPath();g.moveTo(side?W:0,L(0,H,t0));g.lineTo(side?R.bx1:R.bx0,L(R.by0,R.by1,t0));g.stroke();
    g.strokeStyle=rgb(170,130,60);g.lineWidth=1;g.beginPath();g.moveTo(side?W:0,L(0,H,t0)+H*.014);g.lineTo(side?R.bx1:R.bx0,L(R.by0,R.by1,t0)+2);g.stroke()}
  for(let k=0;k<6;k++){const s=R.at(dz(k*.5+.15));lightPanel(g,(s.x0+s.x1)/2,L(s.y0,s.y1,.03),(s.x1-s.x0)*.12,2)}},
essout(g,W,H,v){const r=mulberry32(v.seed),hz=H*.36;sky(g,W,H,hz,6);hills(g,W,H,hz,r());ground(g,W,H,hz,rgb(170,166,156),rgb(140,136,126),v.seed+11);
  const box=(x,y,w,h,d)=>{poly(g,[[x,y],[x+w,y],[x+w+d,y-d*.5],[x+d,y-d*.5]],rgb(238,240,240));g.fillStyle=lg(g,x,0,x+w,0,[[0,rgb(232,234,234)],[1,rgb(212,214,215)]]);g.fillRect(x,y,w,h);
    poly(g,[[x+w,y],[x+w+d,y-d*.5],[x+w+d,y+h-d*.5],[x+w,y+h]],rgb(188,190,192));g.strokeStyle='rgba(120,125,130,.6)';g.lineWidth=1;for(let i=1;i<6;i++){g.beginPath();g.moveTo(x+w*i/6,y+h*.08);g.lineTo(x+w*i/6,y+h*.95);g.stroke()}
    g.fillStyle=rgb(70,120,170);g.fillRect(x+w*.05,y+h*.1,w*.22,h*.05);g.fillStyle=rgb(210,60,50);g.fillRect(x+w*.82,y+h*.2,w*.04,h*.08)};
  for(let row=0;row<3;row++){const s=1-row*.28,y=H*(.82-row*.15),h=H*.2*s;for(let i=0;i<4;i++){const w=W*.2*s;box(W*(.04+row*.08)+i*(w+W*.03*s),y-h,w,h,W*.025*s)}}
  g.strokeStyle=rgb(110,110,110);g.lineWidth=2;[[.02],[.97]].forEach(([x])=>{g.beginPath();g.moveTo(W*x,H*.95);g.lineTo(W*x,H*.12);g.stroke();g.fillStyle=rgb(230,230,220);g.fillRect(W*x-W*.012,H*.11,W*.024,H*.015)})},
essin(g,W,H,v){const R=room(W,H,W*v.j.vx,H*.44,W*.14,H*.24);poly(g,[[0,0],[W,0],[R.bx1,R.by0],[R.bx0,R.by0]],rgb(225,228,230));g.fillStyle=rgb(200,204,206);g.fillRect(R.bx0,R.by0,R.bx1-R.bx0,R.by1-R.by0);
  poly(g,[[0,H],[W,H],[R.bx1,R.by1],[R.bx0,R.by1]],lg(g,0,R.by1,0,H,[[0,rgb(150,154,156)],[1,rgb(176,180,182)]]));
  for(let side=0;side<2;side++){poly(g,side?[[W,0],[R.bx1,R.by0],[R.bx1,R.by1],[W,H]]:[[0,0],[R.bx0,R.by0],[R.bx0,R.by1],[0,H]],rgb(70,74,80));
    for(let k=0;k<10;k++){const a=R.at(dz(k*.35)),b=R.at(dz(k*.35+.33));const xa=side?a.x1:a.x0,xb=side?b.x1:b.x0;g.strokeStyle='rgba(30,32,36,.9)';g.lineWidth=1;g.beginPath();g.moveTo(xa,a.y0);g.lineTo(xa,a.y1);g.stroke();
      for(let m=1;m<8;m++){const ya=L(a.y0,a.y1,m/8),yb=L(b.y0,b.y1,m/8);g.strokeStyle='rgba(25,27,30,.8)';g.beginPath();g.moveTo(xa,ya);g.lineTo(xb,yb);g.stroke()}}}
  g.strokeStyle=rgb(210,120,40);g.lineWidth=Math.max(2,H*.012);[0,1].forEach(side=>{g.beginPath();g.moveTo(side?W*.92:W*.08,0);g.lineTo(side?R.bx1-2:R.bx0+2,R.by0+2);g.stroke()});
  for(let k=0;k<6;k++){const s=R.at(dz(k*.5+.15));lightPanel(g,(s.x0+s.x1)/2,L(s.y0,s.y1,.03),(s.x1-s.x0)*.18,2)}},
ware(g,W,H,v){const R=room(W,H,W*v.j.vx,H*.42,W*.18,H*.24);poly(g,[[0,0],[W,0],[R.bx1,R.by0],[R.bx0,R.by0]],rgb(205,208,212));g.fillStyle=rgb(190,192,195);g.fillRect(R.bx0,R.by0,R.bx1-R.bx0,R.by1-R.by0);
  poly(g,[[0,H],[W,H],[R.bx1,R.by1],[R.bx0,R.by1]],lg(g,0,R.by1,0,H,[[0,rgb(150,152,150)],[1,rgb(178,180,178)]]));poly(g,[[W*.3,H],[W*.32,H],[L(R.bx0,R.bx1,.3),R.by1],[L(R.bx0,R.bx1,.29),R.by1]],'rgba(230,200,60,.9)');poly(g,[[W*.68,H],[W*.7,H],[L(R.bx0,R.bx1,.71),R.by1],[L(R.bx0,R.bx1,.7),R.by1]],'rgba(230,200,60,.9)');
  const r=mulberry32(v.seed);for(let side=0;side<2;side++){poly(g,side?[[W,0],[R.bx1,R.by0],[R.bx1,R.by1],[W,H]]:[[0,0],[R.bx0,R.by0],[R.bx0,R.by1],[0,H]],rgb(150,155,165));
    for(let k=0;k<9;k++){const a=R.at(dz(k*.4)),b=R.at(dz(k*.4+.38));const xa=side?a.x1:a.x0,xb=side?b.x1:b.x0;
      for(let m=0;m<4;m++){const t0=.08+m*.23,ya=L(a.y0,a.y1,t0),yb=L(b.y0,b.y1,t0),ya2=L(a.y0,a.y1,t0+.18),yb2=L(b.y0,b.y1,t0+.18);poly(g,[[xa,ya],[xb,yb],[xb,yb2],[xa,ya2]],rgb(170+r()*30,125+r()*25,75+r()*15));
        g.strokeStyle=rgb(40,90,170);g.lineWidth=Math.max(1,Math.abs(xa-xb)*.06);g.beginPath();g.moveTo(xa,L(a.y0,a.y1,t0+.2));g.lineTo(xb,L(b.y0,b.y1,t0+.2));g.stroke()}
      g.fillStyle=rgb(230,110,30);g.fillRect(xa-1,a.y0,3,a.y1-a.y0)}}
  for(let k=0;k<5;k++){const s=R.at(dz(k*.6+.1));lightPanel(g,(s.x0+s.x1)/2,L(s.y0,s.y1,.03),(s.x1-s.x0)*.2,2)}},
roof(g,W,H,v){const r=mulberry32(v.seed),hz=H*.4;sky(g,W,H,hz,10);g.fillStyle=rgb(120,130,140);for(let i=0;i<6;i++){const x=r()*W,h=H*(.05+r()*.15);g.fillRect(x,hz-h,W*.06,h)}
  ground(g,W,H,hz,rgb(170,168,160),rgb(150,148,140),v.seed+5);g.fillStyle=rgb(190,188,182);g.fillRect(0,hz-H*.02,W,H*.03);
  for(let i=0;i<4;i++){const x=W*(.08+i*.23),y=H*(.62+(i%2)*.06),w=W*.17,h=H*.2;g.fillStyle=rgb(205,208,210);g.fillRect(x,y,w,h);poly(g,[[x,y],[x+w,y],[x+w+W*.03,y-H*.04],[x+W*.03,y-H*.04]],rgb(225,228,230));
    g.fillStyle=rgb(60,64,70);[0,1].forEach(j=>{g.beginPath();g.ellipse(x+w*(.3+j*.4),y-H*.02,w*.14,H*.015,0,0,7);g.fill()});g.strokeStyle='rgba(120,124,128,.7)';for(let k=1;k<8;k++){g.beginPath();g.moveTo(x+w*k/8,y+h*.1);g.lineTo(x+w*k/8,y+h*.9);g.stroke()}}}
};
/* ---------- 动态层 ---------- */
const DYN={
gate(g,W,H,t,v){const c=(t+v.t0)%14;const up=c>3&&c<9;const ang=up?Math.min(1,(c-3)/1.2)*1.35:Math.max(0,1-(c-9)/1.2)*1.35;g.save();g.translate(W*.285,H*.53);g.rotate(-ang);g.fillStyle='#f4f4f4';g.fillRect(0,-H*.008,W*.32,H*.016);g.fillStyle='rgb(220,40,40)';for(let i=0;i<6;i++)g.fillRect(W*.02+i*W*.05,-H*.008,W*.025,H*.016);g.restore();
  const k=c<3?0:Math.min(1,(c-3)/9);if(k>0&&k<1){const y=L(H*.48,H*1.08,k*k),w=L(W*.05,W*.42,k*k);car(g,L(W*.505,W*.42,k),y,w,['#e8e8e8','#2c3e5a','#8a1c1c'][Math.floor((t+v.t0)/14)%3])}
  const p=((t*.05+v.j.a)%1);person(g,L(W*.1,W*.3,p),H*.86,H*.22,'#2a2e36','#2b4c7e')},
pgate(g,W,H,t,v){for(let i=0;i<2;i++){const p=((t*.07+i*.5+v.j.b)%1);const s=L(.35,1,p);person(g,L(W*(.35+i*.3),W*(.3+i*.4),p),L(H*.6,H*1.02,p),H*.45*s,'#30333a',i?'#7a3b3b':'#334f7a')}},
corridor(g,W,H,t,v){const p=((t*.045+v.j.a)%1);const d=1-p;const R=room(W,H,W*v.j.vx,H*v.j.vy,W*.16,H*.22);const s=R.at(dz(d*3));person(g,L(s.x0,s.x1,.42),s.y1,(s.y1-s.y0)*.55,'#2b2b30','#e8e8e8')},
control(g,W,H,t,v){const r=mulberry32(v.seed+Math.floor(t*.5));const cols=6,rows=3,cw=W*.88/cols,ch=H*.36/rows;
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const x=W*.06+i*cw+1.5,y=H*.1+j*ch+1.5,w=cw-3,h=ch-3;const k=(i*3+j+Math.floor(t*.2))%5;
    g.fillStyle=k===0?'rgb(18,40,78)':k===1?'rgb(40,60,52)':'rgb(22,34,60)';g.fillRect(x,y,w,h);
    if(k===0){g.fillStyle='rgba(70,160,255,.7)';g.beginPath();g.ellipse(x+w*.5,y+h*.5,w*.3,h*.3,0,0,7);g.fill();g.fillStyle='rgba(255,90,90,.9)';g.fillRect(x+w*(.3+r()*.4),y+h*(.3+r()*.4),3,3)}
    else if(k===1){g.fillStyle='rgba(120,140,120,.9)';g.fillRect(x+2,y+2,w-4,h-4);g.fillStyle='rgba(60,70,60,.8)';g.fillRect(x+w*.2,y+h*.5,w*.6,h*.3)}
    else{g.strokeStyle='rgba(90,200,255,.9)';g.lineWidth=1;g.beginPath();for(let q=0;q<10;q++){const yy=y+h*(.75-.5*r());q?g.lineTo(x+w*q/9,yy):g.moveTo(x,yy)}g.stroke();g.fillStyle='rgba(255,200,80,.8)';g.fillRect(x+4,y+4,w*.3,2)}}
  for(let i=0;i<3;i++){const x=W*(.25+i*.25),y=H*.86;g.fillStyle='rgb(30,30,34)';g.beginPath();g.ellipse(x,y-H*.08,W*.03,H*.07,0,0,7);g.fill();g.beginPath();g.arc(x+Math.sin(t*.7+i)*2,y-H*.17,H*.035,0,7);g.fill()}},
switch(g,W,H,t,v){const R=room(W,H,W*v.j.vx,H*.4,W*.2,H*.26);for(let side=0;side<2;side++)for(let k=0;k<9;k++){const a=R.at(dz(k*.42+.2));const x=side?L(a.x1,(a.x0+a.x1)/2,.24):L(a.x0,(a.x0+a.x1)/2,.24);const y=L(a.y0,a.y1,.3);const on=((k+side+Math.floor(t*2))%4)!==0;
  g.fillStyle=on?'rgb(60,230,110)':'rgb(30,80,40)';g.fillRect(x-1,y,3,3);g.fillStyle=(k%3===0)&&((Math.floor(t*3)+k)%2)?'rgb(255,70,60)':'rgb(110,40,40)';g.fillRect(x+3,y,3,3)}},
trans(g,W,H,t,v){const p=((t*.03+v.j.a)%1);person(g,L(W*.95,W*.42,p),H*.88,H*.18,'#2d3a4a','#e07a1f')},
fence(g,W,H,t,v){const r=mulberry32(v.seed);for(let i=0;i<30;i++){const x=r()*W,y=H*(.55+r()*.45);g.strokeStyle='rgba(60,100,40,.6)';g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.sin(t*2+i)*2,y-H*.025);g.stroke()}
  if(v.cam.intrude){const k=.55+Math.sin(t*.6)*.05;const x=L(W*.02,W*.5,k)+W*.03,y=L(H*.98,H*.4,k);person(g,x,y,H*.26*(1-k*.6),'#222','#3b3b3b');g.strokeStyle='rgb(255,60,60)';g.lineWidth=2;const h=H*.26*(1-k*.6);g.strokeRect(x-h*.3,y-h*1.05,h*.6,h*1.1);g.fillStyle='rgb(255,60,60)';g.font=`${Math.max(11,H/18)}px sans-serif`;g.fillText('入侵检测 0.88',x-h*.3,y-h*1.1)}},
pump(g,W,H,t,v){for(let i=0;i<3;i++){const x=W*(.18+i*.3)-W*.045,y=H*.36;const a=-2.2+Math.sin(t*1.3+i)*.06+(i===0&&v.cam.low?-.6:0);g.strokeStyle='rgb(200,20,20)';g.lineWidth=1.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*H*.032,y+Math.sin(a)*H*.032);g.stroke()}
  g.fillStyle=Math.floor(t*2)%2?'rgb(80,240,120)':'rgb(30,90,40)';g.fillRect(W*.88,H*.3,W*.02,H*.02)},
cable(g,W,H,t,v){},
essout(g,W,H,t,v){const p=((t*.02+v.j.a)%1);person(g,L(W*.05,W*.9,p),H*.92,H*.17,'#2d3a4a','#e07a1f')},
essin(g,W,H,t,v){const R=room(W,H,W*v.j.vx,H*.44,W*.14,H*.24);for(let side=0;side<2;side++)for(let k=0;k<10;k++){const a=R.at(dz(k*.35+.15));const x=side?a.x1-3:a.x0+2;for(let m=1;m<8;m++){const y=L(a.y0,a.y1,m/8-.04);const on=((k*7+m+Math.floor(t*1.5))%9)!==0;g.fillStyle=on?'rgb(70,240,120)':'rgb(255,170,40)';g.fillRect(x-1,y,2,2)}}},
ware(g,W,H,t,v){const c=(t*.04+v.j.b)%1;if(c<.6){const k=c/.6;const R=room(W,H,W*v.j.vx,H*.42,W*.18,H*.24);const s=R.at(dz((1-k)*3));const w=(s.x1-s.x0)*.18,x=L(s.x0,s.x1,.5),y=s.y1;g.fillStyle='rgb(235,180,30)';g.fillRect(x-w/2,y-w*.7,w,w*.55);g.fillStyle='rgb(40,40,40)';g.fillRect(x-w*.4,y-w*.2,w*.2,w*.2);g.fillRect(x+w*.2,y-w*.2,w*.2,w*.2);g.fillStyle='rgb(60,60,60)';g.fillRect(x-w*.45,y-w*1.2,w*.05,w)}},
roof(g,W,H,t,v){for(let i=0;i<4;i++){const x=W*(.08+i*.23),y=H*(.62+(i%2)*.06),w=W*.17;[0,1].forEach(j=>{const cx=x+w*(.3+j*.4),cy=y-H*.02,a=t*8+i+j;g.strokeStyle='rgba(30,30,30,.8)';g.lineWidth=1.5;for(let q=0;q<3;q++){const aa=a+q*2.1;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(aa)*w*.12,cy+Math.sin(aa)*H*.012);g.stroke()}})}}
};
function smoke(g,W,H,t,cx,cy){for(let i=0;i<14;i++){const k=((t*.18+i/14)%1);const x=cx+Math.sin(i*1.7+t*.6)*W*.03+k*W*.04,y=cy-k*H*.45,r=H*(.03+k*.12);g.fillStyle=`rgba(${150+k*60},${150+k*60},${150+k*60},${.35*(1-k)})`;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
  const a=.25+.15*Math.sin(t*6);const rg=g.createRadialGradient(cx,cy,2,cx,cy,H*.16);rg.addColorStop(0,`rgba(255,150,60,${a})`);rg.addColorStop(1,'rgba(255,90,40,0)');g.fillStyle=rg;g.fillRect(cx-H*.2,cy-H*.2,H*.4,H*.4)}
function draw(v,t){const cv=v.cv,W=Math.round(cv.clientWidth||320),H=Math.round(cv.clientHeight||180);if(W<8||H<8)return;if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;v.bg=null}
  const g=cv.getContext('2d');
  if(!v.bg){const b=document.createElement('canvas');b.width=W;b.height=H;const bg=b.getContext('2d');(BG[v.kind]||BG.gate)(bg,W,H,v);
    const vg=bg.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.38)');bg.fillStyle=vg;bg.fillRect(0,0,W,H);v.bg=b}
  g.drawImage(v.bg,0,0);(DYN[v.kind]||(()=>{}))(g,W,H,t,v);
  if(v.cam.hot){const cx=W*.55,cy=H*.6;smoke(g,W,H,t,cx,cy);g.strokeStyle='rgb(255,60,60)';g.lineWidth=2;g.strokeRect(cx-W*.12,cy-H*.38,W*.24,H*.44);g.fillStyle='rgba(255,60,60,.85)';g.fillRect(cx-W*.12,cy-H*.38-Math.max(14,H/14),Math.max(96,W*.2),Math.max(14,H/14));g.fillStyle='#fff';g.font=`${Math.max(11,Math.round(H/20))}px sans-serif`;g.fillText('AI 烟火识别 · 疑似烟雾 0.91',cx-W*.12+4,cy-H*.38-4)}
  // 噪点、扫描线、轻微亮度抖动
  g.globalAlpha=.10;const n=noise();const ox=Math.random()*160|0,oy=Math.random()*160|0;g.fillStyle=g.createPattern(n,'repeat');g.save();g.translate(-ox,-oy);g.fillRect(ox,oy,W,H);g.restore();g.globalAlpha=1;
  g.fillStyle='rgba(0,0,0,.05)';for(let y=0;y<H;y+=3)g.fillRect(0,y,W,1);
  const now=new Date();const fs=Math.max(10,Math.min(15,Math.round(H/17)));g.font=`${fs}px monospace`;g.textAlign='right';g.fillStyle='rgba(0,0,0,.45)';
  const ts=`${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;g.fillText(ts,W-7,H-7);g.fillStyle='#fff';g.fillText(ts,W-8,H-8);g.textAlign='left'}
/** 录像回放：按事件时间绘制一帧（不足视频平台存储时由调用方给出“无录像”提示） */
export function drawFrame(cv,cam,sec){const v={cv,cam,kind:cam.kind,seed:cam.seed||7,j:{vx:.5,vy:.42,a:.3,b:.6,c:.1},t0:0};const r=mulberry32(cam.seed||7);v.j={vx:.5+(r()-.5)*.16,vy:.42+(r()-.5)*.08,a:r(),b:r(),c:r()};draw(v,sec)}

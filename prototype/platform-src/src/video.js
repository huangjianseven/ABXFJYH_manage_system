// 模拟监控画面（canvas 绘制，仅用于设计演示）
import {mulberry32} from './data.js';
import {pad} from './ui.js';
const tiles=new Set();let raf=0,last=0;
function loop(t){raf=requestAnimationFrame(loop);if(t-last<110)return;last=t;tiles.forEach(v=>{if(!v.cv.isConnected){tiles.delete(v);return}if(!v.paused)draw(v,t/1000)})}
export function stopAll(){tiles.clear();cancelAnimationFrame(raf);raf=0}
export function attachVideo(cv,cam){const r=mulberry32(cam.seed||7);const scene={blds:[...Array(3+Math.floor(r()*4))].map(()=>({x:r(),w:.08+r()*.18,h:.15+r()*.3,c:Math.floor(40+r()*40)})),
  horizon:.38+r()*.12,ppl:[...Array(1+Math.floor(r()*3))].map(()=>({x:r(),y:.65+r()*.25,v:(r()-.5)*.03})),hot:!!cam.hot,tint:r()};
  const v={cv,cam,scene,paused:false};tiles.add(v);draw(v,performance.now()/1000);if(!raf)raf=requestAnimationFrame(loop);return v}
function draw(v,t){const cv=v.cv,W=cv.clientWidth||320,H=cv.clientHeight||180;if(cv.width!==W)cv.width=W;if(cv.height!==H)cv.height=H;const g=cv.getContext('2d'),s=v.scene;
  const sky=g.createLinearGradient(0,0,0,H*s.horizon);sky.addColorStop(0,`rgb(${18+s.tint*10},${26+s.tint*12},${38+s.tint*14})`);sky.addColorStop(1,'rgb(52,60,70)');g.fillStyle=sky;g.fillRect(0,0,W,H*s.horizon);
  const gr=g.createLinearGradient(0,H*s.horizon,0,H);gr.addColorStop(0,'rgb(58,62,64)');gr.addColorStop(1,'rgb(32,34,36)');g.fillStyle=gr;g.fillRect(0,H*s.horizon,W,H);
  g.strokeStyle='rgba(200,200,190,.18)';g.lineWidth=1;for(let i=-6;i<=6;i++){g.beginPath();g.moveTo(W/2+i*W*.02,H*s.horizon);g.lineTo(W/2+i*W*.25,H);g.stroke()}
  s.blds.forEach(b=>{const x=b.x*W,w=b.w*W,h=b.h*H,y=H*s.horizon-h*.6;g.fillStyle=`rgb(${b.c},${b.c+4},${b.c+10})`;g.fillRect(x,y,w,h);g.fillStyle='rgba(255,236,170,.35)';
    for(let yy=y+6;yy<y+h-6;yy+=10)for(let xx=x+5;xx<x+w-5;xx+=9)if((xx*7+yy*3)%5<2)g.fillRect(xx,yy,4,5)});
  s.ppl.forEach(p=>{p.x+=p.v*.25;if(p.x<0||p.x>1)p.v*=-1;const x=p.x*W,y=p.y*H,sz=H*.07;g.fillStyle='rgba(20,20,22,.9)';g.fillRect(x-sz*.18,y-sz,sz*.36,sz);g.beginPath();g.arc(x,y-sz*1.12,sz*.16,0,7);g.fill();
    g.strokeStyle='#36ff8a';g.lineWidth=1.2;g.strokeRect(x-sz*.35,y-sz*1.35,sz*.7,sz*1.4)});
  if(s.hot){const a=.35+.25*Math.sin(t*5);const rg=g.createRadialGradient(W*.55,H*.55,2,W*.55,H*.55,H*.35);rg.addColorStop(0,`rgba(255,120,60,${a})`);rg.addColorStop(1,'rgba(255,80,40,0)');g.fillStyle=rg;g.fillRect(0,0,W,H);
    g.strokeStyle='#ff4d4d';g.lineWidth=2;g.strokeRect(W*.42,H*.4,W*.26,H*.3);g.fillStyle='#ff4d4d';g.font='12px sans-serif';g.fillText('疑似烟雾 0.91',W*.42,H*.4-4)}
  const id=g.getImageData(0,0,W,H),d=id.data;for(let i=0;i<d.length;i+=16){const n=(Math.random()-.5)*22;d[i]+=n;d[i+1]+=n;d[i+2]+=n}g.putImageData(id,0,0);
  g.fillStyle='rgba(0,0,0,.12)';for(let y=0;y<H;y+=3)g.fillRect(0,y,W,1);
  const now=new Date();g.fillStyle='#fff';g.font=`${Math.max(11,Math.round(H/16))}px monospace`;g.textAlign='right';g.fillText(`${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,W-8,H-8);g.textAlign='left'}
export const pauseVideo=(cv,p)=>{tiles.forEach(v=>{if(v.cv===cv)v.paused=p})};

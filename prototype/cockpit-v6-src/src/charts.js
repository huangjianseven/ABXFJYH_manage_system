// 驾驶舱图表组件（SVG，统一视觉：细线、渐变面积、圆角柱、悬停提示）
import {esc} from './ui.js';
export const PAL=['#338ced','#e76624','#00a888','#d28e05','#e24d8b','#0aac23','#9887ef','#eb6263'];
export const C_SEC='#3d8ff0',C_FIRE='#f07a3a';
let uid=0;const id=p=>p+(++uid);
const nstep=v=>{if(v<=0)return 1;const e=Math.pow(10,Math.floor(Math.log10(v)));const f=v/e;return(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*e};const nice=v=>Math.max(3,nstep(v/3)*3);
const smooth=pts=>{if(pts.length<3)return'M'+pts.map(p=>p.join(',')).join('L');let d=`M${pts[0][0]},${pts[0][1]}`;
  for(let i=0;i<pts.length-1;i++){const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;const t=.18;
    d+=`C${p1[0]+(p2[0]-p0[0])*t},${p1[1]+(p2[1]-p0[1])*t} ${p2[0]-(p3[0]-p1[0])*t},${p2[1]-(p3[1]-p1[1])*t} ${p2[0]},${p2[1]}`}return d};
const legendH=series=>series.length>1?`<div class="clg">${series.map(s=>`<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>`:'';

/* 折线面积图：1-2 条系列，一个 y 轴 */
export function areaLine(el,{labels,series,h=150,unit='条',every=1,lastNote}){const W=el.clientWidth||420,H=h,m={l:36,r:14,t:18,b:24},iw=W-m.l-m.r,ih=H-m.t-m.b;
  const max=nice(Math.max(1,...series.flatMap(s=>s.values))*1.12);const n=labels.length;const X=i=>m.l+(n===1?iw/2:i/(n-1)*iw),Y=v=>m.t+ih-v/max*ih;
  let s=`<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" class="ch"><defs>`;
  const gids=series.map(se=>{const g=id('ga');s+=`<linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${se.color}" stop-opacity=".42"/><stop offset="1" stop-color="${se.color}" stop-opacity="0"/></linearGradient>`;return g});s+='</defs>';
  for(let i=0;i<=3;i++){const v=max/3*i;s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(120,170,240,.12)" ${i?'stroke-dasharray="2 4"':''}/><text x="${m.l-7}" y="${Y(v)+4}" text-anchor="end" font-size="12" fill="#6f86ab" class="num">${Math.round(v)}</text>`}
  labels.forEach((l,i)=>{if(i%every===0||i===n-1)s+=`<text x="${X(i)}" y="${H-6}" text-anchor="middle" font-size="12" fill="#8ea3c4">${esc(l)}</text>`});
  series.forEach((se,k)=>{const P=se.values.map((v,i)=>[X(i),Y(v)]);const d=smooth(P);
    s+=`<path d="${d}L${X(n-1)},${m.t+ih}L${X(0)},${m.t+ih}Z" fill="url(#${gids[k]})"/><path d="${d}" fill="none" stroke="${se.color}" stroke-width="2" style="filter:drop-shadow(0 0 4px ${se.color})"/>`;
    const li=n-1;s+=`<circle cx="${X(li)}" cy="${Y(se.values[li])}" r="4.5" fill="#06101f" stroke="${se.color}" stroke-width="2"/>`;
    if(series.length===1)s+=`<text x="${X(li)-6}" y="${Y(se.values[li])-10}" text-anchor="end" font-size="14" font-weight="700" fill="#fff" class="num">${se.values[li]}</text>`});
  const bw=iw/Math.max(1,n-1);labels.forEach((l,i)=>{s+=`<rect class="hit" x="${X(i)-bw/2}" y="${m.t}" width="${bw}" height="${ih}" fill="transparent" data-tip="${esc(i===n-1&&lastNote?lastNote:l)}|${series.map(se=>`${se.name}：${se.values[i]} ${unit}`).join('|')}"/>`});
  el.innerHTML=legendH(series)+s+'</svg>'}

/* 分组柱图：多系列并列，圆角柱顶 */
export function groupedBars(el,{labels,series,h=170,unit='条',lastNote}){const W=el.clientWidth||420,H=h,m={l:36,r:8,t:16,b:24},iw=W-m.l-m.r,ih=H-m.t-m.b;
  const max=nice(Math.max(1,...series.flatMap(s=>s.values))*1.1);const n=labels.length,gw=iw/n,bw=Math.min(12,(gw-6)/series.length-2),Y=v=>m.t+ih-v/max*ih;
  let s=`<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" class="ch"><defs>`;const g=series.map(se=>{const x=id('gb');s+=`<linearGradient id="${x}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${se.color}"/><stop offset="1" stop-color="${se.color}" stop-opacity=".25"/></linearGradient>`;return x});s+='</defs>';
  for(let i=0;i<=3;i++){const v=max/3*i;s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(120,170,240,.12)" ${i?'stroke-dasharray="2 4"':''}/><text x="${m.l-7}" y="${Y(v)+4}" text-anchor="end" font-size="12" fill="#6f86ab" class="num">${Math.round(v)}</text>`}
  labels.forEach((l,i)=>{const x0=m.l+i*gw+(gw-series.length*(bw+2))/2;const last=i===n-1;
    series.forEach((se,k)=>{const v=se.values[i],y=Y(v),x=x0+k*(bw+2);const hh=m.t+ih-y;s+=`<path d="M${x},${m.t+ih}V${y+Math.min(3,hh)}Q${x},${y} ${x+Math.min(3,bw/2)},${y}H${x+bw-Math.min(3,bw/2)}Q${x+bw},${y} ${x+bw},${y+Math.min(3,hh)}V${m.t+ih}Z" fill="url(#${g[k]})" opacity="${last?1:.85}"/>`});
    s+=`<text x="${m.l+i*gw+gw/2}" y="${H-6}" text-anchor="middle" font-size="12" fill="${last?'#e6f0ff':'#8ea3c4'}">${esc(l)}</text><rect x="${m.l+i*gw}" y="${m.t}" width="${gw}" height="${ih}" fill="transparent" class="hit" data-tip="${esc(last&&lastNote?lastNote:l)}|${series.map(se=>`${se.name}：${se.values[i]} ${unit}`).join('|')}"/>`});
  el.innerHTML=legendH(series)+s+'</svg>'}

/* 环形图：分段间 2px 间隙，中心总数，右侧图例带数值和占比 */
export function donut(el,{items,size=150,center,unit='条',onClick,active}){const tot=items.reduce((t,x)=>t+x[1],0)||1;const r=size/2-6,ri=r-16,cx=size/2,cy=size/2;let a0=-Math.PI/2;const gap=.025;
  let s=`<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="dn"><circle cx="${cx}" cy="${cy}" r="${r+4}" fill="none" stroke="rgba(80,150,255,.14)" stroke-dasharray="2 3"/>`;
  items.forEach(([n,v,c],i)=>{const a=v/tot*Math.PI*2;const s0=a0+gap/2,s1=a0+a-gap/2;a0+=a;if(s1<=s0)return;const big=s1-s0>Math.PI?1:0;const p=(rr,t)=>`${cx+rr*Math.cos(t)},${cy+rr*Math.sin(t)}`;
    const dim=active&&active!==n;s+=`<path data-i="${i}" d="M${p(r,s0)}A${r},${r} 0 ${big} 1 ${p(r,s1)}L${p(ri,s1)}A${ri},${ri} 0 ${big} 0 ${p(ri,s0)}Z" fill="${c}" opacity="${dim?.28:1}" style="cursor:pointer" data-tip="${esc(n)}|${v} ${unit}（${(v/tot*100).toFixed(1)}%）"/>`});
  s+=`<circle cx="${cx}" cy="${cy}" r="${ri-6}" fill="rgba(6,16,34,.8)" stroke="rgba(80,150,255,.2)"/>`;
  if(center)s+=`<text x="${cx}" y="${cy+2}" text-anchor="middle" font-size="26" font-weight="700" fill="#fff" class="num">${center.v}</text><text x="${cx}" y="${cy+22}" text-anchor="middle" font-size="12" fill="#8ea3c4">${esc(center.l)}</text>`;
  s+='</svg>';const lg=`<div class="dlgd">${items.map(([n,v,c],i)=>`<div class="li ${active===n?'on':''} ${active&&active!==n?'dim':''}" data-i="${i}"><i style="background:${c}"></i><span class="n">${esc(n)}</span><b class="num">${v}</b><em class="num">${(v/tot*100).toFixed(0)}%</em></div>`).join('')}</div>`;
  el.innerHTML=`<div class="dwrap">${s}${lg}</div>`;if(onClick)el.querySelectorAll('[data-i]').forEach(x=>x.onclick=()=>onClick(items[+x.dataset.i][0]))}

/* 环形进度：返回 SVG 字符串 */
export function ring(v,{size=96,stroke=8,color='#2fd39a',label,sub,max=100}){const r=(size-stroke)/2-2,c=2*Math.PI*r,k=Math.max(0,Math.min(1,v/max));const g=id('rg');
  return`<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="ring"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".55"/><stop offset="1" stop-color="${color}"/></linearGradient></defs>
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="rgba(110,160,230,.14)" stroke-width="${stroke}"/>
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="url(#${g})" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c*k} ${c}" transform="rotate(-90 ${size/2} ${size/2})" style="filter:drop-shadow(0 0 5px ${color})"/>
    <circle cx="${size/2}" cy="${size/2}" r="${r-stroke-3}" fill="none" stroke="rgba(110,160,230,.18)" stroke-dasharray="1 3"/>
    ${label!=null?`<text x="${size/2}" y="${size/2+(sub?3:7)}" text-anchor="middle" font-size="${size*.22}" font-weight="700" fill="#fff" class="num">${label}</text>`:''}${sub?`<text x="${size/2}" y="${size/2+size*.2}" text-anchor="middle" font-size="12" fill="#8ea3c4">${esc(sub)}</text>`:''}</svg>`}

/* 迷你折线：返回 SVG 字符串 */
export function spark(values,{w=110,h=30,color='#4fd8ff'}={}){const max=Math.max(...values),min=Math.min(...values);const X=i=>2+i/(values.length-1)*(w-4),Y=v=>h-3-(max===min?.5:(v-min)/(max-min))*(h-8);const g=id('sp');const d=smooth(values.map((v,i)=>[X(i),Y(v)]));
  return`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" class="spark"><defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    <path d="${d}L${X(values.length-1)},${h}L2,${h}Z" fill="url(#${g})"/><path d="${d}" fill="none" stroke="${color}" stroke-width="1.6"/><circle cx="${X(values.length-1)}" cy="${Y(values[values.length-1])}" r="2.6" fill="${color}"/></svg>`}

/* 横向条形列表：渐变条 + 数值，可带红绿灯 */
export function barList(items,{color='#3d8ff0',unit='',active,light,max,cls=''}={}){const mx=max||Math.max(1,...items.map(x=>x[1]));
  return`<div class="bl ${cls}">${items.map(([n,v,c,extra],i)=>`<div class="br ${active===n?'on':''} ${active&&active!==n?'dim':''}" data-bi="${i}" data-tip="${esc(n)}|${v} ${unit}${extra?'|'+esc(extra):''}">
    ${light?`<i class="tl-dot" style="background:${light(v,i)};box-shadow:0 0 6px ${light(v,i)}"></i>`:''}<span class="n">${esc(n)}</span>
    <span class="tr"><i style="width:${Math.max(2,v/mx*100)}%;background:linear-gradient(90deg,${(c||color)}33,${c||color})"></i></span><b class="num">${v}</b></div>`).join('')}</div>`}

// V4 图表补充：环形图、可点击横向堆叠条、柱线组合图、迷你趋势
import {esc,showTip,hideTip} from '../ui.js';
export const PAL={b:'#2f8cff',c:'#36c5ff',g:'#16b34a',o:'#f18a59',y:'#fbb315',r:'#e5484d',n:'#7d8aa3',p:'#8b7cf6',t:'#14b8a6'};
/** 环形图：items [{n,v,c}]，center {v,l} */
export function donut(el,{items,size=150,th=18,center,onClick,legend=true}){const tot=items.reduce((a,b)=>a+b.v,0)||1;const R=size/2-2,r=R-th;let a0=-Math.PI/2;
  const arc=(a1,a2)=>{const p=(rr,a)=>[size/2+rr*Math.cos(a),size/2+rr*Math.sin(a)];const L=a2-a1>Math.PI?1:0;const [x1,y1]=p(R,a1),[x2,y2]=p(R,a2),[x3,y3]=p(r,a2),[x4,y4]=p(r,a1);return`M${x1} ${y1}A${R} ${R} 0 ${L} 1 ${x2} ${y2}L${x3} ${y3}A${r} ${r} 0 ${L} 0 ${x4} ${y4}Z`};
  const segs=items.map((it,i)=>{const a1=a0,a2=a0+Math.max(.0001,it.v/tot*Math.PI*2-.025);a0+=it.v/tot*Math.PI*2;return`<path d="${arc(a1,a2)}" fill="${it.c}" data-i="${i}" class="dseg"/>`}).join('');
  el.innerHTML=`<div class="dn"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size/2}" cy="${size/2}" r="${(R+r)/2}" fill="none" stroke="var(--line)" stroke-width="${th}"/>${segs}
    ${center?`<text x="50%" y="${size/2+2}" text-anchor="middle" class="dn-v">${center.v}</text><text x="50%" y="${size/2+20}" text-anchor="middle" class="dn-l">${esc(center.l)}</text>`:''}</svg>
    ${legend?`<div class="dn-lg">${items.map((it,i)=>`<div data-i="${i}"><i style="background:${it.c}"></i><span>${esc(it.n)}</span><b class="num">${it.v}</b><em class="num">${(it.v/tot*100).toFixed(1)}%</em></div>`).join('')}</div>`:''}</div>`;
  el.querySelectorAll('[data-i]').forEach(s=>{const it=items[+s.dataset.i];s.addEventListener('mousemove',e=>showTip(e,`<div class="h">${esc(it.n)}</div><b class="num">${it.v}</b>（${(it.v/tot*100).toFixed(1)}%）`));s.addEventListener('mouseleave',hideTip);if(onClick){s.style.cursor='pointer';s.addEventListener('click',()=>{hideTip();onClick(it)})}})}
/** 可点击横向堆叠条：rows [{n,vals:[..],extra}]，series [{n,c}] */
export function hstack(el,{rows,series,onClick,lw=150,right}){const max=Math.max(...rows.map(r=>r.vals.reduce((a,b)=>a+b,0)));
  el.innerHTML=`<div class="hs">${rows.map((r,i)=>{const t=r.vals.reduce((a,b)=>a+b,0);return`<div class="hs-r" data-i="${i}"><span class="hs-n" style="width:${lw}px">${esc(r.n)}</span><div class="hs-b"><div class="hs-in" style="width:${t/max*100}%">${r.vals.map((v,k)=>v?`<i style="flex:${v};background:${series[k].c}" title="${series[k].n} ${v}"></i>`:'').join('')}</div></div><span class="hs-x">${right?right(r):t}</span></div>`}).join('')}</div>
    <div class="legend">${series.map(s=>`<span><i style="background:${s.c}"></i>${esc(s.n)}</span>`).join('')}</div>`;
  if(onClick)el.querySelectorAll('.hs-r').forEach(d=>{d.style.cursor='pointer';d.onclick=()=>onClick(rows[+d.dataset.i])})}
/** 柱线组合图：bars [{n,c,values}]，lines [{n,c,values}]，单一纵轴（同量纲） */
export function combo(el,{x,bars,lines,h=240,unit=''}){const W=el.clientWidth||600,H=h,m={l:40,r:14,t:14,b:28},iw=W-m.l-m.r,ih=H-m.t-m.b;
  const mx=Math.max(...bars.flatMap(b=>b.values),...lines.flatMap(l=>l.values));const max=Math.ceil(mx/10)*10||10;const bw=iw/x.length;const Y=v=>m.t+ih-v/max*ih;const X=i=>m.l+bw*i+bw/2;
  let s=`<svg class="chart" viewBox="0 0 ${W} ${H}" height="${H}">`;for(let i=0;i<=4;i++){const v=max/4*i;s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#1b3253"/><text x="${m.l-6}" y="${Y(v)+4}" text-anchor="end" font-size="12" fill="#7084a3">${Math.round(v)}</text>`}
  const step=Math.ceil(x.length/10);x.forEach((l,i)=>{if(i%step===0)s+=`<text x="${X(i)}" y="${H-8}" text-anchor="middle" font-size="12" fill="#7084a3">${esc(l)}</text>`});
  const gw=Math.min(22,bw*.7)/bars.length;bars.forEach((b,k)=>b.values.forEach((v,i)=>{s+=`<rect x="${X(i)-gw*bars.length/2+k*gw}" y="${Y(v)}" width="${gw-1}" height="${ih+m.t-Y(v)}" rx="2" fill="${b.c}" opacity=".85"/>`}));
  lines.forEach(l=>{s+=`<polyline points="${l.values.map((v,i)=>`${X(i)},${Y(v)}`).join(' ')}" fill="none" stroke="${l.c}" stroke-width="2"/>`+l.values.map((v,i)=>`<circle cx="${X(i)}" cy="${Y(v)}" r="3" fill="${l.c}"/>`).join('')});
  s+=x.map((_,i)=>`<rect class="ch-hit" data-i="${i}" x="${m.l+bw*i}" y="${m.t}" width="${bw}" height="${ih}" fill="transparent"/>`).join('')+'</svg>';
  el.innerHTML=`<div class="legend" style="margin-bottom:6px">${bars.map(b=>`<span><i style="background:${b.c}"></i>${esc(b.n)}</span>`).join('')}${lines.map(l=>`<span><i style="background:${l.c};height:3px"></i>${esc(l.n)}</span>`).join('')}</div>`+s;
  el.querySelectorAll('.ch-hit').forEach(r=>{const i=+r.dataset.i;r.addEventListener('mousemove',e=>showTip(e,`<div class="h">${esc(x[i])}</div>${[...bars,...lines].map(b=>`<div>${esc(b.n)} <b class="num">${b.values[i]}</b> ${unit}</div>`).join('')}`));r.addEventListener('mouseleave',hideTip)})}
/** 排名条 */
export function rank(el,{rows,c='#2f8cff',unit='',onClick}){const max=Math.max(...rows.map(r=>r.v));el.innerHTML=`<div class="rk">${rows.map((r,i)=>`<div class="rk-r" data-i="${i}"><b class="rk-i num ${i<3?'top':''}">${i+1}</b><span class="rk-n">${esc(r.n)}</span><div class="rk-b"><i style="width:${r.v/max*100}%;background:${c}"></i></div><span class="num rk-v">${r.v}${unit}</span></div>`).join('')}</div>`;
  if(onClick)el.querySelectorAll('.rk-r').forEach(d=>{d.style.cursor='pointer';d.onclick=()=>onClick(rows[+d.dataset.i])})}
export const trendTag=(d,goodDown=false)=>{if(d==null)return'';const up=d>0;const good=goodDown?!up:up;return`<span class="tr ${d===0?'':good?'tg':'tb'}">${d===0?'持平':(up?'▲ ':'▼ ')+Math.abs(d)+'%'}</span>`};

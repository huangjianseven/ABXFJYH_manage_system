// 驾驶舱公共组件（舞台缩放坐标系）
export const $=(s,r=document)=>r.querySelector(s);
export const $$=(s,r=document)=>[...r.querySelectorAll(s)];
export const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const pad=n=>String(n).padStart(2,'0');
export const fmtT=d=>`${d.getMonth()+1}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const fmtTS=d=>`${fmtT(d)}:${pad(d.getSeconds())}`;
export const hm=d=>`${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const fmtN=n=>Number(n).toLocaleString('zh-CN');
export const pct=(a,b)=>b?a/b*100:0;
export const lvTag=l=>`<span class="tag lv${l}">${['','重大','较大','一般','低'][l]}风险</span>`;
export const tag=(t,c='lv4')=>`<span class="tag ${c}">${esc(t)}</span>`;
export const stTag=s=>tag(s,{待核实:'lv3',待派发:'lv2',待接收:'lv2',处理中:'lv4',待复核:'cy',已闭环:'ok'}[s]||'lv4');

export let SCALE=1,SW=1920,SH=1080;
export function fit(){const st=$('#stage');SCALE=Math.min(innerWidth/1920,innerHeight/1080);SW=innerWidth/SCALE;SH=innerHeight/SCALE;
  st.style.width=SW+'px';st.style.height=SH+'px';st.style.transform=`scale(${SCALE})`}
const tip=()=>$('#tip');
export function showTip(e,html){const t=tip();t.innerHTML=html;t.style.display='block';const b=$('#stage').getBoundingClientRect();
  let x=(e.clientX-b.left)/SCALE+14,y=(e.clientY-b.top)/SCALE+14;const w=t.offsetWidth,h=t.offsetHeight;if(x+w>SW-10)x-=w+28;if(y+h>SH-10)y-=h+28;t.style.left=x+'px';t.style.top=y+'px'}
export const hideTip=()=>{tip().style.display='none'};
document.addEventListener('mousemove',e=>{const el=e.target.closest('[data-tip]');if(el){const p=el.dataset.tip.split('|');showTip(e,`<div class="h">${esc(p[0])}</div>${p.slice(1).map(x=>`<div>${esc(x)}</div>`).join('')}`)}else if(!e.target.closest('[data-keep-tip]'))hideTip()});
let tt;export function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(tt);tt=setTimeout(()=>t.style.display='none',2800)}

/* ---------- 抽屉与弹窗（叠在舞台内） ---------- */
const stack=[];
export function drawer(id,{title,sub='',body,foot='',width=600}){let d=$('#'+id);if(!d){d=document.createElement('aside');d.id=id;d.className='drw';$('#stage').appendChild(d)}
  d.style.width=width+'px';d.innerHTML=`<div class="dw-h"><div class="ti">${title}</div>${sub?`<div class="sub">${sub}</div>`:''}<button class="x" data-x="${id}" aria-label="关闭">×</button></div><div class="dw-b">${body}</div>${foot?`<div class="dw-f">${foot}</div>`:''}`;
  requestAnimationFrame(()=>d.classList.add('open'));return d}
export const closeDrawer=id=>{const d=$('#'+id);if(d)d.classList.remove('open')};
export function modal({title,body,foot,width=720}){const m=document.createElement('div');m.className='mdl-mask';m.innerHTML=`<div class="mdl" style="width:${width}px"><div class="mh">${title}<button class="x" data-mx aria-label="关闭">×</button></div><div class="mb">${body}</div>${foot?`<div class="mf">${foot}</div>`:''}</div>`;
  $('#stage').appendChild(m);stack.push(m);const close=()=>{m.remove();const i=stack.indexOf(m);if(i>=0)stack.splice(i,1);m.onclose&&m.onclose()};m.close=close;
  m.addEventListener('click',e=>{if(e.target===m||e.target.closest('[data-mx]'))close()});return m}
document.addEventListener('click',e=>{const x=e.target.closest('[data-x]');if(x)closeDrawer(x.dataset.x)});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(stack.length)stack[stack.length-1].close();else $$('.drw.open').forEach(d=>d.classList.remove('open'))});

/* ---------- 小图表 ---------- */
const nice=v=>{if(v<=0)return 1;const e=Math.pow(10,Math.floor(Math.log10(v)));const f=v/e;return(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*e};
export function lineBars(el,{labels,values,unit='条',partial,color='#338ced',h=140,line=true}){const W=el.clientWidth||400,H=h,m={l:34,r:10,t:16,b:24},iw=W-m.l-m.r,ih=H-m.t-m.b;const max=nice(Math.max(...values)*1.1);
  const bw=iw/labels.length,Y=v=>m.t+ih-v/max*ih;let s=`<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}">`;
  for(let i=0;i<=2;i++){const v=max/2*i;s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#1a3157"/><text x="${m.l-6}" y="${Y(v)+4}" text-anchor="end" font-size="12" fill="#66799a">${Math.round(v)}</text>`}
  labels.forEach((l,i)=>{const x=m.l+i*bw+bw*.22,w=bw*.56;const last=i===labels.length-1;s+=`<rect x="${x}" y="${Y(values[i])}" width="${w}" height="${ih-(Y(values[i])-m.t)}" rx="3" fill="${color}" opacity="${last?1:.55}" data-tip="${last&&partial?partial:l}|${values[i]} ${unit}"/>
    <text x="${x+w/2}" y="${H-8}" text-anchor="middle" font-size="12" fill="#9db0cc">${l}</text>${last?`<text x="${x+w/2}" y="${Y(values[i])-5}" text-anchor="middle" font-size="13" fill="#e8f0fb" font-weight="600">${values[i]}</text>`:''}`});
  if(line){const pts=values.slice(0,-1).map((v,i)=>`${m.l+i*bw+bw/2},${Y(v)}`).join(' ');s+=`<polyline points="${pts}" fill="none" stroke="#7fd6ff" stroke-width="2"/>`}
  el.innerHTML=s+'</svg>'}
export function hbars(el,{items,unit='条',color='#338ced',onClick,active}){const max=Math.max(1,...items.map(i=>i[1]));
  el.innerHTML=items.map(([n,v],i)=>`<div class="hb ${active===n?'on':''}" data-hb="${i}" data-tip="${esc(n)}|${v} ${unit}"><span class="n">${esc(n)}</span><span class="b"><i style="width:${Math.max(1.5,v/max*100)}%;background:${color}"></i></span><b class="num">${v}</b></div>`).join('');
  if(onClick)$$('[data-hb]',el).forEach(d=>d.onclick=()=>onClick(items[+d.dataset.hb][0]))}
export function sensorChart(el,{values,thr,unit,color='#36c5ff',labels}){const W=el.clientWidth||520,H=180,m={l:40,r:12,t:14,b:24},iw=W-m.l-m.r,ih=H-m.t-m.b;
  const max=nice(Math.max(...values,thr||0)*1.15),min=Math.min(0,...values);const X=i=>m.l+i/(values.length-1)*iw,Y=v=>m.t+ih-(v-min)/(max-min)*ih;
  let s=`<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}">`;for(let i=0;i<=3;i++){const v=min+(max-min)/3*i;s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#1a3157"/><text x="${m.l-6}" y="${Y(v)+4}" text-anchor="end" font-size="12" fill="#66799a">${+v.toFixed(1)}</text>`}
  if(thr!=null)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(thr)}" y2="${Y(thr)}" stroke="#dc3c3d" stroke-dasharray="5 4"/><text x="${W-m.r}" y="${Y(thr)-5}" text-anchor="end" font-size="12" fill="#ff8a8a">阈值 ${thr} ${unit}</text>`;
  s+=`<polyline points="${values.map((v,i)=>X(i)+','+Y(v)).join(' ')}" fill="none" stroke="${color}" stroke-width="2"/>`;
  (labels||[]).forEach((l,i)=>{if(i%Math.ceil(labels.length/6)===0)s+=`<text x="${X(i)}" y="${H-6}" text-anchor="middle" font-size="12" fill="#66799a">${l}</text>`});el.innerHTML=s+'</svg>'}

// 公共组件
export const $=(s,r=document)=>r.querySelector(s);
export const $$=(s,r=document)=>[...r.querySelectorAll(s)];
export const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const pad=n=>String(n).padStart(2,'0');
export const fmtT=d=>`${d.getMonth()+1}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const fmtD=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export const fmtDT=d=>`${fmtD(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const fmtN=n=>Number(n).toLocaleString('zh-CN');
export const pct=(a,b)=>b?a/b*100:0;

export const tag=(t,tone='neutral')=>`<span class="tag t-${tone}">${esc(t)}</span>`;
export const dot=c=>`<span class="dot" style="background:${c}"></span>`;
export const prog=(v,color)=>`<div class="prog"><div class="b"><i style="width:${Math.max(0,Math.min(100,v))}%;${color?`background:${color}`:''}"></i></div><span class="num" style="font-size:13px;color:var(--text2);width:40px">${Math.round(v)}%</span></div>`;
export const ICON={
  search:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  ext:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  refresh:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg>',
  plus:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>',
  export:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>',
  send:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12 20 4l-6 16-3-7z"/></svg>',
  lock:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
};

/* ---------- toast / tooltip ---------- */
let tt;export function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(tt);tt=setTimeout(()=>t.style.display='none',2600)}
const tip=()=>$('#tip');
export function showTip(e,html){const t=tip();t.innerHTML=html;t.style.display='block';let x=e.clientX+14,y=e.clientY+14;const w=t.offsetWidth,h=t.offsetHeight;
  if(x+w>innerWidth-8)x-=w+28;if(y+h>innerHeight-8)y-=h+28;t.style.left=x+'px';t.style.top=y+'px'}
export const hideTip=()=>tip().style.display='none';
document.addEventListener('mousemove',e=>{const el=e.target.closest('[data-tip]');if(el){const p=el.dataset.tip.split('|');showTip(e,`<div class="h">${esc(p[0])}</div>${p.slice(1).map(x=>`<div>${esc(x)}</div>`).join('')}`)}else if(!e.target.closest('[data-keep-tip]'))hideTip()});

/* ---------- drawer / modal ---------- */
const mask=()=>$('#mask');
export function openDrawer({title,tags='',sub='',body,foot='',width}){const d=$('#drawer');d.style.width=width?width+'px':'';
  d.innerHTML=`<div class="dh"><h3>${title}</h3>${tags||sub?`<div class="dsub">${tags}${sub?`<span>${sub}</span>`:''}</div>`:''}<button class="x" data-close aria-label="关闭">×</button></div><div class="db">${body}</div>${foot?`<div class="df">${foot}</div>`:''}`;
  d.classList.add('on');mask().classList.add('on');return d}
export function closeDrawer(){$('#drawer').classList.remove('on');$('#modal').classList.remove('on');mask().classList.remove('on')}
export function openModal({title,body,foot}){const m=$('#modal');m.innerHTML=`<div class="mh">${title}<button class="x" data-close aria-label="关闭">×</button></div><div class="mb">${body}</div><div class="mf">${foot||'<button class="btn" data-close>关闭</button>'}</div>`;
  m.classList.add('on');mask().classList.add('on');return m}
export function confirmBox(title,text,okText,onOk){const m=openModal({title,body:text,foot:`<button class="btn" data-close>取消</button><button class="btn pri" id="mOk">${okText}</button>`});
  $('#mOk').onclick=()=>{closeDrawer();onOk&&onOk()}}
document.addEventListener('click',e=>{if(e.target.closest('[data-close]')||e.target.id==='mask')closeDrawer()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawer()});

/* ---------- kpis ---------- */
export const kpis=items=>`<div class="kpis">${items.map((k,i)=>`<div class="kpi ${k.tone||''} ${k.click?'click':''} ${k.on?'on':''}" ${k.click?`data-kpi="${k.click}"`:''}>
  <div class="l">${k.icon||''}${esc(k.l)}</div><div class="v num">${k.v}<small>${k.u||''}</small></div>${k.s!=null?`<div class="s">${k.s}</div>`:''}</div>`).join('')}</div>`;

/* ---------- filters ---------- */
// fields: [{k,l,type:'select'|'text'|'date',opts:[], ph}]
export function filterBar(fields,extra=''){return`<div class="filters">${fields.map(f=>f.type==='text'?
  `<label class="fld search">${ICON.search}<input data-f="${f.k}" placeholder="${esc(f.ph||'搜索')}" value="${esc(f.v||'')}"></label>`:
  f.type==='date'?`<label class="fld">${esc(f.l)}<input type="date" data-f="${f.k}" value="${f.v||''}"></label>`:
  `<label class="fld">${esc(f.l)}<select data-f="${f.k}"><option value="">全部</option>${f.opts.map(o=>`<option ${o===f.v?'selected':''}>${esc(o)}</option>`).join('')}</select></label>`).join('')}
  <span class="sp"></span><button class="btn sm" data-reset>重置</button>${extra}</div>`}
export function bindFilters(root,onChange){const vals={};const read=()=>{$$('[data-f]',root).forEach(i=>vals[i.dataset.f]=i.value.trim());onChange({...vals})};
  $$('[data-f]',root).forEach(i=>i.addEventListener(i.tagName==='INPUT'&&i.type!=='date'?'input':'change',read));
  const r=$('[data-reset]',root);if(r)r.onclick=()=>{$$('[data-f]',root).forEach(i=>i.value='');read()};read()}

/* ---------- table with pagination ---------- */
// cfg:{cols:[{t,k,w,r,align}],rows,pageSize,onRow,rowKey,empty,selected}
export function mountTable(el,cfg){let page=1;const ps=cfg.noPager?1e9:(cfg.pageSize||10);
  function draw(){const rows=cfg.rows;const pages=Math.max(1,Math.ceil(rows.length/ps));if(page>pages)page=pages;
    const slice=rows.slice((page-1)*ps,page*ps);
    el.innerHTML=`<div class="tbl-wrap"><table class="tbl"><thead><tr>${cfg.cols.map(c=>`<th class="${c.align==='r'?'r':''}" ${c.w?`style="width:${c.w}px"`:''}>${c.t}</th>`).join('')}</tr></thead>
    <tbody>${slice.length?slice.map((r,i)=>`<tr class="${cfg.onRow?'rw':''} ${cfg.selected&&cfg.selected(r)?'sel':''}" data-i="${(page-1)*ps+i}">${cfg.cols.map(c=>`<td class="${c.align==='r'?'r':''}">${c.r?c.r(r):esc(r[c.k])}</td>`).join('')}</tr>`).join(''):
      `<tr><td colspan="${cfg.cols.length}"><div class="empty">${cfg.empty||'暂无数据'}</div></td></tr>`}</tbody></table>
    ${cfg.noPager?'':`<div class="pager"><span>共 <b class="num">${rows.length}</b> 条</span><div class="pg"><button data-p="${page-1}" ${page<=1?'disabled':''}>‹</button>${pagesList(page,pages).map(p=>p==='…'?'<button disabled>…</button>':`<button data-p="${p}" class="${p===page?'on':''}">${p}</button>`).join('')}<button data-p="${page+1}" ${page>=pages?'disabled':''}>›</button></div></div>`}</div>`;
    $$('[data-p]',el).forEach(b=>b.onclick=()=>{page=+b.dataset.p;draw()});
    if(cfg.onRow)$$('tr.rw',el).forEach(tr=>tr.onclick=e=>{if(e.target.closest('button,a'))return;cfg.onRow(rows[+tr.dataset.i],tr)});
    cfg.after&&cfg.after(el)}
  draw();return{set(rows){cfg.rows=rows;page=1;draw()},redraw:draw}}
function pagesList(p,n){if(n<=7)return[...Array(n)].map((_,i)=>i+1);const a=[1];if(p>3)a.push('…');for(let i=Math.max(2,p-1);i<=Math.min(n-1,p+1);i++)a.push(i);if(p<n-2)a.push('…');a.push(n);return a}

/* ---------- charts (SVG) ---------- */
const NS='http://www.w3.org/2000/svg';
function niceMax(v){if(v<=0)return 1;const e=Math.pow(10,Math.floor(Math.log10(v)));const f=v/e;return(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*e}
// series:[{name,color,values}] ; x: labels
export function lineChart(el,{x,series,h=220,unit='',area=false,yMax,dots=false}){const W=el.clientWidth||600,H=h;const m={l:44,r:16,t:14,b:28},iw=W-m.l-m.r,ih=H-m.t-m.b;
  const max=yMax||niceMax(Math.max(...series.flatMap(s=>s.values)));const X=i=>m.l+(x.length===1?iw/2:i/(x.length-1)*iw),Y=v=>m.t+ih-v/max*ih;
  let s=`<svg class="chart" viewBox="0 0 ${W} ${H}" height="${H}">`;
  for(let i=0;i<=4;i++){const v=max/4*i;s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#1b3253"/><text x="${m.l-8}" y="${Y(v)+4}" text-anchor="end" font-size="12" fill="#7084a3">${max<2?+v.toFixed(2):+v.toFixed(1)}</text>`}
  const step=Math.ceil(x.length/8);x.forEach((l,i)=>{if(i%step===0||i===x.length-1)s+=`<text x="${X(i)}" y="${H-8}" text-anchor="middle" font-size="12" fill="#7084a3">${esc(l)}</text>`});
  series.forEach(se=>{const pts=se.values.map((v,i)=>`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
    if(area)s+=`<polygon points="${X(0)},${Y(0)} ${pts} ${X(x.length-1)},${Y(0)}" fill="${se.color}" opacity=".12"/>`;
    s+=`<polyline points="${pts}" fill="none" stroke="${se.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;if(dots&&x.length<=31)s+=se.values.map((v,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="3" fill="#0d1c32" stroke="${se.color}" stroke-width="2"/>`).join('')});
  s+=`<line class="cx" y1="${m.t}" y2="${m.t+ih}" stroke="#a7b8d2" stroke-dasharray="3 3" opacity="0"/>`;
  series.forEach((se,k)=>s+=`<circle class="cd${k}" r="4" fill="${se.color}" stroke="#0d1c32" stroke-width="2" opacity="0"/>`);
  s+=`<rect class="hit" x="${m.l}" y="${m.t}" width="${iw}" height="${ih}" fill="transparent"/></svg>`;
  el.innerHTML=(series.length>1?`<div class="legend" style="margin-bottom:6px">${series.map(se=>`<span><i style="background:${se.color};height:3px"></i>${esc(se.name)}</span>`).join('')}</div>`:'')+s;
  const svg=el.querySelector('svg'),hit=svg.querySelector('.hit'),cx=svg.querySelector('.cx');hit.setAttribute('data-keep-tip','');
  hit.addEventListener('mousemove',e=>{const r=svg.getBoundingClientRect();const px=(e.clientX-r.left)/r.width*W;const i=Math.max(0,Math.min(x.length-1,Math.round((px-m.l)/iw*(x.length-1))));
    cx.setAttribute('x1',X(i));cx.setAttribute('x2',X(i));cx.setAttribute('opacity',1);
    series.forEach((se,k)=>{const c=svg.querySelector('.cd'+k);c.setAttribute('cx',X(i));c.setAttribute('cy',Y(se.values[i]));c.setAttribute('opacity',1)});
    showTip(e,`<div class="h">${esc(x[i])}</div>${series.map(se=>`<div><span style="display:inline-block;width:10px;height:3px;background:${se.color};vertical-align:middle;margin-right:6px"></span>${esc(se.name)} <b class="num">${se.values[i]}</b> ${unit}</div>`).join('')}`)});
  hit.addEventListener('mouseleave',()=>{cx.setAttribute('opacity',0);series.forEach((_,k)=>svg.querySelector('.cd'+k).setAttribute('opacity',0));hideTip()})}
// bars: vertical grouped/stacked
export function barChart(el,{x,series,h=220,unit='',stacked=false,horizontal=false}){const W=el.clientWidth||600;
  if(horizontal){const rowH=30,H=x.length*rowH+20;const lw=96,rw=56,iw=W-lw-rw;const tot=x.map((_,i)=>stacked?series.reduce((t,s)=>t+s.values[i],0):Math.max(...series.map(s=>s.values[i])));const max=niceMax(Math.max(...tot));
    let s=`<svg class="chart" viewBox="0 0 ${W} ${H}" height="${H}">`;
    x.forEach((l,i)=>{const y=10+i*rowH;s+=`<text x="${lw-10}" y="${y+15}" text-anchor="end" font-size="13" fill="#a7b8d2">${esc(l)}</text>`;let acc=0;
      series.forEach((se,k)=>{const v=se.values[i];const w=v/max*iw;const xx=lw+(stacked?acc:0);s+=`<rect x="${xx}" y="${stacked?y+4:y+4+k*(18/series.length)}" width="${Math.max(0,w-(stacked&&k<series.length-1?2:0))}" height="${stacked?14:18/series.length-1}" rx="3" fill="${se.color}" data-tip="${esc(l)}|${esc(se.name)}：${v} ${unit}"/>`;acc+=w});
      s+=`<text x="${lw+(stacked?acc:Math.max(...series.map(se=>se.values[i]))/max*iw)+6}" y="${y+15}" font-size="13" fill="#e8f0fb" class="num">${tot[i]}</text>`});
    el.innerHTML=(series.length>1?legend(series):'')+s+'</svg>';return}
  const H=h,m={l:40,r:10,t:14,b:30},iw=W-m.l-m.r,ih=H-m.t-m.b;const tot=x.map((_,i)=>stacked?series.reduce((t,s)=>t+s.values[i],0):Math.max(...series.map(s=>s.values[i])));
  const max=niceMax(Math.max(...tot));const bw=iw/x.length;const Y=v=>m.t+ih-v/max*ih;
  let s=`<svg class="chart" viewBox="0 0 ${W} ${H}" height="${H}">`;
  for(let i=0;i<=4;i++){const v=max/4*i;s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#1b3253"/><text x="${m.l-6}" y="${Y(v)+4}" text-anchor="end" font-size="12" fill="#7084a3">${+v.toFixed(1)}</text>`}
  const step=Math.ceil(x.length/12);
  x.forEach((l,i)=>{const cx=m.l+i*bw;if(i%step===0)s+=`<text x="${cx+bw/2}" y="${H-10}" text-anchor="middle" font-size="12" fill="#7084a3">${esc(l)}</text>`;
    const gw=Math.min(36,bw*.62);let acc=0;series.forEach((se,k)=>{const v=se.values[i];const bh=v/max*ih;
      if(stacked){s+=`<rect x="${cx+(bw-gw)/2}" y="${Y(acc+v)+(k?1:0)}" width="${gw}" height="${Math.max(0,bh-(k?1:0))}" ${k===series.length-1?'rx="3"':''} fill="${se.color}" data-tip="${esc(l)}|${esc(se.name)}：${v} ${unit}"/>`;acc+=v}
      else{const w=gw/series.length;s+=`<rect x="${cx+(bw-gw)/2+k*w}" y="${Y(v)}" width="${w-2}" height="${bh}" rx="3" fill="${se.color}" data-tip="${esc(l)}|${esc(se.name)}：${v} ${unit}"/>`}})});
  el.innerHTML=(series.length>1?legend(series):'')+s+'</svg>'}
const legend=series=>`<div class="legend" style="margin-bottom:6px">${series.map(se=>`<span><i style="background:${se.color}"></i>${esc(se.name)}</span>`).join('')}</div>`;
export const stackBar=(parts,tot)=>`<div class="stack">${parts.filter(p=>p.v>0).map(p=>`<i style="flex:${Math.max(p.v,tot*.015)};background:${p.c}" data-tip="${esc(p.n)}|${p.v}（${pct(p.v,tot).toFixed(1)}%）"></i>`).join('')}</div>`;

/* ---------- tree ---------- */
// nodes:[{id,label,children,icon,meta}]
export function mountTree(el,nodes,{onSelect,open=new Set(),selected}={}){let sel=selected;
  const draw=()=>{const rec=ns=>ns.map(n=>`<div><div class="n ${sel===n.id?'on':''}" data-id="${n.id}"><span class="car">${n.children?.length?(open.has(n.id)?'▾':'▸'):''}</span>${n.icon||''}<span>${esc(n.label)}</span>${n.meta?`<span class="muted" style="margin-left:auto;font-size:12px">${n.meta}</span>`:''}</div>${n.children?.length&&open.has(n.id)?`<div class="ch">${rec(n.children)}</div>`:''}</div>`).join('');
    el.innerHTML=`<div class="tree">${rec(nodes)}</div>`;
    $$('.n',el).forEach(d=>d.onclick=()=>{const id=d.dataset.id;const node=find(nodes,id);if(node.children?.length){open.has(id)?open.delete(id):open.add(id)}sel=id;draw();onSelect&&onSelect(node)})};
  const find=(ns,id)=>{for(const n of ns){if(n.id===id)return n;if(n.children){const f=find(n.children,id);if(f)return f}}};draw();return{select(id){sel=id;draw()}}}

/* ---------- misc ---------- */
export function tabs(items,on,attr='data-tab'){return`<div class="tabs">${items.map(([k,l,c])=>`<button ${attr}="${k}" class="${k===on?'on':''}">${esc(l)}${c!=null?`<span class="c num">${c}</span>`:''}</button>`).join('')}</div>`}
export function card(title,body,ex='',cls=''){return`<div class="card ${cls}"><div class="hd"><h2>${title}</h2><div class="ex">${ex}</div></div><div class="bd">${body}</div></div>`}
export const kv=rows=>`<div class="kv">${rows.map(([k,v,full])=>`<div class="${full?'full':''}"><span>${esc(k)}</span><span>${v}</span></div>`).join('')}</div>`;
export const timeline=items=>`<div class="tl">${items.map(i=>`<div class="e ${i.s||'done'}"><div>${i.h}</div><div class="t">${i.t||''}</div></div>`).join('')}</div>`;
export const steps=(list,cur)=>`<div class="steps">${list.map((s,i)=>`<div class="s ${i<cur?'done':i===cur?'cur':''}">${esc(s)}</div>`).join('')}</div>`;

/* ---------- page head ---------- */
export const head=(title,desc='',acts='',crumb='')=>`<div class="ph"><div>${crumb?`<div class="crumb">${crumb}</div>`:''}<h1>${esc(title)}</h1>${desc?`<div class="desc">${desc}</div>`:''}</div><div class="acts">${acts}</div></div>`;
export function dueText(d,now=new Date()){const m=Math.round((d-now)/60000);if(m<0){const a=-m;return{t:`已超期 ${a>=1440?Math.floor(a/1440)+' 天':a>=60?Math.floor(a/60)+' 小时':a+' 分钟'}`,c:'over'}}
  if(m<1440)return{t:`剩余 ${m>=60?Math.floor(m/60)+' 小时 ':''}${m%60} 分钟`,c:m<240?'near':''};return{t:`${d.getMonth()+1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())} 截止`,c:''}}
export function listPager(el,items,ps,renderItem,after){let page=1;const draw=()=>{const pages=Math.max(1,Math.ceil(items.length/ps));if(page>pages)page=pages;const sl=items.slice((page-1)*ps,page*ps);
  el.innerHTML=`<div class="card" style="overflow:hidden">${sl.length?sl.map(renderItem).join(''):'<div class="empty">没有符合条件的事项</div>'}
  <div class="pager"><span>共 <b class="num">${items.length}</b> 条</span><div class="pg"><button data-p="${page-1}" ${page<=1?'disabled':''}>‹</button>${pagesList(page,pages).map(p=>p==='…'?'<button disabled>…</button>':`<button data-p="${p}" class="${p===page?'on':''}">${p}</button>`).join('')}<button data-p="${page+1}" ${page>=pages?'disabled':''}>›</button></div></div></div>`;
  $$('[data-p]',el).forEach(b=>b.onclick=()=>{page=+b.dataset.p;draw()});after&&after(el,sl)};draw();return{set(n){items=n;page=1;draw()}}}

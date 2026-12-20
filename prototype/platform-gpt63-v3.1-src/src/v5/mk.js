// v3 监测页面公共部件：系统图标、指标卡、面板、组织/场所筛选、自动刷新、路由参数
import {$,$$,esc} from '../ui.js';
import {SITES,CITIES,COUNTIES,NOW} from '../store.js';
export const pad=n=>String(n).padStart(2,'0');
export const hms=(d=new Date())=>`${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
export const hm=d=>`${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const mdhm=d=>`${pad(d.getMonth()+1)}-${pad(d.getDate())} ${hm(d)}`;
/* 8 个专业图层（一张图） */
export const LAYERS=[
 {k:'video',l:'视频监控',dev:['视频监控'],pg:'m01',c:'#36c5ff'},
 {k:'fire',l:'消防主机',dev:['火灾报警'],pg:'m03',c:'#ff6b5a'},
 {k:'water',l:'消防水系统',dev:['消防水'],pg:'m04',c:'#3aa0ff'},
 {k:'elec',l:'电气火灾及可燃气体',dev:['电气火灾','可燃气体'],pg:'m05',c:'#fbb315'},
 {k:'perim',l:'周界防护',dev:['周界围栏'],pg:'m06',c:'#4fe0c0'},
 {k:'access',l:'人车物通行',dev:['门禁道闸'],pg:'m07',c:'#8b7cf6'},
 {k:'key',l:'重点防火部位',dev:['重点部位'],pg:'m08',c:'#f18a59'},
 {k:'ess',l:'储能设施消防',dev:['储能消防'],pg:'m09',c:'#16b34a'}];
export const IP={
 video:'<path d="M3 7h11v10H3z"/><path d="m14 10 6-3v10l-6-3"/>',
 fire:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6M9 11h6"/><circle cx="12" cy="16" r="1.6"/>',
 water:'<path d="M12 3c3 4.5 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 3-6.5 6-11z"/>',
 elec:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
 perim:'<path d="M4 21V7l2-3 2 3v14M10 21V7l2-3 2 3v14M16 21V7l2-3 2 3v14M3 11h18M3 16h18"/>',
 access:'<circle cx="8" cy="6" r="2.5"/><path d="M5 21v-6l-1-4h8l-1 4v6"/><path d="M15 12h6v6h-6zM14 18h8"/>',
 key:'<path d="M12 3c2.5 3.5 6 6 6 10.5A6 6 0 0 1 6 13.5c0-2 1-3.6 2-4.7.4 2 1.4 3 2.4 3.3C10 9 11 6 12 3z"/>',
 ess:'<rect x="4" y="6" width="16" height="13" rx="1.5"/><path d="M9 3v3M15 3v3M10 10l-1.5 3h3L10 16M14 10v6"/>',
 host:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8v5H8z"/><path d="M8 15h2M12 15h4M8 18h8"/>',
 pump:'<circle cx="10" cy="13" r="5"/><path d="M15 13h6M10 8V4h4M10 13l3-2"/>',
 valve:'<path d="M3 8v8l9-4zM21 8v8l-9-4zM12 12V5M9 5h6"/>',
 gauge:'<circle cx="12" cy="13" r="8"/><path d="m12 13 4-4"/><path d="M8 18h8"/>',
 cam:'<path d="M3 8h12v8H3z"/><path d="m15 11 5-3v8l-5-3"/><circle cx="8" cy="12" r="2"/>',
 alert:'<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17h.01"/>',
 temp:'<path d="M10 4a2 2 0 1 1 4 0v10a4 4 0 1 1-4 0z"/><path d="M12 9v7"/>',
 smoke:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
 ai:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 15l2-6 2 6M9 13h2M15 9v6"/>',
 site:'<path d="M3 21V9l9-6 9 6v12z"/><path d="M9 21v-6h6v6"/>',
 dev:'<rect x="4" y="4" width="16" height="12" rx="1"/><path d="M8 20h8M12 16v4"/>',
 ok:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 off:'<circle cx="12" cy="12" r="9"/><path d="M5.5 5.5l13 13"/>',
 shield:'<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
 bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
 wave:'<path d="M3 12h3l3-7 4 14 3-7h5"/>',
 person:'<circle cx="12" cy="7" r="3"/><path d="M6 21v-3a6 6 0 0 1 12 0v3"/>',
 car:'<path d="M5 16h14v-4l-2-5H7l-2 5z"/><circle cx="8" cy="17" r="1.6"/><circle cx="16" cy="17" r="1.6"/>',
 box:'<path d="M3 8 12 3l9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
 cube:'<path d="M12 3 3 8v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
 list:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
 refresh:'<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
 loc:'<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 back:'<path d="M15 6l-6 6 6 6"/>',
 play:'<path d="M7 5v14l12-7z"/>',pause:'<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>',
 full:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',
 grid1:'<rect x="4" y="4" width="16" height="16" rx="1"/>',grid4:'<path d="M4 4h16v16H4zM12 4v16M4 12h16"/>',grid9:'<path d="M4 4h16v16H4zM9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16"/>',
 star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
 fan:'<circle cx="12" cy="12" r="2"/><path d="M12 10c0-4 1-6 3-6s2 3-1 6M14 12c4 0 6 1 6 3s-3 2-6-1M12 14c0 4-1 6-3 6s-2-3 1-6M10 12c-4 0-6-1-6-3s3-2 6 1"/>',
 door:'<path d="M5 21V3h11v18M16 21h3M12 12h.01"/>',bell:'<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 21h4"/>',
 spk:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',spray:'<path d="M12 3v6M8 9h8l-1 4H9zM7 17l-1 3M12 17v4M17 17l1 3"/>',
 cut:'<path d="M4 12h16M12 4v4M12 16v4"/><circle cx="12" cy="12" r="3"/>'};
export const ic=(k,s=18,sw=2)=>`<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${IP[k]||IP.dev}</svg>`;
/* 状态色（一张图统一） */
export const ST=[{k:'on',l:'在线',c:'#22c55e'},{k:'alarm',l:'告警',c:'#ef4444'},{k:'fault',l:'故障',c:'#f59e0b'},{k:'shield',l:'屏蔽',c:'#9aa4b2'},{k:'off',l:'离线',c:'#4b5563'},{k:'unk',l:'未知',c:'none'}];
export const SC=Object.fromEntries(ST.map(s=>[s.k,s.c]));
/** 指标卡：{k,l,v,u,c(颜色类 good/crit/warn/blue/cyan/gray/pur),ic,sub,on} */
export const kc=(items,cls='')=>`<div class="kc-row ${cls}" style="--n:${items.length}">${items.map(k=>`<div class="kc kc-${k.c||'blue'} ${k.on?'on':''} ${k.k?'click':''}" ${k.k?`data-kc="${k.k}"`:''}><i>${ic(k.ic||'dev',24)}</i><div><span>${esc(k.l)}</span><b class="num">${k.v}<small>${k.u||''}</small></b>${k.sub?`<em>${k.sub}</em>`:''}</div></div>`).join('')}</div>`;
export const pnl=(title,body,ex='',cls='',id='')=>`<section class="pn ${cls}" ${id?`id="${id}"`:''}><header><h3>${title}</h3><div class="ex">${ex}</div></header><div class="pb">${body}</div></section>`;
export const tg=(t,c)=>`<span class="st st-${c}">${esc(t)}</span>`;
/** 路由参数：m03/site=12&from=gis */
export const parseArg=a=>{const o={};if(!a)return o;String(a).split('&').forEach(p=>{const [k,v]=p.split('=');if(k)o[k]=v===undefined?true:decodeURIComponent(v)});return o};
export const argOf=o=>Object.entries(o).filter(([k,v])=>v!==undefined&&v!==null&&v!=='').map(([k,v])=>`${k}=${encodeURIComponent(v)}`).join('&');
/** 组织 + 场所筛选（场所列表按组织过滤） */
export function orgSite(F,sites,opts={}){const cs=F.city===''||F.city==null?null:+F.city;const list=sites.filter(s=>cs==null||s.ci===cs);
  return`<label class="fl5"><span>组织</span><select data-o="city"><option value="">省公司本部（全省）</option>${CITIES.map(c=>`<option value="${c.i}" ${String(F.city)===String(c.i)?'selected':''}>${esc(c.name)}供电局</option>`).join('')}</select></label>
  <label class="fl5"><span>${opts.siteL||'场所'}</span><select data-o="site">${list.map(s=>`<option value="${s.id}" ${String(F.site)===String(s.id)?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>`}
export const selF=(k,l,opts,v='')=>`<label class="fl5"><span>${l}</span><select data-f="${k}">${opts.map(o=>{const [val,lab]=Array.isArray(o)?o:[o==='全部'?'':o,o];return`<option value="${val}" ${String(v)===String(val)?'selected':''}>${esc(lab)}</option>`}).join('')}</select></label>`;
export const timeF=(v='24h')=>`<label class="fl5"><span>时间范围</span><select data-f="tr"><option value="24h" ${v==='24h'?'selected':''}>近24小时</option><option value="7d" ${v==='7d'?'selected':''}>近7天</option><option value="30d" ${v==='30d'?'selected':''}>近30天</option><option value="cu">自定义…</option></select></label>`;
/** 自动刷新控件 + 更新时间；返回 stop */
export function refresher(el,ctx,onTick,sec=5){let on=true,timer=null;const box=$('.rfr',el);if(!box)return;const draw=()=>{box.innerHTML=`<span class="upd">${ic('refresh',14)}数据更新 <b class="num">${hms()}</b></span><label class="sw5"><input type="checkbox" ${on?'checked':''}><i></i>自动刷新（${sec}秒）</label><button class="btn sm" data-rf>手动刷新</button>`;
    $('input',box).onchange=e=>{on=e.target.checked;arm()};$('[data-rf]',box).onclick=()=>{onTick&&onTick(true);draw()}};
  const arm=()=>{clearInterval(timer);if(on)timer=setInterval(()=>{if(!box.isConnected){clearInterval(timer);return}onTick&&onTick(false);const u=$('.upd b',box);if(u)u.textContent=hms()},sec*1000)};
  draw();arm();ctx.onLeave(()=>clearInterval(timer))}
/** 监测页统一页头 */
export const mhead=(icon,title,desc,right='')=>`<div class="mh5"><div class="mh5-l"><i>${ic(icon,26)}</i><div><h1>${esc(title)}</h1><p>${desc}</p></div></div><div class="mh5-r">${right}<div class="rfr"></div></div></div>`;
export const backGis=(P)=>P.from==='gis'?`<button class="btn sm" data-bk="gis">${ic('back',14)}返回一张图</button>`:'';
export function bindBack(el,ctx){$$('[data-bk]',el).forEach(b=>b.onclick=()=>ctx.go('m02/restore=1'))}
/** 简单 SVG 折线（多系列，带阈值线 / 超限区间） */
export function lines(el,{x,series,h=190,unit='',th=[],yMax,yMin=0,click}){const W=Math.max(260,el.clientWidth||520),H=h,m={l:38,r:12,t:12,b:24},iw=W-m.l-m.r,ih=H-m.t-m.b;
  const all=series.flatMap(s=>s.v).concat(th.map(t=>t.v));const max=yMax??Math.ceil(Math.max(...all)*1.15/ (Math.max(...all)>20?10:1))*(Math.max(...all)>20?10:1);const mn=yMin;
  const X=i=>m.l+(x.length<2?iw/2:i/(x.length-1)*iw),Y=v=>m.t+ih-(v-mn)/(max-mn||1)*ih;
  let s=`<svg class="lsvg" viewBox="0 0 ${W} ${H}" width="100%" height="${H}">`;
  for(let i=0;i<=4;i++){const v=mn+(max-mn)/4*i;s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/><text x="${m.l-6}" y="${Y(v)+4}" text-anchor="end" class="ax">${+v.toFixed(max-mn<5?1:0)}</text>`}
  const st=Math.ceil(x.length/7);x.forEach((l,i)=>{if(i%st===0||i===x.length-1)s+=`<text x="${X(i)}" y="${H-6}" text-anchor="middle" class="ax">${esc(l)}</text>`});
  th.forEach(t=>{s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(t.v)}" y2="${Y(t.v)}" stroke="${t.c}" stroke-dasharray="5 4" stroke-width="1.2"/><text x="${W-m.r-2}" y="${Y(t.v)-4}" text-anchor="end" font-size="11" fill="${t.c}">${esc(t.l)} ${t.v}${unit}</text>`});
  series.forEach(se=>{const pts=se.v.map((v,i)=>`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');if(se.area)s+=`<polygon points="${X(0)},${Y(mn)} ${pts} ${X(se.v.length-1)},${Y(mn)}" fill="${se.c}" opacity=".14"/>`;
    s+=`<polyline points="${pts}" fill="none" stroke="${se.c}" stroke-width="2" stroke-linejoin="round"/>`;
    const hi=th.length?Math.min(...th.map(t=>t.v)):null;if(hi!=null)se.v.forEach((v,i)=>{if(v>=hi)s+=`<circle cx="${X(i)}" cy="${Y(v)}" r="3.2" fill="${th[th.length-1].c}"/>`})});
  s+=x.map((_,i)=>`<rect x="${X(i)-iw/x.length/2}" y="${m.t}" width="${iw/x.length}" height="${ih}" fill="transparent" data-xi="${i}" class="hx"/>`).join('')+`</svg>`;
  el.innerHTML=`<div class="lg5">${series.map(se=>`<span><i style="background:${se.c}"></i>${esc(se.n)}</span>`).join('')}</div>`+s;
  const tip=document.getElementById('tip');el.querySelectorAll('.hx').forEach(r=>{const i=+r.dataset.xi;r.onmousemove=e=>{tip.innerHTML=`<div class="h">${esc(x[i])}</div>${series.map(se=>`<div><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${se.c};margin-right:6px"></i>${esc(se.n)}：<b class="num">${se.v[i]}</b> ${unit}</div>`).join('')}`;tip.style.display='block';tip.style.left=(e.clientX+14)+'px';tip.style.top=(e.clientY+14)+'px'};
    r.onmouseleave=()=>tip.style.display='none';if(click)r.onclick=()=>{tip.style.display='none';click(i)};r.style.cursor=click?'pointer':'default'})}
export const hours24=()=>{const L=[];for(let i=23;i>=0;i--){const d=new Date(NOW.getTime()-i*3600000);L.push(pad(d.getHours())+':00')}return L};
export const days=n=>{const L=[];for(let i=n-1;i>=0;i--){const d=new Date(NOW.getTime()-i*86400000);L.push(`${pad(d.getMonth()+1)}-${pad(d.getDate())}`)}return L};
export const xOf=tr=>tr==='7d'?days(7):tr==='30d'?days(30):hours24();
/** 标签页 */
export const tabs5=(items,on,attr='data-tb')=>`<div class="tb5">${items.map(([k,l,c])=>`<button ${attr}="${k}" class="${k===on?'on':''}">${esc(l)}${c!=null?`<em class="num">${c}</em>`:''}</button>`).join('')}</div>`;
export const siteLoc=s=>`${CITIES[s.ci].name} · ${COUNTIES[s.ki].name}`;
export {SITES};
/** 专业监测页：组织 / 场所筛选与参数（from=gis 时显示返回一张图） */
export function spInit(ctx,F,cands,def){const P=parseArg(ctx.arg);F.P=P;const s=P.site!=null?cands.find(x=>x.id===+P.site)||SITES.find(x=>x.id===+P.site):null;
  if(s){F.site=s.id;F.city=s.ci}else if(F.site==null){F.site=def.id;F.city=''}return P}
export function bindOrg(el,F,cands,redraw){const c=el.querySelector('[data-o="city"]'),s=el.querySelector('[data-o="site"]');
  if(c)c.onchange=()=>{F.city=c.value;const L=cands.filter(x=>F.city===''||x.ci===+F.city);if(L.length&&!L.some(x=>x.id===+F.site))F.site=L[0].id;redraw()};if(s)s.onchange=()=>{F.site=+s.value;redraw()};
  el.querySelectorAll('[data-f]').forEach(i=>i[i.tagName==='INPUT'?'oninput':'onchange']=()=>{F[i.dataset.f]=i.value;redraw(i.dataset.f)})}
export const scopeSites=(F,cands)=>cands.filter(x=>F.city===''||F.city==null||x.ci===+F.city);

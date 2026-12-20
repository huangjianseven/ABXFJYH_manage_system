// V3 公共小部件：场景头、概览/办理切换、口径卡片、比例显示、阻塞清单
import {$,$$,esc,tag} from '../ui.js';
import {NOW} from '../store.js';
const pad=n=>String(n).padStart(2,'0');
export const upd=(d=new Date())=>`${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
const PAIR={b02:'seat',b03:'q03',b04:'q04',b05:'q05',b06:'cases',b07:'q07',b08:'l08',b09:'esc'};const REV=Object.fromEntries(Object.entries(PAIR).map(([a,b])=>[b,a]));
/** 页面头：场景徽标 + 标题 + 说明 + 概览/办理切换 + 右侧动作 */
export function sh(ctx,id,title,desc,acts=''){const sc=ctx.sceneOf(id),ce=ctx.centerOf(id);const b=PAIR[id]?id:REV[id],d=PAIR[id]||(REV[id]?id:null);
  const crumb=sc?`<span class="scb num">${sc.s}</span>${esc(sc.l)}<span class="sep">·</span>主责 ${esc(sc.c)}`:ce?`${esc(ce.c)}`:'';
  const seg=b&&d?`<div class="seg vseg"><a href="#/${b}" class="${id===b?'on':''}">概览</a><a href="#/${d}" class="${id===d?'on':''}">办理</a></div>`:'';
  return`<div class="ph"><div>${crumb?`<div class="crumb">${crumb}</div>`:''}<h1>${esc(title)}</h1>${desc?`<div class="desc">${desc}</div>`:''}</div><div class="acts">${seg}${acts}</div></div>`}
/** 指标卡：明示 当前/本期、单位、口径 */
export const kp=items=>`<div class="kpis">${items.map(k=>`<div class="kpi ${k.tone||''} ${k.click?'click':''}" ${k.click?`data-kpi="${k.click}"`:''} ${k.tip?`title="${esc(k.tip)}"`:''}>
  <div class="l">${k.per?`<i class="per ${k.per==='本期'?'p2':''}">${k.per}</i>`:''}${esc(k.l)}</div><div class="v num">${k.v}<small>${k.u||''}</small></div>${k.s!=null?`<div class="s">${k.s}</div>`:''}</div>`).join('')}</div>`;
/** 比例：同时给出分子/分母；分母为 0 显示“不适用” */
export const ratio=(n,d,dp=1)=>d?{v:(n/d*100).toFixed(dp),u:'%',s:`${n} / ${d}`}:{v:'不适用',u:'',s:'分母为 0'};
export const bindKpi=(el,go)=>$$('[data-kpi]',el).forEach(k=>k.onclick=()=>go(k.dataset.kpi));
export const updLine=(src='')=>`<div class="updl"><i></i>数据更新于 ${upd()}${src?` · ${src}`:''}</div>`;
export const flagTags=(e,FT)=>[...e.flags].map(f=>tag(f,FT[f]||'warn')).join('');
export const empty=(t,sub='')=>`<div class="empty"><b>${t}</b>${sub?`<div class="muted">${sub}</div>`:''}</div>`;

// S08 · 安消联动数据看板：预案 / 事件 / 执行 / 处置 / 成效；按时间、组织、场景筛选，全部组件同步
import {$,$$,esc,tag,card,mountTable,openDrawer,fmtT} from '../ui.js';
import {CITIES,NOW} from '../store.js';
import {PLANS,RUNS,SCENES,sceneN} from './lkdata.js';
import {upd} from '../v3/kit.js';
import {donut,combo,rank,PAL,trendTag} from './charts.js';
const RT={执行完成:'good',部分成功:'serious',等待人工确认:'warn',执行中:'info',执行失败:'crit',人工接管:'cyan',待执行:'neutral'};
const f={range:'30',org:'',sc:''};
const rr=(s,i)=>{const x=Math.sin(s*7.13+i*12.9898)*43758.5453;return x-Math.floor(x)};
export function page(el,ctx){
  el.innerHTML=`<div class="fbar"><div class="fg"><label>统计时间</label><div class="seg" id="fr">${[['7','近 7 天'],['30','近 30 天'],['90','近 90 天']].map(([k,l])=>`<button data-r="${k}" class="${f.range===k?'on':''}">${l}</button>`).join('')}</div></div>
    <div class="fg"><label>所属组织</label><select id="fo"><option value="">云南电网公司（全省）</option>${CITIES.slice(0,10).map(c=>`<option>${c.name.replace(/市|州$/,'')}供电局</option>`).join('')}</select></div>
    <div class="fg"><label>联动场景</label><select id="fs"><option value="">全部场景</option>${SCENES.map(s=>`<option value="${s.id}">${s.n}</option>`).join('')}</select></div><span class="sp"></span><span class="updl"><i></i>数据更新于 <b class="num" id="ut">${upd()}</b></span></div><div id="bd"></div>`;
  const draw=()=>{const n=+f.range;const sk=SCENES.findIndex(s=>s.id===f.sc)+2;const k=(f.org?.42:1)*(f.sc?.3:1);
    const P=PLANS.filter(p=>!f.sc||p.scene===f.sc);const pub=P.filter(p=>p.st==='已发布').length;const R=RUNS.filter(r=>!f.sc||r.scene===f.sc);
    const days=[...Array(Math.min(n,30))].map((_,i)=>{const d=new Date(NOW-(Math.min(n,30)-1-i)*864e5*(n/Math.min(n,30)));return(d.getMonth()+1)+'/'+d.getDate()});
    const ev=days.map((_,i)=>Math.round((14+rr(sk,i)*10)*k*n/30*30/days.length)),ex=ev.map((v,i)=>Math.round(v*(1.6+rr(sk,i+5)*.4))),dn=ev.map((v,i)=>Math.max(0,v-Math.round(rr(sk,i+9)*2)));
    const evT=ev.reduce((a,b)=>a+b,0),exT=ex.reduce((a,b)=>a+b,0),dnT=dn.reduce((a,b)=>a+b,0);
    const dist=SCENES.map((s,i)=>({n:s.n,v:f.sc&&f.sc!==s.id?0:Math.round(evT*[.34,.27,.18,.13,.08][i]/(f.sc?[.34,.27,.18,.13,.08][i]:1)),c:[PAL.r,PAL.b,PAL.t,PAL.y,PAL.p][i],id:s.id})).filter(x=>x.v);
    const top=['呈贡储能电站','官渡变电站','麒麟变电站','盘龙物资仓库','红塔换流站','下关调度大楼'].map((s,i)=>({n:s,v:Math.round(exT*(.16-i*.022))})).slice(0,5);
    $('#ut',el).textContent=upd();
    $('#bd',el).innerHTML=`<div class="kpi6 k5">${[['联动预案总数',P.length,'个','l09','plan',`场景 ${new Set(P.map(p=>p.scene)).size} 类`],['已发布预案',pub,'个','l09','ok',`发布率 ${(pub/Math.max(1,P.length)*100).toFixed(0)}%`],['联动执行次数',exT,'次','l08','run',`较上期 ${trendTag(8)}`],['联动事件总数',evT,'起','l08','bell',`较上期 ${trendTag(-4,true)}`],['处置闭环率',(dnT/Math.max(1,evT)*100).toFixed(1),'%','l10','close',`${dnT} / ${evT}`]].map(([l,v,u,g,ic,s])=>`<div class="k6" data-go="${g}"><div class="k6-ic ic-${ic}"></div><div><div class="k6-l">${l}</div><div class="k6-v num">${v}<small>${u}</small></div><div class="k6-s">${s}</div></div></div>`).join('')}</div>
      <div class="grid mt" style="grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)">${card('联动事件、执行次数与处置完成趋势',`<div class="chb" id="tr"></div>`)}${card('联动场景分布',`<div class="pd" id="ds"></div>`,'<span class="muted sm">点击场景下钻</span>')}</div>
      <div class="grid mt" style="grid-template-columns:minmax(0,1fr) minmax(0,1.6fr)">${card('联动执行次数 TOP5（场站）',`<div class="pd" id="tp"></div>`)}${card('近期联动事件',`<div id="re"></div>`,'<a class="link" data-go="l08">执行监测 ›</a>')}</div>
      <div class="grid mt" style="grid-template-columns:320px minmax(0,1fr)">${card('预案运行状态',`<div class="pd"><div class="pst4">${[['已发布','good'],['待审核','info'],['草稿','warn'],['已停用','neutral']].map(([s,t])=>`<div class="t-${t}" data-st="${s}"><b class="num">${P.filter(p=>p.st===s).length}</b><span>${s}</span></div>`).join('')}</div><div class="muted sm mt">联动场景调用时只使用已发布的有效版本。</div></div>`)}${card('预案清单',`<div id="pl"></div>`,'<a class="link" data-go="l09">预案库 ›</a>')}</div>`;
    combo($('#tr',el),{x:days,bars:[{n:'预案执行次数',c:PAL.b,values:ex}],lines:[{n:'联动事件数',c:PAL.o,values:ev},{n:'处置完成数',c:PAL.g,values:dn}],h:250,unit:'次'});
    donut($('#ds',el),{items:dist,size:160,th:20,center:{v:evT,l:'联动事件'},onClick:it=>ctx.go(it.id)});
    rank($('#tp',el),{rows:top,unit:' 次',onClick:()=>ctx.go('l08')});
    mountTable($('#re',el),{rows:R.slice().sort((a,b)=>b.t-a.t).slice(0,7),noPager:true,onRow:r=>{ctx.setRunScene(r.id,r.scene);ctx.go('lsrun/'+r.id)},cols:[{t:'发生时间',r:r=>fmtT(r.t)},{t:'事件类型',r:r=>sceneN(r.scene).replace('联动','')},{t:'场所',r:r=>esc(r.site.name)},{t:'关联预案',r:r=>`<span class="num">${r.plan}</span>`},{t:'执行状态',r:r=>tag(r.st,RT[r.st])},{t:'处置耗时',r:r=>r.cost?r.cost+' 秒':'—'}]});
    mountTable($('#pl',el),{rows:P.slice(0,6),noPager:true,onRow:p=>ctx.go('l09p/'+p.id),cols:[{t:'预案名称',r:p=>`<b>${esc(p.n)}</b>`},{t:'所属场景',r:p=>sceneN(p.scene)},{t:'版本',r:p=>`<span class="num">${p.ver}</span>`},{t:'状态',r:p=>tag(p.st,{已发布:'good',待审核:'info',草稿:'warn',已停用:'neutral'}[p.st])},{t:'执行次数',r:p=>p.exec}]});
    $$('[data-go]',el).forEach(a=>a.onclick=()=>ctx.go(a.dataset.go));$$('[data-st]',el).forEach(d=>d.onclick=()=>ctx.go('l09'))};
  $('#fr',el).onclick=e=>{const b=e.target.closest('button');if(!b)return;f.range=b.dataset.r;$$('#fr button',el).forEach(x=>x.classList.toggle('on',x===b));draw()};
  $('#fo',el).onchange=e=>{f.org=e.target.value;draw()};$('#fs',el).onchange=e=>{f.sc=e.target.value;draw()};draw()}
export default{page};

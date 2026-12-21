// v3 我的工作台：左侧 6 个任务分类 + 顶部事件提醒 + 4 张统计卡 + 待办列表（标签 + 多条件筛选）+ 右侧本班概况 / 今日告警趋势 / 快捷入口
// 工作台只汇聚和展示，办理仍进入原业务模块（事件处置台、监控席、巡检、隐患等）
import {$,$$,esc,tag,mountTable,fmtT,toast,lineChart} from '../ui.js';
import {role,state,SITES,EMG,NOW,ago,later,mulberry32} from '../store.js';
import {CASES,E_ESS,LV,LVT,elapsed} from '../cases.js';
import {myItems} from '../v3/wb.js';
import {donut} from '../v4/charts.js';
import {updLine} from '../v3/kit.js';
import {wbxPending,wbxDone,onWbx,mountEngine} from './wbx.js';
import {openHandle,showRecord,DONE,GDONE} from './handle.js';
import {E_PUMP} from '../cases.js';

const SRC={'业务办理':'业务办理',seat:'集中监控',case:'风险预警',esc:'应急指挥',mobile:'巡检作业',o07:'巡检作业',o03:'资源保障',o05:'人员准入',o08:'特殊作业',o09:'设备运维',o12:'设备运维',l09:'联动响应',l08:'联动响应',g10:'监管考核',q07:'监管考核','a-plat':'平台运维','a-data':'平台运维',g07:'隐患治理',haz:'隐患治理'};
const BIZ={集中监控:'现场监测与设备运行',风险预警:'风险预警与隐患治理',隐患治理:'风险预警与隐患治理',应急指挥:'应急指挥调度',巡检作业:'巡检与特殊作业',特殊作业:'巡检与特殊作业',资源保障:'财产设备与物资保障',设备运维:'财产设备与物资保障',人员准入:'人员准入与在岗履职',联动响应:'安消联动响应',监管考核:'监管考核与运营评价',平台运维:'系统管理'};
const STC={业务办理:'c-cyan',集中监控:'c-cyan',风险预警:'c-warn',隐患治理:'c-warn',应急指挥:'c-crit',巡检作业:'c-good',特殊作业:'c-good',资源保障:'c-pur',设备运维:'c-pur',人员准入:'c-blue',联动响应:'c-blue',监管考核:'c-n',平台运维:'c-n'};
const TABS=[['all','全部'],['ev','预警与事件',['集中监控','风险预警','应急指挥']],['hz','隐患与作业',['隐患治理','巡检作业','特殊作业']],['op','运维与资源',['设备运维','资源保障','人员准入','平台运维']],['lk','联动与监管',['联动响应','监管考核']]];
const ACT_OF=x=>{const a=x.act;if(/核实/.test(a))return'开始核实';if(/复核|复评/.test(a))return'复核';if(/研判|决定/.test(a))return'研判';if(/查看|阅/.test(a))return'处理';return/处理|反馈|分配|改派|审批|发起|核查|接管|接单|督办|处置/.test(a)?'处理':a};
const FOLLOW=new Set();let seeded=false;
const keyOf=x=>x.id||x.title;
/** 统一任务池：来源于各业务中心（v2 的 myItems），补充协同与催办类事项 */
function pool(){const L=myItems().map(x=>{const go=x.go.split('/')[0];const src=x.e?(x.st==='待核实'?'集中监控':x.e.resp?'应急指挥':'风险预警'):(SRC[go]||'风险预警');
    return{...x,src,biz:x.e?(x.e.resp?'应急指挥调度':'风险预警与隐患治理'):BIZ[src],co:!!(x.e&&(x.e.link.length||x.e.tasks.length>1)),op:ACT_OF(x)}});
  const r=mulberry32(77+state.role.length);
  CASES.filter(e=>e.stage!=='已关闭'&&!L.some(x=>x.id===e.id)).slice(0,3).forEach((e,i)=>{const over=i===0;L.push({lv:e.lv,site:e.site.name,title:(over?'超时未回执：':'协同：')+e.title,id:e.id,e,owner:e.tasks.find(t=>t.st!=='已完成')?.who||e.lead,st:over?'他人办理中':'待协同',due:over?ago(12+Math.floor(r()*20)):later(35+i*40),act:over?'催办':'协同',op:over?'催办':'协同',go:'case/'+e.id,src:e.cat==='消防'?'风险预警':'集中监控',biz:'风险预警与隐患治理',co:true})});
  if(!seeded){seeded=true;L.filter(x=>x.e).slice(0,2).forEach(x=>FOLLOW.add(keyOf(x)));FOLLOW.add(E_ESS.id)}
  if(E_PUMP.stage!=='已关闭'&&!L.some(x=>x.id===E_PUMP.id))L.push({lv:E_PUMP.lv,site:E_PUMP.site.name,title:E_PUMP.title,id:E_PUMP.id,e:E_PUMP,owner:role().user,st:E_PUMP.stage,due:E_PUMP.due,act:'现场核实',op:'开始核实',src:'集中监控',biz:'现场监测与设备运行',co:true});
  L.push(...wbxPending());
  return L.filter(x=>!GDONE.has(x.id||x.title)).sort((a,b)=>a.lv-b.lv||a.due-b.due)}
const mins=x=>Math.round((x.due-new Date())/60000);
const DONE_T=[['集中监控','核实完成：%s 感烟探测器误报（灰尘）','核实为误报'],['风险预警','研判完成：%s 周界振动告警','降级为四级'],['巡检作业','巡检任务：%s 消防设施月度巡检','已完成 18/18 点位'],['隐患治理','复核通过：%s 灭火器压力不足整改','已销号'],['设备运维','回执确认：%s 门禁道闸远程开启','状态回读一致'],['联动响应','人工接管：%s 应急广播确认播放','已执行'],['资源保障','审批完成：%s 临时人员入场','同意']];
function doneList(){return[...DONE.map(r=>({lv:r.lv||3,site:r.site,title:`${r.title} · ${r.stage}`,src:'业务办理',biz:r.biz||'—',st:'已完成',res:r.outcome,owner:r.handler,at:r.at,rec:r})),...wbxDone(),...doneList0()]}
function doneList0(){const r=mulberry32(901+state.role.length);return[...Array(12)].map((_,i)=>{const t=DONE_T[i%DONE_T.length];const s=SITES[Math.floor(r()*SITES.length)];
  return{lv:2+Math.floor(r()*3),site:s.name,title:t[1].replace('%s',s.name),src:t[0],biz:BIZ[t[0]],st:'已完成',res:t[2],owner:role().user,at:new Date(NOW.getTime()-(20+i*31+Math.floor(r()*20))*60000),go:t[0]==='巡检作业'?'o07':t[0]==='隐患治理'?'haz':t[0]==='设备运维'?'o12':t[0]==='联动响应'?'l08':t[0]==='资源保障'?'o05':'cases'}})}
function shiftList(){return CASES.filter(e=>e.stage!=='已关闭').map(e=>({lv:e.lv,site:e.site.name,title:e.title,id:e.id,e,owner:e.tasks.find(t=>t.st!=='已完成')?.who||e.lead,st:e.stage,due:e.due,act:'查看',op:'跟踪',go:'case/'+e.id,src:e.resp?'应急指挥':e.stage==='待核实'?'集中监控':'风险预警',biz:e.resp?'应急指挥调度':'风险预警与隐患治理',co:true,handover:true})).sort((a,b)=>a.lv-b.lv)}
export function counts(){const L=pool();return{todo:L.length,done:doneList().length,soon:L.filter(x=>mins(x)>=0&&mins(x)<=60).length,over:L.filter(x=>mins(x)<0).length,follow:[...pool(),...shiftList()].filter((x,i,a)=>FOLLOW.has(keyOf(x))&&a.findIndex(y=>keyOf(y)===keyOf(x))===i).length,shift:shiftList().length}}
const TITLE={todo:'我的待办',done:'今日已办',soon:'即将超时',over:'已超时',follow:'我关注的',shift:'本班未结'};
const DESC={todo:'汇聚各业务中心需要本人办理的事项，按风险等级与剩余时限排序',done:'本人今日已完成的事项及处理结果，可追溯到原业务记录',soon:'距办理时限不足 60 分钟的事项，请优先处理',over:'已超过办理时限仍未完成的事项；他人办理中的可催办',follow:'本人关注的事件及相关任务，状态变化时提醒',shift:'当前班次尚未结束的事项，交接班时随交接单移交'};
const IC={ev:'<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17h.01"/>',task:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="m8 12 3 3 5-6"/>',run:'<path d="M4 19V5M4 19h16M8 15l3-4 3 2 5-6"/>',haz:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.6-.6-2.5z"/>'};
const svg=(p,s=18)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;

export function home(el,ctx){const f=['todo','done','soon','over','follow','shift'].includes(ctx.arg)?ctx.arg:'todo';
  let tab='all';const F={src:'',lv:'',ot:'',co:'',site:'',q:''};const r=role();
  const take=CASES.flatMap(e=>e.link.flatMap(l=>l.steps.filter(s=>/待人工/.test(s[2])).map(s=>({e,l,s}))));
  const C=counts();
  el.innerHTML=`<div class="wb5">
    <div class="wb-rm">
      ${E_ESS.resp&&E_ESS.resp.st!=='已终止'?`<div class="rm rm-e"><i class="pls"></i><div class="rm-b"><div class="rm-h"><b>重大事件处置中</b>${tag(E_ESS.resp.lv,'crit')}</div><div class="rm-t">${esc(EMG.name)} ${esc(E_ESS.title)}</div>
        <div class="rm-m"><span>事件编号 <b class="num">${E_ESS.id}</b></span><span>指挥员 <b>${esc(E_ESS.resp.cmd)}</b></span><span>已持续 <b class="num">${elapsed(E_ESS)}</b></span></div></div><button class="btn danger" data-g="esc">进入处置台</button></div>`
      :`<div class="rm rm-ok"><i class="okd"></i><div class="rm-b"><b>当前无重大事件</b><div class="muted sm">授权范围内无正在响应的重大事件</div></div></div>`}
      ${take.length?`<div class="rm rm-t"><div class="rm-b"><div class="rm-h"><b>待人工接管任务</b><span class="cnt2 num">${take.length}</span><span class="muted sm">自动联动停在人工确认节点</span></div>
        ${take.slice(0,2).map(x=>`<div class="rm-r"><span class="s">${esc(x.e.site.name)}</span><span>${esc(x.s[0])}</span><span class="muted">联动场景 ${esc(x.l.plan.replace(/\s*v\d+$/,''))}</span><span class="muted num">预案 ${esc((x.l.plan.match(/v\d+$/)||['v1'])[0])}</span><button class="btn sm pri" data-g="l08">接管</button></div>`).join('')}</div></div>`
      :`<div class="rm rm-ok"><i class="okd"></i><div class="rm-b"><b>暂无待人工接管任务</b><div class="muted sm">联动执行正常</div></div></div>`}
    </div>
    <div class="wb-st">${[['todo','待我处理',C.todo,'项','c-blue',IC.task],['soon','即将超时',C.soon,'项','c-warn','<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'],['over','超时未办',C.over,'项','c-crit',IC.ev],['shift','本班未结',C.shift,'项','c-good','<path d="M4 8h13l-3-3M20 16H7l3 3"/>'],['follow','我关注的',C.follow,'项','c-pur','<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>']].map(([k,l,v,u,c,ic])=>`<div class="wst ${c} ${k===f?'on':''}" data-k="${k}"><i>${svg(ic,22)}</i><div><span>${l}</span><b class="num">${v}<small>${u}</small></b></div></div>`).join('')}</div>
    <div class="wb-g">
      <div class="card wb-l"><div class="wbt" id="tabs"></div><div class="wbf" id="flt"></div><div id="wl"></div></div>
      <div class="wb-r">
        <div class="card"><div class="hd"><h2>本班概况</h2><div class="ex">白班 08:00–16:00</div></div><div class="bd"><div class="wbz"><div id="dn"></div><div class="wbz-k" id="bzk"></div></div></div></div>
        <div class="card"><div class="hd"><h2>今日告警趋势</h2><div class="ex">当班时段 · 条</div></div><div class="bd"><div id="tr"></div></div></div>
        <div class="card"><div class="hd"><h2>快捷入口</h2></div><div class="bd"><div class="qk">${[['cases','事件处置',IC.ev],['o07','巡检任务',IC.task],['haz','隐患整改',IC.haz],['w09','统计分析',IC.run]].map(([g,l,ic])=>`<a data-g="${g}"><i>${svg(ic,20)}</i><span>${l}</span></a>`).join('')}</div></div></div>
      </div></div></div>`;
  // 本班概况
  const open=CASES.filter(e=>e.stage!=='已关闭').length,closedN=CASES.filter(e=>e.stage==='已关闭').length+9,recv=open+closedN,overN=CASES.filter(e=>e.stage!=='已关闭'&&e.due<new Date()).length+1;
  const rate=Math.round(closedN/recv*100);
  donut($('#dn',el),{items:[{n:'已处置',v:closedN,c:'#16b34a'},{n:'处置中',v:open-overN,c:'#2f8cff'},{n:'超时未处置',v:overN,c:'#e5484d'}],size:innerHeight<1000?100:132,th:12,legend:false,center:{v:rate+'%',l:'闭环率'}});
  $('#bzk',el).innerHTML=`<div class="wbz-d">较昨日 <b class="c-good">▲ 3.2%</b></div>${[['接收事件',recv,''],['已处置',closedN,'c-good'],['处置中',open-overN,'c-blue'],['超时未处置',overN,'c-crit']].map(([l,v,c])=>`<div><span>${l}</span><b class="num ${c}">${v}</b></div>`).join('')}`;
  const hrs=[];for(let h=8;h<=Math.max(9,Math.min(16,NOW.getHours()));h++)hrs.push(String(h).padStart(2,'0')+':00');
  const rr=mulberry32(33);lineChart($('#tr',el),{x:hrs,series:[{name:'告警',values:hrs.map((_,i)=>Math.round(6+rr()*9+(i===hrs.length-2?9:0))),color:'#2f8cff'}],h:innerHeight<1000?110:170,unit:'条',area:true,dots:true});
  $$('[data-g]',el).forEach(b=>b.onclick=ev=>{ev.stopPropagation();ctx.go(b.dataset.g)});
  $$('[data-k]',el).forEach(b=>b.onclick=()=>ctx.go('home/'+b.dataset.k));
  const base=()=>f==='done'?doneList():f==='shift'?shiftList():f==='follow'?[...pool(),...shiftList()].filter((x,i,a)=>FOLLOW.has(keyOf(x))&&a.findIndex(y=>keyOf(y)===keyOf(x))===i):pool().filter(x=>f==='soon'?mins(x)>=0&&mins(x)<=60:f==='over'?mins(x)<0:true);
  function list(){const B=base();const T=TABS.find(t=>t[0]===tab);
    const CC=counts();$('#tabs',el).innerHTML=`<div class="tabs">${Object.entries(TITLE).map(([k,l])=>`<button data-cat="${k}" class="${k===f?'on':''}">${l}<span class="c num">${CC[k]}</span></button>`).join('')}</div>`;
    let L=B;
    if(F.src)L=L.filter(x=>x.src===F.src);if(F.lv)L=L.filter(x=>String(x.lv)===F.lv);if(F.site)L=L.filter(x=>x.site===F.site);if(F.co)L=L.filter(x=>(F.co==='是')===!!x.co);
    if(F.ot&&f!=='done')L=L.filter(x=>{const m=mins(x);return F.ot==='已超时'?m<0:F.ot==='即将超时'?m>=0&&m<=60:m>60});
    if(F.q)L=L.filter(x=>(x.title+(x.id||'')+x.site).includes(F.q));
    mountTable($('#wl',el),{rows:L,pageSize:innerHeight<1000?5:7,onRow:x=>handle(x),empty:'当前分类下暂无事项',cols:[
      {t:'',w:34,r:x=>f==='done'?'':`<button class="star ${FOLLOW.has(keyOf(x))?'on':''}" data-star="${esc(keyOf(x))}" title="关注">★</button>`},
      {t:'任务等级',w:84,r:x=>tag(LV[x.lv],LVT[x.lv])},{t:'业务来源',w:100,r:x=>`<span class="src ${STC[x.src]||''}">${esc(x.src)}</span>`},{t:'所属业务',w:150,r:x=>`<span class="sm">${esc(x.biz||'')}</span>`},
      {t:'事项标题',r:x=>`<b>${esc(x.title)}</b><div class="muted sm">${esc(x.site)}${x.id?` · <span class="num">${x.id}</span>`:''}${x.co?' · <span class="c-cyan">需协同</span>':''}</div>`},
      {t:'任务状态',w:110,r:x=>tag(x.st,x.st==='已完成'?'good':/超时|他人/.test(x.st)?'warn':/待核实|待研判/.test(x.st)?'serious':'info')},
      {t:'当前负责人',w:110,r:x=>esc(x.owner)},
      {t:f==='done'?'完成时间 / 结果':'截止时间',w:150,r:x=>f==='done'?`<span class="num">${fmtT(x.at).slice(-5)}</span> <span class="muted sm">${esc(x.res)}</span>`:(()=>{const m=mins(x);return`<span class="num ${m<0?'c-crit':m<=60?'c-warn':''}">${fmtT(x.due).slice(-5)}</span> <span class="muted sm">${m<0?'超时 '+(-m>=60?Math.floor(-m/60)+' 小时':-m+' 分钟'):m<60?'剩 '+m+' 分钟':m<1440?'剩 '+Math.floor(m/60)+' 小时':'剩 '+Math.floor(m/1440)+' 天'}</span>`})()},
      {t:'操作',w:96,r:x=>f==='done'?`<button class="btn sm" data-g2="${x.go}">查看</button>`:`<button class="btn sm ${['催办','协同','跟踪'].includes(x.op)?'':'pri'}" data-g2="${x.go}" data-op="${x.op}">${esc(x.op)}</button>`}]});
    $$('[data-g2]',el).forEach((b,i)=>b.onclick=ev=>{ev.stopPropagation();if(b.dataset.op==='催办'){toast('已向当前负责人发送催办提醒，并记录在原业务流程中');return}const tr=b.closest('tr');tr&&tr.click()});
    $$('[data-star]',el).forEach(b=>b.onclick=ev=>{ev.stopPropagation();const k=b.dataset.star;FOLLOW.has(k)?FOLLOW.delete(k):FOLLOW.add(k);toast(FOLLOW.has(k)?'已加入「我关注的」':'已取消关注');ctx.refreshBadges();list()});
    $$('[data-cat]',el).forEach(b=>b.onclick=()=>ctx.go('home/'+b.dataset.cat));$$('[data-g3]',el).forEach(b=>b.onclick=()=>ctx.go(b.dataset.g3))}
  const B0=base();const srcs=[...new Set(B0.map(x=>x.src))],sites=[...new Set(B0.map(x=>x.site))];
  const sel=(k,l,opts)=>`<label><span>${l}</span><select data-ff="${k}"><option value="">全部</option>${opts.map(o=>Array.isArray(o)?`<option value="${o[0]}">${esc(o[1])}</option>`:`<option>${esc(o)}</option>`).join('')}</select></label>`;
  $('#flt',el).innerHTML=sel('src','任务来源',srcs)+sel('lv','风险等级',[[1,'一级'],[2,'二级'],[3,'三级'],[4,'四级']])+(f==='done'?'':sel('ot','超时状态',['已超时','即将超时','未超时']))+sel('co','是否需要协同',['是','否'])+sel('site','负责场所',sites)+`<button class="btn sm pri" id="rst">重置</button>`;
  $$('[data-ff]',el).forEach(i=>i[i.tagName==='INPUT'?'oninput':'onchange']=()=>{F[i.dataset.ff]=i.value.trim();list()});
  $('#rst',el).onclick=()=>{Object.keys(F).forEach(k=>F[k]='');$$('[data-ff]',el).forEach(i=>i.value='');list()};
  function handle(x){if(x.rec){showRecord(x.rec);return}
    if(x.at&&!x.wbxRec&&!x.e){showRecord({title:x.title,stage:x.src,outcome:x.res,status:'已完成',biz:x.biz,site:x.site,handler:x.owner,roleName:role().name,at:x.at,data:{}});return}
    if(x.wbx||x.wbxRec){HANDLING=true;el.innerHTML=`<div class="hv"><div class="hv-hd"><button class="btn" id="hvBack">返回待办列表</button><div class="hv-t"><div>${tag(LV[x.lv]||'三级',LVT[x.lv]||'warn')}<b>${esc(x.title)}</b></div><span>${esc(x.biz||'')}　·　${esc(x.site||'')}</span></div></div><div class="wbx-slot" id="wbxSlot"></div></div>`;
      const back=()=>{stop();HANDLING=false;home(el,ctx)};const stop=mountEngine($('#wbxSlot',el),x.wbxRec?'rec='+x.wbxRec:x.id,back);$('#hvBack',el).onclick=back;ctx.onLeave(()=>{stop();HANDLING=false});return}
    HANDLING=true;const stop=openHandle(el,x,{onBack:()=>{HANDLING=false;home(el,ctx)},onDone:()=>{ctx.refreshBadges()}});ctx.onLeave(()=>{stop&&stop();HANDLING=false})}
  if(ctx.arg&&/^h=/.test(ctx.arg)){const id=ctx.arg.slice(2);const x=[...pool(),...shiftList()].find(y=>y.id===id);if(x){handle(x);return}}
  list();if(UNSUB)UNSUB();UNSUB=onWbx(()=>{if(!HANDLING&&el.isConnected&&/^#\/home/.test(location.hash||'#/home'))home(el,ctx)});ctx.onLeave(()=>{if(UNSUB){UNSUB();UNSUB=null}})}
let UNSUB=null,HANDLING=false;
export default{home,counts};

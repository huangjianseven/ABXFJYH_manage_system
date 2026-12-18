import {$,$$,esc,tag,kpis,filterBar,bindFilters,mountTable,openDrawer,openModal,closeDrawer,toast,head,dueText,listPager,prog,kv,timeline,steps,tabs,fmtDT,fmtT,ICON,card} from '../ui.js';
import {state,role,todos,tasks,dones,msgs,CENTERS,TODO_ST,TASK_ST,MSG_C,PRI,priTone,PRICOL,NOW,COUNTIES,CITIES,name} from '../store.js';

const MGR=()=>['prov','city','base'].includes(state.role);
const centerOpts=Object.values(CENTERS);
const cname=c=>CENTERS[c];
const ROUTE_NAME={'supervise/process':'监管评价 · 过程监管','inspect/task':'巡检作业 · 智能巡检任务','monitor/water':'监控中心 · 消防水系统监测','monitor/video':'监控中心 · 全域视频汇聚监测',
  'warn/desk':'风险预警 · 预警处置工作台','warn/hazard':'风险预警 · 隐患整改治理','ops/command':'管控运维 · 指令下发与回执','inspect/duty':'巡检作业 · 值班值守','inspect/hotwork':'巡检作业 · 动火作业全过程',
  'ops/material':'管控运维 · 物资台账','linkage/monitor':'安消联动 · 联动执行监测','emergency/command':'应急指挥 · 指挥调度','emergency/resource':'应急指挥 · 资源调度','supervise/data':'监管评价 · 数据质量监管','supervise/assess':'监管评价 · 安消一体化考核','workbench/task':'工作台 · 我的任务','workbench/todo':'工作台 · 我的待办'};
const routeName=r=>ROUTE_NAME[r]||r;
const roleLine=()=>`${esc(role().user)} · ${esc(role().unit)} · ${esc(role().name)}`;

/* ================= 我的待办 ================= */
function todo(el,ctx){const all=todos();let st='',kf='',f={};
  const cnt=s=>all.filter(t=>t.status===s).length;
  const near=t=>t.due>NOW&&t.due-NOW<24*3600e3,over=t=>t.due<NOW,today=t=>NOW-t.created<(NOW.getHours()*60+NOW.getMinutes())*60e3;
  el.innerHTML=head('我的待办',`现在需要我做什么 · ${roleLine()}`,`<button class="btn" id="rf">${ICON.refresh}刷新</button>`)+
    `<div id="k"></div><div class="mt" id="tb"></div>${filterBar([{k:'q',type:'text',ph:'搜索事项名称、编号、场所'},{k:'c',l:'来源中心',opts:centerOpts},{k:'t',l:'业务类型',opts:[...new Set(all.map(t=>t.type))]},{k:'p',l:'优先级',opts:PRI.map(p=>p[0])},{k:'r',l:'接收时间',opts:['今日','近 3 天','近 7 天']}],
      `<div class="seg" id="sort"><button data-s="due" class="on">按截止时间</button><button data-s="pri">按优先级</button></div>`)}<div id="list"></div>`;
  let sort='due';
  const drawK=()=>{$('#k',el).innerHTML=kpis([{l:'全部待办',v:all.length,u:'件',s:'需要我接收、办理、审批、反馈或复核',click:'',on:kf===''},
    {l:'紧急事项',v:all.filter(t=>t.pri==='紧急').length,u:'件',tone:'crit',s:'优先级为紧急',click:'urgent',on:kf==='urgent'},
    {l:'24 小时内到期',v:all.filter(near).length,u:'件',tone:'warn',s:'临期，请尽快处理',click:'near',on:kf==='near'},
    {l:'已超期',v:all.filter(over).length,u:'件',tone:'crit',s:'已超过办理时限',click:'over',on:kf==='over'},
    {l:'今日新增',v:all.filter(today).length,u:'件',tone:'info',s:'今日 00:00 起新接收',click:'today',on:kf==='today'}]);
    $$('[data-kpi]',el).forEach(k=>k.onclick=()=>{kf=kf===k.dataset.kpi?'':k.dataset.kpi;drawK();apply()})};
  const drawT=()=>{$('#tb',el).innerHTML=tabs([['','全部',all.length],...TODO_ST.map(s=>[s,s,cnt(s)])],st);$$('#tb [data-tab]',el).forEach(b=>b.onclick=()=>{st=b.dataset.tab;drawT();apply()})};
  const ord={紧急:0,高:1,中:2,低:3};
  const lp=listPager($('#list',el),[],10,t=>{const d=dueText(t.due);return`<div class="li" data-id="${t.id}"><div class="pri" style="background:${PRICOL[t.pri]}"></div>
    <div><div class="t1">${esc(t.title)}</div><div class="t2" style="margin-top:8px">${tag(t.status,'info')}${tag(t.pri+'优先级',priTone(t.pri))}${tag(t.type,'neutral')}</div>
    <div class="t2"><span>来源 <b>${cname(t.center)}</b></span><span>场所 <b>${esc(t.site.name)}</b></span><span>发起 <b>${esc(t.from)}</b> · ${esc(t.fromUnit)}</span><span>接收 <b>${fmtT(t.created)}</b></span><span class="num">${t.id}</span></div></div>
    <div class="rt"><span class="due ${d.c}">${d.t}</span><button class="btn sm pri" data-go="${t.id}">${t.status==='待接收'?'去接收':'前往办理'}${ICON.ext}</button></div></div>`},
    (box)=>{$$('.li',box).forEach(r=>r.onclick=e=>{const t=all.find(x=>x.id===r.dataset.id);if(e.target.closest('[data-go]'))return goBiz(t);detail(t)})});
  function apply(){let L=all.filter(t=>(!st||t.status===st)&&(!f.c||cname(t.center)===f.c)&&(!f.t||t.type===f.t)&&(!f.p||t.pri===f.p)&&(!f.q||(t.title+t.id+t.site.name).includes(f.q)));
    if(f.r){const lim={'今日':(NOW.getHours()*60+NOW.getMinutes()),'近 3 天':4320,'近 7 天':10080}[f.r];L=L.filter(t=>NOW-t.created<lim*60e3)}
    if(kf==='urgent')L=L.filter(t=>t.pri==='紧急');if(kf==='near')L=L.filter(near);if(kf==='over')L=L.filter(over);if(kf==='today')L=L.filter(today);
    L=[...L].sort(sort==='due'?(a,b)=>a.due-b.due:(a,b)=>ord[a.pri]-ord[b.pri]||a.due-b.due);lp.set(L)}
  $$('#sort button',el).forEach(b=>b.onclick=()=>{sort=b.dataset.s;$$('#sort button',el).forEach(x=>x.classList.toggle('on',x===b));apply()});
  $('#rf',el).onclick=()=>{toast('已刷新，待办与各业务中心状态同步');apply()};
  drawK();drawT();bindFilters(el,v=>{f=v;apply()});
  function goBiz(t){toast(`已进入「${routeName(t.route)}」原业务页面办理，完成后工作台自动同步状态`);ctx.go(t.route)}
  function detail(t){const d=dueText(t.due);const act=t.status.slice(1);
    const flow=[{h:`${esc(t.fromUnit)} 发起`,t:fmtDT(new Date(t.created.getTime()-RI2(t)*60000))},{h:`${cname(t.center)} 按责任分配规则派发至本人`,t:fmtDT(t.created)},{h:`<b>当前：待本人${act}</b> · ${d.t}`,t:'',s:'cur'},{h:`${act}后回到 ${cname(t.center)} 继续流转`,t:'',s:''}];
    const biz=bizInfo(t);
    const dw=openDrawer({title:esc(t.title),tags:tag(t.status,'info')+tag(t.pri+'优先级',priTone(t.pri))+tag(t.type,'neutral'),sub:`<span class="num">${t.id}</span>`,
      body:`<div class="sec"><h4>事项摘要</h4><div class="note-box">${esc(t.summary)}</div></div>
      <div class="sec"><h4>基本信息</h4>${kv([['来源中心',cname(t.center)],['业务类型',esc(t.type)],['办理动作',act],['优先级',t.pri],['截止时间',`<span class="due ${d.c}">${fmtDT(t.due)}（${d.t}）</span>`],['接收时间',fmtDT(t.created)],['发起人',esc(t.from)],['发起单位',esc(t.fromUnit)],['关联场所',esc(t.site.name)],['所属区域',`${CITIES[t.site.ci].name} · ${COUNTIES[t.site.ki].name}`]])}</div>
      <div class="sec"><h4>业务信息（来自 ${cname(t.center)}）</h4>${kv(biz)}</div>
      <div class="sec"><h4>流转记录</h4>${timeline(flow)}</div>
      <div class="warn-box">工作台只展示摘要和办理状态。具体${act}请进入「${routeName(t.route)}」原业务页面完成，原单据与审批规则以业务中心为准。</div>`,
      foot:`${MGR()?'<button class="btn" id="dTr">转办</button>':''}<span class="sp"></span><button class="btn" id="dSrc">查看原业务单</button>${t.status==='待接收'?'<button class="btn pri" id="dRcv">接收</button>':''}<button class="btn pri" id="dGo">前往办理${ICON.ext}</button>`});
    $('#dGo').onclick=()=>goBiz(t);$('#dSrc').onclick=()=>{toast(`打开 ${cname(t.center)} 原业务单 ${t.id}（只读）`)};
    if($('#dRcv'))$('#dRcv').onclick=()=>{t.status='待办理';closeDrawer();toast('已接收，状态同步为“待办理”');drawT();apply()};
    if($('#dTr'))$('#dTr').onclick=()=>{openModal({title:'转办',body:`<div class="row" style="margin-bottom:12px"><span class="muted" style="width:70px">转办给</span><select class="inp" style="flex:1">${[name(),name(),name()].map(n=>`<option>${n}（${role().unit}）</option>`)}</select></div>
      <div class="row"><span class="muted" style="width:70px">转办说明</span><input class="inp" style="flex:1" placeholder="选填"></div><div class="muted" style="margin-top:10px;font-size:13px">转办权限以业务中心责任分配规则为准，转办后由业务中心重新派发。</div>`,
      foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="trOk">确认转办</button>'});$('#trOk').onclick=()=>{closeDrawer();toast('转办申请已提交至业务中心')}}}
}
const RI2=t=>(t.id.charCodeAt(t.id.length-1)%40)+5;
function bizInfo(t){const s=t.site;const m={
  预警核查:[['预警等级','二级'],['触发信号','周界防区 3 触网告警 + 视频检测到人员'],['关联设备','周界围栏 防区 3、东侧球机'],['研判结论','疑似入侵，待现场核实']],
  风险处置:[['风险等级','较大'],['监测值','可燃气体 18 %LEL（阈值 20）'],['关联设备','电缆层可燃气体探测器 G-07'],['推演影响','电缆层、配电室']],
  隐患整改:[['隐患等级','三级'],['发现方式','视频智能巡检'],['整改要求','清理堆放物，保持通道宽度 ≥ 1.4 m'],['整改期限','3 天']],
  整改复核:[['整改单位',`${s.name}运维班`],['提交材料','整改前后照片 4 张'],['复核要点','标志常亮、指向正确'],['复核方式','现场或视频复核']],
  动火审批:[['动火级别','二级动火'],['作业部位','2# 主变本体'],['作业时间','明日 09:00–15:00'],['监护人',name()],['应急物资','灭火器 4 具、灭火毯 2 条']],
  设备运维:[['故障设备','消防水泵控制柜 1#'],['故障现象','自动启泵失败'],['报修来源','消防水系统监测'],['要求时限','4 小时内到场']],
  事件处置:[['响应级别','二级响应'],['事发设备','3# 储能舱 2 簇 T-0312'],['工单','GD-20261217-0042'],['当前进展','温度回落，持续监测']],
  人工接管:[['联动预案','火警安消联动'],['失败动作','喷淋联动回执超时（30 秒）'],['已执行动作','视频复核、门禁疏散、应急广播'],['建议','现场确认喷淋阀状态']],
  联动异常确认:[['联动预案','火警安消联动'],['失败动作','门禁疏散开启 · 设备离线'],['补偿策略','已重试 2 次，转人工']]};
  return m[t.type]||[['关联场所',s.name],['业务说明',t.summary,true]]}

/* ================= 我的任务 ================= */
function task(el,ctx){const all=tasks();let tb='',f={};
  el.innerHTML=head('我的任务',`本人发起、负责或参与的任务，关注进展 · ${roleLine()}`)+`<div id="k"></div><div class="mt" id="tb"></div>
    ${filterBar([{k:'q',type:'text',ph:'搜索任务名称、编号'},{k:'c',l:'来源中心',opts:Object.values(CENTERS)},{k:'t',l:'任务类型',opts:[...new Set(all.map(t=>t.type))]},{k:'s',l:'状态',opts:TASK_ST.map(s=>s[0])},{k:'p',l:'计划完成',opts:['本周','本月','已逾期']}])}
    <div class="grid" style="grid-template-columns:minmax(0,1fr) 300px;align-items:start"><div id="tbl"></div><div id="aside"></div></div>`;
  const by=s=>all.filter(t=>t.status===s).length;
  $('#k',el).innerHTML=kpis([{l:'进行中',v:by('进行中'),u:'项',tone:'info'},{l:'待启动',v:by('待启动'),u:'项'},{l:'待验收',v:by('待验收'),u:'项',tone:'warn'},{l:'已逾期',v:by('已逾期'),u:'项',tone:'crit'},{l:'已完成',v:by('已完成'),u:'项',tone:'good'}]);
  const drawT=()=>{$('#tb',el).innerHTML=tabs([['','全部',all.length],['发起','我发起的',all.filter(t=>t.my==='发起').length],['负责','我负责的',all.filter(t=>t.my==='负责').length],['参与','我参与的',all.filter(t=>t.my==='参与').length]],tb);
    $$('#tb [data-tab]',el).forEach(b=>b.onclick=()=>{tb=b.dataset.tab;drawT();apply()})};drawT();
  const stTone=s=>TASK_ST.find(x=>x[0]===s)[1];
  const T=mountTable($('#tbl',el),{rows:[],pageSize:10,onRow:t=>detail(t),cols:[
    {t:'任务名称',r:t=>`<div style="font-weight:500">${esc(t.title)}</div><div class="muted num" style="font-size:13px">${t.id}</div>`},{t:'来源中心',r:t=>CENTERS[t.center]},{t:'任务类型',k:'type'},
    {t:'我的角色',r:t=>tag(t.my==='发起'?'发起人':t.my==='负责'?'负责人':'参与人',t.my==='负责'?'cyan':t.my==='发起'?'info':'neutral')},{t:'负责人',k:'owner'},
    {t:'进度',w:150,r:t=>prog(t.progress,t.status==='已逾期'?'#e5484d':null)},{t:'状态',r:t=>tag(t.status,stTone(t.status))},
    {t:'计划完成',r:t=>`<span class="${t.status==='已逾期'?'due over':''}">${fmtT(t.end)}</span>`},{t:'最近更新',r:t=>`<span class="muted">${fmtT(t.updated)}</span>`}]});
  function apply(){let L=all.filter(t=>(!tb||t.my===tb)&&(!f.c||CENTERS[t.center]===f.c)&&(!f.t||t.type===f.t)&&(!f.s||t.status===f.s)&&(!f.q||(t.title+t.id).includes(f.q)));
    if(f.p==='已逾期')L=L.filter(t=>t.status==='已逾期');if(f.p==='本周')L=L.filter(t=>t.end-NOW<7*864e5&&t.end>NOW);if(f.p==='本月')L=L.filter(t=>t.end-NOW<30*864e5&&t.end>NOW);T.set(L)}
  bindFilters(el,v=>{f=v;apply()});
  $('#aside',el).innerHTML=card('任务状态说明',`<div style="display:flex;flex-direction:column;gap:10px;font-size:14px">${[['待启动','已创建或已分派，未到计划开始时间'],['进行中','已开始执行，按里程碑推进'],['待验收','执行完成，等待发起人或业务中心验收'],['已完成','验收通过并归档'],['已逾期','超过计划完成时间仍未完成，自动标红并提醒'],['已暂停','因条件不具备暂停，需说明原因']].map(([s,d])=>`<div>${tag(s,stTone(s))}<div class="muted" style="margin-top:4px">${d}</div></div>`).join('')}</div>`)+
    `<div class="mt">${card('逾期提醒',all.filter(t=>t.status==='已逾期').slice(0,4).map(t=>`<div style="padding:8px 0;border-bottom:1px solid var(--line);cursor:pointer" data-od="${t.id}"><div>${esc(t.title)}</div><div class="due over" style="font-size:13px">计划 ${fmtT(t.end)} · 进度 ${t.progress}%</div></div>`).join('')||'<div class="muted">暂无逾期任务</div>')}</div>`;
  $$('[data-od]',el).forEach(d=>d.onclick=()=>detail(all.find(t=>t.id===d.dataset.od)));
  function detail(t){const cur=t.ms.findIndex(m=>!m.done);const mine=t.my==='负责';
    openDrawer({title:esc(t.title),tags:tag(t.status,stTone(t.status))+tag(t.my==='发起'?'我发起':t.my==='负责'?'我负责':'我参与',t.my==='负责'?'cyan':'info')+tag(t.type,'neutral'),sub:`<span class="num">${t.id}</span>`,
      body:`<div class="sec"><h4>任务进度</h4>${steps(t.ms.map(m=>m.m),cur<0?t.ms.length:cur)}<div style="margin-top:10px">${prog(t.progress,t.status==='已逾期'?'#e5484d':null)}</div></div>
      <div class="sec"><h4>任务信息</h4>${kv([['来源中心',CENTERS[t.center]],['任务类型',t.type],['发起人',esc(t.initiator)],['负责人',esc(t.owner)],['计划开始',fmtDT(t.start)],['计划完成',`<span class="${t.status==='已逾期'?'due over':''}">${fmtDT(t.end)}</span>`],['任务说明',esc(t.desc),true]])}</div>
      <div class="sec"><h4>参与人（${t.parts.length}）</h4><div class="row" style="flex-wrap:wrap">${t.parts.map(p=>`<span class="chip">${esc(p)}</span>`).join('')}</div></div>
      <div class="sec"><h4>进展记录</h4>${timeline([{h:`${esc(t.owner)} 更新进度至 ${t.progress}%`,t:fmtDT(t.updated),s:'cur'},{h:'完成“现场排查”，发现问题 5 项',t:fmtDT(new Date(t.start.getTime()+3*864e5))},{h:`${esc(t.initiator)} 创建任务并分派`,t:fmtDT(t.start)}])}</div>`,
      foot:`<span class="sp"></span><button class="btn" id="tSrc">在 ${CENTERS[t.center]} 中查看${ICON.ext}</button>${mine?'<button class="btn pri" id="tUp">更新进展</button>':''}`});
    $('#tSrc').onclick=()=>toast(`打开 ${CENTERS[t.center]} 中的任务原单（演示）`);if($('#tUp'))$('#tUp').onclick=()=>toast('进展在原业务模块中填报，提交后自动同步到工作台')}
}

/* ================= 我的已办 ================= */
function done(el,ctx){const all=dones();let f={};
  const wk=all.filter(d=>NOW-d.time<7*864e5),mo=all.filter(d=>NOW-d.time<30*864e5);
  el.innerHTML=head('我的已办',`本人已经完成的办理记录 · ${roleLine()}`,`<button class="btn" id="ex">${ICON.export}导出记录</button>`)+
    kpis([{l:'近 7 天已办',v:wk.length,u:'件',tone:'info'},{l:'近 30 天已办',v:mo.length,u:'件'},{l:'平均办理时长',v:Math.round(all.reduce((t,d)=>t+d.cost,0)/all.length),u:'分钟'},{l:'办理后仍在流转',v:all.filter(d=>d.flow==='流转中').length,u:'件',tone:'warn',s:'可跟踪后续节点'}])+
    `<div class="mt"></div>${filterBar([{k:'q',type:'text',ph:'搜索事项名称、编号'},{k:'c',l:'来源中心',opts:Object.values(CENTERS)},{k:'a',l:'我的操作',opts:['接收','办理','审批','反馈','复核']},{k:'r',l:'办理结果',opts:[...new Set(all.map(d=>d.result))]},{k:'p',l:'办理时间',opts:['近 7 天','近 30 天']}])}<div id="tbl"></div>`;
  const rt=r=>/驳回|不通过/.test(r)?'crit':/同意|通过|已处置|已反馈|已接收/.test(r)?'good':'info';
  const T=mountTable($('#tbl',el),{rows:[],onRow:d=>detail(d),cols:[{t:'事项',r:d=>`<div class="ell" style="max-width:380px">${esc(d.title)}</div><div class="muted num" style="font-size:13px">${d.id}</div>`},{t:'来源中心',r:d=>CENTERS[d.center]},{t:'业务类型',k:'type'},
    {t:'我的操作',k:'act'},{t:'办理结果',r:d=>tag(d.result,rt(d.result))},{t:'办理时间',r:d=>fmtDT(d.time)},{t:'耗时',align:'r',r:d=>`<span class="num">${d.cost}</span> 分钟`},{t:'流程状态',r:d=>d.flow==='流转中'?tag('流转中','warn'):`<span class="muted">${d.flow}</span>`}]});
  bindFilters(el,v=>{f=v;let L=all.filter(d=>(!f.c||CENTERS[d.center]===f.c)&&(!f.a||d.act===f.a)&&(!f.r||d.result===f.r)&&(!f.q||(d.title+d.id).includes(f.q)));
    if(f.p)L=L.filter(d=>NOW-d.time<(f.p==='近 7 天'?7:30)*864e5);T.set(L)});
  $('#ex',el).onclick=()=>toast('已生成办理记录导出文件（演示）');
  function detail(d){openDrawer({title:esc(d.title),tags:tag(d.result,rt(d.result))+tag(d.type,'neutral')+(d.flow==='流转中'?tag('流转中','warn'):tag('流程已结束','neutral')),sub:`<span class="num">${d.id}</span>`,
    body:`<div class="sec"><h4>办理信息</h4>${kv([['来源中心',CENTERS[d.center]],['业务类型',d.type],['我的操作',d.act],['办理结果',d.result],['办理时间',fmtDT(d.time)],['办理耗时',d.cost+' 分钟'],['关联场所',esc(d.site.name)],['流程状态',d.flow]])}</div>
    <div class="sec"><h4>我的办理意见</h4><div class="note-box">${esc(d.opinion)}</div></div>
    <div class="sec"><h4>操作过程</h4>${timeline([{h:`${esc(role().user)} ${d.act}：${d.result}`,t:fmtDT(d.time)},{h:'本人接收待办',t:fmtDT(new Date(d.time-d.cost*60000))},{h:`${CENTERS[d.center]} 派发`,t:fmtDT(new Date(d.time-(d.cost+12)*60000))},...(d.flow==='流转中'?[{h:'后续节点处理中',t:'',s:'cur'}]:[{h:'流程归档',t:fmtDT(new Date(d.time.getTime()+90*60000))}])])}</div>`,
    foot:`<span class="sp"></span><button class="btn pri" id="dSrc">查看原业务单${ICON.ext}</button>`});$('#dSrc').onclick=()=>toast(`打开 ${CENTERS[d.center]} 原业务单（只读）`)}
}

/* ================= 消息提醒 ================= */
function msg(el,ctx){const all=msgs();let cat='',unreadOnly=false;
  el.innerHTML=head('消息提醒',`与本人相关的业务通知和系统消息 · ${roleLine()}`,`<button class="btn" id="allRead">全部标为已读</button>`)+
    `<div class="grid" style="grid-template-columns:minmax(0,1fr) 320px;align-items:start"><div><div id="tb"></div><div class="row" style="margin-bottom:10px"><span class="sw" id="uo"></span><span class="sub">仅看未读</span></div><div id="list"></div></div><div id="aside"></div></div>`;
  const ICONC={任务提醒:'#fbb315',业务通知:'#2f8cff',预警通知:'#e5484d',系统消息:'#7d8aa3'};
  const drawT=()=>{$('#tb',el).innerHTML=tabs([['','全部',all.filter(m=>!m.read).length],...MSG_C.map(c=>[c,c,all.filter(m=>m.cat===c&&!m.read).length])],cat);$$('#tb [data-tab]',el).forEach(b=>b.onclick=()=>{cat=b.dataset.tab;drawT();apply()})};
  const lp=listPager($('#list',el),[],10,m=>`<div class="li ${m.read?'':'unread'}" data-id="${m.id}"><div class="pri" style="background:${ICONC[m.cat]}"></div><div><div class="t1">${esc(m.title)}</div>
    <div class="t2">${tag(m.cat,m.cat==='预警通知'?(m.lv||'crit'):m.cat==='任务提醒'?'warn':m.cat==='业务通知'?'info':'neutral')}<span>${esc(m.body)}</span></div></div><div class="rt"><span class="muted" style="font-size:13px">${fmtT(m.time)}</span>${m.route?`<button class="btn sm" data-go>查看</button>`:''}</div></div>`,
    box=>$$('.li',box).forEach(r=>r.onclick=e=>{const m=all.find(x=>x.id===r.dataset.id);m.read=true;ctx.refreshBadges();if(e.target.closest('[data-go]')&&m.route){ctx.go(m.route);return}apply();drawT();open(m)}));
  function apply(){lp.set(all.filter(m=>(!cat||m.cat===cat)&&(!unreadOnly||!m.read)))}
  $('#uo',el).onclick=e=>{unreadOnly=!unreadOnly;e.currentTarget.classList.toggle('on',unreadOnly);apply()};
  $('#allRead',el).onclick=()=>{all.forEach(m=>m.read=true);ctx.refreshBadges();drawT();apply();toast('全部消息已标为已读')};
  function open(m){openDrawer({title:esc(m.title),tags:tag(m.cat,'info'),sub:fmtDT(m.time),body:`<div class="note-box">${esc(m.body)}</div>`,foot:m.route?`<button class="btn pri" id="mg">前往查看${ICON.ext}</button>`:''});if(m.route)$('#mg').onclick=()=>ctx.go(m.route)}
  const ch=['平台','移动应用','短信'];const def={任务提醒:[1,1,0],业务通知:[1,1,0],预警通知:[1,1,1],系统消息:[1,0,0]};
  $('#aside',el).innerHTML=card('接收设置',`<table class="tbl" style="font-size:14px"><thead><tr><th>类别</th>${ch.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${MSG_C.map(c=>`<tr><td>${c}</td>${def[c].map(v=>`<td><span class="sw ${v?'on':''}" data-sw></span></td>`).join('')}</tr>`).join('')}</tbody></table>
    <div class="muted" style="font-size:13px;margin-top:10px">一级、二级预警按责任链强制推送，不可关闭；短信仅使用已审批渠道。</div>`)+`<div class="mt">${card('今日概况',`<div class="grid g2">${MSG_C.map(c=>`<div class="mini-stat"><span class="v num">${all.filter(m=>m.cat===c&&NOW-m.time<864e5).length}</span><span class="l">${c}</span></div>`).join('')}</div>`)}</div>`;
  $$('[data-sw]',el).forEach(s=>s.onclick=()=>{s.classList.toggle('on');toast('接收设置已更新')});
  drawT();apply()}

export default{key:'workbench',label:'工作台',numbered:true,note:'工作台汇聚七大业务中心推送给本人的事项，只做任务汇聚、进度跟踪与消息触达；具体办理进入对应业务中心原页面完成。',pages:[
  {k:'todo',l:'我的待办',render:todo,cnt:()=>todos().length},{k:'task',l:'我的任务',render:task,cnt:()=>tasks().filter(t=>t.status!=='已完成').length},
  {k:'done',l:'我的已办',render:done},{k:'msg',l:'消息提醒',render:msg,cnt:()=>msgs().filter(m=>!m.read).length}]};

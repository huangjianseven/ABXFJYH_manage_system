// 告警详情 / 处置时间线 / 任务派发 / 设备详情 / 视频 / 传感器 / 机器人 / 重大事件
import {SITES,CITIES,COUNTIES,ALARMS,DEVICES,MAJOR,ROBOT,robotAlarms,robotTasks,LVN,LVC,NODES,isOpen,NOW,KM,cityUnit,siteUnit,pname} from './model.js';
import {personsOf,mulberry32,short} from './data.js';
import {state,set,role,canDispatch} from './state.js';
import {$,$$,esc,fmtT,fmtTS,hm,fmtN,pct,lvTag,tag,stTag,drawer,closeDrawer,modal,toast,sensorChart} from './ui.js';
import {attachVideo} from './video.js';
export const PLAT='安保消防集约化管理平台.html';
const catN=c=>c==='sec'?'安防':'消防';
let REFRESH=()=>{};export const setRefresh=f=>REFRESH=f;
const kv=(rows,cls='')=>`<div class="kv ${cls}">${rows.map(([k,v,f])=>`<div class="${f?'full':''}"><span>${esc(k)}</span><span>${v}</span></div>`).join('')}</div>`;
const loc=s=>`${CITIES[s.ci].name} · ${COUNTIES[s.ki].name} · ${esc(s.name)}`;

/* ================= 告警详情与处置全过程 ================= */
export function alarmDetail(a){const can=canDispatch(a.site)&&isOpen(a)&&(a.status==='待核实'||a.status==='待派发');
  const nodes=NODES.map((n,i)=>{const r=a.tl[i];if(r)return`<div class="e done"><div class="nh"><b>${n}</b><span class="num">${fmtTS(r.time)}</span></div><div class="nd">${esc(r.who)} · ${esc(r.note)}</div><div class="nr">${tag(r.res,'ok')}</div></div>`;
    const cur=i===a.tl.length;return`<div class="e ${cur?'cur':'todo'}"><div class="nh"><b>${n}</b><span>${cur?'待处理':'—'}</span></div><div class="nd">${cur?'当前环节，等待办理':'尚未发生'}</div></div>`}).join('');
  const d=drawer('dwA',{width:640,title:`${lvTag(a.lv)} ${esc(a.name)}`,sub:`<span class="num">${a.id}</span> · ${catN(a.cat)} · ${esc(a.type)} · ${stTag(a.status)}${a.upgraded?' '+tag('已升级重大事件','lv1'):''}${a.over?' '+tag('已超时','lv1'):''}`,
    body:`<div class="sec"><h4>基本信息</h4>${kv([['事件编号',`<span class="num">${a.id}</span>`],['专业类别',catN(a.cat)],['风险等级',`<span style="color:${LVC[a.lv]}">${LVN[a.lv]}</span>`],['告警类型',esc(a.type)],['发生时间',fmtTS(a.t)],['发现时间',fmtTS(a.found)],['来源系统',esc(a.src)],['来源设备',esc(a.device)],
      ['所属单位',esc(a.unit)],['场所',esc(a.site.name)],['区域',esc(a.area)],['所在地',`${CITIES[a.site.ci].name} · ${COUNTIES[a.site.ki].name}`],['当前状态',stTag(a.status)],['当前责任人',a.owner?`${esc(a.ownerUnit)} · ${esc(a.owner)}`:'<span class="mut">尚未派发</span>'],
      ['处理时限',a.deadline?`<span style="color:${a.over?'#ff8a8a':'inherit'}">${fmtT(a.deadline)}${a.over?'（已超时）':''}</span>`:'—']])}</div>
    <div class="sec"><h4>现场信息</h4><div class="acts"><button class="abtn" data-v>${IC.cam}关联视频画面</button><button class="abtn" data-s>${IC.chart}关联传感器数据</button><button class="abtn" data-d>${IC.dev}关联设备详情</button></div>
      <div class="mut" style="margin-top:8px">现场照片/附件：${a.photos?`${a.photos} 张（演示占位，无真实照片）`:'暂无'}</div></div>
    <div class="sec"><h4>处置时间线 <span class="mut" style="font-weight:400">已发生 ${a.tl.length}/9 个节点，未发生节点不伪造记录</span></h4><div class="ptl">${nodes}</div></div>`,
    foot:`<a class="abtn" href="${PLAT}#/warn/desk" title="进入预警处置工作台">进入业务处置页面</a><span style="flex:1"></span>${can?'<button class="abtn pri" data-dp>派发任务</button>':role().dispatch?(isOpen(a)?`<span class="mut">${role().scope(a.site)?'已派发，可在业务处置页面改派':'超出本人授权范围，仅可查看'}</span>`:'<span class="mut">已闭环</span>'):'<span class="mut">当前角色仅可查看，不可派发</span>'}`});
  d.querySelector('[data-v]').onclick=()=>videoModal({site:a.site,area:a.area,alarm:a,hot:a.upgraded});
  d.querySelector('[data-s]').onclick=()=>sensorModal(a.devRef||fakeDev(a),a);
  d.querySelector('[data-d]').onclick=()=>deviceDetail(a.devRef||fakeDev(a));
  const dp=d.querySelector('[data-dp]');if(dp)dp.onclick=()=>dispatch(a)}
function fakeDev(a){return{id:'D'+a.id.slice(-8).replace(/\D/g,''),cat:a.cat,c:a.devCat,name:a.device,site:a.site,area:a.area,st:'告警',upd:a.found,virtual:true}}
const IC={cam:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="14" height="12" rx="2"/><path d="m16 10 6-3v10l-6-3"/></svg>',
  chart:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/></svg>',
  dev:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 9h6v6H9z"/></svg>'};

/* ================= 任务派发 ================= */
function unitsFor(a){const s=a.site;const L=[{n:siteUnit(s)+'运维班',s},{n:siteUnit(s)+'安保队',s},{n:cityUnit(s.ci)+'应急抢修队',s:SITES.find(x=>x.ci===s.ci&&x!==s)||s},{n:cityUnit(s.ci)+'变电运维中心',s:SITES.filter(x=>x.ci===s.ci)[1]||s}];
  return state.role==='base'?L.slice(0,2):L}
export function dispatch(a){if(!canDispatch(a.site))return toast('超出授权范围，不能派发');const U=unitsFor(a);
  const people=i=>personsOf(U[i].s).filter(p=>p.qual==='有效'&&p.code==='绿码');
  const m=modal({title:`派发处置任务 · <span class="num">${a.id}</span>`,width:760,body:`<div class="form">
    <label>关联告警编号<input value="${a.id} · ${esc(a.name)}" readonly></label>
    <label>责任单位<select id="fU">${U.map((u,i)=>`<option value="${i}">${esc(u.n)}</option>`).join('')}</select></label>
    <label>指定责任人<select id="fP"></select></label>
    <label>任务类型<select id="fT">${['现场核实','现场处置','设备检修','加强巡查','整改复核'].map(x=>`<option>${x}</option>`).join('')}</select></label>
    <label>处理时限<select id="fD">${(a.lv<=2?['30 分钟','1 小时','2 小时']:['2 小时','4 小时','当日内']).map(x=>`<option>${x}</option>`).join('')}</select></label>
    <label>优先级<select id="fR">${['紧急','高','中','低'].map((x,i)=>`<option ${i===Math.min(3,a.lv-1)?'selected':''}>${x}</option>`).join('')}</select></label>
    <label class="full">处置要求<textarea id="fQ" rows="2">${esc(`到达${a.site.name}${a.area}核实“${a.name}”，按规程处置并反馈现场照片。`)}</textarea></label>
    <label class="full">补充说明<input id="fN" placeholder="选填"></label></div>
    <div class="mut" style="margin-top:6px">责任单位与责任人按当前账号（${esc(role().user)} · ${esc(role().name)}）的授权范围加载，仅列出资质有效、安全码为绿码的在岗人员。</div>`,
    foot:`<button class="abtn" data-mx>取消</button><button class="abtn pri" id="fNext">下一步：确认派发</button>`});
  const fillP=()=>{const P=people(+$('#fU',m).value);$('#fP',m).innerHTML=P.length?P.map(p=>`<option>${esc(p.name)}（${esc(p.job)}）</option>`).join(''):'<option value="">该单位暂无可派发人员</option>'};fillP();$('#fU',m).onchange=fillP;
  $('#fNext',m).onclick=()=>{const v={u:U[+$('#fU',m).value].n,p:$('#fP',m).value,t:$('#fT',m).value,d:$('#fD',m).value,r:$('#fR',m).value,q:$('#fQ',m).value,n:$('#fN',m).value};if(!v.p)return toast('请选择责任人');
    m.querySelector('.mb').innerHTML=`<div class="confirm">${kv([['关联告警',`<span class="num">${a.id}</span> · ${esc(a.name)}`,1],['责任单位',esc(v.u)],['责任人',esc(v.p)],['任务类型',v.t],['处理时限',v.d],['优先级',v.r],['派发人',`${esc(role().user)}（${esc(role().unit)}）`],['派发时间',fmtTS(new Date())],['处置要求',esc(v.q),1],['补充说明',esc(v.n||'—'),1]])}</div>
      <div class="warn-box">确认后告警状态更新为“待接收”，处置时间线新增派发记录，列表、地图与处置统计同步更新。</div>`;
    m.querySelector('.mf').innerHTML=`<button class="abtn" id="fBack">返回修改</button><button class="abtn pri" id="fOk">确认派发</button>`;
    $('#fBack',m).onclick=()=>{m.close();dispatch(a)};
    $('#fOk',m).onclick=()=>{const now=new Date();const me=`${role().user}（${role().name}）`;
      if(a.tl.length<3)a.tl.push({node:'核实/确认',time:now,who:me,note:'派发前确认告警属实',res:'已确认'});
      a.tl.push({node:'任务派发',time:new Date(now.getTime()+1000),who:me,note:`派发至 ${v.u} · ${v.p.replace(/（.*/,'')}；${v.t}，时限 ${v.d}，优先级 ${v.r}。${v.q}${v.n?'；'+v.n:''}`,res:'已派发'});
      a.status='待接收';a.owner=v.p.replace(/（.*/,'');a.ownerUnit=v.u;const mins={'30 分钟':30,'1 小时':60,'2 小时':120,'4 小时':240,'当日内':720}[v.d];a.deadline=new Date(now.getTime()+mins*60000);
      m.close();toast(`已派发至 ${v.u} · ${a.owner}，状态更新为“待接收”`);REFRESH();alarmDetail(a)}}}

/* ================= 设备详情 / 传感器 / 视频 ================= */
const PARAMS={视频监控设备:[['视频流状态','',null,'正常'],['码率','Mbps',null,4.2]],周界防护设备:[['围栏电压','kV',6,8.6],['短路/断线','',null,'正常']],'门禁/道闸设备':[['出入口状态','',null,'关闭'],['今日通行','次',null,86]],
  人员识别设备:[['今日识别','次',null,214],['陌生人员','次',null,1]],车辆识别设备:[['今日识别','次',null,47]],其他安防设备:[['设备状态','',null,'正常']],
  火灾报警设备:[['烟雾浓度','dB/m',.09,.03],['温度','℃',57,26]],消防水系统设备:[['水池液位','m',2.5,4.6],['管网压力','MPa',.15,.42]],电气火灾监测设备:[['剩余电流','mA',300,126],['线缆温度','℃',70,41]],
  可燃气体监测设备:[['可燃气体','%LEL',20,2.1]],储能消防设备:[['簇温','℃',60,31.5],['舱内 CO','ppm',50,4]],重点部位烟火监测:[['区域温度','℃',55,29]]};
const LOW={围栏电压:1,水池液位:1,管网压力:1};
function params(d){const bad=d.st==='告警';return(PARAMS[d.c]||[['设备状态','',null,'正常']]).map(([n,u,thr,v])=>{let val=v;if(typeof v==='number'&&bad&&thr!=null)val=LOW[n]?+(thr*.7).toFixed(2):+(thr*1.14).toFixed(thr<1?3:1);
  if(typeof v==='string'&&bad)val=n==='短路/断线'?'断线':n==='视频流状态'?'中断':n==='出入口状态'?'异常开启':'异常';if(d.st==='离线')val='—';
  if(d.c==='储能消防设备'&&d.site.name.includes('呈贡储能')&&n==='簇温')val=52.1;return{n,u,thr,v:val}})}
export function deviceDetail(d){const A=ALARMS.filter(a=>a.site===d.site&&a.cat===d.cat&&(a.devRef===d||a.devCat===d.c)).slice(0,6);const P=params(d);
  const dr=drawer('dwD',{width:560,title:esc(d.name),sub:`<span class="num">${d.id}</span> · ${esc(d.c)} · ${tag(d.st,{在线:'ok',告警:'lv1',故障:'lv2',屏蔽:'cy',离线:'off'}[d.st])}`,
    body:`<div class="sec"><h4>设备信息</h4>${kv([['设备名称',esc(d.name)],['设备编码',`<span class="num">${d.id}</span>`],['设备类型',esc(d.c)],['专业',catN(d.cat)],['所属单位',esc(siteUnit(d.site))],['场所',esc(d.site.name)],['区域',esc(d.area)],['运行状态',d.st],['最近更新',fmtTS(d.upd)]])}</div>
    <div class="sec"><h4>实时监测参数 <span class="mut" style="font-weight:400">演示字段，正式字段以设备接口为准</span></h4>${kv(P.map(p=>[p.n,`<b class="num" style="color:${p.thr!=null&&typeof p.v==='number'&&(LOW[p.n]?p.v<p.thr:p.v>p.thr)?'#ff8a8a':'#fff'}">${p.v}</b> ${p.u}${p.thr!=null?`<span class="mut">（阈值 ${LOW[p.n]?'≥':'≤'} ${p.thr} ${p.u}）</span>`:''}`]))}</div>
    <div class="sec"><h4>关联告警（${A.length}）</h4>${A.length?A.map(a=>`<div class="ali" data-a="${a.id}">${lvTag(a.lv)}<span class="t">${esc(a.name)}</span>${stTag(a.status)}<span class="mut num">${fmtT(a.t)}</span></div>`).join(''):'<div class="mut">暂无关联告警</div>'}</div>`,
    foot:`<button class="abtn" data-v>${IC.cam}查看实时画面</button><button class="abtn pri" data-s>${IC.chart}查看传感器数据</button>`});
  $$('[data-a]',dr).forEach(x=>x.onclick=()=>alarmDetail(ALARMS.find(a=>a.id===x.dataset.a)));
  dr.querySelector('[data-v]').onclick=()=>videoModal({site:d.site,area:d.area,device:d});dr.querySelector('[data-s]').onclick=()=>sensorModal(d)}
export function sensorModal(d,a){const P=params(d).filter(p=>typeof p.v==='number');const r=mulberry32(d.id.length*7+d.site.id);
  const m=modal({title:`传感器数据 · ${esc(d.name)}`,width:760,body:P.length?`<div class="mut" style="margin-bottom:8px">${loc(d.site)} · ${esc(d.area)} · 演示数据（模拟曲线）</div>
    <div class="pgrid">${P.map((p,i)=>`<div class="pc ${i?'':'on'}" data-p="${i}"><span class="mut">${p.n}</span><b class="num">${p.v}</b><span class="mut">${p.u}${p.thr!=null?` · 阈值 ${p.thr}`:''}</span></div>`).join('')}</div><div id="sc" style="margin-top:10px"></div>`:
    `<div class="mut">该设备没有已接入的数值型传感器参数（${esc(d.c)}），请查看视频画面或设备状态。</div>`});
  if(!P.length)return;const draw=i=>{const p=P[i];const vals=[...Array(60)].map((_,k)=>{const base=typeof p.v==='number'?p.v:0;const drift=(d.st==='告警'||a)&&!LOW[p.n]?(k/60)*(base*.25):0;return+(base-drift*(1-k/60)+(r()-.5)*base*.04).toFixed(3)});vals[59]=p.v;
    sensorChart($('#sc',m),{values:vals,thr:p.thr,unit:p.u,labels:[...Array(60)].map((_,k)=>`-${60-k}m`),color:'#36c5ff'})};draw(0);
  $$('[data-p]',m).forEach(x=>x.onclick=()=>{$$('[data-p]',m).forEach(y=>y.classList.toggle('on',y===x));draw(+x.dataset.p)})}
export function videoModal({site,area,alarm,device,hot}){const name=device&&/视频|烟火/.test(device.c)?device.name:`${area||'主控楼'}智能球机 01`;const now=new Date();
  const m=modal({title:`实时画面 · ${esc(name)}`,width:900,body:`<div class="vwrap"><canvas></canvas><span class="vtag">模拟画面 · 未接入真实视频流</span><span class="vosd">${esc(site.name)} · ${esc(name)}</span></div>
    ${kv([['摄像机',esc(name)],['所属单位',esc(siteUnit(site))],['场所 / 区域',`${esc(site.name)} · ${esc(area||'—')}`],['视频状态','在线（模拟）'],['最近更新',fmtTS(now)],['关联告警',alarm?`<span class="num">${alarm.id}</span> · ${esc(alarm.name)}`:device?`${ALARMS.filter(a=>a.site===site&&isOpen(a)).length} 条未闭环`:'—']])}`});
  attachVideo(m.querySelector('canvas'),{seed:site.id*97+(area||'').length,hot:!!hot})}

/* ================= 场所摘要卡（地图侧边） ================= */
export function siteCard(box,s,{cat,onEnter,onAlarm}){const A=ALARMS.filter(a=>a.site===s&&isOpen(a)&&(!cat||a.cat===cat)).sort((x,y)=>x.lv-y.lv);const Dv=DEVICES.filter(d=>d.site===s&&(!cat||d.cat===cat));
  const on=Dv.filter(d=>d.st==='在线').length;const mj=MAJOR.find(m=>m.site===s&&m.state!=='已归档');const mon=ALARMS.filter(a=>a.site===s&&(!cat||a.cat===cat)).length;
  box.innerHTML=`<div class="sc-h"><b>${esc(s.name)}</b><button class="x" data-cx>×</button></div><div class="sc-b">${kv([['所属单位',esc(siteUnit(s))],['场所类型',esc(s.type)],['所在地',`${CITIES[s.ci].name} · ${COUNTIES[s.ki].name}`],
    ['风险等级',A.length?`<span style="color:${LVC[A[0].lv]}">${LVN[A[0].lv]}</span>`:'<span style="color:#5fd676">正常</span>'],[`${cat?catN(cat):'安消'}告警（本月）`,`${mon} 条 · 未闭环 ${A.length}`],[`${cat?catN(cat):''}设备在线率`,Dv.length?`${pct(on,Dv.length).toFixed(1)}%（${on}/${Dv.length}）`:'—'],['在办事件',mj?`<span style="color:#ff8a8a">${esc(mj.name)}</span>`:'无',1]],'one')}
    <div class="sc-l">${A.slice(0,6).map(a=>`<div class="ali" data-a="${a.id}">${lvTag(a.lv)}<span class="t">${esc(a.name)}</span>${stTag(a.status)}</div>`).join('')||'<div class="mut">当前无未闭环风险</div>'}</div></div>
    <div class="sc-f"><button class="abtn pri" data-en>进入场所详情（三维孪生）</button></div>`;
  box.style.display='flex';box.querySelector('[data-cx]').onclick=()=>{box.style.display='none';set({site:null})};box.querySelector('[data-en]').onclick=()=>onEnter(s);
  $$('[data-a]',box).forEach(x=>x.onclick=()=>riskCard(box,ALARMS.find(a=>a.id===x.dataset.a),()=>siteCard(box,s,{cat,onEnter,onAlarm})))}
export function riskCard(box,a,back){const can=canDispatch(a.site)&&(a.status==='待核实'||a.status==='待派发');
  box.innerHTML=`<div class="sc-h">${back?'<button class="bk" data-bk>‹</button>':''}<b>${esc(a.name)}</b><button class="x" data-cx>×</button></div><div class="sc-b">${kv([['风险等级',`<span style="color:${LVC[a.lv]}">${LVN[a.lv]}</span>`],['类别',`${catN(a.cat)} · ${esc(a.type)}`],['单位 / 场所',`${esc(a.unit)} · ${esc(a.site.name)}`],['区域',esc(a.area)],['发生时间',fmtTS(a.t)],['发现时间',fmtTS(a.found)],
    ['关联设备',esc(a.device)],['处置状态',stTag(a.status)+(a.over?' '+tag('已超时','lv1'):'')],['责任单位 / 人',a.owner?`${esc(a.ownerUnit)} · ${esc(a.owner)}`:'<span class="mut">尚未派发</span>'],['最近更新',fmtTS(a.tl[a.tl.length-1].time)]],'one')}</div>
    <div class="sc-f wrap"><button class="abtn" data-d>告警详情</button><button class="abtn" data-p>处置全过程</button><button class="abtn" data-v>${IC.cam}监控画面</button><button class="abtn" data-s>${IC.chart}传感器</button>${can?'<button class="abtn pri" data-dp>派发处置任务</button>':''}</div>`;
  box.style.display='flex';box.querySelector('[data-cx]').onclick=()=>{box.style.display='none'};if(back)box.querySelector('[data-bk]').onclick=back;
  box.querySelector('[data-d]').onclick=()=>alarmDetail(a);box.querySelector('[data-p]').onclick=()=>{alarmDetail(a);setTimeout(()=>{const t=$('#dwA .ptl');t&&t.scrollIntoView({behavior:'smooth'})},300)};
  box.querySelector('[data-v]').onclick=()=>videoModal({site:a.site,area:a.area,alarm:a,hot:a.upgraded});box.querySelector('[data-s]').onclick=()=>sensorModal(a.devRef||fakeDev(a),a);
  const dp=box.querySelector('[data-dp]');if(dp)dp.onclick=()=>dispatch(a)}

/* ================= 设备清单 ================= */
export function deviceList(title,list){const d=drawer('dwL',{width:640,title:esc(title),sub:`共 ${fmtN(list.length)} 台${list.length>80?' · 显示前 80 台':''}`,body:`<table class="tb"><thead><tr><th>设备</th><th>场所</th><th>状态</th><th>更新</th></tr></thead><tbody>${list.slice(0,80).map((x,i)=>`<tr data-i="${i}"><td>${esc(x.name)}<div class="mut num">${x.id}</div></td><td>${esc(x.site.name)}</td><td>${tag(x.st,{在线:'ok',告警:'lv1',故障:'lv2',屏蔽:'cy',离线:'off'}[x.st])}</td><td class="num mut">${hm(x.upd)}</td></tr>`).join('')}</tbody></table>`});
  $$('tr[data-i]',d).forEach(r=>r.onclick=()=>deviceDetail(list[+r.dataset.i]))}
export function alarmList(title,list){const d=drawer('dwL',{width:640,title:esc(title),sub:`共 ${list.length} 条`,body:list.map(a=>`<div class="ali big" data-a="${a.id}">${lvTag(a.lv)}<div class="t"><div>${esc(a.name)}</div><div class="mut">${esc(a.site.name)} · ${fmtT(a.t)} · <span class="num">${a.id}</span></div></div>${stTag(a.status)}</div>`).join('')||'<div class="mut">暂无</div>'});
  $$('[data-a]',d).forEach(x=>x.onclick=()=>alarmDetail(ALARMS.find(a=>a.id===x.dataset.a)))}

/* ================= 巡检机器人 ================= */
export function robotDrawer(kind){const R=ROBOT[kind],A=robotAlarms(kind),T=robotTasks(kind);const types={};A.forEach(a=>types[a.type]=(types[a.type]||0)+1);
  const d=drawer('dwR',{width:700,title:`${R.name}巡检 · 本月`,sub:'演示数据 · 发现告警按标准事件去重统计',body:`<div class="pgrid">${[['在管数量',R.fleet+' 台',`在线 ${R.online}`],['巡检任务',`${R.done}/${R.task}`,`完成率 ${pct(R.done,R.task).toFixed(1)}%`],['发现告警',A.length+' 条',`已闭环 ${A.filter(a=>!isOpen(a)).length}`],['覆盖点位',fmtN(R.points),`里程 ${R.km} km`]].map(([k,v,s])=>`<div class="pc"><span class="mut">${k}</span><b class="num">${v}</b><span class="mut">${s}</span></div>`).join('')}</div>
    <div class="sec"><h4>发现告警分类</h4>${Object.entries(types).sort((a,b)=>b[1]-a[1]).map(([t,n])=>`<div class="hb"><span class="n">${esc(t)}</span><span class="b"><i style="width:${n/Math.max(...Object.values(types))*100}%;background:#338ced"></i></span><b class="num">${n}</b></div>`).join('')}</div>
    <div class="sec"><h4>巡检发现告警清单</h4>${A.slice(0,8).map(a=>`<div class="ali" data-a="${a.id}">${lvTag(a.lv)}<span class="t">${esc(a.name)} · ${esc(a.site.name)}</span>${stTag(a.status)}</div>`).join('')}${A.length>8?`<div class="mut">… 共 ${A.length} 条</div>`:''}</div>
    <div class="sec"><h4>巡检任务</h4><table class="tb"><thead><tr><th>时间</th><th>场所</th><th>${kind==='dog'?'路线':'航线'} / 点位</th><th>装备</th><th>结果</th></tr></thead><tbody>${T.slice(0,12).map(t=>`<tr><td class="num">${fmtT(t.t)}</td><td>${esc(t.s.name)}</td><td>${t.route} · ${t.pts} 点</td><td>${t.dev}</td><td>${t.res==='正常'?tag('正常','ok'):t.res==='执行中'?tag('执行中','lv4'):tag(t.res,'lv3')}</td></tr>`).join('')}</tbody></table></div>`});
  $$('[data-a]',d).forEach(x=>x.onclick=()=>alarmDetail(ALARMS.find(a=>a.id===x.dataset.a)))}

/* ================= 重大事件 ================= */
export function majorDetail(m,{onLocate}={}){const s=m.site;
  const d=drawer('dwA',{width:640,title:`<span class="tag lv1">${m.lvl}</span> ${esc(m.name)}`,sub:`<span class="num">${m.id}</span> · ${catN(m.cat)} · ${esc(m.type)} · ${m.state}`,
    body:`<div class="sec"><h4>事件信息</h4>${kv([['事发单位',esc(siteUnit(s))],['场所',esc(s.name)],['发生时间',fmtTS(m.t)],['响应状态',m.state],['指挥/牵头',esc(m.lead),1],['处置力量',esc(m.force),1],['当前进展',esc(m.progress),1],['关联告警',m.alarmId?`<a data-al>${m.alarmId}</a>`:'—']])}</div>
    <div class="sec"><h4>应急处置时间线</h4><div class="ptl">${m.tl.map(([n,min,who,fb])=>min==null?`<div class="e todo"><div class="nh"><b>${n}</b><span>待处理</span></div><div class="nd">${esc(who)}</div></div>`:
      `<div class="e done"><div class="nh"><b>${n}</b><span class="num">${fmtT(new Date(m.t.getTime()+min*60000))}</span></div><div class="nd">${esc(who)}${fb?' · '+esc(fb):''}</div></div>`).join('')}</div></div>`,
    foot:`<button class="abtn" data-loc>地图定位</button><button class="abtn" data-v>${IC.cam}关联摄像机</button><button class="abtn" data-s>${IC.chart}设备状态</button><span style="flex:1"></span><a class="abtn pri" href="${PLAT}#/emergency/command">进入事件处置工作台</a>`});
  d.querySelector('[data-loc]').onclick=()=>{set({city:s.ci,county:s.ki,site:s});onLocate&&onLocate(s)};d.querySelector('[data-v]').onclick=()=>videoModal({site:s,area:m.cat==='fire'?'储能舱区':'周界',hot:m.cat==='fire'&&m.state!=='已归档',alarm:ALARMS.find(a=>a.id===m.alarmId)});
  d.querySelector('[data-s]').onclick=()=>{const dv=DEVICES.find(x=>x.site===s&&x.cat===m.cat)||{id:'D0',cat:m.cat,c:m.cat==='fire'?'储能消防设备':'周界防护设备',name:'关联设备',site:s,area:'',st:'告警',upd:new Date()};sensorModal(dv)};
  const al=d.querySelector('[data-al]');if(al)al.onclick=()=>alarmDetail(ALARMS.find(a=>a.id===m.alarmId))}

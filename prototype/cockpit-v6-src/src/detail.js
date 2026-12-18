// 详情层：告警详情与处置全过程、任务派发、设备/视频/传感器、场所详情、资源、储能下钻、重大事件、人财物明细
import {SITES,CITIES,COUNTIES,ALARMS,DEVICES,MAJOR,ROBOT,robotAlarms,robotTasks,inspTasks,FIRE_HZ,LVN,LVC,isOpen,NOW,EMG,cityUnit,siteUnit,nodesOf,majorNodes,essTree,FIRE_SYS,resource,DEV_CATS,devStat,AREAS_SEC,AREAS_FIRE} from './model.js';
import {personsOf,mulberry32,WATERS} from './data.js';
import {state,set,role,canDispatch,inScope,scopeName} from './state.js';
import {$,$$,esc,fmtT,fmtTS,hm,fmtN,pct,lvTag,tag,stTag,drawer,modal,toast,sensorChart} from './ui.js';
import {attachVideo} from './video.js';
import {ic} from './icons.js';
import {RES} from './map2d.js';
import {barList,ring} from './charts.js';
export const PLAT='安保消防集约化管理平台.html';
const catN=c=>c==='sec'?'安防':'消防';
let REFRESH=()=>{};export const setRefresh=f=>REFRESH=f;
const kv=(rows,cls='')=>`<div class="kv ${cls}">${rows.map(([k,v,f])=>`<div class="${f?'full':''}"><span>${esc(k)}</span><span>${v}</span></div>`).join('')}</div>`;
const sec=(t,body,ex='')=>`<div class="sec"><h4><span>${t}</span>${ex}</h4>${body}</div>`;
const devTone={在线:'ok',告警:'lv1',故障:'lv2',屏蔽:'cy',离线:'off'};
const SIM='<span class="simtag">模拟操作</span>';

/* ================= 告警详情与处置全过程 ================= */
function linkTable(rows,t0){return`<table class="tb lk"><thead><tr><th>联动动作</th><th>执行系统</th><th>触发时间</th><th>执行状态</th><th>回执时间</th><th>说明</th></tr></thead><tbody>${rows.map(([n,sys,tr,st,rc,why])=>{const bad=/超时|失败/.test(st);
  return`<tr class="${bad?'bad':''}"><td>${n}</td><td>${sys}</td><td class="num">${tr==null?'—':hm(new Date(t0.getTime()+tr*60000))+':'+String(Math.round(tr*60)%60).padStart(2,'0')}</td><td>${tag(st,bad?'lv1':st==='成功'?'ok':'off')}</td><td class="num">${rc==null?(bad?'无回执':'—'):hm(new Date(t0.getTime()+rc*60000))}</td><td>${esc(why||'')}</td></tr>`}).join('')}</tbody></table>`}
export function alarmDetail(a){const can=canDispatch(a.site)&&isOpen(a)&&(a.status==='待核实'||a.status==='待派发');const {names,recs}=nodesOf(a);const mj=MAJOR.find(m=>m.alarmId===a.id);
  const nodes=names.map((n,i)=>{const r=recs[i];if(r)return`<div class="e done"><div class="nh"><b>${n}</b><span class="num">${fmtTS(r.time)}</span></div><div class="nd">${esc(r.who)} · ${esc(r.note)}</div><div class="nr">${tag(r.res,'ok')}</div></div>`;
    const cur=i===recs.length;return`<div class="e ${cur?'cur':'todo'}"><div class="nh"><b>${n}</b><span>待处理</span></div><div class="nd">${cur?'当前环节，等待办理':'尚未发生'}</div></div>`}).join('');
  const fire=a.cat==='fire';
  const d=drawer('dwA',{width:680,title:`${lvTag(a.lv)} ${esc(a.name)}`,sub:`<span class="num">${a.id}</span> · ${catN(a.cat)} · ${esc(a.type)} · ${stTag(a.status)}${a.upgraded?' '+tag(mj&&/待确认/.test(mj.state)?'待确认升级':'已升级重大事件','lv1'):''}${a.pendingUp?' '+tag('待确认是否升级','lv2'):''}${a.over?' '+tag('已超时','lv1'):''}`,
    body:sec('基本信息',kv([['事件编号',`<span class="num">${a.id}</span>`],['事件名称',esc(a.name)],['专业类别',catN(a.cat)+(fire?' · '+FIRE_SYS[a.type]:'')],['风险等级',`<b style="color:${LVC[a.lv]}">${LVN[a.lv]}</b>`],['告警类型',esc(a.type)],['发生时间',fmtTS(a.t)],['发现时间',fmtTS(a.found)],['来源系统',esc(a.robot||a.src)],['来源设备',esc(a.device)],
      ['所属单位',esc(a.unit)],['场所',esc(a.site.name)],[fire?'建筑/部位':'区域/防区',esc(a.area)],...(/人员|车辆|门禁|尾随/.test(a.type+a.name)?[['关联人员/车辆标识',(/车辆/.test(a.type)?'云A·***'+a.id.slice(-2):'人员 ID P-****'+a.id.slice(-4))+'<span class="mut">（按权限脱敏）</span>']]:[]),['当前状态',stTag(a.status)],['责任单位',a.ownerUnit?esc(a.ownerUnit):'<span class="mut">尚未派发</span>'],['责任人',a.owner?esc(a.owner):'<span class="mut">尚未派发</span>'],
      ['处理时限',a.deadline?`<span style="color:${a.over?'#ff8a8a':'inherit'}">${fmtT(a.deadline)}${a.over?'（已超时）':''}</span>`:'—']]))+
    sec('现场信息',`<div class="acts"><button class="abtn" data-v>${ic('cam',15)}关联视频画面</button><button class="abtn" data-s>${ic('chart',15)}传感器数据</button><button class="abtn" data-d>${ic('cube',15)}关联设备详情</button>${fire?`<button class="abtn" data-sg>${ic('bell',15)}消防主机原始信号</button>`:''}</div>
      <div class="att">${a.photos?[...Array(a.photos)].map((_,i)=>`<div class="ph-ph">${ic('cam',18)}<span>现场照片 ${i+1}</span></div>`).join(''):'<span class="mut">暂无现场照片/附件</span>'}</div>`)+
    (fire&&mj&&mj.link&&mj.link.length?sec('火警联动执行态势',linkTable(mj.link,mj.t),'<em>失败、超时或无回执动作红色标出</em>'):'')+
    sec(`处置时间线`,`<div class="ptl">${nodes}</div>`,`<em>已发生 ${recs.length}/${names.length} 个节点 · 未发生节点不伪造记录</em>`),
    foot:`<a class="abtn" href="${PLAT}#/warn/desk">进入${catN(a.cat)}业务处置页面</a>${mj?`<button class="abtn" data-mj>查看重大事件</button>`:''}<span style="flex:1"></span>${can?'<button class="abtn pri" data-dp>'+ic('send',15)+'派发任务</button>':role().dispatch?(isOpen(a)?`<span class="mut">${role().scope(a.site)?'已派发，可在业务处置页面改派':'超出本人授权范围，仅可查看'}</span>`:'<span class="mut">已闭环</span>'):'<span class="mut">当前角色仅可查看，不显示派发操作</span>'}`});
  d.querySelector('[data-v]').onclick=()=>videoModal({site:a.site,area:a.area,alarm:a,hot:a.upgraded&&fire});
  d.querySelector('[data-s]').onclick=()=>sensorModal(a.devRef||fakeDev(a),a);
  d.querySelector('[data-d]').onclick=()=>deviceDetail(a.devRef||fakeDev(a));
  const sg=d.querySelector('[data-sg]');if(sg)sg.onclick=()=>signalModal(a);
  const m2=d.querySelector('[data-mj]');if(m2)m2.onclick=()=>majorDetail(mj);
  const dp=d.querySelector('[data-dp]');if(dp)dp.onclick=()=>dispatch(a)}
function fakeDev(a){return{id:'D'+a.id.slice(-8).replace(/\D/g,''),cat:a.cat,c:a.devCat,name:a.device,site:a.site,area:a.area,st:isOpen(a)?'告警':'在线',upd:a.found,virtual:true}}
export function signalModal(a){const t=a.t;const rows=[['火警',a.device,t,'未复位'],['动作','声光报警器 01',new Date(t.getTime()+6000),'已动作'],['反馈','广播模块 2-031',new Date(t.getTime()+70000),/储能/.test(a.type)?'无反馈':'已反馈'],['屏蔽','感温探测器 2-017',new Date(t.getTime()-86400000*2),'屏蔽中'],['故障','回路 3 隔离模块',new Date(t.getTime()-3600000*5),'已恢复']];
  modal({title:`消防主机信号 · ${esc(a.site.name)}`,width:760,body:`<div class="mut" style="margin-bottom:8px">主机：${esc(a.site.name)} 火灾报警控制器 1#（回路/地址为演示字段）</div><table class="tb"><thead><tr><th>信号类型</th><th>设备/地址</th><th>发生时间</th><th>当前状态</th><th>关联事件</th></tr></thead><tbody>${rows.map(([k,dv,tm,st])=>`<tr><td>${tag(k,k==='火警'?'lv1':k==='故障'?'lv2':k==='屏蔽'?'cy':'lv4')}</td><td>${esc(dv)}</td><td class="num">${fmtTS(tm)}</td><td>${st==='无反馈'?tag(st,'lv1'):esc(st)}</td><td class="num">${k==='火警'?a.id:'—'}</td></tr>`).join('')}</tbody></table>`})}

/* ================= 任务派发（模拟操作） ================= */
function unitsFor(a){const s=a.site;const L=[{n:siteUnit(s)+'运维班',s},{n:siteUnit(s)+(a.cat==='sec'?'安保队':'消防兼职队'),s},{n:cityUnit(s.ci)+'应急抢修队',s:SITES.find(x=>x.ci===s.ci&&x!==s)||s},{n:cityUnit(s.ci)+'变电运维中心',s:SITES.filter(x=>x.ci===s.ci)[1]||s}];
  return state.role==='base'?L.slice(0,2):L}
export function dispatch(a){if(!canDispatch(a.site))return toast('超出授权范围，不能派发');const U=unitsFor(a);
  const people=i=>personsOf(U[i].s).filter(p=>p.qual==='有效'&&p.code==='绿码');
  const TT=a.cat==='fire'?['现场核实','巡查','维修','隐患整改','现场处置']:['现场核实','现场处置','设备检修','加强巡查','整改复核'];
  const m=modal({title:`派发处置任务 · <span class="num">${a.id}</span> ${SIM}`,width:780,body:`<div class="form">
    <label>关联告警编号<input value="${a.id} · ${esc(a.name)}" readonly></label>
    <label>责任单位<select id="fU">${U.map((u,i)=>`<option value="${i}">${esc(u.n)}</option>`).join('')}</select></label>
    <label>指定责任人<select id="fP"></select></label>
    <label>任务类型<select id="fT">${TT.map(x=>`<option>${x}</option>`).join('')}</select></label>
    <label>处理时限<select id="fD">${(a.lv<=2?['30 分钟','1 小时','2 小时']:['2 小时','4 小时','当日内']).map(x=>`<option>${x}</option>`).join('')}</select></label>
    <label>优先级<select id="fR">${['紧急','高','中','低'].map((x,i)=>`<option ${i===Math.min(3,a.lv-1)?'selected':''}>${x}</option>`).join('')}</select></label>
    <label class="full">处置要求<textarea id="fQ" rows="2">${esc(`到达${a.site.name}${a.area}核实“${a.name}”，按规程处置并反馈现场照片。`)}</textarea></label>
    <label class="full">补充说明<input id="fN" placeholder="选填"></label></div>
    <div class="mut" style="margin-top:8px">责任单位与责任人按当前账号（${esc(role().user)} · ${esc(role().name)}）的授权范围加载，仅列出资质有效、在岗的人员。派发检查、维修或整改任务，不等于在驾驶舱直接控制设备。</div>`,
    foot:`<button class="abtn" data-mx>取消</button><button class="abtn pri" id="fNext">下一步：确认派发</button>`});
  const fillP=()=>{const P=people(+$('#fU',m).value);$('#fP',m).innerHTML=P.length?P.map(p=>`<option>${esc(p.name)}（${esc(p.job)}）</option>`).join(''):'<option value="">该单位暂无可派发人员</option>'};fillP();$('#fU',m).onchange=fillP;
  $('#fNext',m).onclick=()=>{const v={u:U[+$('#fU',m).value].n,p:$('#fP',m).value,t:$('#fT',m).value,d:$('#fD',m).value,r:$('#fR',m).value,q:$('#fQ',m).value,n:$('#fN',m).value};if(!v.p)return toast('请选择责任人');
    m.querySelector('.mb').innerHTML=`<div class="confirm">${kv([['关联告警',`<span class="num">${a.id}</span> · ${esc(a.name)}`,1],['责任单位',esc(v.u)],['责任人',esc(v.p)],['任务类型',v.t],['处理时限',v.d],['优先级',v.r],['派发人',`${esc(role().user)}（${esc(role().unit)}）`],['派发时间',fmtTS(new Date())],['处置要求',esc(v.q),1],['补充说明',esc(v.n||'—'),1]])}</div>
      <div class="warn-box">模拟操作：确认后告警状态更新为“待接收”，处置时间线新增派发记录，列表、地图与处置统计同步更新（仅在本页演示，不写入业务系统）。</div>`;
    m.querySelector('.mf').innerHTML=`<button class="abtn" id="fBack">返回修改</button><button class="abtn pri" id="fOk">确认派发</button>`;
    $('#fBack',m).onclick=()=>{m.close();dispatch(a)};
    $('#fOk',m).onclick=()=>{const now=new Date();const me=`${role().user}（${role().name}）`;
      if(a.tl.length<3)a.tl.push({node:'核实/确认',time:now,who:me,note:'派发前确认告警属实',res:'已确认'});
      a.tl.push({node:'任务派发',time:new Date(now.getTime()+1000),who:me,note:`派发至 ${v.u} · ${v.p.replace(/（.*/,'')}；${v.t}，时限 ${v.d}，优先级 ${v.r}。${v.q}${v.n?'；'+v.n:''}`,res:'已派发'});
      a.status='待接收';a.owner=v.p.replace(/（.*/,'');a.ownerUnit=v.u;const mins={'30 分钟':30,'1 小时':60,'2 小时':120,'4 小时':240,'当日内':720}[v.d];a.deadline=new Date(now.getTime()+mins*60000);
      m.close();toast(`模拟操作：已派发至 ${v.u} · ${a.owner}，状态更新为“待接收”`);REFRESH();alarmDetail(a)}}}

/* ================= 设备详情 / 传感器 / 视频 ================= */
const PARAMS={视频监控设备:[['摄像机在线状态','',null,'在线'],['视频流状态','',null,'正常'],['码率','Mbps',null,4.2]],周界防护设备:[['防区编号','',null,'Z-03'],['围栏电压','kV',null,8.6],['短路/断线','',null,'正常']],'门禁/道闸设备':[['出入口状态','',null,'关闭'],['今日通行','次',null,86],['最近通行','',null,'14:52 刷卡']],
  人员识别设备:[['今日识别','次',null,214],['异常通行','次',null,1]],车辆识别设备:[['今日识别','次',null,47],['异常通行','次',null,1]],其他安防设备:[['设备状态','',null,'正常']],
  火灾自动报警系统:[['烟雾浓度','dB/m',null,.03],['温度','℃',null,26]],消防水系统:[['水池液位','m',null,4.6],['管网压力','MPa',null,.42],['水泵状态','',null,'停止（自动）']],自动灭火系统:[['系统状态','',null,'自动'],['报警阀压力','MPa',null,.38]],
  电气火灾监控系统:[['剩余电流','mA',null,126],['线路温度','℃',null,41]],可燃气体监测系统:[['可燃气体','%LEL',null,2.1]],储能设施消防监测:[['簇温','℃',null,31.5],['舱内 CO','ppm',null,4]],重点防火部位监测:[['区域温度','℃',null,29],['烟火识别','',null,'无']]};
// 阈值仅在“设备配置”中有时展示（演示配置），不作为正式阈值
const CFG={围栏电压:[6,1],水池液位:[2.5,1],管网压力:[.15,1],剩余电流:[300],线路温度:[70],可燃气体:[20],簇温:[60],'舱内 CO':[50],区域温度:[55],温度:[57],烟雾浓度:[.09]};
function params(d){const bad=d.st==='告警';return(PARAMS[d.c]||[['设备状态','',null,'正常']]).map(([n,u,_,v])=>{const cf=CFG[n];const thr=cf?cf[0]:null,low=cf&&cf[1];let val=v;
  if(typeof v==='number'&&bad&&thr!=null)val=low?+(thr*.7).toFixed(2):+(thr*1.14).toFixed(thr<1?3:1);
  if(typeof v==='string'&&bad)val=n==='短路/断线'?'断线':n==='视频流状态'?'中断':n==='出入口状态'?'异常开启':n==='烟火识别'?'疑似烟雾':v;if(d.st==='离线')val='—';
  if(d.c==='储能设施消防监测'&&d.site===EMG&&n==='簇温')val=52.1;return{n,u,thr,low,v:val}})}
export function deviceDetail(d){const A=ALARMS.filter(a=>a.site===d.site&&a.cat===d.cat&&(a.devRef===d||a.devCat===d.c)).slice(0,6);const P=params(d);
  const dr=drawer('dwD',{width:580,title:esc(d.name),sub:`<span class="num">${d.id}</span> · ${esc(d.c)} · ${tag(d.st,devTone[d.st])}`,
    body:sec('设备信息',kv([['设备名称',esc(d.name)],['设备编码',`<span class="num">${d.id}</span>`],['设备类型',esc(d.c)],['专业',catN(d.cat)],['所属单位',esc(siteUnit(d.site))],['场所',esc(d.site.name)],[d.cat==='fire'?'建筑/部位':'区域/防区',esc(d.area)],['运行状态',tag(d.st,devTone[d.st])],['最近更新',fmtTS(d.upd)]]))+
    sec('实时状态数据',kv(P.map(p=>[p.n,`<b class="num" style="color:${p.thr!=null&&typeof p.v==='number'&&(p.low?p.v<p.thr:p.v>p.thr)?'#ff8a8a':'#fff'}">${p.v}</b> ${p.u}${p.thr!=null?`<span class="mut">（配置阈值 ${p.low?'≥':'≤'} ${p.thr}）</span>`:''}`])),'<em>演示字段，正式字段以设备接口为准</em>')+
    sec(`关联告警（${A.length}）`,A.length?A.map(a=>`<div class="ali" data-a="${a.id}">${lvTag(a.lv)}<span class="t">${esc(a.name)}</span>${stTag(a.status)}<span class="mut num">${fmtT(a.t)}</span></div>`).join(''):'<div class="mut">暂无关联告警</div>'),
    foot:`<button class="abtn" data-v>${ic('cam',15)}查看实时画面</button><button class="abtn pri" data-s>${ic('chart',15)}查看传感器数据</button><span style="flex:1"></span><span class="mut">驾驶舱只查看，不提供设备控制</span>`});
  $$('[data-a]',dr).forEach(x=>x.onclick=()=>alarmDetail(ALARMS.find(a=>a.id===x.dataset.a)));
  dr.querySelector('[data-v]').onclick=()=>videoModal({site:d.site,area:d.area,device:d});dr.querySelector('[data-s]').onclick=()=>sensorModal(d)}
export function sensorModal(d,a){const P=params(d).filter(p=>typeof p.v==='number');const r=mulberry32(d.id.length*7+d.site.id);const now=new Date();
  const m=modal({title:`传感器数据 · ${esc(d.name)}`,width:780,body:P.length?`<div class="mut" style="margin-bottom:10px">${esc(d.site.name)} · ${esc(d.area)} · 采集时间 ${fmtTS(now)} · 模拟曲线（近 24 小时）</div>
    <div class="pgrid">${P.map((p,i)=>`<div class="pc ${i?'':'on'}" data-p="${i}"><span class="mut">${p.n}</span><b class="num">${p.v}</b><span class="mut">${p.u}${p.thr!=null?` · 配置阈值 ${p.thr}`:' · 未配置阈值'}</span></div>`).join('')}</div><div id="sc" style="margin-top:10px"></div>`:
    `<div class="mut">该设备没有已接入的数值型传感器参数（${esc(d.c)}），请查看视频画面或设备状态。</div>`});
  if(!P.length)return;const draw=i=>{const p=P[i];const base=p.v;const vals=[...Array(48)].map((_,k)=>{const drift=(d.st==='告警'||a)&&!p.low?(1-k/47)*(base*.22):0;return+(base-drift*(k<40?1:0)+(r()-.5)*base*.05).toFixed(3)});vals[47]=p.v;
    sensorChart($('#sc',m),{values:vals,thr:p.thr,unit:p.u,labels:[...Array(48)].map((_,k)=>`${pad2((now.getHours()+k/2+1)%24|0)}:${k%2?'30':'00'}`),color:'#4fd8ff'})};draw(0);
  $$('[data-p]',m).forEach(x=>x.onclick=()=>{$$('[data-p]',m).forEach(y=>y.classList.toggle('on',y===x));draw(+x.dataset.p)})}
const pad2=n=>String(n).padStart(2,'0');
let FEED=null;export const setFeed=f=>FEED=f;
const CHS=[['大门出入口','gate'],['周界','fence'],['主变区','trans'],['储能舱区','ess'],['站区全景','pano']];
const chOf=area=>{if(!area)return'pano';if(/大门|出入口|道闸/.test(area))return'gate';if(/周界|围栏|防区/.test(area))return'fence';if(/储能|舱/.test(area))return'ess';if(/主变|高压|电缆|配电|主控|蓄电/.test(area))return'trans';return'pano'};
export function videoModal({site,area,alarm,device,hot}){let ch=chOf(area||(device&&device.area));const now=new Date();
  const camName=k=>`${CHS.find(c=>c[1]===k)[0]} ${k==='pano'?'高点全景摄像机':'智能球机'} 0${1+CHS.findIndex(c=>c[1]===k)}`;
  const m=modal({title:`实时画面 · ${esc(site.name)}`,width:1040,body:`<div class="vchs">${CHS.map(([n,k])=>`<button data-ch="${k}" class="${k===ch?'on':''}">${ic('cam',14)}${n}</button>`).join('')}<span class="mut">演示：夜视红外画面由场所三维场景模拟，部署后接入实际视频流</span></div>
    <div class="vwrap cctv"><div class="feed"></div><canvas class="grain"></canvas><span class="vtag">模拟画面</span><span class="rec"><i></i>REC · IR</span><span class="vosd tl" id="vName"></span><span class="vosd br num" id="vTime"></span></div>
    <div id="vInfo"></div>`});
  const info=()=>{$('#vName',m).textContent=`${site.name} · ${camName(ch)}`;$('#vInfo',m).innerHTML=kv([['摄像机名称',esc(camName(ch))],['所属单位',esc(siteUnit(site))],['场所 / 区域',`${esc(site.name)} · ${esc(CHS.find(c=>c[1]===ch)[0])}`],['视频状态','在线（模拟）'],['最近更新',fmtTS(new Date())],['关联告警',alarm?`<span class="num">${alarm.id}</span> · ${esc(alarm.name)}`:`${ALARMS.filter(a=>a.site===site&&isOpen(a)).length} 条未闭环`]])};
  let stop=FEED?FEED($('.feed',m),{site,ch,hot}):(attachVideo($('.feed',m).appendChild(document.createElement('canvas')),{seed:site.id,hot}),null);info();
  $$('[data-ch]',m).forEach(b=>b.onclick=()=>{ch=b.dataset.ch;$$('[data-ch]',m).forEach(x=>x.classList.toggle('on',x===b));stop&&stop();stop=FEED?FEED($('.feed',m),{site,ch,hot}):null;info()});
  const g=$('.grain',m),gx=g.getContext('2d');(function tick(){if(!m.isConnected){stop&&stop();return}const W=g.clientWidth,H=g.clientHeight;if(!W){setTimeout(()=>requestAnimationFrame(tick),100);return}if(g.width!==W>>1){g.width=W>>1;g.height=H>>1}const id=gx.createImageData(g.width,g.height);const d=id.data;
    for(let i=0;i<d.length;i+=4){const v=Math.random()*255;d[i]=d[i+1]=d[i+2]=v;d[i+3]=Math.random()<.5?18:0}gx.putImageData(id,0,0);const tm=$('#vTime',m);if(tm)tm.textContent=fmtTS(new Date()).replace(/^(\d+)-(\d+)/,new Date().getFullYear()+'-$1-$2');setTimeout(()=>requestAnimationFrame(tick),70)})()}

/* ================= 场所摘要卡 / 风险点卡 / 资源卡（地图侧边） ================= */
const siteNums=(s,cat)=>{const A=ALARMS.filter(a=>a.site===s&&isOpen(a)&&(!cat||a.cat===cat)).sort((x,y)=>x.lv-y.lv);const Dv=DEVICES.filter(d=>d.site===s&&(!cat||d.cat===cat));const on=Dv.filter(d=>d.st==='在线').length;
  return{A,Dv,on,mon:ALARMS.filter(a=>a.site===s&&(!cat||a.cat===cat)).length,mj:MAJOR.filter(m=>m.site===s&&m.state!=='已归档'&&(!cat||m.cat===cat)),water:ALARMS.filter(a=>a.site===s&&isOpen(a)&&/液位|管网|水泵/.test(a.type)).length}};
export function siteCard(box,s,{cat,onEnter}){const N=siteNums(s,cat);const C=cat?catN(cat):'安消';
  box.innerHTML=`<div class="sc-h"><span class="sc-ic">${ic('site',18)}</span><b>${esc(s.name)}</b><button class="x" data-cx>×</button></div><div class="sc-b">
    <div class="sc-k"><div><span>${C}告警（本月）</span><b class="num">${N.mon}</b></div><div><span>未闭环</span><b class="num" style="color:#ffc53d">${N.A.length}</b></div><div><span>设备在线率</span><b class="num">${N.Dv.length?pct(N.on,N.Dv.length).toFixed(1)+'%':'—'}</b></div></div>
    ${kv([['所属单位',esc(siteUnit(s))],['场所类型',esc(s.type)],['所在地',`${CITIES[s.ci].name} · ${COUNTIES[s.ki].name}`],['风险等级',N.A.length?`<b style="color:${LVC[N.A[0].lv]}">${LVN[N.A[0].lv]}</b>`:'<span style="color:#2fd39a">正常</span>'],
      ...(cat==='fire'?[['消防水系统异常',N.water+' 项']]:[]),[cat==='fire'?'在办火灾事件':cat==='sec'?'在办安防事件':'在办事件',N.mj.length?`<span style="color:#ff8a8a">${esc(N.mj[0].name)}</span>`:'无',1]],'one')}
    <div class="sc-l">${N.A.slice(0,5).map(a=>`<div class="ali" data-a="${a.id}">${lvTag(a.lv)}<span class="t">${esc(a.name)}</span>${stTag(a.status)}</div>`).join('')||'<div class="mut">当前无未闭环风险</div>'}</div></div>
    <div class="sc-f s3"><button class="sb3" data-vid>${ic('cam',18)}<span>调看视频</span></button><button class="sb3 pri" data-en>${ic('cube',18)}<span>三维场景</span></button><button class="sb3" data-pr>${ic('list',18)}<span>处置过程</span></button></div>`;
  box.style.display='flex';box.querySelector('[data-cx]').onclick=()=>{box.style.display='none';set({site:null})};box.querySelector('[data-en]').onclick=()=>onEnter(s);
  box.querySelector('[data-vid]').onclick=()=>videoModal({site:s,area:N.A[0]?N.A[0].area:null,alarm:N.A[0],hot:N.mj.some(m=>m.cat==='fire')});box.querySelector('[data-pr]').onclick=()=>siteProcess(s,cat);
  $$('[data-a]',box).forEach(x=>x.onclick=()=>riskCard(box,ALARMS.find(a=>a.id===x.dataset.a),()=>siteCard(box,s,{cat,onEnter})))}
export function riskCard(box,a,back){const can=canDispatch(a.site)&&(a.status==='待核实'||a.status==='待派发');const last=nodesOf(a).recs.slice(-1)[0];
  box.innerHTML=`<div class="sc-h">${back?'<button class="bk" data-bk>‹</button>':''}<span class="sc-ic" style="color:${LVC[a.lv]}">${ic('alert',18)}</span><b>${esc(a.name)}</b><button class="x" data-cx>×</button></div><div class="sc-b">${kv([['事件编号',`<span class="num">${a.id}</span>`],['风险等级',`<b style="color:${LVC[a.lv]}">${LVN[a.lv]}</b>`],['类别',`${catN(a.cat)} · ${esc(a.type)}`],['所属单位',esc(a.unit)],['场所 / 区域',`${esc(a.site.name)} · ${esc(a.area)}`],['发生时间',fmtTS(a.t)],['发现时间',fmtTS(a.found)],
    ['关联设备',esc(a.device)],['处置状态',stTag(a.status)+(a.over?' '+tag('已超时','lv1'):'')],['责任单位/人',a.owner?`${esc(a.ownerUnit)} · ${esc(a.owner)}`:'<span class="mut">尚未派发</span>'],['最近更新',fmtTS(last.time)]],'one')}</div>
    <div class="sc-f wrap"><button class="abtn" data-d>告警详情</button><button class="abtn" data-p>处置全过程</button><button class="abtn" data-v>${ic('cam',15)}监控画面</button><button class="abtn" data-s>${ic('chart',15)}传感器</button>${can?`<button class="abtn pri" data-dp>${ic('send',15)}派发处置任务</button>`:''}</div>`;
  box.style.display='flex';box.querySelector('[data-cx]').onclick=()=>{box.style.display='none'};if(back)box.querySelector('[data-bk]').onclick=back;
  box.querySelector('[data-d]').onclick=()=>alarmDetail(a);box.querySelector('[data-p]').onclick=()=>{alarmDetail(a);setTimeout(()=>{const t=$('#dwA .ptl');t&&t.scrollIntoView({behavior:'smooth'})},320)};
  box.querySelector('[data-v]').onclick=()=>videoModal({site:a.site,area:a.area,alarm:a,hot:a.upgraded&&a.cat==='fire'});box.querySelector('[data-s]').onclick=()=>sensorModal(a.devRef||fakeDev(a),a);
  const dp=box.querySelector('[data-dp]');if(dp)dp.onclick=()=>dispatch(a)}
export function resCard(box,k,p){const r=RES[k];const h=Math.abs([...p.name].reduce((t,c)=>t*31+c.charCodeAt(0)|0,7));const cap={'res:water':`${300+h%400} m³`,'res:station':`${4+h%6} 人 · 灭火器 ${20+h%30} 具`,'res:team':`${12+h%20} 人 · 车辆 ${2+h%4} 台`,'res:mat':`${18+h%20} 类 ${800+h%3000} 件`}[k];
  box.innerHTML=`<div class="sc-h"><span class="sc-ic" style="color:${r.c}">${ic(k==='res:water'?'water':k==='res:mat'?'box':k==='res:team'?'people':'fire',18)}</span><b>${esc(p.name)}</b><button class="x" data-cx>×</button></div><div class="sc-b">${kv([['资源类型',r.t],['所属单位',esc(cityUnit(p.ci))],['位置',`${CITIES[p.ci].name}`],['可用状态',h%9?'<span style="color:#2fd39a">可用</span>':'<span style="color:#ffc53d">部分可用</span>'],['数量/容量',cap+'<span class="mut">（演示台账）</span>'],['责任信息','按权限可见：'+(role().dispatch?'王*（138****'+String(1000+h%9000)+'）':'—')],['关联事件',MAJOR.some(m=>m.state!=='已归档'&&m.site.ci===p.ci)?'所在州市有在办事件':'无']],'one')}</div>`;
  box.style.display='flex';box.querySelector('[data-cx]').onclick=()=>{box.style.display='none'}}

/* ================= 场所详情（摘要卡 → 场所详情 → 调看视频 / 三维场景 / 场所明细） ================= */
export function siteDetail(box,s,{cat,on3D,onBack}){const N=siteNums(s,cat);const areas=cat==='fire'?AREAS_FIRE:cat==='sec'?AREAS_SEC:[...new Set([...AREAS_SEC.slice(0,5),...AREAS_FIRE])].slice(0,10);
  const Z=areas.map(z=>{const A=N.A.filter(a=>a.area===z);const D=N.Dv.filter(d=>d.area===z);return{z,A,D,lv:A.length?Math.min(...A.map(a=>a.lv)):0}});
  box.innerHTML=`<div class="sd-h"><button class="abtn sm" data-back>‹ 返回地图</button><div class="sd-t"><b>${esc(s.name)}</b><span>${esc(siteUnit(s))} · ${esc(s.type)} · ${CITIES[s.ci].name} ${COUNTIES[s.ki].name}</span></div>
    <div class="sd-btns"><button class="sdb" data-vid>${ic('cam',20)}<span>调看视频</span></button><button class="sdb pri" data-3d>${ic('cube',20)}<span>三维场景</span></button><button class="sdb" data-info>${ic('list',20)}<span>场所明细</span></button></div></div>
    <div class="sd-k">${[['本月告警',N.mon,'条'],['未闭环风险',N.A.length,'处'],['设备在线率',N.Dv.length?pct(N.on,N.Dv.length).toFixed(1):'—','%'],['设备总数',N.Dv.length,'台'],[cat==='fire'?'消防水异常':'在办事件',cat==='fire'?N.water:N.mj.length,cat==='fire'?'项':'起']].map(([l,v,u])=>`<div><span>${l}</span><b class="num">${v}<small>${u}</small></b></div>`).join('')}</div>
    <div class="sd-body"><div class="sd-zone"><div class="sd-st">${cat==='fire'?'建筑/区域与重点防火部位':cat==='sec'?'防区 / 出入口 / 重点区域':'场所内部区域'}</div><div class="zg">${Z.map(x=>`<div class="zc ${x.lv?'lv'+x.lv:''}" data-z="${esc(x.z)}"><b>${esc(x.z)}</b><span>设备 ${x.D.length} · 风险 ${x.A.length}</span>${x.lv?`<i style="background:${LVC[x.lv]}"></i>`:''}</div>`).join('')}</div></div>
      <div class="sd-al"><div class="sd-st">未闭环风险（${N.A.length}）</div>${N.A.map(a=>`<div class="ali big" data-a="${a.id}">${lvTag(a.lv)}<div class="t"><div>${esc(a.name)}</div><div class="mut">${esc(a.area)} · ${fmtT(a.t)}</div></div>${stTag(a.status)}</div>`).join('')||'<div class="empty">当前无未闭环风险</div>'}</div></div>`;
  box.style.display='flex';box.querySelector('[data-back]').onclick=onBack;box.querySelector('[data-3d]').onclick=()=>on3D(s);box.querySelector('[data-vid]').onclick=()=>videoModal({site:s,area:N.A[0]?N.A[0].area:'大门出入口',alarm:N.A[0],hot:s===EMG});
  box.querySelector('[data-info]').onclick=()=>siteInfo(s,cat);$$('[data-a]',box).forEach(x=>x.onclick=()=>alarmDetail(ALARMS.find(a=>a.id===x.dataset.a)));
  $$('[data-z]',box).forEach(x=>x.onclick=()=>{const z=x.dataset.z;deviceList(`${s.name} · ${z} 设备`,N.Dv.filter(d=>d.area===z))})}
export function siteProcess(s,cat){const A=ALARMS.filter(a=>a.site===s&&(!cat||a.cat===cat)).sort((x,y)=>isOpen(y)-isOpen(x)||x.lv-y.lv||y.t-x.t);const M=MAJOR.filter(m=>m.site===s&&(!cat||m.cat===cat));const op=A.filter(isOpen);
  const card=a=>{const {names,recs}=nodesOf(a);const last=recs[recs.length-1];return`<div class="pcard ${isOpen(a)?'':'done'}" data-a="${a.id}"><div class="pc-h">${lvTag(a.lv)}<b>${esc(a.name)}</b>${stTag(a.status)}</div>
    <div class="pc-m"><span class="num">${a.id}</span> · ${esc(a.area)} · ${fmtT(a.t)}${a.owner?` · 责任：${esc(a.owner)}`:''}</div>
    <div class="steps">${names.map((n,i)=>`<i class="${i<recs.length?'on':i===recs.length?'cur':''}" data-tip="${esc(n)}|${recs[i]?fmtTS(recs[i].time)+' · '+esc(recs[i].who):'待处理'}"></i>`).join('')}</div>
    <div class="pc-l">最新：<b>${esc(last.node)}</b> · ${esc(last.note)}<span class="num">${hm(last.time)}</span></div></div>`};
  const d=drawer('dwS',{width:660,title:`${esc(s.name)} · 处置过程`,sub:`${esc(siteUnit(s))} · 本月 ${A.length} 条告警 · 未闭环 ${op.length} 条${M.length?` · 重大事件 ${M.length} 起`:''}`,
    body:(M.length?sec('重大事件',M.map(m=>`<div class="pcard mj" data-m="${m.id}"><div class="pc-h"><span class="tag ${m.state==='已归档'?'ok':'lv1'}">${m.lvl}</span><b>${esc(m.name)}</b><span class="stt">${m.state}</span></div><div class="pc-l">进展：${esc(m.progress)}</div></div>`).join('')):'')+
      sec(`未闭环告警（${op.length}）`,op.map(card).join('')||'<div class="mut">当前无未闭环告警</div>','<em>节点条：绿色已完成 · 黄色当前环节 · 灰色未发生</em>')+
      sec(`本月已闭环（${A.length-op.length}）`,A.filter(a=>!isOpen(a)).slice(0,12).map(card).join('')||'<div class="mut">无</div>'),
    foot:`<a class="abtn" href="${PLAT}#/warn/desk">进入业务处置页面</a><span style="flex:1"></span><span class="mut">点击任一条查看完整时间线</span>`});
  $$('[data-a]',d).forEach(x=>x.onclick=()=>alarmDetail(ALARMS.find(a=>a.id===x.dataset.a)));$$('[data-m]',d).forEach(x=>x.onclick=()=>majorDetail(MAJOR.find(m=>m.id===x.dataset.m)))}
export function siteInfo(s,cat){const P=personsOf(s);const cats=cat?[cat]:['sec','fire'];
  drawer('dwS',{width:620,title:`${esc(s.name)} · 场所明细`,sub:`${esc(siteUnit(s))} · ${esc(s.type)}`,body:sec('基本信息',kv([['场所名称',esc(s.name)],['场所类型',esc(s.type)],['所属单位',esc(siteUnit(s))],['上级单位',esc(cityUnit(s.ci))],['所在地',`${CITIES[s.ci].name} · ${COUNTIES[s.ki].name}`],['场所负责人',esc(P[0]?P[0].name:'—')],['在册人员',`${s.staff.internal+s.staff.temp+s.staff.fire+s.staff.pro} 人`],['消防专兼职',`${s.staff.fire} 人`]]))+
    cats.map(c=>sec(`${catN(c)}设备构成`,`<table class="tb"><thead><tr><th>类别</th><th>总数</th><th>在线</th><th>异常</th></tr></thead><tbody>${DEV_CATS[c].map(([n])=>{const D=DEVICES.filter(d=>d.site===s&&d.c===n);return D.length?`<tr><td>${n}</td><td class="num">${D.length}</td><td class="num">${D.filter(d=>d.st==='在线').length}</td><td class="num">${D.filter(d=>d.st!=='在线').length}</td></tr>`:''}).join('')}</tbody></table>`)).join('')+
    sec('消防资源',kv([['消防水池/水箱','1 座 · 有效容积 '+(300+s.id%300)+' m³'],['消防水泵','2 台（主备）'],['微型消防站',s.id%3?'1 处':'无'],['疏散出口',(2+s.id%3)+' 个']]))+'<div class="mut">详细台账在后台管理平台维护，此处只读展示。</div>',foot:`<a class="abtn" href="${PLAT}#/ops/prop">进入后台查看台账</a>`})}

/* ================= 清单 ================= */
export function deviceList(title,list){const d=drawer('dwL',{width:660,title:esc(title),sub:`共 ${fmtN(list.length)} 台${list.length>80?' · 显示前 80 台':''}`,body:list.length?`<table class="tb"><thead><tr><th>设备</th><th>场所 / 区域</th><th>状态</th><th>更新</th></tr></thead><tbody>${list.slice(0,80).map((x,i)=>`<tr data-i="${i}"><td>${esc(x.name)}<div class="mut num">${x.id}</div></td><td>${esc(x.site.name)}<div class="mut">${esc(x.area)}</div></td><td>${tag(x.st,devTone[x.st])}</td><td class="num mut">${hm(x.upd)}</td></tr>`).join('')}</tbody></table>`:'<div class="empty">暂无设备</div>'});
  $$('tr[data-i]',d).forEach(r=>r.onclick=()=>deviceDetail(list[+r.dataset.i]))}
export function alarmList(title,list,sub){const d=drawer('dwL',{width:660,title:esc(title),sub:sub||`共 ${list.length} 条`,body:list.map(a=>`<div class="ali big" data-a="${a.id}">${lvTag(a.lv)}<div class="t"><div>${esc(a.name)}</div><div class="mut">${esc(a.site.name)} · ${esc(a.area)} · ${fmtT(a.t)} · <span class="num">${a.id}</span></div></div>${stTag(a.status)}</div>`).join('')||'<div class="empty">暂无</div>'});
  $$('[data-a]',d).forEach(x=>x.onclick=()=>alarmDetail(ALARMS.find(a=>a.id===x.dataset.a)))}
export function taskList(title,L){const d=drawer('dwL',{width:700,title:esc(title),sub:`共 ${L.length} 条（演示数据）`,body:`<table class="tb"><thead><tr><th>时间</th><th>场所</th><th>路线 / 点位</th><th>执行</th><th>结果</th></tr></thead><tbody>${L.map((t,i)=>`<tr data-i="${i}"><td class="num">${fmtT(t.t)}</td><td>${esc(t.s.name)}</td><td>${esc(t.route)} · ${t.pts} 点</td><td>${esc(t.who||t.dev)}<div class="mut">${esc(t.src||'')}</div></td><td>${t.res==='正常'?tag('正常','ok'):t.res==='执行中'?tag('执行中','lv4'):tag(t.res,'lv3')}</td></tr>`).join('')}</tbody></table>`});
  $$('tr[data-i]',d).forEach(r=>r.onclick=()=>{const t=L[+r.dataset.i];const A=ALARMS.filter(a=>a.site===t.s&&(a.robot||/巡检/.test(a.src))).slice(0,4);
    modal({title:`巡检任务 · <span class="num">${t.id}</span>`,width:640,body:kv([['场所',esc(t.s.name)],['巡检路线',esc(t.route)],['点位数',t.pts+' 个'],['执行人员/装备',esc(t.who||t.dev)],['任务来源',esc(t.src||'机器人巡检')],['执行时间',fmtT(t.t)],['结果',esc(t.res)]])+`<div class="sec" style="margin-top:12px"><h4><span>异常记录</span></h4>${A.length&&t.res!=='正常'?A.map(a=>`<div class="ali">${lvTag(a.lv)}<span class="t">${esc(a.name)}</span>${stTag(a.status)}</div>`).join(''):'<div class="mut">无异常记录</div>'}</div>`})})}
export function hazardList(title,L){const d=drawer('dwL',{width:700,title:esc(title),sub:`共 ${L.length} 项（演示数据）`,body:`<table class="tb"><thead><tr><th>隐患</th><th>位置</th><th>责任单位</th><th>整改期限</th><th>状态</th><th>复核</th></tr></thead><tbody>${L.map(h=>`<tr><td>${esc(h.type)}<div class="mut num">${h.id}</div></td><td>${esc(h.site.name)}<div class="mut">${esc(h.area)}</div></td><td>${esc(h.unit)}<div class="mut">${esc(h.who)}</div></td><td class="num">${fmtT(h.due).slice(0,5)}</td><td>${tag(h.st,h.st==='超期未整改'?'lv1':h.st==='待整改'?'lv3':h.st==='待复核'?'cy':'ok')}</td><td>${esc(h.review)}</td></tr>`).join('')}</tbody></table>`})}

/* ================= 巡检机器人 ================= */
export function robotDrawer(kind){const R=ROBOT[kind],A=robotAlarms(kind),T=robotTasks(kind);const types={};A.forEach(a=>types[a.type]=(types[a.type]||0)+1);
  const d=drawer('dwR',{width:720,title:`${R.name}巡检 · 本月`,sub:'演示数据 · 发现告警按标准事件去重统计',body:`<div class="pgrid">${[['在管数量',R.fleet+' 台',`在线 ${R.online}`],['巡检任务',`${R.done}/${R.task}`,`完成率 ${pct(R.done,R.task).toFixed(1)}%`],['发现告警',A.length+' 条',`已闭环 ${A.filter(a=>!isOpen(a)).length}`],['覆盖点位',fmtN(R.points),`里程 ${R.km} km`]].map(([k,v,s])=>`<div class="pc"><span class="mut">${k}</span><b class="num">${v}</b><span class="mut">${s}</span></div>`).join('')}</div>
    ${sec('发现告警分类',barList(Object.entries(types).sort((a,b)=>b[1]-a[1]),{unit:'条'}))}
    ${sec('巡检发现告警清单',A.slice(0,8).map(a=>`<div class="ali" data-a="${a.id}">${lvTag(a.lv)}<span class="t">${esc(a.name)} · ${esc(a.site.name)}</span>${stTag(a.status)}</div>`).join('')+(A.length>8?`<div class="mut">… 共 ${A.length} 条</div>`:''))}
    ${sec('巡检任务',`<table class="tb"><thead><tr><th>时间</th><th>场所</th><th>${kind==='dog'?'路线':'航线'} / 点位</th><th>装备</th><th>结果</th></tr></thead><tbody>${T.slice(0,12).map(t=>`<tr><td class="num">${fmtT(t.t)}</td><td>${esc(t.s.name)}</td><td>${t.route} · ${t.pts} 点</td><td>${t.dev}</td><td>${t.res==='正常'?tag('正常','ok'):t.res==='执行中'?tag('执行中','lv4'):tag(t.res,'lv3')}</td></tr>`).join('')}</tbody></table>`)}`});
  $$('[data-a]',d).forEach(x=>x.onclick=()=>alarmDetail(ALARMS.find(a=>a.id===x.dataset.a)))}

/* ================= 储能设施：站 → 舱 → 簇 → 传感器 ================= */
export function essDrill(start){const ESS=SITES.filter(s=>s.type==='储能电站'&&inScope(s));let st={s:start||null,c:null,k:null};
  const m=modal({title:'储能设施消防监测 · 逐级下钻',width:860,body:'<div id="ess"></div>'});const box=$('#ess',m);
  const crumb=()=>`<div class="ess-cr"><button data-l="0">储能站（${ESS.length}）</button>${st.s?` › <button data-l="1">${esc(st.s.name)}</button>`:''}${st.c!=null?` › <button data-l="2">${st.c+1}# 舱</button>`:''}${st.k!=null?` › <span>${st.k+1} 簇</span>`:''}</div>`;
  function draw(){let h=crumb();if(!st.s){h+=`<div class="ess-g">${ESS.map(s=>{const A=ALARMS.filter(a=>a.site===s&&a.type==='储能设施温度/烟雾异常'&&isOpen(a));return`<div class="eg ${A.length?'abn':''}" data-s="${s.id}"><b>${esc(s.name)}</b><span>${CITIES[s.ci].name} · 6 舱 60 簇</span><em>${A.length?`储能告警 ${A.length}`:'正常'}</em></div>`}).join('')}</div>`}
    else{const T=essTree(st.s);if(st.c==null)h+=`<div class="ess-g">${T.map((c,i)=>`<div class="eg ${c.abn?'abn':''}" data-c="${i}"><b>${c.name}</b><span>簇温最高 ${Math.max(...c.clusters.map(x=>x.temp))}℃</span><em>${c.abn?'存在异常簇':'正常'}</em></div>`).join('')}</div>`;
      else if(st.k==null)h+=`<div class="ess-g k">${T[st.c].clusters.map((k,i)=>`<div class="eg ${k.abn?'abn':''}" data-k="${i}"><b>${k.name}</b><span class="num">${k.temp}℃</span><em>${k.smoke==='报警'?'烟雾报警':k.abn?'温度异常':'正常'}</em></div>`).join('')}</div>`;
      else{const k=T[st.c].clusters[st.k];h+=`<table class="tb"><thead><tr><th>传感器</th><th>当前值</th><th>单位</th><th>配置阈值</th><th>采集时间</th></tr></thead><tbody>${k.sensors.map(([n,v,u,t])=>`<tr><td>${n}</td><td class="num" style="color:${t!=null&&v>t||v==='报警'?'#ff8a8a':'#fff'}">${v}</td><td>${u||'—'}</td><td>${t!=null?'≤ '+t:'—'}</td><td class="num">${fmtTS(new Date())}</td></tr>`).join('')}</tbody></table>
        <div class="warn-box">热失控判断只显示正式模型或规则的结果；单一温度数值不能直接推断为热失控。${st.s===EMG&&st.c===2&&st.k===1?'该簇关联事件：'+esc(MAJOR[0].name)+'（规则研判结果）':''}</div>`}}
    box.innerHTML=h;$$('[data-l]',box).forEach(b=>b.onclick=()=>{const l=+b.dataset.l;if(l===0)st={s:null,c:null,k:null};if(l===1)st.c=st.k=null;if(l===2)st.k=null;draw()});
    $$('[data-s]',box).forEach(b=>b.onclick=()=>{st.s=SITES[+b.dataset.s];draw()});$$('[data-c]',box).forEach(b=>b.onclick=()=>{st.c=+b.dataset.c;draw()});$$('[data-k]',box).forEach(b=>b.onclick=()=>{st.k=+b.dataset.k;draw()})}
  draw()}
/* 消防水系统详情 */
export function waterDetail(kind,A){const nm={tank:'消防水池/水箱液位',pipe:'消防管网压力',pump:'消防水泵'}[kind];const r=mulberry32(kind.length*13);
  const rows=SITES.filter(inScope).slice(0,14).map((s,i)=>{const a=A.find(x=>x.site===s);const v=kind==='tank'?(a?1.7:+(3.6+r()*1.4).toFixed(2)):kind==='pipe'?(a?.11:+(.32+r()*.14).toFixed(2)):(a?'故障':i%7?'停止（自动）':'运行');return{s,v,a}});
  A.forEach(a=>{if(!rows.find(x=>x.s===a.site))rows.unshift({s:a.site,v:kind==='tank'?1.7:kind==='pipe'?.11:'故障',a})});
  const d=drawer('dwL',{width:680,title:nm,sub:`${scopeName()} · 异常 ${A.length} 项 · 阈值为演示配置，正式值以设计参数和消防制度为准`,body:`<table class="tb"><thead><tr><th>场所</th><th>监测对象</th><th>当前值</th><th>配置阈值</th><th>状态</th><th>更新</th></tr></thead><tbody>${rows.map(x=>`<tr data-s="${x.s.id}"><td>${esc(x.s.name)}</td><td>${kind==='tank'?'1# 消防水池':kind==='pipe'?'管网不利点':'1# 消防泵'}</td><td class="num" style="color:${x.a?'#ff8a8a':'#fff'}">${x.v}${kind==='tank'?' m':kind==='pipe'?' MPa':''}</td><td>${kind==='tank'?'≥ 2.5 m':kind==='pipe'?'≥ 0.15 MPa':'—'}</td><td>${x.a?tag('异常','lv1'):tag('正常','ok')}</td><td class="num mut">${hm(new Date(NOW.getTime()-(x.s.id%30)*60000))}</td></tr>`).join('')}</tbody></table>`});
  $$('tr[data-s]',d).forEach(t=>t.onclick=()=>{const s=SITES[+t.dataset.s];const x=rows.find(z=>z.s===s);if(x.a)alarmDetail(x.a);else sensorModal({id:'XS'+s.id,cat:'fire',c:'消防水系统',name:`${s.name} ${kind==='pump'?'1# 消防泵':kind==='tank'?'1# 水池液位计':'管网不利点压力变送器'}`,site:s,area:'消防泵房',st:'在线',upd:NOW})})}

/* ================= 重大事件 ================= */
export function majorDetail(m,{onLocate}={}){const s=m.site;const N=majorNodes(m);const fire=m.cat==='fire';const a=ALARMS.find(x=>x.id===m.alarmId);
  const d=drawer('dwM',{width:700,title:`<span class="tag lv1">${m.lvl}</span> ${esc(m.name)}`,sub:`<span class="num">${m.id}</span> · ${fire?'重大火灾事件':'重大安防事件'} · ${esc(m.type)} · ${m.state}`,
    body:sec('事件信息',kv([['事发单位',esc(siteUnit(s))],['场所',esc(s.name)],[fire?'建筑/区域':'区域/防区',esc(m.area||'—')],['发生时间',fmtTS(m.t)],['响应状态',m.state],['响应级别',m.lvl],['指挥/牵头',esc(m.lead),1],['处置力量',esc(m.force),1],
      ...(fire?[['已调度物资装备',esc(m.mat||'—'),1],['消防水源保障',esc(m.water||'—'),1],['属地消防救援',esc(m.ext||'—'),1]]:[]),['当前进展',esc(m.progress),1],['关联告警',a?`<a data-al class="lnk">${a.id}</a>`:'—']]))+
    (fire&&m.link&&m.link.length?sec('火警联动执行态势',linkTable(m.link,m.t),'<em>失败/超时/无回执红色提示</em>'):'')+
    sec(fire?'火灾应急处置时间线':'安防应急处置时间线',`<div class="ptl">${m.tl.map(([min,who,fb],i)=>min==null?`<div class="e ${i===m.tl.findIndex(x=>x[0]==null)?'cur':'todo'}"><div class="nh"><b>${N[i]}</b><span>待处理</span></div><div class="nd">${esc(who||'')}</div></div>`:
      `<div class="e done"><div class="nh"><b>${N[i]}</b><span class="num">${fmtT(new Date(m.t.getTime()+min*60000))}</span></div><div class="nd">${esc(who)}${fb?' · '+esc(fb):''}</div></div>`).join('')}</div>`,'<em>环节定义以正式应急预案为准</em>')+
    sec('现场反馈',`<div class="att">${m.state==='待确认/待启动'?'<span class="mut">暂无</span>':[1,2,3].map(i=>`<div class="ph-ph">${ic('cam',18)}<span>现场反馈 ${i}</span></div>`).join('')}</div>`),
    foot:`<button class="abtn" data-loc>${ic('pin',15)}地图定位</button><button class="abtn" data-v>${ic('cam',15)}关联摄像机</button><button class="abtn" data-s>${ic('chart',15)}设备状态</button><span style="flex:1"></span>${/待确认/.test(m.state)?`<span class="mut">满足升级条件且具备权限时才可启动响应</span>`:''}<a class="abtn pri" href="${PLAT}#/emergency/command">${fire?'进入应急指挥':'进入事件处置工作台'}</a>`});
  d.querySelector('[data-loc]').onclick=()=>{const L={...state.layers};if(fire)Object.assign(L,{'res:water':true,'res:station':true,'res:team':true,'res:mat':true});set({city:s.ci,county:s.ki,site:s,focusMajor:m.id,layers:L});onLocate&&onLocate(s);d.classList.remove('open')};
  d.querySelector('[data-v]').onclick=()=>videoModal({site:s,area:m.area,alarm:a,hot:fire&&m.state!=='已归档'});
  d.querySelector('[data-s]').onclick=()=>{const dv=(a&&a.devRef)||DEVICES.find(x=>x.site===s&&x.cat===m.cat&&x.st!=='在线')||DEVICES.find(x=>x.site===s&&x.cat===m.cat);if(dv)deviceDetail(dv);else toast('该场所暂无关联设备数据')};
  const al=d.querySelector('[data-al]');if(al)al.onclick=()=>alarmDetail(a)}

/* ================= 人财物明细（弹框） ================= */
export function resModal(kind){const rows=CITIES.map(c=>{const r=resource(s=>s.ci===c.i);return[c.name,r]}).filter(x=>x[1]);
  const H={people:['州市','人员总数','安保人员','消防专兼职','安消专业','外包/临时','持证有效','证书临期','资质异常'],prop:['州市','变电站/换流站','变压器','储能电站','重点设备','重点设备异常'],mat:['州市','安保物资','消防物资','应急物资','劳保用品','库存预警','临期待换']}[kind];
  const V=r=>kind==='people'?[r.people.total,r.people.sec,r.people.fire,r.people.pro,r.people.temp,r.people.certValid,r.people.certSoon,r.people.qual]:kind==='prop'?r.prop.map(x=>x[1]):[r.mat.sec,r.mat.fire,r.mat.emg,r.mat.lab,r.mat.warn,r.mat.soon];
  modal({title:{people:'人员态势明细',prop:'财产态势明细',mat:'物资态势明细'}[kind]+'（按州市）',width:900,body:`<table class="tb"><thead><tr>${H.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([n,r])=>`<tr><td>${n}</td>${V(r).map(v=>`<td class="num">${fmtN(v)}</td>`).join('')}</tr>`).join('')}</tbody></table><div class="mut" style="margin-top:8px">演示数据 · 驾驶舱只展示总览，台账维护在后台管理平台。</div>`,
    foot:`<button class="abtn" data-mx>关闭</button><a class="abtn pri" href="${PLAT}#/ops/${kind==='people'?'people':kind==='prop'?'prop':'material'}">进入后台管理平台</a>`})}

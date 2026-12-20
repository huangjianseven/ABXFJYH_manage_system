// 八个业务场景看板（平台内）：只放本场景的工作量、积压、时效与异常；点指标进明细
import {$,$$,esc,tag,kpis,card,head,lineChart,barChart,mountTable,fmtT,fmtN,pct,stackBar} from '../ui.js';
import {SITES,CITIES,SIGNALS,WARNS,HAZARDS,PEOPLE,AUTHS,PROPS,MATERIALS,INSP,HOTWORK,PLANS,RUNS,EVENTS,RESOURCES,DRILLS,CMDS,NOW,RI,fireHosts,essSites,keyPoints,perimeter} from '../store.js';
const days=n=>[...Array(n)].map((_,i)=>{const d=new Date(NOW.getTime()-(n-1-i)*864e5);return(d.getMonth()+1)+'/'+d.getDate()});
const ser=(seed,n,base,amp)=>[...Array(n)].map((_,i)=>Math.max(0,Math.round(base+Math.sin(i*1.3+seed)*amp+((i*7+seed*13)%5)-2)));
function board({title,scene,desc,K,charts,todo},el,ctx){
  el.innerHTML=head(title,desc,`<span class="scene-chip">业务场景 · ${esc(scene)}</span>`)+kpis(K)+`<div class="grid g3 mt">${charts.map((c,i)=>card(c.t,`<div id="bc${i}" style="padding:6px 14px 12px"></div>`,c.ex||'',c.wide?'span2':'')).join('')}</div>`+
    (todo?`<div class="mt">${card(todo.t,`<div id="btodo"></div>`,todo.ex||'')}</div>`:'');
  $$('[data-kpi]',el).forEach(k=>k.onclick=()=>ctx.go(k.dataset.kpi));
  requestAnimationFrame(()=>{charts.forEach((c,i)=>c.draw($('#bc'+i,el)));if(todo)mountTable($('#btodo',el),{rows:todo.rows,cols:todo.cols,pageSize:6,onRow:todo.go?()=>ctx.go(todo.go):null})})}
const B=(k,l,cfg)=>({k,l,board:true,render:(el,ctx)=>board(typeof cfg==='function'?cfg():cfg,el,ctx)});
const lvTag=lv=>tag(['','一级','二级','三级','四级'][lv],['','crit','serious','warn','info'][lv]);

/* ---------- 1 现场监测与设备运行 ---------- */
const monitor=B('board','场景看板',()=>{const fh=fireHosts();const pend=SIGNALS.filter(s=>s.st==='待核实');const shield=fh.reduce((t,h)=>t+h.shield,0);const off=fh.filter(h=>!h.online).length;
  return{title:'现场监测与设备运行 · 场景看板',scene:'现场监测与设备运行',desc:'今天看现场的工作量与设备健康：待核实多少、核实快不快、哪些设备在屏蔽或离线',
  K:[{l:'待核实异常',v:pend.length,u:'条',tone:'warn',s:'点击进入值班坐席台',click:'monitor/seat'},{l:'今日已核实',v:86,u:'条',s:'真实 61 · 误报 25'},{l:'误报率',v:'29.1',u:'%',s:'较上周 ↓4.2%',tone:'good'},{l:'平均核实时长',v:'2.4',u:'分钟',s:'目标 ≤ 3 分钟',tone:'good'},{l:'视频在线率',v:'98.7',u:'%',s:'离线 63 路',click:'monitor/video'},{l:'屏蔽中点位',v:shield,u:'个',tone:'serious',s:`主机离线 ${off} 台`,click:'monitor/fire'}],
  charts:[{t:'近 14 天异常与核实',ex:'<span class="muted">条</span>',wide:true,draw:el=>lineChart(el,{x:days(14),series:[{name:'原始异常',color:'#36c5ff',values:ser(1,14,118,22)},{name:'核实为真',color:'#16b34a',values:ser(2,14,78,14)},{name:'误报',color:'#f18a59',values:ser(3,14,34,8)}],h:220,area:true})},
    {t:'各系统异常分布（今日）',draw:el=>barChart(el,{x:['火灾报警','消防水','电气火灾','可燃气体','储能','周界','门禁道闸','视频'],series:[{name:'异常',color:'#2f8cff',values:[24,9,14,4,6,18,11,21]}],h:220,horizontal:true})}],
  todo:{t:'待核实异常（最新）',ex:'<span class="muted">点击行进入值班坐席台处理</span>',rows:pend,go:'monitor/seat',cols:[{t:'时间',w:110,r:s=>fmtT(s.time)},{t:'系统',w:100,k:'sys'},{t:'信号',r:s=>esc(s.txt)},{t:'场所',r:s=>esc(s.site.name)},{t:'状态',w:90,r:s=>tag(s.st,'warn')}]}}});

/* ---------- 6 风险预警与隐患治理 ---------- */
const warn=B('board','场景看板',()=>{const n=s=>WARNS.filter(w=>w.status===s).length;const over=HAZARDS.filter(h=>h.st==='超期未改').length;
  return{title:'风险预警与隐患治理 · 场景看板',scene:'风险预警与隐患治理',desc:'预警积压、分级与时效，隐患整改进度；数字均按事件主编号去重',
  K:[{l:'待确认预警',v:n('待确认'),u:'条',tone:'warn',click:'warn/desk'},{l:'处置中',v:n('已派单')+n('处置中')+n('联动执行中'),u:'条',click:'warn/desk'},{l:'一级 / 二级',v:`${WARNS.filter(w=>w.lv===1).length} / ${WARNS.filter(w=>w.lv===2).length}`,u:'条',tone:'crit',click:'warn/events'},{l:'今日误报过滤',v:142,u:'条',s:'疑似误报池可恢复',click:'warn/analysis'},{l:'在改隐患',v:HAZARDS.filter(h=>h.st!=='已销号').length,u:'项',click:'warn/hazard'},{l:'超期隐患',v:over,u:'项',tone:'crit',click:'warn/hazard'}],
  charts:[{t:'近 14 天预警趋势（按等级）',wide:true,draw:el=>barChart(el,{x:days(14),series:[{name:'一级',color:'#e5484d',values:ser(1,14,1,1)},{name:'二级',color:'#f18a59',values:ser(2,14,6,3)},{name:'三级',color:'#fbb315',values:ser(3,14,18,6)},{name:'四级',color:'#338ced',values:ser(4,14,26,7)}],h:220,stacked:true})},
    {t:'规则命中 TOP 6',draw:el=>barChart(el,{x:['火警信号','剩余电流超限','周界入侵','值班脱岗','证书到期','物资临期'],series:[{name:'命中',color:'#36c5ff',values:[96,74,61,48,40,33]}],h:220,horizontal:true})}],
  todo:{t:'待确认预警',rows:WARNS.filter(w=>w.status==='待确认').sort((a,b)=>a.lv-b.lv),go:'warn/desk',cols:[{t:'等级',w:70,r:w=>lvTag(w.lv)},{t:'预警编号',w:170,r:w=>`<span class="num">${w.id}</span>`},{t:'类型',r:w=>esc(w.type)},{t:'场所',r:w=>esc(w.site.name)},{t:'发生',w:110,r:w=>fmtT(w.t)}]}}});

/* ---------- 3 人员准入与在岗履职 ---------- */
const people=B('b-people','场景看板',()=>{const temp=AUTHS.filter(a=>a.kind==='临时人员');const inSite=temp.filter(a=>a.st==='在场');
  return{title:'人员准入与在岗履职 · 场景看板',scene:'人员准入与在岗履职',desc:'谁在场、证书是否有效、值班是否到岗',
  K:[{l:'在册人员',v:fmtN(12001),u:'人',click:'ops/people'},{l:'证书有效率',v:'96.3',u:'%',tone:'good',click:'ops/people'},{l:'30 天内到期',v:255,u:'本',tone:'warn',click:'ops/people'},{l:'临时人员在场',v:inSite.length,u:'人',click:'ops/auth'},{l:'超时未离场核验',v:3,u:'人',tone:'crit',click:'ops/auth'},{l:'今日在岗率',v:'98.2',u:'%',s:'脱岗 2 次',click:'ops/duty'}],
  charts:[{t:'人员构成',draw:el=>barChart(el,{x:['内部人员','消防人员','专业人员','临时人员'],series:[{name:'人数',color:'#2f8cff',values:[7955,1521,1236,1289]}],h:220})},
    {t:'近 14 天在岗率',draw:el=>lineChart(el,{x:days(14),series:[{name:'在岗率%',color:'#16b34a',values:ser(5,14,97,1)}],h:220,area:true,yMax:100})},
    {t:'证书到期分布（未来 90 天）',draw:el=>barChart(el,{x:['0–30 天','31–60 天','61–90 天'],series:[{name:'证书',color:'#fbb315',values:[255,188,142]}],h:220})}],
  todo:{t:'在场临时人员',rows:inSite,go:'ops/auth',cols:[{t:'人员',r:a=>esc(a.who)},{t:'单位',r:a=>esc(a.unit)},{t:'场所',r:a=>esc(a.s.name)},{t:'授权区域',r:a=>esc(a.area)},{t:'入场',w:110,r:a=>a.inT?fmtT(a.inT):'—'}]}}});

/* ---------- 4 财产设备与物资保障 ---------- */
const asset=B('b-asset','场景看板',()=>{const low=MATERIALS.filter(m=>m['临期待换']>0||m['缺损']>0);
  return{title:'财产设备与物资保障 · 场景看板',scene:'财产设备与物资保障',desc:'财产与设备是否在册、在位、在用；物资够不够、过不过期',
  K:[{l:'纳管场所',v:SITES.length,u:'个',click:'ops/place'},{l:'重点设备',v:fmtN(PROPS.reduce((t,p)=>t+p.key,0)),u:'台',click:'ops/prop'},{l:'设备异常',v:PROPS.reduce((t,p)=>t+p.abn,0),u:'台',tone:'warn',click:'ops/prop'},{l:'物资库存',v:fmtN(MATERIALS.reduce((t,m)=>t+m.tot,0)),u:'件',click:'ops/material'},{l:'临期待换',v:MATERIALS.reduce((t,m)=>t+m['临期待换'],0),u:'件',tone:'warn',click:'ops/material'},{l:'待审批需求计划',v:6,u:'项',click:'ops/material'}],
  charts:[{t:'物资状态构成',draw:el=>barChart(el,{x:['安全工器具','消防设备','应急物资','劳保用品'],series:['可用','待检','临期待换','缺损'].map((k,i)=>({name:k,color:['#16b34a','#36c5ff','#fbb315','#e5484d'][i],values:['安全工器具','消防设备','应急物资','劳保用品'].map(c=>MATERIALS.filter(m=>m.c===c).reduce((t,m)=>t+m[k],0))})),h:220,stacked:true})},
    {t:'各州市重点设备异常',draw:el=>barChart(el,{x:CITIES.slice(0,8).map(c=>c.name.replace(/市|州$/,'').slice(0,4)),series:[{name:'异常',color:'#f18a59',values:CITIES.slice(0,8).map(c=>PROPS.filter(p=>p.s.ci===c.i).reduce((t,p)=>t+p.abn,0))}],h:220})},
    {t:'近 6 个月物资出入库',draw:el=>lineChart(el,{x:['7月','8月','9月','10月','11月','12月'],series:[{name:'领用',color:'#2f8cff',values:[820,760,910,880,940,610]},{name:'补充',color:'#16b34a',values:[700,820,860,900,870,540]}],h:220})}],
  todo:{t:'需更换或补充的物资',rows:low,go:'ops/material',cols:[{t:'编码',w:150,r:m=>`<span class="num">${m.code}</span>`},{t:'类别',w:100,k:'c'},{t:'库点',r:m=>esc(m.place)},{t:'临期待换',w:90,align:'r',r:m=>m['临期待换']},{t:'缺损',w:70,align:'r',r:m=>m['缺损']}]}}});

/* ---------- 5 巡检与特殊作业 ---------- */
const work=B('b-work','场景看板',()=>{const on=HOTWORK.filter(h=>h.st==='作业中');
  return{title:'巡检与特殊作业 · 场景看板',scene:'巡检与特殊作业',desc:'巡检完成情况、机器人任务、正在进行的动火作业与监护',
  K:[{l:'今日巡检任务',v:INSP.length,u:'项',click:'ops/task'},{l:'完成率',v:pct(INSP.filter(i=>i.st==='已完成').length,INSP.length).toFixed(1),u:'%',tone:'good',click:'ops/task'},{l:'发现异常',v:INSP.reduce((t,i)=>t+i.abn,0),u:'条',tone:'warn',click:'ops/task'},{l:'机器人执行中',v:INSP.filter(i=>i.kind!=='人工巡检'&&i.st==='执行中').length,u:'台',click:'linkage/robot'},{l:'动火作业中',v:on.length,u:'项',tone:'serious',click:'ops/hotwork'},{l:'停工整改',v:HOTWORK.filter(h=>h.st==='停工整改').length,u:'项',tone:'crit',click:'ops/hotwork'}],
  charts:[{t:'巡检方式构成',draw:el=>barChart(el,{x:['人工巡检','机器狗','无人机'],series:[{name:'任务',color:'#36c5ff',values:['人工巡检','机器狗','无人机'].map(k=>INSP.filter(i=>i.kind===k).length)}],h:220})},
    {t:'近 14 天巡检完成率',draw:el=>lineChart(el,{x:days(14),series:[{name:'完成率%',color:'#16b34a',values:ser(7,14,95,2)}],h:220,area:true,yMax:100})},
    {t:'动火作业状态',draw:el=>barChart(el,{x:['待审核','审核通过','作业中','停工整改','待验收','已完成'],series:[{name:'作业',color:'#f18a59',values:['待审核','审核通过','作业中','停工整改','待验收','已完成'].map(k=>HOTWORK.filter(h=>h.st===k).length)}],h:220})}],
  todo:{t:'正在进行的动火作业',rows:on,go:'ops/hotwork',cols:[{t:'作业编号',w:160,r:h=>`<span class="num">${h.id}</span>`},{t:'场所 / 部位',r:h=>esc(h.s.name+' · '+h.place)},{t:'等级',w:90,k:'level'},{t:'监护人',w:90,k:'guard'},{t:'作业单位',r:h=>esc(h.unit)}]}}});

/* ---------- 8 安消联动响应 ---------- */
const linkage=B('board','场景看板',()=>{const ok=RUNS.filter(r=>r.res==='执行成功').length;
  return{title:'安消联动响应 · 场景看板',scene:'安消联动响应',desc:'联动有没有按预案执行、哪一步失败、多久完成',
  K:[{l:'今日联动实例',v:RUNS.length,u:'次',click:'linkage/monitor'},{l:'执行成功率',v:pct(ok,RUNS.length).toFixed(1),u:'%',tone:'good',click:'linkage/monitor'},{l:'部分失败',v:RUNS.filter(r=>r.res==='部分失败').length,u:'次',tone:'crit',click:'linkage/monitor'},{l:'已转人工',v:RUNS.filter(r=>r.res==='已转人工').length,u:'次',tone:'warn',click:'linkage/monitor'},{l:'平均耗时',v:Math.round(RUNS.reduce((t,r)=>t+r.cost,0)/RUNS.length),u:'秒'},{l:'在用预案',v:PLANS.length,u:'套',click:'linkage/plans'}],
  charts:[{t:'预案命中次数',draw:el=>barChart(el,{x:PLANS.map(p=>p.n.replace('联动','')),series:[{name:'次数',color:'#2f8cff',values:PLANS.map(p=>RUNS.filter(r=>r.p===p).length)}],h:220,horizontal:true})},
    {t:'近 14 天联动成功率',draw:el=>lineChart(el,{x:days(14),series:[{name:'成功率%',color:'#16b34a',values:ser(9,14,93,3)}],h:220,area:true,yMax:100})},
    {t:'失败动作 TOP',draw:el=>barChart(el,{x:['应急广播','门禁疏散开启','喷淋联动（仅监测）','道闸拦截'],series:[{name:'失败',color:'#e5484d',values:[5,3,2,2]}],h:220,horizontal:true})}],
  todo:{t:'需要关注的联动实例',rows:RUNS.filter(r=>r.res!=='执行成功'),go:'linkage/monitor',cols:[{t:'实例',w:160,r:r=>`<span class="num">${r.id}</span>`},{t:'预案',r:r=>esc(r.p.n)},{t:'场所',r:r=>esc(r.s.name)},{t:'结果',w:100,r:r=>tag(r.res,r.res==='部分失败'?'crit':'warn')},{t:'时间',w:110,r:r=>fmtT(r.t)}]}}});

/* ---------- 9 应急指挥调度 ---------- */
const emergency=B('board','场景看板',()=>{const act=EVENTS.filter(e=>e.st!=='已闭环');
  return{title:'应急指挥调度 · 场景看板',scene:'应急指挥调度',desc:'在办应急事件、力量与物资、外部救援与演练',
  K:[{l:'在办应急事件',v:act.length,u:'起',tone:act.length?'crit':'',click:'emergency/events'},{l:'平均响应启动',v:'6.2',u:'分钟',s:'目标 ≤ 10 分钟'},{l:'出动队伍',v:RESOURCES.filter(r=>r.st==='出动中').length,u:'支',click:'emergency/resource'},{l:'待命队伍',v:RESOURCES.filter(r=>r.st==='待命').length,u:'支',click:'emergency/resource'},{l:'外部救援联络',v:1,u:'起',s:'已联络 · 等待到场',click:'emergency/external'},{l:'本年演练完成',v:`${DRILLS.filter(d=>d.st==='已完成').length+18}/24`,u:'次',click:'emergency/drills'}],
  charts:[{t:'近 12 个月应急事件',wide:true,draw:el=>barChart(el,{x:['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'],series:[{name:'三级及以上',color:'#e5484d',values:[0,1,0,1,2,3,2,1,1,0,1,1]},{name:'四级',color:'#f18a59',values:[2,1,3,2,4,5,6,4,2,2,1,2]}],h:220,stacked:true})},
    {t:'演练计划状态',draw:el=>barChart(el,{x:['计划中','待审批','筹备中','已完成','整改中'],series:[{name:'演练',color:'#36c5ff',values:['计划中','待审批','筹备中','已完成','整改中'].map(k=>DRILLS.filter(d=>d.st===k).length)}],h:220})}],
  todo:{t:'在办应急事件',rows:act,go:'emergency/command',cols:[{t:'事件编号',w:180,r:e=>`<span class="num">${e.id}</span>`},{t:'事件',r:e=>esc(e.title)},{t:'响应级别',w:100,r:e=>tag(e.lv,'crit')},{t:'指挥',r:e=>esc(e.cmd)},{t:'状态',w:90,r:e=>tag(e.st,'warn')}]}}});

/* ---------- 7 监管考核与运营评价 ---------- */
const supervise=B('board','场景看板',()=>({title:'监管考核与运营评价 · 场景看板',scene:'监管考核与运营评价',desc:'管得严不严：闭环是否及时、数据是否可靠、谁需要督办',
  K:[{l:'本月综合得分',v:'91.6',u:'分',tone:'good',click:'supervise/assess'},{l:'事件闭环及时率',v:'93.8',u:'%',click:'supervise/sup-event'},{l:'数据质量得分',v:'95.2',u:'分',click:'supervise/data'},{l:'设备接入率',v:'98.4',u:'%',click:'supervise/run'},{l:'在办督办事项',v:17,u:'项',tone:'warn',click:'supervise/sup-event'},{l:'超期未闭环',v:9,u:'项',tone:'crit',click:'supervise/sup-event'}],
  charts:[{t:'各州市综合得分',wide:true,draw:el=>barChart(el,{x:CITIES.map(c=>c.name.replace(/市|州$/,'').slice(0,4)),series:[{name:'得分',color:'#2f8cff',values:CITIES.map((c,i)=>86+((i*7)%11))}],h:220})},
    {t:'各环节平均时长（分钟）',draw:el=>barChart(el,{x:['核实','确认','派单','到场','反馈','复核'],series:[{name:'分钟',color:'#36c5ff',values:[2.4,4.1,3.2,26,48,180]}],h:220,horizontal:true})}],
  todo:{t:'督办事项',rows:[...Array(9)].map((_,i)=>({id:'DB-'+(20261201+i),s:SITES[i*11],what:['隐患超期未整改','事件超时未闭环','证书过期仍在岗','屏蔽超过 72 小时','值班脱岗 2 次'][i%5],due:new Date(NOW.getTime()+(i-3)*864e5)})),go:'supervise/sup-event',cols:[{t:'督办编号',w:150,r:d=>`<span class="num">${d.id}</span>`},{t:'事项',r:d=>esc(d.what)},{t:'场所',r:d=>esc(d.s.name)},{t:'期限',w:110,r:d=>`<span style="color:${d.due<NOW?'#ff8f92':'inherit'}">${fmtT(d.due)}</span>`}]}}));

export default{monitor,warn,people,asset,work,linkage,emergency,supervise};

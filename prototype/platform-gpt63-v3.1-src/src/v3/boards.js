// S02–S09 场景看板（概览）：首屏关键数字 → 主图与旁侧清单 → 从看板直接做事
import {$,$$,esc,tag,card,mountTable,lineChart,barChart,fmtT,toast} from '../ui.js';
import {CITIES,SITES,NOW,ago,later,name,RI,pick,PEOPLE,MATERIALS,HAZARDS,EMG} from '../store.js';
import {CASES,E_ESS,E_PERIM,LV,LVT,FLAG_T,remain} from '../cases.js';
import {stageTag} from './case.js';
import {sh,kp,ratio,bindKpi,updLine,flagTags} from './kit.js';

const C={b:'#2f8cff',c:'#36c5ff',g:'#16b34a',o:'#f18a59',y:'#fbb315',r:'#e5484d',n:'#7d8aa3'};
const cn=c=>c.name.replace(/(市|州|自治州)$/,'').slice(0,4);
const cv=(seed,b,a)=>CITIES.map((_,i)=>Math.max(0,Math.round(b+Math.sin(i*1.7+seed)*a)));
const hrs=n=>[...Array(n)].map((_,i)=>{const d=new Date(NOW-(n-1-i)*3600e3);return String(d.getHours()).padStart(2,'0')+':00'});
const days=n=>[...Array(n)].map((_,i)=>{const d=new Date(NOW-(n-1-i)*864e5);return(d.getMonth()+1)+'/'+d.getDate()});
const ser=(s,n,b,a)=>[...Array(n)].map((_,i)=>Math.max(0,Math.round(b+Math.sin(i*1.3+s)*a+((i*7+s*13)%5)-2)));
const per=p=>`<i class="per ${p==='本期'?'p2':''}">${p}</i>`;
/** 看板骨架 */
function board(el,ctx,id,title,desc,{k,charts,list,acts=''}){
  el.innerHTML=sh(ctx,id,title,desc,updLine()+acts)+kp(k)+`<div class="grid g3 mt">${charts.map((c,i)=>card(`${per(c.per||'本期')}${c.t}`,`<div id="ch${i}" class="chb">${c.html||''}</div>`,c.ex||'',c.span?'span'+c.span:'')).join('')}</div>`+
    (list?`<div class="mt">${card(list.t,`<div id="bl"></div>`,list.ex||'')}</div>`:'');
  bindKpi(el,ctx.go);requestAnimationFrame(()=>charts.forEach((c,i)=>{if(c.fn)c.fn($('#ch'+i,el))}));
  if(list)mountTable($('#bl',el),{rows:list.rows,cols:list.cols,pageSize:list.ps||6,onRow:list.go?r=>ctx.go(list.go(r)):null});
  $$('[data-go]',el).forEach(a=>a.onclick=()=>ctx.go(a.dataset.go))}
const caseCols=[{t:'事件号',w:140,r:e=>`<span class="num link">${e.id}</span>`},{t:'等级',w:70,r:e=>tag(LV[e.lv],LVT[e.lv])},{t:'事项',r:e=>`${esc(e.site.name)} · <b>${esc(e.title)}</b>`},{t:'阶段',r:e=>stageTag(e)+' '+flagTags(e,FLAG_T)},{t:'剩余时限',w:130,r:e=>{const r=remain(e);return`<span class="${r.c?'c-'+r.c:''}">${r.t}</span>`}}];

const b02=(el,ctx)=>{const P=CASES.filter(e=>e.stage==='待核实');board(el,ctx,'b02','现场监测与设备运行','值班岗位默认进入“办理”（监控席）。指标点开即应用同一组织、场所、时段和口径',{
  k:[{per:'当前',l:'待核实',v:P.length,u:'个',tone:'warn',click:'seat',s:`紧急 ${P.filter(e=>e.lv<=2).length} 个`},{per:'当前',l:'离线点位',v:142,u:'个',click:'m01',s:'视频 61 · 感知 81'},{per:'当前',l:'故障点位',v:37,u:'个',tone:'serious',click:'m03'},{per:'当前',l:'屏蔽点位',v:9,u:'个',tone:'info',click:'o09',s:'4 小时内到期 3 个'},{per:'当前',l:'数据过期点位',v:28,u:'个',tone:'warn',click:'a-data',s:'超过 10 分钟未更新'}],
  charts:[{per:'当前',t:'各系统点位状态',span:2,fn:n=>barChart(n,{x:['火灾报警','消防水','电气火灾','可燃气体','储能消防','周界','门禁','视频'],series:[{name:'告警',color:C.r,values:[6,3,4,2,3,5,2,4]},{name:'故障',color:C.o,values:[9,4,6,3,2,5,3,5]},{name:'离线',color:C.n,values:[12,6,9,5,4,18,27,61]},{name:'数据过期',color:C.y,values:[3,5,4,2,1,6,4,3]}],h:250,stacked:true,unit:'个'})},
    {per:'本期',t:'近 24 小时告警量与平均核实时长',fn:n=>lineChart(n,{x:hrs(24),series:[{name:'告警（条）',color:C.c,values:ser(2,24,9,5)},{name:'核实时长（分钟）',color:C.o,values:ser(5,24,3,1)}],h:250})}],
  list:{t:'当前异常（点击开始核实）',rows:P.sort((a,b)=>a.lv-b.lv),cols:caseCols,go:e=>'seat/'+e.id,ex:'<a data-go="seat">进入监控席 ›</a>'}})};

const b03=(el,ctx)=>{const posts=['省监控坐席 01–06','昆明片区研判岗','呈贡储能站值守','官渡变电站值守','曲靖片区研判岗','玉溪变电站值守'];
  board(el,ctx,'b03','人员准入与在岗履职','班次覆盖、准入离场与资质有效期；数据来自值班值守、通行授权与人员资质台账',{
  k:[{per:'当前',l:'应到未到',v:3,u:'人',tone:'crit',click:'q03'},{per:'当前',l:'待离场核验',v:7,u:'人',tone:'warn',click:'o05',s:'授权已到期仍在场 2 人'},{per:'当前',l:'资质 30 天内临期',v:PEOPLE.filter(p=>p.qual!=='有效').length,u:'人',tone:'serious',click:'o01'},{per:'本期',l:'异常通行',v:12,u:'次',click:'m07',s:'尾随 5 · 无授权 4 · 超时段 3'}],
  charts:[{per:'当前',t:'今日班次覆盖（缺岗为红）',span:2,html:`<div class="gantt">${posts.map((p,i)=>`<div class="gr"><span>${p}</span><div class="gt">${[[0,8,'夜'],[8,16,'白'],[16,24,'中']].map(([a,b,n],j)=>`<i class="${(i===2&&j===1)||(i===5&&j===2)?'gap':''}" style="left:${a/24*100}%;width:${(b-a)/24*100}%">${(i===2&&j===1)?'缺岗 1':(i===5&&j===2)?'未排班':n}</i>`).join('')}<b style="left:${(NOW.getHours()+NOW.getMinutes()/60)/24*100}%"></b></div></div>`).join('')}<div class="gx">${[0,4,8,12,16,20,24].map(h=>`<span style="left:${h/24*100}%">${h}:00</span>`).join('')}</div></div>`},
    {per:'本期',t:'区域通行热度（今日）',fn:n=>barChart(n,{x:hrs(12),series:[{name:'通行人次',color:C.b,values:ser(3,12,40,25)}],h:230,unit:'人次'})}],
  list:{t:'缺岗与临期明细',rows:[['应到未到','呈贡储能站值守 · 白班','王磊','查替班人'],['应到未到','省监控坐席 05','李芳','发起换班'],['授权到期仍在场','官渡变电站 · 施工人员 2 人','接待人 何静','核验离场'],['资质临期','消防设施操作员证 · 15 天','赵勇','发起续证'],['资质临期','电工证 · 22 天','孙涛','发起续证']],ps:5,
    cols:[{t:'类型',w:130,r:r=>tag(r[0],/未到|仍在场/.test(r[0])?'crit':'warn')},{t:'岗位 / 范围',r:r=>esc(r[1])},{t:'人员',w:120,r:r=>esc(r[2])},{t:'',w:110,r:r=>`<button class="btn sm pri" data-go="q03">${r[3]}</button>`}]}})};

const b04=(el,ctx)=>{const cats=['灭火器','防火毯','正压呼吸器','应急照明','消防水带','安全帽'];board(el,ctx,'b04','财产设备与物资保障','可用库存 = 合格在库 − 有效预占；在途不计入目的库可用量',{
  k:[{per:'当前',l:'账实差异',v:14,u:'项',tone:'warn',click:'q04'},{per:'当前',l:'故障资产',v:22,u:'台',tone:'serious',click:'o02'},{per:'当前',l:'低于保障下限品类',v:3,u:'类',tone:'crit',click:'q04'},{per:'当前',l:'临期批次',v:MATERIALS.filter(m=>(m['临期待换']||0)>0).length,u:'批',tone:'warn',click:'o03',s:'30 天内到期'}],
  charts:[{per:'当前',t:'可用库存与保障下限（昆明应急物资库）',span:2,fn:n=>barChart(n,{x:cats,series:[{name:'可用（合格在库 − 预占）',color:C.b,values:[86,17,6,42,30,120]},{name:'保障下限',color:C.o,values:[60,20,8,30,24,80]}],h:240,unit:'件'})},
    {per:'当前',t:'各州市故障资产',fn:n=>barChart(n,{x:CITIES.map(cn).slice(0,8),series:[{name:'故障',color:C.o,values:cv(2,3,2).slice(0,8)}],h:240,unit:'台'})}],
  list:{t:'临期批次（点击看库位与占用）',rows:MATERIALS.filter(m=>(m['临期待换']||0)>0).slice(0,12),go:()=>'o03',cols:[{t:'物资编码',r:m=>`<span class="num">${m.code}</span>`},{t:'品类',k:'c'},{t:'库位',k:'place'},{t:'临期数量',r:m=>m['临期待换']},{t:'在途',r:m=>m['调拨中']||0},{t:'',w:110,r:()=>`<button class="btn sm pri" data-go="q04">发起更换</button>`}]}})};

const b05=(el,ctx)=>{const wk=['一','二','三','四','五','六','日'];board(el,ctx,'b05','巡检与特殊作业','同一计划、周期、点位不重复派发；漏检点生成补检，有独立期限',{
  k:[{per:'本期',l:'今日应检',v:86,u:'项',s:'已完成 61'},{per:'本期',l:'漏检点',v:9,u:'个',tone:'warn',click:'q05',s:'设备失联 5 · 路线受阻 4'},{per:'当前',l:'进行中动火',v:3,u:'项',tone:'info',click:'o08'},{per:'当前',l:'停工待复核',v:1,u:'项',tone:'crit',click:'q05',s:'监护人变更未核验'}],
  charts:[{per:'本期',t:'本周作业日历（同区域冲突标红）',span:2,html:`<div class="cal">${wk.map((d,i)=>`<div class="cd ${i===(NOW.getDay()+6)%7?'td':''}"><b>周${d}</b>${[['巡检',RI(8,16)],['动火',i%3===0?2:i%2],['受限空间',i===4?1:0]].filter(x=>x[1]).map(([k,v])=>`<span class="${k}">${k} ${v}</span>`).join('')}${i===2?'<em>冲突：2# 主变区 动火 × 巡检 14:00–16:00</em>':''}</div>`).join('')}</div>`},
    {per:'本期',t:'巡检方式完成情况',fn:n=>barChart(n,{x:['人工','视频','机器狗','无人机'],series:[{name:'已完成',color:C.g,values:[34,18,6,3]},{name:'未检',color:C.r,values:[2,1,2,4]}],h:230,stacked:true,unit:'项'})}],
  list:{t:'遗漏点与停工',rows:[['漏检','储能舱区 P-07','机器狗 R-01 通信中断','补检'],['漏检','周界北段 P-21、P-22','无人机 UAV-02 航线受阻','补检'],['停工待复核','2# 主变检修动火','监护人变更，资格未核验','查看作业票'],['漏检','高压室 P-03','人工巡检未打卡','补检']],
    cols:[{t:'类型',w:120,r:r=>tag(r[0],r[0]==='停工待复核'?'crit':'warn')},{t:'点位 / 作业',r:r=>esc(r[1])},{t:'原因',r:r=>esc(r[2])},{t:'',w:120,r:r=>`<button class="btn sm pri" data-go="${r[3]==='补检'?'q05':'o08'}">${r[3]}</button>`}]}})};

const b06=(el,ctx)=>{const O=CASES.filter(e=>e.stage!=='已关闭');board(el,ctx,'b06','风险预警与隐患治理','按风险选中主事件，查看证据、派单或复核',{
  k:[{per:'当前',l:'待研判',v:CASES.filter(e=>e.stage==='待研判').length,u:'个',tone:'serious',click:'cases'},{per:'当前',l:'高风险未结（一、二级）',v:O.filter(e=>e.lv<=2).length,u:'个',tone:'crit',click:'cases'},{per:'当前',l:'超时任务',v:O.filter(e=>e.flags.has('已超时')).length,u:'项',tone:'warn',click:'cases'},{per:'当前',l:'待验收隐患',v:HAZARDS.filter(h=>h.st==='待复核').length,u:'项',tone:'info',click:'haz'}],
  charts:[{per:'当前',t:'未结事件风险分布',fn:n=>barChart(n,{x:['消防','安防','人财物'],series:[1,2,3,4].map(l=>({name:LV[l],color:[0,C.r,C.o,C.y,C.b][l],values:['消防','安防','人财物'].map(c=>O.filter(e=>e.cat===c&&e.lv===l).length)})),h:240,stacked:true,unit:'个'})},
    {per:'本期',t:'近 14 天有效事件与误报',fn:n=>lineChart(n,{x:days(14),series:[{name:'有效事件',color:C.b,values:ser(1,14,18,6)},{name:'误报（单列）',color:C.n,values:ser(4,14,6,3)}],h:240})},
    {per:'本期',t:'重复异常排行（30 天）',fn:n=>barChart(n,{x:SITES.slice(5,11).map(s=>s.name.slice(0,6)),series:[{name:'次数',color:C.o,values:[9,7,6,5,4,4]}],h:240,horizontal:true,unit:'次'})}],
  list:{t:'到期队列（按剩余时限）',rows:O.sort((a,b)=>a.due-b.due),cols:caseCols,go:e=>'case/'+e.id,ex:'<a data-go="cases">进入事件处置台 ›</a>'}})};

const b07=(el,ctx)=>{const a=ratio(4812,5034),b=ratio(7,10),c=ratio(118,129);board(el,ctx,'b07','监管考核与运营评价','比例同时给出分子与分母；分母为 0 显示“不适用”。点分母查范围，点扣分项查依据',{
  k:[{per:'当前',l:'接入完整率',...a,tone:'good',click:'g01',tip:'已完成有效映射与接入验证的对象 ÷ 应接对象'},{per:'本期',l:'按时签收率',...b,tone:'warn',click:'g00',tip:'按时签收任务 ÷ 签收期限已到的有效任务（未签收且逾期计入分母）'},{per:'本期',l:'隐患按期整改率',...c,click:'g07'},{per:'当前',l:'待复评',v:2,u:'项',tone:'info',click:'q07',s:'申诉 1 · 数据质量复核 1'},{per:'本期',l:'演练 / 试运行事件',v:6,u:'个',s:'单独统计，不计入生产'}],
  charts:[{per:'本期',t:'各州市事件按期闭环率',span:2,fn:n=>barChart(n,{x:CITIES.map(cn),series:[{name:'按期闭环率',color:C.b,values:cv(3,92,5)}],h:240,unit:'%'})},
    {per:'本期',t:'超时环节分布',fn:n=>barChart(n,{x:['核实','研判','接单','到场','验收','复核'],series:[{name:'超时次数',color:C.o,values:[4,6,9,12,5,3]}],h:240,unit:'次'})}],
  list:{t:'数据质量问题清单',rows:[['编码重复','玉溪变电站 · 设备编码 6 条','资产系统','派回修正'],['缺失坐标','曲靖 12 个点位无有效坐标','GIS','派回修正'],['时钟异常','GW-11 发生时间晚于接收时间','感知网关','标注并核查'],['映射冲突','PT-07 同时映射两台设备','消防水系统','派回修正']],
    cols:[{t:'问题',w:110,r:r=>tag(r[0],'warn')},{t:'对象',r:r=>esc(r[1])},{t:'数据责任方',w:140,r:r=>r[2]},{t:'',w:120,r:r=>`<button class="btn sm" data-go="g02">${r[3]}</button>`}]}})};

const b08=(el,ctx)=>{const L=CASES.flatMap(e=>e.link.map(l=>({e,l})));board(el,ctx,'b08','安消联动响应','动作分档：信息展示类可自动；涉及物理环境的动作按站、设备、动作配置“仅监视 / 人工确认 / 获批自动执行”',{
  k:[{per:'当前',l:'执行中实例',v:L.length,u:'个',click:'l08'},{per:'当前',l:'待人工接管',v:L.flatMap(x=>x.l.steps).filter(s=>/待人工/.test(s[2])).length,u:'步',tone:'warn',click:'l08'},{per:'当前',l:'回读未知',v:1,u:'步',tone:'serious',click:'o12'},{per:'本期',l:'联动成功率',...ratio(41,46),tone:'good',click:'l10',tip:'必需动作全部核验成功的实例 ÷ 应完成的有效实例；部分成功、超期未知不计成功'}],
  charts:[{per:'当前',t:'周界入侵联动 v2 · 当前实例步骤',span:2,html:`<div class="flow">${E_PERIM.link[0].steps.map(([n,m,s])=>`<div class="fn2 ${/成功/.test(s)?'ok':/失败/.test(s)?'bad':'wait'}"><b>${n}</b><span>${m}</span><em>${s}</em></div>`).join('<i class="ar">›</i>')}</div>`},
    {per:'本期',t:'失败节点排行',fn:n=>barChart(n,{x:['预置位调用','门禁策略','广播','声光','回读超时'],series:[{name:'次数',color:C.r,values:[7,4,3,2,2]}],h:240,horizontal:true,unit:'次'})},
    {per:'本期',t:'动作耗时分布（秒）',span:3,fn:n=>barChart(n,{x:['<1','1–3','3–5','5–10','10–30','>30'],series:[{name:'动作数',color:C.c,values:[120,214,96,41,17,6]}],h:200,unit:'个'})}]})};

const b09=(el,ctx)=>{const R=E_ESS.resp;board(el,ctx,'b09','应急指挥调度',R&&R.st==='响应中'?`当前响应：${EMG.name} ${E_ESS.title}（${R.lv}）`:'当前无应急响应：显示备勤资源、预案有效性和演练安排',{
  k:[{per:'当前',l:'当前响应',v:R&&R.st==='响应中'?1:0,u:'起',tone:'crit',click:'esc'},{per:'当前',l:'已到场 / 已派出',v:'4 / 5',u:'支',click:'esc'},{per:'当前',l:'资源缺口',v:2,u:'项',tone:'warn',click:'esc',s:'呼吸器 4 套在途 · 照明未落实'},{per:'当前',l:'失联任务',v:0,u:'项',tone:'good'},{per:'当前',l:'备勤队伍',v:18,u:'支',click:'r03'}],
  charts:[{per:'当前',t:'队伍与任务时间线',span:2,html:`<div class="tlh">${[['04 分','启动二级响应'],['06 分','运维班到场警戒'],['12 分','首报'],['16 分','119 到场'],['18 分','物资车出发'],['现在','簇温 52 ℃']].map(([t,x],i)=>`<div class="${i===5?'now':''}"><b>${t}</b><span>${x}</span></div>`).join('')}</div><div class="row mt"><button class="btn pri" data-go="esc">进入应急席</button><button class="btn" data-go="r02">图上指挥</button></div>`},
    {per:'当前',t:'预案有效性',fn:n=>barChart(n,{x:['有效','待修订','已过期'],series:[{name:'预案数',color:C.b,values:[42,5,1]}],h:200,unit:'个'})}],
  list:{t:'本月演练安排（演练全程带水印，与真实调度隔离）',rows:[['12-22','储能电站火灾专项演练','呈贡储能电站','已审批'],['12-26','周界入侵处置演练','官渡变电站','筹备中'],['12-29','人员密集场所疏散演练','昆明调度大楼','待审批']],cols:[{t:'日期',w:90,r:r=>r[0]},{t:'演练',r:r=>`<b>${r[1]}</b>`},{t:'场所',r:r=>r[2]},{t:'状态',w:110,r:r=>tag(r[3],r[3]==='已审批'?'good':'warn')}],go:()=>'r06'}})};

export default{b02,b03,b04,b05,b06,b07,b08,b09};

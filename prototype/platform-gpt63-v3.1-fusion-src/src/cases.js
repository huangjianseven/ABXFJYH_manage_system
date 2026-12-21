// V3 统一事件模型：一次异常 = 一个主事件 E；信号 SIG、预警 W、任务 T、隐患 H、联动 L、指令 C、应急 R 各保留子编号并回挂主事件
import {SITES,CITIES,SIGNALS,WARNS,EMG,EMG_T,NOW,ago,later,name,RI,pick,role,state,KM,camerasOf} from './store.js';

const pad=n=>String(n).padStart(2,'0');
export const YMD=`${String(NOW.getFullYear()).slice(2)}${pad(NOW.getMonth()+1)}${pad(NOW.getDate())}`;
let sq={E:0,SIG:0,W:0,T:0,H:0,L:0,C:0,R:0};
export const nid=(p,n)=>`${p}-${YMD}-${String(n??(++sq[p]+({E:16,SIG:340,W:120,T:410,H:60,L:30,C:520,R:2}[p]))).padStart(3,'0')}`;

export const STAGES=['待核实','待研判','处置中','待复核','已关闭'];
export const STAGE_T={待核实:'warn',待研判:'serious',处置中:'info',待复核:'cyan',已关闭:'good'};
export const FLAG_T={已超时:'crit',待补证:'warn',应急响应中:'crit',联动异常:'serious',复发:'warn'};
export const TASK_ST=['待分配','待接单','执行中','待验收','已完成'];
export const LV=['','一级','二级','三级','四级'],LVT=['','crit','serious','warn','info'];
const cityShort=s=>(CITIES[s.ci]?.name||'').replace(/(市|州|自治州)$/,'').slice(0,4);
export const leadOf=s=>`${cityShort(s)}片区研判岗`;

/* ---------- 权限（按岗位计算允许的下一步） ---------- */
const PERM={verify:['mon','judge'],judge:['judge'],dispatch:['judge','disp'],accept:['field'],check:['disp','judge'],review:['judge'],escalate:['judge','mon'],
  startR:['cmd'],ctl:['opr'],ctlReview:['opr','judge'],publish:['pro'],supervise:['sup','prov'],merge:['judge']};
const RN={prov:'各级管理者',mon:'监控值班员',judge:'预警研判岗 / 值班主管',disp:'运维调度员',field:'现场执行人',res:'资源管理员',opr:'设备操作员',pro:'联动配置员',cmd:'应急指挥员',sup:'监管考核员',plat:'平台运维员'};
export const can=a=>(PERM[a]||[]).includes(state.role);
export const who=a=>(PERM[a]||[]).map(r=>RN[r]).join(' / ');
/** 按钮：无权限时置灰并说明需要的岗位 */
export const pbtn=(a,label,attrs='',cls='btn')=>can(a)?`<button class="${cls}" ${attrs}>${label}</button>`:`<button class="${cls} dis" disabled title="当前岗位无此权限，需：${who(a)}">${label}</button>`;

/* ---------- 种子数据 ---------- */
export const CASES=[];
const kmSub=SITES.filter(s=>s.ci===KM&&s.type==='变电站');
const A=kmSub[2]||SITES[3],B=kmSub[5]||SITES[8];

function mk(o){const e={flags:new Set(),sig:[],dupLog:[],tasks:[],haz:[],link:[],cmd:[],resp:null,warn:null,tl:[],evid:[],...o};e.id=e.id||nid('E');e.lead=e.lead||leadOf(e.site);CASES.push(e);return e}

// ① 文档示例：消防水压偏低（处置中，缺恢复曲线、隐患未销项）
const t17=ago(68);
export const E_WATER=mk({id:nid('E',17),title:'消防水压偏低',site:A,area:'泵房',obj:'PT-03 不利点压力测点',cat:'消防',type:'消防水压偏低',lv:3,stage:'处置中',t0:t17,due:later(52),
  leadUser:'周敏',flags:new Set(['待补证']),val:'0.12 MPa',thr:'≥ 0.15 MPa',fresh:'数据更新于 1 分钟前',
  sig:[{id:nid('SIG'),src:'消防水系统',code:'FW-PT03-LOW',val:'0.13 MPa',tOcc:ago(68),tRecv:ago(68)},{id:nid('SIG'),src:'消防水系统',code:'FW-PT03-LOW',val:'0.12 MPa',tOcc:ago(63),tRecv:ago(63)},{id:nid('SIG'),src:'消防水系统',code:'FW-PT03-LOW',val:'0.12 MPa',tOcc:ago(58),tRecv:ago(57)}],
  dupLog:[{src:'网关 GW-07',note:'同一采样重发（序号 18872），仅记接收日志',t:ago(57)}],
  warn:{id:nid('W'),lv:3,ver:1,st:'跟踪中'}});
E_WATER.tasks=[{id:nid('T'),kind:'核查单',must:true,team:`${A.name.slice(0,2)}运维班`,who:'赵勇',st:'已完成',due:ago(30),std:'现场确认压力表读数与平台一致',fb:'现场压力表 0.12 MPa，稳压泵频繁启停'},
  {id:nid('T'),kind:'检修单',must:true,team:'消防维保组',who:'王工',st:'执行中',due:later(40),std:'更换稳压泵止回阀，压力恢复 ≥ 0.15 MPa 并持续 30 分钟'}];
E_WATER.haz=[{id:nid('H'),title:'稳压泵止回阀渗漏',st:'整改中',block:true,due:later(60*24*3),owner:'消防维保组'}];
E_WATER.tl=[[ago(68),'系统','首报：PT-03 压力 0.13 MPa（阈值 v3 ≥ 0.15 MPa）'],[ago(67),'李志远','签收核实（坐席 03）'],[ago(64),'李志远','核实结论：异常；附泵房入口视频片段 2 段'],[ago(62),'周敏','研判：三级，需现场处置；发布预警'],[ago(61),'周敏','派发核查单 → 赵勇'],[ago(58),'系统','新信号挂接（第 3 条），1 条网关重发仅记日志'],[ago(40),'赵勇','核查单完成：稳压泵频繁启停'],[ago(38),'周敏','派发检修单 → 消防维保组 王工；登记隐患'],[ago(30),'王工','接单，已出发']];

// ①-b 统一工作台示例：消防水泵房压力异常（待现场核实，全过程在统一业务办理工作台内完成）
const PS=kmSub.find(s=>s!==A&&s!==B&&s.dev['消防水'])||SITES.find(s=>s!==A&&s.dev['消防水']);
{const d=PS.dev['消防水'];if(d&&!d.fault){d.fault=1;d.on=Math.max(0,d.on-1)}}
export const E_PUMP=mk({title:'消防水泵房压力异常',site:PS,area:'消防泵房',obj:'2# 消火栓备用泵 / 泵出口总管',cat:'消防',type:'消防水泵异常',lv:3,stage:'待核实',t0:ago(14),due:later(46),wbField:true,
  leadUser:'周敏',val:'备用泵电源缺相；出口总管压力波动',thr:'泵组电源正常，出口压力 ≥ 0.35 MPa',fresh:'数据更新于 1 分钟前',
  sig:[{id:nid('SIG'),src:'消防水系统',code:'FW-PUMP2-FAULT',val:'电源缺相',tOcc:ago(14),tRecv:ago(14)},{id:nid('SIG'),src:'消防水系统',code:'FW-PT01-FLUC',val:'0.31 MPa',tOcc:ago(11),tRecv:ago(11)}]});
E_PUMP.tl=[[ago(14),'系统','消防水系统上报：2# 消火栓备用泵电源缺相故障'],[ago(11),'系统','关联信号挂接：泵出口总管压力波动 0.31 MPa'],[ago(10),'系统','生成现场核实待办 → 统一业务办理工作台']];

// ② 重大事件：储能舱热失控（应急响应中）
export const E_ESS=mk({id:nid('E',1),title:'3# 储能舱热失控风险',site:EMG,area:'储能舱区',obj:'3# 舱 2 簇',cat:'消防',type:'储能热失控',lv:1,stage:'处置中',t0:EMG_T,due:later(120),
  leadUser:'刘建国',lead:'省应急指挥部',flags:new Set(['应急响应中']),val:'簇温 68.4 ℃',thr:'≤ 55 ℃',fresh:'数据更新于 8 秒前',
  sig:[{id:nid('SIG'),src:'储能消防',code:'BMS-T-HIGH',val:'68.4 ℃',tOcc:EMG_T,tRecv:EMG_T},{id:nid('SIG'),src:'储能消防',code:'SMK-ALM',val:'烟感报警',tOcc:new Date(+EMG_T+40e3),tRecv:new Date(+EMG_T+41e3)},{id:nid('SIG'),src:'储能消防',code:'CO-HIGH',val:'36 ppm',tOcc:new Date(+EMG_T+65e3),tRecv:new Date(+EMG_T+66e3)}],
  warn:{id:nid('W'),lv:1,ver:2,st:'跟踪中'},resp:{id:nid('R'),st:'响应中',lv:'二级响应',cmd:'刘建国',t:new Date(+EMG_T+4*60e3)}});
E_ESS.tasks=[{id:nid('T'),kind:'现场警戒',must:true,team:'呈贡运维班',who:'赵勇',st:'执行中',due:later(30),std:'30 m 警戒区建立并保持'},{id:nid('T'),kind:'物资调拨',must:false,team:'昆明应急物资库',who:'何静',st:'执行中',due:later(15),std:'防火毯 20 张、正压呼吸器 6 套到场'}];
E_ESS.link=[{id:nid('L'),plan:'储能舱热失控联动 v4',st:'部分成功',steps:[['簇停机（BMS）','获批自动','已验证成功'],['排风启动','获批自动','已验证成功'],['声光 + 广播','获批自动','已验证成功'],['气体灭火','人工确认','待人工确认'],['通知 119','人工确认','已完成（人工补录）']]}];
E_ESS.cmd=[{id:nid('C'),dev:'3# 舱排风机',act:'启动',st:'已验证成功'}];
E_ESS.tl=[[EMG_T,'系统','首报：3# 舱 2 簇温度 68.4 ℃'],[new Date(+EMG_T+60e3),'李志远','签收核实：视频可见舱体冒烟'],[new Date(+EMG_T+90e3),'周敏','研判一级，提请应急'],[new Date(+EMG_T+4*60e3),'刘建国','启动二级响应，生成应急号'],[new Date(+EMG_T+16*60e3),'119','消防救援到场']];

// ③ 周界入侵：联动部分成功（镜头离线）
export const E_PERIM=mk({title:'周界 2 防区入侵告警',site:B,area:'北侧围墙',obj:'防区 2',cat:'安防',type:'周界入侵',lv:2,stage:'待研判',t0:ago(9),due:later(6),
  flags:new Set(['联动异常']),val:'触网 + 断线',thr:'—',fresh:'数据更新于 20 秒前',
  sig:[{id:nid('SIG'),src:'周界围栏',code:'PZ2-TOUCH',val:'触网',tOcc:ago(9),tRecv:ago(9)}],warn:null});
E_PERIM.link=[{id:nid('L'),plan:'周界入侵联动 v2',st:'部分成功',steps:[['调取预置位（北侧球机）','自动','明确失败：镜头离线'],['改用备用镜头（北门枪机）','自动','已验证成功'],['抓拍留存','自动','已验证成功'],['推送岗位处置卡','自动','已验证成功'],['现场广播驱离','人工确认','待人工确认'],['创建现场核查任务','自动','已验证成功']]}];
E_PERIM.tasks=[{id:nid('T'),kind:'现场核查',must:true,team:`${B.name.slice(0,2)}安保`,who:'',st:'待接单',due:later(15),std:'到达 2 防区，确认是否有人员翻越'}];
E_PERIM.tl=[[ago(9),'系统','周界 2 防区触网告警'],[ago(9),'联动','实例启动：预置位失败 → 已切备用镜头'],[ago(8),'李志远','签收核实：备用镜头可见围栏晃动，无法确认人员']];

// ④ 其余事件由预警与信号生成（演示数据）
const stMap={待确认:'待研判',已派单:'处置中',处置中:'处置中',联动执行中:'处置中',已关闭:'已关闭',已升级应急:'处置中'};
WARNS.filter(w=>!(w.a&&w.a.emg)).slice(0,30).forEach((w,i)=>{const st=stMap[w.status]||'待研判';const st2=i%9===4&&st==='处置中'?'待复核':st;
  const e=mk({title:w.type,site:w.site,area:pick(['主控楼','高压室','电缆夹层','主变区','大门']),obj:w.type.includes('灭火器')?'灭火器 MH-'+RI(10,99):'设备 '+RI(100,999),cat:w.cat==='fire'?'消防':w.cat==='sec'?'安防':w.cat==='prm'?'人财物':'消防',type:w.type,lv:w.lv,stage:st2,t0:w.t,
    due:st2==='已关闭'?new Date(+w.t+RI(30,240)*60e3):later(i%6===2?-RI(5,40):RI(12,300)),val:'—',thr:'—',fresh:'数据更新于 '+RI(1,9)+' 分钟前',close:st2==='已关闭'?(i%4===0?'误报结案':'正常处置关闭'):null,
    sig:[{id:nid('SIG'),src:w.src||'消防主机',code:'SRC-'+RI(1000,9999),val:'—',tOcc:w.t,tRecv:w.t}],warn:{id:w.id,lv:w.lv,ver:1,st:st2==='已关闭'?'已解除':'跟踪中'}});
  w.ev=e.id;e.wref=w;
  if(st2!=='待研判')e.tasks=[{id:nid('T'),kind:pick(['核查单','检修单','整改单']),must:true,team:`${e.site.name.slice(0,2)}运维班`,who:name(),st:st2==='处置中'?pick(['待接单','执行中','执行中']):'已完成',due:e.due,std:'按处置卡完成并上传前后对照照片'}];
  if(e.due<NOW&&st2!=='已关闭')e.flags.add('已超时');if(i%7===3&&st2==='处置中')e.flags.add('待补证');
  e.tl=[[w.t,'系统',`首报：${w.type}`],[new Date(+w.t+60e3),name(),'签收核实：异常']];if(st2!=='待研判')e.tl.push([new Date(+w.t+5*60e3),'周敏',`研判${LV[w.lv]}，派发任务`])});
SIGNALS.filter(s=>s.st==='待核实').slice(0,14).forEach(s=>{const lv=/火警|温度高|烟/.test(s.kind)?2:/超限|触网|断线/.test(s.kind)?2:3;
  const e=mk({title:s.txt,site:s.site,area:'—',obj:s.sys+'点位',cat:/周界|门禁|视频/.test(s.sys)?'安防':'消防',type:s.kind,lv,stage:'待核实',t0:s.time,due:later(RI(-3,14)),val:'—',thr:'—',fresh:'数据更新于 '+RI(1,40)+' 秒前',
    sig:[{id:s.id.replace('XH','SIG-'+YMD+'-'),src:s.sys,code:s.kind,val:s.txt,tOcc:s.time,tRecv:s.time}],sref:s});
  if(e.due<NOW)e.flags.add('已超时');e.tl=[[s.time,'系统',`首报：${s.txt}`]]});

// ⑤ 第二起应急响应（多事件并行处置演示）：物资仓库电气火灾，三级响应
const WH=SITES.find(s=>s.type==='物资仓库'&&s.ci!==KM)||SITES[12];
export const E_WH=mk({title:'2# 库房电气火灾',site:WH,area:'2# 库房配电间',obj:'配电箱 PD-2',cat:'消防',type:'电气火灾',lv:2,stage:'处置中',t0:ago(46),due:later(90),leadUser:'杨帆',lead:'片区应急指挥部',flags:new Set(['应急响应中']),val:'剩余电流 860 mA',thr:'≤ 300 mA',fresh:'数据更新于 12 秒前',
  sig:[{id:nid('SIG'),src:'电气火灾监控',code:'EF-RC-HIGH',val:'860 mA',tOcc:ago(47),tRecv:ago(47)},{id:nid('SIG'),src:'火灾报警',code:'SMK-ALM',val:'感烟报警',tOcc:ago(46),tRecv:ago(46)}],warn:{id:nid('W'),lv:2,ver:1,st:'跟踪中'},resp:{id:nid('R'),st:'响应中',lv:'三级响应',cmd:'杨帆',t:ago(40)}});
E_WH.tasks=[{id:nid('T'),kind:'断电隔离',must:true,team:'库区运维班',who:'孙涛',st:'已完成',due:ago(20),std:'2# 库房配电间断电并挂牌'},{id:nid('T'),kind:'物资转移',must:true,team:'仓储班',who:'何静',st:'执行中',due:later(40),std:'转移相邻 3# 库房易燃物资'}];
E_WH.tl=[[ago(47),'系统','首报：配电箱 PD-2 剩余电流 860 mA'],[ago(46),'李志远','签收核实：视频可见配电间冒烟'],[ago(42),'周敏','研判二级，提请应急'],[ago(40),'杨帆','启动三级响应']];
E_PERIM.reqR=true;

// 监控席默认选中项
CASES.forEach(e=>{e.tl=e.tl.map(([t,u,x])=>({t,u,x}))});

export const caseById=id=>!id?null:CASES.find(e=>e.id===id||e.warn?.id===id||e.sig.some(s=>s.id===id)||e.tasks.some(t=>t.id===id)||e.resp?.id===id);
export const openCases=()=>CASES.filter(e=>e.stage!=='已关闭');
export const tl=(e,u,x)=>e.tl.push({t:new Date(),u,x});

/** 关单前置条件：逐项列出缺口与直达动作 */
export function blockers(e){const B=[];
  if(e===E_WATER&&!e._curve)B.push({t:'仍缺 PT-03 恢复曲线（≥ 0.15 MPa 持续 30 分钟）',a:'curve',l:'查看测点'});
  e.tasks.filter(t=>t.must&&t.st!=='已完成').forEach(t=>B.push({t:`必办${t.kind} ${t.id} ${t.st}`,a:'task:'+t.id,l:t.st==='待验收'?'去验收':'催办'}));
  e.haz.filter(h=>h.block&&h.st!=='已销项').forEach(h=>B.push({t:`阻断性隐患 ${h.id} ${h.title} 未销项`,a:'haz:'+h.id,l:'查看隐患'}));
  e.cmd.filter(c=>c.st==='结果未知').forEach(c=>B.push({t:`指令 ${c.id} 结果未知`,a:'cmd',l:'核查指令'}));
  e.link.filter(l=>l.steps.some(s=>/待人工|待核实|未知/.test(s[2]))).forEach(l=>B.push({t:`联动 ${l.id} 有未完成步骤`,a:'link',l:'人工接管'}));
  if(e.resp&&e.resp.st==='响应中')B.push({t:`应急 ${e.resp.id} 仍在响应中`,a:'resp',l:'应急席'});
  return B}
/** 主事件 → 关联对象计数（用于计数示例） */
export const counts=e=>({sig:e.sig.length,dup:e.dupLog.length,w:e.warn?1:0,t:e.tasks.length,h:e.haz.length,l:e.link.length,c:e.cmd.length,r:e.resp?1:0});
export const elapsed=e=>{const m=Math.round((NOW-e.t0)/60000);return m>=60?`${Math.floor(m/60)} 小时 ${m%60} 分`:`${m} 分钟`};
export const remain=e=>{if(e.stage==='已关闭')return{t:'—',c:''};const m=Math.round((e.due-new Date())/60000);return m<0?{t:`超时 ${-m>=60?Math.floor(-m/60)+' 小时':-m+' 分钟'}`,c:'crit'}:{t:`剩余 ${m>=60?Math.floor(m/60)+' 小时 '+m%60+' 分':m+' 分钟'}`,c:m<15?'warn':''}};
export const camOf=e=>camerasOf(e.site);

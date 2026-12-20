// 公共能力 · 统一事件档案：一个事件主编号串起 信号 → 核实 → 预警 → 任务/联动/控制 → 应急 → 复核 → 复盘
import {caseById,E_ESS} from '../cases.js';
import {$,$$,esc,tag,head,card,kv,fmtT,fmtDT,toast,steps,timeline} from '../ui.js';
import {SITES,SIGNALS,WARNS,RUNS,EVENTS,CMDS,EMG,EMG_T,NOW,name,RI,role,state} from '../store.js';

const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}`;
let seq=880;
export const EVLOG=[];   // 本次会话中坐席/人工登记的事件
export const MAIN_EV=`EV-${ymd(EMG_T)}-000001`;


export function newEvent({s,note,verify='',lv=3,src='人工登记',cat='消防'}){
  const id=`EV-${ymd(NOW)}-${String(200000+(seq++))}`;
  EVLOG.unshift({id,s,note,verify,lv,src,cat,t:new Date(),st:'待确认',who:role().user});return id}

const STAGES=['信号','核实','预警定级','派单 / 联动','处置','复核','关闭'];
const STAGES_E=['信号','核实','预警定级','联动','升级应急','指挥处置','复盘'];

function resolve(q){q=(q||'').trim().toUpperCase();if(!q)return null;
  const r=EVLOG.find(e=>e.id===q);if(r)return{kind:'reg',id:r.id,e:r};
  const w=WARNS.find(w=>w.ev===q||w.id===q);if(w)return{kind:'warn',id:w.ev,w};
  const sg=SIGNALS.find(x=>x.id===q||x.ev===q);if(sg&&sg.ev)return resolve(sg.ev);
  return null}

export function openDossier(id){const e=(id===MAIN_EV?E_ESS:null)||caseById(id)||EV2(id);if(!e){location.hash='#/cases';return}location.hash='#/case/'+e.id}
const EV2=id=>{const r=EVLOG.find(x=>x.id===id);return r&&r.case?caseById(r.case):null};

function build(r){const emg=r.kind==='warn'&&r.w.a&&r.w.a.emg;const s=r.kind==='reg'?r.e.s:r.w.site;const t0=r.kind==='reg'?r.e.t:r.w.t;
  const at=m=>new Date(t0.getTime()+m*60000);const P1=name(),P2=name(),P3=name();
  if(emg){const run=RUNS[0],ev=EVENTS[0];return{id:r.id,title:`${s.name} 3# 储能舱热失控风险`,s,lv:1,st:'应急处置中',emg:true,stages:STAGES_E,cur:5,
    tl:[[at(-2),'信号','储能消防：3# 舱 2 簇温度 68.4 ℃；烟感报警；CO 36 ppm','crit'],[at(-1),'核实','坐席 03 调阅储能舱区东侧枪机，确认舱体冒烟，登记事件'],[at(0),'预警定级',`集中预警中心定为一级，生成预警 ${r.w.id}`,'crit'],
      [at(1),'联动',`自动执行“储能舱热失控联动”：簇停机、排风、声光、广播（${run.res}）`],[at(2),'升级应急','满足一级直达条件：直达决策层，一键启动储能电站火灾专项应急预案（二级响应）','serious'],
      [at(4),'指挥处置',`应急指挥部成立，总指挥 ${ev.cmd.split('·')[1]||'刘建国'}；调度就近 2 支消防队、1 支抢修队`],[at(16),'指挥处置','119 到场，舱外冷却；外部救援信息已同步'],[NOW,'进行中','簇温回落至 52 ℃，持续监测','cyan']],
    objs:[['原始信号','XH9031 · XH9032 · XH9035','monitor/seat'],['预警',r.w.id,'warn/desk'],['联动执行',`LK-${ymd(t0)}-0007 · 储能舱热失控联动`,'linkage/monitor'],['控制指令',`CMD-${ymd(t0)}-0141 排风启动 · 回读成功`,'ops/ctl-fire'],['应急事件',ev.id,'emergency/events'],['任务',`TK-${ymd(t0)}-0310 现场警戒 · TK-${ymd(t0)}-0311 物资调拨`,'common/tasks']],
    kpi:[['响应时长','1 分 06 秒'],['联动成功率','4 / 4'],['参与人员','27 人'],['影响财产','储能舱 1 座 · 约 4,800 万元']]}}
  const w=r.w,reg=r.kind==='reg';const lv=reg?r.e.lv:w.lv;const st=reg?'待预警中心确认':w.status;const cur=reg?1:{待确认:2,已派单:3,处置中:4,联动执行中:3,已关闭:6}[st]??3;
  const txt=reg?r.e.note:w.type;
  const tl=[[at(-1),'信号',reg?`${r.e.src}：${txt}`:`${w.type}（${s.name}）`],[at(0),'核实',reg?`${r.e.who} ${r.e.verify?r.e.verify+'；':''}登记事件，推送集中预警中心`:`坐席 ${RI(1,6)} 调阅视频核实为真，登记事件`]];
  if(cur>=2)tl.push([at(1),'预警定级',`集中预警中心定为${['','一','二','三','四'][lv]}级，生成预警 ${w.id}`,lv<=2?'serious':'warn']);
  if(cur>=3)tl.push([at(3),'派单',`派单给 ${P1}（${s.name}运维班），时限 30 分钟`]);
  if(cur>=4)tl.push([at(9),'处置',`${P1} 到场反馈：已处置，上传照片 2 张`]);
  tl.push([NOW,'当前',st,'cyan']);
  return{id:r.id,title:`${s.name} ${txt}`,s,lv,st,stages:STAGES,cur,tl,
    objs:[['原始信号',reg?(/信号$/.test(r.e.src)?r.e.src+' · 已关联':'人工登记（无设备信号）'):'XH'+RI(9000,9059),'monitor/seat'],...(cur>=2?[['预警',w.id,'warn/desk']]:[]),...(cur>=3?[['任务',`TK-${ymd(t0)}-0${RI(100,999)} 现场处置 · ${P1}`,'common/tasks']]:[]),...(cur>=3&&w&&w.status==='联动执行中'?[['联动执行',`LK-${ymd(t0)}-00${RI(10,99)}`,'linkage/monitor']]:[])],
    kpi:[['已耗时',Math.round((NOW-t0)/60000)+' 分钟'],['当前责任人',cur>=3?P1:'集中预警中心值班台'],['复核人',cur>=5?P2:'—'],['关联对象',(cur>=3?3:cur>=2?2:1)+' 类']]}}

export function dossierPage(el,ctx){const go=q=>{const r=resolve(q);if(!r){toast('未找到该编号，请输入事件主编号 EV-… 或预警编号 YJ-…');return}state.dossier=r.id;draw()};
  const draw=()=>{const r=resolve(state.dossier||MAIN_EV)||resolve(MAIN_EV);const d=build(r);
    const recent=[...EVLOG.slice(0,4).map(e=>({id:e.id,n:e.s.name+' '+e.note,t:e.t})),...WARNS.slice(0,10).map(w=>({id:w.ev,n:w.site.name+' '+w.type,t:w.t,lv:w.lv}))];
    el.innerHTML=head('统一事件档案','一个事件主编号贯穿 信号 → 核实 → 预警 → 任务 / 联动 / 控制 → 应急 → 复盘，各中心看到的是同一份档案',`<div class="dsr"><input id="dq" placeholder="输入 EV- / YJ- / XH- 编号" value="${esc(d.id)}"><button class="btn pri" id="dgo">查询</button></div>`)+
    `<div class="grid" style="grid-template-columns:300px minmax(0,1fr);align-items:start">${card('最近事件',`<div class="dl">${recent.map(x=>`<div class="di ${x.id===d.id?'on':''}" data-id="${x.id}"><span class="num">${x.id}</span><b>${esc(x.n)}</b><span class="muted">${fmtDT(x.t)}</span></div>`).join('')}</div>`)}
    <div><div class="card"><div class="bd" style="padding:18px 20px"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><div class="num" style="color:var(--cyan);font-size:15px">${d.id}</div><h2 style="font-size:22px;margin:4px 0 6px">${esc(d.title)}</h2>
      <div class="row">${tag(['','一级','二级','三级','四级'][d.lv],['','crit','serious','warn','info'][d.lv])}${tag(d.st,d.emg?'crit':'info')}<span class="muted">${esc(d.s.name)}</span></div></div>
      <div class="row"><button class="btn" id="dcp">复制编号</button><button class="btn" id="dex">导出档案</button></div></div>
      <div class="mt">${steps(d.stages,d.cur)}</div><div class="dk mt">${d.kpi.map(([k,v])=>`<div><span>${k}</span><b>${v}</b></div>`).join('')}</div></div></div>
      <div class="grid g2 mt" style="align-items:start">${card('全链路时间线',`<div style="padding:6px 4px">${timeline(d.tl.map(([t,k,x,tn],i)=>({t:fmtT(t),h:`<b>${k}</b>　${esc(x)}`,s:i===d.tl.length-1?'cur':tn==='crit'?'bad':'done'})))}</div>`)}
      ${card('关联对象（同一主编号）',`<div class="ol">${d.objs.map(([k,v,rt])=>`<div class="oi"><span class="ok">${k}</span><span class="ov">${esc(v)}</span><a data-go="${rt}">查看 ›</a></div>`).join('')}</div>
        <div class="info-box" style="margin:12px 16px">编号规则：EV（事件主编号）→ XH 信号 / YJ 预警 / TK 任务 / LK 联动 / CMD 控制指令 / YJSJ 应急事件，子编号均回挂主编号。</div>`)}</div></div></div>`;
    $$('.di',el).forEach(x=>x.onclick=()=>{state.dossier=x.dataset.id;draw()});$$('[data-go]',el).forEach(a=>a.onclick=()=>ctx.go(a.dataset.go));
    $('#dgo',el).onclick=()=>go($('#dq',el).value);$('#dq',el).onkeydown=e=>{if(e.key==='Enter')go(e.target.value)};
    $('#dcp',el).onclick=()=>{navigator.clipboard?.writeText(d.id).catch(()=>{});toast('已复制 '+d.id)};$('#dex',el).onclick=()=>toast('原型演示：将导出包含时间线、关联对象与审计记录的 PDF 档案')};
  draw()}

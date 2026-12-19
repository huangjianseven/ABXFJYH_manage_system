import {$,$$,esc,tag,kpis,mountTable,openDrawer,openModal,closeDrawer,toast,head,prog,kv,timeline,steps,tabs,card,fmtDT,fmtT,pct,ICON,confirmBox,pad} from '../ui.js';
import {SITES,CITIES,COUNTIES,EVENTS,RESOURCES,DRILLS,EPLANS,EMG,EMG_T,state,role,NOW,ago,name,KM,personsOf} from '../store.js';
import {TEAMS,MATPTS,WATERS,STATIONS} from '../data.js';
import {mountGis} from '../gis.js';

const CMD=()=>['cmd','prov'].includes(state.role);
const E0=EVENTS[0];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const km=d=>(d*16.8).toFixed(1);

/* ================= 应急事件 ================= */
function events(el,ctx){
  el.innerHTML=head('应急事件','重大事件由预警升级或一键启动进入应急响应，明确响应级别、指挥关系、参与岗位和启动时间',CMD()?`<button class="btn dan" id="go">一键启动应急响应</button>`:'')+
    kpis([{l:'处置中事件',v:EVENTS.filter(e=>e.st==='处置中').length,u:'起',tone:'crit'},{l:'本年已闭环',v:37,u:'起',tone:'good'},{l:'平均响应启动',v:'3.6',u:'分钟',tone:'info'},{l:'平均处置时长',v:'2.4',u:'小时'}])+`<div class="mt" id="cur"></div><div class="mt" id="tbl"></div>`;
  $('#cur',el).innerHTML=`<div class="card" style="border-color:rgba(229,72,77,.6);background:linear-gradient(90deg,rgba(229,72,77,.12),var(--panel) 60%)"><div class="bd"><div class="row">${tag('二级响应','crit')}<b style="font-size:18px">${esc(E0.title)}</b><span class="sp"></span><button class="btn pri" id="enter">进入指挥调度</button></div>
    <div class="mt">${steps(['事件接报','响应启动','指挥调度','现场处置','事件报送','调查复盘'],3)}</div><div class="grid g4 mt">${[['启动时间',fmtT(E0.t)],['指挥长',E0.cmd],['参与岗位','值班长、运维班、安保队、应急抢修队'],['持续时间',Math.round((NOW-E0.t)/60000)+' 分钟']].map(([k,v])=>`<div><div class="muted" style="font-size:13px">${k}</div><div>${esc(v)}</div></div>`).join('')}</div></div></div>`;
  $('#enter',el).onclick=()=>ctx.go('emergency/command');
  mountTable($('#tbl',el),{rows:EVENTS,onRow:e=>e===E0?ctx.go('emergency/command'):ctx.go('emergency/review'),cols:[{t:'事件编号',r:e=>`<span class="num">${e.id}</span>`},{t:'事件',r:e=>esc(e.title)},{t:'响应级别',r:e=>tag(e.lv,e.lv==='二级响应'?'crit':'warn')},{t:'场所',r:e=>esc(e.s.name)},{t:'指挥',k:'cmd'},{t:'启动时间',r:e=>fmtDT(e.t)},{t:'状态',r:e=>tag(e.st,e.st==='处置中'?'crit':'good')}]});
  if($('#go',el))$('#go',el).onclick=()=>{openModal({title:'一键启动应急响应',body:[['事件来源','<select class="inp" style="flex:1"><option>由预警升级：'+EVENTS[0].id.replace("YJSJ","YJ").replace(/-01$/,"-0001")+'</option><option>人工接报</option></select>'],['响应级别','<select class="inp" style="flex:1"><option>二级响应</option><option>一级响应</option><option>三级响应</option><option>四级响应</option></select>'],['指挥长',`<select class="inp" style="flex:1"><option>${role().user}（${role().unit}）</option></select>`],['参与岗位','<div class="row" style="flex-wrap:wrap;flex:1">'+['值班长','运维班','安保队','应急抢修队','属地消防'].map(x=>`<label class="chip on"><input type="checkbox" checked style="display:none">${x}</label>`).join('')+'</div>']].map(([k,v])=>`<div class="row" style="margin-bottom:12px"><span class="muted" style="width:80px">${k}</span>${v}</div>`).join('')+'<div class="warn-box">启动后将按预案自动通知参与岗位，事件直达省级决策层驾驶舱。</div>',
    foot:'<button class="btn" data-close>取消</button><button class="btn dan" id="ok">启动</button>'});$('#ok').onclick=()=>{closeDrawer();toast('应急响应已启动，参与岗位已通知');ctx.go('emergency/command')}}}

/* ================= 指挥调度（GIS 图上指挥） ================= */
function command(el,ctx){const teams=[...TEAMS].sort((a,b)=>dist(a,EMG)-dist(b,EMG)),mats=[...MATPTS].sort((a,b)=>dist(a,EMG)-dist(b,EMG));let dispatched=new Set([teams[0].name,mats[0].name]);let draw={zone:true,evac:true,water:true,res:true};
  el.innerHTML=head('指挥调度','以 GIS 为底图标绘事件位置、警戒区、疏散路线、水源和处置力量，就近推荐资源并一键派单',`<span class="tag t-crit">二级响应 · 处置中</span>`)+
    `<div class="grid" style="grid-template-columns:minmax(0,1fr) 400px;align-items:start"><div class="card"><div class="hd"><h2>${esc(E0.title)}</h2><div class="ex">${['zone:警戒区','evac:疏散路线','water:消防水源','res:处置力量'].map(x=>{const[k,n]=x.split(':');return`<span class="chip on" data-ly="${k}" style="height:26px">${n}</span>`}).join('')}</div></div><div class="bd" style="padding:8px"><div id="map"></div>
    <div class="legend" style="margin-top:8px"><span><i style="background:#e5484d;border-radius:50%"></i>事发位置</span><span><i style="background:#36c5ff;border-radius:50%"></i>应急队伍</span><span><i style="background:#f8a14b;border-radius:50%"></i>物资库</span><span><i style="background:#2fe0c0;border-radius:50%"></i>消防水源</span><span><i style="background:rgba(229,72,77,.35)"></i>警戒区</span><span><i style="background:#2ee59d;height:3px"></i>疏散 / 调度路线</span></div></div></div>
    <div id="side"></div></div><div class="grid g2 mt"><div id="tl"></div><div id="ext"></div></div>`;
  const g=mountGis($('#map',el),{height:620,city:EMG.ci,county:null,overlay:(sc,u)=>{let s='';if(draw.zone)s+=`<circle cx="${EMG.x}" cy="${EMG.y}" r="${.35}" fill="rgba(229,72,77,.22)" stroke="#e5484d" stroke-width="${2*u}" stroke-dasharray="${6*u} ${4*u}"/><circle cx="${EMG.x}" cy="${EMG.y}" r="${.7}" fill="none" stroke="rgba(241,138,89,.6)" stroke-width="${1.5*u}" stroke-dasharray="${4*u} ${4*u}"/>`;
      if(draw.evac)s+=`<path d="M${EMG.x} ${EMG.y} L${EMG.x+.55} ${EMG.y+.2} L${EMG.x+.9} ${EMG.y+.6}" fill="none" stroke="#2ee59d" stroke-width="${3*u}" stroke-dasharray="${8*u} ${5*u}"><animate attributeName="stroke-dashoffset" from="${26*u}" to="0" dur="1s" repeatCount="indefinite"/></path>`;
      if(draw.res)[...teams.slice(0,2),...mats.slice(0,2)].filter(r=>dispatched.has(r.name)).forEach(r=>{s+=`<path d="M${r.x} ${r.y} Q ${(r.x+EMG.x)/2} ${(r.y+EMG.y)/2-.6} ${EMG.x} ${EMG.y}" fill="none" stroke="${r.name.includes('队')?'#36c5ff':'#f8a14b'}" stroke-width="${2.5*u}" stroke-dasharray="${8*u} ${5*u}"><animate attributeName="stroke-dashoffset" from="${26*u}" to="0" dur="1.2s" repeatCount="indefinite"/></path>`});return s},
    points:sc=>[...(draw.water?WATERS.filter(w=>w.ci===EMG.ci).map(w=>({x:w.x,y:w.y,c:'#2fe0c0',r:5,tip:`<div class="h">${esc(w.name)}</div><div>可用</div>`}))
      :[]),...(draw.res?teams.slice(0,4).map(t=>({x:t.x,y:t.y,c:'#36c5ff',r:7,tip:`<div class="h">${esc(t.name)}</div><div>距事发点 ${km(dist(t,EMG))} km</div>`,label:t.name,always:true})):[]),...(draw.res?mats.slice(0,3).map(t=>({x:t.x,y:t.y,c:'#f8a14b',r:6,tip:`<div class="h">${esc(t.name)}</div><div>距事发点 ${km(dist(t,EMG))} km</div>`,label:t.name,always:true})):[]),
      {x:EMG.x,y:EMG.y,c:'#e5484d',r:9,pulse:true,label:'事发：'+EMG.name,always:true,tip:`<div class="h">${esc(EMG.name)}</div><div>3# 储能舱热失控风险</div>`}],onPoint:()=>{}});
  $$('[data-ly]',el).forEach(c=>c.onclick=()=>{draw[c.dataset.ly]=!draw[c.dataset.ly];c.classList.toggle('on',draw[c.dataset.ly]);g.redraw()});
  function side(){const rec=[...teams.slice(0,4).map(t=>({...t,kind:'应急队伍',cap:'18 人 · 抢修车 3 台',skill:'储能消防、带电作业'})),...mats.slice(0,3).map(t=>({...t,kind:'物资库',cap:'灭火器 120 · 呼吸器 24',skill:'—'}))].map(r=>({...r,d:dist(r,EMG)})).sort((a,b)=>a.d-b.d);
    $('#side',el).innerHTML=card('事件态势',kv([['事发设备','3# 储能舱 2 簇 T-0312'],['当前温度','52.1℃（峰值 68.4℃）'],['警戒范围','核心 50 m · 外围 100 m'],['受影响','3# 舱及相邻 2#、4# 舱'],['现场人员','到场 12 · 在途 6'],['外部救援','属地消防已到场']]).replace('class="kv"','class="kv one"'))+
      `<div class="mt">${card('就近资源推荐',rec.map(r=>`<div style="padding:9px 0;border-bottom:1px solid var(--line)"><div class="row"><span class="dot" style="background:${r.kind==='应急队伍'?'#36c5ff':'#f8a14b'}"></span><b class="sp" style="font-weight:500">${esc(r.name)}</b>${dispatched.has(r.name)?tag('已派单 · 在途','good'):CMD()?`<button class="btn sm pri" data-dp="${esc(r.name)}">派单</button>`:''}</div>
        <div class="muted" style="font-size:13px;margin-top:3px">${r.kind} · ${km(r.d)} km · 约 ${Math.round(r.d*16.8*1.6+6)} 分钟 · ${r.cap}</div></div>`).join(''),'按距离、在线状态与专业技能排序')}</div>`;
    $$('[data-dp]',el).forEach(b=>b.onclick=()=>{dispatched.add(b.dataset.dp);toast(`已向「${b.dataset.dp}」派单，导航路线已下发`);side();g.redraw()})}
  side();
  $('#tl',el).innerHTML=card('处置时间线',timeline([{h:'温度回落至 52.1℃，持续监测',t:fmtDT(new Date(EMG_T.getTime()+18*60000)),s:'cur'},{h:'属地消防救援力量到场',t:fmtDT(new Date(EMG_T.getTime()+9*60000))},{h:'就近推荐调度：应急队伍 2 支、物资 6 类',t:fmtDT(new Date(EMG_T.getTime()+5*60000))},{h:'值班主管升级为应急事件，启动二级响应',t:fmtDT(new Date(EMG_T.getTime()+4*60000))},{h:'自动联动：舱体通风、视频复核、声光告警',t:fmtDT(new Date(EMG_T.getTime()+2*60000))},{h:'储能舱簇级温度异常告警',t:fmtDT(EMG_T),s:'bad'}]));
  $('#ext',el).innerHTML=card('外部救援联动与报送',`${[['属地消防救援站','已到场','good'],['公安 110 联动','已通报','info'],['地方应急管理局','已报送（首报）','info'],['省公司应急办','续报 2 次','info']].map(([a,b,t])=>`<div class="row" style="padding:9px 0;border-bottom:1px solid var(--line)"><span class="sp">${a}</span>${tag(b,t)}</div>`).join('')}
    <div class="row mt"><button class="btn" id="rp">续报</button><button class="btn" id="cv">视频会商</button><span class="sp"></span>${CMD()?'<button class="btn pri" id="end">处置完成</button>':''}</div>`);
  $('#rp',el).onclick=()=>toast('已生成续报材料草稿（大模型辅助）');$('#cv',el).onclick=()=>toast('已发起视频会商（演示）');if($('#end',el))$('#end',el).onclick=()=>confirmBox('处置完成','确认现场处置完成？事件将进入报送与调查复盘环节。','确认',()=>toast('事件进入报送与复盘环节'))}

/* ================= 资源调度 ================= */
function resource(el,ctx){let tb='队伍';
  el.innerHTML=head('资源调度','应急人员与持证台账、应急物资与装备台账，按专业能力、位置和可用状态调度')+kpis([{l:'应急队伍',v:RESOURCES.filter(r=>r.kind==='应急队伍').length,u:'支'},{l:'应急人员',v:RESOURCES.filter(r=>r.kind==='应急队伍').reduce((t,r)=>t+r.cnt,0),u:'人'},{l:'出动中',v:RESOURCES.filter(r=>r.st==='出动中').length,u:'支',tone:'warn'},{l:'物资库',v:RESOURCES.filter(r=>r.kind==='物资库').length,u:'个'},{l:'持证率',v:'97.3',u:'%',tone:'good'}])+`<div class="mt" id="tb"></div><div id="tbl"></div>`;
  const draw=()=>{$('#tb',el).innerHTML=tabs([['队伍','应急队伍与人员'],['物资','应急物资与装备']],tb);$$('#tb [data-tab]',el).forEach(b=>b.onclick=()=>{tb=b.dataset.tab;draw()});
    if(tb==='队伍')mountTable($('#tbl',el),{rows:RESOURCES.filter(r=>r.kind==='应急队伍'),onRow:r=>{const P=personsOf(EMG).concat(personsOf(SITES[3])).slice(0,12);openDrawer({title:esc(r.n),tags:tag(r.st,r.st==='出动中'?'warn':'good'),body:`<div id="pt"></div>`});mountTable($('#pt'),{noPager:true,rows:P,cols:[{t:'姓名',k:'name'},{t:'专业',k:'job'},{t:'证书',k:'cert'},{t:'状态',r:p=>tag(p.qual==='有效'?'可调度':p.qual,p.qual==='有效'?'good':'crit')}]})},
      cols:[{t:'队伍',k:'n'},{t:'州市',r:r=>CITIES[r.ci].name},{t:'人数',align:'r',k:'cnt'},{t:'专业能力',r:()=>'储能消防 · 带电作业 · 高空救援'},{t:'持证率',r:()=>prog(92+Math.random()*8)},{t:'状态',r:r=>tag(r.st,r.st==='出动中'?'warn':'good')}]});
    else mountTable($('#tbl',el),{rows:RESOURCES.filter(r=>r.kind==='物资库'),cols:[{t:'物资库',k:'n'},{t:'州市',r:r=>CITIES[r.ci].name},{t:'物资总量',align:'r',k:'cnt'},{t:'主要装备',r:()=>'灭火器、正压式呼吸器、移动照明、发电车'},{t:'可用率',r:()=>prog(88+Math.random()*12)},{t:'状态',r:r=>tag(r.st,'good')}]})};draw()}

/* ================= 应急预案 ================= */
function plans(el,ctx){
  el.innerHTML=head('应急预案管理','预案编制、合规校验、版本修订、审批与归档',`<button class="btn pri">${ICON.plus}编制预案</button>`)+`<div id="tbl"></div>`;
  mountTable($('#tbl',el),{rows:EPLANS,onRow:p=>openDrawer({title:esc(p.n),tags:tag(p.st,p.st==='有效'?'good':'warn')+tag(p.v,'info'),body:`${steps(['编制','合规校验','评审','审批','发布','归档'],p.st==='有效'?6:p.st==='待审批'?3:1)}<div class="sec mt"><h4>预案信息</h4>${kv([['预案类型',p.t],['当前版本',p.v],['编制单位',p.org],['更新时间',fmtDT(p.upd)]])}</div><div class="sec"><h4>合规校验</h4><div class="note-box">已对照《生产经营单位生产安全事故应急预案编制导则》校验 32 项，通过 31 项；“应急物资清单”需补充储能专用灭火装置型号。</div></div>`}),
    cols:[{t:'预案编号',k:'id'},{t:'预案名称',k:'n'},{t:'类型',k:'t'},{t:'版本',k:'v'},{t:'编制单位',k:'org'},{t:'更新时间',r:p=>fmtT(p.upd)},{t:'状态',r:p=>tag(p.st,p.st==='有效'?'good':'warn')}]})}

/* ================= 应急演练 ================= */
function drills(el,ctx){
  el.innerHTML=head('应急演练计划管理','演练计划、审批、筹备、执行、评估与问题整改',`<button class="btn pri">${ICON.plus}新建演练计划</button>`)+kpis([{l:'本年计划',v:48,u:'场'},{l:'已完成',v:41,u:'场',tone:'good'},{l:'平均评分',v:88.6,u:'分',tone:'info'},{l:'问题整改中',v:6,u:'项',tone:'warn'}])+`<div class="mt" id="tbl"></div>`;
  const sT={计划中:'neutral',待审批:'warn',筹备中:'info',已完成:'good',整改中:'serious'};
  mountTable($('#tbl',el),{rows:DRILLS,cols:[{t:'演练编号',r:d=>`<span class="num">${d.id}</span>`},{t:'演练名称',k:'n'},{t:'场所',r:d=>esc(d.s.name)},{t:'计划时间',r:d=>fmtT(d.plan)},{t:'状态',r:d=>tag(d.st,sT[d.st])},{t:'评估得分',align:'r',r:d=>d.st==='已完成'||d.st==='整改中'?`<b class="num">${d.score}</b>`:'—'}]})}

/* ================= 报送与复盘 ================= */
function review(el,ctx){const ev=EVENTS[1];
  el.innerHTML=head('事件报送、调查与时间线复盘','事件报送、留痕、调查记录，按时间线复盘并形成问题清单与评估')+`<div class="filters"><label class="fld">复盘事件<select>${EVENTS.slice(1).map(e=>`<option>${e.id} · ${esc(e.title)}</option>`).join('')}</select></label></div>
    <div class="grid g2"><div id="tl"></div><div><div id="pb"></div><div class="mt" id="sc"></div></div></div>`;
  const t0=ev.t;const at=m=>fmtDT(new Date(t0.getTime()+m*60000));
  $('#tl',el).innerHTML=card('时间线复盘',timeline([{h:'事件接报：火灾报警主机火警 + 视频烟火识别',t:at(0),s:'bad'},{h:'值班员确认（用时 2 分 10 秒）',t:at(2)},{h:'启动三级响应，派单运维班',t:at(5)},{h:'<span style="color:#fcc95c">门禁疏散联动失败，人工开启（延误 3 分钟）</span>',t:at(6),s:'cur'},{h:'运维班到场，初期火情扑灭',t:at(19)},{h:'事件首报',t:at(25)},{h:'处置完成，恢复送电',t:at(96)},{h:'调查报告提交',t:at(2880)}]));
  $('#pb',el).innerHTML=card('问题清单',[['门禁疏散联动失败','设备离线未及时发现','管控运维','整改中'],['首报超时 5 分钟','报送模板不熟悉','应急办','已完成'],['到场时间偏长','夜间值守人员不足','运维班','整改中']].map(([a,b,c,d])=>`<div style="padding:9px 0;border-bottom:1px solid var(--line)"><div class="row"><b class="sp" style="font-weight:500">${a}</b>${tag(d,d==='已完成'?'good':'warn')}</div><div class="muted" style="font-size:13px">原因：${b} · 责任：${c}</div></div>`).join(''));
  $('#sc',el).innerHTML=card('复盘评估',`<div class="grid g3" style="gap:8px">${[['响应及时性',86],['处置有效性',92],['报送规范性',78]].map(([k,v])=>`<div class="mini-stat"><span class="v num">${v}</span><span class="l">${k}</span></div>`).join('')}</div><div class="note-box mt">总体评估：良好。建议将“联动设备在线巡检”纳入每日交接班检查项，并修订现场处置方案 V2.6。</div>`)}

export default{key:'emergency',label:'应急指挥',note:'重大事件统一指挥、快速调度、闭环追踪；事件进入应急响应后同步直达驾驶舱决策层。',pages:[
  {k:'events',l:'应急事件',render:events,cnt:()=>EVENTS.filter(e=>e.st==='处置中').length},{k:'command',l:'指挥调度',render:command},{k:'resource',l:'资源调度',render:resource},{sep:true},{k:'plans',l:'应急预案管理',render:plans},{k:'drills',l:'应急演练计划',render:drills},{k:'review',l:'报送与复盘',render:review}]};

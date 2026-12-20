// 新增页面：我的关注、人机协同联动、影响评估、外部救援、应急资源、七个专项监管、公共能力（对象/任务/规则/审计/角色）
import {$,$$,esc,tag,kpis,card,head,kv,lineChart,barChart,mountTable,filterBar,bindFilters,openDrawer,openModal,closeDrawer,toast,steps,tabs,timeline,fmtT,fmtDT,prog} from '../ui.js';
import {SITES,CITIES,SIGNALS,WARNS,HAZARDS,PEOPLE,AUTHS,PROPS,MATERIALS,INSP,HOTWORK,PLANS,RUNS,EVENTS,RESOURCES,CMDS,RULES,PUSH,EPLANS,ROLES,EMG,EMG_T,NOW,RI,name,role,state,ago,later,pick,fireHosts} from '../store.js';
import {dossierPage,openDossier,MAIN_EV} from './dossier.js';

const C={b:'#2f8cff',c:'#36c5ff',g:'#16b34a',o:'#f18a59',y:'#fbb315',r:'#e5484d'};
const cn=c=>c.name.replace(/(市|州|自治州)$/,'').slice(0,4);
const days=n=>[...Array(n)].map((_,i)=>{const d=new Date(NOW.getTime()-(n-1-i)*864e5);return(d.getMonth()+1)+'/'+d.getDate()});
const ser=(seed,n,base,amp)=>[...Array(n)].map((_,i)=>Math.max(0,Math.round(base+Math.sin(i*1.3+seed)*amp+((i*7+seed*13)%5)-2)));
const lvTag=lv=>tag(['','一级','二级','三级','四级'][lv],['','crit','serious','warn','info'][lv]);
const P=(k,l,render,extra={})=>({k,l,render,...extra});
const draw2=(el,fns)=>requestAnimationFrame(()=>fns.forEach(([id,f])=>{const n=$(id,el);if(n)f(n)}));

/* ---------- 工作台 · 我的关注 ---------- */
const follow=P('follow','我的关注',(el,ctx)=>{const S=[EMG,...SITES.filter(s=>s!==EMG).slice(3,8)];
  el.innerHTML=head('我的关注','关注的场所、事件和设备集中在一处；状态变化会推送到工作台消息')+`<div class="grid g3">${S.map((s,i)=>{const w=WARNS.filter(x=>x.site===s).length;return card(esc(s.name),`<div style="padding:12px 16px">${kv([['类型',esc(s.type)],['风险等级',tag(['','极高','高','中','低'][Math.min(4,Math.max(1,s.risk))]||'中',s.risk<=1?'crit':s.risk<=2?'serious':'warn')],['在办预警',`<b>${w}</b> 条`],['在线摄像机',`${RI(6,14)} / ${RI(14,16)}`]])}<div class="row mt"><button class="btn sm" data-s="${i}">查看预警</button><button class="btn sm" data-v="${i}">调阅视频</button>${s===EMG?`<button class="btn sm pri" data-d>事件档案</button>`:''}</div></div>`,s===EMG?tag('应急处置中','crit'):'<a class="muted">取消关注</a>')}).join('')}</div>`;
  $$('[data-s]',el).forEach(b=>b.onclick=()=>ctx.go('warn/desk'));$$('[data-v]',el).forEach(b=>b.onclick=()=>ctx.go('monitor/video'));const d=$('[data-d]',el);if(d)d.onclick=()=>openDossier(MAIN_EV)});

/* ---------- 联动编排 · 人机协同联动 ---------- */
const robot=P('robot','人机协同联动',(el,ctx)=>{
  const L=[{id:'LK-0007',p:'储能舱热失控联动',s:EMG,ev:MAIN_EV,acts:[['簇停机（BMS）','自动','完成'],['排风启动','自动','完成'],['声光告警 + 广播','自动','完成'],['气体灭火启动','人工确认','待确认'],['通知 119','人工确认','待确认']]},
    {id:'LK-0012',p:'周界入侵联动',s:SITES[6],ev:WARNS[3].ev,acts:[['视频聚焦预置位','自动','完成'],['抓拍取证','自动','完成'],['现场广播驱离','自动','完成'],['安保人员到场','人工任务','进行中']]},
    {id:'LK-0015',p:'火警安消联动',s:SITES[11],ev:WARNS[5].ev,acts:[['视频复核','自动','完成'],['门禁疏散开启','人工确认','待确认'],['应急广播','自动','完成']]}];
  const draw=()=>{const pend=L.flatMap(l=>l.acts.filter(a=>a[2]==='待确认')).length;
    el.innerHTML=head('人机协同联动','低风险动作自动执行；灭火设施启动、疏散授权、外部报警等高后果动作停在“人工确认”节点，由有权限的人员点确认后继续')+
      kpis([{l:'执行中的联动',v:L.length,u:'个'},{l:'待人工确认节点',v:pend,u:'个',tone:'warn'},{l:'今日自动动作',v:RI(120,180),u:'个',tone:'good'},{l:'人工确认平均用时',v:'48',u:'秒'}])+
      `<div class="mt">${L.map((l,li)=>card(`${l.p} · <span class="num">${l.id}</span>`,`<div style="padding:12px 16px"><div class="muted" style="margin-bottom:10px">${esc(l.s.name)} · 事件 <a class="num" data-ev="${l.ev}">${l.ev}</a></div><div class="flow">${l.acts.map(([n,m,st],ai)=>`<div class="fn2 ${st==='完成'?'ok':st==='待确认'?'wait':'run'}"><b>${n}</b><span>${m}</span>${st==='待确认'?`<button class="btn sm pri" data-c="${li}-${ai}">确认执行</button>`:`<em>${st}</em>`}</div>`).join('<i class="ar">›</i>')}</div></div>`,l.acts.some(a=>a[2]==='待确认')?tag('等待人工确认','warn'):tag('自动执行中','info'),'mt')).join('')}</div>`;
    $$('[data-ev]',el).forEach(a=>a.onclick=()=>openDossier(a.dataset.ev));
    $$('[data-c]',el).forEach(b=>b.onclick=()=>{const[li,ai]=b.dataset.c.split('-').map(Number);const a=L[li].acts[ai];
      openModal({title:`人工确认：${a[0]}`,body:`${kv([['联动',L[li].p],['场所',esc(L[li].s.name)],['动作',`<b>${a[0]}</b>`],['确认人',`${esc(role().user)}（${esc(role().name)}）`]])}<div class="warn-box mt">${/灭火/.test(a[0])?'气体灭火启动前须确认舱内无人员，并已完成声光与广播告警。平台下发至已建控制系统，由其执行并回读。':'该动作将对外部或大范围人员产生影响，请确认事件已核实。'}</div>`,foot:'<button class="btn" data-close>暂不执行</button><button class="btn pri" id="ok">确认执行</button>'});
      $('#ok').onclick=()=>{a[2]='完成';closeDrawer();toast(`已确认：${a[0]}，指令已下发并回读成功`);draw()}})};draw()});

/* ---------- 应急 · 重点财产影响评估 ---------- */
const impact=P('impact','重点财产影响评估',(el)=>{const A=[['3# 储能舱（2.5 MWh）','直接影响',4800,'热失控风险','crit'],['2# 储能舱（相邻 6 m）','高风险',4600,'热蔓延风险','serious'],['4# 储能舱（相邻 6 m）','高风险',4600,'热蔓延风险','serious'],['35 kV 配电室','中风险',1200,'烟气影响','warn'],['主变压器','低风险',3100,'距离 48 m','info'],['二次设备舱','低风险',800,'距离 36 m','info']];
  el.innerHTML=head('重点财产影响评估',`${esc(EMG.name)} · 按距离、热蔓延与烟气扩散估算受影响财产，辅助决定隔离范围与资源投入`,`<button class="btn" id="ev">事件档案</button>`)+
    kpis([{l:'受影响重点财产',v:A.length,u:'项',tone:'serious'},{l:'估算价值',v:'1.91',u:'亿元',tone:'crit'},{l:'建议隔离半径',v:'30',u:'米',tone:'warn'},{l:'影响供电',v:'0',u:'户',tone:'good',s:'储能已解列，未影响用户供电'}])+
    `<div class="grid mt" style="grid-template-columns:minmax(0,1fr) 420px;align-items:start">${card('受影响财产清单',`<div id="it"></div>`)}${card('估算价值构成（万元）',`<div id="ic" style="padding:8px 14px"></div>`)}</div><div class="info-box mt">评估为辅助参考，依据台账资产价值与站内布置图估算（演示数据），以现场指挥判断为准。</div>`;
  $('#ev',el).onclick=()=>openDossier(MAIN_EV);
  mountTable($('#it',el),{rows:A,noPager:true,cols:[{t:'财产',r:a=>esc(a[0])},{t:'影响程度',r:a=>tag(a[1],a[4])},{t:'影响原因',r:a=>a[3]},{t:'账面价值',align:'r',r:a=>`<span class="num">${a[2].toLocaleString()}</span> 万元`},{t:'建议措施',r:a=>a[4]==='crit'?'持续冷却、禁止人员进入':a[4]==='serious'?'喷淋冷却隔离、监测温度':'关闭门窗、监测'}]});
  draw2(el,[['#ic',n=>barChart(n,{x:A.map(a=>a[0].replace(/（.*/,'')),series:[{name:'价值',color:C.o,values:A.map(a=>a[2])}],h:260,horizontal:true,unit:'万元'})]])});

/* ---------- 应急 · 外部救援联动 ---------- */
const external=P('external','外部救援联动',(el)=>{const X=[['119 消防救援','呈贡区消防救援站','已到场',`${fmtT(new Date(EMG_T.getTime()+16*60000))} 到场 · 2 车 12 人`,'good'],['120 医疗急救','呈贡区急救中心','待命','已通报，现场无人员受伤','neutral'],['110 公安','呈贡分局','已到场','负责外围警戒、交通疏导','good'],['政府应急管理局','呈贡区应急局','已报送','首报已发送，续报 30 分钟一次','info'],['储能设备厂家','厂家技术支持','远程支持中','BMS 数据已共享','cyan']];
  el.innerHTML=head('外部救援联动','与 119 / 120 / 110 和政府部门的报警、信息同步、到场引导与交接都在这里记录；对外报警须人工确认后发出')+
    `<div class="grid mt" style="grid-template-columns:minmax(0,1fr) 420px;align-items:start"><div>${card(`${esc(EMG.name)} · 外部力量`,`<div id="xt"></div>`,`<button class="btn sm pri" id="nx">发起对外通报</button>`)}</div>
    <div>${card('已同步给外部救援的信息',`<div style="padding:12px 16px">${kv([['事件',`<span class="num">${MAIN_EV}</span>`],['地点','呈贡储能电站 3# 舱（站内东侧）'],['危险源','磷酸铁锂电池 2.5 MWh，已解列'],['进站路线','东门进入，沿消防通道 120 m'],['现场联系人',`${name()} 138****6627`],['注意事项','禁止直接用水冲击舱门；保持 30 m 隔离']])}</div>`)}
    ${card('交接记录',`<div style="padding:10px 16px">${timeline([{h:'119 指挥员接管舱外灭火指挥，站内人员配合',t:fmtT(new Date(EMG_T.getTime()+18*60000)),s:'cur'},{h:'引导 119 车辆经东门进站',t:fmtT(new Date(EMG_T.getTime()+15*60000))},{h:'值班员拨打 119 并在平台登记',t:fmtT(new Date(EMG_T.getTime()+3*60000))}])}</div>`,'','mt')}</div></div>`;
  mountTable($('#xt',el),{rows:X,noPager:true,cols:[{t:'外部力量',r:x=>`<b>${x[0]}</b>`},{t:'单位',k:1},{t:'状态',r:x=>tag(x[2],x[4])},{t:'说明',r:x=>esc(x[3])}]});
  $('#nx',el).onclick=()=>{openModal({title:'发起对外通报',body:`<div class="radios">${['119 消防救援','120 医疗急救','110 公安','政府应急管理局'].map((r,i)=>`<label><input type="checkbox" ${i===3?'checked':''}> ${r}</label>`).join('')}</div><div class="form mt"><label class="full">通报内容<textarea rows="3">【续报】${esc(EMG.name)} 3# 舱簇温回落至 52 ℃，119 正在舱外冷却，无人员伤亡。</textarea></label></div><div class="warn-box mt">对外通报以人工拨打 / 系统报送为准，平台记录内容与时间。</div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">确认发出</button>'});$('#ok').onclick=()=>{closeDrawer();toast('续报已记录并发出')}}});

/* ---------- 应急 · 应急人员与物资装备 ---------- */
const roster=P('roster','应急人员与物资装备',(el)=>{let tb='team';
  const T={team:RESOURCES.filter(r=>r.kind==='应急队伍').map(r=>({n:r.n,c:CITIES[r.ci],a:r.cnt+' 人',st:r.st,x:pick(['电气抢修','消防初期处置','综合救援'])})),
    exp:[...Array(14)].map((_,i)=>({n:name()+'（专家）',c:CITIES[i%CITIES.length],a:pick(['储能消防','电气火灾','危化品','建筑消防']),st:pick(['可联络','可联络','出差']),x:'138****'+RI(1000,9999)})),
    mat:RESOURCES.filter(r=>r.kind==='物资库').map(r=>({n:r.n,c:CITIES[r.ci],a:r.cnt+' 件',st:r.st,x:'灭火器、正压呼吸器、防火毯、照明'}))};
  const draw=()=>{el.innerHTML=head('应急人员与物资装备','应急队伍、专家、物资装备一张表；应急时按距离推荐，调度在“就近资源推荐调度”完成')+kpis([{l:'应急队伍',v:T.team.length,u:'支'},{l:'待命队伍',v:T.team.filter(t=>t.st==='待命').length,u:'支',tone:'good'},{l:'应急专家',v:T.exp.length,u:'人'},{l:'应急物资库',v:T.mat.length,u:'个'}])+
    `<div class="mt">${tabs([['team','应急队伍'],['exp','应急专家'],['mat','物资装备库']],tb)}</div><div id="rt"></div>`;
    $$('[data-tab]',el).forEach(b=>b.onclick=()=>{tb=b.dataset.tab;draw()});
    mountTable($('#rt',el),{rows:T[tb],pageSize:10,cols:[{t:'名称',r:x=>`<b>${esc(x.n)}</b>`},{t:'所属州市',r:x=>esc(x.c.name)},{t:tb==='exp'?'专业':'规模',k:'a'},{t:'状态',r:x=>tag(x.st,/待命|可/.test(x.st)?'good':'warn')},{t:tb==='exp'?'联系方式':tb==='team'?'专长':'主要物资',k:'x'}]})};draw()});

/* ---------- 监管考核 · 专项监管（统一结构：指标 → 州市对比 → 趋势 → 异常清单） ---------- */
function sup({k,l,desc,K,bar,trend,rows,cols,go}){return P(k,l,(el,ctx)=>{
  el.innerHTML=head(l,desc)+kpis(K)+`<div class="grid g3 mt">${card(bar.t,`<div id="sb" style="padding:6px 14px 12px"></div>`,'','span2')}${card(trend.t,`<div id="st" style="padding:6px 14px 12px"></div>`)}</div>`+
    `<div class="mt">${card('异常清单（点击进入处置页面）',`<div id="sl"></div>`,go?`<a data-go="${go}">去处理 ›</a>`:'')}</div>`;
  $$('[data-go]',el).forEach(a=>a.onclick=()=>ctx.go(a.dataset.go));
  draw2(el,[['#sb',n=>barChart(n,{x:CITIES.map(cn),series:bar.s,h:230,unit:bar.u||'',stacked:!!bar.stacked})],['#st',n=>lineChart(n,{x:days(14),series:trend.s,h:230,unit:trend.u||'',area:true})]]);
  mountTable($('#sl',el),{rows,cols,pageSize:8,onRow:go?()=>ctx.go(go):null})})}
const cv=(seed,b,a)=>CITIES.map((_,i)=>Math.max(0,Math.round(b+Math.sin(i*1.7+seed)*a)));
const cityOf=s=>CITIES[s.ci]?CITIES[s.ci].name:'—';
const supPerson=sup({k:'sup-person',l:'人员履职与持证监管',desc:'持证有效性、到岗履职、临时人员离场核验三件事；数据来自集中管控运维中心',
  K:[{l:'持证有效率',v:'97.6',u:'%',tone:'good'},{l:'证书 30 天内到期',v:PEOPLE.filter(p=>p.qual!=='有效').length,u:'人',tone:'warn'},{l:'到岗率',v:'98.9',u:'%'},{l:'临时人员未离场核验',v:AUTHS.filter(a=>a.kind==='临时人员'&&!a.outT).length,u:'人',tone:'serious'}],
  bar:{t:'各州市持证异常人数',s:[{name:'证书过期',color:C.r,values:cv(1,3,2)},{name:'资质不符',color:C.y,values:cv(2,2,2)}]},trend:{t:'到岗率（%）',s:[{name:'到岗率',color:C.g,values:ser(3,14,97,1.5)}]},
  rows:PEOPLE.filter(p=>p.qual!=='有效'||p.guard==='缺失').slice(0,30),go:'ops/people',cols:[{t:'姓名',k:'name'},{t:'岗位',k:'job'},{t:'场所',r:p=>esc(p.s.name)},{t:'证书',k:'cert'},{t:'问题',r:p=>p.qual!=='有效'?tag(p.qual,'crit'):tag('防护缺失','warn')},{t:'州市',r:p=>cityOf(p.s)}]});
const supAsset=sup({k:'sup-asset',l:'财产账实一致性监管',desc:'台账与现场核查是否一致、重点财产是否定期核查',
  K:[{l:'重点财产',v:PROPS.reduce((t,p)=>t+p.key,0),u:'项'},{l:'账实一致率',v:'98.4',u:'%',tone:'good'},{l:'超期未核查',v:PROPS.filter(p=>(NOW-p.check)/864e5>20).length,u:'处',tone:'warn'},{l:'异常财产',v:PROPS.reduce((t,p)=>t+p.abn,0),u:'项',tone:'serious'}],
  bar:{t:'各州市账实不一致项',s:[{name:'不一致',color:C.o,values:cv(4,4,3)}]},trend:{t:'核查完成数',s:[{name:'核查',color:C.b,values:ser(5,14,22,6)}]},
  rows:PROPS.filter(p=>p.abn>0).slice(0,30),go:'ops/prop',cols:[{t:'资产编码',r:p=>`<span class="num">${p.code}</span>`},{t:'场所',r:p=>esc(p.s.name)},{t:'重点财产',k:'key'},{t:'异常',r:p=>tag(p.abn+' 项','warn')},{t:'责任人',k:'owner'},{t:'上次核查',r:p=>fmtDT(p.check)}]});
const supMat=sup({k:'sup-mat',l:'物资库存监管',desc:'应急与消防物资是否充足、是否在有效期内、调拨是否闭环',
  K:[{l:'物资总量',v:MATERIALS.reduce((t,m)=>t+m.tot,0).toLocaleString(),u:'件'},{l:'临期待换',v:MATERIALS.reduce((t,m)=>t+(m['临期待换']||0),0),u:'件',tone:'warn'},{l:'缺损',v:MATERIALS.reduce((t,m)=>t+(m['缺损']||0),0),u:'件',tone:'serious'},{l:'调拨中',v:MATERIALS.reduce((t,m)=>t+(m['调拨中']||0),0),u:'件',tone:'info'}],
  bar:{t:'各州市临期 / 缺损物资',stacked:true,s:[{name:'临期待换',color:C.y,values:cv(6,12,6)},{name:'缺损',color:C.r,values:cv(7,5,3)}]},trend:{t:'可用率（%）',s:[{name:'可用率',color:C.g,values:ser(8,14,95,2)}]},
  rows:MATERIALS.filter(m=>(m['临期待换']||0)+(m['缺损']||0)>3).slice(0,30),go:'ops/material',cols:[{t:'物资编码',r:m=>`<span class="num">${m.code}</span>`},{t:'类别',k:'c'},{t:'存放',k:'place'},{t:'总数',k:'tot'},{t:'临期待换',r:m=>m['临期待换']||0},{t:'缺损',r:m=>m['缺损']||0}]});
const supDuty=sup({k:'sup-duty',l:'值班值守监管',desc:'坐席在岗、交接班及时、异常核实时效；数据来自值班坐席台和值班值守管理',
  K:[{l:'坐席在岗率',v:'99.1',u:'%',tone:'good'},{l:'交接班及时率',v:'96.8',u:'%'},{l:'平均核实时长',v:'2.4',u:'分钟',tone:'good'},{l:'核实超时（>5 分钟）',v:RI(3,9),u:'次',tone:'warn'}],
  bar:{t:'各州市核实超时次数',s:[{name:'超时',color:C.o,values:cv(9,2,2)}]},trend:{t:'平均核实时长（分钟）',s:[{name:'核实时长',color:C.c,values:ser(10,14,3,1)}]},
  rows:[...Array(12)].map((_,i)=>({d:fmtDT(ago(RI(60,9000))),c:CITIES[i%CITIES.length].name,seat:'坐席 0'+RI(1,6),who:name(),p:pick(['交接班延迟 18 分钟','核实超时 7 分钟','离席 12 分钟未报备','交接记录不完整'])})),go:'ops/duty',
  cols:[{t:'时间',k:'d'},{t:'州市',k:'c'},{t:'坐席',k:'seat'},{t:'值班员',k:'who'},{t:'问题',r:x=>tag(x.p,'warn')}]});
const supHazard=sup({k:'sup-hazard',l:'隐患整改闭环监管',desc:'隐患按期整改、复核销号；超期隐患逐条督办',
  K:[{l:'在册隐患',v:HAZARDS.length,u:'条'},{l:'超期未改',v:HAZARDS.filter(h=>h.st==='超期未改').length,u:'条',tone:'crit'},{l:'待复核',v:HAZARDS.filter(h=>h.st==='待复核').length,u:'条',tone:'warn'},{l:'按期整改率',v:'91.3',u:'%'}],
  bar:{t:'各州市超期隐患',s:[{name:'超期',color:C.r,values:cv(11,2,2)},{name:'整改中',color:C.b,values:cv(12,4,2)}]},trend:{t:'销号数',s:[{name:'销号',color:C.g,values:ser(13,14,5,2)}]},
  rows:HAZARDS,go:'warn/hazard',cols:[{t:'编号',r:h=>`<span class="num">${h.id}</span>`},{t:'场所',r:h=>esc(h.site.name)},{t:'隐患',k:'type'},{t:'等级',r:h=>lvTag(h.lv)},{t:'整改进度',r:h=>prog(h.prog)},{t:'状态',r:h=>tag(h.st,h.st==='超期未改'?'crit':h.st==='待复核'?'warn':'info')}]});
const supEvent=sup({k:'sup-event',l:'事件处置闭环监管',desc:'每个事件主编号从信号到关闭的时效：核实、派单、到场、处置、复核各环节',
  K:[{l:'本月事件',v:WARNS.length*9,u:'个'},{l:'按时闭环率',v:'93.7',u:'%',tone:'good'},{l:'超时未关闭',v:RI(4,9),u:'个',tone:'warn'},{l:'关闭未复核（抽查）',v:RI(1,4),u:'个',tone:'serious'}],
  bar:{t:'各州市环节平均用时（分钟）',stacked:true,s:[{name:'核实',color:C.c,values:cv(14,3,1)},{name:'派单',color:C.b,values:cv(15,4,2)},{name:'到场',color:C.o,values:cv(16,18,6)}]},trend:{t:'超时事件数',s:[{name:'超时',color:C.r,values:ser(17,14,3,2)}]},
  rows:WARNS.slice(0,20),cols:[{t:'事件主编号',r:w=>`<a class="num" data-ev="${w.ev}">${w.ev}</a>`},{t:'场所',r:w=>esc(w.site.name)},{t:'事件',k:'type'},{t:'等级',r:w=>lvTag(w.lv)},{t:'当前状态',k:'status'},{t:'已耗时',r:w=>Math.round((NOW-w.t)/60000)+' 分钟'}]});
const _se=supEvent.render;supEvent.render=(el,ctx)=>{_se(el,ctx);el.addEventListener('click',e=>{const a=e.target.closest('[data-ev]');if(a)openDossier(a.dataset.ev)})};
const supHealth=sup({k:'sup-health',l:'设施设备运行履历与健康',desc:'设备在线率、故障与误报频次、检修履历；同一设备 7 天误报 ≥ 3 次自动生成检修建议',
  K:[{l:'设备在线率',v:'98.2',u:'%',tone:'good'},{l:'故障设备',v:fireHosts().reduce((t,h)=>t+h.fault,0),u:'台',tone:'warn'},{l:'高频误报设备',v:RI(8,16),u:'台',tone:'serious'},{l:'检修建议待处理',v:RI(5,12),u:'条',tone:'info'}],
  bar:{t:'各州市设备在线率（%）',s:[{name:'在线率',color:C.b,values:cv(18,97,2)}]},trend:{t:'误报次数',s:[{name:'误报',color:C.o,values:ser(19,14,9,4)}]},
  rows:SIGNALS.slice(0,24).map(s=>({s,dev:s.sys+'设备',n:RI(1,6),last:s.time})),cols:[{t:'设备',r:x=>esc(x.s.site.name+' '+x.dev)},{t:'最近信号',r:x=>esc(x.s.txt)},{t:'7 天误报',r:x=>x.n>=3?tag(x.n+' 次','serious'):x.n+' 次'},{t:'建议',r:x=>x.n>=3?'生成检修工单':'持续观察'},{t:'最近时间',r:x=>fmtDT(x.last)}]});

/* ---------- 公共能力 ---------- */
const objects=P('objects','统一对象目录',(el)=>{let tb='site';
  const D={site:{cols:[['编码','ST-'],['名称'],['类型'],['州市'],['风险']],rows:SITES.slice(0,60).map(s=>[`ST-${String(10000+s.id)}`,s.name,s.type,cityOf(s),['','极高','高','中','低'][Math.min(4,Math.max(1,s.risk))]||'中'])},
    person:{cols:[['编码'],['姓名'],['岗位'],['场所'],['类型']],rows:PEOPLE.slice(0,60).map(p=>[`P-${p.id.slice(2)}`,p.name,p.job,p.s.name,p.type])},
    dev:{cols:[['编码'],['设备'],['场所'],['系统'],['接入方式']],rows:fireHosts().map((h,i)=>[`D-${String(530000+i*7)}`,h.host,h.s.name,'火灾报警',pick(['已建平台接口','物联网关','视频平台'])])},
    area:{cols:[['编码'],['区域'],['场所'],['重点部位'],['摄像机']],rows:SITES.slice(0,30).flatMap((s,i)=>['主控楼','储能舱区','主变区'].map((a,j)=>[`A-${String(10000+s.id)}-${j+1}`,a,s.name,j===1?'是':'否',RI(2,6)]))},
    mat:{cols:[['编码'],['类别'],['存放'],['总数'],['责任人']],rows:MATERIALS.slice(0,60).map(m=>[m.code.replace('WZ','M'),m.c,m.place,m.tot,m.owner])}};
  const draw=()=>{el.innerHTML=head('统一对象目录','组织、站点、人员、设备、区域、物资统一编码；各中心引用同一对象，避免一物多码')+`<div class="info-box">编码规则：ORG 组织 / ST 站点 / P 人员 / D 设备 / A 区域 / M 物资。对象主数据来自已建系统同步，本平台只补充安消属性（演示数据）。</div>`+
    `<div class="mt">${tabs([['site','站点',SITES.length],['person','人员',PEOPLE.length],['dev','设备',fireHosts().length],['area','区域'],['mat','物资',MATERIALS.length]],tb)}</div><div id="ot"></div>`;
    $$('[data-tab]',el).forEach(b=>b.onclick=()=>{tb=b.dataset.tab;draw()});const d=D[tb];
    mountTable($('#ot',el),{rows:d.rows,pageSize:12,cols:d.cols.map(([t],i)=>({t,r:r=>i===0?`<span class="num">${esc(r[0])}</span>`:esc(String(r[i]))}))})};draw()});

const TK=(()=>{const src=[['集中预警中心','预警处置'],['集中预警中心','隐患整改'],['集中管控运维中心','巡检'],['集中管控运维中心','动火作业'],['集中监控中心','现场核实'],['应急指挥调度中心','应急任务'],['监管考核中心','督办']];
  return[...Array(48)].map((_,i)=>{const[c,k]=src[i%src.length];const s=i===5?EMG:pick(SITES);const st=pick(['待接收','处理中','处理中','待复核','已完成','超时']);return{id:`TK-${NOW.getFullYear()}${String(NOW.getMonth()+1).padStart(2,'0')}${String(NOW.getDate()).padStart(2,'0')}-${String(300+i).padStart(4,'0')}`,c,k,s,who:name(),st,due:later(RI(-120,600)),ev:WARNS[i%WARNS.length].ev}})})();
const tasks=P('tasks','统一任务中心',(el,ctx)=>{let f={};
  el.innerHTML=head('统一任务中心','各中心产生的任务统一编号、统一状态、统一督办；同一事件的任务挂在一个事件主编号下，不再各管一摊')+
    kpis([{l:'在办任务',v:TK.filter(t=>t.st!=='已完成').length,u:'项'},{l:'待接收',v:TK.filter(t=>t.st==='待接收').length,u:'项',tone:'warn'},{l:'超时',v:TK.filter(t=>t.st==='超时').length,u:'项',tone:'crit'},{l:'待复核',v:TK.filter(t=>t.st==='待复核').length,u:'项',tone:'info'}])+`<div class="mt"></div>`+
    filterBar([{k:'q',type:'text',ph:'任务编号、场所、处理人'},{k:'c',l:'来源中心',opts:[...new Set(TK.map(t=>t.c))]},{k:'s',l:'状态',opts:['待接收','处理中','待复核','已完成','超时']}])+`<div id="tt"></div>`;
  const stT={待接收:'warn',处理中:'info',待复核:'cyan',已完成:'good',超时:'crit'};
  const T=mountTable($('#tt',el),{rows:TK,pageSize:12,onRow:t=>openDrawer({title:`任务 ${t.id}`,tags:tag(t.st,stT[t.st]),sub:`${t.c} · ${t.k}`,body:`${steps(['派发','接收','处理','复核','完成'],{待接收:1,处理中:2,超时:2,待复核:3,已完成:5}[t.st])}<div class="sec mt"><h4>任务信息</h4>${kv([['场所',esc(t.s.name)],['类型',t.k],['处理人',t.who],['时限',fmtDT(t.due)],['事件主编号',`<a class="num" id="tev">${t.ev}</a>`]])}</div>`,foot:'<button class="btn" data-close>关闭</button><button class="btn pri" id="tdb">督办</button>'}),
    cols:[{t:'任务编号',r:t=>`<span class="num">${t.id}</span>`},{t:'来源中心',k:'c'},{t:'类型',k:'k'},{t:'场所',r:t=>esc(t.s.name)},{t:'处理人',k:'who'},{t:'时限',r:t=>fmtDT(t.due)},{t:'状态',r:t=>tag(t.st,stT[t.st])},{t:'事件主编号',r:t=>`<span class="num muted">${t.ev}</span>`}]});
  document.addEventListener('click',function h(e){if(!el.isConnected){document.removeEventListener('click',h);return}if(e.target.id==='tev'){closeDrawer();openDossier(e.target.textContent)}if(e.target.id==='tdb'){closeDrawer();toast('已督办，处理人将收到 PC + 移动提醒')}});
  bindFilters(el,v=>{f=v;T.set(TK.filter(t=>(!f.c||t.c===f.c)&&(!f.s||t.st===f.s)&&(!f.q||(t.id+t.s.name+t.who).includes(f.q))))})});

const rulesDir=P('rules','规则与预案目录',(el,ctx)=>{let tb='rule';
  const R={rule:{rows:RULES,cols:[{t:'规则',r:r=>`<b>${esc(r[0])}</b>`},{t:'数据来源',k:1},{t:'触发条件',k:2},{t:'默认等级',r:r=>tag(r[3],r[3]==='一级'?'crit':r[3]==='二级'?'serious':'warn')},{t:'状态',r:r=>r[4]?tag('启用','good'):tag('停用','neutral')},{t:'维护中心',r:()=>'集中预警中心'}],go:'warn/rules'},
    plan:{rows:PLANS,cols:[{t:'联动预案',r:p=>`<b>${esc(p[0])}</b>`},{t:'触发',k:1},{t:'动作',r:p=>p[2].join(' → ')},{t:'专业',k:3},{t:'维护中心',r:()=>'联动编排中心'}],go:'linkage/plans'},
    eplan:{rows:EPLANS,cols:[{t:'应急预案',r:p=>`<b>${esc(p[0])}</b>`},{t:'类别',k:1},{t:'版本',k:2},{t:'状态',r:p=>tag(p[3],p[3]==='有效'?'good':'warn')},{t:'维护中心',r:()=>'应急指挥调度中心'}],go:'emergency/plans'}};
  const draw=()=>{el.innerHTML=head('规则与预案目录','预警规则、联动预案、应急预案的总目录与版本；具体编辑在各自中心完成，这里统一查看引用关系与版本')+`<div>${tabs([['rule','预警规则',RULES.length],['plan','联动预案',PLANS.length],['eplan','应急预案',EPLANS.length]],tb)}</div><div id="rt"></div><div class="row mt"><button class="btn" id="rg">到所属中心编辑 ›</button></div>`;
    $$('[data-tab]',el).forEach(b=>b.onclick=()=>{tb=b.dataset.tab;draw()});mountTable($('#rt',el),{rows:R[tb].rows,cols:R[tb].cols,noPager:true});$('#rg',el).onclick=()=>ctx.go(R[tb].go)};draw()});

const audit=P('audit','消息与审计日志',(el)=>{let tb='op';
  const OP=[...Array(40)].map((_,i)=>({t:ago(RI(1,2000)),who:name(),r:pick(['值班员','值班主管','管理员','应急指挥']),a:pick(['登记事件','标记误报','预警定级','派单','关闭预警','复核通过','消防主机复位','屏蔽点位','撤防','启动应急','导出档案','修改规则']),o:pick(WARNS).ev,ip:'10.53.'+RI(1,254)+'.'+RI(1,254)})).sort((a,b)=>b.t-a.t);
  const draw=()=>{el.innerHTML=head('消息与审计日志','所有消息推送的送达 / 阅读，以及所有关键操作（谁、何时、对哪个对象、做了什么）留痕可查，日志不可删改')+`<div>${tabs([['op','操作审计',OP.length],['msg','消息推送',PUSH.length]],tb)}</div>`+filterBar([{k:'q',type:'text',ph:'人员、对象编号、操作'}])+`<div id="at"></div>`;
    $$('[data-tab]',el).forEach(b=>b.onclick=()=>{tb=b.dataset.tab;draw()});
    const T=tb==='op'?mountTable($('#at',el),{rows:OP,pageSize:12,cols:[{t:'时间',r:x=>fmtDT(x.t)},{t:'操作人',k:'who'},{t:'角色',k:'r'},{t:'操作',r:x=>/复位|屏蔽|撤防|关闭|启动/.test(x.a)?tag(x.a,'warn'):x.a},{t:'对象',r:x=>`<span class="num">${x.o}</span>`},{t:'终端',r:x=>`<span class="num muted">${x.ip}</span>`}]}):
      mountTable($('#at',el),{rows:PUSH,pageSize:12,cols:[{t:'预警',r:p=>`<span class="num">${p.w.id}</span>`},{t:'场所',r:p=>esc(p.w.site.name)},{t:'渠道',k:'ch'},{t:'接收人',r:p=>esc(p.to||p.who||'—')},{t:'状态',r:p=>tag(p.st,p.st==='已读'?'good':p.st==='未读超时'?'warn':p.st==='发送失败'?'crit':'info')}]});
    bindFilters(el,v=>{const q=v.q||'';T.set((tb==='op'?OP:PUSH).filter(x=>!q||JSON.stringify(tb==='op'?x:{a:x.w.id,b:x.w.site.name,c:x.ch}).includes(q)))})};draw()});

const roles=P('roles','角色与权限',(el)=>{const F=['查看驾驶舱','坐席核实与登记','预警定级与派单','预警关闭复核','设备远程控制（低/中风险）','高风险控制复核','联动预案编辑','人工确认联动节点','一键启动应急','监管考核评分','规则配置'];
  const M={prov:[1,0,1,1,0,1,1,0,1,1,1],city:[1,0,1,1,1,1,1,1,1,1,0],base:[1,1,1,0,1,0,0,1,0,0,0],field:[0,1,0,0,1,0,0,1,0,0,0],pro:[1,0,1,1,0,1,1,0,0,1,1],cmd:[1,0,0,0,0,0,0,1,1,0,0]};
  el.innerHTML=head('角色与权限','按角色授予功能权限，按组织授予数据范围；高风险操作要求“操作人 + 复核人”不能是同一人')+card('功能权限矩阵',`<div class="tw"><table class="tbl mx"><thead><tr><th>功能</th>${ROLES.map(r=>`<th>${esc(r.name)}</th>`).join('')}</tr></thead><tbody>${F.map((f,i)=>`<tr><td>${f}</td>${ROLES.map(r=>`<td class="c">${M[r.id][i]?'<b class="yes">✓</b>':'<span class="no">—</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`)+
    `<div class="mt">${card('数据范围',`<div style="padding:12px 16px">${kv(ROLES.map(r=>[r.name,`${esc(r.unit)} · ${r.id==='prov'||r.id==='pro'||r.id==='cmd'?'全省':r.id==='city'?'本州市':r.id==='base'?'本供电所辖区':'本班组场所'}`]))}</div>`)}</div>`});

export default{follow,seatCnt:()=>SIGNALS.filter(s=>s.st==='待核实').length,robot,impact,external,roster,supPerson,supAsset,supMat,supDuty,supHazard,supEvent,supHealth,
  dossierPage:P('dossier','统一事件档案',dossierPage),objects,tasks,rulesDir,audit,roles};

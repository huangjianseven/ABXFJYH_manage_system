import {$,$$,esc,tag,kpis,filterBar,bindFilters,mountTable,openDrawer,openModal,closeDrawer,toast,head,prog,kv,timeline,steps,tabs,card,fmtDT,fmtT,fmtD,pct,ICON,lineChart,barChart,pad} from '../ui.js';
import {SITES,INSP,HOTWORK,SHIFTS,state,role,mySites,NOW,ago,later,name,mulberry32,KM,CG,EMG} from '../store.js';

const canApprove=()=>['base','city','pro'].includes(state.role);
const stT={执行中:'info',待执行:'neutral',已完成:'good',异常中止:'crit',待审核:'warn',审核通过:'cyan',作业中:'info',停工整改:'crit',待验收:'warn'};

/* ================= 智能巡检任务 ================= */
function task(el,ctx){let kind='',f={};
  const robots=[['巡检机器狗',6,5],['巡检无人机',4,3],['人工巡检组',38,35]];
  el.innerHTML=head('智能巡检任务管理','统一管理人工巡检、巡视机器狗、巡检无人机的任务计划、点位、航线、预置位、移动打卡、异常识别上报',`<button class="btn pri" id="nw">${ICON.plus}新建巡检计划</button>`)+
    kpis([{l:'今日巡检任务',v:INSP.length,u:'项'},{l:'执行中',v:INSP.filter(t=>t.st==='执行中').length,u:'项',tone:'info'},{l:'已完成',v:INSP.filter(t=>t.st==='已完成').length,u:'项',tone:'good'},{l:'异常上报',v:INSP.reduce((t,x)=>t+x.abn,0),u:'条',tone:'warn',s:'已自动推送集中预警中心'},
      ...robots.map(([n,a,b])=>({l:n+'在线',v:`${b}/${a}`,u:''}))])+`<div class="mt" id="tb"></div>${filterBar([{k:'q',type:'text',ph:'任务名称、场所、执行者'},{k:'s',l:'状态',opts:['待执行','执行中','已完成','异常中止']},{k:'r',l:'路线',opts:['储能舱区环线','主变区环线','周界全线','全站综合']}])}<div id="tbl"></div>`;
  const drawTb=()=>{$('#tb',el).innerHTML=tabs([['','全部',INSP.length],...['人工巡检','机器狗','无人机'].map(k=>[k,k,INSP.filter(t=>t.kind===k).length])],kind);$$('#tb [data-tab]',el).forEach(b=>b.onclick=()=>{kind=b.dataset.tab;drawTb();apply()})};
  const T=mountTable($('#tbl',el),{rows:[],onRow:t=>detail(t),cols:[{t:'任务',r:t=>`<div>${esc(t.name)}</div><div class="muted num" style="font-size:13px">${t.id}</div>`},{t:'方式',r:t=>tag(t.kind,t.kind==='人工巡检'?'neutral':t.kind==='机器狗'?'cyan':'info')},{t:'执行者',k:'exec'},{t:'路线',k:'route'},
    {t:'打卡进度',w:170,r:t=>prog(pct(t.done,t.total))},{t:'异常',align:'r',r:t=>t.abn?`<b style="color:#fcc95c" class="num">${t.abn}</b>`:'<span class="muted">0</span>'},{t:'计划时间',r:t=>fmtT(t.plan)},{t:'状态',r:t=>tag(t.st,stT[t.st])}]});
  function apply(){T.set(INSP.filter(t=>(!kind||t.kind===kind)&&(!f.s||t.st===f.s)&&(!f.r||t.route===f.r)&&(!f.q||(t.name+t.exec).includes(f.q))))}
  drawTb();bindFilters(el,v=>{f=v;apply()});
  $('#nw',el).onclick=()=>{openModal({title:'新建巡检计划',body:`${[['场所',`<select class="inp" style="flex:1">${mySites().slice(0,12).map(s=>`<option>${esc(s.name)}</option>`)}</select>`],['巡检方式','<select class="inp" style="flex:1"><option>人工巡检</option><option>机器狗</option><option>无人机</option></select>'],['路线 / 航线','<select class="inp" style="flex:1"><option>储能舱区环线</option><option>主变区环线</option><option>周界全线</option></select>'],['周期','<select class="inp" style="flex:1"><option>每日 09:00</option><option>每日 21:00</option><option>每周一</option></select>']].map(([k,v])=>`<div class="row" style="margin-bottom:10px"><span class="muted" style="width:90px">${k}</span>${v}</div>`).join('')}`,
    foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">保存计划</button>'});$('#ok').onclick=()=>{closeDrawer();toast('巡检计划已保存，将按周期自动生成任务')}};
  function detail(t){const r=mulberry32(t.total*13);const pts=[...Array(t.total)].map((_,i)=>({n:`${t.route.slice(0,2)}-${pad(i+1)}`,done:i<t.done,abn:i<t.done&&i%Math.max(3,Math.floor(t.total/Math.max(1,t.abn)))===2&&t.abn>0,x:60+Math.cos(i/t.total*6.28)*200+r()*20,y:150+Math.sin(i/t.total*6.28)*100+r()*10}));
    openDrawer({title:esc(t.name),tags:tag(t.st,stT[t.st])+tag(t.kind,'cyan'),sub:`<span class="num">${t.id}</span>`,width:760,body:`<div class="sec"><h4>${t.kind==='无人机'?'航线':'路线'}与点位</h4><svg viewBox="-170 30 460 250" style="width:100%;background:#0a172a;border-radius:6px">
      <polyline points="${pts.map(p=>p.x+','+p.y).join(' ')} ${pts[0].x},${pts[0].y}" fill="none" stroke="#284a78" stroke-width="2" stroke-dasharray="5 4"/>
      <polyline points="${pts.filter(p=>p.done).map(p=>p.x+','+p.y).join(' ')}" fill="none" stroke="#36c5ff" stroke-width="2.5"/>
      ${pts.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="${p.abn?6:4}" fill="${p.abn?'#fbb315':p.done?'#36c5ff':'#1b3253'}" stroke="#0a172a" stroke-width="1.5" data-tip="${p.n}|${p.abn?'发现异常':p.done?'已打卡':'未到达'}"/>`).join('')}
      ${t.st==='执行中'?`<circle cx="${pts[t.done].x}" cy="${pts[t.done].y}" r="9" fill="none" stroke="#5fe3ff" stroke-width="2"><animate attributeName="r" from="6" to="16" dur="1.4s" repeatCount="indefinite"/><animate attributeName="opacity" from="1" to="0" dur="1.4s" repeatCount="indefinite"/></circle>`:''}</svg>
      <div class="legend" style="margin-top:6px"><span><i style="background:#36c5ff"></i>已打卡</span><span><i style="background:#fbb315"></i>发现异常</span><span><i style="background:#1b3253"></i>未到达</span></div></div>
      <div class="sec"><h4>任务信息</h4>${kv([['场所',esc(t.s.name)],['执行者',esc(t.exec)],['计划时间',fmtDT(t.plan)],['点位',`${t.done}/${t.total}`],['识别能力',t.kind==='人工巡检'?'移动打卡 · 拍照上报':'红外测温 · 烟雾 · 表计读数 · 异响'],['异常上报',t.abn+' 条']])}</div>
      ${t.abn?`<div class="sec"><h4>异常识别上报</h4>${[...Array(t.abn)].map((_,i)=>`<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)">${tag(['红外测温偏高','表计读数异常','地面油渍','门未关闭'][i%4],'warn')}<span class="sp">点位 ${pts.filter(p=>p.abn)[i]?.n||'—'}</span><span class="muted" style="font-size:13px">已推送集中预警中心</span></div>`).join('')}</div>`:''}`,
      foot:`<span class="sp"></span>${t.kind!=='人工巡检'&&t.st==='执行中'?'<button class="btn" id="tk">人工接管</button><button class="btn" id="vv">实时画面</button>':''}<button class="btn pri" id="rp">巡检报告</button>`});
    if($('#tk'))$('#tk').onclick=()=>toast('已申请人工接管，等待设备回执');if($('#vv'))$('#vv').onclick=()=>ctx.go('monitor/video');$('#rp').onclick=()=>toast('已生成巡检报告（演示）')}}

/* ================= 动火作业 ================= */
function hot(el,ctx){let st='';const ST=['待审核','审核通过','作业中','停工整改','待验收','已完成'];
  el.innerHTML=head('动火作业全过程管理','复用动火作业审批流程，承接动火申请、审核、现场监督记录、隐患停工处置和完工验收，关联现场人员、作业部位和应急物资',`<button class="btn pri" id="ap">${ICON.plus}动火申请</button>`)+
    kpis(ST.map(s=>({l:s,v:HOTWORK.filter(h=>h.st===s).length,u:'张',tone:s==='停工整改'?'crit':s==='作业中'?'info':s==='待审核'?'warn':''})))+`<div class="mt" id="tb"></div><div id="tbl"></div>`;
  const drawTb=()=>{$('#tb',el).innerHTML=tabs([['','全部',HOTWORK.length],...ST.map(s=>[s,s,HOTWORK.filter(h=>h.st===s).length])],st);$$('#tb [data-tab]',el).forEach(b=>b.onclick=()=>{st=b.dataset.tab;drawTb();T.set(HOTWORK.filter(h=>!st||h.st===st))})};
  const T=mountTable($('#tbl',el),{rows:HOTWORK,onRow:h=>detail(h),cols:[{t:'动火票号',r:h=>`<span class="num">${h.id}</span>`},{t:'场所',r:h=>esc(h.s.name)},{t:'作业部位',k:'place'},{t:'级别',r:h=>tag(h.level,h.level==='一级动火'?'crit':h.level==='二级动火'?'serious':'warn')},{t:'作业单位',k:'unit'},{t:'申请人',k:'applicant'},{t:'监护人',k:'guard'},{t:'计划开始',r:h=>fmtT(h.start)},{t:'状态',r:h=>tag(h.st,stT[h.st])}]});
  drawTb();$('#ap',el).onclick=()=>toast('打开动火申请单（复用既有审批流程）');
  function detail(h){const idx={待审核:1,审核通过:2,作业中:2,停工整改:2,待验收:3,已完成:4}[h.st];
    openDrawer({title:`${esc(h.s.name)} · ${esc(h.place)} 动火作业`,tags:tag(h.st,stT[h.st])+tag(h.level,'serious'),sub:`<span class="num">${h.id}</span>`,body:`<div class="sec">${steps(h.steps,idx)}</div>
      <div class="sec"><h4>作业信息</h4>${kv([['作业部位',esc(h.place)],['动火级别',h.level],['作业单位',esc(h.unit)],['计划时间',`${fmtDT(h.start)} 起 ${h.hours} 小时`],['申请人',esc(h.applicant)],['监护人',esc(h.guard)],['应急物资',h.mats,true]])}</div>
      <div class="sec"><h4>关联现场人员</h4><div class="row" style="flex-wrap:wrap">${[h.applicant,h.guard,name(),name()].map((n,i)=>`<span class="chip">${esc(n)} · ${['动火作业人','监护人','安全员','辅助工'][i]} ${tag(i===3&&h.st==='停工整改'?'证书过期':'资质有效',i===3&&h.st==='停工整改'?'crit':'good')}</span>`).join('')}</div></div>
      <div class="sec"><h4>现场监督记录</h4>${timeline([...(h.st==='停工整改'?[{h:'<b style="color:#ff8f92">发现隐患：辅助工证书过期，已停工</b>',t:fmtDT(ago(40)),s:'bad'}]:[]),...(idx>=2?[{h:'监护人到岗，作业区可燃物已清理，灭火器到位',t:fmtDT(h.start)}]:[]),{h:'审核意见：同意，作业期间加强监护',t:fmtDT(ago(600))},{h:`${esc(h.applicant)} 提交动火申请`,t:fmtDT(ago(900))}])}</div>`,
      foot:`<span class="sp"></span>${h.st==='待审核'?(canApprove()?'<button class="btn dan" id="rj">驳回</button><button class="btn pri" id="ok">审核通过</button>':'<span class="muted">当前角色无审核权限</span>'):h.st==='作业中'?'<button class="btn dan" id="stop">隐患停工</button>':h.st==='待验收'&&canApprove()?'<button class="btn pri" id="acc">完工验收</button>':''}`});
    const act=(id,ns,msg)=>{const b=$('#'+id);if(b)b.onclick=()=>{h.st=ns;closeDrawer();drawTb();T.set(HOTWORK.filter(x=>!st||x.st===st));toast(msg)}};
    act('ok','审核通过','已审核通过，通知申请人与监护人');act('rj','待审核','已驳回，申请人需补充材料');act('stop','停工整改','已下达停工指令并通知现场');act('acc','已完成','完工验收通过，动火票归档')}}

/* ================= 值班值守 ================= */
function duty(el,ctx){const ss=mySites().filter(s=>s.ci===KM).slice(0,8);let site=ss.find(s=>s===EMG)||ss[0];
  el.innerHTML=head('值班值守管理','统一排班、交接班、在岗离岗状态采集和值班记录，供值班员使用',`<button class="btn" id="sw">交接班</button><button class="btn pri" id="pb">排班</button>`)+
    `<div class="filters"><label class="fld">场所<select id="site">${ss.map(s=>`<option value="${s.id}" ${s===site?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label><span class="sp"></span><span class="sub">本周 ${fmtD(new Date(NOW.getTime()-((NOW.getDay()+6)%7)*864e5))} 起</span></div><div id="k"></div><div class="mt" id="cal"></div><div class="grid g2 mt"><div id="on"></div><div id="log"></div></div>`;
  function draw(){const r=mulberry32(site.id*3);const N=[...Array(9)].map(()=>name());const days=[...Array(7)].map((_,i)=>new Date(NOW.getTime()+(i-((NOW.getDay()+6)%7))*864e5));
    $('#k',el).innerHTML=kpis([{l:'今日应到',v:9,u:'人'},{l:'在岗',v:8,u:'人',tone:'good'},{l:'离岗',v:1,u:'人',tone:'warn',s:'王—— 离岗 12 分钟'},{l:'本周交接班',v:14,u:'次',s:'按时 13 · 延迟 1'},{l:'值班记录',v:23,u:'条'}]);
    $('#cal',el).innerHTML=card('本周排班',`<div class="cal"><div class="h">班次</div>${days.map(d=>`<div class="h ${d.toDateString()===NOW.toDateString()?'today':''}">${'一二三四五六日'[(d.getDay()+6)%7]==='日'?'周日':'周'+'一二三四五六日'[(d.getDay()+6)%7]} ${d.getMonth()+1}/${d.getDate()}</div>`).join('')}
      ${SHIFTS.map((s,k)=>`<div class="h">${s}</div>${days.map((d,i)=>`<div class="${d.toDateString()===NOW.toDateString()?'today':''}"><div>${N[(i*3+k)%9]}<span class="muted">（长）</span></div><div class="muted" style="font-size:13px">${N[(i*3+k+4)%9]} · ${N[(i*3+k+7)%9]}</div></div>`).join('')}`).join('')}</div>`);
    $('#on',el).innerHTML=card('当前在岗状态',N.slice(0,9).map((n,i)=>`<div class="row" style="padding:7px 0;border-bottom:1px solid var(--line)"><span class="dot" style="background:${i===4?'#fbb315':'#16b34a'}"></span><span style="width:70px">${n}</span><span class="muted sp" style="font-size:13px">${['值班长','安保员','安保员','消防值守','运维值守','安保员','消防值守','视频值守','安保员'][i]}</span>${i===4?tag('离岗 12 分钟','warn'):tag('在岗','good')}<span class="muted num" style="font-size:13px">打卡 ${pad(8)}:${pad(Math.floor(r()*10))}</span></div>`).join(''));
    $('#log',el).innerHTML=card('交接班与值班记录',timeline([{h:`<b>中班 → 夜班交接</b>：遗留事项 2 项（3# 储能舱持续监测、周界防区 3 待修复）`,t:fmtDT(ago(150)),s:'cur'},{h:'02:10 巡检机器狗完成储能舱区巡检，红外测温 1 处偏高已上报',t:fmtDT(ago(40))},{h:'01:54 3# 储能舱温度异常，已按预案联动并上报',t:fmtDT(ago(30))},{h:`白班 → 中班交接：设备运行正常，无遗留`,t:fmtDT(ago(620))},{h:'消防主机例行自检，正常',t:fmtDT(ago(900))}]))}
  $('#site',el).onchange=e=>{site=SITES[+e.target.value];draw()};$('#sw',el).onclick=()=>toast('交接班单已生成，待接班人确认');$('#pb',el).onclick=()=>toast('打开排班编辑（演示）');draw()}

/* ================= 巡检分析 ================= */
function analysis(el,ctx){const r=mulberry32(5);const d=[...Array(14)].map((_,i)=>{const x=new Date(NOW.getTime()-(13-i)*864e5);return`${x.getMonth()+1}/${x.getDate()}`});
  el.innerHTML=head('巡检分析','巡检完成率、异常识别与人机协同效能')+kpis([{l:'近 14 天完成率',v:'96.4',u:'%',tone:'good'},{l:'异常识别',v:87,u:'条',s:'机器狗 41 · 无人机 18 · 人工 28'},{l:'平均单次时长',v:42,u:'分钟'},{l:'机器替代率',v:'38.5',u:'%',tone:'info',s:'较上月 +6.2%'}])+
    `<div class="grid g2 mt"><div id="a"></div><div id="b"></div></div><div class="grid g2 mt"><div id="c"></div><div id="d"></div></div>`;
  $('#a',el).innerHTML=card('每日巡检任务（按方式）','<div id="c1"></div>');barChart($('#c1',el),{x:d,stacked:true,series:[{name:'人工巡检',color:'#338ced',values:d.map(()=>Math.round(14+r()*6))},{name:'机器狗',color:'#00a888',values:d.map(()=>Math.round(5+r()*4))},{name:'无人机',color:'#e76624',values:d.map(()=>Math.round(2+r()*3))}],unit:'项',h:240});
  $('#b',el).innerHTML=card('完成率趋势','<div id="c2"></div>');lineChart($('#c2',el),{x:d,series:[{name:'完成率',color:'#36c5ff',values:d.map(()=>+(92+r()*7).toFixed(1))}],unit:'%',area:true,h:262,yMax:100});
  $('#c',el).innerHTML=card('异常类型分布','<div id="c3"></div>');barChart($('#c3',el),{x:['红外测温偏高','表计读数异常','门窗未关','地面油渍','设备异响','杂物堆放'],horizontal:true,series:[{name:'异常',color:'#338ced',values:[23,17,14,12,11,10]}],unit:'条'});
  $('#d',el).innerHTML=card('各州市完成率（近 14 天）','<div id="c4"></div>');barChart($('#c4',el),{x:['昆明','曲靖','玉溪','大理','红河','楚雄','昭通','文山'],series:[{name:'完成率',color:'#338ced',values:[98.6,97.9,97.2,96.8,95.4,95.1,93.7,92.8]}],unit:'%',h:240})}

export default{key:'inspect',label:'巡检作业',note:'巡检作业承担巡检、动火、值班等现场执行类业务；人员、财产、物资台账和设备远程控制在“管控运维”。',pages:[
  {k:'task',l:'智能巡检任务管理',render:task},{k:'hotwork',l:'动火作业全过程管理',render:hot},{k:'duty',l:'值班值守管理',render:duty},{k:'analysis',l:'巡检分析',render:analysis}]};

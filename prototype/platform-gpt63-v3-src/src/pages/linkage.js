import {$,$$,esc,tag,kpis,mountTable,openDrawer,openModal,closeDrawer,toast,head,prog,kv,timeline,steps,tabs,card,fmtDT,fmtT,pct,ICON,barChart,lineChart} from '../ui.js';
import {PLANS,RUNS,EMG,state,role,NOW,ago,mulberry32} from '../store.js';

const EDIT=()=>['pro','prov'].includes(state.role);
const rT={执行成功:'good',部分失败:'crit',已转人工:'warn'};

/* ================= 联动预案编排 ================= */
function editor(el,ctx){let plan=PLANS[0],sel=null;
  const NODE={trigger:['触发条件','#e5484d'],check:['前置校验','#fbb315'],act:['联动动作','#2f8cff'],wait:['等待回执','#00a888'],fail:['失败分支','#f18a59'],end:['恢复条件','#7d8aa3']};
  el.innerHTML=head('联动预案可视化编排','编排触发条件、前置校验、动作顺序、等待回执、失败分支、恢复条件和责任系统',EDIT()?`<button class="btn" id="tst">模拟运行</button><button class="btn pri" id="sv">保存并发布</button>`:'<span class="muted">当前角色只读</span>')+
    `<div class="filters"><label class="fld">预案<select id="pl">${PLANS.map((p,i)=>`<option value="${i}">${p.n}</option>`).join('')}</select></label><span class="sub" id="pi"></span></div>
    <div class="grid" style="grid-template-columns:200px minmax(0,1fr) 300px;align-items:start"><div id="pal"></div><div class="card" style="overflow:hidden"><svg id="cv" style="width:100%;height:600px;display:block;background:#0a172a"></svg></div><div id="pp"></div></div>`;
  $('#pal',el).innerHTML=card('节点库',Object.entries(NODE).map(([k,[n,c]])=>`<div class="row" style="padding:9px 10px;margin-bottom:6px;border:1px dashed ${c};border-radius:5px;cursor:${EDIT()?'grab':'default'}" data-add="${k}"><span class="dot" style="background:${c}"></span>${n}</div>`).join('')+`<div class="muted" style="font-size:13px;margin-top:8px">${EDIT()?'点击节点加入画布；拖动画布中的节点调整位置。':'只读模式'}</div>`);
  let nodes=[],edges=[];
  function build(){const p=plan;nodes=[{id:'t',k:'trigger',n:p.trig,x:60,y:260},{id:'c',k:'check',n:'设备在线 · 权限校验',x:250,y:260}];edges=[['t','c']];let prev='c';
    p.acts.forEach((a,i)=>{const id='a'+i;nodes.push({id,k:'act',n:a,x:440+(i%2)*0,y:60+i*(440/Math.max(1,p.acts.length-1||1)),sys:['视频系统','门禁系统','广播系统','声光系统','消防系统','机器人平台'][i%6]});edges.push(['c',id]);});
    nodes.push({id:'w',k:'wait',n:'等待全部回执（30 秒）',x:650,y:220},{id:'f',k:'fail',n:'失败：重试 2 次 → 转人工',x:650,y:340},{id:'e',k:'end',n:'告警解除 · 恢复常态',x:850,y:220});
    p.acts.forEach((_,i)=>edges.push(['a'+i,'w']));edges.push(['w','e'],['w','f'])}
  function draw(){const cv=$('#cv',el);const W=cv.clientWidth||900;const sx=W/1000;
    const pos=n=>[n.x*sx+70,n.y+20];
    cv.innerHTML=`<defs><marker id="ma" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#5c7090"/></marker><pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#1b3253"/></pattern></defs><rect width="100%" height="100%" fill="url(#dots)"/>`+
      edges.map(([a,b])=>{const A=nodes.find(n=>n.id===a),B=nodes.find(n=>n.id===b);if(!A||!B)return'';const[x1,y1]=pos(A),[x2,y2]=pos(B);const s=b==='f'?'stroke-dasharray="5 4"':'';return`<path d="M${x1+70} ${y1} C ${x1+110} ${y1} ${x2-110} ${y2} ${x2-72} ${y2}" fill="none" stroke="${b==='f'?'#f18a59':'#5c7090'}" stroke-width="1.6" ${s} marker-end="url(#ma)"/>`}).join('')+
      nodes.map(n=>{const[x,y]=pos(n);const[t,c]=NODE[n.k];return`<g class="flow-node" data-n="${n.id}" transform="translate(${x-70},${y-26})"><rect width="140" height="52" rx="7" fill="#11243f" stroke="${sel===n?'#fff':c}" stroke-width="${sel===n?2:1.4}"/><rect width="140" height="18" rx="7" fill="${c}" opacity=".85"/><rect y="11" width="140" height="7" fill="${c}" opacity=".85"/>
        <text x="8" y="13" font-size="11" fill="#06101e" font-weight="700">${t}</text><text x="70" y="38" font-size="12" fill="#e8f0fb" text-anchor="middle">${esc(n.n.length>11?n.n.slice(0,11)+'…':n.n)}</text></g>`}).join('');
    $$('.flow-node',cv).forEach(g=>{const n=nodes.find(x=>x.id===g.dataset.n);let drag=null;
      g.addEventListener('pointerdown',e=>{sel=n;props();drag={x:e.clientX,y:e.clientY,nx:n.x,ny:n.y};g.setPointerCapture(e.pointerId)});
      g.addEventListener('pointermove',e=>{if(!drag||!EDIT())return;n.x=drag.nx+(e.clientX-drag.x)/sx;n.y=Math.max(10,Math.min(540,drag.ny+(e.clientY-drag.y)));g.setAttribute('transform',`translate(${pos(n)[0]-70},${pos(n)[1]-26})`)});
      g.addEventListener('pointerup',()=>{if(drag){drag=null;draw()}})});
    $('#pi',el).innerHTML=`${tag(plan.cat,'info')} 版本 ${plan.ver} · 近 30 天执行 ${plan.runs} 次 · 成功率 ${(plan.ok*100).toFixed(1)}%`}
  function props(){const n=sel;$('#pp',el).innerHTML=card('节点属性',n?`${kv([['节点类型',NODE[n.k][0]],['名称',esc(n.n)],['责任系统',n.sys||(n.k==='trigger'?'事件总线':n.k==='check'?'管控运维':'联动引擎')],['超时',n.k==='wait'?'30 秒':'10 秒'],['失败策略',n.k==='act'?'重试 2 次 → 转人工':'—']].map(r=>r)).replace('class="kv"','class="kv one"')}`:'<div class="muted">点击画布中的节点查看与编辑属性</div>')}
  $$('[data-add]',el).forEach(d=>d.onclick=()=>{if(!EDIT())return;const k=d.dataset.add;const id='n'+Date.now();nodes.push({id,k,n:'新'+NODE[k][0],x:300,y:480});sel=nodes[nodes.length-1];draw();props()});
  $('#pl',el).onchange=e=>{plan=PLANS[+e.target.value];sel=null;build();draw();props()};
  if($('#sv',el)){$('#sv',el).onclick=()=>toast('预案已保存并发布，新版本即时生效');$('#tst',el).onclick=()=>toast('模拟运行：全部动作在 8.6 秒内完成回执')}
  build();draw();props();const ro=new ResizeObserver(()=>draw());ro.observe($('#cv',el));ctx.onLeave(()=>ro.disconnect())}

/* ================= 联动预案库 ================= */
function plans(el,ctx){
  el.innerHTML=head('联动预案库','场景化预案模板，支持快速调用与版本管理')+`<div class="grid g3">${PLANS.map((p,i)=>card(p.n,`<div class="sub" style="font-size:14px">触发：${esc(p.trig)}</div>
    <div style="margin:10px 0;display:flex;flex-wrap:wrap;gap:6px">${p.acts.map((a,k)=>`<span class="tag t-info">${k+1}. ${esc(a)}</span>`).join('')}</div>
    <div class="row" style="font-size:14px"><span class="muted">版本 ${p.ver}</span><span class="muted">执行 ${p.runs} 次</span><span class="sp"></span><span>成功率 <b class="num">${(p.ok*100).toFixed(1)}%</b></span></div>
    <div class="row mt"><span class="sw ${p.on?'on':''}" data-sw="${i}"></span><span class="sub">启用</span><span class="sp"></span><button class="btn sm" data-ed="${i}">编排</button></div>`,tag(p.cat,'cyan'))).join('')}</div>`;
  $$('[data-sw]',el).forEach(s=>s.onclick=()=>{if(!EDIT())return toast('无预案维护权限');const p=PLANS[+s.dataset.sw];p.on=!p.on;s.classList.toggle('on',p.on);toast(`「${p.n}」已${p.on?'启用':'停用'}`)});
  $$('[data-ed]',el).forEach(b=>b.onclick=()=>ctx.go('linkage/editor'))}

/* ================= 场景联动与处置卡 ================= */
function cards(el,ctx){
  el.innerHTML=head('处置卡与岗位任务推送','联动触发后，按事件类型匹配处置流程，推送处置步骤至相关岗位，并支持一键启动')+`<div class="grid g2" id="g"></div>`;
  const C=[['储能热失控处置卡',['确认舱体通风已启动','核实气体灭火系统待命','疏散储能舱区 50 m 内人员','断开 PCS 直流侧','上报处置进展'],['值班长','运维班','安保员']],['火警现场处置卡',['调阅视频复核火情','确认门禁疏散已开启','组织人员疏散至集合点','使用就近灭火器初期处置','引导消防救援']],
    ['周界入侵处置卡',['视频聚焦确认入侵人数','广播驱离','通知安保员 5 分钟到场','抓拍取证并上报'],['安保员','值班长']],['可燃气体超限处置卡',['禁止动火与开关电器','开启强制通风','佩戴防护器具核查泄漏点','浓度降至 10%LEL 以下复核']]];
  $('#g',el).innerHTML=C.map(([n,s,p],i)=>card(n,`<ol style="padding-left:20px;line-height:2;font-size:15px">${s.map(x=>`<li>${x}</li>`).join('')}</ol><div class="row mt" style="flex-wrap:wrap">推送岗位：${(p||['值班长','值班员']).map(x=>tag(x,'info')).join('')}<span class="sp"></span><button class="btn sm pri" data-go>一键启动</button></div>`,i===0?tag('昆明呈贡储能电站 · 已推送','crit'):'')).join('');
  $$('[data-go]',el).forEach(b=>b.onclick=()=>toast('处置卡已推送至相关岗位移动端'))}

/* ================= 联动执行监测 ================= */
function monitor(el,ctx){
  el.innerHTML=head('联动执行监测','实时监测联动动作状态、执行耗时和设备回执；失败时按策略重试、转人工或升级')+
    kpis([{l:'今日联动',v:RUNS.length,u:'次'},{l:'执行成功',v:RUNS.filter(r=>r.res==='执行成功').length,u:'次',tone:'good'},{l:'部分失败',v:RUNS.filter(r=>r.res==='部分失败').length,u:'次',tone:'crit'},{l:'已转人工',v:RUNS.filter(r=>r.res==='已转人工').length,u:'次',tone:'warn'},{l:'平均耗时',v:Math.round(RUNS.reduce((t,r)=>t+r.cost,0)/RUNS.length),u:'秒'}])+`<div class="mt" id="tbl"></div>`;
  mountTable($('#tbl',el),{rows:RUNS,onRow:r=>openDrawer({title:`${r.p.n} · ${esc(r.s.name)}`,tags:tag(r.res,rT[r.res]),sub:`<span class="num">${r.id}</span> · ${fmtDT(r.t)}`,
    body:`<div class="sec"><h4>动作执行</h4>${r.acts.map((a,i)=>`<div style="display:grid;grid-template-columns:24px 1fr 90px 80px;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid var(--line)"><span class="num muted">${i+1}</span><span>${esc(a.a)}</span><span class="num muted">${(a.ms/1000).toFixed(1)} 秒</span>${tag(a.st,a.st==='成功'?'good':a.st==='转人工'?'warn':'crit')}</div>`).join('')}</div>
    <div class="sec"><h4>回执与补偿</h4><div class="note-box">${r.res==='执行成功'?'全部动作已回读确认执行成功。':r.res==='已转人工'?'最后一个动作重试 2 次仍未回执，已转人工接管并推送至安消专业人员工作台。':'存在失败动作，已记录失败原因（设备离线），待人工确认。'}</div></div>`,
    foot:r.res!=='执行成功'?'<button class="btn pri" id="tk">人工接管</button>':''}),cols:[{t:'联动编号',r:r=>`<span class="num">${r.id}</span>`},{t:'触发时间',r:r=>fmtT(r.t)},{t:'预案',r:r=>r.p.n},{t:'场所',r:r=>esc(r.s.name)},{t:'动作',r:r=>`${r.acts.filter(a=>a.st==='成功').length}/${r.acts.length}`},{t:'耗时',align:'r',r:r=>r.cost+' 秒'},{t:'结果',r:r=>tag(r.res,rT[r.res])}]});
  document.addEventListener('click',function h(e){if(e.target.id==='tk'){closeDrawer();toast('已接管，现场处置结果将回写联动记录');document.removeEventListener('click',h)}})}

/* ================= 联动成效分析 ================= */
function analysis(el,ctx){const r=mulberry32(3);
  el.innerHTML=head('联动成效分析','分析联动执行情况和触发效果，提出预案优化建议')+kpis([{l:'近 30 天联动',v:PLANS.reduce((t,p)=>t+p.runs,0),u:'次'},{l:'整体成功率',v:'94.2',u:'%',tone:'good'},{l:'平均响应',v:'11.4',u:'秒',tone:'info'},{l:'误触发',v:9,u:'次',tone:'warn'}])+
    `<div class="grid g2 mt"><div id="a"></div><div id="b"></div></div><div class="mt" id="c"></div>`;
  $('#a',el).innerHTML=card('各预案成功率','<div id="c1"></div>');barChart($('#c1',el),{x:PLANS.map(p=>p.n.replace('联动','')),horizontal:true,series:[{name:'成功率',color:'#338ced',values:PLANS.map(p=>+(p.ok*100).toFixed(1))}],unit:'%'});
  $('#b',el).innerHTML=card('失败原因分布','<div id="c2"></div>');barChart($('#c2',el),{x:['设备离线','回执超时','权限校验失败','设备拒绝执行','网络中断'],horizontal:true,series:[{name:'次数',color:'#e76624',values:[14,9,4,3,2]}],unit:'次'});
  $('#c',el).innerHTML=card('预案优化建议',`<div id="t"></div>`);
  mountTable($('#t',el),{noPager:true,rows:[['火警安消联动','喷淋联动回执超时 5 次','将回执等待时间由 30 秒调整为 45 秒，并增加阀门状态回读'],['周界入侵联动','夜间误触发 6 次，多为虫鸟干扰','增加“视频检测到人员”作为前置校验'],['储能热失控联动','从触发到通风启动平均 6.2 秒','保持；建议增加簇级温升速率触发条件'],['人车通行联动','道闸拦截失败 3 次','排查大门道闸 2# 地感线圈']],
    cols:[{t:'预案',r:x=>x[0]},{t:'发现',r:x=>x[1]},{t:'建议',r:x=>x[2]},{t:'',r:()=>'<button class="btn sm">采纳</button>'}],after:b=>$$('button',b).forEach(x=>x.onclick=()=>toast('已生成预案修订任务'))})}

export default{key:'linkage',label:'安消联动',note:'事件驱动、自动执行：异常感知 → 风险研判 → 规则匹配 → 联动指令 → 设备执行 → 状态反馈。',pages:[
  {k:'editor',l:'联动预案可视化编排',render:editor},{k:'plans',l:'联动预案库',render:plans},{k:'cards',l:'处置卡与岗位任务推送',render:cards},{k:'monitor',l:'联动执行监测',render:monitor},{k:'analysis',l:'联动成效分析',render:analysis}]};

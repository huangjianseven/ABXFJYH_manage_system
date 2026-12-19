// V3 外壳：按场景（默认）/ 按中心 两种菜单，同一页面同一地址
import {$,$$,esc,toast,closeDrawer} from './ui.js';
import {ROLES,state,role,CITIES,SITES,PEOPLE,NOW} from './store.js';
import monitor from './pages/monitor.js';
import inspect from './pages/inspect.js';
import warn from './pages/warn.js';
import ops from './pages/ops.js';
import linkage from './pages/linkage.js';
import emergency from './pages/emergency.js';
import supervise from './pages/supervise.js';
import X from './pages/extra.js';
import {ctlPage} from './pages/devctl.js';
import {CASES,caseById,E_ESS,openCases} from './cases.js';
import WB from './v3/wb.js';
import {seatPage} from './v3/seat.js';
import {casesPage,casePage} from './v3/case.js';
import {mobilePage} from './v3/mobile.js';
import {escPage} from './v3/esc.js';
import BD from './v3/boards.js';
import F from './v3/fn.js';
import AD from './v3/admin.js';

export const COCKPIT='安消综合驾驶舱_V6.html';
const pg=(m,k)=>{const p=m.pages.find(x=>x.k===k);if(!p)throw new Error('page '+k);return p.render};
/* ---------- 页面注册：id → {l, code, render} ---------- */
const P={};const reg=(id,l,render,code='')=>P[id]={id,l,render,code};
reg('home','我的工作台',WB.home);reg('msg','消息',WB.msg);reg('mobile','移动端（现场执行）',mobilePage);
reg('case','事件详情',casePage);
// S02 · 监控
reg('b02','概览',BD.b02);reg('seat','办理 · 监控席',seatPage);
[['m01','video','全域视频汇聚监测'],['m02','gis','一张图实时监控'],['m03','fire','消防主机信号监测'],['m04','water','消防水系统监测'],['m05','elec','电气火灾可燃气体监测'],['m06','perim','周界围栏状态监测'],['m07','access','人车物通行监测'],['m08','key','重点防火部位监测'],['m09','ess','储能设施消防监测']].forEach(([id,k,l])=>reg(id,l,pg(monitor,k),id.toUpperCase()));
// S06 · 预警
reg('b06','概览',BD.b06);reg('cases','办理 · 事件处置台',casesPage);
reg('w01','多源告警归一',F.w01,'W01');reg('w02','告警分级分类',F.w02,'W02');reg('w03','人、财产设备、物资异常预警',pg(warn,'prm'),'W03');reg('w04','预警规则配置',pg(warn,'rules'),'W04');reg('w05','多通道消息推送',pg(warn,'push'),'W05');
reg('w06','预警处置工作台',pg(warn,'desk'),'W06');reg('w07','多源事件融合研判',pg(warn,'analysis'),'W07');reg('w08','事件链风险推演',F.w08,'W08');reg('w09','预警趋势及根因分析',pg(warn,'trend'),'W09');reg('haz','隐患台账与整改',pg(warn,'hazard'));
// 运维
reg('b03','概览',BD.b03);reg('q03','办理 · 在岗与准入',F.queue('S03'));reg('b04','概览',BD.b04);reg('q04','办理 · 资源与差异',F.queue('S04'));reg('b05','概览',BD.b05);reg('q05','办理 · 作业与补检',F.queue('S05'));
reg('o01','人员档案与资质台账',pg(ops,'people'),'O01');reg('o02','财产台账管理',pg(ops,'prop'),'O02');reg('o03','物资台账管理',pg(ops,'material'),'O03');reg('o04','场所与区域台账管理',pg(ops,'place'),'O04');reg('o05','人员通行授权管理',pg(ops,'auth'),'O05');
reg('o06','值班值守管理（执行）',pg(inspect,'duty'),'O06');reg('o07','智能巡检任务管理',pg(inspect,'task'),'O07');reg('o08','动火作业全过程管理',pg(inspect,'hotwork'),'O08');
reg('o09','消防主机远程控制',ctlPage('fire'),'O09');reg('o10','周界围栏布撤防',ctlPage('perim'),'O10');reg('o11','门禁道闸远程控制',ctlPage('gate'),'O11');reg('o12','指令下发与回执',F.o12,'O12');
// S07 · 监管
reg('b07','概览',BD.b07);reg('q07','办理 · 督办与复评',F.queue('S07'));reg('g00','指标口径与对账',F.metrics);
[['g01',pg(supervise,'run'),'全域接入运行监管'],['g02',pg(supervise,'data'),'数据质量监管'],['g03',X.supPerson.render,'人员履职与持证监管'],['g04',X.supAsset.render,'财产账实一致性监管'],['g05',X.supMat.render,'物资库存监管'],['g06',X.supDuty.render,'值班值守监管（监督）'],['g07',X.supHazard.render,'隐患整改闭环监管'],['g08',X.supEvent.render,'事件处置闭环监管'],['g09',X.supHealth.render,'设施设备运行履历与健康监管'],['g10',F.g10,'安消一体化考核'],['g11',pg(supervise,'report'),'专题统计与报表'],['g12',pg(supervise,'platform'),'平台运维管理']].forEach(([id,r,l])=>reg(id,l,r,id.toUpperCase()));
// S08 · 联动
reg('b08','概览',BD.b08);reg('l08','联动执行监测',F.l08,'L08');
reg('l01','联动预案可视化编排',pg(linkage,'editor'),'L01');reg('l02','处置卡与岗位任务推送',pg(linkage,'cards'),'L02');
[['l03','火警安消联动'],['l04','周界入侵联动'],['l05','人车通行联动'],['l06','重点防火部位联动']].forEach(([id,l])=>reg(id,l,F.scene(id),id.toUpperCase()));
reg('l07','人机协同联动',F.l07,'L07');reg('l09','联动预案库与动作分档',F.l09,'L09');reg('l10','联动成效分析',pg(linkage,'analysis'),'L10');
// S09 · 应急
reg('b09','概览',BD.b09);reg('esc','办理 · 应急席',escPage);
reg('r01','应急事件一键启动',pg(emergency,'events'),'R01');reg('r02','GIS 图上指挥',pg(emergency,'command'),'R02');reg('r03','应急人员与持证台账',F.r03,'R03');reg('r04','应急物资与装备台账',F.r04,'R04');
reg('r05','应急预案管理',pg(emergency,'plans'),'R05');reg('r06','应急演练计划管理',pg(emergency,'drills'),'R06');reg('r07','重点财产影响评估',X.impact.render,'R07');reg('r08','就近资源推荐调度',pg(emergency,'resource'),'R08');reg('r09','外部救援联动',X.external.render,'R09');reg('r10','事件报送、调查与时间线复盘',pg(emergency,'review'),'R10');
// 管理
reg('a-org','组织与岗位',AD.org);reg('a-data','数据与接入',AD.data);reg('a-chain','消息与责任链',AD.chain);reg('a-auth','授权与审计',AD.auth);reg('a-plat','平台运维',pg(supervise,'platform'));
reg('a-obj','统一对象目录',X.objects.render);reg('a-task','统一任务中心',X.tasks.render);reg('a-rule','规则、预案与处置卡目录',X.rulesDir.render);

/* ---------- 菜单：按场景 ---------- */
const SC=[
 {grp:'首页',items:[{id:'home',ico:'home'},{id:'msg',ico:'msg'},{id:'mobile',ico:'phone'}]},
 {grp:'常态 · 感知与资源',items:[{s:'S01',l:'全域安消态势',ext:true},{s:'S02',l:'现场监测与设备运行',c:'集中监控中心',p:['b02','seat','m01','m02','m03','m04','m05','m06','m07','m08','m09']},
   {s:'S03',l:'人员准入与在岗履职',c:'管控运维中心',p:['b03','q03','o01','o05','o06']},{s:'S04',l:'财产设备与物资保障',c:'管控运维中心',p:['b04','q04','o02','o03','o04','o09','o10','o11','o12']}]},
 {grp:'日常 · 作业与治理',items:[{s:'S05',l:'巡检与特殊作业',c:'管控运维中心',p:['b05','q05','o07','o08']},{s:'S06',l:'风险预警与隐患治理',c:'集中预警中心',p:['b06','cases','haz','w01','w02','w03','w04','w05','w06','w07','w08','w09']},
   {s:'S07',l:'监管考核与运营评价',c:'监管考核中心',p:['b07','q07','g00','g01','g02','g03','g04','g05','g06','g07','g08','g09','g10','g11','g12']}]},
 {grp:'应急 · 联动与指挥',items:[{s:'S08',l:'安消联动响应',c:'联动编排中心',p:['b08','l08','l01','l02','l03','l04','l05','l06','l07','l09','l10']},{s:'S09',l:'应急指挥调度',c:'应急指挥调度中心',p:['b09','esc','r01','r02','r03','r04','r05','r06','r07','r08','r09','r10']}]},
 {grp:'管理',items:[{id:'a-org'},{id:'a-data'},{id:'a-chain'},{id:'a-auth'},{id:'a-plat'},{id:'a-obj'},{id:'a-task'},{id:'a-rule'}]}];
/* ---------- 菜单：按中心 ---------- */
const CT=[
 {c:'集中监控中心',d:'看现场',p:['seat','m01','m02','m03','m04','m05','m06','m07','m08','m09']},
 {c:'集中预警中心',d:'判风险',p:['cases','w01','w02','w03','w04','w05','w06','w07','w08','w09','haz']},
 {c:'集中管控运维中心',d:'做控制',p:['o01','o02','o03','o04','o05','o06','o07','o08','o09','o10','o11','o12']},
 {c:'联动编排中心',d:'编联动',p:['l01','l02','l03','l04','l05','l06','l07','l08','l09','l10']},
 {c:'应急指挥调度中心',d:'抓指挥',p:['esc','r01','r02','r03','r04','r05','r06','r07','r08','r09','r10']},
 {c:'监管考核中心',d:'管质量',p:['g00','g01','g02','g03','g04','g05','g06','g07','g08','g09','g10','g11','g12']}];
export const sceneOf=id=>SC.flatMap(g=>g.items).find(i=>i.p&&i.p.includes(id));
export const centerOf=id=>CT.find(c=>c.p.includes(id));

let leave=[];export const onLeave=f=>leave.push(f);
export const go=route=>{location.hash='#/'+route};
const IC={home:'<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',msg:'<path d="M4 5h16v11H8l-4 4z"/>',phone:'<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18h2"/>',
  scene:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',ext:'<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',adm:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>'};
const svg=k=>`<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[k]||IC.adm}</svg>`;
const open=new Set();
function link(id,cur){const p=P[id];const lab=p.code?`<span class="code num">${p.code}</span>${esc(p.l)}`:esc(p.l);const bd=/^b0/.test(id)||/^办理/.test(p.l);
  return`<a href="#/${id}" class="${id===cur?'on':''} ${bd?'v':''}">${/^b0/.test(id)?'<i class="vi vi-o"></i>':/^办理/.test(p.l)?'<i class="vi vi-d"></i>':''}<span>${lab}</span>${cnt(id)}</a>`}
const cnt=id=>{const n=id==='home'?openCases().filter(e=>e.stage!=='已关闭'&&mine(e)).length:id==='seat'?CASES.filter(e=>e.stage==='待核实').length:id==='cases'?CASES.filter(e=>e.stage==='待研判').length:id==='msg'?WB.unread():0;return n?`<b class="cnt num">${n}</b>`:''};
export const mine=e=>({mon:['待核实'],judge:['待研判','待复核'],disp:['处置中'],field:['处置中'],cmd:['处置中']}[state.role]||['待研判','处置中']).includes(e.stage)&&(state.role!=='cmd'||e.resp);
function side(cur){const mode=state.nav||'scene';let h=`<div class="navsw"><button data-nav="scene" class="${mode==='scene'?'on':''}">按场景</button><button data-nav="center" class="${mode==='center'?'on':''}">按中心查看</button></div>`;
  if(mode==='scene'){SC.forEach(g=>{h+=`<div class="grp">${g.grp}</div>`;g.items.forEach(it=>{
      if(it.id)h+=`<a href="#/${it.id}" class="${it.id===cur?'on':''}">${svg(it.ico||'adm')}<span>${esc(P[it.id].l)}</span>${cnt(it.id)}</a>`;
      else if(it.ext)h+=`<a href="${COCKPIT}" target="_blank" class="ext">${svg('ext')}<span><em class="sc num">${it.s}</em>${esc(it.l)}</span><span class="extm">驾驶舱 ↗</span></a>`;
      else{const on=it.p.includes(cur);const op=open.has(it.s)||on;h+=`<div class="sc-it ${on?'cur':''} ${op?'open':''}"><button data-sc="${it.s}">${svg('scene')}<span><em class="sc num">${it.s}</em>${esc(it.l)}</span><i class="car"></i></button>
        ${op?`<div class="sub"><div class="own">主责：${it.c}</div>${it.p.map(id=>link(id,cur)).join('')}</div>`:''}</div>`}})})}
  else{CT.forEach(c=>{const on=c.p.includes(cur);const op=open.has(c.c)||on;h+=`<div class="sc-it ${on?'cur':''} ${op?'open':''}"><button data-sc="${c.c}">${svg('scene')}<span>${c.c}<em class="cd">${c.d}</em></span><i class="car"></i></button>${op?`<div class="sub">${c.p.map(id=>link(id,cur)).join('')}</div>`:''}</div>`});
    h+=`<div class="grp">首页与管理</div>`+['home','msg','mobile','a-org','a-data','a-chain','a-auth'].map(id=>`<a href="#/${id}" class="${id===cur?'on':''}">${svg(id==='home'?'home':id==='msg'?'msg':id==='mobile'?'phone':'adm')}<span>${esc(P[id].l)}</span></a>`).join('')}
  $('#side').innerHTML=h;
  $$('[data-nav]',$('#side')).forEach(b=>b.onclick=()=>{state.nav=b.dataset.nav;side(cur)});
  $$('[data-sc]',$('#side')).forEach(b=>b.onclick=()=>{const k=b.dataset.sc;open.has(k)?open.delete(k):open.add(k);side(cur)})}

/* ---------- 顶栏 ---------- */
$('#backCockpit').href=COCKPIT;$('#backCockpit').target='_blank';
$('#scopeSel').innerHTML=`<option>云南电网 · 全省</option>`+CITIES.map(c=>`<option>${esc(c.name)}</option>`).join('');
$('#scopeSel').onchange=e=>toast(`范围已切换为「${e.target.value}」。紧急事件在授权范围内仍单独提醒，不因筛选隐藏`);
$('#roleSel').innerHTML=ROLES.map(r=>`<option value="${r.id}">${esc(r.user)} · ${esc(r.name)}</option>`).join('');$('#roleSel').value=state.role;
$('#roleSel').onchange=e=>{state.role=e.target.value;toast(`已切换为「${role().name}」：待办、可办动作随岗位变化`);render()};
$('#bell').onclick=()=>go('msg');$('#emgPill').onclick=()=>go('case/'+E_ESS.id);
const gi=$('#gsearch'),gr=$('#gres');
gi.oninput=()=>{const q=gi.value.trim().toUpperCase();if(!q){gr.classList.remove('on');return}
  const R=[...CASES.filter(e=>(e.id+e.title+e.site.name+(e.warn?.id||'')+e.tasks.map(t=>t.id).join('')+e.obj).toUpperCase().includes(q)).slice(0,6).map(e=>({k:'事件',t:`${e.id} · ${e.site.name} ${e.title}`,go:'case/'+e.id})),
    ...SITES.filter(s=>s.name.includes(gi.value.trim())).slice(0,3).map(s=>({k:'场所',t:s.name,go:'o04'})),...PEOPLE.filter(p=>p.name===gi.value.trim()).slice(0,3).map(p=>({k:'人员',t:`${p.name} · ${p.job}`,go:'o01'}))];
  gr.innerHTML=R.length?R.map((r,i)=>`<a data-g="${r.go}"><em>${r.k}</em>${esc(r.t)}</a>`).join(''):'<div class="nr">无匹配结果。可输入事件号 E-、任务号 T-、站点或人员姓名</div>';gr.classList.add('on');
  $$('[data-g]',gr).forEach(a=>a.onmousedown=()=>{go(a.dataset.g);gi.value='';gr.classList.remove('on')})};
gi.onblur=()=>setTimeout(()=>gr.classList.remove('on'),150);gi.onkeydown=e=>{if(e.key==='Enter'){const a=gr.querySelector('[data-g]');if(a){go(a.dataset.g);gi.value='';gr.classList.remove('on')}}};
function header(){$('#avatar').textContent=role().user[0];const n=WB.unread();$('#bellCnt').textContent=n;$('#bellCnt').style.display=n?'':'none';
  $('#emgCnt').textContent=CASES.filter(e=>e.resp&&e.resp.st==='响应中').length;
  $('#shift').innerHTML=`<i></i><span>白班 08:00–16:00</span><b>${esc(role().unit.split(' · ')[0].slice(0,8))}</b>`}
export function refreshBadges(){header();side(cur().id)}
const ALIAS={'common/tasks':'a-task','emergency/command':'r02','emergency/drills':'r06','emergency/events':'r01','emergency/external':'r09','emergency/resource':'r08','emergency/review':'r10','linkage/editor':'l01','linkage/monitor':'l08','linkage/plans':'l09','linkage/robot':'l07','monitor/fire':'m03','monitor/seat':'seat','monitor/video':'m01','monitor/gis':'m02','monitor/water':'m04','ops/auth':'o05','ops/command':'o12','ops/ctl-fire':'o09','ops/duty':'o06','ops/hotwork':'o08','ops/material':'o03','ops/people':'o01','ops/place':'o04','ops/prop':'o02','ops/task':'o07','supervise/assess':'g10','supervise/data':'g02','supervise/run':'g01','supervise/sup-event':'g08','warn/analysis':'w07','warn/desk':'w06','warn/events':'cases','warn/hazard':'haz','warn/rules':'w04','warn/push':'w05'};
function cur(){const raw=location.hash.replace(/^#\/?/,'');if(ALIAS[raw]){history.replaceState(null,'','#/'+ALIAS[raw])}
  const [id,arg]=(ALIAS[raw]||raw||'home').split('/');return{id:P[id]?id:'home',arg:arg&&decodeURIComponent(arg)}}
function render(){leave.forEach(f=>{try{f()}catch(e){}});leave=[];closeDrawer();const {id,arg}=cur();const p=P[id];
  side(id==='case'?'cases':id);header();const main=$('#main');main.scrollTop=0;main.innerHTML='';
  p.render(main,{go,onLeave,refreshBadges,arg,sceneOf,centerOf,P});const sc=sceneOf(id);document.title=`${p.l}${sc?' · '+sc.l:''} · 安消集约化管理平台`}
addEventListener('hashchange',render);
if(!location.hash)history.replaceState(null,'','#/home');
render();

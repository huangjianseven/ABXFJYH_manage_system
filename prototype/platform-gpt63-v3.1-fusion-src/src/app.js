// V4 外壳：顶部居中一级导航（驾驶舱 / 我的工作台 / 业务场景 / 业务中心 / 消息中心 / 系统管理）+ 左侧二级菜单 + 右侧面包屑
// 页面注册、路由别名、业务对象与 V3（GPT63 v1）保持一致；只调整导航与布局
import {$,$$,esc,toast,closeDrawer} from './ui.js';
import {ROLES,state,role,CITIES,SITES,PEOPLE} from './store.js';
import monitor from './pages/monitor.js';
import inspect from './pages/inspect.js';
import warn from './pages/warn.js';
import ops from './pages/ops.js';
import linkage from './pages/linkage.js';
import emergency from './pages/emergency.js';
import supervise from './pages/supervise.js';
import X from './pages/extra.js';
import {ctlPage} from './pages/devctl.js';
import {CASES,E_ESS,openCases} from './cases.js';
import WB from './v3/wb.js';
import WB5 from './v5/wb.js';
import {ensureWbx} from './v5/wbx.js';
import M01 from './v5/m01.js';
import M02 from './v5/m02.js';
import SP1 from './v5/sp1.js';
import SP2 from './v5/sp2.js';
import SP3 from './v5/sp3.js';
import {casesPage,casePage} from './v3/case.js';
import {mobilePage} from './v3/mobile.js';
import BD from './v3/boards.js';
import F from './v3/fn.js';
import AD from './v3/admin.js';
import B02 from './v4/b02.js';
import {seatPage} from './v4/seat.js';
import B08 from './v4/b08.js';
import {editorPage} from './v4/l01.js';
import L09 from './v4/l09.js';
import SCN from './v4/scene.js';
import EM from './v4/emg.js';
import MSG from './v4/msg.js';

export const COCKPIT='安消综合驾驶舱_V6.html';
const pg=(m,k)=>{const p=m.pages.find(x=>x.k===k);if(!p)throw new Error('page '+k);return p.render};
const P={};const reg=(id,l,render,code='')=>P[id]={id,l,render,code};
/* ---------- 页面注册（与 V3 相同的页面编号） ---------- */
reg('home','我的工作台',WB5.home);reg('mobile','移动端（现场执行）',mobilePage);reg('msg','消息中心',MSG.page);
reg('case','事件详情',casePage);reg('alarms','告警记录',B02.alarms);
reg('b02','监控数据看板',B02.page);reg('seat','监控席',seatPage);
[['m01','video','全域视频汇聚监测'],['m02','gis','一张图实时监控'],['m03','fire','消防主机信号监测'],['m04','water','消防水系统监测'],['m05','elec','电气火灾可燃气体监测'],['m06','perim','周界围栏状态监测'],['m07','access','人车物通行监测'],['m08','key','重点防火部位监测'],['m09','ess','储能设施消防监测']].forEach(([id,k,l])=>reg(id,l,pg(monitor,k),id.toUpperCase()));
reg('m01','全域视频汇聚监测',M01.page,'M01');reg('m03','消防主机信号监测',SP1.m03,'M03');reg('m04','消防水系统监测',SP1.m04,'M04');reg('m05','电气火灾可燃气体监测',SP2.m05,'M05');reg('m06','周界围栏状态监测',SP2.m06,'M06');reg('m07','人车物通行监测',SP2.m07,'M07');reg('m08','重点防火部位监测',SP3.m08,'M08');reg('m09','储能设施消防监测',SP3.m09,'M09');reg('m02','一张图实时监控',M02.page,'M02');
reg('b06','数据看板',BD.b06);reg('cases','事件 / 预警处置台',casesPage);reg('haz','隐患台账与整改',pg(warn,'hazard'));
reg('w01','多源告警归一',F.w01,'W01');reg('w02','告警分级分类',F.w02,'W02');reg('w03','人财物异常预警',pg(warn,'prm'),'W03');reg('w04','预警规则配置',pg(warn,'rules'),'W04');reg('w05','多通道消息推送',pg(warn,'push'),'W05');
reg('w06','预警处置工作台',pg(warn,'desk'),'W06');reg('w07','多源事件融合研判',pg(warn,'analysis'),'W07');reg('w08','事件链风险推演',F.w08,'W08');reg('w09','预警趋势及根因分析',pg(warn,'trend'),'W09');
reg('b03','人员履职数据看板',BD.b03);reg('q03','在岗与准入',F.queue('S03'));reg('b04','数据看板',BD.b04);reg('q04','资源与差异办理',F.queue('S04'));reg('b05','数据看板',BD.b05);reg('q05','作业与补检办理',F.queue('S05'));
reg('o01','人员档案与资质台账',pg(ops,'people'),'O01');reg('o02','财产台账管理',pg(ops,'prop'),'O02');reg('o03','物资台账管理',pg(ops,'material'),'O03');reg('o04','场所与区域台账管理',pg(ops,'place'),'O04');reg('o05','人员通行授权管理',pg(ops,'auth'),'O05');
reg('o06','值班值守管理',pg(inspect,'duty'),'O06');reg('o07','智能巡检任务管理',pg(inspect,'task'),'O07');reg('o08','动火作业全过程管理',pg(inspect,'hotwork'),'O08');
reg('o09','消防主机远程控制',ctlPage('fire'),'O09');reg('o10','周界围栏布撤防',ctlPage('perim'),'O10');reg('o11','门禁道闸远程控制',ctlPage('gate'),'O11');reg('o12','指令下发与回执',F.o12,'O12');
reg('b07','监管运营数据看板',BD.b07);reg('q07','督办与复评办理',F.queue('S07'));reg('g00','指标口径与对账',F.metrics);
[['g01',pg(supervise,'run'),'全域接入运行监管'],['g02',pg(supervise,'data'),'数据质量监管'],['g03',X.supPerson.render,'人员履职与持证监管'],['g04',X.supAsset.render,'财产账实一致性监管'],['g05',X.supMat.render,'物资库存监管'],['g06',X.supDuty.render,'值班值守监管'],['g07',X.supHazard.render,'隐患整改闭环监管'],['g08',X.supEvent.render,'事件处置闭环监管'],['g09',X.supHealth.render,'安消设施设备运行履历与健康监管'],['g10',F.g10,'安消一体化考核'],['g11',pg(supervise,'report'),'专题统计与报表'],['g12',pg(supervise,'platform'),'平台运维管理']].forEach(([id,r,l])=>reg(id,l,r,id.toUpperCase()));
reg('b08','安消联动数据看板',B08.page);reg('l08','联动执行监测',F.l08,'L08');
reg('l01','联动预案可视化编排',editorPage,'L01');reg('l02','处置卡与岗位任务推送',pg(linkage,'cards'),'L02');
[['l03','火警安消联动'],['l04','周界入侵联动'],['l05','人车通行联动'],['l06','重点防火部位联动']].forEach(([id,l])=>reg(id,l,SCN.page(id),id.toUpperCase()));
reg('l07','人机协同联动',F.l07,'L07');reg('l09','联动预案库与动作分档',L09.page,'L09');reg('l10','联动成效分析',pg(linkage,'analysis'),'L10');
reg('l09p','预案详情',L09.detail);reg('lsedit','编辑预案',SCN.edit);reg('lsrec','执行记录',SCN.records);reg('lsrun','执行详情',SCN.run);
reg('b09','应急总览',EM.overview);reg('esc','应急处置台',EM.console);
reg('r01','应急事件一键启动',pg(emergency,'events'),'R01');reg('r02','GIS 图上指挥',pg(emergency,'command'),'R02');reg('r03','应急人员与持证台账',F.r03,'R03');reg('r04','应急物资与装备台账',F.r04,'R04');
reg('r05','应急预案管理',pg(emergency,'plans'),'R05');reg('r06','应急演练计划管理',pg(emergency,'drills'),'R06');reg('r07','重点财产影响评估',X.impact.render,'R07');reg('r08','就近资源推荐调度',pg(emergency,'resource'),'R08');reg('r09','外部救援联动',X.external.render,'R09');reg('r10','事件报送、调查与时间线复盘',pg(emergency,'review'),'R10');
reg('a-org','组织与岗位',AD.org);reg('a-data','数据与接入',AD.data);reg('a-chain','消息与责任链',AD.chain);reg('a-auth','授权与审计',AD.auth);reg('a-plat','平台运维管理',pg(supervise,'platform'));
reg('a-obj','统一对象目录',X.objects.render);reg('a-task','统一任务中心',X.tasks.render);reg('a-rule','规则、预案与处置卡目录',X.rulesDir.render);

/* ---------- 一级导航与二级菜单 ---------- */
const SC=[{s:'S01',l:'全域安消态势（驾驶舱）',ext:true},
 {s:'S02',l:'现场监测与设备运行',c:'集中监控中心',items:['b02','seat','m02','m01',{g:'专业分系统监测',p:['m03','m04','m05','m06','m07','m08','m09']}]},
 {s:'S03',l:'人员准入与在岗履职',c:'集中管控运维中心',items:['b03','q03','o01','o05','o06']},
 {s:'S04',l:'财产设备与物资保障',c:'集中管控运维中心',items:['b04','q04','o02','o03','o04','o09','o10','o11','o12']},
 {s:'S05',l:'巡检与特殊作业',c:'集中管控运维中心',items:['b05','q05','o07','o08']},
 {s:'S06',l:'风险预警与隐患治理',c:'集中预警中心',items:['b06','cases','haz',{g:'告警治理与配置',p:['w01','w02','w04','w05']},{g:'风险研判与预警',p:['w03','w07','w08','w09']}]},
 {s:'S07',l:'监管考核与运营评价',c:'监管考核中心',items:['b07','q07','g00',{g:'运行与数据监管',p:['g01','g02']},{g:'人员与资源监管',p:['g03','g04','g05','g06','g09']},{g:'整改与事件闭环监管',p:['g07','g08']},{g:'综合考核与分析',p:['g10','g11']}]},
 {s:'S08',l:'安消联动响应',c:'联动编排中心',items:['b08',{g:'联动预案管理',p:['l01','l09']},{g:'联动场景管理',p:['l03','l04','l05','l06','l07']},{g:'联动执行管理',p:['l02','l08']},'l10']},
 {s:'S09',l:'应急指挥调度',c:'应急指挥调度中心',items:['b09','esc',{g:'应急响应与指挥',p:['r01','r02','r07']},{g:'应急资源管理与调度',p:['r03','r04','r08']},{g:'预案与演练管理',p:['r05','r06']},{g:'外部协同与事件复盘',p:['r09','r10']}]}];
const CT=[{c:'集中监控中心',d:'看现场',items:['b02','seat','m02','m01','m03','m04','m05','m06','m07','m08','m09']},
 {c:'集中预警中心',d:'判风险',items:['b06','cases','w06','haz','w01','w02','w03','w04','w05','w07','w08','w09']},
 {c:'集中管控运维中心',d:'做控制',items:['b03','b04','b05','o01','o02','o03','o04','o05','o06','o07','o08','o09','o10','o11','o12']},
 {c:'联动编排中心',d:'编联动',items:['b08','l01','l02','l03','l04','l05','l06','l07','l08','l09','l10']},
 {c:'应急指挥调度中心',d:'抓指挥',items:['b09','esc','r01','r02','r03','r04','r05','r06','r07','r08','r09','r10']},
 {c:'监管考核中心',d:'管质量',items:['b07','q07','g00','g01','g02','g03','g04','g05','g06','g07','g08','g09','g10','g11','g12']}];
const MSGC=[['all','全部消息'],['urgent','紧急提醒'],['sign','待签收'],['cc','抄送通知'],['sys','系统通知']];
const SYS=['a-org','a-data','a-chain','a-auth','a-plat','a-obj','a-task','a-rule'];
const WBM=['home','mobile','wbx'];
const TOP=[{k:'cockpit',l:'驾驶舱'},{k:'wb',l:'我的工作台'},{k:'scene',l:'业务场景'},{k:'center',l:'业务中心'},{k:'msg',l:'消息中心'},{k:'sys',l:'系统管理'}];
const flat=items=>items.flatMap(i=>typeof i==='string'?[i]:i.p);
export const sceneOf=id=>{const s=SC.find(s=>s.items&&flat(s.items).includes(id));return s?{s:s.s,l:s.l,c:s.c}:null};
export const centerOf=id=>CT.find(c=>c.items.includes(id));
const HID={case:'cases',alarms:'b02',l09p:'l09',lsrun:null};
const RUNSCENE={};export const setRunScene=(run,sid)=>RUNSCENE[run]=sid;
function anchorOf(id,arg){if(id==='lsedit'||id==='lsrec')return arg||'l03';if(id==='lsrun')return RUNSCENE[arg]||'l03';return HID[id]||id}
function topOf(id){const cur=state.top||'scene';const inTop={wb:WBM.includes(id),scene:!!sceneOf(id),center:!!centerOf(id),msg:id==='msg',sys:SYS.includes(id)};if(inTop[cur])return cur;return['scene','center','wb','sys','msg'].find(k=>inTop[k])||'wb'}

let leave=[];export const onLeave=f=>leave.push(f);
export const go=route=>{location.hash='#/'+route};
const open=new Set(),closed=new Set();let lastAnchor=null;
const cntOf=id=>{const n=id==='home'?openCases().filter(e=>mine(e)).length:id==='seat'?CASES.filter(e=>e.stage==='待核实').length:id==='cases'?CASES.filter(e=>e.stage==='待研判').length:id==='esc'?CASES.filter(e=>e.resp&&e.resp.st==='响应中').length:0;return n?`<b class="cnt num">${n}</b>`:''};
export const mine=e=>({mon:['待核实'],judge:['待研判','待复核'],disp:['处置中'],field:['处置中'],cmd:['处置中']}[state.role]||['待研判','处置中']).includes(e.stage)&&(state.role!=='cmd'||e.resp);
const ICO={board:'<path d="M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z"/>',work:'<path d="M4 6h16M4 12h16M4 18h10"/>',page:'<circle cx="12" cy="12" r="2"/>'};
const lk=(id,cur,cls='')=>{const p=P[id];return`<a href="#/${id}" class="${id===cur?'on':''} ${cls}"><span>${esc(p.l)}</span>${cntOf(id)}</a>`};
const tri=op=>`<i class="tri ${op?'up':''}"></i>`;
const isOpen=(k,on)=>on?!closed.has(k):open.has(k);
const grp=(i,cur,key)=>{const on=i.p.includes(cur);const op=isOpen(key,on);return`<div class="sgp ${on?'cur':''} ${op?'open':''}"><button class="sg" data-sc="${key}"><span>${i.g}</span>${tri(op)}</button>${op?`<div class="sg-b">${i.p.map(id=>lk(id,cur,'l3')).join('')}</div>`:''}</div>`};
const WBF=[['todo','我的待办','list'],['done','今日已办','check'],['soon','即将超时','clock'],['over','已超时','alert'],['follow','我关注的','star'],['shift','本班未结','swap']];
const WBI={list:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',check:'<path d="M20 6 9 17l-5-5"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',alert:'<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17h.01"/>',star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',swap:'<path d="M4 8h13l-3-3M20 16H7l3 3"/>',phone:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>'};
const wbi=k=>`<svg class="mi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${WBI[k]}</svg>`;
function side(cur,top,arg){let h='';
  if(top==='wb'){const C=WB5.counts();const f=cur==='home'?(arg||'todo'):null;h=`<div class="sh">我的工作台</div>`+WBF.map(([k,l,ic])=>`<a href="#/home/${k}" class="${f===k?'on':''}">${wbi(ic)}<span>${l}</span>${C[k]?`<b class="cnt num ${k==='over'?'r':''}">${C[k]}</b>`:''}</a>`).join('')+`<div class="sdiv"></div><a href="#/mobile" class="${cur==='mobile'?'on':''}">${wbi('phone')}<span>移动端（现场执行）</span></a>`}
  else if(top==='msg')h=`<div class="sh">消息中心</div>`+MSGC.map(([k,l])=>`<a href="#/msg/${k}" class="${cur==='msg'&&(arg||'all')===k?'on':''}"><span>${l}</span>${k==='all'||k==='urgent'?`<b class="cnt num">${MSG.count(k)}</b>`:''}</a>`).join('');
  else if(top==='sys')h=`<div class="sh">系统管理</div>`+SYS.map(id=>lk(id,cur)).join('');
  else if(top==='scene'){h=`<div class="sh">业务场景</div>`;SC.forEach(s=>{if(s.ext){h+=`<a class="sc-ext" href="${COCKPIT}" target="_blank"><span>${s.l}</span><i class="extm">↗</i></a>`;return}
      const on=flat(s.items).includes(cur);const op=isOpen(s.s,on);
      h+=`<div class="sc-it ${on?'cur':''} ${op?'open':''}"><button data-sc="${s.s}"><span>${s.l}</span>${tri(op)}</button>${op?`<div class="sub">${s.items.map(i=>typeof i==='string'?lk(i,cur):grp(i,cur,s.s+'/'+i.g)).join('')}</div>`:''}</div>`})}
  else{h=`<div class="sh">业务中心</div>`;CT.forEach(c=>{const on=c.items.includes(cur);const op=isOpen(c.c,on);h+=`<div class="sc-it ${on?'cur':''} ${op?'open':''}"><button data-sc="${c.c}"><span>${c.c}</span>${tri(op)}</button>${op?`<div class="sub">${c.items.map(id=>lk(id,cur)).join('')}</div>`:''}</div>`})}
  $('#side').innerHTML=h;$$('[data-sc]',$('#side')).forEach(b=>b.onclick=()=>{const k=b.dataset.sc;const on=b.parentElement.classList.contains('cur');if(on){closed.has(k)?closed.delete(k):closed.add(k)}else{open.has(k)?open.delete(k):open.add(k)}side(cur,top,arg)})}
function tnav(top){$('#tnav').innerHTML=TOP.map(t=>t.k==='cockpit'?`<a href="${COCKPIT}" target="_blank" class="tn ext">${t.l}<i>↗</i></a>`:`<a class="tn ${t.k===top?'on':''}" data-t="${t.k}">${t.l}</a>`).join('');
  $$('[data-t]',$('#tnav')).forEach(a=>a.onclick=()=>{const k=a.dataset.t;state.top=k;const first={wb:'home',scene:'b02',center:'seat',msg:'msg/all',sys:'a-org'}[k];if(cur().id===first.split('/')[0]&&k!=='msg'){render();return}go(first)})}
function crumbs(id,arg,top,anchor){const T=TOP.find(t=>t.k===top).l;const L=[[T,null]];
  if(top==='scene'){const s=SC.find(s=>s.items&&flat(s.items).includes(anchor));if(s){L.push([s.l,flat(s.items)[0]]);const g=s.items.find(i=>typeof i!=='string'&&i.p.includes(anchor));if(g)L.push([g.g,null])}}
  if(top==='center'){const c=centerOf(anchor);if(c)L.push([c.c,c.items[0]])}
  if(id==='wbx'){L.push(['统一业务办理',null]);$('#bc').innerHTML=L.map(([t,r],i)=>i===L.length-1?`<b>${esc(t)}</b>`:`<span>${esc(t)}</span>`).join('<i>/</i>');return}
  if(id==='home'){L.push([({todo:'我的待办',done:'今日已办',soon:'即将超时',over:'已超时',follow:'我关注的',shift:'本班未结'})[arg]||'我的待办',null]);$('#bc').innerHTML=L.map(([t,r],i)=>i===L.length-1?`<b>${esc(t)}</b>`:`<span>${esc(t)}</span>`).join('<i>/</i>');return}
  if(top==='msg'){L.push([MSGC.find(m=>m[0]===(arg||'all'))[1],null])}
  else if(anchor!==id||id==='lsedit'||id==='lsrec'){L.push([P[anchor].l,anchor]);L.push([P[id].l+(id==='case'||id==='lsrun'||id==='l09p'?` · ${arg||''}`:''),null])}
  else L.push([P[id].l,null]);
  $('#bc').innerHTML=L.map(([t,r],i)=>i===L.length-1?`<b>${esc(t)}</b>`:r?`<a href="#/${r}">${esc(t)}</a>`:`<span>${esc(t)}</span>`).join('<i>/</i>')}

/* ---------- 顶栏右侧与工具条 ---------- */
$('#scopeSel').innerHTML=`<option>云南电网 · 全省</option>`+CITIES.map(c=>`<option>${esc(c.name)}</option>`).join('');
$('#scopeSel').onchange=e=>toast(`范围已切换为「${e.target.value}」。紧急事件在授权范围内仍单独提醒，不因筛选隐藏`);
$('#roleSel').innerHTML=ROLES.map(r=>`<option value="${r.id}">${esc(r.name)}</option>`).join('');$('#roleSel').value=state.role;
$('#roleSel').onchange=e=>{state.role=e.target.value;toast(`已切换为「${role().name}」：待办、可办动作随岗位变化`);render()};
$('#sideTg').onclick=()=>{document.body.classList.toggle('side-off');state.sideUser=true;dispatchEvent(new Event('resize'))};
$('#bell').onclick=()=>go('msg/all');$('#emgPill').onclick=()=>go('esc');
const gi=$('#gsearch'),gr=$('#gres');
gi.oninput=()=>{const q=gi.value.trim().toUpperCase();if(!q){gr.classList.remove('on');return}
  const R=[...CASES.filter(e=>(e.id+e.title+e.site.name+(e.warn?.id||'')+e.tasks.map(t=>t.id).join('')+e.obj).toUpperCase().includes(q)).slice(0,6).map(e=>({k:'事件',t:`${e.id} · ${e.site.name} ${e.title}`,go:'case/'+e.id})),
    ...SITES.filter(s=>s.name.includes(gi.value.trim())).slice(0,3).map(s=>({k:'场所',t:s.name,go:'o04'})),...PEOPLE.filter(p=>p.name===gi.value.trim()).slice(0,3).map(p=>({k:'人员',t:`${p.name} · ${p.job}`,go:'o01'}))];
  gr.innerHTML=R.length?R.map(r=>`<a data-g="${r.go}"><em>${r.k}</em>${esc(r.t)}</a>`).join(''):'<div class="nr">无匹配结果。可输入事件号 E-、任务号 T-、站点或人员姓名</div>';gr.classList.add('on');
  $$('[data-g]',gr).forEach(a=>a.onmousedown=()=>{go(a.dataset.g);gi.value='';gr.classList.remove('on')})};
gi.onblur=()=>setTimeout(()=>gr.classList.remove('on'),150);gi.onkeydown=e=>{if(e.key==='Enter'){const a=gr.querySelector('[data-g]');if(a){go(a.dataset.g);gi.value='';gr.classList.remove('on')}}};
function header(){$('#avatar').textContent=role().user[0];$('#uname').textContent=role().user;const n=MSG.count('unread');$('#bellCnt').textContent=n;$('#bellCnt').style.display=n?'':'none';
  const k=CASES.filter(e=>e.resp&&e.resp.st==='响应中').length;$('#emgCnt').textContent=k;$('#emgPill').classList.toggle('off',!k);
  $('#shift').innerHTML=`<i></i><span>白班 08:00–16:00</span>`}
export function refreshBadges(){header();const c=cur();side(anchorOf(c.id,c.arg),topOf(anchorOf(c.id,c.arg)),c.arg)}
const ALIAS={'common/tasks':'a-task','emergency/command':'r02','emergency/drills':'r06','emergency/events':'r01','emergency/external':'r09','emergency/resource':'r08','emergency/review':'r10','linkage/editor':'l01','linkage/monitor':'l08','linkage/plans':'l09','linkage/robot':'l07','monitor/fire':'m03','monitor/seat':'seat','monitor/video':'m01','monitor/gis':'m02','monitor/water':'m04','ops/auth':'o05','ops/command':'o12','ops/ctl-fire':'o09','ops/duty':'o06','ops/hotwork':'o08','ops/material':'o03','ops/people':'o01','ops/place':'o04','ops/prop':'o02','ops/task':'o07','supervise/assess':'g10','supervise/data':'g02','supervise/run':'g01','supervise/sup-event':'g08','warn/analysis':'w07','warn/desk':'w06','warn/events':'cases','warn/hazard':'haz','warn/rules':'w04','warn/push':'w05'};
function cur(){const raw=location.hash.replace(/^#\/?/,'');if(ALIAS[raw])history.replaceState(null,'','#/'+ALIAS[raw]);const [id,...rest]=(ALIAS[raw]||raw||'home').split('/');const arg=rest.length?decodeURIComponent(rest.join('/')):undefined;return{id:P[id]?id:'home',arg}}
function render(){leave.forEach(f=>{try{f()}catch(e){}});leave=[];closeDrawer();const {id,arg}=cur();const p=P[id];const anchor=anchorOf(id,arg);const top=topOf(anchor);state.top=top;
  if(anchor!==lastAnchor){open.clear();closed.clear();lastAnchor=anchor}document.body.classList.toggle('wb-full',top==='wb');tnav(top);side(anchor,top,arg);crumbs(id,arg,top,anchor);header();const main=$('#main');main.scrollTop=0;main.innerHTML='';
  if(id==='l01'&&!state.sideUser){document.body.classList.add('side-off');onLeave(()=>{if(!state.sideUser)document.body.classList.remove('side-off')})}
  p.render(main,{go,onLeave,refreshBadges,arg,sceneOf,centerOf,P,setRunScene});const sc=sceneOf(anchor);document.title=`${p.l}${sc?' · '+sc.l:''} · 安消集约化管理平台`}
addEventListener('hashchange',render);ensureWbx();
if(!location.hash)history.replaceState(null,'','#/home');
render();

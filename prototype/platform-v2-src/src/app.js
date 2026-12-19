import {$,$$,esc,toast,closeDrawer} from './ui.js';
import {ROLES,state,role,todos,msgs} from './store.js';
import workbench from './pages/workbench.js';
import monitor from './pages/monitor.js';
import inspect from './pages/inspect.js';
import warn from './pages/warn.js';
import ops from './pages/ops.js';
import linkage from './pages/linkage.js';
import emergency from './pages/emergency.js';
import supervise from './pages/supervise.js';
import B from './pages/boards.js';
import X from './pages/extra.js';
import {seat,register} from './pages/seat.js';
import {ctlPage} from './pages/devctl.js';
import {openDossier} from './pages/dossier.js';

export const COCKPIT='安消综合驾驶舱_V6.html';
const pg=(m,k,l)=>{const p=m.pages.find(x=>x.k===k);if(!p)throw new Error('page '+m.key+'/'+k);return{...p,l:l||p.l}};
const G=t=>({grp:t});
const MODS=[
 {key:'workbench',label:'工作台',numbered:true,pages:[...workbench.pages,X.follow],note:workbench.note},
 {key:'monitor',label:'集中监控中心',pages:[G('现场监测与设备运行'),B.monitor,{k:'seat',l:'值班坐席台',render:seat,cnt:X.seatCnt},pg(monitor,'video'),pg(monitor,'gis'),G('分系统监测'),pg(monitor,'fire'),pg(monitor,'water'),pg(monitor,'elec','电气火灾与可燃气体监测'),pg(monitor,'perim'),pg(monitor,'access'),pg(monitor,'key'),pg(monitor,'ess'),G('事件'),{k:'register',l:'异常事件登记',render:register}],note:'看现场：发现 · 核实 · 登记。只判断“是不是真的”，定级与派单交给集中预警中心。'},
 {key:'warn',label:'集中预警中心',pages:[G('风险预警与隐患治理'),B.warn,pg(warn,'desk'),pg(warn,'events'),pg(warn,'prm'),pg(warn,'analysis'),pg(warn,'trend'),pg(warn,'hazard','隐患治理'),G('配置'),pg(warn,'rules'),pg(warn,'push')],note:'判风险：研判 · 分级 · 预警。预警关闭必须经过复核。'},
 {key:'ops',label:'集中管控运维中心',pages:[G('人员准入与在岗履职'),B.people,pg(ops,'people'),pg(ops,'auth'),pg(inspect,'duty'),G('财产设备与物资保障'),B.asset,pg(ops,'prop'),pg(ops,'material'),pg(ops,'place'),G('巡检与特殊作业'),B.work,pg(inspect,'task'),pg(inspect,'hotwork','特殊作业（动火）全过程'),pg(inspect,'analysis'),G('设备管控（人工授权操作单台设备）'),{k:'ctl-fire',l:'消防主机远程控制',render:ctlPage('fire')},{k:'ctl-perim',l:'周界围栏布撤防',render:ctlPage('perim')},{k:'ctl-gate',l:'门禁道闸远程控制',render:ctlPage('gate')},pg(ops,'command')],note:'做控制：管理 · 操作 · 运维。高风险指令需双人复核并回读结果。'},
 {key:'linkage',label:'联动编排中心',pages:[G('安消联动响应'),B.linkage,pg(linkage,'editor'),pg(linkage,'plans'),pg(linkage,'cards','处置卡与岗位任务'),pg(linkage,'monitor'),X.robot,pg(linkage,'analysis')],note:'编联动：按预设规则自动协同多台设备。喷淋、气体灭火等安全联锁动作仅监测或人工确认。'},
 {key:'emergency',label:'应急指挥调度中心',pages:[G('应急指挥调度'),B.emergency,pg(emergency,'events','应急事件（一键启动）'),pg(emergency,'command','图上指挥'),pg(emergency,'resource','就近资源推荐调度'),X.impact,X.external,X.roster,G('预案与演练'),pg(emergency,'plans'),pg(emergency,'drills','应急演练管理'),pg(emergency,'review','报送调查与复盘')],note:'抓指挥：只承接已升级的应急事件，日常告警不进入本中心。'},
 {key:'supervise',label:'监管考核中心',pages:[G('监管考核与运营评价'),B.supervise,pg(supervise,'run'),pg(supervise,'data'),X.supPerson,X.supAsset,X.supMat,X.supDuty,X.supHazard,X.supEvent,X.supHealth,G('评价'),pg(supervise,'assess'),pg(supervise,'report')],note:'管质量：只读汇聚、督办，不直接改业务数据。'},
 {key:'common',label:'公共能力',pages:[X.dossierPage,X.objects,X.tasks,X.rulesDir,X.audit,X.roles,pg(supervise,'platform','平台运维')],note:'统一对象 · 统一事件 · 统一任务 · 统一规则与预案 · 统一消息与审计。'}];
let leave=[];export const onLeave=f=>leave.push(f);
export const go=route=>{location.hash='#/'+route};

$('#backCockpit').href=COCKPIT;
const first=m=>m.pages.find(p=>!p.grp);
$('#menu').innerHTML=MODS.map(m=>`<a href="#/${m.key}/${first(m).k}" data-m="${m.key}">${esc(m.label)}</a>`).join('');
$('#gsearch').onkeydown=e=>{if(e.key==='Enter'){const v=e.target.value.trim();if(v)openDossier(v)}};
$('#roleSel').innerHTML=ROLES.map(r=>`<option value="${r.id}">${esc(r.user)} · ${esc(r.name)}</option>`).join('');
$('#roleSel').onchange=e=>{state.role=e.target.value;toast(`已切换为「${role().name}」视角，待办、任务与可操作按钮随权限变化`);render()};
$('#bell').onclick=()=>go('workbench/msg');

function header(){$('#avatar').textContent=role().user[0];const n=msgs().filter(m=>!m.read).length;$('#bellCnt').textContent=n>99?'99+':n;$('#bellCnt').style.display=n?'':'none'}
export function refreshBadges(){header();const m=cur();if(m&&m.mod.key==='workbench')side(m.mod,m.page)}
function cur(){const [mk,pk]=(location.hash.replace(/^#\/?/,'')||'workbench/todo').split('/');const mod=MODS.find(m=>m.key===mk)||MODS[0];const page=mod.pages.find(p=>p.k===pk)||first(mod);return{mod,page}}
function side(mod,page){$('#side').innerHTML=`<h3>${esc(mod.label)}</h3>${mod.pages.filter(p=>!p.sep).map((p,i)=>p.grp?`<div class="grp">${esc(p.grp)}</div>`:`<a href="#/${mod.key}/${p.k}" class="${p===page?'on':''}">${mod.numbered?`<span class="no num">${String(i+1).padStart(2,'0')}</span>`:''}${p.board?'<i class="bdi"></i>':''}<span>${esc(p.l)}</span>${p.cnt?`<span class="cnt num">${p.cnt()}</span>`:''}</a>`).join('')}${mod.note?`<div class="sep"></div><div class="note">${mod.note}</div>`:''}`}
function render(){leave.forEach(f=>{try{f()}catch(e){}});leave=[];closeDrawer();
  const {mod,page}=cur();$$('#menu a').forEach(a=>a.classList.toggle('on',a.dataset.m===mod.key));side(mod,page);header();
  const main=$('#main');main.scrollTop=0;main.innerHTML='';page.render(main,{go,onLeave,refreshBadges});document.title=`${page.l} · ${mod.label} · 安消集约化管理平台`}
addEventListener('hashchange',render);
if(!location.hash)history.replaceState(null,'','#/workbench/todo');
render();

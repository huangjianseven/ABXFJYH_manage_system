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

export const COCKPIT='安消综合驾驶舱_V3_云南.html';
const MODS=[workbench,monitor,inspect,warn,ops,linkage,emergency,supervise];
let leave=[];export const onLeave=f=>leave.push(f);
export const go=route=>{location.hash='#/'+route};

$('#backCockpit').href=COCKPIT;
$('#menu').innerHTML=MODS.map(m=>`<a href="#/${m.key}/${m.pages[0].k}" data-m="${m.key}">${esc(m.label)}</a>`).join('');
$('#roleSel').innerHTML=ROLES.map(r=>`<option value="${r.id}">${esc(r.user)} · ${esc(r.name)}</option>`).join('');
$('#roleSel').onchange=e=>{state.role=e.target.value;toast(`已切换为「${role().name}」视角，待办、任务与可操作按钮随权限变化`);render()};
$('#bell').onclick=()=>go('workbench/msg');

function header(){$('#avatar').textContent=role().user[0];const n=msgs().filter(m=>!m.read).length;$('#bellCnt').textContent=n>99?'99+':n;$('#bellCnt').style.display=n?'':'none'}
export function refreshBadges(){header();const m=cur();if(m&&m.mod.key==='workbench')side(m.mod,m.page)}
function cur(){const [mk,pk]=(location.hash.replace(/^#\/?/,'')||'workbench/todo').split('/');const mod=MODS.find(m=>m.key===mk)||MODS[0];const page=mod.pages.find(p=>p.k===pk)||mod.pages[0];return{mod,page}}
function side(mod,page){$('#side').innerHTML=`<h3>${esc(mod.label)}</h3>${mod.pages.map((p,i)=>p.sep?'<div class="sep"></div>':`<a href="#/${mod.key}/${p.k}" class="${p===page?'on':''}">${mod.numbered?`<span class="no num">${String(i+1).padStart(2,'0')}</span>`:''}<span>${esc(p.l)}</span>${p.cnt?`<span class="cnt num">${p.cnt()}</span>`:''}</a>`).join('')}${mod.note?`<div class="sep"></div><div class="note">${mod.note}</div>`:''}`}
function render(){leave.forEach(f=>{try{f()}catch(e){}});leave=[];closeDrawer();
  const {mod,page}=cur();$$('#menu a').forEach(a=>a.classList.toggle('on',a.dataset.m===mod.key));side(mod,page);header();
  const main=$('#main');main.scrollTop=0;main.innerHTML='';page.render(main,{go,onLeave,refreshBadges});document.title=`${page.l} · ${mod.label} · 安消集约化管理平台`}
addEventListener('hashchange',render);
if(!location.hash)history.replaceState(null,'','#/workbench/todo');
render();

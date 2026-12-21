// 统一业务办理引擎（九大场景专项表单：督办、准入、物资、动火、巡检规划、AI 排班……）
// 引擎常驻运行，办理区在平台“我的工作台”内原位呈现；待办 / 已办通过 WBX 桥接与平台统一计数。
import SRC64 from './wbx_src.html';
const SRC0=(()=>{const b=atob(SRC64);const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new TextDecoder('utf-8').decode(u)})();
import {role,SITES,CITIES} from '../store.js';
/* 统一业务数据：办理引擎中的业务场所对齐平台场所台账（同一套场所 / 设备 / 监测数据），办理时可直接调用场景中心能力 */
const PMAP=[[/(?:\d+kV ?)?草铺变电站/g,'昆明','sub'],[/(?:\d+kV ?)?呈贡变电站/g,'昆明','sub'],[/(?:\d+kV ?)?越州变电站/g,'曲靖','sub'],[/(?:\d+kV ?)?马塘变电站/g,'文山','sub'],[/昭通应急物资库/g,'昭通','wh'],[/储能站(?= 2 号储能舱|运维班)/g,'楚雄','ess'],[/(?:\d+kV ?)?大理变电站/g,'大理','sub'],[/(?:\d+kV ?)?昌宁变电站/g,'保山','sub']];
const TY={sub:s=>/变电站/.test(s.type),wh:s=>s.type==='物资仓库',ess:s=>s.type==='储能电站'};
export const PLACE_MAP={};
function align(src){const used=new Set();return PMAP.reduce((t,[re,city,ty])=>{const inCity=s=>CITIES[s.ci]&&String(CITIES[s.ci].name).startsWith(city);
  const cand=SITES.filter(s=>TY[ty](s)&&!used.has(s));const s=cand.find(x=>inCity(x)&&x.dev&&Object.keys(x.dev).length)||cand.find(inCity)||cand[0];if(!s)return t;used.add(s);PLACE_MAP[re.source]=s;return t.replace(re,s.name)},src)}
let SRC=null;
let host=null,frame=null,api=null,timer=null,slotEl=null;const subs=new Set();
window.__wbxReady=a=>{api=a;try{api.setUser(role().user)}catch(e){}[...subs].forEach(f=>f())};
window.__wbxChanged=()=>[...subs].forEach(f=>{try{f()}catch(e){}});
export const onWbx=f=>{subs.add(f);return()=>subs.delete(f)};
export const wbx=()=>api;
export function ensureWbx(){if(host)return;host=document.createElement('div');host.id='wbxHost';host.style.display='none';
  frame=document.createElement('iframe');frame.title='统一业务办理';if(SRC===null){try{SRC=align(SRC0)}catch(e){SRC=SRC0}}frame.srcdoc=SRC;host.appendChild(frame);document.body.appendChild(host)}
let paused=false;export function setEngineVisible(v){paused=!v;place()}
function place(){if(!host||!slotEl||!slotEl.isConnected){hide();return}if(paused){host.style.display='none';return}const r=slotEl.getBoundingClientRect();Object.assign(host.style,{display:'block',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'})}
function hide(){clearInterval(timer);timer=null;slotEl=null;window.__wbxBack=null;if(host)host.style.display='none';try{api&&api.embed(false)}catch(e){}}
/** 在工作台内原位挂载办理区：arg = WB-xxx（办理）| rec=REC-…（已办详情）| done */
export function mountEngine(slot,arg,onBack){ensureWbx();paused=false;slotEl=slot;clearInterval(timer);timer=setInterval(place,300);requestAnimationFrame(place);
  const run=()=>{try{api.embed(true);if(/^WB-/.test(arg))api.open(arg);else if(String(arg).startsWith('rec='))api.record(arg.slice(4));else api.page(arg||'done')}catch(e){}};
  window.__wbxBack=()=>{hide();onBack&&onBack()};if(api)run();else{const off=onWbx(()=>{off();run()})}return hide}
const PRI={紧急:1,重要:2,一般:3};
const parseDue=s=>{const m=String(s||'').match(/(\d+)-(\d+)\s+(\d+):(\d+)/);const n=new Date();return m?new Date(n.getFullYear(),+m[1]-1,+m[2],+m[3],+m[4]):new Date(n.getTime()+864e5)};
const parseAt=s=>{const d=new Date(String(s).replace(/\//g,'-').replace(' ','T'));return isNaN(d)?new Date():d};
/* WB-002（水泵房压力异常）已由平台原生流程承载（调用场景中心消防水系统能力），此处不重复列出 */
const SL=(id,x)=>id==='WB-011'&&x==='AI排班方案生成'?'排班方案生成':x;
export function wbxPending(){if(!api)return[];return api.pending().filter(t=>t.id!=='WB-002').map(t=>({lv:PRI[t.priority]||3,site:t.place,title:t.title,id:t.id,owner:role().user,st:SL(t.id,t.stage),due:parseDue(t.due),act:'办理',op:'办理',src:'业务办理',biz:t.scene,co:/协同|联动|会商/.test(t.steps.join('')),wbx:true}))}
export function wbxDone(){if(!api)return[];return api.records().filter(r=>r.taskId!=='WB-002').map(r=>({lv:PRI[r.priority]||3,site:r.place,title:`${r.title} · ${SL(r.taskId,r.stage)}`,src:'业务办理',biz:r.scene,st:'已完成',res:r.outcome,owner:r.handler,at:parseAt(r.handledAt),wbxRec:r.recordId}))}

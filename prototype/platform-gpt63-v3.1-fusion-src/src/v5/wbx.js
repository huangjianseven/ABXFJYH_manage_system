// 统一业务办理引擎（九大场景专项表单：督办、准入、物资、动火、巡检规划、AI 排班……）
// 引擎常驻运行，办理区在平台“我的工作台”内原位呈现；待办 / 已办通过 WBX 桥接与平台统一计数。
import SRC64 from './wbx_src.html';
const SRC=(()=>{const b=atob(SRC64);const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new TextDecoder('utf-8').decode(u)})();
import {role} from '../store.js';
let host=null,frame=null,api=null,timer=null,slotEl=null;const subs=new Set();
window.__wbxReady=a=>{api=a;try{api.setUser(role().user)}catch(e){}[...subs].forEach(f=>f())};
window.__wbxChanged=()=>[...subs].forEach(f=>{try{f()}catch(e){}});
export const onWbx=f=>{subs.add(f);return()=>subs.delete(f)};
export const wbx=()=>api;
export function ensureWbx(){if(host)return;host=document.createElement('div');host.id='wbxHost';host.style.display='none';
  frame=document.createElement('iframe');frame.title='统一业务办理';frame.srcdoc=SRC;host.appendChild(frame);document.body.appendChild(host)}
function place(){if(!host||!slotEl||!slotEl.isConnected){hide();return}const r=slotEl.getBoundingClientRect();Object.assign(host.style,{display:'block',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'})}
function hide(){clearInterval(timer);timer=null;slotEl=null;window.__wbxBack=null;if(host)host.style.display='none';try{api&&api.embed(false)}catch(e){}}
/** 在工作台内原位挂载办理区：arg = WB-xxx（办理）| rec=REC-…（已办详情）| done */
export function mountEngine(slot,arg,onBack){ensureWbx();slotEl=slot;clearInterval(timer);timer=setInterval(place,300);requestAnimationFrame(place);
  const run=()=>{try{api.embed(true);if(/^WB-/.test(arg))api.open(arg);else if(String(arg).startsWith('rec='))api.record(arg.slice(4));else api.page(arg||'done')}catch(e){}};
  window.__wbxBack=()=>{hide();onBack&&onBack()};if(api)run();else{const off=onWbx(()=>{off();run()})}return hide}
const PRI={紧急:1,重要:2,一般:3};
const parseDue=s=>{const m=String(s||'').match(/(\d+)-(\d+)\s+(\d+):(\d+)/);const n=new Date();return m?new Date(n.getFullYear(),+m[1]-1,+m[2],+m[3],+m[4]):new Date(n.getTime()+864e5)};
const parseAt=s=>{const d=new Date(String(s).replace(/\//g,'-').replace(' ','T'));return isNaN(d)?new Date():d};
/* WB-002（水泵房压力异常）已由平台原生流程承载（调用场景中心消防水系统能力），此处不重复列出 */
const SL=(id,x)=>id==='WB-011'&&x==='AI排班方案生成'?'排班方案生成':x;
export function wbxPending(){if(!api)return[];return api.pending().filter(t=>t.id!=='WB-002').map(t=>({lv:PRI[t.priority]||3,site:t.place,title:t.title,id:t.id,owner:role().user,st:SL(t.id,t.stage),due:parseDue(t.due),act:'办理',op:'办理',src:'业务办理',biz:t.scene,co:/协同|联动|会商/.test(t.steps.join('')),wbx:true}))}
export function wbxDone(){if(!api)return[];return api.records().filter(r=>r.taskId!=='WB-002').map(r=>({lv:PRI[r.priority]||3,site:r.place,title:`${r.title} · ${SL(r.taskId,r.stage)}`,src:'业务办理',biz:r.scene,st:'已完成',res:r.outcome,owner:r.handler,at:parseAt(r.handledAt),wbxRec:r.recordId}))}

import * as THREE from 'three';
import {SITES,CITIES,COUNTIES,ALARMS,MAJOR,ROLES,EMG,isOpen,alarmStat,devStat,NOW} from './model.js';
import {state,set,onChange,role,inScope,scopeName} from './state.js';
import {$,$$,esc,fit,SCALE,hideTip,toast,fmtTS} from './ui.js';
import {render,update,setCtx} from './views.js';
import {setRefresh,alarmDetail,majorDetail,siteCard,videoModal,setFeed} from './detail.js';
import {createTwin} from './twin3d.js';

fit();addEventListener('resize',()=>{fit();setTimeout(twinSize,60)});
const main=$('main');

/* ---------------- 三维孪生（仅从场所进入） ---------------- */
let R3=null,T=null,wrap=null,raf=0;
function initTwin(){wrap=document.createElement('div');wrap.className='twrap';
  wrap.innerHTML=`<div class="tv"></div><div class="lbl-layer"></div>
    <div class="ov tlay"><div class="t" id="twinName">场所三维</div><div class="mut" style="font-size:12px;margin-bottom:4px">建筑 · 设备 · 管网 · 水源 · 疏散通道</div>${[['build','建筑设施'],['equip','电力设备'],['pipe','消防管网'],['water','消防水源'],['evac','疏散通道'],['zone','风险四色'],['cam','视频点位']].map(([k,n])=>`<label><input type="checkbox" data-tl="${k}" checked>${n}</label>`).join('')}</div>
    <div class="ov" id="info3d"></div>
    <div class="tbtns"><button class="tbtn" data-back>‹ 返回地图</button><button class="tbtn" data-tour aria-pressed="false">漫游巡检</button><button class="tbtn" data-reset>复位视角</button></div>
    <div class="twtag">场所数字孪生 · 模型为示意</div>`;
  $('#stage').appendChild(wrap);wrap.style.display='none';
  R3=new THREE.WebGLRenderer({antialias:true});R3.outputColorSpace=THREE.SRGBColorSpace;R3.toneMapping=THREE.ACESFilmicToneMapping;R3.shadowMap.enabled=true;R3.shadowMap.type=THREE.PCFSoftShadowMap;
  wrap.querySelector('.tv').appendChild(R3.domElement);T=createTwin(R3.domElement,wrap.querySelector('.lbl-layer'));
  wrap.querySelector('.tlay').onchange=e=>T.setLayer(e.target.dataset.tl,e.target.checked);
  wrap.querySelector('[data-back]').onclick=()=>exitSite();
  wrap.querySelector('[data-tour]').onclick=e=>{const b=e.currentTarget,v=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',v);b.textContent=v?'停止漫游':'漫游巡检';T.setTour(v)};
  wrap.querySelector('[data-reset]').onclick=()=>{const b=wrap.querySelector('[data-tour]');if(b.getAttribute('aria-pressed')==='true')b.click();T.home()};
  const dom=R3.domElement,ndc=new THREE.Vector2();let down=null;const toN=e=>{const r=dom.getBoundingClientRect();return ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1)};
  dom.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);dom.addEventListener('pointermove',e=>{if(!e.buttons)T.onMove(toN(e),e)});dom.addEventListener('pointerleave',hideTip);
  dom.addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<5)T.onClick(toN(e));down=null})}
function twinSize(){if(!R3||state.view!=='twin')return;const tb=$('#twinBody');if(!tb)return;const w=tb.clientWidth,h=tb.clientHeight;R3.setPixelRatio(Math.min(2,(devicePixelRatio||1)*Math.max(1,SCALE)));R3.setSize(w,h,false);
  R3.domElement.style.width=w+'px';R3.domElement.style.height=h+'px';T.resize(w,h)}
const clock=new THREE.Clock();
function loop(){if(state.view!=='twin'){raf=0;return}if(feedRestore){raf=requestAnimationFrame(loop);return}const dt=Math.min(.05,clock.getDelta());T.update(clock.elapsedTime,dt);R3.render(T.scene,T.camera);T.labels.render(T.scene,T.camera);raf=requestAnimationFrame(loop)}
let loaded=null;
function enterTwin(s){if(!R3)initTwin();state.view='twin';if(state.site!==s)set({city:s.ci,county:s.ki,site:s});
  $('#twinBody').appendChild(wrap);wrap.style.display='';$('#twinBody').style.display='';$('#mapBody').style.display='none';main.classList.add('twin');
  $('#info3d').style.display='none';T.load(s);loaded=s;twinSize();setTimeout(()=>T.focus(s===EMG?'cab3':null),40);$('#mapEx').innerHTML='<span class="ref">场所三维数字孪生 · 建筑 / 设备 / 管网 / 水源 / 疏散通道</span>';$('#scard').style.display='none';
  if(!raf){clock.getDelta();loop()}}
function exitTwin(){if(state.view!=='twin')return;state.view='map';main.classList.remove('twin');if(wrap){wrap.style.display='none';$('#stage').appendChild(wrap)}
  const tb=$('#twinBody');if(tb){tb.style.display='none';$('#mapBody').style.display=''}}
const enterSite=enterTwin;
function exitSite(){const was=state.view==='twin';exitTwin();state.view='map';$('#mapEx')&&($('#mapEx').innerHTML='<span class="ref">全省 › 州市 › 县区 › 场所</span>');if(!was)return;update();
  if(state.site)siteCard($('#scard'),state.site,{cat:state.topic==='all'?null:state.topic,onEnter:enterSite})}

/* ---------------- 视频画面：由场所三维场景渲染模拟监控画面（部署后替换为实际视频流） ---------------- */
let VR=null,vTok=0;const zoneOn=()=>{const c=wrap&&wrap.querySelector('[data-tl=zone]');return c?c.checked:true};
const CAMS={gate:[[2,5,47],[0,1.5,16]],fence:[[47,6,-33],[-12,1.2,-24]],trans:[[47,7.5,37],[20,3,18]],ess:[[-21,8,7],[12,1.5,-12]],pano:[[58,60,86],[-2,0,2]]};
let feedRestore=null;
setFeed((box,{site,ch,hot})=>{if(!R3)initTwin();if(feedRestore)feedRestore();if(loaded!==site){T.load(site);loaded=site}const tok=++vTok;
  const cam=T.camera,ctl=T.controls,p0=cam.position.clone(),t0=ctl.target.clone(),fov0=cam.fov;const zone0=zoneOn();T.setLayer('zone',false);
  box.innerHTML='';box.appendChild(R3.domElement);const [p,t]=CAMS[ch]||CAMS.pano;const P=new THREE.Vector3(...p),Tg=new THREE.Vector3(...t);const clk=new THREE.Clock();cam.fov=ch==='pano'?40:50;
  feedRestore=()=>{feedRestore=null;cam.position.copy(p0);ctl.target.copy(t0);cam.fov=fov0;cam.updateProjectionMatrix();T.setLayer('zone',zone0);wrap.querySelector('.tv').appendChild(R3.domElement);if(state.view==='twin')twinSize()};
  (function f(){if(tok!==vTok)return;if(!box.isConnected){feedRestore&&feedRestore();return}const w=box.clientWidth||960,h=box.clientHeight||440;R3.setPixelRatio(1);R3.setSize(w,h,false);R3.domElement.style.width=w+'px';R3.domElement.style.height=h+'px';T.resize(w,h);cam.fov=ch==='pano'?40:50;cam.updateProjectionMatrix();
    const e=clk.getElapsedTime();const yaw=Math.sin(e*.12)*.07;const d=P.clone().sub(Tg);d.applyAxisAngle(new THREE.Vector3(0,1,0),yaw);ctl.target.copy(Tg);cam.position.copy(Tg.clone().add(d));cam.lookAt(Tg);
    T.update(e,Math.min(.05,clk.getDelta()));cam.position.copy(Tg.clone().add(d));cam.lookAt(Tg);R3.render(T.scene,cam);requestAnimationFrame(f)})();
  return()=>{vTok++;feedRestore&&feedRestore()}});

/* ---------------- 专题切换与范围 ---------------- */
function setTopic(t){exitTwin();state.view='map';Object.assign(state,{topic:t,lv:null,stg:null,type:null,devCat:null,layers:{},catF:null,stTab:null,focusMajor:null});$$('#topics button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t));render(main);syncSel()}
setCtx({enterSite,exitSite,setTopic});
setRefresh(()=>{update();set({tick:Date.now()})});
$('#topics').onclick=e=>{const b=e.target.closest('button');if(b)setTopic(b.dataset.t)};
const sC=$('#sCity'),sK=$('#sCounty'),sS=$('#sSite');
function syncSel(){sC.innerHTML='<option value="">全部</option>'+CITIES.map(c=>`<option value="${c.i}" ${state.city===c.i?'selected':''}>${c.name}</option>`).join('');
  sK.disabled=state.city==null;sK.innerHTML='<option value="">全部</option>'+(state.city==null?'':COUNTIES.filter(k=>k.city===state.city).map(k=>`<option value="${k.i}" ${state.county===k.i?'selected':''}>${k.name}</option>`).join(''));
  sS.disabled=state.county==null;sS.innerHTML='<option value="">全部</option>'+(state.county==null?'':SITES.filter(s=>s.ki===state.county).map(s=>`<option value="${s.id}" ${state.site===s?'selected':''}>${esc(s.name)}</option>`).join(''))}
sC.onchange=()=>{exitTwin();set({city:sC.value===''?null:+sC.value,county:null,site:null})};sK.onchange=()=>{exitTwin();set({county:sK.value===''?null:+sK.value,site:null})};
sS.onchange=()=>{const s=sS.value===''?null:SITES[+sS.value];set({site:s});if(s)siteCard($('#scard'),s,{cat:state.topic==='all'?null:state.topic,onEnter:enterSite});else $('#scard').style.display='none'};
onChange(p=>{if('city'in p||'county'in p||'site'in p){syncSel();if(state.view==='map')update();if(!state.site&&$('#scard'))$('#scard').style.display='none'}});

/* ---------------- 页头 ---------------- */
const WK='日一二三四五六';const tick=()=>{const d=new Date();$('#clkT').textContent=fmtTS(d).slice(6);$('#clkD').textContent=`${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日 星期${WK[d.getDay()]}`;$('#updT').textContent=fmtTS(d).slice(6,11)};tick();setInterval(tick,1000);
$('#fsBtn').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>toast('当前环境不支持全屏'))};
document.addEventListener('fullscreenchange',()=>{$('#fsBtn span').textContent=document.fullscreenElement?'退出全屏':'全屏';setTimeout(()=>{fit();twinSize()},80)});

/* ---------------- 智能问答（保持原有能力） ---------------- */
const msgs=$('#msgs');const say=(t,w)=>{const d=document.createElement('div');d.className='m '+w;d.textContent=t;msgs.appendChild(d);msgs.scrollTop=msgs.scrollHeight};
const QS=['现在有哪些重大事件？','超时未闭环的告警有哪些？','生成今日安消态势汇报','安防设备运行情况怎样？','调看呈贡储能电站 3# 舱'];
$('#chips').innerHTML=QS.map(q=>`<button>${q}</button>`).join('');$('#chips').onclick=e=>{const b=e.target.closest('button');if(b)ask(b.textContent)};
$('#aiForm').onsubmit=e=>{e.preventDefault();const v=$('#aiIn').value.trim();if(v){ask(v);$('#aiIn').value=''}};
$('#ai-fab').onclick=()=>{$('#ai').classList.add('open');if(!msgs.children.length)say('您好，我是安消智能助手。可以用自然语言查询态势、调看画面、生成汇报材料和处置提示。当前数据范围：'+scopeName()+'（演示数据）。','b')};
$('#aiClose').onclick=()=>$('#ai').classList.remove('open');
function ask(q){say(q,'u');const s=alarmStat('sec',inScope),f=alarmStat('fire',inScope);let a;
  if(/重大|事件/.test(q)){const M=MAJOR.filter(m=>m.state!=='已归档');a=`当前在办重大事件 ${M.length} 起，已直推省级决策层：\n`+M.map(m=>`· ${m.name}（${m.lvl}，${m.state}）\n  场所：${m.site.name}\n  进展：${m.progress}`).join('\n');setTimeout(()=>majorDetail(M[0]),600)}
  else if(/超时/.test(q)){const L=ALARMS.filter(x=>x.over&&isOpen(x)&&inScope(x.site));a=`${scopeName()}超时未闭环告警 ${L.length} 条：\n`+L.map(x=>`· ${x.id} ${x.name}（${x.site.name}，${x.status}）`).join('\n')}
  else if(/汇报|报告|材料/.test(q)){const sd=devStat('sec',inScope),fd=devStat('fire',inScope);a=`【${scopeName()}安消态势简报 · 演示数据】\n一、安防：本月告警 ${s.total} 条，已闭环 ${s.closed} 条，闭环率 ${s.rate.toFixed(1)}%；当前待处置 ${s.open} 条，超时 ${s.over} 条；设备在线率 ${sd.rate.toFixed(1)}%。\n二、消防：本月告警 ${f.total} 条，闭环率 ${f.rate.toFixed(1)}%；当前待处置 ${f.open} 条；设备在线率 ${fd.rate.toFixed(1)}%。\n三、重大事件：${EMG.name} 3# 储能舱热失控风险，二级响应，现场处置中。\n（草稿，可在后台导出后修改）`}
  else if(/设备|在线/.test(q)){const d=devStat('sec',inScope);a=`${scopeName()}安防设备 ${d.tot.toLocaleString()} 台：在线 ${d['在线'].toLocaleString()}、告警 ${d['告警']}、故障 ${d['故障']}、离线 ${d['离线']}，在线率 ${d.rate.toFixed(1)}%。可在“安防态势”专题点击数量查看设备清单。`}
  else if(/调看|画面|视频|3#/.test(q)){a=`已打开「${EMG.name}」3# 储能舱区画面（模拟画面）。如需三维查看，可在地图中点选该场所并“进入场所详情”。`;setTimeout(()=>videoModal({site:EMG,area:'储能舱区',hot:true}),400)}
  else a='演示版支持：重大事件、超时告警、态势汇报、设备运行、画面调看。正式版基于内部制度、预案和事件资料回答更多问题。';
  setTimeout(()=>say(a,'b'),350)}

/* ---------------- 启动 ---------------- */
syncSel();render(main);
window.__dash={state,set,setTopic,enterTwin,exitTwin,enterSite,exitSite,ALARMS,alarmDetail,majorDetail,MAJOR};

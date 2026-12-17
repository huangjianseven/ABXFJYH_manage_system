import * as THREE from 'three';
import {initPanels,SCALE,hideTip,$} from './panels.js';
import {state,set,onChange} from './state.js';
import {createMap} from './map3d.js';
import {createTwin} from './twin3d.js';
import {EMG} from './data.js';

initPanels();
const view=$('#view');
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;view.appendChild(renderer.domElement);
const dom=renderer.domElement;
const M=createMap(dom,$('#lblMap')),T=createTwin(dom,$('#lblTwin'));
let active=M;
function size(){const w=view.clientWidth,h=view.clientHeight;const pr=Math.min(2,(window.devicePixelRatio||1)*Math.max(1,SCALE));
  renderer.setPixelRatio(pr);renderer.setSize(w,h,false);dom.style.width=w+'px';dom.style.height=h+'px';M.resize(w,h);T.resize(w,h)}
size();addEventListener('resize',()=>setTimeout(size,50));
function setView(v){active=v==='twin'?T:M;M.controls.enabled=active===M;T.controls.enabled=active===T;
  $('#vMap').setAttribute('aria-pressed',v!=='twin');$('#vTwin').setAttribute('aria-pressed',v==='twin');
  $('#lblMap').style.display=v==='twin'?'none':'';$('#lblTwin').style.display=v==='twin'?'':'none';
  ['#mapLayers','#mapLegend','#mapBtns'].forEach(s=>$(s).style.display=v==='twin'?'none':'');['#twinLayers','#twinLegend','#twinBtns'].forEach(s=>$(s).style.display=v==='twin'?'':'none');
  if(v!=='twin')$('#info3d').style.display='none';hideTip();renderCrumb()}
function renderCrumb(){const c=$('#crumb');const parts=[['全省','top']];
  if(state.city!=null)parts.push([document.querySelector(`#sCity option[value="${state.city}"]`).textContent,'city']);
  if(state.county!=null)parts.push([document.querySelector(`#sCounty option[value="${state.county}"]`)?.textContent||'','county']);
  if(state.site)parts.push([state.site.name,'site']);
  c.innerHTML=parts.map(([n,k],i)=>i===parts.length-1?`<span class="cur">${n}</span>`:`<button data-cr="${k}">${n}</button>`).join(' › ')}
$('#crumb').onclick=e=>{const b=e.target.closest('[data-cr]');if(!b)return;const k=b.dataset.cr;
  if(k==='top')set({city:null,county:null,site:null,view:'map'});else if(k==='city')set({county:null,site:null,view:'map'});else if(k==='county')set({site:null,view:'map'})};
onChange(p=>{if(p.site&&p.site!==undefined)T.load(p.site);if('view'in p)setView(p.view);else renderCrumb();
  if(p.view==='twin'){setTimeout(()=>T.focus(p.focus||null),30);if(p.focus){}}});
$('#vMap').onclick=()=>set({view:'map'});
$('#vTwin').onclick=()=>{if(!state.site)set({city:EMG.ci,county:EMG.ki,site:EMG,view:'twin'});else set({view:'twin'})};
$('#mapLayers').onchange=e=>M.setLayer(e.target.dataset.l,e.target.checked);
$('#twinLayers').onchange=e=>T.setLayer(e.target.dataset.tl,e.target.checked);
$('#bSpin').onclick=e=>{const v=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',v);M.spin(v)};
$('#bHome').onclick=()=>set({city:null,county:null,site:null});
$('#bTour').onclick=e=>{const v=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',v);e.currentTarget.textContent=v?'停止漫游':'漫游巡检';T.setTour(v)};
$('#bReset').onclick=()=>{const b=$('#bTour');if(b.getAttribute('aria-pressed')==='true')b.click();T.home()};
// 指针
const ndc=new THREE.Vector2();let down=null;
const toNdc=e=>{const r=dom.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);return ndc};
dom.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];M.stopTween&&active===M&&M.stopTween()});
dom.addEventListener('pointermove',e=>{if(e.buttons)return;active.onMove(toNdc(e),e)});
dom.addEventListener('pointerleave',hideTip);
dom.addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<5)active.onClick(toNdc(e));down=null});
// 循环
const clock=new THREE.Clock();
function loop(){const dt=Math.min(.05,clock.getDelta());const t=clock.elapsedTime;active.update(t,dt);renderer.render(active.scene,active.camera);active.labels.render(active.scene,active.camera);requestAnimationFrame(loop)}
setView('map');loop();
window.__dash={set,state,M,T};

// 场所三维数字孪生（复用统一场所空间数据：建筑、周界防区、摄像机、储能舱）。未建模场所明确提示“模型未接入”。
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {CSS2DRenderer,CSS2DObject} from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import {$,$$,esc,openModal,closeDrawer} from '../ui.js';
import {EMG,camerasOf} from '../store.js';
import {perimOf,essOf,keyOf,fireOf} from './mdata.js';
import {E_PERIM,E_WATER,E_WH} from '../cases.js';
export const hasTwin=s=>s===EMG||[E_PERIM.site,E_WATER.site,E_WH.site].includes(s)||/变电站|换流站|储能电站/.test(s.type)&&s.id%3!==1;
const ZC={正常:0x22c55e,报警:0xef4444,故障:0xf59e0b,离线:0x6b7280,屏蔽:0x9aa4b2};
const EC={ok:0xd8dde3,warn:0xf59e0b,alarm:0xef4444,off:0x6b7280};
export function openTwin(s,{zone,cab}={}){
  if(!hasTwin(s)){openModal({title:`三维数字孪生 · ${esc(s.name)}`,body:`<div class="tw-na">${'<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3 3 8v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg>'}<b>该场所三维模型未接入</b><p>当前场所尚未完成三维建模与空间数据对接，可通过一张图、专业监测页面及实时视频查看运行状态。模型接入后自动启用本入口。</p></div>`});return}
  const m=openModal({title:`三维数字孪生 · ${esc(s.name)} <span class="muted sm" style="font-weight:400;margin-left:8px">复用平台三维模型与场所空间数据 · 拖动旋转 / 滚轮缩放 / 右键平移</span>`,body:`<div class="tw"><div class="tw-v"><div class="tw-c"></div><div class="tw-l"></div><div class="tw-lg"><span><i style="background:#22c55e"></i>正常</span><span><i style="background:#ef4444"></i>报警</span><span><i style="background:#f59e0b"></i>故障/预警</span><span><i style="background:#6b7280"></i>离线</span><span><i style="background:#9aa4b2"></i>屏蔽</span></div><div class="tw-btn"><button class="btn sm" data-v="top">俯视</button><button class="btn sm" data-v="iso">斜视</button><button class="btn sm" data-v="home">复位</button></div></div><div class="tw-i" id="twi"><div class="muted sm">点击三维场景中的防区、储能舱或建筑查看实时状态</div></div></div>`,foot:'<button class="btn" data-close>返回二维视图</button>'});
  m.classList.add('mtw');const host=$('.tw-c',m),lbl=$('.tw-l',m);const W=host.clientWidth||1000,H=host.clientHeight||560;
  const R=new THREE.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(2,devicePixelRatio));R.setSize(W,H);host.appendChild(R.domElement);
  const L2=new CSS2DRenderer({element:lbl});L2.setSize(W,H);
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x081426);scene.fog=new THREE.Fog(0x081426,160,320);
  const cam=new THREE.PerspectiveCamera(40,W/H,.5,800);cam.position.set(70,80,95);const ctl=new OrbitControls(cam,R.domElement);ctl.target.set(0,0,0);ctl.enableDamping=true;ctl.maxPolarAngle=Math.PI*.48;
  scene.add(new THREE.HemisphereLight(0xb8d4ff,0x1a2433,1.4));const sun=new THREE.DirectionalLight(0xffffff,1.8);sun.position.set(-50,90,40);scene.add(sun);
  const std=o=>new THREE.MeshStandardMaterial({roughness:.75,metalness:.1,...o});const pick=[];
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(150,110),std({color:0x24313f}));ground.rotation.x=-Math.PI/2;scene.add(ground);
  const grid=new THREE.GridHelper(150,30,0x2e4a6a,0x1c2f46);grid.position.y=.02;scene.add(grid);
  const lab=(html,pos,cls='tw-lb')=>{const d=document.createElement('div');d.className=cls;d.innerHTML=html;const o=new CSS2DObject(d);o.position.copy(pos);scene.add(o);return d};
  const box=(w,h,d,c,x,y,z,info)=>{const mm=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),std({color:c}));mm.position.set(x,y+h/2,z);scene.add(mm);if(info){mm.userData.info=info;pick.push(mm)}return mm};
  // 道路与建筑
  box(150,.05,8,0x3a4656,0,0,46);box(8,.05,40,0x3a4656,0,0,26);
  const ess=s.type==='储能电站';box(30,12,16,0xc9ced6,-38,0,-30,{t:'主控楼',rows:[['用途','主控室 / 配电室 / 电缆夹层'],['重点防火部位',keyOf(s).parts.length+' 处'],['火灾报警主机',fireOf(s).hosts.length+' 台']]});
  lab(`<b>主控楼</b>`,new THREE.Vector3(-38,14,-30));box(10,6,8,0xb8bec7,-14,0,-34,{t:'消防泵房',rows:[['设备','消火栓主泵 / 备用泵 / 稳压泵']]});lab('消防泵房',new THREE.Vector3(-14,8,-34));
  if(ess){const E=essOf(s);E.cabs.forEach((c,i)=>{const x=-10+(i%3)*16,z=-6+Math.floor(i/3)*16;const col=EC[c.st];const mm=box(12,5,6,col===EC.ok?0xe9edf2:col,x,0,z,{t:c.n,rows:[['状态',{ok:'正常',warn:'预警',alarm:'报警',off:'离线'}[c.st]],['电池簇',c.cls.length+' 个'],['最高簇温',Math.max(...c.cls.map(x=>x.t))+' ℃'],['感烟',c.smokes.map(x=>x.st).join(' / ')]]});
      if(c.st!=='ok'){const e=new THREE.Mesh(new THREE.BoxGeometry(12.6,5.6,6.6),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.25}));e.position.copy(mm.position);scene.add(e);mm.userData.pulse=e}
      lab(`${c.n}${c.st==='alarm'?' <em>报警</em>':''}`,new THREE.Vector3(x,7,z),'tw-lb'+(c.st==='alarm'?' al':''));if(cab===c.no)mm.userData.focus=true})}
  else{[[18,-8],[36,-8]].forEach(([x,z],i)=>{box(10,7,7,0x8d969f,x,0,z,{t:`${i+1}# 主变`,rows:[['类型','油浸式主变压器'],['重点防火部位','主变油池区']]});box(11,.6,8,0x5a6470,x,0,z);lab(`${i+1}# 主变`,new THREE.Vector3(x,9,z))});box(22,5,8,0xb8bec7,-6,0,-10,{t:'10kV 配电装置室'});lab('10kV 配电室',new THREE.Vector3(-6,7,-10))}
  // 周界防区（按方位分段）
  const P=perimOf(s);const hw=66,hd=48;const seg={N:[[-hw,-hd],[hw,-hd]],S:[[-hw,hd],[hw,hd]],E:[[hw,-hd],[hw,hd]],W:[[-hw,-hd],[-hw,hd]],NE:[[hw-14,-hd],[hw,-hd+14]],NW:[[-hw,-hd+14],[-hw+14,-hd]],SE:[[hw,hd-14],[hw-14,hd]],SW:[[-hw+14,hd],[-hw,hd-14]]};
  const groups={};P.zs.forEach(z=>{(groups[z.side]=groups[z.side]||[]).push(z)});let fz=null;
  Object.entries(groups).forEach(([side,zs])=>{const [a,b]=seg[side];zs.forEach((z,i)=>{const k0=i/zs.length,k1=(i+1)/zs.length;const x0=a[0]+(b[0]-a[0])*k0,z0=a[1]+(b[1]-a[1])*k0,x1=a[0]+(b[0]-a[0])*k1,z1=a[1]+(b[1]-a[1])*k1;
    const len=Math.hypot(x1-x0,z1-z0)-.6,ang=Math.atan2(z1-z0,x1-x0);const col=ZC[z.st];const mm=new THREE.Mesh(new THREE.BoxGeometry(len,2.6,.5),std({color:col,emissive:col,emissiveIntensity:z.st==='正常'?.15:.6,transparent:true,opacity:.92}));
    mm.position.set((x0+x1)/2,1.3,(z0+z1)/2);mm.rotation.y=-ang;scene.add(mm);mm.userData.info={t:`${z.id} ${z.n}`,rows:[['运行状态',z.st],['围栏电压',z.kv+' kV'],['传感器',`${z.on}/${z.sen} 在线`],['关联摄像机',z.cams.map(c=>c.name).join('、')],['最近告警',z.last.toTimeString().slice(0,5)]]};pick.push(mm);
    if(z.st!=='正常')lab(`${z.id} ${z.st}`,new THREE.Vector3((x0+x1)/2,5,(z0+z1)/2),'tw-lb '+(z.st==='报警'?'al':'wn'));if(zone===z.no){fz=mm;mm.userData.focus=true}})});
  // 摄像机
  camerasOf(s).forEach((c,i)=>{const a=i/camerasOf(s).length*Math.PI*2;const x=Math.cos(a)*(hw-3),z=Math.sin(a)*(hd-3);const pole=box(.3,5,.3,0x9aa4b2,x,0,z);const head=new THREE.Mesh(new THREE.ConeGeometry(.9,2,12),std({color:c.online?0x36c5ff:0x6b7280}));head.position.set(x,5.4,z);head.rotation.z=Math.PI/2;scene.add(head);head.userData.info={t:c.name,rows:[['编码',c.code],['状态',c.online?'在线':'离线'],['智能分析',c.ai]]};pick.push(head)});
  const ray=new THREE.Raycaster(),mv=new THREE.Vector2();let sel=null;
  const show=o=>{const i=o.userData.info;$('#twi',m).innerHTML=`<h4>${esc(i.t)}</h4><div class="kv">${(i.rows||[]).map(([k,v])=>`<div><span>${esc(k)}</span><span>${esc(v)}</span></div>`).join('')}</div>`};
  R.domElement.addEventListener('click',e=>{const r=R.domElement.getBoundingClientRect();mv.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mv,cam);const h=ray.intersectObjects(pick)[0];if(h){if(sel&&sel.material.emissive)sel.material.emissiveIntensity=sel.userData.ei??sel.material.emissiveIntensity;sel=h.object;show(sel)}});
  const fly=(p,t)=>{const p0=cam.position.clone(),t0=ctl.target.clone(),st=performance.now();(function f(n){const k=Math.min(1,(n-st)/700),e=1-Math.pow(1-k,3);cam.position.lerpVectors(p0,p,e);ctl.target.lerpVectors(t0,t,e);if(k<1)requestAnimationFrame(f)})(st)};
  $$('[data-v]',m).forEach(b=>b.onclick=()=>{const v=b.dataset.v;fly(v==='top'?new THREE.Vector3(0,150,1):v==='iso'?new THREE.Vector3(-90,70,90):new THREE.Vector3(70,80,95),new THREE.Vector3(0,0,0))});
  const foc=pick.find(o=>o.userData.focus);if(foc){show(foc);const p=foc.position;setTimeout(()=>fly(new THREE.Vector3(p.x*1.25+18,30,p.z*1.25+26),p.clone()),200)}
  let alive=true,t=0;(function loop(){if(!alive||!R.domElement.isConnected||!m.classList.contains('on')){alive=false;R.dispose();return}requestAnimationFrame(loop);t+=.05;pick.forEach(o=>{if(o.userData.pulse)o.userData.pulse.material.opacity=.15+.2*Math.abs(Math.sin(t*2));if(o.userData.focus&&o.material.emissive)o.material.emissiveIntensity=.4+.5*Math.abs(Math.sin(t*2.5))});ctl.update();R.render(scene,cam);L2.render(scene,cam)})()}

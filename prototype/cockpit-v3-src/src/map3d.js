import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {CSS2DRenderer,CSS2DObject} from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import {Line2} from 'three/examples/jsm/lines/Line2.js';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {LineGeometry} from 'three/examples/jsm/lines/LineGeometry.js';
import {OUTLINE,CITIES,COUNTIES,SITES,EMG,WATERS,STATIONS,MATPTS,WORKPTS,LINKS,RISK,RISKHEX,ALARMS,sum} from './data.js';
import {state,set,onChange,inScope,topicOk} from './state.js';
import {showTip,hideTip} from './panels.js';
import {U,pillarMat,rippleMat,flowMat,wallMat,gridMat,wall,canvasTex,dotTex,tweener,setVis} from './fx.js';

const H=1.6;
const CITY_COL=[0x123a72,0x10356a,0x14407c,0x0f3466,0x133c76,0x113870,0x15427f,0x10366c,0x123c74,0x0f3264,0x14407a,0x11386e,0x133a72,0x10346a,0x15407c,0x113670];
export function createMap(dom,lblEl){
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x040b1a);scene.fog=new THREE.Fog(0x040b1a,140,280);
  const camera=new THREE.PerspectiveCamera(30,1,.5,1000);const HOME={p:new THREE.Vector3(1.5,49,45),t:new THREE.Vector3(1.5,0,1.5)};
  camera.position.copy(HOME.p);
  const controls=new OrbitControls(camera,dom);controls.target.copy(HOME.t);controls.enableDamping=true;controls.dampingFactor=.08;
  controls.maxPolarAngle=Math.PI*.42;controls.minDistance=12;controls.maxDistance=160;controls.autoRotateSpeed=.6;controls.enablePan=true;
  const labels=new CSS2DRenderer({element:lblEl});
  const tw=tweener();const lineMats=[];
  scene.add(new THREE.AmbientLight(0x7f9cd6,1.1));
  const dl=new THREE.DirectionalLight(0xffffff,1.6);dl.position.set(30,80,40);scene.add(dl);
  const dl2=new THREE.DirectionalLight(0x3aa0ff,1.0);dl2.position.set(-50,30,-30);scene.add(dl2);

  // 地面网格 + 旋转光环
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(400,400),gridMat(0x2f8cff,3,120,0x040b1a));ground.rotation.x=-Math.PI/2;ground.position.y=-3.2;scene.add(ground);
  const ringTex=canvasTex(1024,1024,(g,w)=>{const c=w/2;g.translate(c,c);g.strokeStyle='rgba(80,190,255,.55)';g.lineWidth=2;g.beginPath();g.arc(0,0,500,0,Math.PI*2);g.stroke();
    g.lineWidth=1;g.strokeStyle='rgba(80,190,255,.3)';g.beginPath();g.arc(0,0,470,0,Math.PI*2);g.stroke();
    for(let i=0;i<180;i++){const a=i/180*Math.PI*2,l=i%15===0?28:i%5===0?16:8;g.strokeStyle=i%15===0?'rgba(140,220,255,.9)':'rgba(80,190,255,.5)';g.lineWidth=i%15===0?3:1.5;
      g.beginPath();g.moveTo(Math.cos(a)*(470-l),Math.sin(a)*(470-l));g.lineTo(Math.cos(a)*470,Math.sin(a)*470);g.stroke()}
    for(let k=0;k<4;k++){g.strokeStyle='rgba(120,210,255,.85)';g.lineWidth=6;g.beginPath();g.arc(0,0,500,k*Math.PI/2+.2,k*Math.PI/2+.7);g.stroke()}});
  const ringM=new THREE.MeshBasicMaterial({map:ringTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.85});
  const ring1=new THREE.Mesh(new THREE.PlaneGeometry(132,132),ringM);ring1.rotation.x=-Math.PI/2;ring1.position.y=-3.1;scene.add(ring1);
  const ring2=new THREE.Mesh(new THREE.PlaneGeometry(112,112),ringM.clone());ring2.material.opacity=.45;ring2.rotation.x=-Math.PI/2;ring2.position.y=-3.05;scene.add(ring2);

  // 顶面纹理
  const topTex=canvasTex(1600,1000,(g,w,h)=>{const r=g.createRadialGradient(w*.5,h*.45,50,w*.5,h*.5,w*.6);r.addColorStop(0,'#4c8ee0');r.addColorStop(1,'#1d4c8f');g.fillStyle=r;g.fillRect(0,0,w,h);
    g.globalAlpha=.08;for(let i=0;i<260;i++){g.strokeStyle='#bfe3ff';g.lineWidth=1;g.beginPath();let x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);for(let k=0;k<8;k++){x+=(Math.random()-.5)*60;y+=(Math.random()-.5)*60;g.lineTo(x,y)}g.stroke()}
    g.globalAlpha=1;g.fillStyle='rgba(170,225,255,.35)';for(let x=0;x<w;x+=16)for(let y=0;y<h;y+=16){g.beginPath();g.arc(x,y,1.1,0,Math.PI*2);g.fill()}});
  topTex.wrapS=topTex.wrapT=THREE.RepeatWrapping;topTex.repeat.set(1/100,1/62);topTex.offset.set(.5,.5);
  const sideMat=new THREE.ShaderMaterial({uniforms:{uH:{value:H}},vertexShader:`varying float vY;void main(){vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform float uH;varying float vY;void main(){float k=clamp(vY/uH,0.0,1.0);vec3 c=mix(vec3(0.02,0.1,0.25),vec3(0.25,0.8,1.0),pow(k,2.2));gl_FragColor=vec4(c,0.96);}`,transparent:true});

  const toShape=poly=>{const s=new THREE.Shape();poly.forEach((p,i)=>i?s.lineTo(p[0],-p[1]):s.moveTo(p[0],-p[1]));return s};
  const mkLine=(poly,y,color,width,op=1)=>{const g=new LineGeometry();const a=[];poly.forEach(p=>a.push(p[0],y,p[1]));g.setPositions(a);
    const m=new LineMaterial({color,linewidth:width,transparent:true,opacity:op,depthWrite:false});lineMats.push(m);const l=new Line2(g,m);l.computeLineDistances();return l};

  // 底部叠层
  for(let i=1;i<=2;i++){const l=mkLine(OUTLINE,-i*1.3,0x36c5ff,1.4,.55/i);scene.add(l);
    const f=new THREE.Mesh(new THREE.ShapeGeometry(toShape(OUTLINE)),new THREE.MeshBasicMaterial({color:0x0b2a55,transparent:true,opacity:.35/i,depthWrite:false}));f.rotation.x=-Math.PI/2;f.position.y=-i*1.3;scene.add(f)}
  // 区县块
  const countyMeshes=[];const geoGroup=new THREE.Group();scene.add(geoGroup);
  COUNTIES.forEach(k=>{const base=new THREE.Color(CITY_COL[k.city]);
    const top=new THREE.MeshStandardMaterial({color:base.clone(),map:topTex,emissive:0x0a2a5c,emissiveIntensity:.55,metalness:.15,roughness:.75,transparent:true});
    k.polys.forEach(poly=>{const geo=new THREE.ExtrudeGeometry(toShape(poly),{depth:H,bevelEnabled:false});geo.rotateX(-Math.PI/2);
      const m=new THREE.Mesh(geo,[top,sideMat]);m.userData={county:k.i,base,top};geoGroup.add(m);countyMeshes.push(m)})});
  // 边界线
  const cityLines=CITIES.map(c=>{const g=new THREE.Group();c.polys.forEach(p=>g.add(mkLine(p,H+.03,0x63cbff,1.6,.85)));scene.add(g);return g});
  const ctyLines=CITIES.map(c=>{const g=new THREE.Group();c.counties.forEach(i=>COUNTIES[i].polys.forEach(p=>g.add(mkLine(p,H+.05,0xa8dcff,1.1,.7))));g.visible=false;scene.add(g);return g});
  scene.add(mkLine(OUTLINE,H+.04,0x9ae9ff,3.2,1));scene.add(mkLine(OUTLINE,0,0x36c5ff,2,.8));
  const wallPts=OUTLINE.map(p=>[p[0],p[1]]);const glow=new THREE.Mesh(wall(wallPts,H,2.6),wallMat(0x36c5ff,.55));scene.add(glow);

  // 标签
  const L=(html,cls,pos,parent=scene)=>{const d=document.createElement('div');d.className=cls;d.innerHTML=html;const o=new CSS2DObject(d);o.position.copy(pos);parent.add(o);return o};
  const cityLbl=CITIES.map(c=>L('','ml-city',new THREE.Vector3(c.seed[0],H+.6,c.seed[1])));
  const ctyLbl=COUNTIES.map(k=>{const o=L(k.name,'ml-cty',new THREE.Vector3(k.seed[0],H+.4,k.seed[1]));o.visible=false;return o});

  // 场所光柱
  const siteObjs=[];const siteGroup=new THREE.Group();scene.add(siteGroup);
  const hitMat=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
  SITES.forEach((s,i)=>{const g=new THREE.Group();g.position.set(s.x,H,s.y);const isE=s===EMG;const h=isE?10:[0,6.5,4.6,3.2,2.4][s.risk];const col=RISKHEX[s.risk];
    const pm=pillarMat(col);const cyl=new THREE.Mesh(new THREE.CylinderGeometry(isE?.2:.11,isE?.2:.11,h,16,1,true),pm);cyl.position.y=h/2;g.add(cyl);
    const glowC=new THREE.Mesh(new THREE.CylinderGeometry(isE?.55:.3,isE?.55:.3,h*.55,16,1,true),pillarMat(col,.35));glowC.position.y=h*.275;g.add(glowC);
    const cap=new THREE.Mesh(new THREE.OctahedronGeometry(isE?.36:.2),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(1.6)}));cap.position.y=h+.25;g.add(cap);
    const rm=rippleMat(col,isE?.9:.45,i*.137);const rp=new THREE.Mesh(new THREE.PlaneGeometry(isE?4.6:1.7,isE?4.6:1.7),rm);rp.rotation.x=-Math.PI/2;rp.position.y=.06;g.add(rp);
    const hit=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,h+1,8),hitMat);hit.position.y=h/2;hit.userData.site=s;g.add(hit);
    const lbl=L(s.name,'ml-site',new THREE.Vector3(0,h+.6,0),g);lbl.visible=false;
    let emgL=null;if(isE)emgL=L('重大事件 · '+EMG.name+' 3# 储能舱','ml-emg',new THREE.Vector3(0,h+.6,0),g);
    siteGroup.add(g);siteObjs.push({s,g,pm,gm:glowC.material,rm,cap,hit,lbl,emgL})});

  // 图层：人员定位
  const ptsGeo=new THREE.BufferGeometry();const pp=[],pc=[];const cN=new THREE.Color(0x45e0ff),cA=new THREE.Color(0xff4d4d);
  WORKPTS.forEach(w=>{pp.push(w.x,H+.18,w.y);const c=w.abn?cA:cN;pc.push(c.r,c.g,c.b)});
  ptsGeo.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));ptsGeo.setAttribute('color',new THREE.Float32BufferAttribute(pc,3));
  const persons=new THREE.Points(ptsGeo,new THREE.PointsMaterial({size:.38,map:dotTex(),vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(persons);
  // 物资、水源、微型站
  const iconGroup=(arr,mk)=>{const g=new THREE.Group();arr.forEach(a=>{const m=mk();m.position.set(a.x,H+.5,a.y);m.userData.res=a;g.add(m)});scene.add(g);return g};
  const matG=iconGroup(MATPTS,()=>new THREE.Mesh(new THREE.OctahedronGeometry(.3),new THREE.MeshStandardMaterial({color:0xffa53a,emissive:0xb8560a,emissiveIntensity:.9})));
  const waterG=iconGroup(WATERS,()=>new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.4,20),new THREE.MeshStandardMaterial({color:0x2fe0c0,emissive:0x0a8070,emissiveIntensity:.9})));
  const stG=iconGroup(STATIONS,()=>new THREE.Mesh(new THREE.BoxGeometry(.38,.38,.38),new THREE.MeshStandardMaterial({color:0xff6a3d,emissive:0xa02a10,emissiveIntensity:.9})));
  matG.visible=waterG.visible=stG.visible=false;
  // 应急调度飞线
  const linkG=new THREE.Group();scene.add(linkG);
  LINKS.forEach((l,i)=>{const a=new THREE.Vector3(l.x,H+.1,l.y),b=new THREE.Vector3(EMG.x,H+.1,EMG.y);const d=a.distanceTo(b);
    const mid=a.clone().lerp(b,.5);mid.y+=d*.38+1.5;const curve=new THREE.QuadraticBezierCurve3(a,mid,b);
    const col=l.kind==='team'?0x45e0ff:0xffb347;linkG.add(new THREE.Mesh(new THREE.TubeGeometry(curve,80,.05,8),flowMat(col,.42,i*.23)));
    const rp=new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.6),rippleMat(col,.6,i*.3));rp.rotation.x=-Math.PI/2;rp.position.copy(a);linkG.add(rp);
    L(l.name,'ml-site',a.clone().setY(H+.9),linkG)});

  // 交互
  const ray=new THREE.Raycaster();let hoverMesh=null;
  function pick(ndc){ray.setFromCamera(ndc,camera);const hs=ray.intersectObjects(siteObjs.filter(o=>o.g.visible).map(o=>o.hit),false);if(hs.length)return{site:hs[0].object.userData.site};
    const hc=ray.intersectObjects(countyMeshes,false);if(hc.length)return{county:hc[0].object.userData.county,mesh:hc[0].object};return null}
  function onMove(ndc,e){const p=pick(ndc);dom.style.cursor=p?'pointer':'';
    if(hoverMesh&&(!p||p.mesh!==hoverMesh)){hoverMesh.userData.top.emissiveIntensity=hoverMesh.userData.ei;hoverMesh=null}
    if(!p)return hideTip();
    if(p.site){const s=p.site;let on=0,tot=0;Object.values(s.dev).forEach(d=>{on+=d.on+d.alarm;tot+=d.tot});const A=ALARMS.filter(a=>a.site===s);
      return showTip(e,`<div class="h">${s.name}</div><div><span class="k">类型</span> ${s.type} · ${CITIES[s.ci].name} ${COUNTIES[s.ki].name}</div><div><span class="k">风险等级</span> ${RISK[s.risk]}</div><div><span class="k">设备在线率</span> ${(on/tot*100).toFixed(1)}%</div><div><span class="k">当前作业</span> ${s.work.workers} 人${s.work.qual?`，资质异常 ${s.work.qual}`:''}</div><div><span class="k">实时告警</span> ${A.length} 起</div><div class="k">${state.dim==='3d'?'点击进入场站数字孪生':'点击定位场所'}</div>`)}
    if(p.mesh!==hoverMesh){hoverMesh=p.mesh;hoverMesh.userData.ei=hoverMesh.userData.top.emissiveIntensity;hoverMesh.userData.top.emissiveIntensity=1.3}
    const k=COUNTIES[p.county],c=CITIES[k.city],ss=SITES.filter(s=>s.ki===k.i);
    showTip(e,`<div class="h">${c.name} · ${k.name}</div><div><span class="k">安消场所</span> ${ss.length} 个</div><div><span class="k">重大/较大风险</span> ${ss.filter(s=>s.risk<=2).length} 个</div><div><span class="k">作业人员</span> ${sum(ss,s=>s.work.workers)} 人</div><div class="k">${state.city==null?'点击下钻至州市':'点击下钻至县区'}</div>`)}
  function onClick(ndc){const p=pick(ndc);if(!p)return;if(p.site){const s=p.site;return set({city:s.ci,county:s.ki,site:s,focus:s===EMG?'cab3':null})}
    const k=COUNTIES[p.county];if(state.city!==k.city)set({city:k.city,county:null,site:null});else set({county:k.i,site:null})}

  // 视角
  let aspect=1.6;
  let dim='3d';
  function fly(){let b;if(state.site)b=[state.site.x-3,state.site.y-3,state.site.x+3,state.site.y+3];else if(state.county!=null)b=COUNTIES[state.county].bbox;else if(state.city!=null)b=CITIES[state.city].bbox;
    if(!b)b=[-24.4,-27.9,27.5,25.5];
    const cx=(b[0]+b[2])/2,cz=(b[1]+b[3])/2,w=b[2]-b[0],h=b[3]-b[1];
    if(dim==='2d'){const d=Math.max(w/aspect,h)*1.12/(2*Math.tan(15*Math.PI/180))+H;return tw.go(camera,controls,new THREE.Vector3(cx,d,cz+.01),new THREE.Vector3(cx,0,cz))}
    if(!state.city&&!state.site){const f=Math.max(1,1.75/aspect);return tw.go(camera,controls,HOME.t.clone().add(HOME.p.clone().sub(HOME.t).multiplyScalar(f)),HOME.t)}
    const sz=Math.max(Math.max(w/aspect,h)*1.15+5,13);tw.go(camera,controls,new THREE.Vector3(cx,sz*1.45+4,cz+sz*1.25+3),new THREE.Vector3(cx,0,cz+.8))}
  function setDim(d){dim=d;controls.enableRotate=d==='3d';glow.visible=d==='3d';fly()}
  function apply(){
    countyMeshes.forEach(m=>{const k=COUNTIES[m.userData.county];const inC=state.city==null||k.city===state.city;const inK=state.county==null||k.i===state.county;const t=m.userData.top;
      t.color.copy(m.userData.base).multiplyScalar(inC&&inK?(state.county!=null?1.25:1):.6);t.emissiveIntensity=inC&&inK?.55:.25;t.opacity=inC?1:.75});
    cityLines.forEach((g,i)=>g.children.forEach(l=>l.material.opacity=state.city==null||state.city===i?.9:.3));
    ctyLines.forEach((g,i)=>g.visible=state.city===i);
    cityLbl.forEach((o,i)=>{const c=CITIES[i],ss=SITES.filter(s=>s.ci===i);o.element.innerHTML=`${c.name}<small>场所 ${ss.length} · 告警 ${ALARMS.filter(a=>a.site.ci===i).length}</small>`;o.visible=state.city==null});
    ctyLbl.forEach((o,i)=>o.visible=state.city===COUNTIES[i].city&&state.county==null);
    siteObjs.forEach(o=>{const s=o.s;const inS=(state.city==null||s.ci===state.city)&&(state.county==null||s.ki===state.county);
      const rel=state.topic==='power'?/变电站|换流站/.test(s.type):state.topic==='emg'?s===EMG:state.topic==='all'?true:ALARMS.some(a=>a.site===s&&topicOk(a));
      const op=inS?(rel?1:.18):.12;o.pm.uniforms.uOp.value=op;o.gm.uniforms.uOp.value=op*.35;o.rm.uniforms.uOp.value=inS&&rel?1:.1;o.cap.visible=inS&&rel;
      o.pm.uniforms.uPulse.value=ALARMS.some(a=>a.site===s&&a.lv<=2&&topicOk(a))?1:0;o.lbl.visible=layers.sites&&(state.county!=null||state.site===s)&&inS&&o.s!==EMG;if(o.emgL)o.emgL.visible=layers.sites&&state.topic!=='sec'});
    setVis(linkG,layers.link&&state.topic!=='sec'&&(state.city==null||state.city===EMG.ci));fly()}
  const layers={sites:true,person:true,mat:false,water:false,station:false,link:true};
  function setLayer(k,v){layers[k]=v;siteGroup.visible=layers.sites;persons.visible=layers.person;matG.visible=layers.mat;waterG.visible=layers.water;stG.visible=layers.station;apply()}
  onChange(p=>{if('city'in p||'county'in p||'topic'in p||'site'in p)apply();if('dim'in p)setDim(p.dim)});apply();

  function update(t,dt){U.time.value=t;ring1.rotation.z=t*.05;ring2.rotation.z=-t*.08;
    siteObjs.forEach(o=>o.cap.rotation.y=t*1.5);matG.children.forEach((m,i)=>{m.rotation.y=t+i;m.position.y=H+.6+Math.sin(t*2+i)*.15});
    tw.step(performance.now());controls.update()}
  function resize(w,h){camera.aspect=w/h;aspect=w/h;camera.updateProjectionMatrix();labels.setSize(w,h);lineMats.forEach(m=>m.resolution.set(w,h));fly()}
  return{scene,camera,controls,labels,update,resize,onMove,onClick,setLayer,setDim,home:()=>set({city:null,county:null,site:null}),
    spin:v=>controls.autoRotate=v,stopTween:()=>tw.stop()}
}

import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {CSS2DRenderer,CSS2DObject} from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import {Line2} from 'three/examples/jsm/lines/Line2.js';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {LineGeometry} from 'three/examples/jsm/lines/LineGeometry.js';
import {EMG,CITIES,COUNTIES,RISK} from './data.js';
import {state,onChange} from './state.js';
import {showTip,hideTip} from './panels.js';
import {U,rippleMat,wallMat,chevronMat,gridMat,ribbon,wall,canvasTex,dotTex,tweener,setVis} from './fx.js';

export function createTwin(dom,lblEl){
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x040b1a);scene.fog=new THREE.Fog(0x040b1a,150,320);
  const camera=new THREE.PerspectiveCamera(36,1,.5,1200);const HOME={p:new THREE.Vector3(58,60,86),t:new THREE.Vector3(-2,0,2)};camera.position.copy(HOME.p);
  const controls=new OrbitControls(camera,dom);controls.target.copy(HOME.t);controls.enableDamping=true;controls.dampingFactor=.08;controls.maxPolarAngle=Math.PI*.47;controls.minDistance=10;controls.maxDistance=220;
  const labels=new CSS2DRenderer({element:lblEl});const tw=tweener();const lineMats=[];
  scene.add(new THREE.HemisphereLight(0x9cc4ff,0x0a1426,1.3));
  const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.position.set(-40,70,50);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-70,right:70,top:60,bottom:-60,near:10,far:200});sun.shadow.bias=-.0008;scene.add(sun);
  const fill=new THREE.DirectionalLight(0x4fa8ff,.8);fill.position.set(60,30,-40);scene.add(fill);
  const groups={build:new THREE.Group(),equip:new THREE.Group(),pipe:new THREE.Group(),water:new THREE.Group(),evac:new THREE.Group(),zone:new THREE.Group(),cam:new THREE.Group()};
  Object.values(groups).forEach(g=>scene.add(g));
  const L=(html,cls,pos,parent)=>{const d=document.createElement('div');d.className=cls;d.innerHTML=html;const o=new CSS2DObject(d);o.position.copy(pos);(parent||scene).add(o);return o};
  const mkLine=(pts,color,width,op=1)=>{const g=new LineGeometry();g.setPositions(pts.flat());const m=new LineMaterial({color,linewidth:width,transparent:true,opacity:op});lineMats.push(m);return new Line2(g,m)};
  const pickables=[];const info=(obj,t,rows)=>{obj.userData.info={t,rows};pickables.push(obj);return obj};
  const std=(o)=>new THREE.MeshStandardMaterial(o);

  // 地面
  const outer=new THREE.Mesh(new THREE.PlaneGeometry(700,700),gridMat(0x2f8cff,6,240,0x040b1a));outer.rotation.x=-Math.PI/2;outer.position.y=-1.3;scene.add(outer);
  const plat=new THREE.Mesh(new THREE.BoxGeometry(112,1.2,82),std({color:0x0d1f3d,metalness:.3,roughness:.8}));plat.position.y=-.6;plat.receiveShadow=true;scene.add(plat);
  const edge=new THREE.LineSegments(new THREE.EdgesGeometry(plat.geometry),new THREE.LineBasicMaterial({color:0x36c5ff,transparent:true,opacity:.7}));edge.position.copy(plat.position);scene.add(edge);
  const top=new THREE.Mesh(new THREE.PlaneGeometry(112,82),std({color:0x1a2f52,metalness:.1,roughness:.9}));top.rotation.x=-Math.PI/2;top.position.y=.01;top.receiveShadow=true;scene.add(top);
  const gtop=new THREE.Mesh(new THREE.PlaneGeometry(112,82),new THREE.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`varying vec3 vW;void main(){vec2 p=vW.xz/2.0;vec2 g=abs(fract(p-0.5)-0.5)/fwidth(p);float l=1.0-min(min(g.x,g.y),1.0);gl_FragColor=vec4(0.3,0.65,1.0,l*0.12);}`}));
  gtop.rotation.x=-Math.PI/2;gtop.position.y=.02;scene.add(gtop);
  // 道路
  const roadM=std({color:0x263a5c,roughness:.95});
  [[0,10,100,6],[-26,-6,5,40],[42,-6,5,40],[0,30,6,14],[8,-27,70,5]].forEach(([x,z,w,d])=>{const r=new THREE.Mesh(new THREE.BoxGeometry(w,.06,d),roadM);r.position.set(x,.04,z);r.receiveShadow=true;scene.add(r);
    const ln=new THREE.Mesh(new THREE.BoxGeometry(w>d?w:.18,.07,w>d?.18:d),new THREE.MeshBasicMaterial({color:0x6d86ad}));ln.position.set(x,.05,z);scene.add(ln)});

  // 周界围栏
  const fenceA=[[6,36],[50,36],[50,-36],[-50,-36],[-50,36],[-6,36]];
  const fw=new THREE.Mesh(wall(fenceA,0,3.2),wallMat(0x36c5ff,.6));groups.build.add(fw);
  scene.add(mkLine(fenceA.map(p=>[p[0],3.2,p[1]]),0x7fe0ff,1.4,.9));
  const postG=new THREE.CylinderGeometry(.12,.12,3.4,6),postM=std({color:0x8fb4d8,metalness:.6,roughness:.4});
  for(let i=0;i<fenceA.length-1;i++){const[a,b]=[fenceA[i],fenceA[i+1]];const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/5);for(let k=0;k<=n;k++){const p=new THREE.Mesh(postG,postM);p.position.set(a[0]+(b[0]-a[0])*k/n,1.7,a[1]+(b[1]-a[1])*k/n);groups.build.add(p)}}
  info(fw,'周界电子围栏',[['防区','8 个'],['状态','全部布防'],['电压','8.2 kV'],['今日告警','0 起']]);
  L('周界电子围栏 · 8 防区布防','tl-obj',new THREE.Vector3(-50,4.5,-36));
  const gate=new THREE.Mesh(new THREE.BoxGeometry(12,.4,.4),std({color:0xffc24a,emissive:0x664400}));gate.position.set(0,1.2,36);groups.build.add(gate);L('大门 · 道闸','tl-obj',new THREE.Vector3(0,3,37));

  // 建筑
  const winTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#0f2240';g.fillRect(0,0,w,h);for(let y=10;y<h;y+=32)for(let x=8;x<w;x+=24){const on=Math.random()<.55;g.fillStyle=on?(Math.random()<.3?'#ffd27a':'#7fd6ff'):'#1b3358';g.fillRect(x,y,14,18)}});
  const winEm=winTex.clone();winEm.needsUpdate=true;
  function building(x,z,w,d,h,name,rows){const mats=[1,1,0,0,1,1].map(s=>s?std({color:0xb8c9e0,map:winTex,emissiveMap:winTex,emissive:0xffffff,emissiveIntensity:.55,metalness:.3,roughness:.5}):std({color:0x2a3f62,metalness:.4,roughness:.6}));
    mats.forEach((m,i)=>{if(m.map){m.map=m.map.clone();m.map.needsUpdate=true;m.map.wrapS=m.map.wrapT=THREE.RepeatWrapping;m.map.repeat.set((i<2?d:w)/8,h/8);m.emissiveMap=m.map}});
    const G=new THREE.Group();G.position.set(x,0,z);groups.build.add(G);
    const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mats);b.position.set(0,h/2,0);b.castShadow=b.receiveShadow=true;G.add(b);
    const e=new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry),new THREE.LineBasicMaterial({color:0x7fd6ff,transparent:true,opacity:.6}));e.position.copy(b.position);G.add(e);
    const roof=new THREE.Mesh(new THREE.BoxGeometry(w*.3,1,d*.3),std({color:0x3c5a86}));roof.position.set(w*.2,h+.5,0);roof.castShadow=true;G.add(roof);
    info(b,name,rows);L(name,'tl-obj',new THREE.Vector3(0,h+2,0),G);return G}
  building(-36,-24,16,10,10,'主控楼',[['楼层','3 层'],['值班人员','4 人在岗'],['火灾报警点位','186 个 · 正常'],['疏散通道','2 条 · 畅通']]);
  building(-38,6,9,7,5.5,'消防泵房',[['消防泵','2 用 1 备'],['运行状态','自动 · 备用正常'],['出口压力','0.62 MPa'],['今日巡检','已完成']]);
  building(-38,20,9,7,5.5,'应急物资库',[['安全工器具','312 件 · 可用 96%'],['消防设备','188 件 · 临期 3'],['应急物资','46 类'],['最近盘点','今日 06:30']]);
  building(13,32,5,4,3.2,'门卫室',[['值守','2 人'],['人脸识别','今日通行 86 人次'],['车辆','今日 12 车次']]);
  const hvRoom=building(10,-12,22,10,7,'高压配电室',[['开关柜','24 面'],['温湿度','23℃ / 45%'],['电气火灾监测','正常']]);

  // 储能舱
  const cabTex=canvasTex(512,256,(g,w,h)=>{g.fillStyle='#a9b9cc';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=10){g.fillStyle=x%20?'#97a8bd':'#b8c7d8';g.fillRect(x,0,5,h)}
    g.fillStyle='#1f6fd1';g.fillRect(0,h*.62,w,h*.12);g.fillStyle='#0f2a52';g.fillRect(w*.08,h*.18,w*.14,h*.4);g.fillRect(w*.78,h*.18,w*.14,h*.4)});
  const cabGroup=new THREE.Group();groups.equip.add(cabGroup);const cabs=[];
  const cabGeo=new THREE.BoxGeometry(7.2,3,3);
  for(let r=0;r<2;r++)for(let c=0;c<5;c++){const n=r*5+c+1;const m=std({color:0xffffff,map:cabTex,metalness:.35,roughness:.45,emissive:0x000000});
    const b=new THREE.Mesh(cabGeo,m);b.position.set(-8+c*9.2,1.5,-19+r*8.5);b.castShadow=b.receiveShadow=true;cabGroup.add(b);
    const hot=n===3;info(b,n+'# 储能舱',hot?[['状态','<span style="color:#ff7b7b">温度异常 · 热失控风险</span>'],['最高温度','68.4℃（2 簇 T-0312）'],['SOC','61%'],['消防联动','通风已启动 · 气体灭火待命'],['工单','GD-20261217-0042']]:
      [['状态','正常运行'],['最高温度',(28+Math.random()*6).toFixed(1)+'℃'],['SOC',Math.round(55+Math.random()*30)+'%'],['可燃气体','0 ppm']]);
    cabs.push(b);const lb=L(n+'#','tl-obj',new THREE.Vector3(b.position.x,3.9,b.position.z),cabGroup);if(hot){lb.userData.off=true;lb.visible=false}
    const ac=new THREE.Mesh(new THREE.BoxGeometry(1.2,.9,1.4),std({color:0x5d6f88,metalness:.5}));ac.position.set(b.position.x+2.4,3.45,b.position.z);ac.castShadow=true;cabGroup.add(ac)}
  for(let c=0;c<5;c++){const p=new THREE.Mesh(new THREE.BoxGeometry(2.4,2.2,1.6),std({color:0x3e5f8e,metalness:.4,roughness:.5}));p.position.set(-8+c*9.2,1.1,-10.8);p.castShadow=true;cabGroup.add(p);info(p,'PCS 变流器 '+(c+1)+'#',[['状态','运行'],['功率',(1.2+Math.random()).toFixed(2)+' MW']])}
  L('储能舱区 · 10 舱','tl-obj zone',new THREE.Vector3(10.4,6,-23.5),cabGroup).element.style.color='#ff9c9c';
  const cab3=cabs[2];
  const hotLbl=L('3# 储能舱 · 温度异常 68.4℃ · 热失控风险','tl-obj hot',new THREE.Vector3(cab3.position.x,6.2,cab3.position.z));
  const hotRip=new THREE.Mesh(new THREE.PlaneGeometry(16,16),rippleMat(0xff3b3b,.8,0));hotRip.rotation.x=-Math.PI/2;hotRip.position.set(cab3.position.x,.08,cab3.position.z);scene.add(hotRip);
  const heatN=90,hp=new Float32Array(heatN*3),hs=[];for(let i=0;i<heatN;i++){hs.push({x:(Math.random()-.5)*6,z:(Math.random()-.5)*2.4,y:Math.random()*8,v:1+Math.random()*1.6});}
  const heatGeo=new THREE.BufferGeometry();heatGeo.setAttribute('position',new THREE.BufferAttribute(hp,3));
  const heat=new THREE.Points(heatGeo,new THREE.PointsMaterial({size:.9,map:dotTex(),color:0xff5a2e,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.75}));scene.add(heat);
  const hotLight=new THREE.PointLight(0xff3020,60,26,1.6);hotLight.position.set(cab3.position.x,5,cab3.position.z);scene.add(hotLight);

  // 主变压器
  function transformer(x,z,name){const g=new THREE.Group();g.position.set(x,0,z);
    const body=new THREE.Mesh(new THREE.BoxGeometry(6,4.2,4),std({color:0x5a6b80,metalness:.6,roughness:.4}));body.position.y=2.6;body.castShadow=true;g.add(body);
    const base=new THREE.Mesh(new THREE.BoxGeometry(7,.5,5),std({color:0x3a4658}));base.position.y=.25;g.add(base);
    for(let i=0;i<7;i++){const f=new THREE.Mesh(new THREE.BoxGeometry(.18,3.4,1.6),std({color:0x6e7f96,metalness:.6}));f.position.set(-2.7+i*.9,2.5,2.9);f.castShadow=true;g.add(f)}
    const cons=new THREE.Mesh(new THREE.CylinderGeometry(.7,.7,4,16),std({color:0x6e7f96,metalness:.6}));cons.rotation.z=Math.PI/2;cons.position.set(0,5.6,-1.2);g.add(cons);
    for(let i=0;i<3;i++){const ins=new THREE.Mesh(new THREE.CylinderGeometry(.22,.32,2.4,10),std({color:0xd9a86a,roughness:.5}));ins.position.set(-1.8+i*1.8,6,.6);g.add(ins);
      for(let k=0;k<5;k++){const d=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.08,12),std({color:0xc9925a}));d.position.set(-1.8+i*1.8,5.1+k*.42,.6);g.add(d)}}
    info(body,name,[['容量','180 MVA'],['油温','62℃ · 正常'],['负载率','58%'],['排油注氮灭火','投运 · 正常']]);L(name,'tl-obj',new THREE.Vector3(0,8.6,0),g);groups.equip.add(g);return g}
  transformer(22,20,'1# 主变');transformer(36,20,'2# 主变');
  const fwall=new THREE.Mesh(new THREE.BoxGeometry(.6,7,7),std({color:0x8a7a66,roughness:.9}));fwall.position.set(29,3.5,20);fwall.castShadow=true;groups.equip.add(fwall);
  const altT=transformer(8,20,'3# 主变');

  // 消防水源
  const pool=new THREE.Group();pool.position.set(-18,0,24);groups.water.add(pool);
  const pw=std({color:0x5d7394,roughness:.8});[[0,-4.6,15,.5],[0,4.6,15,.5],[-7.3,0,.5,9.7],[7.3,0,.5,9.7]].forEach(([x,z,w,d])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,1.4,d),pw);m.position.set(x,.7,z);m.castShadow=true;pool.add(m)});
  const water=new THREE.Mesh(new THREE.PlaneGeometry(14.2,8.8,1,1),new THREE.ShaderMaterial({uniforms:{time:U.time},transparent:true,
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform float time;varying vec2 vUv;void main(){float w=sin(vUv.x*40.0+time*2.0)*sin(vUv.y*30.0-time*1.6);vec3 c=mix(vec3(0.0,0.35,0.5),vec3(0.2,0.9,1.0),0.35+0.25*w);gl_FragColor=vec4(c,0.82);}`}));
  water.rotation.x=-Math.PI/2;water.position.y=1.1;pool.add(water);info(water,'消防水池',[['容积','540 m³'],['液位','4.6 m（92%）'],['水质','正常'],['补水阀','自动']]);
  L('消防水池 · 液位 92%','tl-obj',new THREE.Vector3(-18,3,24));
  const tower=new THREE.Group();tower.position.set(-4,0,26);groups.water.add(tower);
  for(let i=0;i<4;i++){const l=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,9,6),std({color:0x8fa3bd,metalness:.6}));l.position.set(Math.cos(i*Math.PI/2+.78)*1.6,4.5,Math.sin(i*Math.PI/2+.78)*1.6);tower.add(l)}
  const tank=new THREE.Mesh(new THREE.CylinderGeometry(2.4,2.4,3.4,24),std({color:0xc8d4e4,metalness:.4,roughness:.4}));tank.position.y=10.4;tank.castShadow=true;tower.add(tank);
  info(tank,'高位消防水箱',[['容积','18 m³'],['液位','95%'],['稳压泵','正常']]);L('高位消防水箱','tl-obj',new THREE.Vector3(-4,13.5,26));

  // 消防管网
  const pipeMat=len=>new THREE.ShaderMaterial({uniforms:{uLen:{value:len},time:U.time},transparent:true,
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform float uLen,time;varying vec2 vUv;void main(){float s=fract(vUv.x*uLen/3.0-time*1.4);float a=smoothstep(0.0,0.15,s)*(1.0-smoothstep(0.45,0.6,s));
    gl_FragColor=vec4(vec3(0.15,0.65,1.0)*(0.7+a*1.4),0.55+a*0.45);}`});
  const pipes=[[[-33.5,6],[-14,6],[-14,10],[40,10],[40,-24],[-14,-24],[-14,6]],[[-14,10],[-14,28],[-11,28]],[[40,10],[40,28],[30,28]]];
  pipes.forEach(pp=>{const path=new THREE.CurvePath();for(let i=0;i<pp.length-1;i++)path.add(new THREE.LineCurve3(new THREE.Vector3(pp[i][0],.45,pp[i][1]),new THREE.Vector3(pp[i+1][0],.45,pp[i+1][1])));
    const len=path.getLength();const tube=new THREE.Mesh(new THREE.TubeGeometry(path,Math.ceil(len*2),.28,8,false),pipeMat(len));groups.pipe.add(tube);
    info(tube,'消防给水管网',[['管径','DN150'],['末端压力','0.41 MPa'],['状态','压力正常 · 无泄漏']])});
  const hyd=[[-14,-8],[-14,-20],[5,-24],[24,-24],[40,-10],[40,4],[14,10],[-2,10],[30,28]];
  hyd.forEach(([x,z],i)=>{const h=new THREE.Group();h.position.set(x,0,z);const b=new THREE.Mesh(new THREE.CylinderGeometry(.35,.4,1.6,12),std({color:0xe23b3b,emissive:0x5a0808}));b.position.y=.8;h.add(b);
    const c=new THREE.Mesh(new THREE.SphereGeometry(.38,12,8),std({color:0xff5050,emissive:0x6a0a0a}));c.position.y=1.65;h.add(c);groups.pipe.add(h);info(b,'室外消火栓 XHS-'+pad2(i+1),[['压力','0.38 MPa'],['状态','正常'],['最近检查','2026-12-10']])});
  function pad2(n){return String(n).padStart(2,'0')}

  // 疏散通道
  const routes=[[[-30,-18.5],[-30,13],[-2,13],[-2,46]],[[38,-30],[46,-30],[46,13],[2,13],[2,46]],[[10,-6.5],[20,-6.5],[20,13]]];
  routes.forEach(r=>{const g=ribbon(r,1.5,.09);const m=new THREE.Mesh(g,chevronMat(0x2ee59d,g.userData.len/2.2));groups.evac.add(m);info(m,'疏散通道',[['状态','畅通'],['应急照明','正常'],['指示标志','正常']])});
  const asm=new THREE.Mesh(new THREE.PlaneGeometry(9,9),rippleMat(0x2ee59d,.5,0));asm.rotation.x=-Math.PI/2;asm.position.set(0,.1,46);groups.evac.add(asm);
  L('紧急集合点','tl-obj',new THREE.Vector3(0,2,46),groups.evac);

  // 风险四色分区
  const zones=[['重大风险区 · 储能舱区',0xdc3c3d,[-13.5,-23],[32.5,-5]],['较大风险区 · 主变区',0xf18a59,[17.5,15],[41,25.5]],['一般风险区 · 消防水源及物资',0xfbb315,[-44,1],[-9,31]],['低风险区 · 主控楼',0x338ced,[-46,-31],[-25,-17]]];
  zones.forEach(([n,c,a,b])=>{const w=b[0]-a[0],d=b[1]-a[1];const f=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.16,depthWrite:false}));
    f.rotation.x=-Math.PI/2;f.position.set(a[0]+w/2,.06,a[1]+d/2);groups.zone.add(f);
    const ring=[[a[0],a[1]],[b[0],a[1]],[b[0],b[1]],[a[0],b[1]],[a[0],a[1]]];groups.zone.add(new THREE.Mesh(wall(ring,0,1.1),wallMat(c,.9,false)));
    const l=mkLine(ring.map(p=>[p[0],.12,p[1]]),c,2,1);groups.zone.add(l)});

  // 视频点位
  [[-49,-35],[49,-35],[49,35],[-49,35],[-14,-27],[34,-27],[0,6]].forEach(([x,z],i)=>{const g=new THREE.Group();g.position.set(x,0,z);
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.1,.14,6,6),std({color:0x9fb3cc,metalness:.6}));pole.position.y=3;g.add(pole);
    const head=new THREE.Mesh(new THREE.BoxGeometry(.8,.45,.45),std({color:0xe6eef8,emissive:0x113355}));head.position.y=6.1;g.add(head);
    const cone=new THREE.Mesh(new THREE.ConeGeometry(4,9,24,1,true),new THREE.MeshBasicMaterial({color:0x36c5ff,transparent:true,opacity:.07,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));
    const dir=new THREE.Vector3(-x,0,-z).normalize();cone.position.set(dir.x*4,3.5,dir.z*4);cone.lookAt(dir.x*9,0,dir.z*9);cone.rotateX(Math.PI/2);g.add(cone);
    groups.cam.add(g);info(head,'视频监控 CAM-'+pad2(i+1),[['类型','球机 · 智能分析'],['状态','在线'],['AI 识别','烟火 / 入侵 / 未戴安全帽']])});

  // 巡检机器狗
  const dog=new THREE.Group();const dm=std({color:0xf2f5fa,metalness:.3,roughness:.4,emissive:0x0a2040});
  const body=new THREE.Mesh(new THREE.BoxGeometry(1.6,.6,.7),dm);body.position.y=1.1;dog.add(body);const head=new THREE.Mesh(new THREE.BoxGeometry(.5,.45,.5),dm);head.position.set(.95,1.35,0);dog.add(head);
  const eye=new THREE.Mesh(new THREE.BoxGeometry(.05,.12,.36),new THREE.MeshBasicMaterial({color:0x5fe3ff}));eye.position.set(1.21,1.38,0);dog.add(eye);
  const legs=[];[[.6,.28],[.6,-.28],[-.6,.28],[-.6,-.28]].forEach(([x,z])=>{const l=new THREE.Mesh(new THREE.BoxGeometry(.16,.9,.16),std({color:0x3a4a62}));l.position.set(x,.45,z);dog.add(l);legs.push(l)});
  const beam=new THREE.Mesh(new THREE.ConeGeometry(1.6,5,20,1,true),new THREE.MeshBasicMaterial({color:0x5fe3ff,transparent:true,opacity:.14,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
  beam.rotation.z=Math.PI/2;beam.position.set(3.6,.9,0);dog.add(beam);dog.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(dog);
  info(body,'巡检机器狗 R-01',[['任务','储能舱区例行巡检'],['进度','巡检点 14 / 22'],['电量','78%'],['识别','红外测温 · 烟雾 · 异响']]);
  const dogLbl=L('巡检机器狗 · 巡检中','tl-obj',new THREE.Vector3(0,2.6,0),dog);
  const patrol=new THREE.CatmullRomCurve3([[-16,-26],[36,-26],[36,-1],[-16,-1]].map(p=>new THREE.Vector3(p[0],0,p[1])),true,'catmullrom',.1);

  // 漫游路径
  const tour=new THREE.CatmullRomCurve3([[60,30,50],[0,26,70],[-62,24,40],[-62,28,-40],[0,30,-66],[60,26,-40]].map(p=>new THREE.Vector3(...p)),true);
  let touring=false,tourT=0;

  // 场站切换
  let cur=null,curEss=true;
  function load(s){cur=s;const ess=s.type==='储能电站',isE=s===EMG;setVis(cabGroup,ess&&groups.equip.visible);setVis(hvRoom,!ess&&groups.build.visible);setVis(altT,!ess&&groups.equip.visible);curEss=ess;
    [hotLbl,hotRip,heat,hotLight].forEach(o=>o.visible=isE);
    cabs[2].material.emissive.setHex(0);document.querySelector('#twinName').textContent=s.name;
    zones.forEach(()=>{});}
  function focus(k){if(k==='cab3'){const p=cab3.position;tw.go(camera,controls,new THREE.Vector3(p.x+30,30,p.z+44),new THREE.Vector3(p.x+2,1.5,p.z+6),1400)}else tw.go(camera,controls,HOME.p,HOME.t,1200)}

  // 交互
  const ray=new THREE.Raycaster();let hov=null;const box=document.querySelector('#info3d');
  function pick(ndc){ray.setFromCamera(ndc,camera);const hs=ray.intersectObjects(pickables.filter(o=>{let v=true;o.traverseAncestors(a=>{if(!a.visible)v=false});return v&&o.visible}),false);return hs.length?hs[0].object:null}
  function onMove(ndc,e){const o=pick(ndc);dom.style.cursor=o?'pointer':'';if(!o)return hideTip();showTip(e,`<div class="h">${o.userData.info.t}</div><div class="k">点击查看详情</div>`)}
  function onClick(ndc){const o=pick(ndc);if(!o)return;const i=o.userData.info;box.style.display='block';
    box.innerHTML=`<button class="x" id="i3x">×</button><div class="t">${i.t}</div><div class="kv">${i.rows.map(([k,v])=>`<span>${k}</span><span>${v}</span>`).join('')}</div>`;
    document.querySelector('#i3x').onclick=()=>box.style.display='none'}
  function setLayer(k,v){setVis(groups[k],v);if(cur)load(cur)}
  function setTour(v){touring=v;controls.enabled=!v;if(!v)tw.go(camera,controls,HOME.p,HOME.t,900)}

  function update(t,dt){U.time.value=t;
    const k=(t*.022)%1;const p=patrol.getPointAt(k),q=patrol.getPointAt((k+.002)%1);dog.position.copy(p);dog.lookAt(q);dog.rotateY(-Math.PI/2);legs.forEach((l,i)=>l.rotation.z=Math.sin(t*10+i*Math.PI/2)*.35);
    if(cur===EMG){const s=.5+.5*Math.sin(t*4);cab3.material.emissive.setRGB(.9*s,.08*s,.05*s);hotLight.intensity=40+40*s;
      const a=heatGeo.attributes.position.array;hs.forEach((h,i)=>{h.y+=h.v*dt*2.2;if(h.y>9){h.y=0}a[i*3]=cab3.position.x+h.x*(1+h.y*.08);a[i*3+1]=3+h.y;a[i*3+2]=cab3.position.z+h.z*(1+h.y*.08)});heatGeo.attributes.position.needsUpdate=true}
    if(touring){tourT=(tourT+dt*.018)%1;camera.position.copy(tour.getPointAt(tourT));camera.lookAt(0,0,0);controls.target.set(0,0,0)}else{tw.step(performance.now());controls.update()}}
  function resize(w,h){camera.aspect=w/h;camera.updateProjectionMatrix();labels.setSize(w,h);lineMats.forEach(m=>m.resolution.set(w,h))}
  load(EMG);
  return{scene,camera,controls,labels,update,resize,onMove,onClick,setLayer,setTour,focus,load,home:()=>focus(null)}
}

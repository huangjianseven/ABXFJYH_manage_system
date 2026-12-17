import * as THREE from 'three';
export const U={time:{value:0}};
const V=`varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
export function pillarMat(color,opacity=1){return new THREE.ShaderMaterial({uniforms:{uColor:{value:new THREE.Color(color)},uOp:{value:opacity},uPulse:{value:0},time:U.time},
  vertexShader:V,fragmentShader:`uniform vec3 uColor;uniform float uOp;uniform float uPulse;uniform float time;varying vec2 vUv;
  void main(){float a=pow(1.0-vUv.y,1.6);float p=1.0+uPulse*0.6*sin(time*5.0);gl_FragColor=vec4(uColor*1.6*p,a*uOp);}`,
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide})}
export function rippleMat(color,speed=.55,phase=0,opacity=1){return new THREE.ShaderMaterial({uniforms:{uColor:{value:new THREE.Color(color)},uOp:{value:opacity},uSpeed:{value:speed},uPh:{value:phase},time:U.time},
  vertexShader:V,fragmentShader:`uniform vec3 uColor;uniform float uOp,uSpeed,uPh,time;varying vec2 vUv;
  void main(){float d=length(vUv-0.5)*2.0;if(d>1.0)discard;float t=fract(time*uSpeed+uPh);
  float ring=smoothstep(t-0.18,t,d)*(1.0-smoothstep(t,t+0.03,d))*(1.0-t);
  float t2=fract(time*uSpeed+uPh+0.5);float ring2=smoothstep(t2-0.18,t2,d)*(1.0-smoothstep(t2,t2+0.03,d))*(1.0-t2);
  float core=(1.0-smoothstep(0.0,0.22,d))*0.55;float edge=smoothstep(0.26,0.28,d)*(1.0-smoothstep(0.3,0.32,d))*0.9;
  gl_FragColor=vec4(uColor*1.4,(ring+ring2+core+edge)*uOp);}`,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})}
export function flowMat(color,speed=.35,phase=0){return new THREE.ShaderMaterial({uniforms:{uColor:{value:new THREE.Color(color)},uSpeed:{value:speed},uPh:{value:phase},time:U.time},
  vertexShader:V,fragmentShader:`uniform vec3 uColor;uniform float uSpeed,uPh,time;varying vec2 vUv;
  void main(){float h=fract(time*uSpeed+uPh);float x=vUv.x;float tail=smoothstep(h-0.28,h,x)*step(x,h);
  float a=0.16+tail*1.2;gl_FragColor=vec4(uColor*(1.0+tail*1.6),a);}`,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})}
export function wallMat(color,opacity=.7,scan=true){return new THREE.ShaderMaterial({uniforms:{uColor:{value:new THREE.Color(color)},uOp:{value:opacity},uScan:{value:scan?1:0},time:U.time},
  vertexShader:V,fragmentShader:`uniform vec3 uColor;uniform float uOp,uScan,time;varying vec2 vUv;
  void main(){float a=pow(1.0-vUv.y,2.2)*0.75;float s=fract(time*0.35);float band=uScan*smoothstep(0.06,0.0,abs(vUv.y-s))*0.7*(1.0-s);
  float stripe=uScan*0.12*step(0.5,fract(vUv.x*240.0))*(1.0-vUv.y);
  gl_FragColor=vec4(uColor*1.3,(a+band+stripe)*uOp);}`,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending})}
export function chevronMat(color,count){return new THREE.ShaderMaterial({uniforms:{uColor:{value:new THREE.Color(color)},uN:{value:count},time:U.time},
  vertexShader:V,fragmentShader:`uniform vec3 uColor;uniform float uN,time;varying vec2 vUv;
  void main(){float v=fract(vUv.x*uN-time*1.2-abs(vUv.y-0.5)*0.9);float c=smoothstep(0.0,0.06,v)*(1.0-smoothstep(0.32,0.4,v));
  float edge=smoothstep(0.42,0.5,abs(vUv.y-0.5))*0.6;gl_FragColor=vec4(uColor*1.3,c*0.95+0.12+edge);}`,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})}
export function gridMat(color,step=4,radius=110,base=0x050d1e){return new THREE.ShaderMaterial({uniforms:{uColor:{value:new THREE.Color(color)},uBase:{value:new THREE.Color(base)},uStep:{value:step},uR:{value:radius}},
  vertexShader:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform vec3 uColor,uBase;uniform float uStep,uR;varying vec3 vW;
  void main(){vec2 p=vW.xz/uStep;vec2 g=abs(fract(p-0.5)-0.5)/fwidth(p);float line=1.0-min(min(g.x,g.y),1.0);
  vec2 p2=vW.xz/(uStep*5.0);vec2 g2=abs(fract(p2-0.5)-0.5)/fwidth(p2);float line2=1.0-min(min(g2.x,g2.y),1.0);
  float d=length(vW.xz);float fade=1.0-smoothstep(uR*0.25,uR,d);
  vec3 col=uBase+uColor*(line*0.18+line2*0.35)*fade+uColor*0.06*(1.0-smoothstep(0.0,uR*0.7,d));gl_FragColor=vec4(col,1.0);}`})}
export function ribbon(points,width,y=0){// flat strip along polyline (xz), uv.x = distance ratio
  const pos=[],uv=[],idx=[];let L=0;const ds=[0];for(let i=1;i<points.length;i++){L+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);ds.push(L)}
  points.forEach((p,i)=>{const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];let dx=b[0]-a[0],dz=b[1]-a[1];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
    const nx=-dz*width/2,nz=dx*width/2;pos.push(p[0]+nx,y,p[1]+nz,p[0]-nx,y,p[1]-nz);uv.push(ds[i]/L,0,ds[i]/L,1);
    if(i<points.length-1){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.userData.len=L;return g}
export function wall(points,y0,h){const pos=[],uv=[],idx=[];let L=0;const ds=[0];for(let i=1;i<points.length;i++){L+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);ds.push(L)}
  points.forEach((p,i)=>{pos.push(p[0],y0,p[1],p[0],y0+h,p[1]);uv.push(ds[i]/L,0,ds[i]/L,1);if(i<points.length-1){const k=i*2;idx.push(k,k+2,k+1,k+1,k+2,k+3)}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);return g}
export function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
export const dotTex=()=>canvasTex(64,64,(g,w,h)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.8)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,h)});
export const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
export function tweener(){let job=null;return{go(cam,ctl,pos,tgt,ms=1100){job={t0:performance.now(),ms,p0:cam.position.clone(),t0v:ctl.target.clone(),p1:pos.clone(),t1:tgt.clone(),cam,ctl}},
  step(now){if(!job)return;const k=Math.min(1,(now-job.t0)/job.ms),e=ease(k);job.cam.position.lerpVectors(job.p0,job.p1,e);job.ctl.target.lerpVectors(job.t0v,job.t1,e);if(k>=1)job=null},get busy(){return!!job},stop(){job=null}}}

export function setVis(o,v){o.visible=v;o.traverse(c=>{if(c.isCSS2DObject)c.visible=v&&!c.userData.off})}

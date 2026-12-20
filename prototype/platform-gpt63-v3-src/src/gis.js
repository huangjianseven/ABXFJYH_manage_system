// 二维 GIS 一张图（云南州市、县区边界）
import {CITIES,COUNTIES} from './store.js';
import {OUTLINE} from './data.js';
import {showTip,hideTip,esc} from './ui.js';
const NS='http://www.w3.org/2000/svg';
const pd=poly=>'M'+poly.map(p=>p[0].toFixed(2)+','+p[1].toFixed(2)).join('L')+'Z';
const FILL=['#123764','#10325c','#143d6e','#0f305a','#133a68','#113561','#153f71','#10335d','#12386a','#0f2f58','#143c6c','#113660','#133965','#10325b','#153e6f','#113460'];
const box=(b,pad=1.2)=>[b[0]-pad,b[1]-pad,b[2]-b[0]+pad*2,b[3]-b[1]+pad*2];
const PROV=(()=>{const xs=OUTLINE.map(p=>p[0]),ys=OUTLINE.map(p=>p[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]})();
// opts:{height, points:(scope)=>[{x,y,c,r,tip,id,pulse,label}], onPoint, onScope, drill:true, labels:true}
export function mountGis(el,opts){const H=opts.height||520;const sc={city:opts.city??null,county:opts.county??null};
  el.innerHTML=`<div style="position:relative;height:${H}px;background:radial-gradient(ellipse at 50% 45%,#0f2546,#081427 70%);border-radius:6px;overflow:hidden">
    <svg width="100%" height="100%" style="display:block"><defs><filter id="gl"><feGaussianBlur stdDeviation=".35"/></filter>
    <pattern id="gp" width="2" height="2" patternUnits="userSpaceOnUse"><path d="M2 0H0V2" fill="none" stroke="#1a3a66" stroke-width=".04"/></pattern></defs>
    <g class="vp"><rect x="-40" y="-40" width="120" height="120" fill="url(#gp)"/><path class="glow" fill="none" stroke="#36c5ff" stroke-width=".8" opacity=".35" filter="url(#gl)"/>
    <g class="ct"></g><g class="cb"></g><path class="ol" fill="none" stroke="#7fe0ff" stroke-width=".22"/><g class="lb"></g><g class="pt"></g></g></svg>
    ${opts.ctrl?`<div class="gis-ctl"><button data-z="in" title="放大">+</button><button data-z="out" title="缩小">−</button><button data-z="home" title="复位">⟲</button></div>`:''}<div class="gis-crumb" style="position:absolute;left:12px;top:10px;font-size:14px;color:#a7b8d2;background:rgba(5,13,28,.8);padding:4px 10px;border-radius:4px;border:1px solid #1b3253"></div></div>`;
  const svg=el.querySelector('svg'),g=k=>svg.querySelector('.'+k);
  g('glow').setAttribute('d',pd(OUTLINE));g('ol').setAttribute('d',pd(OUTLINE));
  COUNTIES.forEach(k=>{const p=document.createElementNS(NS,'path');p.setAttribute('d',k.polys.map(pd).join(''));p.setAttribute('fill',FILL[k.city]);p.setAttribute('stroke','#2b5a94');p.setAttribute('stroke-width','.05');
    p.dataset.k=k.i;p.style.cursor=opts.drill===false?'default':'pointer';p.addEventListener('mousemove',e=>{p.setAttribute('fill','#1d4f8a');showTip(e,`<div class="h">${esc(CITIES[k.city].name)} · ${esc(k.name)}</div><div style="color:#a7b8d2">${sc.city==null?'点击下钻至州市':'点击下钻至县区'}</div>`)});
    p.addEventListener('mouseleave',()=>{paint();hideTip()});p.addEventListener('click',()=>{if(opts.drill===false)return;if(sc.city!==k.city)set({city:k.city,county:null});else set({county:k.i})});g('ct').appendChild(p)});
  CITIES.forEach(c=>{const p=document.createElementNS(NS,'path');p.setAttribute('d',c.polys.map(pd).join(''));p.setAttribute('fill','none');p.setAttribute('stroke','#5cbcff');p.setAttribute('stroke-width','.13');p.setAttribute('pointer-events','none');g('cb').appendChild(p)});
  let vb=box(PROV,1.5),W=el.clientWidth||800;
  const fit=b=>{const ar=(el.clientWidth||800)/H;let[x,y,w,h]=box(b,b===PROV?1.5:.8);if(w/h<ar){const nw=h*ar;x-=(nw-w)/2;w=nw}else{const nh=w/ar;y-=(nh-h)/2;h=nh}return[x,y,w,h]};
  function anim(to){const fr=[...vb],t0=performance.now();(function st(t){const k=Math.min(1,(t-t0)/550),e=1-Math.pow(1-k,3);vb=fr.map((v,i)=>v+(to[i]-v)*e);svg.setAttribute('viewBox',vb.join(' '));drawPts();if(k<1)requestAnimationFrame(st)})(t0)}
  function paint(){svg.querySelectorAll('.ct path').forEach(p=>{const k=COUNTIES[+p.dataset.k];const inC=sc.city==null||k.city===sc.city,inK=sc.county==null||k.i===sc.county;p.setAttribute('fill',inC&&inK?FILL[k.city]:'#0b1c33');p.setAttribute('opacity',inC?1:.55)})}
  function labels(){const L=g('lb');L.innerHTML='';const u=vb[2]/(el.clientWidth||800);
    const add=(x,y,t,sz,c)=>{const tx=document.createElementNS(NS,'text');tx.setAttribute('x',x);tx.setAttribute('y',y);tx.setAttribute('text-anchor','middle');tx.setAttribute('font-size',sz*u);tx.setAttribute('fill',c);tx.setAttribute('pointer-events','none');
      tx.setAttribute('paint-order','stroke');tx.setAttribute('stroke','#06101e');tx.setAttribute('stroke-width',3*u);tx.textContent=t;L.appendChild(tx)};
    if(opts.labels===false)return;if(sc.city==null)CITIES.forEach(c=>add(c.seed[0],c.seed[1],c.name,14,'#dbe9fa'));else COUNTIES.filter(k=>k.city===sc.city&&(sc.county==null||k.i===sc.county)).forEach(k=>add(k.seed[0],k.seed[1]-.15,k.name,13,'#bcd6f2'))}
  function drawPts(){const P=g('pt');P.innerHTML=opts.overlay?opts.overlay(sc,vb[2]/(el.clientWidth||800)):'';const u=vb[2]/(el.clientWidth||800);const pts=opts.points(sc);
    pts.forEach(p=>{const gg=document.createElementNS(NS,'g');gg.setAttribute('transform',`translate(${p.x},${p.y})`);gg.style.cursor='pointer';
      if(p.pulse){const h=document.createElementNS(NS,'circle');h.setAttribute('r',(p.r||5)*u);h.setAttribute('fill','none');h.setAttribute('stroke',p.c);h.setAttribute('stroke-width',2*u);
        h.innerHTML=`<animate attributeName="r" from="${(p.r||5)*u}" to="${(p.r||5)*3.2*u}" dur="1.6s" repeatCount="indefinite"/><animate attributeName="opacity" from=".9" to="0" dur="1.6s" repeatCount="indefinite"/>`;gg.appendChild(h)}
      if(p.svg){const w=document.createElementNS(NS,'g');w.setAttribute('transform',`scale(${u})`);w.innerHTML=p.svg;gg.appendChild(w)}else{
      const c=document.createElementNS(NS,'circle');c.setAttribute('r',(p.r||5)*u);c.setAttribute('fill',p.c);c.setAttribute('stroke','#06101e');c.setAttribute('stroke-width',1.5*u);gg.appendChild(c);}
      if(p.label&&(sc.county!=null||p.always)){const t=document.createElementNS(NS,'text');t.setAttribute('y',-(p.r||5)*u-4*u);t.setAttribute('text-anchor','middle');t.setAttribute('font-size',12*u);t.setAttribute('fill','#e8f0fb');
        t.setAttribute('paint-order','stroke');t.setAttribute('stroke','#06101e');t.setAttribute('stroke-width',3*u);t.textContent=p.label;gg.appendChild(t)}
      gg.addEventListener('mousemove',e=>{e.stopPropagation();showTip(e,p.tip)});gg.addEventListener('mouseleave',hideTip);gg.addEventListener('click',e=>{e.stopPropagation();opts.onPoint&&opts.onPoint(p)});P.appendChild(gg)});labels()}
  function crumb(){const c=el.querySelector('.gis-crumb');const parts=[`<a data-c="top" style="cursor:pointer">全省</a>`];if(sc.city!=null)parts.push(sc.county!=null?`<a data-c="city" style="cursor:pointer">${CITIES[sc.city].name}</a>`:`<span style="color:#fff">${CITIES[sc.city].name}</span>`);
    if(sc.county!=null)parts.push(`<span style="color:#fff">${COUNTIES[sc.county].name}</span>`);c.innerHTML=parts.join(' › ');
    c.querySelectorAll('[data-c]').forEach(a=>a.onclick=()=>set(a.dataset.c==='top'?{city:null,county:null}:{county:null}))}
  function set(p){Object.assign(sc,p);paint();crumb();anim(fit(sc.county!=null?COUNTIES[sc.county].bbox:sc.city!=null?CITIES[sc.city].bbox:PROV));opts.onScope&&opts.onScope({...sc})}
  el.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>{const z=b.dataset.z;if(z==='home'){set({city:null,county:null});return}const k=z==='in'?.75:1.33;const[x,y,w,h]=vb;anim([x+w*(1-k)/2,y+h*(1-k)/2,w*k,h*k])});
  vb=fit(sc.county!=null?COUNTIES[sc.county].bbox:sc.city!=null?CITIES[sc.city].bbox:PROV);svg.setAttribute('viewBox',vb.join(' '));paint();crumb();drawPts();
  return{set,redraw:drawPts,scope:()=>({...sc})}}

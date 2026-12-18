// 安消场所及风险防控地图：二维逐级下钻（全省 → 州市 → 县区 → 场所），突出数量、弱化散点
import {OUTLINE} from './data.js';
import {SITES,CITIES,COUNTIES,ALARMS,DEVICES,MAJOR,LVN,LVC,isOpen,ST_GROUP} from './model.js';
import {state,set,onChange,topicCat} from './state.js';
import {esc,showTip,hideTip} from './ui.js';
const NS='http://www.w3.org/2000/svg';
const pd=poly=>'M'+poly.map(p=>p[0].toFixed(2)+','+p[1].toFixed(2)).join('L')+'Z';
const PROV=(()=>{const xs=OUTLINE.map(p=>p[0]),ys=OUTLINE.map(p=>p[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]})();
const hash=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))|0;return h};
// 当前筛选下的风险点（未闭环标准告警）
export function riskAlarms(){const c=topicCat()||state.catF;return ALARMS.filter(a=>(state.stg==='已闭环'||isOpen(a))&&(!c||a.cat===c)&&(!state.lv||a.lv===state.lv)&&(!state.stg||ST_GROUP[a.status]===state.stg)&&(!state.type||a.type===state.type))}
export function levelCounts(){const c=topicCat()||state.catF;const inA=s=>(state.city==null||s.ci===state.city)&&(state.county==null||s.ki===state.county);
  return[0,1,2,3,4].map(l=>ALARMS.filter(a=>(state.stg==='已闭环'||isOpen(a))&&(!c||a.cat===c)&&a.lv===l&&inA(a.site)&&(!state.stg||ST_GROUP[a.status]===state.stg)&&(!state.type||a.type===state.type)).length)}
export function mountMap(el,{onSite,onAlarm,onMajor}){
  el.innerHTML=`<svg class="m2d" width="100%" height="100%"><defs>
    <radialGradient id="mbg" cx="50%" cy="45%" r="65%"><stop offset="0" stop-color="#11325e"/><stop offset="1" stop-color="#071630"/></radialGradient>
    <filter id="mgl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".45"/></filter>
    <linearGradient id="mfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a4a86"/><stop offset="1" stop-color="#0f2f5c"/></linearGradient></defs>
    <g class="vp"><path class="o1" fill="none" stroke="#36c5ff" stroke-width="1.4" opacity=".25" filter="url(#mgl)"/><path class="o0" fill="#0a1c38" stroke="none" transform="translate(.35,.5)"/>
    <g class="ct"></g><g class="cb"></g><path class="ol" fill="none" stroke="#8fe3ff" stroke-width=".18"/><g class="lb"></g><g class="pt"></g><g class="bd"></g></g></svg>`;
  const svg=el.querySelector('svg'),g=k=>svg.querySelector('.'+k);g('o1').setAttribute('d',pd(OUTLINE));g('o0').setAttribute('d',pd(OUTLINE));g('ol').setAttribute('d',pd(OUTLINE));
  COUNTIES.forEach(k=>{const p=document.createElementNS(NS,'path');p.setAttribute('d',k.polys.map(pd).join(''));p.setAttribute('stroke','#2f5f9a');p.setAttribute('stroke-width','.04');p.dataset.k=k.i;p.style.cursor='pointer';
    p.addEventListener('mousemove',e=>{p.setAttribute('fill','#245a9c');const n=riskAlarms().filter(a=>a.site.ki===k.i).length;showTip(e,`<div class="h">${esc(CITIES[k.city].name)} · ${esc(k.name)}</div><div>未闭环风险 ${n} 处</div><div style="color:#9db0cc">${state.city==null?'点击下钻至州市':state.county==null?'点击下钻至县区':'点击切换县区'}</div>`)});
    p.addEventListener('mouseleave',()=>{paint();hideTip()});
    p.addEventListener('click',()=>{if(state.city!==k.city)set({city:k.city,county:null,site:null});else set({county:k.i,site:null})});g('ct').appendChild(p)});
  CITIES.forEach(c=>{const p=document.createElementNS(NS,'path');p.setAttribute('d',c.polys.map(pd).join(''));p.setAttribute('fill','none');p.setAttribute('stroke','#5cbcff');p.setAttribute('stroke-width','.12');p.setAttribute('pointer-events','none');p.dataset.c=c.i;g('cb').appendChild(p)});
  let vb=[0,0,1,1];const W=()=>el.clientWidth||900,H=()=>el.clientHeight||560;
  const fitB=b=>{const ar=W()/H();let x=b[0]-1,y=b[1]-1,w=b[2]-b[0]+2,h=b[3]-b[1]+2;if(b!==PROV){x-=.6;y-=.6;w+=1.2;h+=1.2}if(w/h<ar){const nw=h*ar;x-=(nw-w)/2;w=nw}else{const nh=w/ar;y-=(nh-h)/2;h=nh}return[x,y,w,h]};
  const target=()=>fitB(state.county!=null?COUNTIES[state.county].bbox:state.city!=null?CITIES[state.city].bbox:PROV);
  function anim(to){const fr=[...vb],t0=performance.now();(function st(t){const k=Math.min(1,(t-t0)/600),e=1-Math.pow(1-k,3);vb=fr.map((v,i)=>v+(to[i]-v)*e);svg.setAttribute('viewBox',vb.join(' '));if(k<1)requestAnimationFrame(st);else draw()})(t0)}
  function paint(){svg.querySelectorAll('.ct path').forEach(p=>{const k=COUNTIES[+p.dataset.k];const inC=state.city==null||k.city===state.city,inK=state.county==null||k.i===state.county;
    p.setAttribute('fill',inC&&inK?(state.county===k.i?'#1d4f8f':'url(#mfill)'):'#0b1c36');p.setAttribute('opacity',inC?1:.6)});
    svg.querySelectorAll('.cb path').forEach(p=>p.setAttribute('stroke-opacity',state.city==null||+p.dataset.c===state.city?1:.35))}
  const u=()=>vb[2]/W();
  function txt(x,y,t,sz,c,w=400,anchor='middle'){return`<text x="${x}" y="${y}" font-size="${sz*u()}" fill="${c}" font-weight="${w}" text-anchor="${anchor}" paint-order="stroke" stroke="#06101e" stroke-width="${3*u()}" pointer-events="none">${esc(t)}</text>`}
  function draw(){const U=u();const R=riskAlarms();const lb=g('lb'),pt=g('pt'),bd=g('bd');let L='',P='',B='';
    const level=state.county!=null?'county':state.city!=null?'city':'prov';
    // 区域名称
    const has=m=>state.devCat?DEVICES.some(d=>d.c===state.devCat&&d.st!=='在线'&&m(d.site)):R.some(a=>m(a.site));
    if(level==='prov')CITIES.forEach(c=>{if(!has(s=>s.ci===c.i))L+=txt(c.seed[0],c.seed[1]+.25,c.name,14,'#cfe3fa')});
    else COUNTIES.filter(k=>k.city===state.city&&(level==='city'||k.i===state.county)).forEach(k=>{if(level==='city'&&has(s=>s.ki===k.i))return;L+=txt(k.seed[0],k.seed[1]+(level==='city'?.55:.9),k.name,14,'#cfe3fa')});
    // 设备图层（选择设备类别时）
    const devC=state.devCat;
    // 数量徽标：全省按州市、州市按县区聚合
    const badge=(x,y,n,maxLv,label,key)=>{const r=(13+Math.min(10,Math.sqrt(n)*2.4))*U;const c=LVC[maxLv]||'#338ced';
      return`<g class="bdg" data-key="${key}" transform="translate(${x},${y})" style="cursor:pointer"><circle r="${r*1.45}" fill="${c}" opacity=".16"/><circle r="${r}" fill="#0a1a33" stroke="${c}" stroke-width="${2*U}"/>
        <text y="${5.5*U}" text-anchor="middle" font-size="${16*U}" font-weight="700" fill="#fff" class="num">${n}</text>${label?`<text y="${r+15*U}" text-anchor="middle" font-size="${12*U}" fill="#9db0cc" paint-order="stroke" stroke="#06101e" stroke-width="${3*U}">${label}</text>`:''}</g>`};
    if(level!=='county'){const groups=level==='prov'?CITIES.map(c=>({key:'c'+c.i,n:c.name,x:c.seed[0],y:c.seed[1],m:s=>s.ci===c.i})):COUNTIES.filter(k=>k.city===state.city).map(k=>({key:'k'+k.i,n:k.name,x:k.seed[0],y:k.seed[1],m:s=>s.ki===k.i}));
      groups.forEach(gr=>{if(devC){const D=DEVICES.filter(d=>d.c===devC&&d.st!=='在线'&&gr.m(d.site));if(D.length)B+=badge(gr.x,gr.y-.55,D.length,D.some(d=>d.st==='告警')?1:2,gr.n+' · 异常设备',gr.key);return}
        const A=R.filter(a=>gr.m(a.site));if(A.length)B+=badge(gr.x,gr.y-.55,A.length,Math.min(...A.map(a=>a.lv)),gr.n,gr.key)});
      // 弱化的散点
      R.filter(a=>level==='prov'||a.site.ci===state.city).forEach(a=>{const j=(hash(a.id)%100)/100;P+=`<circle cx="${a.site.x+(j-.5)*.3}" cy="${a.site.y+((hash(a.id+'y')%100)/100-.5)*.3}" r="${2.2*U}" fill="${LVC[a.lv]}" opacity=".45" pointer-events="none"/>`})}
    else{// 县区：场所级点位
      const S=SITES.filter(s=>s.ki===state.county);
      S.forEach(s=>{const A=R.filter(a=>a.site===s);const sel=state.site===s;const r=(A.length?9:5)*U*(sel?1.3:1);const c=A.length?LVC[Math.min(...A.map(a=>a.lv))]:'#2fd27a';
        P+=`<g class="st" data-s="${s.id}" transform="translate(${s.x},${s.y})" style="cursor:pointer">${A.length?`<circle r="${r*1.9}" fill="${c}" opacity=".18"/>`:''}<circle r="${r}" fill="${A.length?c:'#0a1a33'}" stroke="${A.length?'#06101e':c}" stroke-width="${(A.length?1.5:2)*U}"/>
          ${A.length?`<text y="${4.5*U}" text-anchor="middle" font-size="${12*U}" font-weight="700" fill="#06101e">${A.length}</text>`:''}${sel?`<circle r="${r+6*U}" fill="none" stroke="#fff" stroke-width="${1.5*U}"/>`:''}</g>`+txt(s.x,s.y-r-6*U,s.name,13,sel?'#fff':'#bcd6f2',sel?600:400)});
      if(devC||Object.values(state.layers).some(Boolean)){const cats=new Set([devC,...Object.keys(state.layers).filter(k=>state.layers[k])].filter(Boolean));
        DEVICES.filter(d=>cats.has(d.c)&&d.site.ki===state.county).forEach(d=>{const h=hash(d.id);const x=d.site.x+((h%200)/200-.5)*1.1,y=d.site.y+(((h>>8)%200)/200-.5)*1.1;const c={在线:'#36c5ff',告警:'#dc3c3d',故障:'#f18a59',屏蔽:'#7d8aa3',离线:'#45526b'}[d.st];
          P+=`<rect class="dv" data-d="${d.id}" x="${x-3*U}" y="${y-3*U}" width="${6*U}" height="${6*U}" rx="${1*U}" fill="${c}" opacity="${d.st==='在线'?.55:1}" style="cursor:pointer"/>`})}}
    // 重大事件
    MAJOR.filter(m=>m.state!=='已归档'&&(!topicCat()||m.cat===topicCat())).forEach(m=>{const s=m.site;B+=`<g class="mj" data-m="${m.id}" transform="translate(${s.x},${s.y})" style="cursor:pointer"><circle r="${10*U}" fill="none" stroke="#ff4d4d" stroke-width="${2.5*U}"><animate attributeName="r" from="${8*U}" to="${30*U}" dur="1.6s" repeatCount="indefinite"/><animate attributeName="opacity" from="1" to="0" dur="1.6s" repeatCount="indefinite"/></circle>
      <circle r="${7*U}" fill="#dc3c3d" stroke="#fff" stroke-width="${1.5*U}"/><g transform="translate(${12*U},${-26*U})"><rect width="${150*U}" height="${22*U}" rx="${3*U}" fill="#b4201f"/><text x="${8*U}" y="${15.5*U}" font-size="${13*U}" fill="#fff">重大事件 · ${esc(s.name.slice(0,8))}</text></g></g>`});
    lb.innerHTML=L;pt.innerHTML=P;bd.innerHTML=B;
    bd.querySelectorAll('.bdg').forEach(n=>{const k=n.dataset.key;n.onclick=()=>k[0]==='c'?set({city:+k.slice(1),county:null,site:null}):set({county:+k.slice(1),site:null});
      n.onmousemove=e=>{const isC=k[0]==='c';const m=isC?s=>s.ci===+k.slice(1):s=>s.ki===+k.slice(1);const A=riskAlarms().filter(a=>m(a.site));
        showTip(e,`<div class="h">${isC?CITIES[+k.slice(1)].name:COUNTIES[+k.slice(1)].name}</div>${devC?`<div>${esc(devC)} 异常 ${DEVICES.filter(d=>d.c===devC&&d.st!=='在线'&&m(d.site)).length} 台</div>`:[1,2,3,4].map(l=>`<div><span style="color:${LVC[l]}">●</span> ${LVN[l]} ${A.filter(a=>a.lv===l).length}</div>`).join('')}<div style="color:#9db0cc">点击下钻</div>`)};n.onmouseleave=hideTip});
    pt.querySelectorAll('.st').forEach(n=>{const s=SITES[+n.dataset.s];n.onclick=()=>{set({site:s});onSite&&onSite(s)};n.onmousemove=e=>{const A=riskAlarms().filter(a=>a.site===s);showTip(e,`<div class="h">${esc(s.name)}</div><div>${esc(s.type)} · 未闭环风险 ${A.length}</div><div style="color:#9db0cc">点击查看场所摘要</div>`)};n.onmouseleave=hideTip});
    pt.querySelectorAll('.dv').forEach(n=>{const d=DEVICES.find(x=>x.id===n.dataset.d);n.onclick=()=>onSite&&onSite(null,d);n.onmousemove=e=>showTip(e,`<div class="h">${esc(d.name)}</div><div>${esc(d.c)} · ${d.st}</div><div class="num" style="color:#9db0cc">${d.id}</div>`);n.onmouseleave=hideTip});
    bd.querySelectorAll('.mj').forEach(n=>{n.onclick=()=>onMajor&&onMajor(MAJOR.find(m=>m.id===n.dataset.m))})}
  vb=target();svg.setAttribute('viewBox',vb.join(' '));paint();draw();
  const ro=new ResizeObserver(()=>{vb=target();svg.setAttribute('viewBox',vb.join(' '));draw()});ro.observe(el);
  onChange(p=>{if(!el.isConnected)return;if('city'in p||'county'in p){paint();anim(target())}else if(['site','lv','stg','type','topic','devCat','layers','catF','tick'].some(k=>k in p))draw()});
  return{redraw:draw}}

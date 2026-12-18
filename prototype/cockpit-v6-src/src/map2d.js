// 安消场所及风险防控地图：二维逐级下钻（全省 → 州市 → 县区 → 场所）；以光柱和数量徽标突出数量，弱化散点
import {OUTLINE,WATERS,STATIONS,MATPTS,TEAMS} from './data.js';
import {SITES,CITIES,COUNTIES,ALARMS,DEVICES,MAJOR,LVN,LVC,isOpen,ST_GROUP} from './model.js';
import {state,set,onChange,topicCat} from './state.js';
import {esc,showTip,hideTip} from './ui.js';
const NS='http://www.w3.org/2000/svg';
const pd=poly=>'M'+poly.map(p=>p[0].toFixed(2)+','+p[1].toFixed(2)).join('L')+'Z';
const PROV=(()=>{const xs=OUTLINE.map(p=>p[0]),ys=OUTLINE.map(p=>p[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]})();
const hash=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)};
export const RES={'res:water':{n:'消防水源',c:'#38c8ff',L:()=>WATERS,t:'消防水池/水源'},'res:station':{n:'微型消防站',c:'#ff7a45',L:()=>STATIONS,t:'微型消防站'},'res:team':{n:'处置队伍',c:'#2fd39a',L:()=>TEAMS,t:'应急抢修/处置队伍'},'res:mat':{n:'消防应急物资',c:'#ffc53d',L:()=>MATPTS,t:'应急物资库'}};
const inA=s=>(state.city==null||s.ci===state.city)&&(state.county==null||s.ki===state.county);
export function riskAlarms(){const c=topicCat()||state.catF;return ALARMS.filter(a=>(state.stg==='已闭环'||isOpen(a))&&(!c||a.cat===c)&&(!state.lv||a.lv===state.lv)&&(!state.stg||ST_GROUP[a.status]===state.stg)&&(!state.type||a.type===state.type))}
export function levelCounts(){const c=topicCat()||state.catF;
  return[0,1,2,3,4].map(l=>ALARMS.filter(a=>(state.stg==='已闭环'||isOpen(a))&&(!c||a.cat===c)&&a.lv===l&&inA(a.site)&&(!state.stg||ST_GROUP[a.status]===state.stg)&&(!state.type||a.type===state.type)).length)}
export function mountMap(el,{onSite,onMajor,onRes}){
  el.innerHTML=`<svg class="m2d" width="100%" height="100%"><defs>
    <linearGradient id="mtop" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#16467f"/><stop offset=".55" stop-color="#0f3466"/><stop offset="1" stop-color="#0a274f"/></linearGradient>
    <linearGradient id="mside" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c5fae"/><stop offset="1" stop-color="#05142c"/></linearGradient>
    <filter id="mblur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".9"/></filter>
    <filter id="mgl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".22"/></filter>
    <radialGradient id="cglow"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <g class="vp"><g class="plinth"></g><g class="ct"></g><g class="cb"></g><path class="ol" fill="none" stroke="#7fe3ff" stroke-width=".16" filter="url(#mgl)"/><path class="ol2" fill="none" stroke="#c9f4ff" stroke-width=".05"/>
    <g class="lb"></g><g class="rt"></g><g class="pt"></g><g class="bd"></g></g></svg>`;
  const svg=el.querySelector('svg'),g=k=>svg.querySelector('.'+k);g('ol').setAttribute('d',pd(OUTLINE));g('ol2').setAttribute('d',pd(OUTLINE));
  COUNTIES.forEach(k=>{const p=document.createElementNS(NS,'path');p.setAttribute('d',k.polys.map(pd).join(''));p.setAttribute('stroke','rgba(96,170,255,.28)');p.setAttribute('stroke-width','.035');p.dataset.k=k.i;p.style.cursor='pointer';
    p.addEventListener('mousemove',e=>{p.setAttribute('fill','#22609f');const n=riskAlarms().filter(a=>a.site.ki===k.i).length;showTip(e,`<div class="h">${esc(CITIES[k.city].name)} · ${esc(k.name)}</div><div>未闭环风险 ${n} 处</div><div class="k">${state.city==null?'点击下钻至州市':state.county==null?'点击下钻至县区':'点击切换县区'}</div>`)});
    p.addEventListener('mouseleave',()=>{paint();hideTip()});
    p.addEventListener('click',()=>{if(state.city!==k.city)set({city:k.city,county:null,site:null});else set({county:k.i,site:null})});g('ct').appendChild(p)});
  CITIES.forEach(c=>{const p=document.createElementNS(NS,'path');p.setAttribute('d',c.polys.map(pd).join(''));p.setAttribute('fill','none');p.setAttribute('stroke','#5cc4ff');p.setAttribute('stroke-width','.09');p.setAttribute('stroke-opacity','.75');p.setAttribute('pointer-events','none');p.dataset.c=c.i;g('cb').appendChild(p)});
  let vb=[0,0,1,1];const W=()=>el.clientWidth>0?el.clientWidth:900,H=()=>el.clientHeight>0?el.clientHeight:560;
  const fitB=b=>{const ar=W()/H();let x=b[0]-1,y=b[1]-1.6,w=b[2]-b[0]+2,h=b[3]-b[1]+3;if(b!==PROV){x-=.6;y-=.6;w+=1.2;h+=1.2}if(w/h<ar){const nw=h*ar;x-=(nw-w)/2;w=nw}else{const nh=w/ar;y-=(nh-h)/2;h=nh}return[x,y,w,h]};
  const target=()=>fitB(state.county!=null?COUNTIES[state.county].bbox:state.city!=null?CITIES[state.city].bbox:PROV);
  function anim(to){const fr=[...vb],t0=performance.now();(function st(t){const k=Math.min(1,(t-t0)/650),e=1-Math.pow(1-k,3);vb=fr.map((v,i)=>v+(to[i]-v)*e);if(vb[2]>0&&vb[3]>0)svg.setAttribute('viewBox',vb.join(' '));if(k<1)requestAnimationFrame(st);else draw()})(t0)}
  function paint(){svg.querySelectorAll('.ct path').forEach(p=>{const k=COUNTIES[+p.dataset.k];const inC=state.city==null||k.city===state.city,inK=state.county==null||k.i===state.county;
    p.setAttribute('fill',inC&&inK?(state.county===k.i?'#1d5596':'url(#mtop)'):'#0a1f3d');p.setAttribute('opacity',inC?1:.55)});
    svg.querySelectorAll('.cb path').forEach(p=>p.setAttribute('stroke-opacity',state.city==null||+p.dataset.c===state.city?.8:.25))}
  const u=()=>vb[2]/W();
  function plinth(){const U=u(),d=pd(OUTLINE);let s=`<path d="${d}" transform="translate(${3*U},${26*U})" fill="#000" opacity=".55" filter="url(#mblur)"/>`;
    for(let i=7;i>=1;i--)s+=`<path d="${d}" transform="translate(0,${i*2.2*U})" fill="${i>5?'#05142c':'url(#mside)'}" stroke="${i===7?'#1e6ad0':'none'}" stroke-width="${1*U}" opacity="${i===7?1:.9}"/>`;
    s+=`<path d="${d}" fill="none" stroke="#3aa8ff" stroke-width="${6*U}" opacity=".18" filter="url(#mblur)"/>`;g('plinth').innerHTML=s}
  function txt(x,y,t,sz,c,w=400,anchor='middle'){return`<text x="${x}" y="${y}" font-size="${sz*u()}" fill="${c}" font-weight="${w}" text-anchor="${anchor}" paint-order="stroke" stroke="#04101f" stroke-width="${3*u()}" stroke-opacity=".9" pointer-events="none" letter-spacing="${.5*u()}">${esc(t)}</text>`}
  // 光柱：高度表示数量，颜色表示最高风险等级
  const column=(x,y,n,lv,name,key,mx)=>{const U=u();const c=LVC[lv]||'#3ba1ff';const hh=(26+Math.min(1,n/Math.max(1,mx))*70)*U,w=7*U;const gid='cg'+key;
    return`<g class="col" data-key="${key}" style="cursor:pointer"><defs><linearGradient id="${gid}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${c}" stop-opacity=".95"/><stop offset="1" stop-color="${c}" stop-opacity=".05"/></linearGradient></defs>
      <ellipse cx="${x}" cy="${y}" rx="${16*U}" ry="${6*U}" fill="${c}" opacity=".22"/><ellipse cx="${x}" cy="${y}" rx="${8*U}" ry="${3*U}" fill="none" stroke="${c}" stroke-width="${1.4*U}"/>
      <rect x="${x-w/2}" y="${y-hh}" width="${w}" height="${hh}" fill="url(#${gid})"/><rect x="${x-w/6}" y="${y-hh}" width="${w/3}" height="${hh}" fill="#fff" opacity=".35"/>
      <g transform="translate(${x},${y-hh-14*U})"><rect x="${-19*U}" y="${-12*U}" width="${38*U}" height="${22*U}" rx="${11*U}" fill="rgba(4,14,30,.9)" stroke="${c}" stroke-width="${1.4*U}"/>
      <text y="${5*U}" text-anchor="middle" font-size="${15*U}" font-weight="700" fill="#fff" class="num">${n}</text></g>
      ${txt(x,y+18*U,name,13,'#d6e8ff',500)}</g>`};
  function draw(){plinth();const U=u();const R=riskAlarms();const lb=g('lb'),pt=g('pt'),bd=g('bd'),rt=g('rt');let L='',P='',B='',RT='';
    const level=state.county!=null?'county':state.city!=null?'city':'prov';const devC=state.devCat;
    const has=m=>devC?DEVICES.some(d=>d.c===devC&&d.st!=='在线'&&m(d.site)):R.some(a=>m(a.site));
    if(level==='prov')CITIES.forEach(c=>{if(!has(s=>s.ci===c.i))L+=txt(c.seed[0],c.seed[1]+.25,c.name,13,'#9fc2ea')});
    else COUNTIES.filter(k=>k.city===state.city&&(level==='city'||k.i===state.county)).forEach(k=>{if(level==='city'&&has(s=>s.ki===k.i))return;L+=txt(k.seed[0],k.seed[1]+(level==='city'?.3:.9),k.name,13,'#9fc2ea')});
    if(level!=='county'){const groups=level==='prov'?CITIES.map(c=>({key:'c'+c.i,n:c.name,x:c.seed[0],y:c.seed[1],m:s=>s.ci===c.i})):COUNTIES.filter(k=>k.city===state.city).map(k=>({key:'k'+k.i,n:k.name,x:k.seed[0],y:k.seed[1],m:s=>s.ki===k.i}));
      const vals=groups.map(gr=>devC?DEVICES.filter(d=>d.c===devC&&d.st!=='在线'&&gr.m(d.site)):R.filter(a=>gr.m(a.site)));const mx=Math.max(...vals.map(v=>v.length));
      // 散点（弱化）
      R.filter(a=>level==='prov'||a.site.ci===state.city).forEach(a=>{const j=(hash(a.id)%100)/100;P+=`<circle cx="${a.site.x+(j-.5)*.3}" cy="${a.site.y+((hash(a.id+'y')%100)/100-.5)*.3}" r="${1.8*U}" fill="${LVC[a.lv]}" opacity=".35" pointer-events="none"/>`});
      groups.map((gr,i)=>({gr,V:vals[i]})).filter(x=>x.V.length).sort((a,b)=>a.gr.y-b.gr.y).forEach(({gr,V})=>{const lv=devC?(V.some(d=>d.st==='告警')?1:2):Math.min(...V.map(a=>a.lv));B+=column(gr.x,gr.y,V.length,lv,devC?gr.n:gr.n,gr.key,mx)})}
    else{const S=SITES.filter(s=>s.ki===state.county);
      S.forEach(s=>{const A=R.filter(a=>a.site===s);const sel=state.site===s;const c=A.length?LVC[Math.min(...A.map(a=>a.lv))]:'#2fd39a';
        P+=`<g class="st" data-s="${s.id}" transform="translate(${s.x},${s.y})" style="cursor:pointer">
          <ellipse rx="${(A.length?15:9)*U}" ry="${(A.length?5.5:3.5)*U}" fill="${c}" opacity=".25"/>${sel?`<ellipse rx="${22*U}" ry="${8*U}" fill="none" stroke="#fff" stroke-width="${1.4*U}"/>`:''}
          <path d="M0,${-1*U}L${-8*U},${-18*U}A${9*U},${9*U} 0 1 1 ${8*U},${-18*U}Z" fill="${A.length?c:'#0b2a4f'}" stroke="${A.length?'#04101f':c}" stroke-width="${1.4*U}" transform="scale(${A.length?1.1:.8})"/>
          ${A.length?`<text y="${-21*U}" text-anchor="middle" font-size="${12*U}" font-weight="700" fill="#04101f" class="num">${A.length}</text>`:''}</g>`+txt(s.x,s.y+14*U,s.name,12.5,sel?'#fff':'#cfe2fa',sel?600:400)});
      const cats=new Set([devC,...Object.keys(state.layers).filter(k=>state.layers[k]&&!k.includes(':')&&k!=='巡检路线')].filter(Boolean));
      if(cats.size)DEVICES.filter(d=>cats.has(d.c)&&d.site.ki===state.county).forEach(d=>{const h=hash(d.id);const x=d.site.x+((h%200)/200-.5)*1.2,y=d.site.y+(((h>>8)%200)/200-.5)*1.2;const c={在线:'#38c8ff',告警:'#ff4d4f',故障:'#ff8a3d',屏蔽:'#8592a8',离线:'#4b5870'}[d.st];
        P+=`<rect class="dv" data-d="${d.id}" x="${x-3*U}" y="${y-3*U}" width="${6*U}" height="${6*U}" rx="${1.2*U}" fill="${c}" opacity="${d.st==='在线'?.5:1}" ${d.st!=='在线'?`stroke="#fff" stroke-width="${.8*U}"`:''} style="cursor:pointer"/>`});
      if(state.layers['巡检路线'])S.forEach(s=>{const r=.55,pts=[...Array(7)].map((_,i)=>{const a=i/7*6.283+hash(s.id)%3;return[s.x+Math.cos(a)*r*(1+(i%2)*.25),s.y+Math.sin(a)*r*.8]});
        RT+=`<path d="${pd(pts)}" fill="none" stroke="#2fd39a" stroke-width="${1.6*U}" stroke-dasharray="${5*U} ${4*U}" opacity=".85"/>`+pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="${2.6*U}" fill="#2fd39a"/>`).join('')})}
    // 资源图层（州市及以下显示）
    if(level!=='prov')Object.keys(RES).filter(k=>state.layers[k]).forEach(k=>{const r=RES[k];r.L().filter(p=>p.ci===state.city).forEach((p,i)=>{
      P+=`<g class="rs" data-r="${k}|${r.L().indexOf(p)}" transform="translate(${p.x},${p.y})" style="cursor:pointer"><rect x="${-7*U}" y="${-7*U}" width="${14*U}" height="${14*U}" rx="${3*U}" transform="rotate(45)" fill="rgba(4,14,30,.9)" stroke="${r.c}" stroke-width="${1.6*U}"/><circle r="${2.8*U}" fill="${r.c}"/></g>`})});
    // 重大事件
    MAJOR.filter(m=>m.state!=='已归档'&&(!topicCat()||m.cat===topicCat())&&!/待确认/.test(m.state)).forEach((m,mi)=>{const s=m.site;const foc=state.focusMajor===m.id;const showL=level!=='prov'||mi===0||foc;
      if(foc&&m.cat==='fire')B+=`<circle cx="${s.x}" cy="${s.y}" r="${level==='county'?.75:.45}" fill="rgba(255,77,79,.12)" stroke="#ff4d4f" stroke-width="${1.2*U}" stroke-dasharray="${6*U} ${4*U}"/>`;
      B+=`<g class="mj" data-m="${m.id}" transform="translate(${s.x},${s.y})" style="cursor:pointer"><circle r="${10*U}" fill="none" stroke="#ff4d4f" stroke-width="${2.2*U}"><animate attributeName="r" from="${8*U}" to="${34*U}" dur="1.8s" repeatCount="indefinite"/><animate attributeName="opacity" from="1" to="0" dur="1.8s" repeatCount="indefinite"/></circle>
      <circle r="${6.5*U}" fill="#ff4d4f" stroke="#fff" stroke-width="${1.6*U}"/>${showL?`<g transform="translate(${12*U},${-30*U})"><rect width="${(m.site.name.length*13+86)*U}" height="${22*U}" rx="${3*U}" fill="rgba(160,20,24,.92)" stroke="#ff8080" stroke-width="${U}"/><text x="${8*U}" y="${15.5*U}" font-size="${13*U}" fill="#fff">${m.cat==='fire'?'重大火灾事件':'重大安防事件'} · ${esc(s.name)}</text></g>`:''}</g>`});
    lb.innerHTML=L;pt.innerHTML=P;bd.innerHTML=B;rt.innerHTML=RT;
    bd.querySelectorAll('.col').forEach(n=>{const k=n.dataset.key;n.onclick=()=>k[0]==='c'?set({city:+k.slice(1),county:null,site:null}):set({county:+k.slice(1),site:null});
      n.onmousemove=e=>{const isC=k[0]==='c';const m=isC?s=>s.ci===+k.slice(1):s=>s.ki===+k.slice(1);const A=riskAlarms().filter(a=>m(a.site));
        showTip(e,`<div class="h">${isC?CITIES[+k.slice(1)].name:COUNTIES[+k.slice(1)].name}</div>${devC?`<div>${esc(devC)} 异常 ${DEVICES.filter(d=>d.c===devC&&d.st!=='在线'&&m(d.site)).length} 台</div>`:[1,2,3,4].map(l=>`<div><span style="color:${LVC[l]}">●</span> ${LVN[l]} ${A.filter(a=>a.lv===l).length}</div>`).join('')}<div class="k">点击下钻</div>`)};n.onmouseleave=hideTip});
    pt.querySelectorAll('.st').forEach(n=>{const s=SITES[+n.dataset.s];n.onclick=()=>{set({site:s});onSite&&onSite(s)};n.onmousemove=e=>{const A=riskAlarms().filter(a=>a.site===s);showTip(e,`<div class="h">${esc(s.name)}</div><div>${esc(s.type)} · 未闭环风险 ${A.length}</div><div class="k">点击查看场所摘要</div>`)};n.onmouseleave=hideTip});
    pt.querySelectorAll('.dv').forEach(n=>{const d=DEVICES.find(x=>x.id===n.dataset.d);n.onclick=()=>onSite&&onSite(null,d);n.onmousemove=e=>showTip(e,`<div class="h">${esc(d.name)}</div><div>${esc(d.c)} · ${d.st}</div><div class="k num">${d.id}</div>`);n.onmouseleave=hideTip});
    pt.querySelectorAll('.rs').forEach(n=>{const[k,i]=n.dataset.r.split('|');const p=RES[k].L()[+i];n.onclick=()=>onRes&&onRes(k,p);n.onmousemove=e=>showTip(e,`<div class="h">${esc(p.name)}</div><div>${RES[k].t}</div><div class="k">点击查看资源信息</div>`);n.onmouseleave=hideTip});
    bd.querySelectorAll('.mj').forEach(n=>{n.onclick=()=>onMajor&&onMajor(MAJOR.find(m=>m.id===n.dataset.m))})}
  vb=target();svg.setAttribute('viewBox',vb.join(' '));paint();draw();
  const ro=new ResizeObserver(()=>{if(!el.clientWidth)return;vb=target();svg.setAttribute('viewBox',vb.join(' '));draw()});ro.observe(el);
  onChange(p=>{if(!el.isConnected)return;if('city'in p||'county'in p){paint();anim(target())}else if(['site','lv','stg','type','topic','devCat','layers','catF','tick','focusMajor'].some(k=>k in p))draw()});
  return{redraw:draw}}

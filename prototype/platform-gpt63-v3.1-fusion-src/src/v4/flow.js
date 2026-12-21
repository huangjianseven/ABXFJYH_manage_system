// 联动流程画布：同一套模型用于 L01 可视化编排（可编辑）与 L03/L09/执行详情（只读 + 状态着色）
import {esc} from '../ui.js';
export const NT={
  trigger:{l:'触发事件',cat:'事件与条件',cls:'red',ports:['out'],ico:'⚡'},
  cond:{l:'条件判断',cat:'事件与条件',cls:'orange',ports:['yes','no'],ico:'◇'},
  precheck:{l:'前置校验',cat:'事件与条件',cls:'orange',ports:['ok','fail'],ico:'✓'},
  action:{l:'联动动作',cat:'联动动作',cls:'blue',ports:['out'],ico:'▶'},
  wait:{l:'等待回执',cat:'流程控制',cls:'green',ports:['ok','timeout'],ico:'⧗'},
  parallel:{l:'并行分支',cat:'流程控制',cls:'teal',ports:['out'],ico:'⫘'},
  merge:{l:'汇聚合流',cat:'流程控制',cls:'teal',ports:['out'],ico:'⫗'},
  delay:{l:'延时等待',cat:'流程控制',cls:'teal',ports:['out'],ico:'◷'},
  fail:{l:'失败分支',cat:'异常与恢复',cls:'ored',ports:['out'],ico:'!'},
  recover:{l:'恢复条件',cat:'异常与恢复',cls:'gray',ports:['out'],ico:'↺'},
  end:{l:'结束节点',cat:'流程控制',cls:'gray',ports:[],ico:'■'}};
export const ACTK=['视频联动','声光报警','门禁控制','通风排烟','喷淋控制','设备断电','信息推送','应急广播'];
export const PL={out:'',yes:'是',no:'否',ok:'通过',fail:'失败',timeout:'超时'};
const NW=176,NH=58;
const sub=n=>n.type==='action'?(n.props.mode||'未配置执行模式'):n.type==='trigger'?(n.props.source||''):n.type==='cond'?(n.props.field?`${n.props.field} ${n.props.op||''} ${n.props.value||''}`:''):n.type==='precheck'?(n.props.device||''):n.type==='wait'?(n.props.wait?`等待 ${n.props.wait} 秒`:''):n.type==='fail'?(n.props.retry==='是'?`重试 ${n.props.maxRetry||1} 次 · 转人工`:'转人工接管'):n.type==='delay'?(n.props.wait?`${n.props.wait} 秒`:''):n.type==='recover'?(n.props.cond||''):'';
const portXY=(n,p)=>{const P=NT[n.type].ports;if(p==='in')return[n.x,n.y+NH/2];if(P.length===1)return[n.x+NW,n.y+NH/2];return P.indexOf(p)===0?[n.x+NW,n.y+NH/2]:[n.x+NW/2,n.y+NH]};
const ePath=(a,b,p)=>{const [x1,y1]=portXY(a,p),[x2,y2]=portXY(b,'in');if(NT[a.type].ports.length>1&&NT[a.type].ports.indexOf(p)===1){const my=Math.max(y1+30,y2);return`M${x1} ${y1} C${x1} ${my}, ${x2-60} ${y2}, ${x2} ${y2}`}const dx=Math.max(40,Math.abs(x2-x1)/2);return`M${x1} ${y1} C${x1+dx} ${y1}, ${x2-dx} ${y2}, ${x2} ${y2}`};
/** 创建画布。opts: {model:{nodes,edges}, edit, status:{id:'ok|run|bad|wait|skip'}, onSelect(sel), onChange(), h} */
export function canvas(el,opts){const M=opts.model;let z=1,px=40,py=30,sel=null,drag=null,conn=null,pan=null;const hist=[];let hi=-1;
  el.innerHTML=`<div class="fc ${opts.edit?'ed':''}" style="height:${opts.h||480}px"><div class="fl"><svg class="fe" width="4000" height="3000"><defs>${['n','s','r','a'].map(k=>`<marker id="ar-${k}-${opts.uid||'x'}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="mk-${k}"/></marker>`).join('')}</defs><g class="eg"></g><path class="tmp" d=""/></svg><div class="fns"></div></div><div class="mm"><svg></svg></div></div>`;
  const fc=el.querySelector('.fc'),fl=el.querySelector('.fl'),eg=el.querySelector('.eg'),fns=el.querySelector('.fns'),tmp=el.querySelector('.tmp'),mm=el.querySelector('.mm svg');const U=opts.uid||'x';
  const tf=()=>{fl.style.transform=`translate(${px}px,${py}px) scale(${z})`;fc.style.backgroundSize=`${20*z}px ${20*z}px`;fc.style.backgroundPosition=`${px}px ${py}px`;mini()};
  const byId=id=>M.nodes.find(n=>n.id===id);
  function draw(){const st=opts.status||{};
    eg.innerHTML=M.edges.map(e=>{const a=byId(e.from),b=byId(e.to);if(!a||!b)return'';const k=st['e:'+e.id]==='act'?'a':e.fp==='fail'||e.fp==='timeout'||e.fp==='no'?'r':sel&&sel.e===e.id?'s':'n';
      const d=ePath(a,b,e.fp);const [x1,y1]=portXY(a,e.fp);const lab=PL[e.fp];return`<path d="${d}" class="eh" data-e="${e.id}"/><path d="${d}" class="ep k-${k} ${sel&&sel.e===e.id?'sel':''} ${st['e:'+e.id]==='act'?'act':''}" marker-end="url(#ar-${k}-${U})"/>${lab?`<text x="${x1+(NT[a.type].ports.indexOf(e.fp)===1?8:10)}" y="${y1+(NT[a.type].ports.indexOf(e.fp)===1?18:-6)}" class="el k-${k}">${lab}</text>`:''}`}).join('');
    fns.innerHTML=M.nodes.map(n=>{const T=NT[n.type];return`<div class="fn t-${T.cls} ${sel&&sel.n===n.id?'sel':''} ${st[n.id]?'s-'+st[n.id]:''}" data-n="${n.id}" style="left:${n.x}px;top:${n.y}px;width:${NW}px;height:${NH}px">
      ${n.type!=='trigger'?'<i class="pi"></i>':''}<span class="ic">${n.type==='action'?actIco(n.props.kind):T.ico}</span><div class="tx"><b>${esc(n.name)}</b><em>${esc(sub(n))}</em></div>${n.type==='action'&&n.props.mode?`<u class="md m-${{仅监视:'w',人工确认:'c',获批自动执行:'a'}[n.props.mode]||'w'}">${{仅监视:'监',人工确认:'确',获批自动执行:'自'}[n.props.mode]||''}</u>`:''}
      ${T.ports.map((p,i)=>`<i class="po ${T.ports.length>1?(i===0?'pr':'pb'):'pr'} p-${p}" data-p="${p}" title="${PL[p]||'输出'}"></i>`).join('')}</div>`}).join('');
    if(opts.edit)bindNodes();else fns.querySelectorAll('.fn').forEach(d=>d.onclick=()=>{sel={n:d.dataset.n};draw();opts.onSelect&&opts.onSelect(sel)});
    eg.querySelectorAll('.eh').forEach(p=>p.onmousedown=ev=>{ev.stopPropagation();sel={e:p.dataset.e};draw();opts.onSelect&&opts.onSelect(sel)});mini()}
  const actIco=k=>({视频联动:'◉',声光报警:'✺',门禁控制:'⊟',通风排烟:'≋',喷淋控制:'☂',设备断电:'⏻',信息推送:'✉',应急广播:'📢'}[k]||'▶');
  const pt=ev=>{const r=fc.getBoundingClientRect();return[(ev.clientX-r.left-px)/z,(ev.clientY-r.top-py)/z]};
  function bindNodes(){fns.querySelectorAll('.fn').forEach(d=>{const n=byId(d.dataset.n);
    d.onmousedown=ev=>{if(ev.target.classList.contains('po'))return;ev.stopPropagation();sel={n:n.id};const [x,y]=pt(ev);drag={n,dx:x-n.x,dy:y-n.y,moved:false};draw();opts.onSelect&&opts.onSelect(sel)};
    d.querySelectorAll('.po').forEach(p=>p.onmousedown=ev=>{ev.stopPropagation();conn={n,p:p.dataset.p}})})}
  fc.addEventListener('mousedown',ev=>{if(ev.target.closest('.mm'))return;if(ev.target===fc||ev.target.closest('svg.fe')&&!ev.target.classList.contains('eh')){sel=null;draw();opts.onSelect&&opts.onSelect(null);pan={x:ev.clientX,y:ev.clientY,px,py}}});
  window.addEventListener('mousemove',mv);window.addEventListener('mouseup',up);
  function mv(ev){if(!el.isConnected)return;if(drag){const [x,y]=pt(ev);drag.n.x=Math.round((x-drag.dx)/10)*10;drag.n.y=Math.round((y-drag.dy)/10)*10;drag.moved=true;draw()}
    else if(conn){const [x1,y1]=portXY(conn.n,conn.p);const [x2,y2]=pt(ev);tmp.setAttribute('d',`M${x1} ${y1} L${x2} ${y2}`)}
    else if(pan){px=pan.px+ev.clientX-pan.x;py=pan.py+ev.clientY-pan.y;tf()}}
  function up(ev){if(!el.isConnected){window.removeEventListener('mousemove',mv);window.removeEventListener('mouseup',up);return}
    if(drag){if(drag.moved)commit();drag=null}
    if(conn){tmp.setAttribute('d','');const t=ev.target.closest&&ev.target.closest('.fn');if(t&&t.dataset.n!==conn.n.id){const b=byId(t.dataset.n);
        if(b.type==='trigger')opts.toast&&opts.toast('触发事件节点不能作为连线终点');
        else if(M.edges.some(e=>e.from===conn.n.id&&e.fp===conn.p&&e.to===b.id))opts.toast&&opts.toast('该连线已存在');
        else{if(NT[conn.n.type].ports.length>1)M.edges=M.edges.filter(e=>!(e.from===conn.n.id&&e.fp===conn.p));M.edges.push({id:'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),from:conn.n.id,fp:conn.p,to:b.id});commit();draw()}}conn=null}
    pan=null}
  fc.addEventListener('wheel',ev=>{ev.preventDefault();const r=fc.getBoundingClientRect();const mx=ev.clientX-r.left,my=ev.clientY-r.top;const nz=Math.max(.35,Math.min(2,z*(ev.deltaY<0?1.1:.9)));px=mx-(mx-px)*nz/z;py=my-(my-py)*nz/z;z=nz;tf()},{passive:false});
  if(opts.edit){fc.addEventListener('dragover',ev=>ev.preventDefault());fc.addEventListener('drop',ev=>{ev.preventDefault();const t=ev.dataTransfer.getData('text/node');if(!t)return;const [type,kind]=t.split('|');const [x,y]=pt(ev);api.add(type,kind,x-NW/2,y-NH/2)})}
  function mini(){const xs=M.nodes.map(n=>n.x),ys=M.nodes.map(n=>n.y);if(!xs.length){mm.innerHTML='';return}const x0=Math.min(...xs)-40,y0=Math.min(...ys)-40,x1=Math.max(...xs)+NW+40,y1=Math.max(...ys)+NH+40;const W=x1-x0,H=y1-y0;mm.setAttribute('viewBox',`${x0} ${y0} ${W} ${H}`);
    const vw=fc.clientWidth/z,vh=fc.clientHeight/z,vx=-px/z,vy=-py/z;mm.innerHTML=M.nodes.map(n=>`<rect x="${n.x}" y="${n.y}" width="${NW}" height="${NH}" rx="6" class="mm-n t-${NT[n.type].cls}"/>`).join('')+`<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" class="mm-v"/>`;
    mm.onclick=ev=>{const r=mm.getBoundingClientRect();const s=Math.max(W/r.width,H/r.height);const cx=x0+(ev.clientX-r.left)*s,cy=y0+(ev.clientY-r.top)*s;px=fc.clientWidth/2-cx*z;py=fc.clientHeight/2-cy*z;tf()}}
  function commit(){hist.splice(hi+1);hist.push(JSON.stringify(M));hi=hist.length-1;opts.onChange&&opts.onChange()}
  const api={draw,model:M,
    fit(){const xs=M.nodes.map(n=>n.x),ys=M.nodes.map(n=>n.y);if(!xs.length)return;const x0=Math.min(...xs),y0=Math.min(...ys),x1=Math.max(...xs)+NW,y1=Math.max(...ys)+NH;const W=fc.clientWidth||900,H=fc.clientHeight||480;z=Math.min(1.2,(W-60)/(x1-x0),(H-50)/(y1-y0));px=(W-(x1-x0)*z)/2-x0*z;py=(H-(y1-y0)*z)/2-y0*z;tf()},
    zoom(f){const W=fc.clientWidth/2,H=fc.clientHeight/2;const nz=Math.max(.35,Math.min(2,z*f));px=W-(W-px)*nz/z;py=H-(H-py)*nz/z;z=nz;tf()},zoomPct:()=>Math.round(z*100),
    select(id){sel=id?{n:id}:null;draw();const n=byId(id);if(n){const W=fc.clientWidth,H=fc.clientHeight;const sx=n.x*z+px,sy=n.y*z+py;if(sx<0||sy<0||sx>W-NW*z||sy>H-NH*z){px=W/2-(n.x+NW/2)*z;py=H/2-(n.y+NH/2)*z;tf()}}opts.onSelect&&opts.onSelect(sel)},
    get sel(){return sel},
    add(type,kind,x,y){const id='n'+Date.now().toString(36);const T=NT[type];const n={id,type,x:Math.round((x??(-px/z+200))/10)*10,y:Math.round((y??(-py/z+120))/10)*10,name:type==='action'?(kind||'联动动作'):T.l,props:type==='action'?{kind:kind||'信息推送'}:{}};M.nodes.push(n);commit();sel={n:id};draw();opts.onSelect&&opts.onSelect(sel);return n},
    del(){if(!sel)return false;if(sel.n){M.nodes=M.nodes.filter(n=>n.id!==sel.n);M.edges=M.edges.filter(e=>e.from!==sel.n&&e.to!==sel.n)}else M.edges=M.edges.filter(e=>e.id!==sel.e);sel=null;commit();draw();opts.onSelect&&opts.onSelect(null);return true},
    copy(){if(!sel||!sel.n)return null;const n=byId(sel.n);const c={...JSON.parse(JSON.stringify(n)),id:'n'+Date.now().toString(36),x:n.x+30,y:n.y+70,name:n.name+'（副本）'};M.nodes.push(c);commit();sel={n:c.id};draw();opts.onSelect&&opts.onSelect(sel);return c},
    undo(){if(hi<=0)return false;hi--;const s=JSON.parse(hist[hi]);M.nodes=s.nodes;M.edges=s.edges;sel=null;draw();opts.onChange&&opts.onChange(true);return true},
    redo(){if(hi>=hist.length-1)return false;hi++;const s=JSON.parse(hist[hi]);M.nodes=s.nodes;M.edges=s.edges;sel=null;draw();opts.onChange&&opts.onChange(true);return true},
    canUndo:()=>hi>0,canRedo:()=>hi<hist.length-1,commit,
    layout(){const ins=id=>M.edges.filter(e=>e.to===id).map(e=>e.from);const L={};const roots=M.nodes.filter(n=>n.type==='trigger'||!ins(n.id).length);
      const q=roots.map(n=>[n.id,0]);roots.forEach(n=>L[n.id]=0);let guard=0;while(q.length&&guard++<500){const [id,d]=q.shift();M.edges.filter(e=>e.from===id).forEach(e=>{if((L[e.to]??-1)<d+1&&d+1<M.nodes.length){L[e.to]=d+1;q.push([e.to,d+1])}})}
      const cols={};M.nodes.forEach(n=>{const d=L[n.id]??0;(cols[d]=cols[d]||[]).push(n)});Object.entries(cols).forEach(([d,ns])=>{ns.sort((a,b)=>a.y-b.y);ns.forEach((n,i)=>{n.x=40+d*230;n.y=Math.round((200+(i-(ns.length-1)/2)*96)/10)*10})});commit();draw();api.fit()},
    align(){M.nodes.forEach(n=>{n.x=Math.round(n.x/20)*20;n.y=Math.round(n.y/20)*20});commit();draw()},
    setStatus(s){opts.status=s;draw()},el:fc};
  hist.push(JSON.stringify(M));hi=0;draw();requestAnimationFrame(()=>api.fit());
  return api}

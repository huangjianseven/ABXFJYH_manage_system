// 统一业务办理（工作台内办理视图）
// 场景中心提供能力（专业监测详情、实时视频、设备运行数据、历史记录），工作台在办理表单中直接调用；
// 业务数据与场景中心共用（CASES / 场所 / 设备 / 信号）。每完成一个环节自动流转并展示下一环节的实际表单。
import {$,$$,esc,tag,toast,openModal,closeDrawer} from '../ui.js';
import {role,SITES,CITIES,COUNTIES,NOW,camerasOf,canView} from '../store.js';
import {LV,LVT,tl,elapsed} from '../cases.js';
import {attachVideo,stopAll,drawFrame,detachVideo} from '../video.js';
import {ic,tg,hm,hms,mdhm,LAYERS} from './mk.js';
import {devicesOf} from './m02.js';
import {mountEngine,setEngineVisible} from './wbx.js';
import SP1 from './sp1.js';import SP2 from './sp2.js';import SP3 from './sp3.js';
import {waterOf,fireOf,perimOf,essOf,elecOf,gasOf,keyOf,accessOf} from './mdata.js';
/* ---------- 统一办理记录（工作台“已办”、事件时间线共用） ---------- */
export const DONE=[];export const GDONE=new Set();const GSTATE={};const VV={};
const now=()=>new Date();
function record(o){DONE.unshift({rid:'REC-'+(DONE.length+1001),at:now(),handler:role().user,roleName:role().name,...o});}
/* ---------- 能力匹配：按业务对象调用场景中心的专业监测能力 ---------- */
const SYSMAP=[['water',/水泵|水压|水池|消防水|管网|稳压/,SP1.m04,'消防水系统监测'],['fire',/火警|烟感|感烟|火灾报警|主机/,SP1.m03,'消防主机信号监测'],['perim',/周界|围栏|入侵/,SP2.m06,'周界围栏状态监测'],['ess',/储能|热失控|电池/,SP3.m09,'储能设施消防监测'],
  ['gas',/可燃气体|LEL|燃气/,SP2.m05,'可燃气体监测'],['elec',/电气|剩余电流|配电/,SP2.m05,'电气火灾监测'],['access',/门禁|通行|人员|车辆|准入/,SP2.m07,'人车物通行监测'],['key',/./,SP3.m08,'重点防火部位监测']];
const WBSYS={'WB-001':'key','WB-003':'access','WB-004':'key','WB-005':'key','WB-006':'ess','WB-007':'perim','WB-008':'fire','WB-009':'key','WB-010':'key','WB-011':'fire'};
const sysOf=x=>(x.id&&WBSYS[x.id]&&SYSMAP.find(m=>m[0]===WBSYS[x.id]))||SYSMAP.find(m=>m[1].test(`${x.type||''}${x.title||''}${x.obj||''}`))||SYSMAP[7];
const LKEY={water:'water',fire:'fire',perim:'perim',ess:'ess',gas:'elec',elec:'elec',access:'access',key:'key'};
const KIND={water:['pump','corridor'],fire:['corridor','switch','control'],perim:['fence','gate','pgate'],ess:['essin','essout','control'],gas:['corridor','switch'],elec:['switch','ware','cable'],access:['gate','pgate'],key:['switch','cable','control']};
/* ---------- 流程定义 ---------- */
const CSTEPS=['异常触发','现场核实','问题研判','维修派单','现场维修','结果复核','关闭归档'];
const caseStep=e=>{if(e.wf!=null)return e.wf;if(e.stage==='待核实')return 1;if(e.stage==='待研判')return 2;if(e.stage==='处置中'){const t=e.tasks.filter(t=>/检修|维修|处置/.test(t.kind));return t.length?(t.some(x=>x.st!=='已完成')?4:5):3}if(e.stage==='待复核')return 5;return 7};
const GSTEPS=['任务接收','办理执行','结果反馈','审核确认','办结归档'];
/* ---------- 证据（照片 / 视频截图）---------- */
const EVID={};const evOf=k=>EVID[k]||(EVID[k]=[]);
const evHtml=(k,stage)=>{const L=evOf(k).filter(x=>!stage||x.stage===stage);return`<div class="hv-ev">${L.map((x,i)=>`<div class="hv-evi" title="${esc(x.name)}"><img src="${x.src}"><em>${esc(x.name)}</em><button data-evdel="${evOf(k).indexOf(x)}">×</button></div>`).join('')}<label class="hv-evi add">${ic('cam',18)}<span>上传现场照片</span><input type="file" accept="image/*" multiple data-evup hidden></label></div>`};
/** 打开办理视图：item 来自统一待办池；onBack 返回待办列表 */
export function openHandle(el,item,{onBack,go,onDone}){
  const isCase=!!item.e;const e=item.e;const site=isCase?e.site:(SITES.find(s=>s.name===item.site)||SITES.find(s=>item.site&&String(item.site).startsWith(s.name))||null);
  const eng=!!(item.wbx||item.wbxRec);let engStop=null;
  const key=isCase?e.id:(item.id||item.title);const sys=sysOf(isCase?e:item);
  let capTab=eng?'frm':'mon',leaves=[];const cleanup=()=>{leaves.forEach(f=>{try{f()}catch(x){}});leaves=[];stopAll()};
  const G=GSTATE[key]||(GSTATE[key]={step:0,data:{}});
  const steps=isCase?CSTEPS:GSTEPS;const cur=()=>isCase?caseStep(e):G.step;
  function drawEng(){cleanup();
    el.innerHTML=`<div class="hv hv-eng">
      <div class="hv-hd"><button class="btn" id="hvBack">${ic('back',15)}返回待办列表</button><div class="hv-t"><div>${tag(LV[item.lv]||'三级',LVT[item.lv]||'warn')}<b>${esc(item.title)}</b>${item.id?`<span class="num muted">${esc(item.id)}</span>`:''}</div><span>${esc(item.biz||'')}　·　${site?`${esc(CITIES[site.ci].name)} · ${esc(COUNTIES[site.ki].name)} · <b>${esc(site.name)}</b>`:esc(item.site||'')}</span></div>
        <div class="hv-m">${item.st?`<div><span>当前环节</span><b class="c-blue">${esc(item.st)}</b></div>`:''}${item.due?`<div><span>办理期限</span><b class="num">${mdhm(item.due)}</b></div>`:''}</div></div>
      ${site?`<div class="hv-etab"><div class="tb5">${[['frm',item.wbxRec?'办理详情':'业务办理表单'],['mon',sys[3]],['vid','实时监控画面'],['dev','设备运行数据'],['his','历史与告警记录']].map(([k,l])=>`<button data-cap="${k}" class="${k===capTab?'on':''}">${esc(l)}</button>`).join('')}</div><div class="ex muted sm">办理过程中直接调用场景中心能力 · 与 ${esc(site.name)} 场所台账同一数据源 · 切换不丢失已填写内容</div></div>`:''}
      <div class="hv-ebox"><div class="wbx-slot" id="wbxSlot"></div><section class="pn hv-cap hv-ecap" id="capBox" style="display:none"><div class="pb"><div id="cap"></div></div></section></div></div>`;
    const back=()=>{cleanup();if(engStop){engStop();engStop=null}onBack()};
    $('#hvBack',el).onclick=back;
    engStop=mountEngine($('#wbxSlot',el),item.wbxRec?'rec='+item.wbxRec:item.id,()=>{cleanup();engStop=null;onBack()});
    $$('[data-cap]',el).forEach(b=>b.onclick=()=>{capTab=b.dataset.cap;$$('[data-cap]',el).forEach(x=>x.classList.toggle('on',x===b));const f=capTab==='frm';
      $('#capBox',el).style.display=f?'none':'';$('#wbxSlot',el).style.display=f?'':'none';setEngineVisible(f);if(f){cleanup()}else cap()})}
  function draw(notice){if(eng){drawEng();return}cleanup();const st=cur();const stage=steps[Math.min(st,steps.length-1)];
    el.innerHTML=`<div class="hv">
      <div class="hv-hd"><button class="btn" id="hvBack">${ic('back',15)}返回待办列表</button><div class="hv-t"><div>${tag(LV[item.lv]||'三级',LVT[item.lv]||'warn')}<b>${esc(isCase?e.title:item.title)}</b>${isCase?`<span class="num muted">${e.id}</span>`:''}</div>
        <span>${esc(item.biz||'')}　·　${site?`${esc(CITIES[site.ci].name)} · ${esc(COUNTIES[site.ki].name)} · <b>${esc(site.name)}</b>`:esc(item.site||'')}${isCase?`　·　${esc(e.area)} · ${esc(e.obj)}`:''}</span></div>
        <div class="hv-m"><div><span>当前环节</span><b class="c-blue">${esc(stage)}</b></div><div><span>办理期限</span><b class="num">${item.due?mdhm(item.due):'—'}</b></div>${isCase?`<div><span>已持续</span><b class="num">${elapsed(e)}</b></div>`:''}</div></div>
      <div class="hv-step">${steps.map((s,i)=>`<div class="${i<st?'d':i===st?'c':''}"><i>${i<st?'✓':i+1}</i><span>${s}</span></div>`).join('<em></em>')}</div>
      ${notice?`<div class="hv-nt">${ic('ok',16)}${notice}</div>`:''}
      <div class="hv-g"><div class="hv-l">
        ${site?`<section class="pn hv-cap"><header><div class="tb5">${[['mon',sys[3]],['vid','实时监控画面'],['dev','设备运行数据'],['his','历史与告警记录']].map(([k,l])=>`<button data-cap="${k}" class="${k===capTab?'on':''}">${esc(l)}</button>`).join('')}</div><div class="ex muted sm">调用场景中心能力 · 与${esc(sys[3])}同一数据源</div></header><div class="pb"><div id="cap"></div></div></section>`:''}
        <section class="pn hv-form"><header><h3>${ic('list',16)} 业务办理表单 · ${esc(stage)}</h3><div class="ex">${st>=steps.length?'':tg('办理中','blue')}</div></header><div class="pb" id="frm"></div></section></div>
        <div class="hv-r">${side()}</div></div></div>`;
    $('#hvBack',el).onclick=()=>{cleanup();onBack()};
    $$('[data-cap]',el).forEach(b=>b.onclick=()=>{capTab=b.dataset.cap;$$('[data-cap]',el).forEach(x=>x.classList.toggle('on',x===b));cap()});
    if(site)cap();form(st);bindEv()}
  /* 右侧：关联业务对象 / 办理关系 / 流转记录 */
  function side(){const r=role();const tlL=isCase?e.tl.map(x=>Array.isArray(x)?{t:x[0],u:x[1],x:x[2]}:x).slice(-8).reverse():(G.log||[]).slice().reverse();
    return`<section class="pn"><header><h3>关联业务对象</h3></header><div class="pb"><div class="kv5">${(isCase?[['业务场景',item.biz||'风险预警与隐患治理'],['所属单位',`${CITIES[e.site.ci].name}供电局`],['所属场所',e.site.name],['关联对象',e.obj],['监测数值',e.val||'—'],['判定标准',e.thr||'—'],['信号',`${e.sig.length} 条（去重后）`]]:[['业务场景',item.biz||'—'],['业务来源',item.src||'—'],['所属场所',item.site||'—'],['当前负责人',item.owner||r.user]]).map(([k,v])=>`<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div></div></section>
      <section class="pn"><header><h3>当前办理关系</h3></header><div class="pb"><div class="hv-ps">${[[r.user,'当前处理人 · '+r.name],[isCase?(e.leadUser||'周敏'):'李工','责任单位联系人'],['王工','复核人 · 专业管理岗']].map(([n,d])=>`<div><i>${esc(n[0])}</i><b>${esc(n)}</b><span>${esc(d)}</span></div>`).join('')}</div></div></section>
      <section class="pn fl1"><header><h3>流转记录</h3><div class="ex muted sm">自动留痕 · 状态回写场景中心</div></header><div class="pb"><div class="hv-tl">${tlL.map(x=>`<div><i></i><span class="num">${mdhm(new Date(x.t))}</span><b>${esc(x.u)}</b><p>${esc(x.x)}</p></div>`).join('')||'<div class="muted sm">暂无记录</div>'}</div></div></section>`}
  /* 能力面板：直接调用场景中心模块（嵌入模式） */
  function ectx(){return{arg:`site=${site.id}&embed=1${sys[0]==='gas'?'&view=gas':''}`,go:r=>{if(/^m01/.test(r)){capTab='vid';$$('[data-cap]',el).forEach(x=>x.classList.toggle('on',x.dataset.cap==='vid'));cap()}else if(/^o02/.test(r)){capTab='dev';$$('[data-cap]',el).forEach(x=>x.classList.toggle('on',x.dataset.cap==='dev'));cap()}else toast('当前事项正在工作台内办理，相关能力已在本页调用')},onLeave:f=>leaves.push(f),refreshBadges:()=>{},P:{}}}
  function cap(){leaves.forEach(f=>{try{f()}catch(x){}});leaves=[];stopAll();const box=$('#cap',el);if(!box)return;box.className='cap-'+capTab;
    if(capTab==='mon'){box.innerHTML='<div class="emb" id="embm"></div>';try{sys[2]($('#embm',el),ectx())}catch(x){box.innerHTML=`<div class="empty sm">监测能力加载失败：${esc(x.message)}</div>`}return}
    if(capTab==='vid'){vid(box);return}
    if(capTab==='dev'){const lk=LKEY[sys[0]];const D=devicesOf(site).filter(d=>d.lk===lk);const STL={alarm:'告警',fault:'故障',off:'离线',shield:'屏蔽',on:'正常'},STT={alarm:'crit',fault:'warn',off:'off',shield:'gray',on:'good'};
      const extra=sys[0]==='water'?(()=>{const w=waterOf(site);return`<div class="hv-dk">${w.pumps.map(p=>`<div class="${p.fault?'bad':''}"><b>${esc(p.n)}</b><span>${esc(p.st)} · ${esc(p.mode)} · 电源${esc(p.pw)}</span><em class="num">进/出口 ${p.pin}/${p.pout} MPa</em></div>`).join('')}${w.pts.map(p=>`<div class="${p.st!=='ok'?'bad':''}"><b>${p.id} ${esc(p.n)}</b><span>正常 ${p.lo}~${p.hi} MPa</span><em class="num">${p.v} MPa</em></div>`).join('')}</div>`})():'';
      box.innerHTML=`${extra}<table class="tb5t"><thead><tr><th>设备 / 监测点</th><th>编码</th><th>状态</th><th>实时读数 / 说明</th><th>数据更新</th></tr></thead><tbody>${D.sort((a,b)=>['alarm','fault','off','shield','on'].indexOf(a.st)-['alarm','fault','off','shield','on'].indexOf(b.st)).slice(0,14).map(d=>`<tr><td><b>${esc(d.n)}</b></td><td class="num">${esc(d.code)}</td><td>${tg(STL[d.st],STT[d.st])}</td><td>${esc(d.extra)}</td><td class="num">${hm(NOW)}</td></tr>`).join('')||'<tr><td colspan="5"><div class="empty sm">该场所未接入此类设备</div></td></tr>'}</tbody></table><div class="muted sm" style="margin-top:6px">设备台账与运行数据来自场景中心统一设备档案。</div>`;return}
    const H=[...(isCase?e.sig.map(g=>({t:g.tOcc,k:g.code,v:g.val,src:g.src,st:'已挂接本事件'})):[]),...histOf(sys[0],site)];
    box.innerHTML=`<table class="tb5t"><thead><tr><th>时间</th><th>来源</th><th>信号 / 异常</th><th>数值</th><th>状态</th></tr></thead><tbody>${H.sort((a,b)=>b.t-a.t).slice(0,12).map(h=>`<tr><td class="num">${mdhm(h.t)}</td><td>${esc(h.src||sys[3])}</td><td>${esc(h.k)}</td><td class="num">${esc(h.v||'—')}</td><td>${tg(h.st,/恢复|挂接/.test(h.st)?'good':'warn')}</td></tr>`).join('')||`<tr><td colspan="5"><div class="empty sm">${esc(site.name)} 近 30 天无${esc(sys[3].replace(/监测$/,''))}告警记录</div></td></tr>`}</tbody></table>`}
  /* 现场视频核查：摄像机调用 / 多画面 / 云台控制 / 预置位 / 告警时段录像回放 / 截图留证 / 核查记录（复用全域视频汇聚能力） */
  function vid(box){const S=VV[key]||(VV[key]={sel:null,lay:4,mode:'live',pz:{},log:[],pos:0,play:true});
    const cs=camerasOf(site);const pri=KIND[sys[0]]||[];const L=[...cs.filter(c=>pri.includes(c.kind)).sort((a,b)=>pri.indexOf(a.kind)-pri.indexOf(b.kind)),...cs.filter(c=>!pri.includes(c.kind))];const ok=canView(site);
    if(!S.sel||!L.find(c=>c.id===S.sel))S.sel=(L.find(c=>c.online)||L[0]).id;
    const selC=()=>L.find(c=>c.id===S.sel);const pzOf=c=>S.pz[c.id]||(S.pz[c.id]={x:0,y:0,z:1});
    const t0=isCase&&e.tl.length?new Date(Array.isArray(e.tl[0])?e.tl[0][0]:e.tl[0].t):now();
    const wins=()=>S.lay===1?[selC()]:[selC(),...L.filter(c=>c.id!==S.sel)].slice(0,4);
    const MODES=[['live','实时画面'],['pre','告警前 2 分钟'],['post','告警后 3 分钟']];const MAX={pre:120,post:180};
    const log=x=>{S.log.unshift({t:now(),x});const b=$('#vvLog',el);if(b)b.innerHTML=logH()};
    const logH=()=>S.log.slice(0,6).map(l=>`<div><span class="num">${hms(l.t)}</span>${esc(l.x)}</div>`).join('')||'<div class="muted">暂无操作，调阅、云台、回放与截图将自动记入核查记录</div>';
    const c0=selC();
    box.innerHTML=`<div class="vv5">
      <div class="vv5-l"><div class="vv5-h">摄像机目录<small>${esc(site.name)} · ${L.length} 路</small></div><div class="vv5-cl">${L.map(c=>`<button class="vv5-c ${c.id===S.sel?'on':''}" data-vc="${c.id}"><i class="cd st-${c.online?'on':'off'}"></i><div><b>${esc(c.name)}</b><span>${esc(c.area)} · ${c.ptz?'球机':'枪机'}${c.online?'':' · 离线'}</span></div></button>`).join('')}</div></div>
      <div class="vv5-m"><div class="vv5-bar"><div class="vv5-sw">${MODES.map(([k,l])=>`<button data-vm="${k}" class="${S.mode===k?'on':''}">${l}</button>`).join('')}</div><div class="vv5-sw">${[1,4].map(n=>`<button data-vl="${n}" class="${S.lay===n?'on':''}">${n} 画面</button>`).join('')}</div></div>
        <div class="vv5-g l${S.lay}">${wins().map(c=>`<div class="vw ${c.id===S.sel?'sel':''}" data-vw="${c.id}">${ok&&c.online?'<div class="vv5-cv"><canvas></canvas></div>':`<div class="vw-x"><b>${ok?'设备离线':'无调阅权限'}</b><span>${esc(c.name)}${ok?' · 无实时流和录像':''}</span></div>`}<div class="osd1"><b>${esc(c.name)}</b><span>${esc(site.name)} · ${esc(c.area)}</span></div><div class="osd2">${S.mode==='live'?'<i class="cd st-on"></i>实时':'<span class="rec">●</span>录像回放'}</div><div class="osd3" data-ts="${c.id}"></div></div>`).join('')}</div>
        ${S.mode!=='live'?`<div class="vv5-pb"><button class="btn xs" id="vvPlay">${S.play?'暂停':'播放'}</button><input type="range" id="vvPos" min="0" max="${MAX[S.mode]}" value="${Math.min(S.pos,MAX[S.mode])}"><span class="num" id="vvT"></span><span class="muted sm">录像来源：视频平台存储 · 按告警时间 ${hm(t0)} 自动定位 · 4× 倍速</span></div>`:''}
      </div>
      <div class="vv5-r"><div class="vv5-h">云台控制<small>${c0.ptz?'球机 · 支持方向与变倍':'固定枪机 · 不支持'}</small></div>
        <div class="vv5-ptz">${[['','',''],['up','↑','上'],['','',''],['left','←','左'],['home','●','复位'],['right','→','右'],['','',''],['down','↓','下'],['','','']].map(([k,t,n])=>k?`<button data-pz="${k}" title="${n}" ${c0.ptz&&c0.online?'':'disabled'}>${t}</button>`:'<span></span>').join('')}</div>
        <div class="vv5-zm"><button class="btn xs" data-pz="zo" ${c0.ptz&&c0.online?'':'disabled'}>变倍 −</button><span class="num" id="vvZ">${pzOf(c0).z.toFixed(1)}×</span><button class="btn xs" data-pz="zi" ${c0.ptz&&c0.online?'':'disabled'}>变倍 +</button></div>
        <div class="vv5-pre"><select id="vvPre" ${c0.ptz&&c0.online?'':'disabled'}>${['预置位 1 · 全景','预置位 2 · 设备近景','预置位 3 · 控制柜','预置位 4 · 出入口'].map(x=>`<option>${x}</option>`).join('')}</select><button class="btn xs" data-pz="pre" ${c0.ptz&&c0.online?'':'disabled'}>调用</button></div>
        <button class="btn pri vv5-snap" id="vvSnap" ${ok&&c0.online?'':'disabled'}>${ic('cam',14)}截图留证（附加到当前环节）</button>
        <div class="vv5-h" style="margin-top:10px">核查记录<small>自动留痕</small></div><div class="vv5-log" id="vvLog">${logH()}</div>
      </div></div>`;
    const apply=()=>{$$('[data-vw]',el).forEach(w=>{const c=L.find(x=>x.id===w.dataset.vw);const cv=w.querySelector('canvas');if(!cv)return;const p=pzOf(c);cv.style.transform=`scale(${p.z}) translate(${p.x}%,${p.y}%)`});const z=$('#vvZ',el);if(z)z.textContent=pzOf(selC()).z.toFixed(1)+'×'};
    let tick=0;
    if(S.mode==='live')$$('[data-vw]',el).forEach(w=>{const cv=w.querySelector('canvas');if(cv)attachVideo(cv,{...L.find(x=>x.id===w.dataset.vw),hot:isCase&&e.lv<=1&&w.dataset.vw===S.sel})});
    else{const frame=()=>{const pos=Math.min(S.pos,MAX[S.mode]);const off=S.mode==='pre'?pos-MAX.pre:pos;const at=new Date(+t0+off*1000);
        $$('[data-vw]',el).forEach(w=>{const cv=w.querySelector('canvas');if(!cv)return;detachVideo(cv);drawFrame(cv,{...L.find(x=>x.id===w.dataset.vw),hot:isCase&&e.lv<=1&&off>=0&&w.dataset.vw===S.sel},(t0/1000%600)+off)});
        $$('[data-ts]',el).forEach(x=>x.textContent=`回放 ${hms(at)}`);const t=$('#vvT',el);if(t)t.textContent=`${off<0?'告警前':'告警后'} ${Math.abs(off)} 秒 · ${hms(at)}`;const r=$('#vvPos',el);if(r)r.value=pos};
      frame();tick=setInterval(()=>{if(!S.play)return;S.pos++;if(S.pos>MAX[S.mode]){S.pos=MAX[S.mode];S.play=false;const b=$('#vvPlay',el);if(b)b.textContent='重播';}frame()},250);leaves.push(()=>clearInterval(tick));
      $('#vvPos',el).oninput=ev=>{S.pos=+ev.target.value;frame()};
      $('#vvPlay',el).onclick=()=>{if(S.pos>=MAX[S.mode]&&!S.play){S.pos=0}S.play=!S.play;$('#vvPlay',el).textContent=S.play?'暂停':'播放';log(`${S.play?'播放':'暂停'}录像回放（${MODES.find(m=>m[0]===S.mode)[1]}）`)}}
    apply();
    $$('[data-vc]',el).forEach(b=>b.onclick=()=>{const c=L.find(x=>x.id===b.dataset.vc);S.sel=c.id;log(`调阅摄像机：${c.name}${c.online?'':'（离线）'}`);if(!c.online)toast('该摄像机离线，无实时流和录像');vid(box)});
    $$('[data-vw]',el).forEach(w=>w.onclick=()=>{if(w.dataset.vw===S.sel)return;S.sel=w.dataset.vw;vid(box)});
    $$('[data-vm]',el).forEach(b=>b.onclick=()=>{if(S.mode===b.dataset.vm)return;stopAll();S.mode=b.dataset.vm;S.pos=0;S.play=true;log(S.mode==='live'?'切回实时画面':`检索录像：${MODES.find(m=>m[0]===S.mode)[1]}`);toast(S.mode==='live'?'已切回实时画面':'已按告警时间定位录像');leaves.forEach(f=>{try{f()}catch(x){}});leaves=[];vid(box)});
    $$('[data-vl]',el).forEach(b=>b.onclick=()=>{S.lay=+b.dataset.vl;stopAll();leaves.forEach(f=>{try{f()}catch(x){}});leaves=[];vid(box)});
    $$('[data-pz]',el).forEach(b=>b.onclick=()=>{const c=selC();if(!c.ptz)return;const p=pzOf(c);const k=b.dataset.pz;const lim=()=>(p.z-1)/p.z*50;
      if(k==='home'){p.x=0;p.y=0;p.z=1}else if(k==='zi')p.z=Math.min(3,p.z+.3);else if(k==='zo')p.z=Math.max(1,p.z-.3);
      else if(k==='pre'){const i=$('#vvPre',el).selectedIndex;Object.assign(p,[{x:0,y:0,z:1},{x:-8,y:6,z:1.9},{x:10,y:4,z:1.6},{x:-6,y:-6,z:1.4}][i])}
      else{if(p.z<1.2)p.z=1.3;const d={up:[0,6],down:[0,-6],left:[6,0],right:[-6,0]}[k];p.x+=d[0];p.y+=d[1]}
      const m=lim();p.x=Math.max(-m,Math.min(m,p.x));p.y=Math.max(-m,Math.min(m,p.y));apply();
      const nm={up:'上',down:'下',left:'左',right:'右',home:'复位',zi:'变倍 +',zo:'变倍 −'}[k];log(k==='pre'?`${c.name} 调用${$('#vvPre',el).value}`:`${c.name} 云台${nm}（${p.z.toFixed(1)}×）`);toast(k==='pre'?'已调用预置位':`云台指令已执行：${nm}`)});
    $('#vvSnap',el).onclick=()=>{const w=el.querySelector(`[data-vw="${S.sel}"] canvas`);if(!w){toast('当前画面不可截图');return}try{const c=selC();const p=pzOf(c);const o=document.createElement('canvas');o.width=w.width;o.height=w.height;const g=o.getContext('2d');const z=p.z;g.translate(o.width/2,o.height/2);g.scale(z,z);g.translate(-o.width/2+p.x/100*o.width,-o.height/2+p.y/100*o.height);g.drawImage(w,0,0);
      const nm=`${c.name} ${S.mode==='live'?'实时':'回放'}截图 ${hm(now())}`;evOf(key).push({name:nm,src:o.toDataURL('image/jpeg',.82),stage:steps[cur()]});log(`截图留证：${nm}`);toast('已截图并附加到当前环节证据');refreshEv()}catch(x){toast('截图失败')}}}
  function histOf(k,s){try{if(k==='water')return waterOf(s).sig.map(g=>({t:g.t,k:g.k+' · '+g.dev,v:g.v,st:g.st}));if(k==='fire')return fireOf(s).sig.map(g=>({t:g.t,k:g.pt+' '+g.lp,v:g.desc,st:g.st}));if(k==='perim')return perimOf(s).alarms.map(a=>({t:a.t,k:a.k+' · '+a.z.n,v:a.dev,st:a.st}));if(k==='ess')return essOf(s).sig.map(g=>({t:g.t,k:g.k,v:g.v,st:'持续中'}));if(k==='elec')return elecOf(s).sig.map(g=>({t:g.t,k:g.k+' · '+g.cir,v:g.v,st:g.st}));if(k==='gas')return gasOf(s).sig.map(g=>({t:g.t,k:g.k+' · '+g.det,v:g.v,st:g.st}));if(k==='key')return keyOf(s).sig.map(g=>({t:g.t,k:g.k+' · '+g.p.n,v:g.v,st:g.st}));if(k==='access')return accessOf(s).ab.map(a=>({t:a.t,k:a.k,v:a.d,st:a.st}))}catch(x){}return[]}
  /* ---------- 各环节的实际业务表单 ---------- */
  const F=k=>$('#frm',el).querySelector(`[name="${k}"]`);const V=k=>{const i=F(k);if(!i)return'';if(i.type==='radio'){const c=$('#frm',el).querySelector(`[name="${k}"]:checked`);return c?c.value:''}return i.value.trim()};
  const radio=(k,opts,v)=>`<div class="hv-rd">${opts.map(o=>`<label class="${o===v?'on':''}"><input type="radio" name="${k}" value="${o}" ${o===v?'checked':''}>${o}</label>`).join('')}</div>`;
  const row=(l,h,full)=>`<label class="hv-f ${full?'full':''}"><span>${l}</span>${h}</label>`;
  const inp=(k,v='',ph='',type='text')=>`<input name="${k}" type="${type}" value="${esc(v)}" placeholder="${esc(ph)}">`;
  const ta=(k,v='',ph='')=>`<textarea name="${k}" rows="3" placeholder="${esc(ph)}">${esc(v)}</textarea>`;
  const sel=(k,opts,v)=>`<select name="${k}">${opts.map(o=>`<option ${o===v?'selected':''}>${o}</option>`).join('')}</select>`;
  const prev=n=>{const D=isCase?(e.wfd||{}):G.data;return D[n]||{}};
  function form(st){const box=$('#frm',el);const stage=steps[st];let h='',btn='提交当前环节',back=null;
    if(!isCase){h=gform(st);}
    else if(st===1){const d=prev(1);h=`<div class="hv-gd">${ic('alert',15)}请结合上方「${esc(sys[3])}」实时数据、监控画面与设备运行数据核对现场，再填写核实结论。</div><div class="hv-fg">${row('核实方式',`<div class="hv-ck">${['视频调阅','监测数据比对','现场人员核查'].map(x=>`<label><input type="checkbox" name="way" value="${x}" checked>${x}</label>`).join('')}</div>`,1)}${row('核实结论',radio('res',['异常属实','疑似误报','暂无法判断'],d.res||''),1)}${row('现场核实人',inp('who',d.who||'赵勇（运维班）'))}${row('到场时间',inp('at',d.at||hm(now()),'','text'))}${row('现场情况描述',ta('desc',d.desc||'','例如：2# 备用泵控制柜 C 相缺相，泵出口总管压力在 0.30~0.33 MPa 波动'),1)}${row('现场照片 / 视频截图（异常属实时必填）',evHtml(key,stage),1)}</div>`}
    else if(st===2){const d=prev(2);h=`<div class="hv-sum">${ic('ok',15)}现场核实：<b>${esc(prev(1).res||'异常属实')}</b>　${esc(prev(1).desc||'')}</div><div class="hv-fg">${row('风险等级',sel('lv',['一级','二级','三级','四级'],d.lv||LV[e.lv]))}${row('问题类型',sel('type',['设备故障','电源 / 控制回路异常','管网渗漏','监测误报','外部原因','其他'],d.type||'电源 / 控制回路异常'))}${row('原因分析',ta('cause',d.cause||'','研判依据：监测数据、现场照片、历史告警'),1)}${row('处置方式',radio('how',['维修派单','联动处置','升级应急'],d.how||'维修派单'),1)}${row('发布预警',`<label class="hv-ck1"><input type="checkbox" name="warn" ${d.warn!==false?'checked':''}>同步向场所负责人发布${esc(d.lv||LV[e.lv])}预警</label>`,1)}</div>`}
    else if(st===3){const d=prev(3);h=`<div class="hv-sum">${ic('ok',15)}研判：<b>${esc(prev(2).lv||LV[e.lv])} · ${esc(prev(2).type||'设备故障')}</b>　处置方式 ${esc(prev(2).how||'维修派单')}</div><div class="hv-fg">${row('维修班组',sel('team',['消防维保组','变电运维班','电气检修班','外委维保单位'],d.team||'消防维保组'))}${row('维修负责人',inp('lead',d.lead||'王工'))}${row('完成时限',inp('due',d.due||'4 小时内'))}${row('备品备件',inp('parts',d.parts||'接触器、熔断器、止回阀（备用）'))}${row('维修要求',ta('req',d.req||`排查 ${e.obj} 故障原因并修复，恢复后 ${e.thr||'参数正常'}，持续观察 30 分钟`),1)}${row('安全措施',`<div class="hv-ck">${['办理工作票','停电验电','设置警示围栏','保持消防供水不中断'].map(x=>`<label><input type="checkbox" name="safe" value="${x}" checked>${x}</label>`).join('')}</div>`,1)}</div>`;btn='派发维修工单'}
    else if(st===4){const d=prev(4);const t=e.tasks.find(t=>/检修|维修/.test(t.kind)&&t.st!=='已完成');h=`<div class="hv-sum">${ic('ok',15)}维修工单：<b>${esc(t?.team||prev(3).team||'消防维保组')} · ${esc(t?.who||prev(3).lead||'王工')}</b>　${esc(t?.std||prev(3).req||'')}</div><div class="hv-fg">${row('到场时间',inp('arr',d.arr||hm(now())))}${row('故障原因',sel('fc',['接触器触点烧蚀','熔断器熔断','控制线路松动','止回阀渗漏','其他'],d.fc||'接触器触点烧蚀'))}${row('处理措施',ta('fix',d.fix||'','例如：更换 C 相接触器，紧固控制回路接线，手动 / 自动启泵试验正常'),1)}${row('更换部件',inp('rep',d.rep||'接触器 1 只'))}${row('维修后出口压力（MPa）',inp('pv',d.pv||'0.42','','number'))}${row('设备是否恢复',radio('ok',['已恢复','部分恢复','未恢复'],d.ok||'已恢复'),1)}${row('维修照片',evHtml(key,stage),1)}</div>`;btn='提交维修结果'}
    else if(st===5){const d=prev(5);h=`<div class="hv-gd">${ic('wave',15)}请在上方「${esc(sys[3])}」中确认参数已恢复，并在「实时监控画面」核对现场设备运行状态。</div><div class="hv-sum">${ic('ok',15)}维修反馈：<b>${esc(prev(4).ok||'已恢复')}</b>　${esc(prev(4).fc||'')}；${esc(prev(4).fix||'')}；维修后读数 ${esc(prev(4).pv||'—')} MPa</div><div class="hv-fg">${row('复核方式',`<div class="hv-ck">${['监测数据复核','视频复核','现场抽查'].map(x=>`<label><input type="checkbox" name="rw" value="${x}" checked>${x}</label>`).join('')}</div>`,1)}${row('复核结论',radio('rv',['复核通过','不通过，退回维修'],d.rv||''),1)}${row('复核意见',ta('ro',d.ro||'','例如：泵组试运行正常，出口压力稳定 0.42 MPa，持续观察 30 分钟无异常'),1)}</div>`;btn='提交复核结果';back='退回维修'}
    else if(st===6){h=`<div class="hv-sum">${ic('ok',15)}复核：<b>${esc(prev(5).rv||'复核通过')}</b>　${esc(prev(5).ro||'')}</div><div class="hv-fg">${row('归档分类',sel('cat',['设备故障类','误报类','外部原因类'],prev(1).res==='疑似误报'?'误报类':'设备故障类'))}${row('关联隐患',sel('haz',['无遗留隐患','登记隐患并转隐患治理'],'无遗留隐患'))}${row('归档摘要',ta('sum',`${e.site.name} ${e.title}：${prev(1).res||'异常属实'}；${prev(2).type||''}；${prev(4).fix||prev(1).desc||''}；${prev(5).rv||''}。`),1)}${row('证据材料',`<div class="muted sm">现场照片 / 截图 ${evOf(key).length} 份，流转记录 ${e.tl.length} 条，将一并归档</div>`,1)}</div>`;btn='关闭并归档'}
    else h=`<div class="hv-fin">${ic('ok',30)}<b>业务已办结归档</b><span>全部环节记录已写入「我的已办」与事件时间线，可在已办中查看详情。</span><button class="btn pri" id="hvList">返回待办列表</button></div>`;
    box.innerHTML=h+(st<steps.length&&(isCase?st<7:true)?`<div class="hv-act"><span class="muted sm">提交后自动流转至「${esc(steps[st+1]||'办结')}」；未通过校验时提示具体原因</span><span class="sp"></span><button class="btn" id="hvDraft">保存草稿</button>${back?`<button class="btn" id="hvRet">${back}</button>`:''}<button class="btn pri" id="hvSub">${btn}</button></div>`:'');
    $$('.hv-rd input',box).forEach(i=>i.onchange=()=>{$$(`[name="${i.name}"]`,box).forEach(x=>x.parentElement.classList.toggle('on',x.checked))});
    if($('#hvList',el))$('#hvList',el).onclick=()=>{cleanup();onBack()};
    if($('#hvDraft',el))$('#hvDraft',el).onclick=()=>{save(st);toast('已保存当前环节草稿')};
    if($('#hvRet',el))$('#hvRet',el).onclick=()=>{save(st);const d=prev(5);d.rv='不通过，退回维修';tl(e,role().user,'结果复核不通过，退回现场维修：'+(V('ro')||'参数未稳定'));record({taskId:e.id,title:e.title,biz:item.biz,site:e.site.name,stage:'结果复核',outcome:'复核不通过，退回现场维修',status:'已退回',data:{...d},lv:e.lv});
      const t=e.tasks.find(t=>/检修|维修/.test(t.kind));if(t)t.st='执行中';e.stage='处置中';e.wf=4;onDone&&onDone();draw('复核未通过，已退回「现场维修」环节，维修人员需重新反馈')};
    if($('#hvSub',el))$('#hvSub',el).onclick=()=>submit(st)}
  function save(st){const box=$('#frm',el);const d={};$$('input,select,textarea',box).forEach(i=>{if(!i.name||i.type==='file')return;if(i.type==='radio'){if(i.checked)d[i.name]=i.value}else if(i.type==='checkbox'){(d[i.name]=d[i.name]||[]);if(i.checked)d[i.name].push(i.value)}else d[i.name]=i.value.trim()});
    if(isCase){e.wfd=e.wfd||{};e.wfd[st]={...(e.wfd[st]||{}),...d}}else G.data[st]={...(G.data[st]||{}),...d};return d}
  function submit(st){const d=save(st);const u=role().user;const stage=steps[st];const ev=evOf(key).filter(x=>x.stage===stage).length;
    if(!isCase){return gsubmit(st,d)}
    const err=st===1?(!d.res?'请选择核实结论':!d.desc?'请填写现场情况描述':d.res==='异常属实'&&!ev?'异常属实时须上传现场照片或视频截图':''):st===2?(!d.cause?'请填写原因分析':''):st===3?(!d.lead?'请填写维修负责人':''):st===4?(!d.fix?'请填写处理措施':!ev?'请上传维修照片':''):st===5?(!d.rv?'请选择复核结论':!d.ro?'请填写复核意见':''):'';
    if(err){toast('提交未通过校验：'+err);return}
    let next=st+1,note='';
    if(st===1){if(d.res==='暂无法判断'){tl(e,u,'现场核实暂无法判断，请求专业支援：'+d.desc);record({taskId:e.id,title:e.title,biz:item.biz,site:e.site.name,stage,outcome:'暂无法判断，已请求专业支援',status:'持续核实',data:d,ev:evOf(key).filter(x=>x.stage===stage),lv:e.lv});onDone&&onDone();draw('已请求专业支援，事项保留在「现场核实」环节');return}
      e.evid=(e.evid||[]).concat(evOf(key).filter(x=>x.stage===stage).map(x=>x.name));
      if(d.res==='疑似误报'){tl(e,u,'现场核实：疑似误报；'+d.desc);next=6;note='核实为误报，直接流转至「关闭归档」'}else{tl(e,u,`现场核实：异常属实（${(d.way||[]).join('、')}）；${d.desc}；附证据 ${ev} 份`);e.stage='待研判';note='核实完成，已流转至「问题研判」'}}
    if(st===2){e.lv=['一级','二级','三级','四级'].indexOf(d.lv)+1||e.lv;tl(e,u,`问题研判：${d.lv} · ${d.type}；${d.cause}；处置方式 ${d.how}`);if(d.warn&&d.warn.length===0){}else if(!e.warn)e.warn={id:'W-'+e.id.slice(2),lv:e.lv,ver:1,st:'跟踪中'};e.stage='处置中';note=d.how==='升级应急'?'已升级并同步应急指挥调度，同时进入「维修派单」':'研判完成，已流转至「维修派单」'}
    if(st===3){e.tasks.push({id:'T-'+e.id.slice(2)+'-'+(e.tasks.length+1),kind:'检修单',must:true,team:d.team,who:d.lead,st:'执行中',due:new Date(now().getTime()+4*3600e3),std:d.req});tl(e,u,`派发维修工单 → ${d.team} ${d.lead}（${d.due}）`);note='维修工单已派发，已流转至「现场维修」'}
    if(st===4){const t=e.tasks.find(t=>/检修|维修/.test(t.kind)&&t.st!=='已完成');if(t){t.st='已完成';t.fb=`${d.fc}；${d.fix}；出口压力 ${d.pv} MPa`}tl(e,d.lead||'王工',`现场维修完成：${d.fc}；${d.fix}；更换 ${d.rep}；${d.ok}`);if(d.ok!=='已恢复'){note='设备未完全恢复，保留在「现场维修」环节';next=4}else{e.stage='待复核';note='维修结果已提交，已流转至「结果复核」'}}
    if(st===5){if(d.rv!=='复核通过'){$('#hvRet',el).click();return}tl(e,u,'结果复核通过：'+d.ro);note='复核通过，已流转至「关闭归档」'}
    if(st===6){tl(e,u,'关闭归档：'+d.sum);e.stage='已关闭';e.flags.clear&&e.flags.clear();e.closedAt=now();note='业务已关闭归档'}
    record({taskId:e.id,title:e.title,biz:item.biz,site:e.site.name,stage,outcome:note.replace(/，已流转.*$/,'').replace(/，直接流转.*/,''),status:st===6?'已办结归档':'已提交并流转',next:steps[next]||'',data:d,ev:evOf(key).filter(x=>x.stage===stage),lv:e.lv});
    e.wf=next;onDone&&onDone();toast(note);draw(note)}
  /* 通用事项（巡检、运维、准入等）：接收 → 执行 → 反馈 → 审核 → 办结 */
  function gform(st){const d=G.data[st]||{};if(st>=5)return`<div class="hv-fin">${ic('ok',30)}<b>事项已办结</b><span>办理记录已写入「我的已办」。</span><button class="btn pri" id="hvList">返回待办列表</button></div>`;
    return`<div class="hv-fg">${st===0?row('接收意见',radio('acc',['确认接收','申请转办'],d.acc||'确认接收'),1)+row('计划完成时间',inp('plan',d.plan||'今日 18:00')):st===1?row('执行情况',ta('exe',d.exe||'','填写执行过程、发现问题'),1)+row('现场照片',evHtml(key,'办理执行'),1):st===2?row('办理结果',radio('rs',['已完成','部分完成','无法完成'],d.rs||'已完成'),1)+row('结果说明',ta('rm',d.rm||''),1):st===3?row('审核结论',radio('ad',['审核通过','退回补充'],d.ad||''),1)+row('审核意见',ta('ao',d.ao||''),1):row('办结摘要',ta('sm',d.sm||`${item.title}：已按要求办理完成。`),1)}</div>`}
  function gsubmit(st,d){const err=st===1&&!d.exe?'请填写执行情况':st===3&&!d.ad?'请选择审核结论':'';if(err){toast('提交未通过校验：'+err);return}
    const stage=GSTEPS[st];(G.log=G.log||[]).push({t:now(),u:role().user,x:`${stage}：${Object.values(d).flat().filter(Boolean).join('；').slice(0,60)}`});
    let next=st+1;if(st===3&&d.ad==='退回补充')next=1;record({taskId:item.id||'',title:item.title,biz:item.biz,site:item.site,stage,outcome:next===1&&st===3?'审核退回补充':stage+'已提交',status:next>=5?'已办结':'已提交并流转',data:d,ev:evOf(key).filter(x=>x.stage===stage),lv:item.lv});
    G.step=next;if(next>=5)GDONE.add(key);onDone&&onDone();const n=next>=5?'事项已办结':`已流转至「${GSTEPS[next]}」`;toast(n);draw(n)}
  function refreshEv(){$$('.hv-ev',el).forEach(b=>{const lab=b.closest('.hv-f');const stage=steps[cur()];b.outerHTML=evHtml(key,stage)});bindEv()}
  function bindEv(){$$('[data-evup]',el).forEach(i=>i.onchange=()=>{const stage=steps[cur()];[...i.files].forEach(f=>{const r=new FileReader();r.onload=()=>{evOf(key).push({name:f.name,src:r.result,stage});refreshEv()};r.readAsDataURL(f)})});
    $$('[data-evdel]',el).forEach(b=>b.onclick=ev=>{ev.preventDefault();evOf(key).splice(+b.dataset.evdel,1);refreshEv()})}
  draw();return()=>{cleanup();if(engStop){engStop();engStop=null}}}
/** 已办详情（当时表单、证据、流向） */
export function showRecord(r){const L={way:'核实方式',res:'核实结论',who:'现场核实人',at:'到场时间',desc:'现场情况',lv:'风险等级',type:'问题类型',cause:'原因分析',how:'处置方式',warn:'发布预警',team:'维修班组',lead:'维修负责人',due:'完成时限',parts:'备品备件',req:'维修要求',safe:'安全措施',arr:'到场时间',fc:'故障原因',fix:'处理措施',rep:'更换部件',pv:'维修后出口压力',ok:'恢复情况',rw:'复核方式',rv:'复核结论',ro:'复核意见',cat:'归档分类',haz:'关联隐患',sum:'归档摘要',acc:'接收意见',plan:'计划完成',exe:'执行情况',rs:'办理结果',rm:'结果说明',ad:'审核结论',ao:'审核意见',sm:'办结摘要'};
  openModal({title:`办理记录详情 · ${esc(r.stage)}`,body:`<div class="kv5 hv-rk">${[['事项',`${r.title}${r.taskId?'（'+r.taskId+'）':''}`],['业务场景',r.biz||'—'],['所属场所',r.site||'—'],['办理环节',r.stage],['办理结果',r.outcome],['办理状态',r.status],['后续流向',r.next||'业务已关闭／办结'],['办理人',`${r.handler} · ${r.roleName}`],['办理时间',r.at.toLocaleString('zh-CN',{hour12:false})]].map(([k,v])=>`<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div>
    <h4 style="margin:14px 0 8px">提交时表单内容</h4><div class="kv5">${Object.entries(r.data||{}).map(([k,v])=>`<div><span>${esc(L[k]||k)}</span><b>${esc(Array.isArray(v)?v.join('、'):v)}</b></div>`).join('')||'<div class="muted sm">无</div>'}</div>
    ${(r.ev||[]).length?`<h4 style="margin:14px 0 8px">现场证据（${r.ev.length}）</h4><div class="hv-ev">${r.ev.map(x=>`<div class="hv-evi"><img src="${x.src}"><em>${esc(x.name)}</em></div>`).join('')}</div>`:''}`,foot:'<button class="btn" data-close>关闭</button>'})}

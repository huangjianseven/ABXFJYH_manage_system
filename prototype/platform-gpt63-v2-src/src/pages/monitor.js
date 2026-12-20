import {$,$$,esc,tag,kpis,filterBar,bindFilters,mountTable,openDrawer,openModal,closeDrawer,toast,head,prog,kv,timeline,tabs,card,fmtDT,fmtT,fmtN,pct,ICON,lineChart,barChart,stackBar,mountTree,pad} from '../ui.js';
import {SITES,CITIES,COUNTIES,EMG,SIGNALS,ACCESS,SYS,state,role,camerasOf,canView,fireHosts,waterSys,elecSys,perimeter,keyPoints,essSites,NOW,ago,KM,CG,mulberry32} from '../store.js';
import {mountGis} from '../gis.js';
const kv1=rows=>kv(rows).replace('class="kv"','class="kv one"');
import {attachVideo,stopAll,pauseVideo} from '../video.js';

export const STC={告警:'#e5484d',故障:'#f18a59',屏蔽:'#7d8aa3',离线:'#4a5670',在线:'#16b34a'};
const stTone={告警:'crit',故障:'serious',屏蔽:'neutral',离线:'neutral',在线:'good',正常:'good',关注:'warn',预警:'warn',超限:'crit',断线:'crit',短路:'serious',待核实:'warn',已转交预警:'info',已关联事件:'cyan',已恢复:'good'};
export function siteState(s){const d=Object.values(s.dev),t=k=>d.reduce((a,x)=>a+x[k],0);return s.risk===1&&t('alarm')||t('alarm')>=3?'告警':t('fault')>=4?'故障':t('off')>=5?'离线':t('shield')>=6?'屏蔽':'在线'}
const devSum=S=>{const o={tot:0,on:0,alarm:0,fault:0,shield:0,off:0};S.forEach(s=>Object.values(s.dev).forEach(d=>{for(const k in o)o[k]+=d[k]}));return o};
export function transfer(what){openModal({title:'转交处置',body:`<div style="margin-bottom:10px">${esc(what)}</div>
  <div class="row" style="margin-bottom:10px"><span class="muted" style="width:80px">转交至</span><select class="inp" style="flex:1"><option>集中预警中心（预警核查）</option><option>管控运维（设备维修）</option><option>巡检作业（现场复核）</option></select></div>
  <div class="row"><span class="muted" style="width:80px">补充说明</span><input class="inp" style="flex:1" placeholder="例如：现场画面可见烟雾，请尽快核实"></div>
  <div class="muted" style="margin-top:10px;font-size:13px">监控中心只读监看，不执行设备控制；转交后由接收中心生成预警或工单。</div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="tfOk">确认转交</button>'});
  $('#tfOk').onclick=()=>{closeDrawer();toast('已转交，接收中心将生成预警事件并推送责任人')}}
const scopeSel=(id='org')=>`<label class="fld">组织<select id="${id}"><option value="">全省</option>${CITIES.map(c=>`<option value="${c.i}">${c.name}</option>`).join('')}</select></label>`;
const upd=()=>{const d=new Date();return`${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`};
const MON_PAGES=[['video','全域视频汇聚监测','视频'],['gis','一张图实时监控','GIS'],['fire','消防主机信号监测','火灾报警'],['water','消防水系统监测','消防水'],['elec','电气火灾可燃气体监测','电气火灾'],['perim','周界围栏状态监测','周界围栏'],['access','人车物通行监测','门禁道闸'],['key','重点防火部位监测','重点部位'],['ess','储能设施消防监测','储能消防']];

/* ================= 监控总览 ================= */
function overview(el,ctx){let ci='';
  el.innerHTML=head('监控总览','实时接入 → 集中展示 → 状态识别 → 异常发现 → 关联画面/信号 → 转交预警或专业处置',`<span class="muted" id="upd"></span>`)+
    `<div class="filters">${scopeSel()}<label class="fld">场所<select id="site"><option value="">全部场所</option></select></label><span class="sp"></span><span class="sub" id="range"></span></div><div id="k"></div>
    <div class="grid mt" style="grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)"><div id="map"></div><div id="vids"></div></div><div class="mt" id="topics"></div>
    <div class="grid g3 mt"><div id="sig"></div><div id="chg"></div><div id="acc"></div></div><div class="mt" id="verify"></div>`;
  const S=()=>SITES.filter(s=>ci===''||s.ci===+ci);
  const gis=mountGis($('#map',el).appendChild(document.createElement('div')),{height:430,points:sc=>S().filter(s=>(sc.city==null||s.ci===sc.city)&&(sc.county==null||s.ki===sc.county)).map(s=>{const st=siteState(s);return{x:s.x,y:s.y,c:STC[st],r:st==='在线'?4:6,pulse:st==='告警',label:s.name,
    tip:`<div class="h">${esc(s.name)}</div><div>${esc(s.type)} · 状态 ${st}</div><div style="color:#a7b8d2">点击查看实时画面</div>`,s}}),onPoint:p=>{toast(`调阅「${p.s.name}」实时画面`);ctx.go('monitor/video')}});
  $('#map',el).insertAdjacentHTML('afterbegin','<div class="card" style="border:0;background:none"><div class="hd" style="padding:0 2px"><h2>监控区域 · GIS 设备分布</h2><div class="ex legend">'+Object.entries(STC).map(([k,c])=>`<span><i style="background:${c};border-radius:50%"></i>${k}</span>`).join('')+'</div></div></div>');
  function draw(){const ss=S(),d=devSum(ss);const cams=ss.slice(0,60).reduce((t,s)=>t+camerasOf(s).length,0)*Math.max(1,ss.length/60);const sig=SIGNALS.filter(x=>ss.includes(x.site));
    $('#upd',el).textContent='数据更新时间 '+upd();$('#range',el).textContent=`监测范围：${ci===''?'全省':CITIES[+ci].name} · ${ss.length} 个场所 · ${fmtN(d.tot)} 台设备`;
    $('#k',el).innerHTML=kpis([{l:'视频资源接入',v:fmtN(Math.round(cams)),u:'路',s:'在线率 95.6% · 复用现有存储'},{l:'设备在线',v:fmtN(d.on+d.alarm),u:'台',tone:'good',s:`在线率 ${pct(d.on+d.alarm,d.tot).toFixed(1)}%`},{l:'故障',v:d.fault,u:'台',tone:'warn'},{l:'屏蔽',v:d.shield,u:'台'},{l:'离线',v:d.off,u:'台'},
      {l:'原始异常信号',v:sig.length,u:'条',tone:'crit',s:`待核实 ${sig.filter(x=>x.st==='待核实').length} · 火灾类 ${sig.filter(x=>/火灾|储能|电气|可燃/.test(x.sys)).length}`}]);
    const vsites=[EMG,...ss.filter(s=>s!==EMG&&siteState(s)==='告警')].slice(0,4);
    $('#vids',el).innerHTML=card('重点场所实时视频预览',`<div class="grid g2" style="gap:8px">${vsites.map((s,i)=>{const c=camerasOf(s)[s===EMG?1:0];return`<div class="video" style="height:182px" data-vs="${s.id}"><canvas></canvas><span class="osd">${esc(s.name)}</span><span class="osd3">${esc(c.name)}</span></div>`}).join('')}</div>`,`<a href="#/monitor/video">进入视频工作台 ›</a>`);
    $$('[data-vs]',el).forEach(v=>{const s=SITES[+v.dataset.vs];const c={...camerasOf(s)[s===EMG?1:0]};c.hot=s===EMG;attachVideo(v.querySelector('canvas'),c);v.onclick=()=>ctx.go('monitor/video')});
    $('#topics',el).innerHTML=card('九项监测专题',`<div style="display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:10px">${MON_PAGES.map(([k,n,sys])=>{const dd=sys==='视频'?{tot:Math.round(cams),alarm:3,fault:0,off:Math.round(cams*.044)}:sys==='GIS'?d:sys==='重点部位'?{tot:ss.length*2,alarm:2,fault:1,off:0}:(()=>{const o={tot:0,alarm:0,fault:0,off:0};ss.forEach(s=>{const x=s.dev[sys];if(x){o.tot+=x.tot;o.alarm+=x.alarm;o.fault+=x.fault;o.off+=x.off}});return o})();
      const bad=dd.alarm>0?'crit':dd.fault>0?'warn':'good';return`<a href="#/monitor/${k}" class="mini-stat" style="color:inherit;border-color:${bad==='crit'?'rgba(229,72,77,.5)':'var(--line)'}"><span style="font-size:14px;color:var(--text)">${n.replace('监测','').replace('全域','')}</span>
      <span class="v num" style="font-size:20px">${fmtN(dd.tot)}</span><span class="l">${dd.alarm?`<span style="color:#ff8f92">告警 ${dd.alarm}</span> · `:''}故障 ${dd.fault} · 离线 ${dd.off}</span></a>`}).join('')}</div>`);
    $('#sig',el).innerHTML=card('最新原始监测信号',sig.slice(0,7).map(x=>`<div style="display:flex;gap:10px;padding:7px 0;border-bottom:1px solid var(--line);font-size:14px"><span class="muted num" style="width:44px">${fmtT(x.time).slice(-5)}</span>${tag(x.kind,/火警|超限|温度|烟火|告警|断线/.test(x.kind)?'crit':'warn')}<span class="sp" style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.site.name)} · ${esc(x.txt)}</span></div>`).join(''),`<a href="#/monitor/fire">更多 ›</a>`);
    $('#chg',el).innerHTML=card('重点设备状态变化',ss.filter(s=>siteState(s)!=='在线').slice(0,7).map((s,i)=>{const st=siteState(s);const sys=Object.keys(s.dev).find(k=>s.dev[k].alarm||s.dev[k].fault||s.dev[k].off)||'火灾报警';return`<div style="display:flex;gap:10px;padding:7px 0;border-bottom:1px solid var(--line);font-size:14px"><span class="muted num" style="width:44px">${fmtT(ago(i*17+3)).slice(-5)}</span><span class="sp">${esc(s.name)} · ${sys}</span>${tag('在线 → '+st,stTone[st])}</div>`}).join(''));
    $('#acc',el).innerHTML=card('最近通行记录',ACCESS.filter(a=>ss.includes(a.s)).slice(0,7).map(a=>`<div style="display:flex;gap:10px;padding:7px 0;border-bottom:1px solid var(--line);font-size:14px"><span class="muted num" style="width:44px">${fmtT(a.time).slice(-5)}</span><span class="sp">${esc(a.who)} · ${a.gate} ${a.dir}</span>${tag(a.res,a.res==='通过'?'good':'crit')}</div>`).join('')||'<div class="muted">该范围暂无通行记录</div>',`<a href="#/monitor/access">更多 ›</a>`);
    const ver=sig.filter(x=>x.st==='待核实').slice(0,5);
    $('#verify',el).innerHTML=card('需要进一步核实的现场异常',`<div id="vt"></div>`,`${ver.length} 条待核实`);
    mountTable($('#vt',el),{rows:ver,noPager:true,cols:[{t:'时间',r:x=>fmtT(x.time)},{t:'场所',r:x=>esc(x.site.name)},{t:'系统',k:'sys'},{t:'原始信号',k:'txt'},{t:'状态',r:x=>tag(x.st,stTone[x.st])},{t:'操作',r:x=>`<button class="btn sm" data-v="${x.id}">调阅画面</button> <button class="btn sm pri" data-tf="${x.id}">转交预警</button>`}],
      after:b=>{$$('[data-tf]',b).forEach(bt=>bt.onclick=()=>{const x=SIGNALS.find(s=>s.id===bt.dataset.tf);transfer(`${x.site.name} · ${x.sys} · ${x.txt}`)});$$('[data-v]',b).forEach(bt=>bt.onclick=()=>ctx.go('monitor/video'))}})}
  $('#org',el).onchange=e=>{ci=e.target.value;$('#site',el).innerHTML='<option value="">全部场所</option>'+S().map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('');gis.set(ci===''?{city:null,county:null}:{city:+ci,county:null});draw()};
  $('#site',el).onchange=e=>{if(e.target.value){const s=SITES[+e.target.value];gis.set({city:s.ci,county:s.ki})}};
  draw();const iv=setInterval(()=>$('#upd',el).textContent='数据更新时间 '+upd(),1000);ctx.onLeave(()=>{clearInterval(iv);stopAll()})}

/* ================= 全域视频汇聚监测 ================= */
function video(el,ctx){let layout=4,win=Array(9).fill(null),selW=0,cur=null,evt=null;
  el.innerHTML=head('全域视频汇聚监测','复用现有视频流和存储，按组织、场所、系统、事件统一调阅；不重复建设视频存储',`<button class="btn" id="evtBtn">事件关联调阅</button>`)+
    `<div class="filters"><label class="fld search">${ICON.search}<input id="q" placeholder="摄像机名称、编码、区域"></label><label class="fld">所属系统<select id="fs"><option value="">全部</option><option>消防视频</option><option>安防视频</option><option>智能分析</option></select></label>
    <label class="fld">在线状态<select id="fo"><option value="">全部</option><option>在线</option><option>离线</option></select></label><span class="sp"></span><div class="seg" id="lay"><button data-l="1">单画面</button><button data-l="4" class="on">四画面</button><button data-l="9">九画面</button></div></div>
    <div id="evtBar"></div><div class="grid" style="grid-template-columns:290px minmax(0,1fr) 300px;align-items:start">
    <div class="card"><div class="hd"><h2>视频资源树</h2><div class="ex">${state.role==='field'||state.role==='base'||state.role==='city'?'按权限显示':'全省'}</div></div><div class="bd" id="tree" style="height:640px;overflow:auto;padding:8px"></div></div>
    <div><div id="wall" style="display:grid;gap:6px"></div><div class="row mt"><button class="btn sm" id="play">暂停</button><button class="btn sm" id="zoom">放大</button><button class="btn sm" id="rec">事件前后录像</button><span class="muted" style="font-size:13px">点选窗口后，在左侧选择摄像机即可调入该窗口</span></div></div>
    <div id="info"></div></div>`;
  const allowed=s=>canView(s);
  const buildTree=q=>CITIES.map(c=>{const ss=SITES.filter(s=>s.ci===c.i);return{id:'c'+c.i,label:c.name,meta:ss.length,children:ss.map(s=>{const cams=camerasOf(s).filter(cm=>(!q||(cm.name+cm.code+cm.area).includes(q))&&(!$('#fs',el).value||cm.sys===$('#fs',el).value)&&(!$('#fo',el).value||(cm.online?'在线':'离线')===$('#fo',el).value));
    const areas=[...new Set(cams.map(x=>x.area))];return{id:'s'+s.id,label:s.name+(allowed(s)?'':' 🔒'),meta:cams.length,children:areas.map(a=>({id:`a${s.id}-${a}`,label:a,children:cams.filter(x=>x.area===a).map(cm=>({id:'v'+cm.id,label:cm.name,cam:cm,icon:`<span class="dot" style="background:${cm.online?'#16b34a':'#4a5670'}"></span>`}))}))}}).filter(s=>s.meta)}}).filter(c=>c.children.length);
  const open=new Set(['c'+KM,'s'+EMG.id,`a${EMG.id}-储能舱区`]);
  let tree;const drawTree=()=>{tree=mountTree($('#tree',el),buildTree($('#q',el).value.trim()),{open,onSelect:n=>{if(n.cam)put(n.cam)}})};
  function put(cam,w=selW){win[w]=cam;cur=cam;selW=Math.min(layout-1,w+1>=layout?w:w);drawWall();drawInfo()}
  function drawWall(){const W=$('#wall',el);const n=layout,cols=Math.sqrt(n);W.style.gridTemplateColumns=`repeat(${cols},minmax(0,1fr))`;const h={1:560,4:278,9:184}[n];stopAll();
    W.innerHTML=[...Array(n)].map((_,i)=>{const c=win[i];return`<div class="video ${i===selW?'sel':''}" style="height:${h}px" data-w="${i}">${c?(!allowed(c.site)?`<div class="noauth">${ICON.lock}<span>无权调阅</span><span style="font-size:12px">${esc(c.site.name)} 不在您的视频授权范围内</span></div>`:
      !c.online?`<div class="noauth" style="color:#7d8aa3">设备离线 · 无信号<span style="font-size:12px">${esc(c.name)}</span></div>`:`<canvas></canvas><span class="osd">${esc(c.site.name)} · ${esc(c.name)}</span><span class="osd2">${tag('在线','good')}</span><span class="osd3 num">${c.code}</span>`):
      `<div class="empty-v">窗口 ${i+1} · 选择摄像机</div>`}</div>`}).join('');
    $$('[data-w]',W).forEach(d=>{const i=+d.dataset.w,c=win[i];if(c&&allowed(c.site)&&c.online)attachVideo(d.querySelector('canvas'),{...c,hot:c.site===EMG&&c.area==='储能舱区'});d.onclick=()=>{selW=i;if(win[i])cur=win[i];$$('[data-w]',W).forEach(x=>x.classList.toggle('sel',x===d));drawInfo()};
      d.ondblclick=()=>{if(!win[i])return;const c2=win[i];layout=layout===1?4:1;if(layout===1){win=[c2,...win.filter((x,k)=>k!==i)]}selW=0;$$('#lay button',el).forEach(b=>b.classList.toggle('on',+b.dataset.l===layout));drawWall()}})}
  function drawInfo(){const c=cur;if(!c){$('#info',el).innerHTML=card('摄像机信息','<div class="muted">请选择摄像机</div>');return}const s=c.site;const sig=SIGNALS.filter(x=>x.site===s).slice(0,4);
    $('#info',el).innerHTML=card('摄像机信息',`${kv1([['名称',esc(c.name)],['编码',`<span class="num">${c.code}</span>`],['所属场所',esc(s.name)],['区域',c.area],['所属系统',c.sys],['状态',c.online?tag('在线','good'):tag('离线','neutral')],['智能分析',c.ai],['关联部位',c.area==='储能舱区'?'储能舱 1#–5#':c.area==='主变区'?'1# 主变、2# 主变':'—']])}`)+
      `<div class="mt">${card('最近关联事件与信号',sig.length?sig.map(x=>`<div style="padding:7px 0;border-bottom:1px solid var(--line);font-size:14px"><div>${tag(x.kind,'warn')} ${esc(x.txt)}</div><div class="muted" style="font-size:13px">${fmtDT(x.time)} · ${esc(x.sys)}</div></div>`).join(''):'<div class="muted">近 24 小时无关联事件</div>')}</div>`}
  $$('#lay button',el).forEach(b=>b.onclick=()=>{layout=+b.dataset.l;selW=Math.min(selW,layout-1);$$('#lay button',el).forEach(x=>x.classList.toggle('on',x===b));drawWall()});
  ['#q','#fs','#fo'].forEach(s=>$(s,el).addEventListener(s==='#q'?'input':'change',drawTree));
  $('#play',el).onclick=e=>{const d=$(`[data-w="${selW}"] canvas`,el);if(!d)return toast('当前窗口无画面');const p=e.currentTarget.textContent==='暂停';pauseVideo(d,p);e.currentTarget.textContent=p?'播放':'暂停'};
  $('#zoom',el).onclick=()=>{if(!win[selW])return toast('当前窗口无画面');const c=win[selW];layout=layout===1?4:1;if(layout===1)win=[c,...win.filter(x=>x!==c)];selW=0;$$('#lay button',el).forEach(x=>x.classList.toggle('on',+x.dataset.l===layout));drawWall()};
  $('#rec',el).onclick=()=>toast('打开事件发生前后 5 分钟录像（调用现有录像存储，演示）');
  $('#evtBtn',el).onclick=()=>{const E=SIGNALS.slice(0,12);openDrawer({title:'事件关联调阅',sub:'选择事件后自动定位关联摄像机',body:`<div id="et"></div>`});
    mountTable($('#et'),{rows:[{id:'E0',time:ago(24),site:EMG,sys:'储能消防',txt:'3# 舱 2 簇温度 68.4℃',st:'已关联事件'},...E],noPager:true,onRow:x=>{closeDrawer();evt=x;const cams=camerasOf(x.site);layout=4;win=Array(9).fill(null);cams.slice(0,4).forEach((c,i)=>win[i]=c);selW=0;cur=cams[0];
      $$('#lay button',el).forEach(b=>b.classList.toggle('on',+b.dataset.l===4));$('#evtBar',el).innerHTML=`<div class="warn-box" style="margin-bottom:12px">事件调阅：${fmtDT(x.time)} · ${esc(x.site.name)} · ${esc(x.sys)} · ${esc(x.txt)}　已推荐 ${Math.min(4,cams.length)} 路关联摄像机 <a style="cursor:pointer" id="evx">清除</a></div>`;
      $('#evx',el).onclick=()=>{$('#evtBar',el).innerHTML=''};drawWall();drawInfo()},cols:[{t:'时间',r:x=>fmtT(x.time)},{t:'场所',r:x=>esc(x.site.name)},{t:'系统',k:'sys'},{t:'信号',k:'txt'}]})};
  const cams=camerasOf(EMG);[1,0,2,3].forEach((k,i)=>win[i]=cams[k]);cur=cams[1];
  if(state.role==='field'||state.role==='base'){}else{win[3]=camerasOf(SITES.find(s=>s.ci!==KM))[0]}
  drawTree();drawWall();drawInfo();ctx.onLeave(stopAll)}

/* ================= 一张图实时监控 ================= */
function gis(el,ctx){let sel=null,lay='site';
  el.innerHTML=head('一张图实时监控','GIS 场景展示重点场所、建筑、区域和设备点位，叠加在线、故障、屏蔽、告警状态，支持从组织到场所、从场所到设备的空间穿透')+
    `<div class="grid" style="grid-template-columns:minmax(0,1fr) 360px;align-items:start"><div class="card"><div class="hd"><h2>安消设备分布</h2><div class="ex"><div class="seg" id="ly"><button data-l="site" class="on">场所状态</button><button data-l="alarm">仅看异常</button></div></div></div><div class="bd" style="padding:8px"><div id="map"></div>
    <div class="legend" style="margin-top:8px">${Object.entries(STC).map(([k,c])=>`<span><i style="background:${c};border-radius:50%"></i>${k}</span>`).join('')}</div></div></div><div id="side"></div></div>`;
  let sc={city:null,county:null};
  const g=mountGis($('#map',el),{height:640,points:s2=>SITES.filter(s=>(s2.city==null||s.ci===s2.city)&&(s2.county==null||s.ki===s2.county)&&(lay==='site'||siteState(s)!=='在线')).map(s=>{const st=siteState(s);return{x:s.x,y:s.y,c:STC[st],r:sel===s?8:st==='在线'?4.5:6,pulse:st==='告警',label:s.name,always:sel===s,s,
    tip:`<div class="h">${esc(s.name)}</div><div>${esc(s.type)} · ${st}</div><div style="color:#a7b8d2">点击查看场所设备</div>`}}),onPoint:p=>{sel=p.s;g.set({city:p.s.ci,county:p.s.ki});side()},onScope:s2=>{sc=s2;if(sel&&(s2.county!==sel.ki))sel=null;side()}});
  $$('#ly button',el).forEach(b=>b.onclick=()=>{lay=b.dataset.l;$$('#ly button',el).forEach(x=>x.classList.toggle('on',x===b));g.redraw()});
  function side(){const S=SITES.filter(s=>(sc.city==null||s.ci===sc.city)&&(sc.county==null||s.ki===sc.county));const d=devSum(sel?[sel]:S);
    const head2=sel?`${esc(sel.name)}`:sc.county!=null?COUNTIES[sc.county].name:sc.city!=null?CITIES[sc.city].name:'全省';
    $('#side',el).innerHTML=card(head2+' · 设备状态',`<div class="grid g2" style="gap:8px">${[['在线',d.on],['告警',d.alarm],['故障',d.fault],['屏蔽',d.shield],['离线',d.off],['合计',d.tot]].map(([k,v])=>`<div class="mini-stat"><span class="v num" style="color:${STC[k]||'#e8f0fb'}">${fmtN(v)}</span><span class="l">${k}</span></div>`).join('')}</div>`)+
      (sel?`<div class="mt">${card('分系统设备',Object.entries(sel.dev).map(([k,x])=>`<div style="display:grid;grid-template-columns:72px 1fr 44px;gap:8px;align-items:center;margin-bottom:9px;font-size:14px"><span class="sub">${k}</span>${stackBar([{n:'在线',v:x.on,c:STC['在线']},{n:'告警',v:x.alarm,c:STC['告警']},{n:'故障',v:x.fault,c:STC['故障']},{n:'屏蔽',v:x.shield,c:STC['屏蔽']},{n:'离线',v:x.off,c:STC['离线']}],x.tot)}<span class="num" style="text-align:right">${x.tot}</span></div>`).join('')+
        `<div class="row mt"><button class="btn sm pri" id="gv">查看实时画面</button><button class="btn sm" id="gd">设备与监测点</button></div>`)}</div>`:
       `<div class="mt">${card('异常场所',S.filter(s=>siteState(s)!=='在线').sort((a,b)=>'告警故障屏蔽离线'.indexOf(siteState(a))-'告警故障屏蔽离线'.indexOf(siteState(b))).slice(0,9).map(s=>`<div class="row" style="padding:7px 0;border-bottom:1px solid var(--line);cursor:pointer" data-s="${s.id}">${tag(siteState(s),stTone[siteState(s)])}<span class="sp">${esc(s.name)}</span><span class="muted" style="font-size:13px">${CITIES[s.ci].name}</span></div>`).join(''))}</div>`);
    $$('[data-s]',el).forEach(d2=>d2.onclick=()=>{sel=SITES[+d2.dataset.s];g.set({city:sel.ci,county:sel.ki});side()});
    if($('#gv',el))$('#gv',el).onclick=()=>ctx.go('monitor/video');
    if($('#gd',el))$('#gd',el).onclick=()=>{const r=mulberry32(sel.id+3);openDrawer({title:esc(sel.name)+' · 设备与监测点',body:`<div id="dt"></div>`});
      mountTable($('#dt'),{pageSize:12,rows:Object.entries(sel.dev).flatMap(([k,x])=>[...Array(Math.min(6,x.tot))].map((_,i)=>({k,no:`${k.slice(0,2)}-${pad(i+1)}`,st:i<x.alarm?'告警':i<x.alarm+x.fault?'故障':i<x.alarm+x.fault+x.off?'离线':'在线',v:k==='消防水'?(r()*.5+.1).toFixed(2)+' MPa':k==='电气火灾'?Math.round(r()*300)+' mA':'—'}))),
        cols:[{t:'系统',k:'k'},{t:'设备 / 监测点',r:x=>`<span class="num">${x.no}</span>`},{t:'实时值',k:'v'},{t:'状态',r:x=>tag(x.st,stTone[x.st])},{t:'历史记录',r:()=>'<a>查看</a>'}]})}}
  side()}

/* ================= 消防主机信号监测 ================= */
function fire(el,ctx){const H=fireHosts();const T5=['火警','故障','动作','反馈','屏蔽'];let tb='';
  const recs=[...Array(70)].map((_,i)=>{const h=H[i%H.length];const k=['火警','故障','故障','动作','反馈','屏蔽','反馈','故障'][i%8];const lp=1+i%h.loops;
    return{h,k,t:ago(i*9+(i%5)),pt:`${lp}-${pad(1+(i*7)%60)}`,dev:k==='火警'?'感烟探测器':k==='动作'?'声光报警器':k==='反馈'?'排烟阀':k==='屏蔽'?'手动报警按钮':pick2(['感温探测器','输入模块','回路板']),st:k==='火警'?(i<3?'待核实':'已转交预警'):k==='故障'?'未恢复':'已记录'}});
  el.innerHTML=head('消防主机信号监测','接入并解析火灾报警主机的火警、故障、动作、反馈、屏蔽信号；监控中心只读，复位、消音等控制在管控运维执行')+
    kpis([{l:'接入主机',v:H.length,u:'台',s:`在线 ${H.filter(h=>h.online).length}`},{l:'火警',v:H.reduce((t,h)=>t+h.fire,0),u:'条',tone:'crit'},{l:'故障',v:H.reduce((t,h)=>t+h.fault,0),u:'条',tone:'warn'},{l:'动作',v:H.reduce((t,h)=>t+h.act,0),u:'条',tone:'info'},{l:'反馈',v:H.reduce((t,h)=>t+h.fb,0),u:'条'},{l:'屏蔽点位',v:H.reduce((t,h)=>t+h.shield,0),u:'个'}])+
    `<div class="grid mt" style="grid-template-columns:minmax(0,1fr) 340px;align-items:start"><div><div id="tb"></div><div id="tbl"></div></div><div id="hosts"></div></div>`;
  const drawTb=()=>{$('#tb',el).innerHTML=tabs([['','全部信号',recs.length],...T5.map(k=>[k,k,recs.filter(r=>r.k===k).length])],tb);$$('#tb [data-tab]',el).forEach(b=>b.onclick=()=>{tb=b.dataset.tab;drawTb();T.set(recs.filter(r=>!tb||r.k===tb))})};
  const T=mountTable($('#tbl',el),{rows:recs,pageSize:12,onRow:r=>raw(r),cols:[{t:'时间',r:r=>fmtT(r.t)},{t:'信号',r:r=>tag(r.k,{火警:'crit',故障:'warn',动作:'info',反馈:'cyan',屏蔽:'neutral'}[r.k])},{t:'场所',r:r=>esc(r.h.s.name)},{t:'回路-点位',r:r=>`<span class="num">${r.pt}</span>`},{t:'设备类型',k:'dev'},{t:'状态',r:r=>tag(r.st,r.st==='待核实'?'warn':r.st==='未恢复'?'serious':'neutral')},
    {t:'操作',r:r=>`<button class="btn sm" data-v>画面</button> ${r.k==='火警'||r.k==='故障'?'<button class="btn sm pri" data-tf>转交</button>':''}`}],after:b=>{$$('[data-v]',b).forEach(x=>x.onclick=()=>ctx.go('monitor/video'));$$('[data-tf]',b).forEach(x=>x.onclick=e=>{const tr=x.closest('tr');const r=recs[+tr.dataset.i];transfer(`${r.h.s.name} · ${r.k} · 回路点位 ${r.pt} ${r.dev}`)})}});
  drawTb();
  $('#hosts',el).innerHTML=card('主机列表',H.slice(0,12).map(h=>`<div style="padding:8px 0;border-bottom:1px solid var(--line);font-size:14px"><div class="row"><span class="dot" style="background:${h.online?'#16b34a':'#4a5670'}"></span><span class="sp">${esc(h.s.name)}</span>${h.fire?tag('火警','crit'):h.fault?tag('故障 '+h.fault,'warn'):tag('正常','good')}</div>
    <div class="muted" style="font-size:13px;margin-top:2px">${h.model} · ${h.loops} 回路 · ${h.pts} 点位</div></div>`).join(''),`共 ${H.length} 台`);
  function raw(r){openDrawer({title:`${r.k}信号 · ${esc(r.h.s.name)}`,tags:tag(r.k,'crit'),sub:fmtDT(r.t),body:`<div class="sec"><h4>解析结果</h4>${kv([['主机',esc(r.h.host)],['型号',r.h.model],['回路-点位',r.pt],['设备类型',r.dev],['信号类型',r.k],['状态',r.st]])}</div>
    <div class="sec"><h4>原始报文</h4><pre class="note-box num" style="white-space:pre-wrap;font-family:monospace;font-size:13px">${['FA','5A','01',pad(r.pt.length),'0'+r.pt.replace('-',''),r.k==='火警'?'A1':'B2','00','3F','D2'].join(' ')}
时间戳 ${r.t.toISOString()}  协议 GB/T 26875.3</pre></div>
    <div class="sec"><h4>关联对象</h4>${kv([['关联摄像机',esc(camerasOf(r.h.s)[0].name)],['联动预案','火警安消联动'],['所在区域',r.pt.startsWith('1')?'主控楼 2 层':'配电室']])}</div>`,
    foot:`<button class="btn" id="rv">调阅关联画面</button><button class="btn pri" id="rt">转交预警</button>`});$('#rv').onclick=()=>ctx.go('monitor/video');$('#rt').onclick=()=>transfer(`${r.h.s.name} · ${r.k} · ${r.pt}`)}}
const pick2=a=>a[Math.floor(Math.random()*a.length)];
const hours=()=>[...Array(24)].map((_,i)=>pad((NOW.getHours()+1+i)%24)+':00');

/* ================= 消防水系统 ================= */
function water(el,ctx){const W=waterSys();
  el.innerHTML=head('消防水系统监测','监测蓄水池与水箱液位、管网不利点水压、水泵运行状态，异常提示')+
    kpis([{l:'接入消防水池',v:W.length,u:'座'},{l:'液位偏低',v:W.filter(w=>w.lvPct<50).length,u:'座',tone:'warn',s:'低于设计值 50%'},{l:'管网压力偏低',v:W.filter(w=>w.pr<w.prMin).length,u:'处',tone:'crit',s:'不利点 ≤ 0.15 MPa'},{l:'水泵故障',v:W.filter(w=>w.pumps[0]==='故障').length,u:'台',tone:'crit'},{l:'高位水箱平均液位',v:Math.round(W.reduce((t,w)=>t+w.tank,0)/W.length),u:'%',tone:'good'}])+`<div class="mt" id="tbl"></div>`;
  mountTable($('#tbl',el),{rows:W.sort((a,b)=>a.lvPct-b.lvPct),pageSize:12,onRow:w=>trend(w),cols:[{t:'场所',r:w=>esc(w.s.name)},{t:'消防水池',r:w=>esc(w.pool)},{t:'液位',w:220,r:w=>`<div class="prog"><div class="b"><i style="width:${w.lvPct}%;background:${w.lvPct<50?'#fbb315':'linear-gradient(90deg,#1c66c9,#36c5ff)'}"></i></div><span class="num" style="width:90px;font-size:13px">${w.lv} m · ${w.lvPct}%</span></div>`},
    {t:'高位水箱',r:w=>`<span class="num">${w.tank}%</span>`},{t:'不利点水压',r:w=>`<span class="num" style="color:${w.pr<w.prMin?'#ff8f92':'inherit'}">${w.pr} MPa</span>`},{t:'1# 主泵',r:w=>tag(w.pumps[0],w.pumps[0]==='故障'?'crit':'good')},{t:'2# 备泵',r:w=>tag(w.pumps[1],w.pumps[1]==='手动'?'warn':'good')},{t:'稳压泵',r:w=>tag(w.pumps[2],w.pumps[2]==='停机'?'warn':'good')},
    {t:'状态',r:w=>w.lvPct<50||w.pr<w.prMin||w.pumps[0]==='故障'?tag('异常','crit'):tag('正常','good')}]});
  function trend(w){const r=mulberry32(w.s.id);const lv=[...Array(24)].map((_,i)=>+(w.lv+(r()-.5)*.3+(i<12?.3:0)).toFixed(2)),pr=[...Array(24)].map(()=>+(w.pr+(r()-.5)*.05).toFixed(2));
    openDrawer({title:esc(w.pool)+' · 24 小时趋势',sub:esc(w.s.name),width:700,body:`<div class="sec"><h4>水池液位（m）</h4><div id="c1"></div></div><div class="sec"><h4>不利点水压（MPa）</h4><div id="c2"></div></div>
      <div class="sec"><h4>水泵运行</h4>${kv([['1# 主泵',w.pumps[0]],['2# 备泵',w.pumps[1]],['稳压泵',w.pumps[2]],['今日启泵',r()>.5?'0 次':'1 次（巡检测试）']])}</div>`,foot:`<button class="btn pri" id="tf">转交处置</button>`});
    lineChart($('#c1'),{x:hours(),series:[{name:'液位',color:'#36c5ff',values:lv}],unit:'m',area:true,h:180});lineChart($('#c2'),{x:hours(),series:[{name:'水压',color:'#e76624',values:pr}],unit:'MPa',h:180});$('#tf').onclick=()=>transfer(`${w.s.name} · ${w.pool} 液位 ${w.lv} m、水压 ${w.pr} MPa`)}}

/* ================= 电气火灾可燃气体 ================= */
function elec(el,ctx){const E=elecSys();let f={};
  el.innerHTML=head('电气火灾可燃气体监测','监测电气线路剩余电流、温度和可燃气体浓度，超阈值提示（剩余电流 300 mA · 线缆温度 70℃ · 可燃气体 20 %LEL）')+
    kpis([{l:'监测回路',v:E.length,u:'路'},{l:'超限',v:E.filter(e=>e.st==='超限').length,u:'路',tone:'crit'},{l:'预警',v:E.filter(e=>e.st==='预警').length,u:'路',tone:'warn'},{l:'正常',v:E.filter(e=>e.st==='正常').length,u:'路',tone:'good'}])+
    `<div class="mt"></div>${filterBar([{k:'q',type:'text',ph:'场所、回路'},{k:'s',l:'状态',opts:['超限','预警','正常']}])}<div id="tbl"></div>`;
  const c=(v,a,b)=>`<span class="num" style="color:${v>=b?'#ff8f92':v>=a?'#fcc95c':'inherit'}">${v}</span>`;
  const T=mountTable($('#tbl',el),{rows:E,pageSize:12,onRow:e=>{const r=mulberry32(e.ma);openDrawer({title:esc(e.circuit),sub:esc(e.s.name),width:700,body:`<div class="sec"><h4>剩余电流（mA）</h4><div id="c1"></div></div><div class="sec"><h4>线缆温度（℃）</h4><div id="c2"></div></div>`,foot:'<button class="btn pri" id="tf">转交处置</button>'});
      lineChart($('#c1'),{x:hours(),series:[{name:'剩余电流',color:'#e76624',values:[...Array(24)].map((_,i)=>Math.round(e.ma*(.6+i/60)+(r()-.5)*40))}],unit:'mA',h:180});lineChart($('#c2'),{x:hours(),series:[{name:'温度',color:'#36c5ff',values:[...Array(24)].map((_,i)=>Math.round(e.t*(.8+i/120)+(r()-.5)*4))}],unit:'℃',h:180});$('#tf').onclick=()=>transfer(`${e.s.name} · ${e.circuit}`)},
    cols:[{t:'场所',r:e=>esc(e.s.name)},{t:'监测回路',k:'circuit'},{t:'剩余电流（mA）',align:'r',r:e=>c(e.ma,220,300)},{t:'温度（℃）',align:'r',r:e=>c(e.t,60,70)},{t:'可燃气体（%LEL）',align:'r',r:e=>c(e.gas,12,20)},{t:'状态',r:e=>tag(e.st,stTone[e.st])}]});
  bindFilters(el,v=>{f=v;T.set(E.filter(e=>(!f.s||e.st===f.s)&&(!f.q||(e.s.name+e.circuit).includes(f.q))).sort((a,b)=>'超限预警正常'.indexOf(a.st)-'超限预警正常'.indexOf(b.st)))})}

/* ================= 周界围栏 ================= */
function perim(el,ctx){const P=perimeter();const sites=[...new Set(P.map(p=>p.s))];let cur=sites.find(s=>P.some(p=>p.s===s&&p.st!=='正常'))||sites[0];
  el.innerHTML=head('周界围栏状态监测','呈现各防区围栏电压、短路断线和在线状态')+kpis([{l:'防区总数',v:P.length,u:'个'},{l:'布防中',v:P.filter(p=>p.armed).length,u:'个',tone:'good'},{l:'告警',v:P.filter(p=>p.st==='告警').length,u:'个',tone:'crit'},{l:'断线',v:P.filter(p=>p.st==='断线').length,u:'个',tone:'crit'},{l:'短路',v:P.filter(p=>p.st==='短路').length,u:'个',tone:'warn'},{l:'离线',v:P.filter(p=>p.st==='离线').length,u:'个'}])+
    `<div class="grid mt" style="grid-template-columns:300px minmax(0,1fr);align-items:start"><div id="sl"></div><div id="det"></div></div>`;
  const zc={正常:'#16b34a',告警:'#e5484d',断线:'#e5484d',短路:'#f18a59',离线:'#4a5670'};
  function draw(){$('#sl',el).innerHTML=card('场所',sites.map(s=>{const z=P.filter(p=>p.s===s);const bad=z.filter(p=>p.st!=='正常').length;return`<div class="row" style="padding:8px 6px;border-radius:4px;cursor:pointer;${s===cur?'background:rgba(47,140,255,.2)':''}" data-s="${s.id}"><span class="sp">${esc(s.name)}</span>${bad?tag('异常 '+bad,'crit'):`<span class="muted" style="font-size:13px">${z.length} 防区</span>`}</div>`}).join(''));
    $$('[data-s]',el).forEach(d=>d.onclick=()=>{cur=SITES[+d.dataset.s];draw()});const Z=P.filter(p=>p.s===cur);
    const n=Z.length,per=2*(560+300);let acc=0;const seg=Z.map((z,i)=>{const L=per/n;const a=acc;acc+=L;return{z,a,L}});const pt=d=>d<560?[60+d,40]:d<860?[620,40+d-560]:d<1420?[620-(d-860),340]:[60,340-(d-1420)];
    const path=(a,L)=>{const pts=[];for(let d=a;d<=a+L;d+=10)pts.push(pt(Math.min(d,a+L)));return'M'+pts.map(p=>p.join(',')).join('L')};
    $('#det',el).innerHTML=card(esc(cur.name)+' · 防区分布',`<svg viewBox="0 0 680 380" style="width:100%;max-height:380px"><rect x="60" y="40" width="560" height="300" fill="#0a172a" stroke="#1b3253"/><text x="340" y="196" text-anchor="middle" fill="#5c7090" font-size="16">${esc(cur.name)}</text>
      ${seg.map(({z,a,L})=>{const m=pt(a+L/2);return`<path d="${path(a,L)}" stroke="${zc[z.st]}" stroke-width="8" fill="none" stroke-linecap="round" data-tip="${z.zone}|${z.st} · ${z.kv} kV|${z.armed?'布防':'撤防'} · ${z.len} m"/><text x="${m[0]+(m[0]<=60?-26:m[0]>=620?26:0)}" y="${m[1]+(m[1]<=40?-12:m[1]>=340?22:4)}" text-anchor="middle" font-size="13" fill="#a7b8d2">${z.zone.replace('防区 ','')}</text>`}).join('')}</svg>
      <div class="legend">${Object.entries(zc).map(([k,c])=>`<span><i style="background:${c}"></i>${k}</span>`).join('')}</div>`)+`<div class="mt" id="zt"></div>`;
    mountTable($('#zt',el),{rows:Z,noPager:true,cols:[{t:'防区',k:'zone'},{t:'长度',r:z=>z.len+' m'},{t:'围栏电压',r:z=>`<span class="num">${z.kv} kV</span>`},{t:'布撤防',r:z=>z.armed?tag('布防','good'):tag('撤防','neutral')},{t:'状态',r:z=>tag(z.st,stTone[z.st]||'crit')},{t:'操作',r:z=>z.st!=='正常'?'<button class="btn sm pri" data-tf>转交</button>':'<span class="muted">—</span>'}],
      after:b=>$$('[data-tf]',b).forEach(x=>x.onclick=()=>transfer(`${cur.name} · 周界异常`))})}
  draw()}

/* ================= 人车物通行 ================= */
function access(el,ctx){let f={};
  el.innerHTML=head('人车物通行监测','呈现道闸、人脸识别、车辆通行的实时状态和通行情况')+kpis([{l:'今日人员通行',v:ACCESS.filter(a=>a.kind==='人员').length*14,u:'人次'},{l:'今日车辆通行',v:ACCESS.filter(a=>a.kind==='车辆').length*9,u:'车次'},{l:'陌生人员',v:ACCESS.filter(a=>a.res==='陌生人员').length,u:'次',tone:'crit'},{l:'超时滞留',v:ACCESS.filter(a=>a.res==='超时滞留').length,u:'次',tone:'warn'},{l:'通行拒绝',v:ACCESS.filter(a=>a.res==='拒绝').length,u:'次',tone:'warn'},{l:'出入口设备在线',v:'98.2',u:'%',tone:'good'}])+
    `<div class="grid mt" style="grid-template-columns:minmax(0,1fr) 340px;align-items:start"><div>${filterBar([{k:'q',type:'text',ph:'人员、车牌、场所'},{k:'k',l:'类型',opts:['人员','车辆']},{k:'r',l:'结果',opts:['通过','拒绝','陌生人员','超时滞留']}])}<div id="tbl"></div></div><div id="gates"></div></div>`;
  const T=mountTable($('#tbl',el),{rows:ACCESS,pageSize:12,cols:[{t:'时间',r:a=>fmtT(a.time)},{t:'场所',r:a=>esc(a.s.name)},{t:'出入口',k:'gate'},{t:'类型',k:'kind'},{t:'人员 / 车牌',r:a=>`<span class="num">${esc(a.who)}</span>`},{t:'方向',k:'dir'},{t:'方式',k:'way'},{t:'结果',r:a=>tag(a.res,a.res==='通过'?'good':a.res==='拒绝'?'warn':'crit')},{t:'',r:a=>a.res!=='通过'?'<button class="btn sm" data-v>抓拍</button>':''}],
    after:b=>$$('[data-v]',b).forEach(x=>x.onclick=()=>toast('打开通行抓拍与关联视频（演示）'))});
  bindFilters(el,v=>{f=v;T.set(ACCESS.filter(a=>(!f.k||a.kind===f.k)&&(!f.r||a.res===f.r)&&(!f.q||(a.who+a.s.name).includes(f.q))))});
  const gs=[...new Set(ACCESS.map(a=>a.s))].slice(0,6);
  $('#gates',el).innerHTML=card('出入口设备状态',gs.map((s,i)=>`<div style="padding:8px 0;border-bottom:1px solid var(--line)"><div style="font-size:14px">${esc(s.name)}</div><div class="row" style="flex-wrap:wrap;margin-top:6px">${['大门道闸','人脸机 1','人脸机 2','车牌识别'].map((g,k)=>tag(g,(i+k)%7===3?'neutral':'good')).join('')}</div></div>`).join(''))}

/* ================= 重点防火部位 ================= */
function key(el,ctx){const K=keyPoints();let cur=K.find(k=>k.st==='告警')||K[0];
  el.innerHTML=head('重点防火部位监测','对重点防火部位的烟火、温度、烟雾开展多维实时监测，视频与传感数据联屏')+kpis([{l:'重点部位',v:K.length,u:'处'},{l:'告警',v:K.filter(k=>k.st==='告警').length,u:'处',tone:'crit'},{l:'关注',v:K.filter(k=>k.st==='关注').length,u:'处',tone:'warn'},{l:'AI 烟火识别',v:K.filter(k=>k.fire).length,u:'次',tone:'crit',s:'今日'}])+
    `<div class="grid mt" style="grid-template-columns:340px minmax(0,1fr);align-items:start"><div id="kl"></div><div id="kd"></div></div>`;
  function draw(){$('#kl',el).innerHTML=card('部位列表',`<div style="max-height:640px;overflow:auto">${K.map((k,i)=>`<div class="row" style="padding:8px 6px;border-radius:4px;cursor:pointer;${k===cur?'background:rgba(47,140,255,.2)':''}" data-k="${i}"><div class="sp"><div>${esc(k.name)}</div><div class="muted" style="font-size:13px">${esc(k.s.name)}</div></div>${tag(k.st,stTone[k.st])}</div>`).join('')}</div>`);
    $$('[data-k]',el).forEach(d=>d.onclick=()=>{cur=K[+d.dataset.k];draw()});const k=cur;const r=mulberry32(k.t*7);
    $('#kd',el).innerHTML=card(`${esc(k.s.name)} · ${esc(k.name)} · 视频与传感联屏`,`<div class="grid g2"><div class="video" style="height:300px"><canvas></canvas><span class="osd">${esc(k.cam)}</span><span class="osd3">AI 烟火识别 · ${k.fire?'<b style="color:#ff6b6b">疑似烟火</b>':'正常'}</span></div>
      <div><div class="grid g3" style="gap:8px">${[['温度',k.t+' ℃',k.t>55?'#ff8f92':k.t>48?'#fcc95c':'#e8f0fb'],['烟雾浓度',k.smoke+' dB/m',k.smoke>.09?'#ff8f92':'#e8f0fb'],['烟火识别',k.fire?'疑似':'无',k.fire?'#ff8f92':'#5fd88a']].map(([l,v,c])=>`<div class="mini-stat"><span class="v num" style="color:${c};font-size:20px">${v}</span><span class="l">${l}</span></div>`).join('')}</div><div id="kc" class="mt"></div></div></div>
      <div class="row mt"><button class="btn sm" id="kv">放大画面</button><button class="btn sm pri" id="ktf">转交预警</button><span class="muted" style="font-size:13px">数据每 10 秒刷新 · 阈值：温度 55℃、烟雾 0.09 dB/m</span></div>`);
    stopAll();attachVideo($('#kd canvas',el),{seed:k.t*31,hot:k.st==='告警'});
    lineChart($('#kc',el),{x:[...Array(30)].map((_,i)=>`-${30-i}m`),series:[{name:'温度',color:'#e76624',values:[...Array(30)].map((_,i)=>+(k.t-8+i*.27+(r()-.5)*2).toFixed(1))}],unit:'℃',h:200});
    $('#kv',el).onclick=()=>ctx.go('monitor/video');$('#ktf',el).onclick=()=>transfer(`${k.s.name} · ${k.name} 温度 ${k.t}℃`)}
  draw();ctx.onLeave(stopAll)}

/* ================= 储能设施消防 ================= */
function ess(el,ctx){const E=essSites();let st=E.find(e=>e.s===EMG)||E[0],cab=st.cabins.find(c=>c.st==='告警')||st.cabins[0];
  const tc=t=>t>=60?'#c62828':t>=50?'#e5484d':t>=45?'#f18a59':t>=38?'#fbb315':t>=32?'#2f8cff':'#1c4f9c';
  el.innerHTML=head('储能设施消防监测','对储能电站按站级、舱级、簇级分层监测温度、烟雾和告警状态')+kpis([{l:'储能电站',v:E.length,u:'座'},{l:'储能舱',v:E.length*10,u:'个'},{l:'电池簇',v:E.length*120,u:'簇'},{l:'告警电站',v:E.filter(e=>e.st==='告警').length,u:'座',tone:'crit'},{l:'最高簇温',v:Math.max(...E.map(e=>e.max)).toFixed(1),u:'℃',tone:'crit'}])+
    `<div class="grid mt" style="grid-template-columns:300px minmax(0,1fr);align-items:start"><div id="sl"></div><div><div id="cv"></div><div class="mt" id="kv"></div></div></div>`;
  function draw(){$('#sl',el).innerHTML=card('站级',E.map((e,i)=>`<div class="row" style="padding:8px 6px;border-radius:4px;cursor:pointer;${e===st?'background:rgba(47,140,255,.2)':''}" data-e="${i}"><div class="sp"><div>${esc(e.s.name)}</div><div class="muted" style="font-size:13px">SOC ${e.soc}% · 最高 ${e.max.toFixed(1)}℃</div></div>${tag(e.st,stTone[e.st])}</div>`).join(''));
    $$('[data-e]',el).forEach(d=>d.onclick=()=>{st=E[+d.dataset.e];cab=st.cabins.find(c=>c.st!=='正常')||st.cabins[0];draw()});
    $('#cv',el).innerHTML=card(`${esc(st.s.name)} · 舱级`,`<div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px">${st.cabins.map((c,i)=>`<div data-c="${i}" style="cursor:pointer;border-radius:6px;padding:10px 12px;border:1px solid ${c===cab?'var(--cyan)':c.st==='告警'?'rgba(229,72,77,.7)':'var(--line)'};background:${c.st==='告警'?'rgba(229,72,77,.14)':'#0a172a'}">
      <div class="row"><b>${c.no}# 储能舱</b><span class="sp"></span>${c.st!=='正常'?tag(c.st,stTone[c.st]):''}</div><div class="num" style="font-size:22px;margin-top:4px;color:${tc(c.max)}">${c.max.toFixed(1)}℃</div><div class="muted" style="font-size:13px">最高簇温 · 烟雾 ${c.clusters.some(k=>k.smoke!=='正常')?'<span style="color:#ff8f92">报警</span>':'正常'}</div></div>`).join('')}</div>`,`SOC ${st.soc}% · 功率 ${st.power} MW`);
    $$('[data-c]',el).forEach(d=>d.onclick=()=>{cab=st.cabins[+d.dataset.c];draw()});
    $('#kv',el).innerHTML=card(`${cab.no}# 储能舱 · 簇级温度`,`<div style="display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:6px">${cab.clusters.map(k=>`<div data-tip="${k.no} 簇|温度 ${k.t}℃|烟雾 ${k.smoke}" style="height:86px;border-radius:5px;background:${tc(k.t)};display:flex;flex-direction:column;align-items:center;justify-content:center;${k.smoke!=='正常'?'outline:2px solid #fff;':''}">
      <span style="font-size:13px;opacity:.85">${k.no} 簇</span><b class="num" style="font-size:17px">${k.t}</b></div>`).join('')}</div>
      <div class="legend mt">${[['< 32℃','#1c4f9c'],['32–38','#2f8cff'],['38–45','#fbb315'],['45–50','#f18a59'],['50–60','#e5484d'],['≥ 60℃','#c62828']].map(([k,c])=>`<span><i style="background:${c}"></i>${k}</span>`).join('')}<span class="sp"></span>${cab.st==='告警'?'<button class="btn sm" id="ev">调阅舱内视频</button><button class="btn sm pri" id="et">转交预警</button>':''}</div>`);
    if($('#ev',el)){$('#ev',el).onclick=()=>ctx.go('monitor/video');$('#et',el).onclick=()=>transfer(`${st.s.name} · ${cab.no}# 舱 最高 ${cab.max}℃`)}}
  draw()}

export default{key:'monitor',label:'监控中心',note:'监控中心以实时画面和设备状态的只读监看为主，不执行设备控制，不替代预警处置和自动联动。',pages:[
  {k:'overview',l:'监控总览',render:overview},{k:'video',l:'全域视频汇聚监测',render:video},{k:'gis',l:'一张图实时监控',render:gis},{sep:true},
  {k:'fire',l:'消防主机信号监测',render:fire},{k:'water',l:'消防水系统监测',render:water},{k:'elec',l:'电气火灾可燃气体监测',render:elec},{k:'perim',l:'周界围栏状态监测',render:perim},
  {k:'access',l:'人车物通行监测',render:access},{k:'key',l:'重点防火部位监测',render:key},{k:'ess',l:'储能设施消防监测',render:ess}]};

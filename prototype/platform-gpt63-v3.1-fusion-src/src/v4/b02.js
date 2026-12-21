// S02 · 监控数据看板（全局筛选联动：组织 / 场所类型 / 时间 → 指标、GIS、告警、趋势、专业概况、设备状态、闭环进展）+ 告警记录
import {ic,LAYERS} from '../v5/mk.js';
import {$,$$,esc,tag,card,openDrawer,closeDrawer,mountTable,lineChart,toast,fmtT,fmtDT,kv} from '../ui.js';
import {SITES,CITIES,COUNTIES,NOW,camerasOf,RI} from '../store.js';
import {mountGis} from '../gis.js';
import {CASES,LV,LVT,remain} from '../cases.js';
import {stageTag} from '../v3/case.js';
import {upd} from '../v3/kit.js';
import {donut,hstack,PAL,trendTag} from './charts.js';

export const STYPE={'办公场所':['调度大楼','供电营业厅'],'生产场所':['换流站'],'变电站':['变电站'],'储能设施':['储能电站'],'其他重点场所':['物资仓库']};
const RISK=['','高风险','中风险','低风险','正常'],RC=['','#e5484d','#f18a59','#fbb315','#16b34a'];
const rk=s=>Math.min(4,Math.max(1,s.risk));
export const alv=e=>e.lv<=2?1:e.lv===3?2:3; // 告警等级：高 / 中 / 低
export const ALV=['','高','中','低'],ALVT=['','crit','warn','info'];
export const ast=e=>({待核实:'待核实',待研判:'处理中',处置中:'处理中',待复核:'已处置',已关闭:'已闭环'}[e.stage]);
const AST={待核实:'warn',处理中:'info',已处置:'cyan',已闭环:'good'};
const hash=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h};
const rr=(seed,i)=>{const x=Math.sin(seed*.0001+i*12.9898)*43758.5453;return x-Math.floor(x)};
export const F={city:'',county:'',type:'',range:'7',auto:true};
const dayN=()=>F.range==='1'?1:F.range==='30'?30:F.range==='c'?14:7;
const rangeL=()=>({1:'当日',7:'近 7 天',30:'近 30 天',c:'自定义（12-06 至 12-19）'}[F.range]);
export const inScope=s=>(F.city===''||s.ci==F.city)&&(F.county===''||s.ki==F.county)&&(!F.type||STYPE[F.type].includes(s.type));
const sysOf=e=>e.sig[0]?.src||'消防主机';
const isSec=e=>/周界|门禁|视频|通行|安防/.test(sysOf(e)+e.cat);

function compute(){const S=SITES.filter(inScope);const seed=hash(JSON.stringify(F));const C=CASES.filter(e=>inScope(e.site));const n=dayN();
  const dev={tot:0,on:0,alarm:0,fault:0,shield:0,off:0};S.forEach(s=>Object.values(s.dev).forEach(d=>{for(const k in dev)dev[k]+=d[k]}));
  const days=[...Array(n)].map((_,i)=>{const d=new Date(NOW-(n-1-i)*864e5);return(d.getMonth()+1)+'/'+d.getDate()});
  const base=Math.max(1,S.length/12);const fire=days.map((_,i)=>Math.round(base*(9+rr(seed,i)*7)+(i===n-1?C.filter(e=>!isSec(e)).length:0)));const sec=days.map((_,i)=>Math.round(base*(6+rr(seed,i+40)*6)+(i===n-1?C.filter(isSec).length:0)));
  const tot=fire.reduce((a,b)=>a+b,0)+sec.reduce((a,b)=>a+b,0);const prev=Math.round(tot*(.85+rr(seed,99)*.3));
  const node={待核实:C.filter(e=>e.stage==='待核实').length,已派发:C.filter(e=>e.stage==='待研判'||(e.stage==='处置中'&&e.tasks.some(t=>t.st==='待接单'||t.st==='待分配'))).length,处理中:C.filter(e=>e.stage==='处置中'&&!e.tasks.some(t=>t.st==='待接单'||t.st==='待分配')).length,已整改:C.filter(e=>e.stage==='待复核').length,已闭环:C.filter(e=>e.stage==='已关闭').length};
  const hist=n>1?Math.round(base*n*6):0;node.已闭环+=hist;const should=Object.values(node).reduce((a,b)=>a+b,0);
  const cats=[['视频监控设备','视频'],['消防主机','火灾报警'],['消防水系统设备','消防水'],['可燃气体及电气火灾监测设备','电气火灾'],['周界防护设备','周界'],['门禁及通行设备','门禁'],['巡检机器人及其他物联感知设备','储能消防']].map(([n2,k],i)=>{
    let on=0,off=0,fault=0;S.forEach(s=>{const d=s.dev[k]||Object.values(s.dev)[i%Object.keys(s.dev).length];on+=d.on+d.shield;off+=d.off;fault+=d.fault+d.alarm});if(i===0){on*=3;off*=3}return{n:n2,k,vals:[on,off,fault],tot:on+off+fault}});
  const vidTot=cats[0].tot,vidOn=cats[0].vals[0];
  return{S,C,dev,days,fire,sec,tot,prev,node,should,hist,cats,vid:{tot:vidTot,on:vidOn,views:Math.round(base*n*42),bad:cats[0].vals[1]+cats[0].vals[2]},
    risk:[1,2,3,4].map(l=>S.filter(s=>rk(s)===l).length),hi:S.filter(s=>rk(s)===1).length,
    fireSig:{fire:C.filter(e=>/火警|烟/.test(e.title)).length+Math.round(base*n*1.2),fault:Math.round(base*n*3),sup:Math.round(base*n*1.6)},water:Math.round(base*n*1.4),elec:Math.round(base*n*1.1),
    perim:Math.round(base*n*2.2),pass:Math.round(base*n*620),abn:Math.round(base*n*3.1),keyN:Math.round(S.length*1.8),ess:S.filter(s=>s.type==='储能电站').length*4,major:Math.max(0,Math.round(S.length/40))+1,seed,delay:F.city===''||CITIES[F.city]?.name.includes('曲靖')}}

export function page(el,ctx){let D,topic='risk',layers={site:true,evt:true},sel=null,trendN=0,cmp={sec:true,fire:true},timer=null,gis=null;
  const cityOpts=()=>`<option value="">全部地市</option>`+CITIES.map((c,i)=>`<option value="${i}" ${String(F.city)===String(i)?'selected':''}>${esc(c.name)}</option>`).join('');
  const cntyOpts=()=>`<option value="">全部县区</option>`+(F.city===''?'':COUNTIES.filter(k=>k.city==F.city).map(k=>`<option value="${k.i}" ${String(F.county)===String(k.i)?'selected':''}>${esc(k.name)}</option>`).join(''));
  el.innerHTML=`<div class="fbar"><div class="fg"><label>组织范围</label><select disabled><option>云南电网公司（省公司）</option></select><select id="fc">${cityOpts()}</select><select id="fk">${cntyOpts()}</select></div>
    <div class="fg"><label>场所类型</label><select id="ft"><option value="">全部类型</option>${Object.keys(STYPE).map(k=>`<option ${F.type===k?'selected':''}>${k}</option>`).join('')}</select></div>
    <div class="fg"><label>时间范围</label><div class="seg" id="fr">${[['1','当日'],['7','近 7 天'],['30','近 30 天'],['c','自定义']].map(([k,l])=>`<button data-r="${k}" class="${F.range===k?'on':''}">${l}</button>`).join('')}</div></div>
    <span class="sp"></span><div class="fg upd"><span class="updl"><i></i>数据更新于 <b class="num" id="ut">${upd()}</b></span><button class="btn sm" id="rf">刷新</button><label class="chk"><input type="checkbox" id="au" ${F.auto?'checked':''}> 自动刷新（30 秒）</label></div></div>
    <div id="notice"></div><div class="kpi6" id="k6"></div>
    <div class="m2 mt"><div class="card gcard"><div class="hd"><h2>全域监测态势</h2><div class="ex"><div class="seg" id="tp"><button data-t="risk" class="on">风险分布</button><button data-t="type">场所分布</button></div></div></div>
        <div class="bd gbd"><div class="gtool"><div class="gsr"><input id="gq" placeholder="区域 / 场所搜索"><button class="btn sm" id="gqb">定位</button></div><label class="lyr"><input type="checkbox" data-ly="site" checked>监测场所</label><label class="lyr"><input type="checkbox" data-ly="evt" checked>异常事件</label><span class="sp"></span><button class="ibtn sm" id="zin" title="放大（逐级下钻）">＋</button><button class="ibtn sm" id="zout" title="缩小（返回上级）">－</button><button class="ibtn sm" id="loc" title="定位到筛选范围">◎</button></div>
          <div class="gwrap"><div id="map"></div><div class="gside" id="gside"></div><div class="gpop" id="gpop"></div></div><div class="legend" id="glg"></div></div></div>
      <div class="rcol"><div class="card"><div class="hd"><h2>实时告警播报</h2><div class="ex"><a class="link" data-go="alarms">查看更多 ›</a></div></div><div class="bd"><div class="ab" id="ab"></div></div></div>
        <div class="card mt"><div class="hd"><h2>告警趋势分析</h2><div class="ex"><label class="chk"><input type="checkbox" data-cp="fire" checked>消防</label><label class="chk"><input type="checkbox" data-cp="sec" checked>安防</label><div class="seg" id="tn"><button data-n="7">近 7 天</button><button data-n="30">近 30 天</button></div></div></div><div class="bd" style="padding:6px 14px 10px"><div id="tc"></div></div></div></div></div>
    <div class="biz4 mt" id="biz"></div>
    <div class="m2b mt"><div class="card"><div class="hd"><h2>设备在线状态分布</h2><div class="ex muted sm">点击设备类别查看明细</div></div><div class="bd pd" id="dv"></div></div>
      <div class="card"><div class="hd"><h2>异常处置闭环进展</h2><div class="ex muted sm" id="cl-s"></div></div><div class="bd pd" id="cl"></div></div></div>`;
  const draw=()=>{D=compute();$('#ut',el).textContent=upd();
    $('#notice',el).innerHTML=D.S.length===0?`<div class="warn-box">当前筛选范围内没有接入监测场所，各图表显示“无数据”，不以 0 代替。</div>`:D.delay?`<div class="nt"><i></i>曲靖 GW-11 感知网关数据延迟 64 秒，相关 12 个点位已标记为“数据过期”，统计中不计为在线。</div>`:'';
    const dn=D.should?((D.node.已闭环/D.should)*100).toFixed(1):'—';const ch=D.prev?Math.round((D.tot-D.prev)/D.prev*100):0;
    const K=[['接入监测场所数',D.S.length,'个','o04','site',`覆盖 ${new Set(D.S.map(s=>s.ki)).size} 个县区`,null],['在线设备总数',D.dev.on.toLocaleString(),'台','m02','dev',`在线率 ${(D.dev.on/Math.max(1,D.dev.tot)*100).toFixed(1)}%`,null],[`${F.range==='1'?'今日':rangeL()}告警总数`,D.tot.toLocaleString(),'条','alarms','bell',`较上期 ${trendTag(ch,true)}`,null],
      ['待核实异常',D.node.待核实,'个','seat','eye',`超时 ${D.C.filter(e=>e.stage==='待核实'&&e.flags.has('已超时')).length} 个`,'warn'],['高风险场所',D.hi,'个','o04','risk',`占比 ${D.S.length?(D.hi/D.S.length*100).toFixed(1):0}%`,'crit'],['闭环处置率',dn,'%','g08','ok',`${D.node.已闭环} / ${D.should}`,'good']];
    $('#k6',el).innerHTML=K.map(([l,v,u,go,ic,s,tn])=>`<div class="k6 ${tn||''}" data-go="${go}"><div class="k6-ic ic-${ic}"></div><div><div class="k6-l">${l}</div><div class="k6-v num">${D.S.length||l.includes('处置')?v:'无数据'}<small>${D.S.length?u:''}</small></div><div class="k6-s">${s}</div></div></div>`).join('');
    drawMap();drawAB();drawTrend();drawBiz();drawDev();drawClose();bind()};
  function bind(){$$('[data-go]',el).forEach(a=>a.onclick=()=>ctx.go(a.dataset.go))}
  /* ---------- GIS ---------- */
  const TC={变电站:'#2f8cff',储能电站:'#e5484d',换流站:'#8b7cf6',调度大楼:'#14b8a6',物资仓库:'#fbb315',供电营业厅:'#7d8aa3'};
  function drawMap(){const evS=new Set(D.C.filter(e=>e.stage!=='已关闭').map(e=>e.site));
    if(!gis)gis=mountGis($('#map',el),{height:452,city:F.city===''?null:+F.city,county:F.county===''?null:+F.county,points:sc=>{const S=D.S.filter(s=>(sc.city==null||s.ci===sc.city)&&(sc.county==null||s.ki===sc.county));
        return[...(layers.site?S.map(s=>({x:s.x,y:s.y,c:topic==='risk'?RC[rk(s)]:TC[s.type],r:sel===s?8:rk(s)===1?5.5:4,label:s.name,always:sel===s,s,tip:`<div class="h">${esc(s.name)}</div><div>${esc(s.type)} · ${RISK[rk(s)]}</div>`})):[]),
          ...(layers.evt?[...evS].filter(s=>S.includes(s)).map(s=>{const e=D.C.find(x=>x.site===s&&x.stage!=='已关闭');return{x:s.x+.05,y:s.y-.05,c:'#ff4d4f',r:4,pulse:true,s,e,tip:`<div class="h">${esc(e.title)}</div><div>${esc(s.name)} · ${stageTxt(e)}</div>`}}):[])]},
      onPoint:p=>{sel=p.s;gis.set({city:p.s.ci,county:p.s.ki});pop(p.s,p.e)},onScope:()=>{side()}});
    else gis.redraw();
    $('#glg',el).innerHTML=topic==='risk'?[1,2,3,4].map(l=>`<span><i style="background:${RC[l]};border-radius:50%"></i>${RISK[l]}</span>`).join('')+'<span><i style="background:#ff4d4f;border-radius:50%"></i>当前异常事件</span>':Object.entries(TC).map(([k,c])=>`<span><i style="background:${c};border-radius:50%"></i>${k}</span>`).join('');side()}
  const stageTxt=e=>ast(e);
  function side(){const sc=gis?gis.scope():{};const S=D.S.filter(s=>(sc.city==null||s.ci===sc.city)&&(sc.county==null||s.ki===sc.county));let on=0;S.forEach(s=>Object.values(s.dev).forEach(d=>on+=d.on));
    $('#gside',el).innerHTML=`<div class="gs-t">${sc.county!=null?esc(COUNTIES[sc.county].name):sc.city!=null?esc(CITIES[sc.city].name):'全省'}</div><div class="gs-k"><span>监测场所</span><b class="num">${S.length}</b></div><div class="gs-k"><span>在线设备</span><b class="num">${on.toLocaleString()}</b></div>
      ${[1,2,3,4].map(l=>{const n=S.filter(s=>rk(s)===l).length;return`<div class="gs-r"><i style="background:${RC[l]}"></i><span>${RISK[l]}</span><b class="num">${n}</b><em class="num">${S.length?(n/S.length*100).toFixed(0):0}%</em></div>`}).join('')}`}
  function pop(s,e){const E=D.C.filter(x=>x.site===s&&x.stage!=='已关闭');const d=Object.values(s.dev).reduce((a,x)=>({on:a.on+x.on,off:a.off+x.off,f:a.f+x.fault}),{on:0,off:0,f:0});
    $('#gpop',el).innerHTML=`<div class="gp"><div class="gp-h"><b>${esc(s.name)}</b><button class="x" id="gpx">×</button></div><div class="muted sm">${esc(s.type)} · ${esc(CITIES[s.ci].name)} ${esc(COUNTIES[s.ki].name)} · ${tag(RISK[rk(s)],['','crit','serious','warn','good'][rk(s)])}</div>
      <div class="gp-k"><div><b class="num">${d.on}</b><span>在线</span></div><div><b class="num">${d.off}</b><span>离线</span></div><div><b class="num">${d.f}</b><span>故障/告警</span></div><div><b class="num">${camerasOf(s).length}</b><span>摄像机</span></div></div>
      <div class="sub-h">实时告警（${E.length}）</div>${E.slice(0,3).map(x=>`<div class="gp-e" data-e="${x.id}">${tag(ALV[alv(x)],ALVT[alv(x)])}<span>${esc(x.title)}</span><em>${fmtT(x.t0).slice(6)}</em></div>`).join('')||'<div class="muted sm">无未结告警</div>'}
      <div class="row mt"><button class="btn sm pri" data-go="m02">专业监测</button><button class="btn sm" data-go="m01">调阅视频</button>${E.some(x=>x.stage==='待核实')?`<button class="btn sm" data-gs="${E.find(x=>x.stage==='待核实').id}">去监控席核实</button>`:''}</div></div>`;
    $('#gpx',el).onclick=()=>{$('#gpop',el).innerHTML='';sel=null;gis.redraw()};$$('#gpop [data-e]',el).forEach(a=>a.onclick=()=>ctx.go('case/'+a.dataset.e));const gs=$('#gpop [data-gs]',el);if(gs)gs.onclick=()=>ctx.go('seat/'+gs.dataset.gs);bind()}
  /* ---------- 实时告警播报 ---------- */
  const sysN=e=>/水池|水压|管网|稳压|喷淋|消火栓/.test(e.title)?'消防水系统':/可燃气体|LEL/.test(e.title)?'可燃气体监测':/烟火识别|视频/.test(e.title)?'视频监控':sysOf(e);
  const sysL=e=>{const t=sysN(e);return LAYERS.find(l=>/视频/.test(t)?l.k==='video':/周界/.test(t)?l.k==='perim':/水/.test(t)?l.k==='water':/储能/.test(t)?l.k==='ess':/电气|气体/.test(t)?l.k==='elec':/门禁|通行|道闸/.test(t)?l.k==='access':/部位/.test(t)?l.k==='key':l.k==='fire')||LAYERS[1]};
  function drawAB(){const L=[...D.C].sort((a,b)=>b.t0-a.t0).slice(0,16);
    $('#ab',el).innerHTML=L.length?`<div class="ab-in">${[...L,...L].map(e=>`<div class="ab-r lv${alv(e)}" data-e="${e.id}"><span class="ab-l ${ALVT[alv(e)]}">${ALV[alv(e)]}</span><div class="ab-m"><div><b>${esc(e.title)}</b></div><div class="ab-mk"><span class="mk5 mk-loc" title="地点">${ic('loc',12)}${esc(CITIES[e.site.ci].name)} · ${esc(COUNTIES[e.site.ki].name)}</span>${(()=>{const L=sysL(e);return`<span class="mk5 mk-sys" style="color:${L.c}" title="专业分系统">${ic(L.k,12)}${esc(sysN(e))}</span>`})()}<span class="mk5 mk-site" title="场所">${ic('site',12)}${esc(e.site.name)}</span></div></div><div class="ab-r2"><span class="num">${fmtT(e.t0).slice(6)}</span>${tag(ast(e),AST[ast(e)])}</div></div>`).join('')}</div>`:'<div class="empty">当前范围无告警</div>';
    const inr=$('.ab-in',el);if(inr&&L.length>5){inr.style.animationDuration=L.length*3+'s';inr.classList.add('scroll')}
    $$('#ab [data-e]',el).forEach(r=>r.onclick=()=>alarmDrawer(r.dataset.e))}
  function alarmDrawer(id){const e=CASES.find(x=>x.id===id);openDrawer({title:e.title,tags:tag(ALV[alv(e)]+'风险',ALVT[alv(e)])+' '+tag(ast(e),AST[ast(e)]),sub:`${e.id} · ${e.site.name}`,width:560,body:`${kv([['告警来源',esc(sysOf(e))],['发生对象',esc(e.obj)],['位置',`${esc(CITIES[e.site.ci].name)} ${esc(COUNTIES[e.site.ki].name)} ${esc(e.site.name)} ${esc(e.area)}`],['发生时间',fmtDT(e.t0)],['信号数',`${e.sig.length} 条（同一事件去重统计）`],['事件阶段',stageTag(e)]])}`,
    foot:`<button class="btn" data-close>关闭</button><button class="btn" id="ad1">专业监测</button>${e.stage==='待核实'?'<button class="btn pri" id="ad2">去监控席核实</button>':'<button class="btn pri" id="ad3">事件详情</button>'}`});
    $('#ad1').onclick=()=>{closeDrawer();ctx.go(/周界/.test(sysOf(e))?'m06':/水/.test(sysOf(e))?'m04':/储能/.test(sysOf(e))?'m09':'m03')};const a2=$('#ad2');if(a2)a2.onclick=()=>{closeDrawer();ctx.go('seat/'+e.id)};const a3=$('#ad3');if(a3)a3.onclick=()=>{closeDrawer();ctx.go('case/'+e.id)}}
  /* ---------- 趋势 ---------- */
  function drawTrend(){const n=trendN||Math.max(7,dayN());$$('#tn button',el).forEach(b=>b.classList.toggle('on',+b.dataset.n===(n>=30?30:7)));const N=n>=30?30:7;const seed=D.seed;const base=Math.max(1,D.S.length/12);
    const x=[...Array(N)].map((_,i)=>{const d=new Date(NOW-(N-1-i)*864e5);return(d.getMonth()+1)+'/'+d.getDate()});const f=x.map((_,i)=>Math.round(base*(9+rr(seed,i+N)*7))),s=x.map((_,i)=>Math.round(base*(6+rr(seed,i+N+40)*6)));
    const ser=[];if(cmp.fire)ser.push({name:'消防告警',color:PAL.r,values:f});if(cmp.sec)ser.push({name:'安防告警',color:PAL.b,values:s});if(!ser.length)ser.push({name:'合计',color:PAL.c,values:f.map((v,i)=>v+s[i])});
    lineChart($('#tc',el),{x,series:ser,h:190,unit:'条',dots:true})}
  /* ---------- 专业概况 ---------- */
  function drawBiz(){const v=D.vid;const B=[['视频监测概况','m01',`<div class="bz-d" id="vdn"></div><div class="bz-k"><div><span>今日视频调阅</span><b class="num">${v.views.toLocaleString()}</b><em>次</em></div><div><span>异常摄像机</span><b class="num c-warn">${v.bad}</b><em>台</em></div></div>`],
      ['消防监测概况','m03',`<div class="bz-g">${[['消防主机信号',`${D.fireSig.fire} / ${D.fireSig.fault} / ${D.fireSig.sup}`,'火警 / 故障 / 监管','m03'],['消防水系统告警',D.water,'水泵、水位、压力、阀门','m04'],['电气火灾 / 可燃气体告警',D.elec,'剩余电流、温度、浓度','m05']].map(([l,n,s,g])=>`<div class="bz-i" data-go="${g}"><span>${l}</span><b class="num">${n}</b><em>${s}</em></div>`).join('')}</div>`],
      ['周界与通行概况','m06',`<div class="bz-g">${[['周界入侵告警',D.perim,'围栏、周界防护','m06'],['通行事件',D.pass.toLocaleString(),'人员、车辆通行记录','m07'],['异常出入',D.abn,'未授权、尾随、超时段','m07']].map(([l,n,s,g])=>`<div class="bz-i" data-go="${g}"><span>${l}</span><b class="num">${n}</b><em>${s}</em></div>`).join('')}</div>`],
      ['重点场景概况','m08',`<div class="bz-g">${[['重点防火部位',D.keyN,'纳入重点监测','m08'],['储能消防监测对象',D.ess,'舱 / 簇级接入','m09'],['重大隐患（未整改）',D.major,'阻断性隐患','haz']].map(([l,n,s,g])=>`<div class="bz-i" data-go="${g}"><span>${l}</span><b class="num ${l.includes('隐患')?'c-crit':''}">${n}</b><em>${s}</em></div>`).join('')}</div>`]];
    $('#biz',el).innerHTML=B.map(([t,g,b])=>`<div class="card bz"><div class="hd"><h2>${t}</h2><div class="ex"><a class="link" data-go="${g}">进入 ›</a></div></div><div class="bd">${D.S.length?b:'<div class="empty">无数据</div>'}</div></div>`).join('');
    const vd=$('#vdn',el);if(vd)donut(vd,{items:[{n:'在线',v:v.on,c:PAL.b},{n:'离线 / 异常',v:v.tot-v.on,c:PAL.n}],size:112,th:13,center:{v:(v.on/Math.max(1,v.tot)*100).toFixed(1)+'%',l:'在线率'},onClick:()=>ctx.go('m01')})}
  /* ---------- 设备在线状态 ---------- */
  function drawDev(){hstack($('#dv',el),{rows:D.cats,lw:200,series:[{n:'在线',c:PAL.b},{n:'离线',c:'#5b6b84'},{n:'故障 / 异常',c:PAL.o}],right:r=>`<b class="num">${(r.vals[0]/Math.max(1,r.tot)*100).toFixed(1)}%</b><span class="muted sm"> ${r.vals[0]}/${r.tot}</span>`,
    onClick:r=>{const rows=[...Array(12)].map((_,i)=>{const s=D.S[(i*7)%Math.max(1,D.S.length)];return{s,code:'D-'+(530000+i*13),st:i%5===0?'离线':i%4===1?'故障':'在线',comm:i%5===0?'中断 12 分钟':'正常',rec:i%4===1?'通信超时 3 次':'—'}});
      openDrawer({title:`${r.n} · 设备明细`,sub:`总数 ${r.tot} · 在线 ${r.vals[0]} · 离线 ${r.vals[1]} · 故障/异常 ${r.vals[2]}（示例 12 条）`,width:760,body:'<div id="dvt"></div>'});
      mountTable($('#dvt'),{rows,noPager:true,cols:[{t:'设备编码',r:x=>`<span class="num">${x.code}</span>`},{t:'所属区域 / 位置',r:x=>x.s?esc(x.s.name):'—'},{t:'状态',r:x=>tag(x.st,x.st==='在线'?'good':x.st==='离线'?'neutral':'serious')},{t:'通信状态',k:'comm'},{t:'异常记录',k:'rec'}]})}})}
  /* ---------- 闭环进展 ---------- */
  function drawClose(){const N=['待核实','已派发','处理中','已整改','已闭环'];const T={待核实:'warn',已派发:'info',处理中:'cyan',已整改:'serious',已闭环:'good'};
    $('#cl-s',el).textContent=`统计周期：${rangeL()}`;
    $('#cl',el).innerHTML=`<div class="clz"><div class="cfl">${N.map((k,i)=>`<div class="cn2 t-${T[k]}" data-n="${k}"><span>${k}</span><b class="num">${D.node[k]}</b><em>${['尚未完成现场核实','已确认，任务派发中','责任人处置 / 整改中','已整改，待复核','复核确认，形成闭环'][i]}</em></div>`).join('<i class="car2">›</i>')}</div><div id="cdn"></div></div>`;
    donut($('#cdn',el),{items:[{n:'已闭环',v:D.node.已闭环,c:PAL.g},{n:'未闭环',v:D.should-D.node.已闭环,c:'#5b6b84'}],size:132,th:14,center:{v:(D.node.已闭环/Math.max(1,D.should)*100).toFixed(1)+'%',l:'闭环处置率'},legend:false});
    $$('[data-n]',el).forEach(d=>d.onclick=()=>{const k=d.dataset.n;const m={待核实:e=>e.stage==='待核实',已派发:e=>e.stage==='待研判'||(e.stage==='处置中'&&e.tasks.some(t=>t.st==='待接单'||t.st==='待分配')),处理中:e=>e.stage==='处置中'&&!e.tasks.some(t=>t.st==='待接单'||t.st==='待分配'),已整改:e=>e.stage==='待复核',已闭环:e=>e.stage==='已关闭'}[k];const L=D.C.filter(m);
      openDrawer({title:`${k} · 事件明细`,sub:`${L.length} 个${k==='已闭环'&&D.hist?`（另有历史已归档 ${D.hist} 个，可在告警记录查询）`:''}`,width:820,body:'<div id="clt"></div>'});
      mountTable($('#clt'),{rows:L,noPager:true,onRow:e=>{closeDrawer();ctx.go(e.stage==='待核实'?'seat/'+e.id:'case/'+e.id)},cols:[{t:'事件号',r:e=>`<span class="num link">${e.id}</span>`},{t:'来源',r:e=>esc(sysOf(e))},{t:'发生时间',r:e=>fmtT(e.t0)},{t:'责任单位',r:e=>esc(e.tasks[0]?.team||e.lead)},{t:'责任人员',r:e=>esc(e.tasks[0]?.who||e.leadUser||'—')},{t:'处置进度',r:e=>stageTag(e)}]})})}
  /* ---------- 事件 ---------- */
  const reset=()=>{if(gis){$('#map',el).innerHTML='';gis=null}sel=null;$('#gpop',el).innerHTML='';draw()};
  $('#fc',el).onchange=e=>{F.city=e.target.value;F.county='';$('#fk',el).innerHTML=cntyOpts();reset()};$('#fk',el).onchange=e=>{F.county=e.target.value;reset()};$('#ft',el).onchange=e=>{F.type=e.target.value;reset()};
  $('#fr',el).onclick=e=>{const b=e.target.closest('button');if(!b)return;F.range=b.dataset.r;trendN=0;$$('#fr button',el).forEach(x=>x.classList.toggle('on',x===b));if(F.range==='c')toast('自定义区间：12-06 至 12-19（原型固定示例）');draw()};
  $('#rf',el).onclick=()=>{draw();toast('已刷新')};$('#au',el).onchange=e=>{F.auto=e.target.checked};
  $('#tp',el).onclick=e=>{const b=e.target.closest('button');if(!b)return;topic=b.dataset.t;$$('#tp button',el).forEach(x=>x.classList.toggle('on',x===b));drawMap()};
  $$('[data-ly]',el).forEach(c=>c.onchange=()=>{layers[c.dataset.ly]=c.checked;gis.redraw()});
  $('#tn',el).onclick=e=>{const b=e.target.closest('button');if(!b)return;trendN=+b.dataset.n;drawTrend()};$$('[data-cp]',el).forEach(c=>c.onchange=()=>{cmp[c.dataset.cp]=c.checked;drawTrend()});
  $('#zin',el).onclick=()=>{const sc=gis.scope();if(sc.city==null){const s=D.S[0];if(s)gis.set({city:s.ci,county:null})}else if(sc.county==null){const s=D.S.find(x=>x.ci===sc.city);if(s)gis.set({county:s.ki})}else toast('已是最小层级（县区），点击场所查看详情')};
  $('#zout',el).onclick=()=>{const sc=gis.scope();if(sc.county!=null)gis.set({county:null});else gis.set({city:null,county:null})};
  $('#loc',el).onclick=()=>gis.set({city:F.city===''?null:+F.city,county:F.county===''?null:+F.county});
  const srch=()=>{const q=$('#gq',el).value.trim();if(!q)return;const s=D.S.find(x=>x.name.includes(q));const k=COUNTIES.find(x=>x.name.includes(q));const c=CITIES.findIndex(x=>x.name.includes(q));
    if(s){sel=s;gis.set({city:s.ci,county:s.ki});pop(s,D.C.find(e=>e.site===s&&e.stage!=='已关闭'))}else if(k)gis.set({city:k.city,county:k.i});else if(c>=0)gis.set({city:c,county:null});else toast('未找到匹配的区域或场所')};
  $('#gqb',el).onclick=srch;$('#gq',el).onkeydown=e=>{if(e.key==='Enter')srch()};
  timer=setInterval(()=>{if(!el.isConnected)return clearInterval(timer);if(F.auto){$('#ut',el).textContent=upd();drawAB()}},30000);ctx.onLeave(()=>clearInterval(timer));
  draw()}

/* ---------- 告警记录（组合查询） ---------- */
export function alarms(el,ctx){let f={lv:'',src:'',city:'',st:'',q:''};const srcs=[...new Set(CASES.map(sysOf))];
  el.innerHTML=`<div class="ph"><div><h1>告警记录</h1><div class="desc">按告警等级、来源、区域、时间及处置状态组合查询。同一事件的多条设备信号按事件号去重计数，可追溯至原始信号。</div></div><div class="acts"><button class="btn" id="ex">导出</button></div></div>
    <div class="filters"><select id="a1"><option value="">告警等级</option>${[1,2,3].map(l=>`<option value="${l}">${ALV[l]}风险</option>`).join('')}</select><select id="a2"><option value="">告警来源</option>${srcs.map(s=>`<option>${esc(s)}</option>`).join('')}</select>
    <select id="a3"><option value="">所属地市</option>${CITIES.map((c,i)=>`<option value="${i}">${esc(c.name)}</option>`).join('')}</select><select id="a4"><option value="">处置状态</option>${['待核实','处理中','已处置','已闭环'].map(s=>`<option>${s}</option>`).join('')}</select><select><option>近 7 天</option><option>当日</option><option>近 30 天</option></select><input class="inp" id="a5" placeholder="事件号、场所、内容"></div><div id="at"></div>`;
  const T=mountTable($('#at',el),{rows:[],pageSize:14,onRow:e=>ctx.go(e.stage==='待核实'?'seat/'+e.id:'case/'+e.id),cols:[{t:'事件号',w:140,r:e=>`<span class="num link">${e.id}</span>`},{t:'等级',w:80,r:e=>tag(ALV[alv(e)]+'风险',ALVT[alv(e)])},{t:'来源',w:120,r:e=>esc(sysOf(e))},{t:'告警内容',r:e=>`<b>${esc(e.title)}</b><div class="muted sm">${esc(e.obj)}</div>`},{t:'发生位置',r:e=>`${esc(CITIES[e.site.ci].name)} · ${esc(e.site.name)}`},{t:'发生时间',w:120,r:e=>fmtT(e.t0)},{t:'信号',w:70,r:e=>e.sig.length+' 条'},{t:'处理状态',w:90,r:e=>tag(ast(e),AST[ast(e)])}]});
  const draw=()=>T.set(CASES.filter(e=>(!f.lv||alv(e)==f.lv)&&(!f.src||sysOf(e)===f.src)&&(f.city===''||e.site.ci==f.city)&&(!f.st||ast(e)===f.st)&&(!f.q||(e.id+e.site.name+e.title).includes(f.q))).sort((a,b)=>b.t0-a.t0));
  ['a1','a2','a3','a4'].forEach((k,i)=>$('#'+k,el).onchange=e=>{f[['lv','src','city','st'][i]]=e.target.value;draw()});$('#a5',el).oninput=e=>{f.q=e.target.value.trim();draw()};$('#ex',el).onclick=()=>toast('导出需单独授权，记录范围、用途和操作者（原型演示）');draw()}
export default{page,alarms};

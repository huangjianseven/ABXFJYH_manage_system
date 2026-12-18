// 三个专题：综合态势 / 安防态势 / 消防态势（视觉与交互一致）
import {HZ,monthDaily,rangeWeekly,monthOpts,SITES,CITIES,COUNTIES,ALARMS,DEVICES,MAJOR,ROBOT,DEV_CATS,DST,SEC_TYPES,FIRE_TYPES,FIRE_SYS,LVN,LVC,STG,ST_GROUP,isOpen,alarmStat,devStat,trend,trend12,daily,robotAlarms,resource,NOW,INSP,inspTasks,FIRE_HZ,waterStat,keyStat} from './model.js';
import {state,set,inScope,inArea,topicCat,scopeName,role} from './state.js';
import {$,$$,esc,fmtT,fmtN,pct,lvTag,tag,stTag,modal,toast} from './ui.js';
import {mountMap,riskAlarms,levelCounts,RES} from './map2d.js';
import {alarmDetail,deviceDetail,deviceList,alarmList,taskList,hazardList,robotDrawer,majorDetail,siteCard,riskCard,resCard,videoModal,essDrill,waterDetail,resModal,PLAT} from './detail.js';
import {areaLine,groupedBars,donut,ring,spark,barList,PAL,C_SEC,C_FIRE} from './charts.js';
import {ic} from './icons.js';
const catN=c=>c==='sec'?'安防':c==='fire'?'消防':'安消';
const CC=c=>c==='sec'?C_SEC:C_FIRE;
const P=(id,title,icon,ex,body='',cls='')=>`<div class="panel ${cls}" id="${id}"><div class="ph"><h2><i class="pi">${ic(icon,16)}</i>${title}</h2><div class="ex">${ex||''}</div></div><div class="pb" id="${id}B">${body}</div></div>`;
const seg=(name,items,on)=>`<div class="seg" data-seg="${name}">${items.map(([k,l])=>`<button data-k="${k}" class="${k===on?'on':''}">${l}</button>`).join('')}</div>`;
const demo='<span class="demo-chip">演示数据</span>';
let ctx={};export function setCtx(c){ctx=c}
const UI={sumTab:'sec',resTab:'people',alTab:'alarm',trR:'month',fireTab:'type',stTab:'',robTab:'all',monR:'m0'};

/* ======================= 布局 ======================= */
export function render(main){const t=state.topic;
  if(t==='all'){main.className='lay lay-all';main.innerHTML=`<section class="col">${P('pRes','人财物态势总览','people',seg('resTab',[['people','人员'],['prop','财产'],['mat','物资']],UI.resTab))}${P('pOvw','安消运行总览','shield',seg('sumTab',[['sec','安防'],['fire','消防']],UI.sumTab))}${P('pRob','巡检成效','dog',seg('robTab',[['all',`全部 ${ROBOT.dog.fleet+ROBOT.uav.fleet}`],['dog',`机器狗 ${ROBOT.dog.fleet}`],['uav',`无人机 ${ROBOT.uav.fleet}`]],UI.robTab))}</section>
    <section class="col">${P('pKpi','全域安消态势总览','layers','<span class="ref" id="kpiRef"></span>')}${mapPanel()}${P('pDev','安防与消防设备运行态势','online',legend())}</section>
    <section class="col">${P('pAl','实时告警与隐患播报','bell',seg('alTab',[['alarm','实时告警'],['hz','隐患整改']],UI.alTab))}${P('pMon','月度告警趋势','chart',`<label class="msel"><select data-msel><option value="" disabled>选择月份</option>${monthOpts().map(([o,n])=>`<option value="${o}">${n}</option>`).join('')}</select></label>`+seg('monR',[['3','近三月'],['6','近六月']],''))}</section>`}
  else{const N=catN(t);main.className='lay lay-topic lay-'+t;main.innerHTML=`<div class="band" id="band"></div>
    <section class="col">${P('pTr',(t==='fire'?'火灾':N)+'告警趋势与类型构成','chart',seg('trR',[['month','当月'],['m3','近三月'],['m6','近半年']],UI.trR))}${P('pDv',t==='fire'?'消防设施设备运行状态':'安防设备运行状态','online','<span class="ref">点击类别高亮地图·数量看清单</span>')}${t==='fire'?P('pIn','消防巡检与隐患整改','route',demo):''}</section>
    <section class="col">${mapPanel()}<div class="row2p">${t==='sec'?P('pPe','人员与出入口安全态势','door','<span class="ref">本月 · 标识按权限脱敏</span>')+P('pIn','安防巡检执行态势','route',demo):P('pWa','消防水系统运行态势','water','<span class="ref">当前</span>')+P('pKp','重点防火部位与特殊风险','fire','<span class="ref">当前</span>')}</div></section>
    <section class="col">${P('pAl','实时'+N+'告警'+(t==='fire'?'与隐患':'')+'播报','bell',t==='fire'?seg('alTab',[['alarm','告警'],['hz','隐患']],UI.alTab):'<span class="ref">重大优先 · 未处置/超时优先 · 时间倒序</span>')}${P('pSt',N+'告警闭环处置态势','check','')}${P('pMj',t==='fire'?'重大火灾事件响应态势':'重大安防事件响应态势','siren','')}</section>`}
  mountAll()}
const legend=()=>`<div class="dlg">${[['在线','#2fd39a'],['告警','#ff4d4f'],['故障','#ff8a3d'],['屏蔽','#8592a8'],['离线','#4b5870']].map(([k,c])=>`<span><i style="background:${c}"></i>${k}</span>`).join('')}</div>`;
function mapPanel(){return`<div class="panel pmap" id="pMap"><div class="ph"><div class="ph-l"><h2><i class="pi">${ic('pin',16)}</i>安消场所及风险防控地图</h2><div class="crumb" id="crumb"></div></div><div class="ex" id="mapEx"><span class="ref">全省 › 州市 › 县区 › 场所</span></div></div>
  <div class="pb" style="padding:0"><div class="mapgrid"></div><div id="mapBody" style="position:absolute;inset:0"></div><div id="twinBody" style="position:absolute;inset:0;display:none"></div>
  <div class="ov lgd" id="lgd"></div><div class="ov lyr" id="lyr" style="display:none"></div><div class="mjc" id="mjc"></div><div class="scard" id="scard"></div><div class="filt" id="filt"></div><div class="sdet" id="sdet"></div></div></div>`}

/* ======================= 挂载 ======================= */
let alTimer=0;
function mountAll(){const t=state.topic;
  mountMap($('#mapBody'),{onSite:(s,d)=>{if(d)return deviceDetail(d);siteCard($('#scard'),s,{cat:topicCat(),onEnter:ctx.enterSite})},onMajor:m=>{set({city:m.site.ci,county:m.site.ki,site:m.site});siteCard($('#scard'),m.site,{cat:topicCat(),onEnter:ctx.enterSite})},onRes:(k,p)=>resCard($('#scard'),k,p)});
  $$('[data-seg]').forEach(g=>g.onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=g.dataset.seg;UI[k]=b.dataset.k;$$('button',g).forEach(x=>x.classList.toggle('on',x===b));update()});
  mountLayers();update()}
function mountLayers(){const t=state.topic;
  if(t!=='all'){const G=t==='sec'?[['安防图层',[['周界防护设备','周界防区'],['视频监控设备','视频点位'],['门禁/道闸设备','门禁/道闸出入口'],['人员识别设备','人员识别点'],['车辆识别设备','车辆识别点'],['巡检路线','巡检路线及点位']]]]:
      [['消防资源',[['res:water','消防水源'],['res:station','微型消防站'],['res:team','处置队伍'],['res:mat','消防应急物资']]],['消防设备',[['火灾自动报警系统','火灾报警主机/探测点'],['消防水系统','水泵/管网监测点'],['重点防火部位监测','重点防火部位'],['电气火灾监控系统','电气火灾监测点'],['可燃气体监测系统','可燃气体监测点'],['储能设施消防监测','储能站/舱/簇']]]];
    $('#lyr').style.display='';$('#lyr').classList.toggle('open',!!UI.lyrOpen);$('#lyr').innerHTML=`<button class="t lyt">${ic('layers',14)} 图层 <span class="cnt">${Object.values(state.layers).filter(Boolean).length||''}</span><em>${UI.lyrOpen?'收起':'展开'}</em></button><div class="lyb"><div class="mut" style="font-size:12px">县区级显示点位，州市及以上按数量聚合</div>${G.map(([g,L])=>`<div class="lg-g">${g}</div>${L.map(([k,n])=>`<label><input type="checkbox" data-ly="${k}" ${state.layers[k]?'checked':''}>${n}${RES[k]?`<i class="rsw" style="border-color:${RES[k].c}"></i>`:''}</label>`).join('')}`).join('')}</div>`;$('#lyr .lyt').onclick=()=>{UI.lyrOpen=!UI.lyrOpen;mountLayers()};
    $$('[data-ly]').forEach(i=>i.onchange=()=>{state.layers[i.dataset.ly]=i.checked;set({layers:{...state.layers}});if(i.checked&&state.city==null)toast('请下钻至州市/县区查看点位；全省按数量聚合显示');mountLayers()})}}

/* ======================= 刷新 ======================= */
export function update(){const t=state.topic;crumb();filters();legendBox();$('#mjc')&&($('#mjc').style.display='none');
  if(t==='all'){resPanel();ovwPanel();robotPanel();kpiPanel();devPanel();monPanel()}
  else{band();trendPanel();devStatus();if(t==='sec'){pePanel();inspPanel()}else{waterPanel();keyPanel();fireInsp()}majorPanel()}
  alarmPanel();if(t!=='all')statPanel()}
function crumb(){const parts=[['全省','top']];if(state.city!=null)parts.push([CITIES[state.city].name,'city']);if(state.county!=null)parts.push([COUNTIES[state.county].name,'county']);if(state.site)parts.push([state.site.name,'site']);
  $('#crumb').innerHTML=parts.map(([n,k],i)=>i===parts.length-1?`<span class="cur">${esc(n)}</span>`:`<button data-cr="${k}">${esc(n)}</button>`).join('<i class="sep">›</i>');
  $$('[data-cr]').forEach(b=>b.onclick=()=>{ctx.exitSite&&ctx.exitSite();const k=b.dataset.cr;set(k==='top'?{city:null,county:null,site:null,focusMajor:null}:k==='city'?{county:null,site:null}:{site:null})})}
function filters(){const f=[];if(state.lv)f.push([LVN[state.lv],'lv']);if(state.stg)f.push([state.stg,'stg']);if(state.type)f.push([state.type,'type']);if(state.devCat)f.push([state.devCat+' 异常','devCat']);
  $('#filt').innerHTML=f.length?`<span class="mut">筛选</span>${f.map(([n,k])=>`<button data-fx="${k}">${esc(n)} ×</button>`).join('')}<button data-fx="all" class="clr">清除全部</button>`:'';
  $$('[data-fx]').forEach(b=>b.onclick=()=>{const k=b.dataset.fx;set(k==='all'?{lv:null,stg:null,type:null,devCat:null}:{[k]:null});update()})}
function legendBox(){const c=levelCounts();const tot=c.reduce((a,b)=>a+b,0);$('#lgd').innerHTML=`<div class="t">风险等级 <span class="mut">共 ${tot} 处 · 点击筛选</span></div>${[1,2,3,4].map(l=>`<button class="lg ${state.lv===l?'on':''} ${state.lv&&state.lv!==l?'dim':''}" data-lv="${l}"><i style="background:${LVC[l]};box-shadow:0 0 8px ${LVC[l]}"></i>${LVN[l]}<b class="num" style="color:${LVC[l]}">${c[l]}</b></button>`).join('')}`;
  $$('[data-lv]').forEach(b=>b.onclick=()=>{set({lv:state.lv===+b.dataset.lv?null:+b.dataset.lv});update()})}
function majorCard(){const M=MAJOR.filter(m=>m.state!=='已归档'&&!/待确认/.test(m.state)&&(!topicCat()||m.cat===topicCat())&&inArea(m.site));const el=$('#mjc');if(!M.length||state.view!=='map'){el.style.display='none';return}const m=M[0];const min=Math.round((NOW-m.t)/60000);el.style.display='';
  el.innerHTML=`<div class="mh"><span class="lvb">${m.lvl}</span><b>${m.cat==='fire'?'重大火灾事件':'重大安防事件'}</b>${M.length>1?`<span class="more">另有 ${M.length-1} 起</span>`:''}<span class="push">直推决策层</span></div><div class="brief"><b>${esc(m.name)}</b></div><div class="brief2">${esc(m.state)} · 已持续 <b class="num">${min>600?Math.round(min/60)+' 小时':min+' 分钟'}</b> · ${esc(m.progress.slice(0,26))}…</div>
    <div class="row2"><button class="abtn sm" data-mjd>处置全过程</button><button class="abtn sm" data-mjv>${ic('cam',13)}现场画面</button><a class="abtn sm" href="${PLAT}#/emergency/command">处置单</a></div>`;
  el.querySelector('[data-mjd]').onclick=()=>majorDetail(m);el.querySelector('[data-mjv]').onclick=()=>videoModal({site:m.site,area:m.area,hot:m.cat==='fire',alarm:ALARMS.find(a=>a.id===m.alarmId)})}

/* ======================= 综合：左 ======================= */
const tileI=(icon,l,v,u,s,k,tone='',color)=>`<div class="ti ${tone} ${k?'ck':''}" ${k?`data-k="${k}"`:''}><i class="tic" ${color?`style="color:${color};border-color:${color}55;background:${color}14"`:''}>${ic(icon,18)}</i><div class="tx"><span class="l">${l}</span><b class="v num">${v}<small>${u}</small></b>${s?`<span class="s">${s}</span>`:''}</div></div>`;
function resPanel(){const r=resource(inScope);const B=$('#pResB');const k=UI.resTab;
  if(k==='people'){const p=r.people;const rate=pct(p.certValid,p.certValid+p.certSoon+p.certExp);
    B.innerHTML=`<div class="res-p"><div class="rp-hero ck" data-k="people">${ring(rate,{size:112,stroke:9,color:'#4fd8ff',label:rate.toFixed(1)+'%',sub:'持证有效率'})}<div class="rp-tot"><span>人员总数</span><b class="num">${fmtN(p.total)}</b><em>今日在岗 <b class="num">${fmtN(p.onduty)}</b> 人</em></div></div>
      <div class="g3">${tileI('shield','安保人员',fmtN(p.sec),'人','','people','','#3d8ff0')}${tileI('fire','消防专兼职',fmtN(p.fire),'人','','people','','#f07a3a')}${tileI('user','安消专业',fmtN(p.pro),'人','','people','','#2fd39a')}${tileI('people','外包/临时',fmtN(p.temp),'人','','people','','#9887ef')}${tileI('clock','证书临期',fmtN(p.certSoon),'人','','people','warn','#ffc53d')}${tileI('alert','资质异常',fmtN(p.qual),'人','','people','crit','#ff4d4f')}</div></div>`}
  else if(k==='prop'){B.innerHTML=`<div class="res-prop ck" data-k="prop">${barList(r.prop.map(([n,v],i)=>[n,v,i===4?'#ff4d4f':['#3d8ff0','#4fd8ff','#2fd39a','#9887ef'][i]]),{unit:'',cls:'big'})}<div class="mut fn">点击查看分州市明细 · 台账在后台管理平台维护</div></div>`;
    $$('.res-prop .br b',B).forEach((b,i)=>b.textContent=fmtN(r.prop[i][1]))}
  else{const m=r.mat;B.innerHTML=`<div class="res-m">${[['shield','安保物资',m.sec,'#3d8ff0'],['fire','消防物资',m.fire,'#f07a3a'],['siren','应急物资',m.emg,'#2fd39a'],['box','劳保用品',m.lab,'#9887ef']].map(([i,n,v,c])=>`<div class="mc ck" data-k="mat"><i class="tic" style="color:${c};border-color:${c}55;background:${c}14">${ic(i,20)}</i><span>${n}</span><b class="num">${fmtN(v)}</b><small>件</small></div>`).join('')}</div>
    <div class="res-w">${tileI('alert','库存预警',m.warn,'项','低于安全库存','mat','crit','#ff4d4f')}${tileI('clock','临期待换',m.soon,'批','30 日内到期','mat','warn','#ffc53d')}</div>`}
  $$('[data-k]',B).forEach(x=>x.onclick=()=>resModal(x.dataset.k))}
function ovwPanel(){const c=UI.sumTab;const a=alarmStat(c,inScope),d=devStat(c,inScope),tr=trend(c,inScope);const col=CC(c);
  $('#pOvwB').innerHTML=`<div class="ovw"><div class="ov-m ck" data-k="al"><span class="l">本月${catN(c)}告警</span><b class="num" style="color:#fff">${a.total}<small>条</small></b><span class="s">未闭环 <em>${a.open}</em> · 超时 <em class="r">${a.over}</em></span></div>
    <div class="ov-m ck" data-k="close">${ring(a.rate,{size:62,stroke:6,color:'#2fd39a',label:a.rate.toFixed(1)})}<div><span class="l">处置闭环率</span><span class="s">${a.closed}/${a.total} 条</span></div></div>
    <div class="ov-m ck" data-k="dev">${ring(d.rate,{size:62,stroke:6,color:col,label:d.rate.toFixed(1)})}<div><span class="l">设备在线率</span><span class="s">${fmtN(d['在线'])}/${fmtN(d.tot)} 台</span></div></div></div><div id="ovTr"></div>`;
  const hh=$('#pOvwB').clientHeight-$('#pOvwB .ovw').offsetHeight-26;areaLine($('#ovTr'),{labels:tr.labels,series:[{name:catN(c)+'告警',values:tr.values,color:col}],h:Math.max(80,Math.min(150,hh)),lastNote:tr.partial});
  $$('#pOvwB [data-k]').forEach(x=>x.onclick=()=>{const k=x.dataset.k;if(k==='al')alarmList(`本月${catN(c)}告警（${scopeName()}）`,ALARMS.filter(z=>z.cat===c&&inScope(z.site)));
    else if(k==='close')modal({title:`${catN(c)}告警处置闭环（${scopeName()} · 本月）`,width:620,body:`${barList(STG.map((g,i)=>[g,a.g[g],['#ffc53d','#ff8a3d','#3d8ff0','#4fd8ff','#2fd39a'][i]]),{unit:'条',cls:'big'})}<div class="mut fn">闭环率 = 已闭环 ${a.closed} ÷ 本月标准告警 ${a.total} = ${a.rate.toFixed(1)}%；状态互斥，超时未闭环 ${a.over} 条为未闭环中的超时部分。</div>`});
    else modal({title:`${catN(c)}设备在线率（${scopeName()}）`,width:680,body:barList(DEV_CATS[c].map(([n])=>{const s=devStat(c,inScope,n);return[n,+s.rate.toFixed(1),col,`在线 ${s['在线']}/${s.tot}`]}),{unit:'%',max:100,cls:'big'})+`<div class="mut fn">在线率 = 当前在线设备数 ÷ 纳入统计的有效设备总数；安防、消防分开计算。</div>`})})}
function robotPanel(){const R=ROBOT;const k=UI.robTab;const dA=robotAlarms('dog').filter(a=>inScope(a.site)),uA=robotAlarms('uav').filter(a=>inScope(a.site));const all=k==='dog'?dA:k==='uav'?uA:[...dA,...uA];
  const X=k==='all'?{eff:R.save.eff,cost:R.save.cost,costTarget:R.save.costTarget,done:R.dog.done+R.uav.done,task:R.dog.task+R.uav.task,points:R.dog.points+R.uav.points}:R[k];const rate=pct(X.done,X.task);
  const issues=[['周界入侵/防区异常',/周界/],['安防设备异常',/安防设备/],['烟感/温感报警',/感烟|感温/],['电气火灾超限',/电气/]].map(([n,re],i)=>{const L=all.filter(a=>re.test(a.type));return[n,L.length,PAL[i],`未闭环 ${L.filter(isOpen).length}`,L]});
  const light=(v,i)=>{const o=issues[i][4].filter(isOpen).length;return o>=2?'#ff4d4f':o===1?'#ffc53d':'#2fd39a'};
  $('#pRobB').innerHTML=`<div class="rb-hero"><div class="hero h1"><div class="hv"><b class="num">${X.eff}</b><small>%</small></div><span>${k==='all'?'巡检效率提升':k==='dog'?'机器狗巡检效率提升':'无人机巡检效率提升'}</span>${ic('eff',46)}</div>
      <div class="hero h2"><div class="hv"><b class="num">${X.cost}</b><small>万元</small></div><span>减少人工成本（目标 ${X.costTarget} 万，达成 ${pct(X.cost,X.costTarget).toFixed(0)}%）</span><div class="hb2"><i style="width:${pct(X.cost,X.costTarget)}%"></i></div>${ic('coin',46)}</div></div>
    <div class="rb-m">${ring(rate,{size:54,stroke:5,color:'#4fd8ff',label:rate.toFixed(1)})}<div class="rm"><span>任务完成率</span><b class="num">${X.done}<small>/${X.task}</small></b></div>
      <div class="rm"><span>发现告警</span><b class="num" style="color:#ffc53d">${all.length}<small>条</small></b></div><div class="rm"><span>覆盖点位</span><b class="num">${fmtN(X.points)}</b></div>
      ${k==='all'?`<div class="rk2"><span>${ic('dog',14)}机器狗 <b class="num">${R.dog.online}/${R.dog.fleet}</b> 在线</span><span>${ic('uav',14)}无人机 <b class="num">${R.uav.online}/${R.uav.fleet}</b> 在线</span></div>`:`<button class="abtn sm pri rdet" data-rb="${k}">查看详情 ›</button>`}</div>
    <div class="sub-h"><span>发现问题</span><em>红绿灯：未闭环 ≥2 红 · 1 黄 · 0 绿</em></div><div id="robIss">${barList(issues.map(x=>[x[0],x[1],x[2],x[3]]),{unit:'条',light})}</div>`;
  $$('#pRobB [data-rb]').forEach(x=>x.onclick=()=>robotDrawer(x.dataset.rb));$$('#robIss [data-bi]').forEach(x=>x.onclick=()=>{const it=issues[+x.dataset.bi];alarmList(`${k==='dog'?'机器狗':k==='uav'?'无人机':'机器人'}巡检发现 · ${it[0]}`,it[4])})}

/* ======================= 综合：中 ======================= */
function kpiPanel(){const S=SITES.filter(inScope);const s=alarmStat('sec',inScope),f=alarmStat('fire',inScope);const all=ALARMS.filter(a=>inScope(a.site));const lv1=all.filter(a=>isOpen(a)&&a.lv===1).length,open=all.filter(isOpen).length;
  const hz=HZ.filter(h=>inScope(h.site)).length;const rb=all.filter(a=>a.robot).length;const ts=trend('sec',inScope).values,tf=trend('fire',inScope).values;
  $('#kpiRef').textContent=`${scopeName()} · ${NOW.getMonth()+1}月1日至今`;
  $('#pKpiB').innerHTML=`<div class="kpis">${tileI('site','纳入管理的安消场所',S.length,'个',`${new Set(S.map(x=>x.ci)).size} 州市 · ${new Set(S.map(x=>x.ki)).size} 县区`,'site','','#4fd8ff')}
    <div class="ti wide"><i class="tic">${ic('bell',18)}</i><div class="dual"><div class="du ck" data-k="sec"><span class="l">安防标准告警</span><b class="num">${s.total}<small>条</small></b><span class="s">闭环率 <em>${s.rate.toFixed(1)}%</em></span>${spark(ts,{w:110,h:18,color:C_SEC})}</div>
      <div class="du ck" data-k="fire"><span class="l">消防标准告警</span><b class="num">${f.total}<small>条</small></b><span class="s">闭环率 <em>${f.rate.toFixed(1)}%</em></span>${spark(tf,{w:110,h:18,color:C_FIRE})}</div><div class="du ck" data-k="rob"><span class="l">巡检发现</span><b class="num">${rb}<small>条</small></b><span class="s">机器狗/无人机</span><span class="s">巡检成效</span></div></div></div>
    ${tileI('alert','当前重大风险',lv1,'处','点击地图筛选','lv1',lv1?'crit':'','#ff4d4f')}${tileI('todo','当前待处置告警',open,'条',`待核实/派发 ${all.filter(a=>/待核实|待派发|待接收/.test(a.status)).length} · 在办 ${all.filter(a=>/处理中|待复核/.test(a.status)).length}`,'open','warn','#ffc53d')}${tileI('hazard','待整改隐患',hz,'项','点击查看整改','hz','','#9887ef')}</div>`;
  $$('#pKpiB [data-k]').forEach(x=>x.onclick=()=>{const k=x.dataset.k;if(k==='lv1'){set({lv:state.lv===1?null:1});update()}else if(k==='open'){set({lv:null,stg:null,type:null});UI.alTab='alarm';update()}else if(k==='hz'){UI.alTab='hz';$$('[data-seg="alTab"] button').forEach(b=>b.classList.toggle('on',b.dataset.k==='hz'));alarmPanel()}
    else if(k==='sec'||k==='fire')alarmList(`本月${catN(k)}标准告警（${scopeName()}）`,all.filter(a=>a.cat===k));else if(k==='rob')alarmList('机器狗/无人机巡检发现的告警',all.filter(a=>a.robot));else set({lv:null,stg:null,type:null,devCat:null,city:null,county:null,site:null})})}
function devRows(cat){return DEV_CATS[cat].map(([c])=>{const d=devStat(cat,inScope,c);return`<div class="drow ${d['告警']?'hl':''}"><span class="nm ck" data-dc="${cat}|${c}" title="在地图中高亮该类异常设备">${c.replace(/设备$/,'')}</span><div class="stack">${DST.filter(k=>d[k]).map(k=>`<i style="flex:${Math.max(d[k],d.tot*.014)};background:${{在线:'#2fd39a',告警:'#ff4d4f',故障:'#ff8a3d',屏蔽:'#8592a8',离线:'#4b5870'}[k]}" data-ds="${cat}|${c}|${k}" data-tip="${c} · ${k}|${fmtN(d[k])} 台（${pct(d[k],d.tot).toFixed(1)}%）"></i>`).join('')}</div><span class="rt"><b class="num">${d.tot?d.rate.toFixed(1)+'%':'—'}</b></span></div>`}).join('')}
function bindDev(root){$$('[data-ds]',root).forEach(x=>x.onclick=()=>{const[cat,c,k]=x.dataset.ds.split('|');deviceList(`${c} · ${k}`,DEVICES.filter(d=>d.cat===cat&&d.c===c&&d.st===k&&inScope(d.site)))});
  $$('[data-dc]',root).forEach(x=>x.onclick=()=>{const c=x.dataset.dc.split('|')[1];set({devCat:state.devCat===c?null:c});update();if(state.devCat)toast(`地图已按“${c}”异常数量聚合显示，下钻至县区可见点位`)})}
function devPanel(){const s=devStat('sec',inScope),f=devStat('fire',inScope);
  $('#pDevB').innerHTML=`<div class="dev2"><div><div class="dh"><span style="color:${C_SEC}">${ic('shield',15)}</span>安防设备 <b class="num">${fmtN(s.tot)}</b> 台 <span class="dr">在线率 <b class="num">${s.rate.toFixed(1)}%</b></span></div>${devRows('sec')}</div><div><div class="dh"><span style="color:${C_FIRE}">${ic('fire',15)}</span>消防设备 <b class="num">${fmtN(f.tot)}</b> 台 <span class="dr">在线率 <b class="num">${f.rate.toFixed(1)}%</b></span></div>${devRows('fire')}</div></div>`;bindDev($('#pDevB'))}

/* ======================= 综合：右 ======================= */
function monPanel(){const r=UI.monR;let S,F,note;if(r[0]==='m'){const o=+r.slice(1);S=monthDaily('sec',inScope,o);F=monthDaily('fire',inScope,o);const d=new Date(NOW.getFullYear(),NOW.getMonth()-o,1);note=`${d.getFullYear()}年${d.getMonth()+1}月 · 按日${o===0?`（截至${NOW.getDate()}日）`:''}`}
    else{S=rangeWeekly('sec',inScope,+r);F=rangeWeekly('fire',inScope,+r);note=`近${r==='3'?'三':'六'}个月 · 按周`}
  const sel=$('#pMon [data-msel]');if(sel){sel.value=r[0]==='m'?r.slice(1):'';sel.classList.toggle('on',r[0]==='m');sel.onchange=()=>{UI.monR='m'+sel.value;$$('[data-seg="monR"] button').forEach(b=>b.classList.remove('on'));monPanel()}}
  const sum=v=>v.reduce((a,b)=>a+b,0);
  $('#pMonB').innerHTML=`<div class="mon-h"><span><i style="background:${C_SEC}"></i>安防 <b class="num">${fmtN(sum(S.values))}</b></span><span><i style="background:${C_FIRE}"></i>消防 <b class="num">${fmtN(sum(F.values))}</b></span><em>${note}</em></div><div id="monC"></div>`;
  const h=$('#pMonB').clientHeight-44;areaLine($('#monC'),{labels:S.labels,series:[{name:'安防',values:S.values,color:C_SEC},{name:'消防',values:F.values,color:C_FIRE}],h:Math.max(140,h),every:Math.ceil(S.labels.length/8)})}
function listAlarms(){const c=topicCat();let L=ALARMS.filter(a=>(!c||a.cat===c)&&inScope(a.site)&&(!state.lv||a.lv===state.lv)&&(!state.type||a.type===state.type)&&(!UI.sys||FIRE_SYS[a.type]===UI.sys)&&(UI.city==null||UI.city===''||a.site.ci===+UI.city));
  L=state.stg?L.filter(a=>ST_GROUP[a.status]===state.stg):L.filter(isOpen);
  return L.sort((x,y)=>x.lv-y.lv||(isOpen(y)-isOpen(x))||(y.over-x.over)||((x.status==='待核实'||x.status==='待派发')?-1:0)-((y.status==='待核实'||y.status==='待派发')?-1:0)||y.t-x.t)}
const sel=(k,l,opts,cur,fmt=x=>x)=>`<label>${l}<select data-f="${k}"><option value="">全部</option>${opts.map(o=>`<option value="${o}" ${String(cur)===String(o)?'selected':''}>${esc(fmt(o))}</option>`).join('')}</select></label>`;
function alarmPanel(){const B=$('#pAlB');clearInterval(alTimer);const t=state.topic;
  if(UI.alTab==='hz'&&t!=='sec'){const H=t==='fire'?FIRE_HZ.filter(h=>inScope(h.site)&&h.st!=='已整改'):HZ.filter(h=>inScope(h.site));
    B.innerHTML=`<div class="alist">${H.map(h=>t==='fire'?`<div class="aitem"><div class="r1">${tag(h.st,h.st==='超期未整改'?'lv1':h.st==='待整改'?'lv3':'cy')}<span class="t">${esc(h.type)}</span></div><div class="r2"><span>${esc(h.site.name)} · ${esc(h.area)}</span><span class="num">期限 ${fmtT(h.due).slice(0,5)}</span></div><div class="r3">责任：${esc(h.unit)} · ${esc(h.who)}</div></div>`:
      `<div class="aitem"><div class="r1">${tag(['','一级','二级','三级','四级'][h.lv]+'隐患','lv'+h.lv)}<span class="t">${esc(h.type)}</span><span class="${h.due<0?'over':'mut'}">${h.due<0?'超期 '+(-h.due)+' 天':'剩余 '+h.due+' 天'}</span></div><div class="r2"><span>${esc(h.site.name)}</span><span>整改进度 ${h.prog}%</span></div><div class="pbar"><i style="width:${h.prog}%"></i></div></div>`).join('')}</div>`;return}
  const L=listAlarms();const c=topicCat();
  const lay=t==='fire'?(()=>{const raw=ALARMS.filter(a=>a.cat==='fire'&&inScope(a.site)).length;return`<div class="layers4"><div><b class="num">${fmtN(Math.round(raw*6.4))}</b><span>原始报警信号</span></div><div><b class="num">${raw}</b><span>标准预警事件</span></div><div><b class="num">${FIRE_HZ.filter(h=>inScope(h.site)&&h.st!=='已整改').length}</b><span>隐患整改事项</span></div><div><b class="num" style="color:#ff8a8a">${MAJOR.filter(m=>m.cat==='fire'&&m.state!=='已归档'&&!/待确认/.test(m.state)).length}</b><span>重大火灾事件</span></div></div>`})():'';
  const pin=pinMajors();
  B.innerHTML=`${t!=='all'?`${lay}<div class="afl">${t==='fire'?sel('sys','系统',[...new Set(Object.values(FIRE_SYS))],UI.sys||''):sel('type','类型',SEC_TYPES,state.type||'')}${sel('lv','等级',[1,2,3,4],state.lv||'',l=>LVN[l])}${sel('stg','状态',STG,state.stg||'')}${sel('city','单位',CITIES.map(x=>x.i),UI.city??'',i=>CITIES[i].name.replace(/市|州$/,''))}</div>`:''}
    ${pin}<div class="alist" id="alist"><div class="alin">${L.map(a=>`<div class="aitem ${a.lv===1?'pin':''}" data-a="${a.id}"><div class="r1">${lvTag(a.lv)}<span class="t">${esc(a.name)}</span>${stTag(a.status)}</div>
    <div class="r2"><span>${t==='all'?`<em class="ct ${a.cat}">${catN(a.cat)}</em>`:`<em class="ty">${esc(t==='fire'?FIRE_SYS[a.type]:a.type)}</em>`}${esc(a.site.name)} · ${esc(a.area)}</span><span class="num">${fmtT(a.t)}</span></div>${a.owner||a.over?`<div class="r3">${a.owner?`责任：${esc(a.ownerUnit)} · ${esc(a.owner)}`:''}${a.over?' <b class="over">已超时</b>':''}</div>`:''}</div>`).join('')||'<div class="empty">当前筛选下无告警</div>'}</div></div>`;
  $$('#pAlB select').forEach(s=>s.onchange=()=>{const k=s.dataset.f;const v=s.value===''?null:s.value;if(k==='sys'||k==='city'){UI[k]=v;alarmPanel();return}set({[k]:v==null?null:k==='lv'?+v:v});update()});
  bindPin(B);
  $$('[data-a]',B).forEach(x=>x.onclick=()=>{const a=ALARMS.find(y=>y.id===x.dataset.a);ctx.exitSite&&ctx.exitSite();set({city:a.site.ci,county:a.site.ki,site:a.site});riskCard($('#scard'),a);alarmDetail(a)});
  // 原有滚动展示：内容超出时缓慢滚动，悬停暂停
  const box=$('#alist');if(box&&box.scrollHeight>box.clientHeight+20){let hold=false;const t0=Date.now();box.onmouseenter=()=>hold=true;box.onmouseleave=()=>hold=false;alTimer=setInterval(()=>{if(hold||!box.isConnected||Date.now()-t0<6000)return;box.scrollTop+=1;if(box.scrollTop+box.clientHeight>=box.scrollHeight-1)box.scrollTop=0},60)}}

/* ======================= 专题：公共 ======================= */
function band(){const c=state.topic,N=catN(c);const s=alarmStat(c,inScope),d=devStat(c,inScope);const all=ALARMS.filter(a=>a.cat===c&&inScope(a.site));const mj=MAJOR.filter(m=>m.cat===c&&m.state!=='已归档'&&inScope(m.site));const tr=trend(c,inScope).values;
  const B=[['bell',`本月${N}告警总数`,s.total,'条',`${NOW.getMonth()+1}月1日至今 · 按事件编号去重`,'all','',spark(tr,{w:96,h:30,color:CC(c)})],
    ['check',`${N}告警处置闭环率`,s.rate.toFixed(1),'%',`已闭环 ${s.closed} / ${s.total} 条`,'closed','good',ring(s.rate,{size:50,stroke:5,color:'#2fd39a'})],
    ['online',`${N}设备在线率`,d.rate.toFixed(1),'%',`在线 ${fmtN(d['在线'])} / ${fmtN(d.tot)} 台`,'dev','',ring(d.rate,{size:50,stroke:5,color:CC(c)})],
    ['todo',`当前待处置${N}告警`,s.open,'条',`待核实/派发 ${s.g['待核实']+s.g['待派发/待接收']} · 处理中/复核 ${s.g['处理中']+s.g['待复核']}`,'open','warn',''],
    ['siren',`当前在办重大${c==='fire'?'火灾':'安防'}事件`,mj.length,'起',mj.length?mj.map(m=>m.state).join(' · '):'当前无在办事件','mj',mj.length?'crit':'','']];
  $('#band').innerHTML=B.map(([i,l,v,u,sub,k,tone,ex])=>`<div class="bt ${tone} ck" data-k="${k}"><i class="tic">${ic(i,22)}</i><div class="tx"><span class="l">${l}</span><b class="v num">${v}<small>${u}</small></b><span class="s">${esc(sub)}</span></div><div class="bx">${ex}</div></div>`).join('');
  $$('#band [data-k]').forEach(x=>x.onclick=()=>{const k=x.dataset.k;if(k==='all')alarmList(`本月${N}告警（${scopeName()}）`,all);else if(k==='closed'){set({stg:state.stg==='已闭环'?null:'已闭环'});update()}else if(k==='dev')deviceList(`${N}异常设备（告警/故障/离线）`,DEVICES.filter(z=>z.cat===c&&z.st!=='在线'&&inScope(z.site)));
    else if(k==='open'){set({stg:null,lv:null,type:null});update()}else{const m=mj[0];m?majorDetail(m):toast(`当前无在办重大${N}事件`)}})}
function trendPanel(){const c=state.topic;const types=c==='sec'?SEC_TYPES:FIRE_TYPES;const all=ALARMS.filter(a=>a.cat===c&&inScope(a.site));const col=CC(c);const B=$('#pTrB');const r=UI.trR;
  let data,note;if(r==='month'){data=daily(c,inScope,state.type);note=`${NOW.getMonth()+1}月 1–${NOW.getDate()}日，按日统计${state.type?' · '+state.type:''}`}else{const t=trend(c,inScope);const n=r==='m3'?3:6;data={labels:t.labels.slice(-n),values:t.values.slice(-n)};note=`近${n===3?'三':'六'}个月，按月统计；本月截至${NOW.getDate()}日，环比待满月后计算`}
  const top=c==='fire'?(()=>{const m={};all.forEach(a=>m[a.site.id]=(m[a.site.id]||0)+1);return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([id,n])=>[SITES[+id].name,n,col,'',SITES[+id]])})():null;
  B.innerHTML=`<div class="tr-h"><b class="num">${all.length}</b><span>本月${catN(c)}告警（条）</span><em>${note}</em></div><div id="trC"></div>${c==='fire'?`<div class="sub-h"><span>${UI.fireTab==='type'?'告警类型构成':'高频场所排行'}</span>${seg('fireTab',[['type','类型构成'],['site','高频场所']],UI.fireTab)}</div>`:'<div class="sub-h"><span>告警类型构成</span><em>点击类型联动列表与地图</em></div>'}<div id="tyC"></div>`;
  areaLine($('#trC'),{labels:data.labels,series:[{name:catN(c)+'告警',values:data.values,color:col}],h:c==='fire'?92:132,every:r==='month'?3:1});
  if(c==='sec'){donut($('#tyC'),{items:types.map((t,i)=>[t,all.filter(a=>a.type===t).length,PAL[i]]),size:156,center:{v:all.length,l:'本月告警'},active:state.type,onClick:t=>{set({type:state.type===t?null:t});update()}})}
  else{const tg=B.querySelector('[data-seg="fireTab"]');tg.onclick=e=>{const b=e.target.closest('button');if(!b)return;UI.fireTab=b.dataset.k;trendPanel()};
    if(UI.fireTab==='type'){$('#tyC').innerHTML=barList(types.map(t=>[t,all.filter(a=>a.type===t).length,col,`未闭环 ${all.filter(a=>a.type===t&&isOpen(a)).length}`]).sort((a,b)=>b[1]-a[1]),{unit:'条',active:state.type,cls:'sm'});
      $$('#tyC [data-bi]').forEach(x=>x.onclick=()=>{const t=x.querySelector('.n').textContent;set({type:state.type===t?null:t});update()})}
    else{$('#tyC').innerHTML=barList(top.map(x=>x.slice(0,4)),{unit:'条',cls:'sm'});$$('#tyC [data-bi]').forEach(x=>x.onclick=()=>{const s=top[+x.dataset.bi][4];ctx.exitSite&&ctx.exitSite();set({city:s.ci,county:s.ki,site:s});siteCard($('#scard'),s,{cat:'fire',onEnter:ctx.enterSite})})}}}
const DICON={视频监控设备:'cam',周界防护设备:'shield','门禁/道闸设备':'door',人员识别设备:'user',车辆识别设备:'car',其他安防设备:'bell',火灾自动报警系统:'bell',消防水系统:'water',自动灭火系统:'spray',电气火灾监控系统:'bolt',可燃气体监测系统:'gas',重点防火部位监测:'eye',储能设施消防监测:'battery'};
function devStatus(){const c=state.topic;const ks=c==='fire'?['告警','故障','屏蔽','离线']:['告警','故障','离线'];const col={告警:'#ff4d4f',故障:'#ff8a3d',屏蔽:'#8592a8',离线:'#6b7a94'};const lab=k=>c==='fire'&&k==='告警'?'火警/告警':k;
  if(c==='fire'){$('#pDvB').innerHTML=`<div class="dsr fire"><div class="dsh f"><span>消防系统</span><span>总数</span><span>在线率</span><span class="chh">${ks.map(k=>`<em>${lab(k).slice(0,2)}</em>`).join('')}</span></div>${DEV_CATS[c].map(([n])=>{const d=devStat(c,inScope,n);return`<div class="dsrow f ${state.devCat===n?'on':''}"><span class="fn ck" data-dc="${n}">${ic(DICON[n]||'cube',14)}${n}</span><b class="num tot">${fmtN(d.tot)}</b><div class="fb ck" data-dl="${n}|在线" data-tip="${n}|在线 ${d['在线']} 台"><div class="trk"><i style="width:${d.rate}%"></i></div><b class="num">${d.rate.toFixed(1)}%</b></div><div class="chips">${ks.map(k=>`<span class="chip ck" data-dl="${n}|${k}" style="--c:${col[k]}" title="${lab(k)}"><b class="num">${d[k]}</b></span>`).join('')}</div></div>`}).join('')}</div>`}
  else $('#pDvB').innerHTML=`<div class="dsr ${c}">${DEV_CATS[c].map(([n])=>{const d=devStat(c,inScope,n);return`<div class="dsrow ${state.devCat===n?'on':''}"><div class="dn ck" data-dc="${n}"><i class="tic" style="color:${CC(c)}">${ic(DICON[n]||'cube',16)}</i><div><b>${n.replace(/设备$/,'')}</b><span class="num">${fmtN(d.tot)} 台</span></div></div>
    <div class="dbar"><div class="trk"><i style="width:${d.rate}%"></i></div><div class="dl"><span class="ck" data-dl="${n}|在线">在线 <b class="num">${fmtN(d['在线'])}</b></span><b class="num rt">${d.tot?d.rate.toFixed(1)+'%':'—'}</b></div></div>
    <div class="chips">${ks.map(k=>`<span class="chip ck" data-dl="${n}|${k}" style="--c:${col[k]}" title="${lab(k)}"><em>${lab(k).slice(0,2)}</em><b class="num">${d[k]}</b></span>`).join('')}</div></div>`}).join('')}</div>`;
  $$('#pDvB [data-dl]').forEach(x=>x.onclick=()=>{const[n,k]=x.dataset.dl.split('|');deviceList(`${n} · ${k}`,DEVICES.filter(d=>d.cat===c&&d.c===n&&d.st===k&&inScope(d.site)))});
  $$('#pDvB [data-dc]').forEach(x=>x.onclick=()=>{const n=x.dataset.dc;set({devCat:state.devCat===n?null:n});update();if(state.devCat)toast(`地图已高亮“${n}”异常设备（州市以上按数量聚合）`)})}
function statPanel(){const c=state.topic;const s=alarmStat(c,inScope);const max=Math.max(...STG.map(k=>s.g[k]));const col={待核实:'#ffc53d','待派发/待接收':'#ff8a3d',处理中:'#3d8ff0',待复核:'#4fd8ff',已闭环:'#2fd39a'};
  $('#pStB').innerHTML=`<div class="stc"><div class="rate">${ring(s.rate,{size:104,stroke:9,color:'#2fd39a',label:s.rate.toFixed(1)+'%',sub:'闭环率'})}<span class="mut">${s.closed}/${s.total} 条</span></div>
    <div class="sb">${STG.map(k=>`<div class="sbr ck ${state.stg===k?'on':''}" data-st="${k}"><span class="n">${k}</span><span class="b"><i style="width:${Math.max(2,s.g[k]/max*100)}%;background:linear-gradient(90deg,${col[k]}44,${col[k]})"></i></span><b class="num">${s.g[k]}</b></div>`).join('')}
    <div class="sbr ck ovr" data-st="超时"><span class="n">超时未闭环</span><span class="b"><i style="width:${Math.max(2,s.over/max*100)}%;background:linear-gradient(90deg,#ff4d4f44,#ff4d4f)"></i></span><b class="num">${s.over}</b></div></div></div>
    <div class="mut fn" title="状态互斥；超时为未闭环中的超时部分；升级为重大事件的告警在事件关闭前计入处理中">${scopeName()} · 本月 · 按事件编号去重 · 状态互斥</div>`;
  $$('#pStB [data-st]').forEach(x=>x.onclick=()=>{const k=x.dataset.st;if(k==='超时'){alarmList('超时未闭环告警',ALARMS.filter(a=>a.over&&isOpen(a)&&a.cat===c&&inScope(a.site)));return}set({stg:state.stg===k?null:k});update()})}
function majorPanel(){const c=state.topic;const fire=c==='fire';const M=MAJOR.filter(m=>m.cat===c&&inScope(m.site));const act=M.filter(m=>m.state!=='已归档');const done=M.filter(m=>m.state==='已归档');
  const started=act.filter(m=>!/待确认/.test(m.state));
  const cnt=[['在办',act.length],...(fire?[['待确认/待启动',act.filter(m=>/待确认/.test(m.state)).length]]:[]),['响应中',started.length],['现场处置中',act.filter(m=>/现场/.test(m.state)).length],['已控制/待复核',act.filter(m=>/控制|复核/.test(m.state)).length],['本月已完成',done.length]];
  $('#pMjB').innerHTML=`<div class="mjn">${cnt.map(([n,v],i)=>`<div><b class="num" style="color:${i===0&&v?'#ff6b6b':'#e6f0ff'}">${v}</b><span>${n}</span></div>`).join('')}</div><div class="mjl">
    ${act.length?act.map(m=>`<div class="mji ${/待确认/.test(m.state)?'pend':''} ck" data-m="${m.id}"><div class="r1"><span class="tag ${/待确认/.test(m.state)?'lv2':'lv1'}">${m.lvl}</span><b>${esc(m.name)}</b><span class="stt">${m.state}</span></div>
      <div class="r2">${esc(m.type)} · ${fmtT(m.t)} · ${esc(siteUnit2(m.site))}</div><div class="r2">指挥：${esc(m.lead)}</div>${fire&&m.force!=='—'?`<div class="r2">力量：${esc(m.force)}</div>`:''}<div class="r2 p">进展：${esc(m.progress)}</div></div>`).join(''):`<div class="none">${fire?'当前无在办重大火灾应急事件':'当前无在办安防应急事件'}</div>`}
    ${done.map(m=>`<div class="mji done ck" data-m="${m.id}"><div class="r1"><span class="tag ok">已归档</span><b>${esc(m.name)}</b></div><div class="r2">${esc(m.type)} · ${fmtT(m.t)} · ${esc(m.lvl)}</div></div>`).join('')}</div>`;
  $$('#pMjB [data-m]').forEach(x=>x.onclick=()=>majorDetail(MAJOR.find(m=>m.id===x.dataset.m)))}
const siteUnit2=s=>COUNTIES[s.ki].name.replace(/区|县|市$/,'')+'供电局 · '+s.name;

/* ======================= 安防：中下 ======================= */
function pePanel(){const all=ALARMS.filter(a=>a.cat==='sec'&&inScope(a.site));
  const items=[['user','陌生人闯入',a=>a.type==='陌生人员或异常人员'],['door','未授权/异常通行',a=>a.type==='人员异常通行/未授权通行'],['clock','超时滞留',a=>a.type==='重点区域超时滞留'],['car','异常车辆通行',a=>a.type==='车辆异常通行'],['shield','门禁异常事件',a=>/门禁|尾随/.test(a.name)]];
  const V=items.map(([i,n,f])=>{const L=all.filter(f);return{i,n,L,o:L.filter(isOpen).length}});const ver=all.filter(a=>a.status==='待核实').length;
  $('#pPeB').innerHTML=`<div class="pe5">${V.map((x,k)=>`<div class="pei ck" data-k="${k}"><i class="tic">${ic(x.i,16)}</i><b class="num">${x.L.length}</b><span>${x.n}</span><em>未闭环 ${x.o}</em></div>`).join('')}</div>
    <div class="pe-b"><div class="pe-v ck" data-k="ver">${ring(ver,{size:64,stroke:6,color:'#ffc53d',label:ver,max:Math.max(ver,8)})}<div><span>当前待核实异常</span><em>点击查看</em></div></div><div class="pe-r">${barList(V.map((x,i)=>[x.n,x.L.length,PAL[i]]).sort((a,b)=>b[1]-a[1]).slice(0,3),{unit:'条',cls:'xs'})}</div></div>`;
  $$('#pPeB [data-k]').forEach(x=>x.onclick=()=>{const k=x.dataset.k;if(k==='ver')alarmList('当前待核实安防异常',all.filter(a=>a.status==='待核实'));else alarmList(`${V[+k].n}（本月）`,V[+k].L)})}
function inspCommon(c,el){const k=SITES.filter(inScope).length/SITES.length;const I=INSP[c];const plan=Math.max(1,Math.round(I.plan*k)),done=Math.round(plan*I.done/I.plan);const src=I.src.map(v=>Math.round(v*k));
  const names=c==='sec'?['人工巡检','视频智能巡检','机器狗/无人机']:['人工消防巡检','视频智能巡检','机器狗参与'];
  return{plan,done,src,names}}
function inspPanel(){const c='sec';const I=inspCommon(c);const found=ALARMS.filter(a=>a.cat===c&&inScope(a.site)&&(a.robot||/巡检|视频智能/.test(a.src)));const todo=found.filter(a=>/待复核|处理中|待接收/.test(a.status)).length;
  $('#pInB').innerHTML=`<div class="ins"><div class="ins-r">${ring(pct(I.done,I.plan),{size:92,stroke:8,color:'#4fd8ff',label:pct(I.done,I.plan).toFixed(1)+'%',sub:'完成率'})}</div><div class="ins-g">
    <div class="ck" data-k="t"><span>巡检计划</span><b class="num">${fmtN(I.plan)}</b></div><div class="ck" data-k="t"><span>已完成</span><b class="num">${fmtN(I.done)}</b></div><div class="ck" data-k="f"><span>发现安防异常</span><b class="num" style="color:#ffc53d">${found.length}</b></div><div class="ck" data-k="f"><span>待整改/复核</span><b class="num" style="color:#ff8a3d">${todo}</b></div></div></div>
    <div class="srcb">${I.src.map((v,i)=>`<i style="flex:${v};background:${PAL[[0,2,1][i]]}" data-tip="${I.names[i]}|${v} 项"></i>`).join('')}</div><div class="dlg sm">${I.src.map((v,i)=>`<span><i style="background:${PAL[[0,2,1][i]]}"></i>${I.names[i]} <b class="num">${v}</b></span>`).join('')}</div>`;
  $$('#pInB [data-k]').forEach(x=>x.onclick=()=>x.dataset.k==='t'?taskList('安防巡检任务清单',inspTasks('sec').filter(t=>inScope(t.s))):alarmList('巡检发现的安防异常',found))}

/* ======================= 消防：左下 / 中下 ======================= */
function fireInsp(){const I=inspCommon('fire');const H=FIRE_HZ.filter(h=>inScope(h.site));const todo=H.filter(h=>/待整改|待复核/.test(h.st)).length,over=H.filter(h=>h.st==='超期未整改').length;
  $('#pInB').innerHTML=`<div class="fins"><div class="ck" data-k="t"><span>巡检计划</span><b class="num">${fmtN(I.plan)}</b></div><div class="ck" data-k="t"><span>已完成</span><b class="num">${fmtN(I.done)}</b></div><div><span>完成率</span><b class="num" style="color:#2fd39a">${pct(I.done,I.plan).toFixed(1)}<small>%</small></b></div>
    <div class="ck" data-k="h"><span>发现隐患</span><b class="num">${H.length}</b></div><div class="ck" data-k="h2"><span>待整改/复核</span><b class="num" style="color:#ffc53d">${todo}</b></div><div class="ck" data-k="h3"><span>超期未整改</span><b class="num" style="color:#ff6b6b">${over}</b></div></div>
    <div class="srcb">${I.src.map((v,i)=>`<i style="flex:${v};background:${PAL[[0,2,1][i]]}" data-tip="${I.names[i]}|${v} 项"></i>`).join('')}</div><div class="dlg sm">${I.src.map((v,i)=>`<span><i style="background:${PAL[[0,2,1][i]]}"></i>${I.names[i]} <b class="num">${v}</b></span>`).join('')}</div>`;
  $$('#pInB [data-k]').forEach(x=>x.onclick=()=>{const k=x.dataset.k;if(k==='t')taskList('消防巡检任务清单',inspTasks('fire').filter(t=>inScope(t.s)));else hazardList(k==='h'?'巡检发现的消防隐患':k==='h2'?'待整改/待复核隐患':'超期未整改隐患',k==='h'?H:k==='h2'?H.filter(h=>/待整改|待复核/.test(h.st)):H.filter(h=>h.st==='超期未整改'))})}
function waterPanel(){const w=waterStat(inScope);const blk=(i,n,a,b,la,lb,k,clr)=>`<div class="wb ck" data-k="${k}"><i class="tic" style="color:#38c8ff">${ic(i,18)}</i><div><span>${n}</span><div class="wv"><b class="num">${a}</b><em>${la}</em><b class="num" style="color:${b?clr:'#2fd39a'}">${b}</b><em>${lb}</em></div></div></div>`;
  $('#pWaB').innerHTML=`<div class="wat"><div class="wg">${blk('water','水池/水箱液位',w.tank-w.tankAb,w.tankAb,'正常','异常','tank','#ff4d4f')}${blk('chart','管网压力监测',w.pipe-w.pipeAb,w.pipeAb,'正常','异常','pipe','#ff4d4f')}${blk('cube','消防水泵',w.pumpRun,w.pumpFault,'运行','故障','pump','#ff4d4f')}
    <div class="wb ck" data-k="al"><i class="tic" style="color:#ff8a3d">${ic('alert',18)}</i><div><span>水系统异常告警</span><div class="wv"><b class="num" style="color:#ffc53d">${w.alarms}</b><em>未闭环</em><b class="num">${w.month}</b><em>本月</em></div></div></div></div>
    <div class="wr">${ring(w.mon.rate,{size:88,stroke:7,color:'#38c8ff',label:w.mon.rate.toFixed(1)+'%',sub:'监测点在线'})}<span class="mut">${w.mon['在线']}/${w.mon.tot} 点</span></div></div>
    <div class="mut fn">液位、压力阈值以设备接口与设计参数为准；点击查看近 24 小时趋势与水泵状态。</div>`;
  $$('#pWaB [data-k]').forEach(x=>x.onclick=()=>{const k=x.dataset.k;if(k==='al')alarmList('消防水系统异常告警（未闭环）',[...w.A.tank,...w.A.pipe,...w.A.pump]);else waterDetail(k,w.A[k])})}
function keyPanel(){const k=keyStat(inScope);const it=(n,v,key,clr)=>`<div class="ki ${key?'ck':''}" ${key?`data-k="${key}"`:''}><span>${n}</span><b class="num" style="${clr?`color:${clr}`:''}">${v}</b></div>`;
  $('#pKpB').innerHTML=`<div class="kp3"><div class="kc"><div class="kh">${ic('eye',15)}重点防火部位</div>${it('重点部位',fmtN(k.parts))}${it('烟雾/温度异常',k.partAb,'part','#ff8a3d')}${it('视频烟火识别',k.video,'video','#ffc53d')}${it('待核实告警',k.verify,'verify','#ffc53d')}</div>
    <div class="kc"><div class="kh">${ic('bolt',15)}电气火灾/可燃气体</div>${it('剩余电流异常',k.leak,'leak','#ff8a3d')}${it('线路温度异常',k.wire,'wire','#ff8a3d')}${it('可燃气体异常',k.gas,'gas','#ff8a3d')}${it('超阈值监测点',k.over,'el','#ff4d4f')}</div>
    <div class="kc ess"><div class="kh">${ic('battery',15)}储能设施消防</div>${it('储能站',k.ess)}${it('舱/簇',`${k.cab}/${fmtN(k.clu)}`)}${it('温度异常',k.tempAb,'es','#ff4d4f')}${it('烟雾异常',k.smokeAb,'es','#ff8a3d')}<button class="abtn sm" data-k="drill">站 › 舱 › 簇 › 传感器</button></div></div>`;
  const A=k.A;$$('#pKpB [data-k]').forEach(x=>x.onclick=()=>{const t=x.dataset.k;const all=ALARMS.filter(a=>a.cat==='fire'&&inScope(a.site));
    if(t==='drill')essDrill();else if(t==='part')alarmList('重点防火部位烟雾/温度异常',A.part);else if(t==='video')alarmList('视频烟火识别告警（本月）',all.filter(a=>/视频烟火/.test(a.name)));else if(t==='verify')alarmList('待核实消防告警',all.filter(a=>a.status==='待核实'));
    else if(t==='leak')alarmList('剩余电流异常',A.el.filter(a=>/剩余/.test(a.name)));else if(t==='wire')alarmList('线路温度异常',A.el.filter(a=>/线路/.test(a.name)));else if(t==='gas')alarmList('可燃气体浓度异常',A.gas);else if(t==='el')alarmList('超阈值监测点（电气/气体）',[...A.el,...A.gas]);else alarmList('储能设施温度/烟雾异常',A.es)})}

/* ======================= 重大事件置顶（关闭 / 处置 / 忽略） ======================= */
function pinMajors(){const c=topicCat();const M=MAJOR.filter(m=>m.state!=='已归档'&&!m.ignored&&(!c||m.cat===c)&&inScope(m.site));if(!M.length)return'';
  return`<div class="mjpin"><div class="mp-h">${ic('siren',14)}重大事件 <b class="num">${M.length}</b><em>置顶 · 需处置决策</em></div>${M.map(m=>{const min=Math.round((NOW-m.t)/60000);return`<div class="mp ${/待确认/.test(m.state)?'pend':''}" data-pm="${m.id}">
    <div class="mp-t"><span class="tag ${/待确认/.test(m.state)?'lv2':'lv1'}">${m.lvl}</span><b>${esc(m.name)}</b></div>
    <div class="mp-s"><span>${m.cat==='fire'?'消防':'安防'} · ${esc(m.state)} · 已持续 ${min>600?Math.round(min/60)+' 小时':min+' 分钟'}</span>
    <span class="mp-b"><button class="mb pri" data-act="do">处置</button><button class="mb" data-act="close">关闭</button><button class="mb" data-act="ign">忽略</button></span></div></div>`}).join('')}</div>`}
function bindPin(B){$$('[data-pm]',B).forEach(row=>{const m=MAJOR.find(x=>x.id===row.dataset.pm);
  row.onclick=e=>{const b=e.target.closest('[data-act]');if(!b){set({city:m.site.ci,county:m.site.ki,site:m.site});siteCard($('#scard'),m.site,{cat:topicCat(),onEnter:ctx.enterSite});return}
    const act=b.dataset.act;if(act==='do')return majorDetail(m);
    if(!role().dispatch)return toast('当前角色无处置决策权限');
    const close=act==='close';const md=modal({title:`${close?'关闭':'忽略'}重大事件 <span class="simtag">模拟操作</span>`,width:600,body:`<div class="confirm">${esc(m.name)}<div class="mut" style="margin-top:4px">${esc(m.state)} · ${esc(m.progress)}</div></div>
      <div class="form" style="margin-top:12px"><label class="full">${close?'关闭说明（必填）':'忽略原因（必填）'}<textarea id="mjWhy" rows="3" placeholder="${close?'例如：火情已受控，现场复核完毕，转入调查归档':'例如：经核实为重复上报，已并入其他事件'}"></textarea></label></div>
      <div class="warn-box">${close?'关闭后事件转为“已归档”，从置顶列表移除，处置记录保留。':'忽略仅从大屏置顶列表移除，事件仍在处置工作台中跟踪。'}</div>`,foot:`<button class="abtn" data-mx>取消</button><button class="abtn pri" id="mjOk">确认${close?'关闭':'忽略'}</button>`});
    $('#mjOk',md).onclick=()=>{const why=$('#mjWhy',md).value.trim();if(!why)return toast(`请填写${close?'关闭说明':'忽略原因'}`);
      if(close){m.state='已归档';m.progress=`已关闭：${why}`;const i=m.tl.findIndex(x=>x[0]==null);if(i>=0)m.tl[i]=[Math.round((Date.now()-m.t)/60000),`${role().user}（${role().name}）`,why]}else{m.ignored=true;m.ignoreWhy=why}
      md.close();toast(`模拟操作：已${close?'关闭':'忽略'}“${m.name}”`);update()}}})}

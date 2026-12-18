// 三个专题：综合态势 / 安防态势 / 消防态势
import {SITES,CITIES,COUNTIES,ALARMS,DEVICES,MAJOR,ROBOT,DEV_CATS,DST,DSTC,SEC_TYPES,FIRE_TYPES,LVN,LVC,STG,ST_GROUP,isOpen,alarmStat,devStat,trend,robotAlarms,resource,NOW} from './model.js';
import {HZ} from './data.js';
import {state,set,inScope,inArea,topicCat,scopeName,role} from './state.js';
import {$,$$,esc,fmtT,fmtN,pct,lvTag,tag,stTag,lineBars,hbars,modal,toast} from './ui.js';
import {mountMap,riskAlarms,levelCounts} from './map2d.js';
import {alarmDetail,deviceDetail,deviceList,alarmList,robotDrawer,majorDetail,siteCard,riskCard,videoModal,PLAT} from './detail.js';
const catN=c=>c==='sec'?'安防':c==='fire'?'消防':'安防 + 消防';
const P=(id,title,ex,body,cls='')=>`<div class="panel ${cls}" id="${id}"><div class="ph"><h2>${title}</h2><div class="ex">${ex||''}</div></div><div class="pb" id="${id}B">${body||''}</div></div>`;
const seg=(name,items,on)=>`<div class="seg" data-seg="${name}">${items.map(([k,l])=>`<button data-k="${k}" class="${k===on?'on':''}">${l}</button>`).join('')}</div>`;
const tile=(l,v,u,s,k,tone='')=>`<div class="tl ${tone} ${k?'ck':''}" ${k?`data-k="${k}"`:''}><div class="l">${l}</div><div class="v num">${v}<small>${u}</small></div>${s?`<div class="s">${s}</div>`:''}</div>`;
let ctx={};export function setCtx(c){ctx=c}

/* ======================= 布局 ======================= */
export function render(main){const t=state.topic;
  if(t==='all'){main.className='lay-all';main.innerHTML=`<section class="col">${P('pSum','全域安消运行摘要','',`<div id="res"></div><div class="sub-h"><span>安消运行总览</span>${seg('sumTab',[['sec','安防'],['fire','消防']],state.sumTab)}</div><div id="ovw"></div>`)}${P('pRob','巡检机器人运行情况','<span class="ref">本月 · 演示数据</span>')}</section>
    <section class="col">${P('pKpi','全域核心指标','<span class="ref" id="kpiRef"></span>')}${mapPanel()}${P('pDev','安防与消防设备运行态势',legend())}</section>
    <section class="col">${P('pAl','实时告警与隐患播报',seg('alTab',[['alarm','实时告警'],['hz','隐患整改']],state.alTab||'alarm'))}${P('pSt','告警处置态势',seg('stTab',[['','全部'],['sec','安防'],['fire','消防']],state.stTab||''))}</section>`}
  else{main.className='lay-topic';const N=catN(t);main.innerHTML=`<div class="band" id="band"></div><section class="col">${P('pTr',N+'告警趋势与类型构成','<span class="ref">近 6 个月 · 本月截至当日</span>')}${P('pDv',N+'设备运行状态','<span class="ref">点击数量看清单</span>')}
      ${t==='sec'?P('pPe','人员与出入口安全态势','<span class="ref">本月</span>'):P('pPe','消防水与重点部位态势','<span class="ref">当前</span>')}${P('pIn',N+'巡检执行态势','<span class="ref">本月 · 演示数据</span>')}</section>
    <section class="col">${mapPanel()}</section>
    <section class="col">${P('pAl','实时'+N+'告警',`<span class="ref">按等级、状态排序</span>`)}${P('pSt',N+'告警闭环处置态势','')}${P('pMj','重大'+N+'事件响应态势','')}</section>`}
  mountAll()}
const legend=()=>`<div class="dlg">${DST.map(k=>`<span><i style="background:${DSTC[k]}"></i>${k}</span>`).join('')}</div>`;
function mapPanel(){return`<div class="panel" id="pMap"><div class="ph"><div class="ph-l"><h2>安消场所及风险防控地图</h2><div class="crumb" id="crumb"></div><span class="hint">省 › 州市 › 县区 › 场所 逐级穿透</span></div><div class="ex" id="mapEx"></div></div>
  <div class="pb" style="padding:0"><div id="mapBody" style="position:absolute;inset:0"></div><div id="twinBody" style="position:absolute;inset:0;display:none"></div>
  <div class="ov lgd" id="lgd"></div><div class="ov lyr" id="lyr" style="display:none"></div><div class="mjc" id="mjc"></div><div class="scard" id="scard"></div><div class="filt" id="filt"></div></div></div>`}

/* ======================= 挂载 ======================= */
function mountAll(){const t=state.topic;
  mountMap($('#mapBody'),{onSite:(s,d)=>{if(d)return deviceDetail(d);siteCard($('#scard'),s,{cat:topicCat(),onEnter:ctx.enterTwin})},onMajor:m=>majorDetail(m)});
  $$('[data-seg]').forEach(g=>g.onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=g.dataset.seg;state[k]=b.dataset.k;$$('button',g).forEach(x=>x.classList.toggle('on',x===b));
    if(k==='stTab'){set({catF:b.dataset.k||null})}update()});
  if(t!=='all'){const L=t==='sec'?['视频监控设备','门禁/道闸设备','周界防护设备','人员识别设备','车辆识别设备']:['火灾报警设备','消防水系统设备','储能消防设备','电气火灾监测设备'];
    $('#lyr').style.display='';$('#lyr').innerHTML=`<div class="t">设备图层 <span class="mut">县区级显示点位</span></div>${L.map(c=>`<label><input type="checkbox" data-ly="${c}" ${state.layers[c]?'checked':''}>${c.replace('设备','')}</label>`).join('')}`;
    $$('[data-ly]').forEach(i=>i.onchange=()=>{state.layers[i.dataset.ly]=i.checked;set({layers:{...state.layers}});if(i.checked&&state.county==null)toast('请下钻至县区查看设备点位；州市及以上按数量聚合')})}
  update()}

/* ======================= 刷新 ======================= */
export function update(){const t=state.topic;crumb();filters();legendBox();majorCard();if(t==='all'){sumPanel();robotPanel();kpiPanel();devPanel()}else{band();trendPanel();devStatus();pePanel();inspPanel();majorPanel()}alarmPanel();statPanel()}
function crumb(){const parts=[['全省','top']];if(state.city!=null)parts.push([CITIES[state.city].name,'city']);if(state.county!=null)parts.push([COUNTIES[state.county].name,'county']);if(state.site)parts.push([state.site.name,'site']);
  $('#crumb').parentElement.classList.toggle('deep',parts.length>2);$('#crumb').innerHTML=parts.map(([n,k],i)=>i===parts.length-1?`<span class="cur">${esc(n)}</span>`:`<button data-cr="${k}">${esc(n)}</button>`).join(' › ');
  $$('[data-cr]').forEach(b=>b.onclick=()=>{ctx.exitTwin&&ctx.exitTwin();const k=b.dataset.cr;set(k==='top'?{city:null,county:null,site:null}:k==='city'?{county:null,site:null}:{site:null})})}
function filters(){const f=[];if(state.lv)f.push([LVN[state.lv],'lv']);if(state.stg)f.push([state.stg,'stg']);if(state.type)f.push([state.type,'type']);if(state.devCat)f.push([state.devCat+' 异常','devCat']);
  $('#filt').innerHTML=f.length?`<span class="mut">筛选</span>${f.map(([n,k])=>`<button data-fx="${k}">${esc(n)} ×</button>`).join('')}<button data-fx="all" class="clr">清除</button>`:'';
  $$('[data-fx]').forEach(b=>b.onclick=()=>{const k=b.dataset.fx;set(k==='all'?{lv:null,stg:null,type:null,devCat:null}:{[k]:null});update()})}
function legendBox(){const c=levelCounts();$('#lgd').innerHTML=`<div class="t">风险等级 <span class="mut">点击筛选</span></div>${[1,2,3,4].map(l=>`<button class="lg ${state.lv===l?'on':''} ${state.lv&&state.lv!==l?'dim':''}" data-lv="${l}"><i style="background:${LVC[l]}"></i>${LVN[l]}<b class="num">${c[l]}</b></button>`).join('')}`;
  $$('[data-lv]').forEach(b=>b.onclick=()=>{set({lv:state.lv===+b.dataset.lv?null:+b.dataset.lv});update()})}
function majorCard(){const M=MAJOR.filter(m=>m.state!=='已归档'&&(!topicCat()||m.cat===topicCat())&&inArea(m.site));const el=$('#mjc');if(!M.length||state.view==='twin'){el.style.display='none';return}const m=M[0];const min=Math.round((NOW-m.t)/60000);el.style.display='';
  el.innerHTML=`<div class="mh"><span class="lvb">${m.lvl}</span><b>重大事件 · ${esc(m.type)}</b><span class="mut">系统直推决策层</span></div><div class="brief">${esc(m.site.name)} · 3# 储能舱 T-0312 · ${esc(m.state)} · 已持续 <b class="num">${min}</b> 分钟</div>
    <div class="row2"><button class="abtn sm" data-mjd>处置全过程</button><button class="abtn sm" data-mjv>现场画面</button><a class="abtn sm" href="${PLAT}#/emergency/command">处置单</a></div>`;
  el.querySelector('[data-mjd]').onclick=()=>majorDetail(m);el.querySelector('[data-mjv]').onclick=()=>(videoModal({site:m.site,area:'储能舱区',hot:true,alarm:ALARMS.find(a=>a.id===m.alarmId)}))}
const goPlat=(n,route)=>{const m=modal({title:`${n}明细`,width:560,body:`<div style="line-height:1.8">驾驶舱只展示${n}总览。${n}的详细台账、增删改与流水记录，请进入后台管理平台查看。</div>`,foot:`<button class="abtn" data-mx>关闭</button><a class="abtn pri" href="${PLAT}#/${route}">进入后台管理平台</a>`})};

/* ----- 综合：人财物 + 安消运行总览 ----- */
function sumPanel(){const r=resource(inScope);
  $('#res').innerHTML=`<div class="res3">${[['人员','people','ops/people',`<b class="num">${fmtN(r.people)}</b><small>人</small>`,`资质异常 <em>${r.qual}</em> · 证书临期 <em>${r.certSoon}</em>`],
    ['财产','prop','ops/prop',`<b class="num">${fmtN(r.prop.key)}</b><small>台重点设备</small>`,`变电站 ${r.prop.sub} · 储能站 ${r.prop.ess} · 主变 ${r.prop.trans}`],
    ['物资','mat','ops/material',`<b class="num">${fmtN(r.mat.安保+r.mat.劳保+r.mat.消防)}</b><small>件</small>`,`安保 ${fmtN(r.mat.安保)} · 劳保 ${fmtN(r.mat.劳保)} · 消防 ${fmtN(r.mat.消防)}`]].map(([n,k,rt,v,s])=>`<div class="rc ck" data-rt="${rt}" data-n="${n}"><div class="l">${n}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join('')}</div>`;
  $$('[data-rt]').forEach(x=>x.onclick=()=>goPlat(x.dataset.n,x.dataset.rt));
  const c=state.sumTab;const a=alarmStat(c,inScope),d=devStat(c,inScope),tr=trend(c,inScope);
  $('#ovw').innerHTML=`<div class="tiles3">${tile(`本月${catN(c)}告警`,a.total,'条',`未闭环 ${a.open}`,'go')}${tile('处置闭环率',a.rate.toFixed(1),'%',`${a.closed}/${a.total}`,'go','good')}${tile(`${catN(c)}设备在线率`,d.rate.toFixed(1),'%',`${fmtN(d['在线'])}/${fmtN(d.tot)}`,'go')}</div><div id="ovTr"></div>`;
  const hh=$('#pSumB').clientHeight-$('#res').offsetHeight-$('#ovw .tiles3').offsetHeight-52;lineBars($('#ovTr'),{...tr,h:Math.max(110,Math.min(200,hh)),color:c==='sec'?'#338ced':'#e76624'});$$('#ovw [data-k]').forEach(x=>x.onclick=()=>ctx.setTopic(c))}

/* ----- 综合：巡检机器人 ----- */
function robotPanel(){const R=ROBOT,dA=robotAlarms('dog'),uA=robotAlarms('uav'),all=[...dA,...uA];const ty={};all.forEach(a=>ty[a.type]=(ty[a.type]||0)+1);
  const top=Object.entries(ty).sort((a,b)=>b[1]-a[1]).slice(0,4);const dRate=pct(R.save.dayActual,R.save.dayTarget),mRate=pct(R.save.moneyActual,R.save.moneyTarget);
  $('#pRobB').innerHTML=`<div class="rb2">${[['dog','机器狗',R.dog,dA],['uav','无人机',R.uav,uA]].map(([k,n,x,A])=>`<div class="rbc ck" data-rb="${k}"><div class="rh"><b>${n}</b><span class="mut">在管 ${x.fleet} 台 · 在线 ${x.online}</span><span class="go">›</span></div>
    <div class="rr"><div><span class="mut">任务完成</span><b class="num">${x.done}<small>/${x.task}</small></b></div><div><span class="mut">发现告警</span><b class="num" style="color:#fcc451">${A.length}</b></div><div><span class="mut">覆盖点位</span><b class="num">${fmtN(x.points)}</b></div></div></div>`).join('')}</div>
    <div class="val"><div class="vh"><span>发现了多少问题</span><b class="num">${all.length}</b><small>条标准告警</small></div>${top.map(([t,n])=>`<div class="hb sm"><span class="n">${esc(t)}</span><span class="b"><i style="width:${n/top[0][1]*100}%"></i></span><b class="num">${n}</b></div>`).join('')}</div>
    <div class="val"><div class="vh"><span>减少了多少人工投入</span></div>
      <div class="gl"><span>人工投入减少</span><div class="gb"><i style="width:${Math.min(100,dRate)}%"></i></div><b class="num">${fmtN(R.save.dayActual)}</b><small>/ 目标 ${fmtN(R.save.dayTarget)} 人天 · ${dRate.toFixed(1)}%</small></div>
      <div class="gl"><span>减少人员支出</span><div class="gb"><i style="width:${Math.min(100,mRate)}%;background:#00a888"></i></div><b class="num">${R.save.moneyActual}</b><small>/ 目标 ${R.save.moneyTarget} 万元 · ${mRate.toFixed(1)}%</small></div>
      <div class="mut fn">识别准确率 ${R.save.acc}% · 节省金额与准确率口径待业务确认</div></div>`;
  $$('[data-rb]').forEach(x=>x.onclick=()=>robotDrawer(x.dataset.rb))}

/* ----- 综合：核心指标 ----- */
function kpiPanel(){const S=SITES.filter(inScope);const s=alarmStat('sec',inScope),f=alarmStat('fire',inScope);const all=ALARMS.filter(a=>inScope(a.site));const lv1=all.filter(a=>isOpen(a)&&a.lv===1).length,open=all.filter(isOpen).length;
  const hz=HZ.filter(h=>inScope(h.site)).length;const rb=all.filter(a=>a.robot).length;
  $('#kpiRef').textContent=`${scopeName()} · 本月为 ${NOW.getMonth()+1} 月 1 日至今`;
  $('#pKpiB').innerHTML=`<div class="kpis5">${tile('纳入管理的安消场所',S.length,'个',`${new Set(S.map(x=>x.ci)).size} 州市 · ${new Set(S.map(x=>x.ki)).size} 县区`,'site')}
    <div class="tl ck wide" data-k="evt"><div class="l">本月标准告警事件</div><div class="v num"><span style="color:#7fb6f2">${s.total}</span><small>安防</small> <span style="color:#f7a57d">${f.total}</span><small>消防</small></div><div class="s">闭环率 安防 ${s.rate.toFixed(1)}% · 消防 ${f.rate.toFixed(1)}% · 巡检发现 ${rb} 条</div></div>
    ${tile('当前重大风险',lv1,'处','点击在地图中筛选','lv1',lv1?'crit':'')}${tile('当前待处置告警',open,'条',`待核实/派发 ${all.filter(a=>/待核实|待派发|待接收/.test(a.status)).length} · 处理中/复核 ${all.filter(a=>/处理中|待复核/.test(a.status)).length}`,'open','warn')}${tile('待整改隐患',hz,'项','点击查看隐患整改','hz')}</div>`;
  $$('#pKpiB [data-k]').forEach(x=>x.onclick=()=>{const k=x.dataset.k;if(k==='lv1'){set({lv:1});update()}else if(k==='open'){set({lv:null,stg:null,type:null});state.alTab='alarm';update()}else if(k==='hz'){state.alTab='hz';$$('[data-seg="alTab"] button').forEach(b=>b.classList.toggle('on',b.dataset.k==='hz'));alarmPanel()}
    else if(k==='evt')alarmList(`本月标准告警事件（${scopeName()}）`,all);else set({lv:null,stg:null,type:null,devCat:null,city:null,county:null,site:null})})}

/* ----- 设备运行态势（综合：安防 + 消防） ----- */
function devRows(cat,cols=1){return DEV_CATS[cat].map(([c])=>{const d=devStat(cat,inScope,c);return`<div class="drow ${d['告警']?'hl':''}"><span class="nm ck" data-dc="${cat}|${c}" title="在地图中高亮该类异常设备">${c.replace('设备','')}</span><div class="stack">${DST.filter(k=>d[k]).map(k=>`<i style="flex:${Math.max(d[k],d.tot*.012)};background:${DSTC[k]}" data-ds="${cat}|${c}|${k}" data-tip="${c} · ${k}|${fmtN(d[k])} 台（${pct(d[k],d.tot).toFixed(1)}%）"></i>`).join('')}</div><span class="rt">在线率 <b class="num">${d.tot?d.rate.toFixed(1)+'%':'—'}</b></span></div>`}).join('')}
function bindDev(root){$$('[data-ds]',root).forEach(x=>x.onclick=()=>{const[cat,c,k]=x.dataset.ds.split('|');deviceList(`${c} · ${k}`,DEVICES.filter(d=>d.cat===cat&&d.c===c&&d.st===k&&inScope(d.site)))});
  $$('[data-dc]',root).forEach(x=>x.onclick=()=>{const[cat,c]=x.dataset.dc.split('|');set({devCat:state.devCat===c?null:c});update();if(state.devCat)toast(`地图已按“${c}”异常数量聚合显示，下钻至县区可见点位`)})}
function devPanel(){const s=devStat('sec',inScope),f=devStat('fire',inScope);
  $('#pDevB').innerHTML=`<div class="dev2"><div><div class="dh">安防设备 <b class="num">${fmtN(s.tot)}</b> 台 · 在线率 <b class="num">${s.rate.toFixed(1)}%</b></div>${devRows('sec')}</div><div><div class="dh">消防设备 <b class="num">${fmtN(f.tot)}</b> 台 · 在线率 <b class="num">${f.rate.toFixed(1)}%</b></div>${devRows('fire')}</div></div>`;bindDev($('#pDevB'))}

/* ----- 告警列表（综合/专题共用） ----- */
function listAlarms(){const c=topicCat()||state.catF;let L=ALARMS.filter(a=>(!c||a.cat===c)&&inScope(a.site)&&(!state.lv||a.lv===state.lv)&&(!state.type||a.type===state.type));
  L=state.stg?L.filter(a=>ST_GROUP[a.status]===state.stg):L.filter(isOpen);
  return L.sort((x,y)=>x.lv-y.lv||(isOpen(y)-isOpen(x))||(y.over-x.over)||y.t-x.t)}
function alarmPanel(){const B=$('#pAlB');if(state.topic==='all'&&state.alTab==='hz'){const H=HZ.filter(h=>inScope(h.site));
    B.innerHTML=`<div class="alist">${H.map(h=>`<div class="aitem"><div class="r1">${tag(['','一级','二级','三级','四级'][h.lv]+'隐患','lv'+h.lv)}<span class="t">${esc(h.type)}</span><span class="${h.due<0?'over':''}">${h.due<0?'超期 '+(-h.due)+' 天':'剩余 '+h.due+' 天'}</span></div><div class="r2"><span>${esc(h.site.name)}</span><span>整改 ${h.prog}%</span></div></div>`).join('')}</div>`;return}
  const L=listAlarms();const c=topicCat()||state.catF;
  B.innerHTML=`${state.topic!=='all'?`<div class="afl">${sel('type','类型',(c==='sec'?SEC_TYPES:FIRE_TYPES))}${sel('lv','等级',[1,2,3,4],l=>LVN[l])}${sel('stg','状态',STG)}</div>`:''}<div class="alist" id="alist">${L.map(a=>`<div class="aitem ${a.lv===1?'pin':''}" data-a="${a.id}"><div class="r1">${lvTag(a.lv)}<span class="t">${esc(a.name)}</span>${stTag(a.status)}</div>
    <div class="r2"><span>${state.topic==='all'?`<em class="ct ${a.cat}">${catN(a.cat)}</em>`:''}${esc(a.site.name)} · ${esc(a.area)}</span><span class="num">${fmtT(a.t)}</span></div>${a.owner||a.over?`<div class="r3">${a.owner?`责任：${esc(a.ownerUnit)} · ${esc(a.owner)}`:''}${a.over?' <b class="over">已超时</b>':''}</div>`:''}</div>`).join('')||'<div class="empty">当前筛选下无告警</div>'}</div>`;
  $$('#pAlB select').forEach(s=>s.onchange=()=>{const k=s.dataset.f;set({[k]:s.value===''?null:k==='lv'?+s.value:s.value});update()});
  $$('[data-a]',B).forEach(x=>x.onclick=()=>{const a=ALARMS.find(y=>y.id===x.dataset.a);ctx.exitTwin&&ctx.exitTwin();set({city:a.site.ci,county:a.site.ki,site:a.site});riskCard($('#scard'),a);alarmDetail(a)})}
function sel(k,l,opts,fmt=x=>x){return`<label>${l}<select data-f="${k}"><option value="">全部</option>${opts.map(o=>`<option value="${o}" ${state[k]===o?'selected':''}>${esc(fmt(o))}</option>`).join('')}</select></label>`}

/* ----- 告警处置态势（状态分布） ----- */
function statPanel(){const c=state.topic==='all'?(state.stTab||null):state.topic;const s=alarmStat(c,inScope);const max=Math.max(...STG.map(k=>s.g[k]));const col={待核实:'#fbb315','待派发/待接收':'#f18a59',处理中:'#338ced',待复核:'#36c5ff',已闭环:'#0aac23'};
  $('#pStB').innerHTML=`<div class="stc"><div class="rate"><span class="mut">处置闭环率</span><b class="num">${s.rate.toFixed(1)}<small>%</small></b><span class="mut">${s.closed}/${s.total} 条</span></div>
    <div class="sb">${STG.map(k=>`<div class="sbr ck ${state.stg===k?'on':''}" data-st="${k}"><span class="n">${k}</span><span class="b"><i style="width:${Math.max(1.5,s.g[k]/max*100)}%;background:${col[k]}"></i></span><b class="num">${s.g[k]}</b></div>`).join('')}
    <div class="sbr ck ovr ${state.stg==='超时'?'on':''}" data-st="超时"><span class="n">超时未闭环</span><span class="b"><i style="width:${Math.max(1.5,s.over/max*100)}%;background:#dc3c3d"></i></span><b class="num">${s.over}</b></div></div></div>
    <div class="mut fn">统计范围：${scopeName()} · 本月 · ${catN(c)}标准告警事件，按事件编号去重；状态互斥，超时未闭环为未闭环事件中的超时部分。点击状态筛选告警列表。</div>`;
  $$('[data-st]').forEach(x=>x.onclick=()=>{const k=x.dataset.st;if(k==='超时'){alarmList('超时未闭环告警',ALARMS.filter(a=>a.over&&isOpen(a)&&(!c||a.cat===c)&&inScope(a.site)));return}set({stg:state.stg===k?null:k});update()})}

/* ======================= 专题：安防 / 消防 ======================= */
function band(){const c=state.topic,N=catN(c);const s=alarmStat(c,inScope),d=devStat(c,inScope);const all=ALARMS.filter(a=>a.cat===c&&inScope(a.site));const mj=MAJOR.filter(m=>m.cat===c&&m.state!=='已归档'&&inScope(m.site));
  $('#band').innerHTML=[[`本月${N}告警总数`,s.total,'条',`${NOW.getMonth()+1}月1日至今 · 按事件编号去重`,'all'],[`${N}告警处置闭环率`,s.rate.toFixed(1),'%',`已闭环 ${s.closed} / ${s.total}`,'closed','good'],[`${N}设备在线率`,d.rate.toFixed(1),'%',`在线 ${fmtN(d['在线'])} / ${fmtN(d.tot)} 台`,'dev'],
    [`当前待处置${N}告警`,s.open,'条',`待核实/派发 ${s.g['待核实']+s.g['待派发/待接收']} · 处理中/复核 ${s.g['处理中']+s.g['待复核']}`,'open','warn'],[`当前在办重大${N}事件`,mj.length,'起',mj.length?mj[0].state:'当前无在办事件','mj',mj.length?'crit':'']].map(([l,v,u,sub,k,tone])=>tile(l,v,u,sub,k,tone||'')).join('');
  $$('#band [data-k]').forEach(x=>x.onclick=()=>{const k=x.dataset.k;if(k==='all')alarmList(`本月${N}告警（${scopeName()}）`,all);else if(k==='closed'){set({stg:'已闭环'});update()}else if(k==='dev')deviceList(`${N}异常设备`,DEVICES.filter(z=>z.cat===c&&z.st!=='在线'&&inScope(z.site)));
    else if(k==='open'){set({stg:null,lv:null,type:null});update()}else{const m=MAJOR.find(m=>m.cat===c&&m.state!=='已归档');m?majorDetail(m):toast(`当前无在办重大${N}事件`)}})}
function trendPanel(){const c=state.topic;const tr=trend(c,inScope);const types=c==='sec'?SEC_TYPES:FIRE_TYPES;const all=ALARMS.filter(a=>a.cat===c&&inScope(a.site));
  $('#pTrB').innerHTML=`<div id="trC"></div><div id="tyC" class="mt6"></div>`;
  lineBars($('#trC'),{...tr,h:88,color:c==='sec'?'#338ced':'#e76624'});
  hbars($('#tyC'),{items:types.map(t=>[t,all.filter(a=>a.type===t).length]).sort((a,b)=>b[1]-a[1]),color:c==='sec'?'#338ced':'#e76624',active:state.type,onClick:t=>{set({type:state.type===t?null:t});update()}})}
function devStatus(){const c=state.topic;$('#pDvB').innerHTML=`<table class="dt"><thead><tr><th>类别</th><th>总数</th><th>在线</th><th>告警</th><th>故障</th>${c==='fire'?'<th>屏蔽</th>':''}<th>离线</th><th>在线率</th></tr></thead><tbody>${DEV_CATS[c].map(([n])=>{const d=devStat(c,inScope,n);
    return`<tr><td class="ck ${state.devCat===n?'on':''}" data-dc="${n}">${n.replace('设备','')}</td><td class="num">${fmtN(d.tot)}</td>${['在线','告警','故障',...(c==='fire'?['屏蔽']:[]),'离线'].map(k=>`<td class="num ck ${k!=='在线'&&d[k]?'bad-'+k:''}" data-dl="${n}|${k}">${fmtN(d[k])}</td>`).join('')}<td class="num">${d.tot?d.rate.toFixed(1)+'%':'—'}</td></tr>`}).join('')}</tbody></table>`;
  $$('[data-dl]').forEach(x=>x.onclick=()=>{const[n,k]=x.dataset.dl.split('|');deviceList(`${n} · ${k}`,DEVICES.filter(d=>d.cat===c&&d.c===n&&d.st===k&&inScope(d.site)))});
  $$('[data-dc]').forEach(x=>x.onclick=()=>{const n=x.dataset.dc;set({devCat:state.devCat===n?null:n});update();if(state.devCat)toast(`地图已高亮“${n}”异常设备（州市及以上按数量聚合）`)})}
function pePanel(){const c=state.topic;const all=ALARMS.filter(a=>a.cat===c&&inScope(a.site));
  const items=c==='sec'?[['陌生人员告警','陌生人员或异常人员'],['未授权/异常通行','人员异常通行/未授权通行'],['超时滞留','重点区域超时滞留'],['异常车辆通行','车辆异常通行']]:[['消防水系统异常','消防水系统异常'],['储能热失控风险','储能热失控风险'],['电气火灾超限','电气火灾超限'],['可燃气体超限','可燃气体超限']];
  const pend=all.filter(a=>items.some(i=>i[1]===a.type)&&a.status==='待核实').length;
  $('#pPeB').innerHTML=`<div class="pe">${items.map(([n,t])=>{const L=all.filter(a=>a.type===t);return`<div class="pei ck" data-ty="${t}"><span class="mut">${n}</span><b class="num">${L.length}</b><span class="mut">未闭环 ${L.filter(isOpen).length}</span></div>`}).join('')}</div>
    <div class="mut fn">当前待核实 <b style="color:#fcc451">${pend}</b> 条${c==='sec'?' · 人员/车辆标识按权限脱敏显示':' · 储能站簇温最高 52.1℃（呈贡，持续监测）'}</div>`;
  $$('[data-ty]').forEach(x=>x.onclick=()=>alarmList(`${x.querySelector('.mut').textContent}（本月）`,all.filter(a=>a.type===x.dataset.ty)))}
function inspPanel(){const c=state.topic;const k=SITES.filter(inScope).length/SITES.length;const plan=Math.round((c==='sec'?1260:1480)*k),done=Math.round(plan*(c==='sec'?.951:.962));
  const found=ALARMS.filter(a=>a.cat===c&&a.robot&&inScope(a.site));const src=c==='sec'?[['人工巡检',.52],['视频智能巡检',.3],['机器狗/无人机',.18]]:[['人工巡检',.64],['视频智能巡检',.18],['机器狗',.18]];
  $('#pInB').innerHTML=`<div class="tiles4">${tile('巡检计划',fmtN(plan),'项','','')}${tile('已完成',fmtN(done),'项','','')}${tile('完成率',pct(done,plan).toFixed(1),'%','','','good')}${tile('发现异常',found.length,'条',`待整改/复核 ${found.filter(isOpen).length}`,'fd','warn')}</div>
    <div class="srcb">${src.map(([n,p],i)=>`<i style="flex:${p};background:${['#338ced','#00a888','#e76624'][i]}" data-tip="${n}|${Math.round(plan*p)} 项"></i>`).join('')}</div><div class="dlg sm">${src.map(([n,p],i)=>`<span><i style="background:${['#338ced','#00a888','#e76624'][i]}"></i>${n} ${Math.round(plan*p)}</span>`).join('')}</div>`;
  $('#pInB [data-k="fd"]').onclick=()=>alarmList(`巡检发现的${catN(c)}异常`,found)}
function majorPanel(){const c=state.topic,N=catN(c);const M=MAJOR.filter(m=>m.cat===c&&inScope(m.site));const act=M.filter(m=>m.state!=='已归档');const done=M.filter(m=>m.state==='已归档');
  const cnt=[['在办',act.length],['响应中',act.filter(m=>/响应/.test(m.state)).length],['现场处置中',act.filter(m=>/现场/.test(m.state)).length],['已控制/待复核',act.filter(m=>/控制|复核/.test(m.state)).length],['本月已完成',done.length]];
  $('#pMjB').innerHTML=`<div class="mjn">${cnt.map(([n,v])=>`<div><b class="num" style="color:${v&&n!=='本月已完成'?'#ff8a8a':'#e8f0fb'}">${v}</b><span class="mut">${n}</span></div>`).join('')}</div>
    ${act.length?act.map(m=>`<div class="mji ck" data-m="${m.id}"><div class="r1"><span class="tag lv1">${m.lvl}</span><b>${esc(m.name)}</b></div><div class="r2">${esc(m.type)} · ${fmtT(m.t)} · ${esc(m.state)}</div><div class="r2">指挥：${esc(m.lead)}</div><div class="r2">进展：${esc(m.progress)}</div></div>`).join(''):
      `<div class="none">当前无在办${N}应急事件</div>${done.map(m=>`<div class="mji done ck" data-m="${m.id}"><div class="r1"><span class="tag ok">已归档</span><b>${esc(m.name)}</b></div><div class="r2">${esc(m.type)} · ${fmtT(m.t)} · ${esc(m.lvl)}</div></div>`).join('')}`}`;
  $$('[data-m]').forEach(x=>x.onclick=()=>majorDetail(MAJOR.find(m=>m.id===x.dataset.m)))}

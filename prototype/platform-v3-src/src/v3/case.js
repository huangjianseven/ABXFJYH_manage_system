// S06 办理：事件处置台（列表）+ 事件详情（一页完成研判、派单、验收、复核、关单）
import {$,$$,esc,tag,kv,card,steps,mountTable,openModal,openDrawer,closeDrawer,toast,lineChart,fmtT,fmtDT,timeline,tabs} from '../ui.js';
import {role,state,name,NOW,later,camerasOf} from '../store.js';
import {attachVideo,stopAll} from '../video.js';
import {CASES,caseById,STAGES,STAGE_T,FLAG_T,LV,LVT,blockers,counts,elapsed,remain,tl,can,who,pbtn,nid,E_WATER} from '../cases.js';
import {sh,kp,bindKpi,flagTags,empty,updLine} from './kit.js';

const lvTag=l=>tag(LV[l],LVT[l]);
export const stageTag=e=>tag(e.close==='误报结案'?'误报结案':e.stage,e.close==='误报结案'?'neutral':STAGE_T[e.stage]);
/** 当前岗位对该事件的主要动作 */
export function mainAct(e){const s=e.stage;
  if(s==='待核实')return can('verify')?['开始核实','seat']:['查看','view'];
  if(s==='待研判')return can('judge')?['研判','judge']:['查看','view'];
  if(s==='处置中'){if(e.resp&&can('startR'))return['进入应急席','esc'];const t=e.tasks.find(t=>t.st==='待验收');if(t&&can('check'))return['验收','tasks'];if(can('dispatch')&&!e.tasks.length)return['派单','dispatch'];if(can('accept')&&e.tasks.some(t=>t.st!=='已完成'))return['反馈','mobile'];return can('dispatch')?['催办','tasks']:['查看','view']}
  if(s==='待复核')return can('review')?['复核','review']:['查看','view'];return['查看','view']}

/* ======================= 事件处置台 ======================= */
export function casesPage(el,ctx){let f={stage:'',flag:'',lv:'',mine:false,q:''};
  const c=s=>CASES.filter(e=>e.stage===s).length;
  el.innerHTML=sh(ctx,'cases','事件处置台','按风险、剩余时限排序。同一异常只有一个主事件号；信号、预警、任务、隐患、联动、指令、应急均挂在主事件下',updLine('当前存量'))+
    kp([{per:'当前',l:'待核实',v:c('待核实'),u:'个',tone:'warn',click:'待核实'},{per:'当前',l:'待研判',v:c('待研判'),u:'个',tone:'serious',click:'待研判'},{per:'当前',l:'处置中',v:c('处置中'),u:'个',click:'处置中'},{per:'当前',l:'待复核',v:c('待复核'),u:'个',tone:'info',click:'待复核'},
      {per:'当前',l:'已超时（未关闭）',v:CASES.filter(e=>e.flags.has('已超时')).length,u:'个',tone:'crit',click:'已超时'},{per:'本期',l:'今日已关闭',v:c('已关闭'),u:'个',tone:'good',s:`其中误报结案 ${CASES.filter(e=>e.close==='误报结案').length} 个`,click:'已关闭'}])+
    `<div class="filters mt"><div class="seg" id="stg">${['','待核实','待研判','处置中','待复核','已关闭'].map(s=>`<button data-s="${s}" class="${s===f.stage?'on':''}">${s||'全部'}</button>`).join('')}</div>
      <select id="ff"><option value="">附加标记：全部</option>${Object.keys(FLAG_T).map(k=>`<option>${k}</option>`).join('')}</select><select id="fl"><option value="">等级：全部</option>${[1,2,3,4].map(l=>`<option value="${l}">${LV[l]}</option>`).join('')}</select>
      <label class="chk"><input type="checkbox" id="fm"> 只看需要我处理</label><input id="fq" class="inp" placeholder="事件号、场所、对象"></div><div id="ct"></div>`;
  const T=mountTable($('#ct',el),{rows:[],pageSize:12,onRow:e=>ctx.go('case/'+e.id),cols:[
    {t:'事件号',w:140,r:e=>`<span class="num link">${e.id}</span>`},{t:'等级',w:70,r:e=>lvTag(e.lv)},{t:'事项',r:e=>`<b>${esc(e.title)}</b><div class="muted sm">${esc(e.site.name)} · ${esc(e.area)}</div>`},
    {t:'阶段',w:200,r:e=>`${stageTag(e)} ${flagTags(e,FLAG_T)}`},{t:'当前牵头',w:150,r:e=>esc(e.lead)},{t:'执行人',w:90,r:e=>esc(e.tasks.find(t=>t.st!=='已完成')?.who||'—')},
    {t:'剩余时限',w:130,r:e=>{const r=remain(e);return`<span class="${r.c?'c-'+r.c:''}">${r.t}</span>`}},{t:'主要动作',w:110,r:e=>{const [l]=mainAct(e);return`<button class="btn sm ${l==='查看'?'':'pri'}" data-go="${e.id}">${l}</button>`}}]});
  const draw=()=>{const L=CASES.filter(e=>(!f.stage||e.stage===f.stage)&&(!f.flag||e.flags.has(f.flag))&&(!f.lv||e.lv==f.lv)&&(!f.mine||mainAct(e)[0]!=='查看')&&(!f.q||(e.id+e.site.name+e.title+e.obj).includes(f.q)))
      .sort((a,b)=>(a.stage==='已关闭')-(b.stage==='已关闭')||a.lv-b.lv||a.due-b.due);T.set(L)};
  $('#stg',el).onclick=e=>{const b=e.target.closest('button');if(!b)return;f.stage=b.dataset.s;$$('#stg button',el).forEach(x=>x.classList.toggle('on',x===b));draw()};
  $('#ff',el).onchange=e=>{f.flag=e.target.value;draw()};$('#fl',el).onchange=e=>{f.lv=e.target.value;draw()};$('#fm',el).onchange=e=>{f.mine=e.target.checked;draw()};$('#fq',el).oninput=e=>{f.q=e.target.value.trim();draw()};
  $$('[data-kpi]',el).forEach(k=>k.onclick=()=>{const v=k.dataset.kpi;if(v==='已超时'){f.flag=v;f.stage='';$('#ff',el).value=v}else{f.stage=v;f.flag='';$('#ff',el).value=''}$$('#stg button',el).forEach(x=>x.classList.toggle('on',x.dataset.s===f.stage));draw()});
  el.addEventListener('click',ev=>{const b=ev.target.closest('[data-go]');if(b){ev.stopPropagation();const e=caseById(b.dataset.go);const [,a]=mainAct(e);if(a==='seat')ctx.go('seat/'+e.id);else if(a==='esc')ctx.go('esc');else if(a==='mobile')ctx.go('mobile');else ctx.go('case/'+e.id+(a!=='view'?'':''))}},true);
  draw()}

/* ======================= 事件详情 ======================= */
export function casePage(el,ctx){const e=caseById(ctx.arg)||E_WATER;let tab='fact';
  ctx.onLeave(stopAll);
  const draw=()=>{stopAll();const B=blockers(e);const C=counts(e);const r=remain(e);
    el.innerHTML=`<div class="ch"><div class="ch-l"><div class="crumb"><a href="#/cases">事件处置台</a><span class="sep">›</span>主事件</div>
      <div class="ch-t"><span class="num eid">${e.id}</span><h1>${esc(e.site.name)} ${esc(e.title)}</h1>${lvTag(e.lv)}${stageTag(e)}${flagTags(e,FLAG_T)}</div>
      <div class="ch-m"><span>当前牵头 <b>${esc(e.lead)}</b>${e.leadUser?` · ${esc(e.leadUser)}`:''}</span><span>首报 ${fmtT(e.t0)} · 已历时 ${elapsed(e)}</span><span class="${r.c?'c-'+r.c:''}">${e.stage==='已关闭'?'已关闭':'关闭时限 '+r.t}</span></div></div>
      <div class="acts">${e.resp?`<button class="btn" id="toEsc">进入应急席</button>`:pbtn('escalate','申请应急升级','id="esq"','btn danger')}</div></div>
      <div class="card mt"><div class="bd" style="padding:14px 18px">${steps(STAGES,e.stage==='已关闭'?5:STAGES.indexOf(e.stage))}</div></div>
      <div class="mt">${tabs([['fact','事实与证据'],['task','处置任务',e.tasks.length],['haz','隐患',e.haz.length],['link','联动记录',e.link.length],['resp','应急记录',e.resp?1:0],['tl','全部时间线',e.tl.length]],tab)}</div><div id="tb"></div>`;
    $$('[data-tab]',el).forEach(b=>b.onclick=()=>{tab=b.dataset.tab;draw()});
    const tb=$('#tb',el);
    if(tab==='fact')fact(tb,e,B,C);else if(tab==='task')taskTab(tb,e);else if(tab==='haz')hazTab(tb,e);else if(tab==='link')linkTab(tb,e);else if(tab==='resp')respTab(tb,e);else tb.innerHTML=card('全部时间线',`<div style="padding:8px 14px">${timeline([...e.tl].reverse().map((x,i)=>({t:fmtDT(x.t),h:`<b>${esc(x.u)}</b>　${esc(x.x)}`,s:i===0?'cur':'done'})))}</div>`);
    const te=$('#toEsc',el);if(te)te.onclick=()=>ctx.go('esc');const eq=$('#esq',el);if(eq)eq.onclick=()=>escalate(e);
    bindActs()};
  /* ---------- 事实与证据（三栏） ---------- */
  function fact(tb,e,B,C){const cam=camerasOf(e.site)[0];const W=e===E_WATER;
    tb.innerHTML=`<div class="c3">
      <div class="card"><div class="hd"><h2>现场证据</h2><div class="ex muted sm">${esc(e.fresh||'')}</div></div><div class="bd pd">
        <div class="rv"><div><span>实时值</span><b class="num ${e.stage!=='已关闭'?'c-crit':''}">${esc(e.val)}</b></div><div><span>判据</span><b class="num">${esc(e.thr)}</b></div><div><span>对象</span><b>${esc(e.obj)}</b></div></div>
        <div class="video ev"><canvas></canvas><span class="osd">${esc(cam.name)} · 事发前后片段</span><span class="osd3">模拟画面</span></div>
        ${W?`<div class="sub-h">PT-03 压力曲线 <span class="muted sm">阈值版本 v3 · 灰色为缺测</span></div><div id="pc"></div>`:''}
        <div class="sub-h">原始信号 <span class="muted sm">有效 ${C.sig} 条${C.dup?` · 重发 ${C.dup} 条仅记日志`:''}</span></div>
        <div class="sigl">${e.sig.map(s=>`<div><span class="num">${s.id}</span><span>${esc(s.src)} · ${esc(s.val)}</span><span class="muted num">发生 ${fmtT(s.tOcc).slice(6)} / 接收 ${fmtT(s.tRecv).slice(6)}</span></div>`).join('')}${e.dupLog.map(d=>`<div class="dup"><span>重发</span><span>${esc(d.note)}</span><span class="muted">${esc(d.src)}</span></div>`).join('')}</div>
        <div class="row mt"><button class="btn sm" id="attach">附加证据</button><button class="btn sm" id="dw">查看图纸</button><button class="btn sm" id="nb">相邻测点</button></div></div></div>
      <div class="card"><div class="hd"><h2>判断与进度</h2></div><div class="bd pd">
        <div class="sub-h">研判依据</div>${kv([['命中规则',`${esc(e.type)}（${W?'持续 5 分钟 < 0.15 MPa':'平台默认规则'}）`],['源系统等级',e.cat==='消防'?'报警':'告警'],['平台优先级',LV[e.lv]],['证据可信度',e.sig.length>1?'高（多次独立采样）':'中（单一信号）'],['历史同类',`近 90 天同站同类 ${W?2:1} 次，均为稳压泵故障`]])}
        <div class="sub-h">处置进度</div>${e.tasks.length?e.tasks.map(t=>`<div class="pl"><span>${esc(t.kind)}${t.must?'':'（协办）'}</span><span>${esc(t.who||t.team)}</span>${tag(t.st,t.st==='已完成'?'good':t.st==='待验收'?'cyan':t.st==='执行中'?'info':'warn')}</div>`).join(''):'<div class="muted">尚未派发任务</div>'}
        <div class="sub-h">关联记录计数 <span class="muted sm">按主事件去重</span></div>
        <div class="cnts">${[['有效信号',C.sig],['主事件',1],['预警',C.w],['任务',C.t],['隐患',C.h],['联动',C.l],['指令',C.c],['应急响应',C.r]].map(([k,v])=>`<div><b class="num">${v}</b><span>${k}</span></div>`).join('')}</div>
        ${e.stage!=='已关闭'?`<div class="sub-h">关单前还缺什么</div>${B.length?`<div class="blk">${B.map(b=>`<div><i></i><span>${esc(b.t)}</span><a data-blk="${b.a}">${b.l} ›</a></div>`).join('')}</div>`:'<div class="okbox">关单条件已满足，可提交复核</div>'}`:`<div class="okbox mt">${esc(e.close||'已关闭')}：复核通过，记录已纳入监管统计</div>`}</div></div>
      <div class="card"><div class="hd"><h2>当前可办</h2><div class="ex">${tag(role().name,'neutral')}</div></div><div class="bd pd" id="acts"></div></div></div>`;
    attachVideo($('.ev canvas',tb),{...cam,hot:e.lv===1});
    if(W){const x=[...Array(24)].map((_,i)=>fmtT(new Date(NOW-(23-i)*5*60e3)).slice(6));const v=[.21,.21,.2,.21,.2,.2,.19,.16,.13,.12,.12,.12,.12,.11,.12,.12,.12,.12,.12,.13,.12,.12,e._curve?.16:.12,e._curve?.17:.12];
      requestAnimationFrame(()=>lineChart($('#pc',tb),{x,series:[{name:'不利点压力',color:'#36c5ff',values:v},{name:'阈值 0.15',color:'#e5484d',values:x.map(()=>.15)}],h:150,unit:'MPa',yMax:.4}))}
    actsPanel($('#acts',tb),e,B);
    $('#attach',tb).onclick=()=>{openModal({title:'附加证据',body:`<div class="radios">${['视频片段（10:19–10:25，主镜头）','现场照片','测点曲线截图','人工说明'].map((r,i)=>`<label><input type="radio" name="ev" ${i?'':'checked'}> ${r}</label>`).join('')}</div><div class="form mt"><label class="full">说明<input value="补充泵房入口画面，可见稳压泵频繁启停"></label></div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">附加</button>'});
      $('#ok').onclick=()=>{tl(e,role().user,'附加证据：视频片段');closeDrawer();toast('证据已附加，所有岗位可见');draw()}};
    $('#dw',tb).onclick=()=>toast('原型演示：打开场所图纸 v2.3（泵房平面图）');$('#nb',tb).onclick=()=>toast('相邻测点：PT-02 0.19 MPa 正常，稳压泵 1# 启停 14 次/小时（偏高）')}
  /* ---------- 右栏：按阶段与岗位给出可办动作 ---------- */
  function actsPanel(box,e,B){const s=e.stage;const L=[];
    const lead=`<div class="lead">${kv([['当前牵头',esc(e.lead),1],['执行',esc(e.tasks.filter(t=>t.st!=='已完成').map(t=>t.team+' '+(t.who||'待接单')).join('；')||'—'),1],['承诺反馈',e.tasks.find(t=>t.st==='执行中')?fmtT(e.tasks.find(t=>t.st==='执行中').due):'—',1]])}</div>`;
    if(s==='待核实')L.push(pbtn('verify','开始核实（去监控席）','data-a="seat"','btn pri big'));
    if(s==='待研判'){L.push(pbtn('judge','研判','data-a="judge"','btn pri big'));L.push(pbtn('judge','确认误报（误报复核）','data-a="false"'))}
    if(s==='处置中'){const tv=e.tasks.find(t=>t.st==='待验收');if(tv)L.push(pbtn('check',`验收 ${tv.kind}`,`data-a="check" data-t="${tv.id}"`,'btn pri big'));
      L.push(pbtn('dispatch','派单 / 增派协同','data-a="dispatch"',tv?'btn':'btn pri big'));L.push(pbtn('dispatch','催办','data-a="urge"'));L.push(pbtn('dispatch','退回或改派','data-a="reassign"'));
      L.push(pbtn('review','提交复核',`data-a="toreview"`))}
    if(s==='待复核')L.push(pbtn('review','复核','data-a="review"','btn pri big'));
    if(s==='已关闭')L.push(pbtn('review','重开事件（需说明原因）','data-a="reopen"'));
    box.innerHTML=lead+`<div class="acol">${L.join('')}</div>`+(s==='处置中'&&e===E_WATER?`<div class="demo"><span>演示</span><a data-a="simfb">模拟王工提交完工</a></div>`:'')+
      (s!=='已关闭'?`<div class="hint">${s==='待研判'?'降级需说明理由；触发复审时原等级提醒持续有效。':s==='处置中'?'已有同对象同类型未结单时，派单会先展示原单。':s==='待复核'?'任务验收看工作质量，复核看剩余风险；执行人不能自验。':'签收代表个人承担工作，阅读不代表签收。'}</div>`:'')}
  function bindActs(){$$('[data-a]',el).forEach(b=>b.onclick=()=>act(b.dataset.a,b.dataset.t));$$('[data-blk]',el).forEach(a=>a.onclick=()=>blk(a.dataset.blk))}
  function blk(a){if(a==='curve')curve();else if(a.startsWith('task:')){tab='task';draw()}else if(a.startsWith('haz:')){tab='haz';draw()}else if(a==='link')ctx.go('l08');else if(a==='resp')ctx.go('esc');else if(a==='cmd')ctx.go('o12')}
  function curve(){openDrawer({title:'PT-03 不利点压力 · 恢复核验',sub:`${esc(e.site.name)} · 泵房`,width:640,body:`<div id="cv"></div><div class="info-box mt">关单需要压力恢复至 ≥ 0.15 MPa 并持续 30 分钟。${e._curve?'已附加恢复曲线。':'当前仍为 0.12 MPa，检修完成后再核验。'}</div>`,
      foot:`<button class="btn" data-close>关闭</button>${e.tasks.every(t=>t.st==='已完成')&&!e._curve?'<button class="btn pri" id="ac">附加恢复曲线为证据</button>':''}`});
    const x=[...Array(36)].map((_,i)=>fmtT(new Date(NOW-(35-i)*5*60e3)).slice(6));const ok=e.tasks.every(t=>t.st==='已完成');
    lineChart($('#cv'),{x,series:[{name:'压力',color:'#36c5ff',values:x.map((_,i)=>i<20?.2-(i>12?.08:0):ok?(i<26?.13:.17):.12)},{name:'阈值',color:'#e5484d',values:x.map(()=>.15)}],h:220,unit:'MPa',yMax:.4});
    const ac=$('#ac');if(ac)ac.onclick=()=>{e._curve=true;tl(e,role().user,'附加恢复曲线：0.17 MPa 持续 35 分钟');closeDrawer();toast('恢复曲线已附加');draw()}}
  function act(a,tid){const me=role().user;
    if(a==='seat')return ctx.go('seat/'+e.id);
    if(a==='judge'){openModal({title:`研判 · ${e.id}`,body:`${kv([['原始级别',LV[e.lv]],['命中规则',esc(e.type)],['证据',`${e.sig.length} 条信号 · 视频 1 段`]])}
      <div class="form mt"><label>风险类别<select><option>${e.cat}</option><option>消防</option><option>安防</option><option>人财物</option></select></label><label>处置优先级<select id="jl">${[1,2,3,4].map(l=>`<option value="${l}" ${l===e.lv?'selected':''}>${LV[l]}</option>`).join('')}</select></label>
      <label class="full">判断依据<textarea id="jb" rows="2">视频可见现场异常，多次采样一致。</textarea></label><label class="full"><input type="checkbox" id="jf" checked> 需要现场处理（下一步派单）</label><label class="full" id="jdr" style="display:none">降级理由（必填）<input id="jd" placeholder="例如：现场确认为施工影响，风险可控"></label></div>
      <div class="info-box mt">研判后发布预警 W，推送至责任岗位；降级会触发复审，复审前原等级提醒持续有效。</div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">提交研判</button>'});
      $('#jl').onchange=()=>{$('#jdr').style.display=+$('#jl').value>e.lv?'':'none'};
      $('#ok').onclick=()=>{const nl=+$('#jl').value;if(nl>e.lv&&!$('#jd').value.trim()){toast('降级需要填写理由');return}const down=nl>e.lv;e.lv=nl;e.warn=e.warn||{id:nid('W'),lv:nl,ver:1,st:'已确认'};
        tl(e,me,`研判：${LV[nl]}${down?'（降级，已提交复审）':''}；${$('#jb').value}`);const need=$('#jf').checked;closeDrawer();
        if(need){e.stage='处置中';draw();toast(`研判已提交，预警 ${e.warn.id} 已发布。下一步：派单`);setTimeout(()=>act('dispatch'),300)}else{e.stage='待复核';toast('研判已提交：无需到场，事件进入待复核');draw()}};return}
    if(a==='false'){openModal({title:`误报复核 · ${e.id}`,body:`<div class="muted">复核通过后保留全部原始记录；同一设备反复误报可发起设备校验任务。</div><div class="radios mt">${['设备故障','环境干扰（风雨、虫鸟、光线）','人员误触 / 测试','施工作业影响'].map((r,i)=>`<label><input type="radio" name="fr" ${i?'':'checked'} value="${r}"> ${r}</label>`).join('')}</div>
      <div class="form mt"><label class="full">可核实依据（必填）<input id="fb" placeholder="例如：现场照片显示探测器积尘，烟感无火情"></label><label class="full"><input type="checkbox" checked> 同步发起设备校验任务</label></div>${e.lv<=2?'<div class="warn-box mt">高风险事件按误报结案需授权复审，不允许模型自动关闭。</div>':''}`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">提交误报结案</button>'});
      $('#ok').onclick=()=>{if(!$('#fb').value.trim()){toast('请填写可核实依据');return}e.stage='已关闭';e.close='误报结案';e.flags.clear();tl(e,me,`误报结案：${$('[name=fr]:checked').value}；${$('#fb').value}`);closeDrawer();toast('已按误报结案，原始记录保留');draw()};return}
    if(a==='dispatch'){const dup=e.tasks.find(t=>t.st!=='已完成');openModal({title:`派单 · ${e.id}`,body:`${dup?`<div class="warn-box">同一对象已有未结单 <b>${dup.id} ${esc(dup.kind)}</b>（${esc(dup.team)} · ${dup.st}）。优先补证或催办；确需并行请说明工作差异。</div>`:''}
      ${kv([['事件',`${e.id} · ${esc(e.title)}`],['设备 / 位置',`${esc(e.obj)} · ${esc(e.site.name)} ${esc(e.area)}`]])}
      <div class="form mt"><label>任务类型<select id="dk"><option>检修单</option><option>核查单</option><option>整改单</option></select></label><label>责任班组<select id="dt"><option>${esc(e.site.name.slice(0,2))}运维班（推荐 · 距离 4 km · 2 人在岗）</option><option>消防维保组（持证 3 人）</option></select></label>
      <label>必办 / 协办<select id="dm"><option value="1">必办（参与关单判定）</option><option value="0">协办</option></select></label><label>完成时限<select><option>60 分钟</option><option>4 小时</option><option>24 小时</option></select></label>
      <label class="full">完成标准<input id="ds" value="处置完成并上传前后对照照片；测值恢复到判据范围"></label>${dup?'<label class="full">并行理由（必填）<input id="dp" placeholder="例如：需同时更换控制柜，与原检修工作不同"></label>':''}</div>`,foot:`<button class="btn" data-close>取消</button>${dup?'<button class="btn" id="ur">改为催办原单</button>':''}<button class="btn pri" id="ok">派发</button>`});
      const ur=$('#ur');if(ur)ur.onclick=()=>{closeDrawer();act('urge')};
      $('#ok').onclick=()=>{if(dup&&!$('#dp').value.trim()){toast('并行派单需说明工作差异');return}const t={id:nid('T'),kind:$('#dk').value,must:$('#dm').value==='1',team:$('#dt').value.replace(/（.*/,''),who:'',st:'待接单',due:later(60),std:$('#ds').value};e.tasks.push(t);
        tl(e,me,`派发${t.kind} ${t.id} → ${t.team}`);closeDrawer();toast(`已派发 ${t.id}，等待 ${t.team} 接单。跟踪：处置任务页`);tab='task';draw()};return}
    if(a==='urge'){const t=e.tasks.find(t=>t.st!=='已完成');if(!t){toast('没有未完成的任务');return}tl(e,me,`催办 ${t.id}`);toast(`已催办 ${t.id}：${t.who||t.team} 将收到 PC + 移动提醒，原截止时间不变`);draw();return}
    if(a==='reassign'){const t=e.tasks.find(t=>t.st!=='已完成');if(!t){toast('没有可改派的任务');return}openModal({title:`退回或改派 · ${t.id}`,body:`${kv([['当前责任',`${esc(t.team)} ${esc(t.who||'')}`],['原期限',fmtT(t.due)+'（改派不重置计时）']])}<div class="form mt"><label>新的接收人<select><option>${name()}（消防维保组）</option><option>${name()}（${esc(e.site.name.slice(0,2))}运维班）</option></select></label><label class="full">原因<input id="rr" placeholder="例如：原执行人资质不符"></label></div><div class="info-box mt">接收方确认前，原责任人继续跟进。</div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">提交改派</button>'});
      $('#ok').onclick=()=>{if(!$('#rr').value.trim()){toast('请填写原因');return}tl(e,me,`改派 ${t.id}：${$('#rr').value}`);closeDrawer();toast('改派已提交，接收方确认后责任生效');draw()};return}
    if(a==='simfb'){const t=e.tasks.find(t=>t.kind==='检修单');t.st='待验收';t.fb='已更换止回阀，压力回升';tl(e,'王工','提交完工：已更换稳压泵止回阀（照片 3 张）');toast('王工已提交完工，检修单进入待验收');draw();return}
    if(a==='check'){const t=e.tasks.find(x=>x.id===tid);if(t.who===role().user){toast('执行人不能验收本人任务');return}openModal({title:`验收 · ${t.id} ${t.kind}`,body:`${kv([['完成标准',esc(t.std)],['执行人',esc(t.who)],['反馈',esc(t.fb||'—')]])}<div class="cmp mt"><div><span>处置前</span><div class="ph-img">泵房 · 止回阀渗漏</div></div><div><span>处置后</span><div class="ph-img ok">泵房 · 新止回阀</div></div></div>`,
      foot:'<button class="btn" id="bk">退回补证</button><button class="btn pri" id="ok">验收通过</button>'});
      $('#bk').onclick=()=>{t.st='执行中';tl(e,role().user,`验收退回 ${t.id}：缺少恢复后压力读数`);closeDrawer();toast('已退回执行人补证，原进度保留');draw()};
      $('#ok').onclick=()=>{t.st='已完成';tl(e,role().user,`验收通过 ${t.id}`);closeDrawer();const left=blockers(e);toast(left.length?`验收已通过。仍缺：${left[0].t}`:'验收已通过，可提交复核');if(e===E_WATER&&e.haz[0].st!=='已销项'){e.haz[0].st='待验收'}draw()};return}
    if(a==='toreview'){const left=blockers(e);if(left.length){openModal({title:'暂不能提交复核',body:`<div class="blk">${left.map(b=>`<div><i></i><span>${esc(b.t)}</span><a data-blk2="${b.a}">${b.l} ›</a></div>`).join('')}</div>`,foot:'<button class="btn" data-close>知道了</button>'});$$('[data-blk2]').forEach(x=>x.onclick=()=>{closeDrawer();blk(x.dataset.blk2)});return}
      e.stage='待复核';tl(e,role().user,'全部必办任务验收通过，提交复核');toast('已提交复核');draw();return}
    if(a==='review'){const left=blockers(e);openModal({title:`复核 · ${e.id}`,body:`${left.length?`<div class="warn-box">关单条件不足：</div><div class="blk mt">${left.map(b=>`<div><i></i><span>${esc(b.t)}</span></div>`).join('')}</div>`:'<div class="okbox">风险已消除，有恢复证据；必办任务已验收；阻断性隐患已销项；无未决指令；应急未启动或已解除。</div>'}
      <div class="form mt"><label class="full">复核结论<textarea id="rv" rows="2">压力恢复并稳定，隐患已销项，同意关闭。</textarea></label></div>`,foot:`<button class="btn" id="bk">退回补证</button><button class="btn" id="up">升级</button><button class="btn pri" id="ok" ${left.length?'disabled':''}>复核通过并关闭</button>`});
      $('#bk').onclick=()=>{e.stage='处置中';tl(e,role().user,'复核退回：补充现场复测');closeDrawer();toast('已退回处置中');draw()};$('#up').onclick=()=>{closeDrawer();escalate(e)};
      $('#ok').onclick=()=>{e.stage='已关闭';e.close='正常处置关闭';e.flags.clear();if(e.warn)e.warn.st='已解除';tl(e,role().user,'复核通过，事件关闭；预警同步解除');closeDrawer();toast('事件已关闭，预警已解除，结果纳入监管统计');draw()};return}
    if(a==='reopen'){openModal({title:'重开事件',body:'<div class="form"><label class="full">原因（必填）<input id="ro" placeholder="例如：原结论错误，同部位再次异常"></label></div><div class="info-box mt">保留原关闭时间及原因；真正复发应新建主号并标记“复发”。</div>',foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">重开</button>'});
      $('#ok').onclick=()=>{if(!$('#ro').value.trim())return toast('请填写原因');e.stage='处置中';tl(e,role().user,'重开：'+$('#ro').value);closeDrawer();draw()}}}
  function escalate(e){openModal({title:`申请应急升级 · ${e.id}`,body:`${kv([['地点',`${esc(e.site.name)} · ${esc(e.area)}`],['事实',esc(e.title)+' · '+esc(e.val)],['已有措施',e.tasks.map(t=>t.kind+' '+t.st).join('；')||'无']])}
    <div class="form mt"><label class="full">影响判断<textarea rows="2">存在扩大风险，申请启动应急响应。</textarea></label></div><div class="info-box mt">提交后生成“待启动决定”记录，推送授权指挥员；决定前仍由 ${esc(e.lead)} 牵头。无人响应按责任链升级。</div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri danger" id="ok">提交申请</button>'});
    $('#ok').onclick=()=>{tl(e,role().user,'申请应急升级，等待授权指挥员决定');e.reqR=true;closeDrawer();toast('已提交，应急指挥员将收到紧急提醒');draw()}}
  function taskTab(tb,e){tb.innerHTML=card('处置任务',`<div id="tt"></div>`,`${pbtn('dispatch','派单','id="nt"','btn sm pri')}`)+`<div class="info-box mt">必办任务全部验收通过后，事件自动送回复核岗。协办发现直接影响安全的缺陷时须升级为必办。</div>`;
    mountTable($('#tt',tb),{rows:e.tasks,noPager:true,cols:[{t:'任务号',r:t=>`<span class="num">${t.id}</span>`},{t:'类型',r:t=>`${esc(t.kind)} ${t.must?tag('必办','info'):tag('协办','neutral')}`},{t:'责任班组',k:'team'},{t:'执行人',r:t=>esc(t.who||'待接单')},{t:'状态',r:t=>tag(t.st,t.st==='已完成'?'good':t.st==='待验收'?'cyan':'info')},{t:'期限',r:t=>fmtT(t.due)},{t:'完成标准',r:t=>`<span class="sm">${esc(t.std)}</span>`},
      {t:'操作',r:t=>t.st==='待验收'?pbtn('check','验收',`data-a="check" data-t="${t.id}"`,'btn sm pri'):t.st!=='已完成'?pbtn('dispatch','催办','data-a="urge"','btn sm'):''}]});
    const nt=$('#nt',tb);if(nt)nt.onclick=()=>act('dispatch')}
  function hazTab(tb,e){tb.innerHTML=e.haz.length?card('隐患',`<div id="ht"></div>`)+`<div class="info-box mt">同一部位同一缺陷只保留一个在办隐患，再次发现补充证据。阻断性隐患未验收，主事件不能普通关闭。</div>`:empty('本事件未登记隐患','现场发现需持续整改的问题时，在任务反馈中登记');
    if(!e.haz.length)return;mountTable($('#ht',tb),{rows:e.haz,noPager:true,cols:[{t:'隐患号',r:h=>`<span class="num">${h.id}</span>`},{t:'隐患',k:'title'},{t:'阻断关单',r:h=>h.block?tag('是','crit'):'否'},{t:'整改责任',k:'owner'},{t:'期限',r:h=>fmtT(h.due)},{t:'状态',r:h=>tag(h.st,h.st==='已销项'?'good':'warn')},
      {t:'操作',r:h=>h.st==='待验收'?pbtn('check','验收销项',`data-h="${h.id}"`,'btn sm pri'):h.st==='整改中'?'<span class="muted sm">整改中（检修单完成后可验收）</span>':''}]});
    $$('[data-h]',tb).forEach(b=>b.onclick=()=>{const h=e.haz.find(x=>x.id===b.dataset.h);h.st='已销项';tl(e,role().user,`隐患 ${h.id} 验收销项`);toast('隐患已销项');draw()})}
  function linkTab(tb,e){tb.innerHTML=e.link.length?e.link.map(l=>card(`${esc(l.plan)} · <span class="num">${l.id}</span>`,`<div class="pd">${l.steps.map(([n,m,s])=>`<div class="pl"><span>${esc(n)}</span><span class="muted">${m}</span>${tag(s,/成功|已完成/.test(s)?'good':/失败/.test(s)?'crit':'warn')}</div>`).join('')}<div class="row mt"><button class="btn sm pri" data-lk>去人工接管</button></div></div>`,tag(l.st,l.st==='全成功'?'good':'serious'))).join(''):empty('本事件未触发联动');
    $$('[data-lk]',tb).forEach(b=>b.onclick=()=>ctx.go('l08'))}
  function respTab(tb,e){tb.innerHTML=e.resp?card('应急响应',`<div class="pd">${kv([['应急号',`<span class="num">${e.resp.id}</span>`],['级别',e.resp.lv],['指挥员',e.resp.cmd],['启动时间',fmtDT(e.resp.t)],['状态',tag(e.resp.st,'crit')]])}<div class="row mt"><button class="btn pri" id="ge">进入应急席</button></div></div>`):empty(e.reqR?'已提交应急升级申请，等待授权指挥员决定':'未启动应急响应','需要时在页面右上角“申请应急升级”');const g=$('#ge',tb);if(g)g.onclick=()=>ctx.go('esc')}
  draw()}

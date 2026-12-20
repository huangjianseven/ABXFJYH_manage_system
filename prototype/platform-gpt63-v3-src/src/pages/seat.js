// 集中监控中心 · 值班坐席台（发现 → 视频核实 → 真实/误报 → 登记 → 推送预警中心）与异常事件登记
import {$,$$,esc,tag,kpis,card,head,openModal,closeDrawer,toast,kv,fmtT,fmtDT,mountTable,filterBar,bindFilters} from '../ui.js';
import {SITES,SIGNALS,EMG,NOW,role,state,camerasOf,name,RI,pick,ago} from '../store.js';
import {attachVideo,stopAll} from '../video.js';
import {newEvent,EVLOG} from './dossier.js';

const SYSC={火灾报警:'crit',消防水:'cyan',电气火灾:'serious',可燃气体:'serious',储能消防:'crit',周界围栏:'warn',门禁道闸:'warn',视频监控:'info'};
const LVOF=s=>/火警|温度高|烟火/.test(s.kind)?1:/超限|触网|断线|强行/.test(s.kind)?2:3;
const REASONS=['设备故障','环境干扰（风雨、虫鸟、光线）','人员误触 / 测试','施工作业影响','其他'];
const LIVE={时:0};
function sim(){const T=[['火灾报警','火警','感烟探测器 3-014 火警'],['周界围栏','告警','防区 2 触网告警'],['视频监控','烟火','AI 识别疑似烟火（电缆夹层）'],['电气火灾','超限','剩余电流 412 mA（阈值 300 mA）'],['门禁道闸','异常','人员通道 1 尾随通行']];
  const [sys,kind,txt]=pick(T);const s=pick(SITES.slice(0,60));return{id:'XH'+(9100+RI(0,899)),sys,kind,txt,site:s,time:new Date(),st:'待核实',fresh:true}}

export function seat(el,ctx){let cur=SIGNALS.find(s=>s.st==='待核实')||SIGNALS[0];let filt='待核实';let layout=4;
  const stat=()=>({p:SIGNALS.filter(s=>s.st==='待核实').length,t:SIGNALS.filter(s=>s.st==='已关联事件').length+38,f:SIGNALS.filter(s=>s.st==='误报').length+14,x:SIGNALS.filter(s=>s.st==='现场核实中').length});
  el.innerHTML=head('值班坐席台','异常自动弹出 → 调阅关联视频核实 → 确认真实并登记 / 标记误报 → 推送集中预警中心定级派单',`<span class="seat-chip"><i></i>坐席 03 · ${esc(role().user)} · 白班 08:00–16:00</span><button class="btn" id="hand">交接班</button>`)+
    `<div id="sk"></div><div class="seat mt"><div class="card sq"><div class="hd"><h2>实时异常队列</h2><div class="ex"><div class="seg" id="sf"><button data-f="待核实" class="on">待核实</button><button data-f="全部">全部</button></div></div></div><div id="ql" class="ql"></div></div>
    <div class="card sv"><div class="hd"><h2 id="vt">关联视频</h2><div class="ex"><div class="seg" id="lay"><button data-l="1">单画面</button><button data-l="4" class="on">四画面</button></div></div></div><div id="wall" class="vw"></div></div>
    <div class="card sp" id="vp"></div></div>`;
  const drawK=()=>{const s=stat();$('#sk',el).innerHTML=kpis([{l:'待核实',v:s.p,u:'条',tone:'warn',s:'目标 3 分钟内给出核实结论'},{l:'本班已核实为真',v:s.t,u:'条',tone:'info'},{l:'本班误报',v:s.f,u:'条',s:`误报率 ${(s.f/(s.t+s.f)*100).toFixed(1)}%`},{l:'现场核实中',v:s.x,u:'条'},{l:'本班平均核实时长',v:'2.4',u:'分钟',tone:'good'}])};
  function drawQ(){const L=SIGNALS.filter(s=>filt==='全部'||s.st==='待核实').sort((a,b)=>(b.fresh?1:0)-(a.fresh?1:0)||LVOF(a)-LVOF(b)||b.time-a.time);
    $('#ql',el).innerHTML=L.map(s=>`<div class="qi ${s===cur?'on':''} ${s.fresh?'fresh':''} lv${LVOF(s)}" data-id="${s.id}"><div class="r1">${tag(s.sys,SYSC[s.sys])}<b>${esc(s.txt)}</b></div><div class="r2"><span>${esc(s.site.name)}</span><span class="num">${fmtT(s.time)}</span></div>${s.st!=='待核实'?`<div class="r3">${tag(s.st,s.st==='误报'?'neutral':s.st==='现场核实中'?'cyan':'good')}${s.ev?` <span class="num">${s.ev}</span>`:''}</div>`:''}</div>`).join('')||'<div class="empty">当前无待核实异常，系统持续监测中</div>';
    $$('#ql [data-id]',el).forEach(x=>x.onclick=()=>{cur=SIGNALS.find(s=>s.id===x.dataset.id);cur.fresh=false;drawQ();drawV();drawP()})}
  function drawV(){stopAll();if(!cur){$('#wall',el).innerHTML='';return}const cams=camerasOf(cur.site);const n=layout;const L=cams.slice(0,n);$('#vt',el).textContent=`关联视频 · ${cur.site.name}`;
    $('#wall',el).style.gridTemplateColumns=n===1?'1fr':'1fr 1fr';
    $('#wall',el).innerHTML=L.map((c,i)=>`<div class="video ${i===0?'sel':''}" style="height:${n===1?460:226}px"><canvas></canvas><span class="osd">${esc(c.name)}</span><span class="osd2">${i===0?'<b style="color:#ffd36b">● 已自动切换</b>':''}</span><span class="osd3">${esc(c.ai)} · ${c.online?'在线':'离线'}</span></div>`).join('');
    $$('#wall canvas',el).forEach((cv,i)=>attachVideo(cv,{...L[i],hot:i===0&&LVOF(cur)===1}))}
  function drawP(){const s=cur;if(!s){$('#vp',el).innerHTML='';return}const rel=SIGNALS.filter(x=>x!==s&&x.site===s.site).slice(0,4);const done=s.st!=='待核实';
    const rt={火灾报警:[['探测器状态','火警'],['回路','3'],['烟雾浓度','0.11 dB/m']],消防水:[['液位','2.1 m'],['不利点压力','0.12 MPa'],['主泵','自动备用']],电气火灾:[['剩余电流','412 mA'],['线路温度','58 ℃'],['阈值','300 mA']],可燃气体:[['浓度','18 %LEL'],['阈值','20 %LEL'],['通风','运行']],储能消防:[['簇温','68.4 ℃'],['烟感','报警'],['CO','36 ppm']],周界围栏:[['围栏电压','8.6 kV'],['布防','已布防'],['防区状态','告警']],门禁道闸:[['门状态','开启'],['最近通行','14:52 刷卡'],['尾随检测','是']],视频监控:[['AI 识别','疑似烟火'],['置信度','0.82'],['摄像机','在线']]}[s.sys]||[];
    $('#vp',el).innerHTML=`<div class="hd"><h2>核实面板</h2><div class="ex">${tag(['','一级','二级','三级'][LVOF(s)]+'（建议）',['','crit','serious','warn'][LVOF(s)])}</div></div><div class="bd" style="padding:14px 16px">
      <div class="vp-t">${tag(s.sys,SYSC[s.sys])} <b>${esc(s.txt)}</b></div><div class="muted" style="margin:4px 0 12px">${esc(s.site.name)} · 信号 <span class="num">${s.id}</span> · ${fmtDT(s.time)}</div>
      <div class="sec"><h4>设备实时数据</h4>${kv(rt.map(([k,v])=>[k,`<b>${v}</b>`]))}</div>
      <div class="sec"><h4>同场所关联信号（${rel.length}）</h4>${rel.map(x=>`<div class="rel">${tag(x.sys,SYSC[x.sys])}<span>${esc(x.txt)}</span><span class="muted num">${fmtT(x.time)}</span></div>`).join('')||'<div class="muted">近 1 小时无关联信号</div>'}</div>
      <div class="sec"><h4>历史参考</h4><div class="muted" style="line-height:1.7">该设备近 30 天上报 ${RI(1,9)} 次，其中误报 ${RI(0,3)} 次；同类信号全省近 7 天误报率 ${RI(12,38)}%。</div></div>
      ${done?`<div class="done-box">${tag(s.st,s.st==='误报'?'neutral':s.st==='现场核实中'?'cyan':'good')} ${s.ev?`已登记事件 <a class="num" data-ev="${s.ev}">${s.ev}</a>，已推送集中预警中心`:s.reason?`误报原因：${esc(s.reason)}`:s.who?`已派 ${esc(s.who)} 到场核实`:''}</div>`:
      `<div class="vp-acts"><button class="btn pri big" data-a="real">确认真实 · 登记事件</button><button class="btn big" data-a="false">标记误报</button><button class="btn" data-a="site">需要现场核实</button><button class="btn" data-a="notify">通知 / 上报</button></div>
      <div class="muted fn">监控中心只判断“是不是真的”；等级与派单由集中预警中心决定。</div>`}</div>`;
    const a=k=>$(`[data-a="${k}"]`,el);const ev=$('[data-ev]',el);if(ev)ev.onclick=()=>import('./dossier.js').then(d=>d.openDossier(ev.dataset.ev));
    if(done)return;
    a('real').onclick=()=>{const m=openModal({title:'确认真实 · 登记事件',body:`${kv([['信号',esc(s.txt)],['场所',esc(s.site.name)],['专业类别',/周界|门禁/.test(s.sys)||s.sys==='视频监控'&&s.kind!=='烟火'?'安防':'消防'],['建议等级',['','一级','二级','三级'][LVOF(s)]]])}
      <div class="form mt"><label class="full">核实说明<textarea id="vn" rows="3">已调阅${esc(camerasOf(s.site)[0].name)}画面，确认${esc(s.txt)}属实。</textarea></label><label><input type="checkbox" checked id="vs"> 同时派人到场核实</label></div>
      <div class="info-box mt">登记后生成<b>事件主编号</b>，自动推送集中预警中心定级、派单；后续任务、联动、应急均挂在同一编号下。</div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">登记并推送</button>'});
      $('#ok').onclick=()=>{const id=newEvent({s:s.site,note:s.txt,verify:$('#vn').value,lv:LVOF(s),src:s.sys+'信号'});s.st='已关联事件';s.ev=id;s.fresh=false;closeDrawer();toast(`已登记 ${id}，已推送集中预警中心`);next()}};
    a('false').onclick=()=>{openModal({title:'标记误报',body:`<div class="muted" style="margin-bottom:8px">${esc(s.txt)} · ${esc(s.site.name)}</div><div class="radios">${REASONS.map((r,i)=>`<label><input type="radio" name="rs" value="${r}" ${i?'':'checked'}> ${r}</label>`).join('')}</div>
      <div class="form mt"><label class="full">补充说明<input id="fr" placeholder="选填"></label></div><div class="info-box mt">误报信号进入“疑似误报池”可追溯；同一设备 7 天内误报 ≥ 3 次将自动生成检修建议。</div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">确认误报</button>'});
      $('#ok').onclick=()=>{s.st='误报';s.reason=$('[name=rs]:checked').value;s.fresh=false;closeDrawer();toast('已标记误报并留痕');next()}};
    a('site').onclick=()=>{const P=[name(),name(),name()];openModal({title:'派人到场核实',body:`<div class="form"><label>核实人员<select id="sp">${P.map(p=>`<option>${p}（${esc(s.site.name)}运维班 · 在岗）</option>`).join('')}</select></label><label>时限<select><option>15 分钟</option><option>30 分钟</option></select></label></div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">派发核实任务</button>'});
      $('#ok').onclick=()=>{s.st='现场核实中';s.who=$('#sp').value.replace(/（.*/,'');closeDrawer();toast(`已生成核实任务，派给 ${s.who}`);next()}};
    a('notify').onclick=()=>{openModal({title:'通知 / 上报',body:`<div class="radios">${['值班主管（PC + 移动）','场所负责人（移动）','集中预警中心值班台（PC）'].map((r,i)=>`<label><input type="checkbox" ${i<2?'checked':''}> ${r}</label>`).join('')}</div><div class="form mt"><label class="full">内容<textarea rows="2">【${esc(s.sys)}】${esc(s.site.name)} ${esc(s.txt)}，坐席正在核实。</textarea></label></div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">发送</button>'});
      $('#ok').onclick=()=>{closeDrawer();toast('已发送，送达与阅读情况在“多通道消息推送”中可查')}}}
  const next=()=>{cur=SIGNALS.find(x=>x.st==='待核实')||cur;drawK();drawQ();drawV();drawP()};
  $('#sf',el).onclick=e=>{const b=e.target.closest('button');if(!b)return;filt=b.dataset.f;$$('#sf button',el).forEach(x=>x.classList.toggle('on',x===b));drawQ()};
  $('#lay',el).onclick=e=>{const b=e.target.closest('button');if(!b)return;layout=+b.dataset.l;$$('#lay button',el).forEach(x=>x.classList.toggle('on',x===b));drawV()};
  $('#hand',el).onclick=()=>{const s=stat();openModal({title:'交接班',body:`${kv([['交班人',`${esc(role().user)}（坐席 03）`],['班次','白班 08:00–16:00'],['本班新增异常',s.t+s.f+s.p+s.x+' 条'],['核实为真',s.t+' 条'],['误报',s.f+' 条'],['未结事项',`<b style="color:#fcc95c">${s.p+s.x} 条</b>（自动移交接班人）`]])}
    <div class="form mt"><label>接班人<select><option>${name()}（中班 16:00–24:00）</option><option>${name()}（中班 16:00–24:00）</option></select></label><label class="full">交接说明<textarea rows="2">${esc(EMG.name)} 3# 舱处置中，请持续关注簇温变化。</textarea></label></div>
    <div class="info-box mt">交接班数据写入集中管控运维中心“值班值守管理”，由监管考核中心统计交接及时性。</div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">确认交班（待接班人确认）</button>'});$('#ok').onclick=()=>{closeDrawer();toast('交班记录已提交，等待接班人确认')}};
  drawK();drawQ();drawV();drawP();
  // 模拟新异常弹出
  const tm=setInterval(()=>{if(!el.isConnected){clearInterval(tm);return}const x=sim();SIGNALS.unshift(x);toast(`新异常：${x.site.name} ${x.txt}`);drawK();drawQ()},28000);ctx.onLeave(()=>{clearInterval(tm);stopAll()})}

/* ---------- 异常事件登记（人工发现） ---------- */
export function register(el,ctx){
  el.innerHTML=head('异常事件登记','登记人工巡视、电话报告、视频巡查发现的异常；设备自动信号无需在此登记')+`<div class="grid" style="grid-template-columns:440px minmax(0,1fr);align-items:start">
    ${card('登记新异常',`<div class="form" style="padding:14px 16px"><label>发现方式<select id="rw"><option>人工巡视</option><option>电话 / 对讲报告</option><option>视频巡查发现</option><option>群众反映</option></select></label>
      <label>专业类别<select id="rc"><option>消防</option><option>安防</option></select></label><label class="full">场所<select id="rs">${SITES.slice(0,40).map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label>
      <label class="full">区域 / 部位<input id="ra" value="主控楼一层走廊"></label><label class="full">异常描述<textarea id="rd" rows="3">走廊疏散指示灯不亮 2 处，安全出口被杂物部分遮挡。</textarea></label>
      <label class="full">现场照片<div class="upl">＋ 上传照片（原型不保存文件）</div></label><label><input type="checkbox" id="ru"> 紧急，立即通知值班主管</label>
      <div class="full"><button class="btn pri" id="rok" style="width:100%">登记并推送集中预警中心</button></div></div>`)}
    ${card('登记记录',`<div id="rl"></div>`,'<span class="muted">本人及本席位</span>')}</div>`;
  const draw=()=>mountTable($('#rl',el),{rows:EVLOG,pageSize:10,onRow:e=>import('./dossier.js').then(d=>d.openDossier(e.id)),cols:[{t:'事件主编号',w:190,r:e=>`<span class="num">${e.id}</span>`},{t:'来源',w:110,k:'src'},{t:'场所',r:e=>esc(e.s.name)},{t:'描述',r:e=>esc(e.note)},{t:'登记时间',w:110,r:e=>fmtT(e.t)},{t:'状态',w:110,r:e=>tag(e.st,e.st==='待确认'?'warn':'info')}]});
  draw();$('#rok',el).onclick=()=>{const s=SITES[+$('#rs',el).value];const id=newEvent({s,note:$('#rd',el).value,src:$('#rw',el).value,lv:3,cat:$('#rc',el).value});toast(`已登记 ${id}，已推送集中预警中心`);draw()}}

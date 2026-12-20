// S02 · 监控席（V4）：值班状态栏 / 左异常队列（筛选排序）/ 中现场核查（按异常类型动态关联四视图）/ 右事项办理（核实、协同、处置跟踪与复核）/ 底部值班任务与交接
import {$,$$,esc,tag,kv,openModal,closeDrawer,toast,lineChart,fmtT,fmtDT,steps,timeline} from '../ui.js';
import {role,state,name,NOW,later,camerasOf,CITIES,COUNTIES} from '../store.js';
import {attachVideo,stopAll} from '../video.js';
import {CASES,caseById,LV,LVT,FLAG_T,tl,pbtn,nid,remain,leadOf,blockers,STAGES,E_WATER,E_PERIM} from '../cases.js';
import {upd,flagTags} from '../v3/kit.js';
import {handover} from '../v3/seat.js';

const FT={...FLAG_T,疑似误报:'neutral',跟进中:'cyan'};
const sysOf=e=>e.sig[0]?.src||'消防主机';
const kindOf=e=>{const s=sysOf(e)+e.title;return/可燃|气体|电气|剩余电流/.test(s)?'gas':/周界|防区|触网|围栏/.test(s)?'perim':/水|液位|压力/.test(s)?'water':/储能|簇|舱/.test(s)?'ess':/门禁|通行|尾随/.test(s)?'access':'fire'};
const VIEWS={fire:['live','replay','plan','trend'],gas:['trend','live','plan','replay'],perim:['live','replay','plan','trend'],water:['trend','live','plan','replay'],ess:['trend','live','replay','plan'],access:['replay','live','plan','trend']};
const VL={live:'实时视频',replay:'事发回放',plan:'平面图',trend:'测点趋势'};
const unitOf=s=>`${COUNTIES[s.ki].name.replace(/(县|区|市)$/,'')}供电局`;
let seeded=false;

export function seatPage(el,ctx){let q='待核实',view=null,cur=null,split=6,camIx=0,rp={play:true,pos:.4,spd:1};const draft={};const fl={lv:'',sys:'',city:'',sort:'lv',q:''};
  if(!seeded){seeded=true;[E_WATER,E_PERIM].forEach(e=>e.reported=true);CASES.filter(e=>e.stage==='处置中'||e.stage==='待复核').slice(2,5).forEach(e=>e.reported=true)}
  const pend=()=>CASES.filter(e=>e.stage==='待核实'&&!e.follow),fol=()=>CASES.filter(e=>(e.stage==='待核实'&&e.follow)||(e.reported&&e.stage!=='已关闭'&&e.stage!=='待核实'));
  const other=pend()[3];if(other&&!other.signer)other.signer='王建国（坐席 05）';
  const filt=L=>L.filter(e=>(!fl.q||(e.title+e.site.name+e.obj).includes(fl.q))&&(!fl.lv||e.lv==fl.lv)&&(!fl.sys||sysOf(e)===fl.sys)&&(fl.city===''||e.site.ci==fl.city)).sort((a,b)=>fl.sort==='lv'?(a.lv-b.lv||a.t0-b.t0):(b.t0-a.t0));
  cur=caseById(ctx.arg)||filt(pend().filter(e=>!e.signer))[0]||pend()[0];
  const sysL=[...new Set(CASES.filter(e=>e.stage==='待核实').map(sysOf))];
  el.innerHTML=`<div class="seatbar v5"><div class="sb-duty"><i class="sb-ic"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/></svg></i><div><b>值班信息</b><span>监控席</span></div></div><div class="sb-info"><span>云南电网 · 全省</span><span>当班：<b>白班（08:00 – 16:00）</b></span></div><div class="sb-info"><span>值班人员：<b>${esc(role().user)}、王建国</b></span><span>当前 <b class="num" id="clk">${upd()}</b> <em class="ok"><i></i>数据采集正常</em></span></div>
      <div class="sb-k" id="sbk"></div><span class="sp"></span><span class="urg" id="urg"></span><button class="btn" id="hand">⇄ 交接班</button></div>
    <div class="seat3 v4"><div class="card sq"><div class="hd"><div class="seg" id="qs"><button data-q="待核实" class="on">待核实 <b class="num" id="qn1"></b></button><button data-q="跟进中">跟进中 <b class="num" id="qn2"></b></button></div><div class="ex"><button class="ibtn sm" id="fsw" title="筛选">⚲</button></div></div>
        <div class="qf on" id="qf"><select id="f1"><option value="">等级</option>${[1,2,3,4].map(l=>`<option value="${l}">${LV[l]}</option>`).join('')}</select><select id="f2"><option value="">异常类型</option>${sysL.map(s=>`<option>${esc(s)}</option>`).join('')}</select><select id="f3"><option value="">区域</option>${CITIES.map((c,i)=>`<option value="${i}">${esc(c.name.replace(/市|州$/,''))}</option>`).join('')}</select><select id="f4"><option value="lv">按紧急程度</option><option value="t">按发生时间</option></select><input id="f5" placeholder="请输入异常内容、场所或设备名称"></div><div id="ql" class="ql"></div></div>
      <div class="card sv"><div class="hd"><div class="tabs vt" id="vt"></div><div class="ex" id="vx"></div></div><div id="vw" class="vwrap"></div><div id="pop" class="pop"></div></div>
      <div class="card sp" id="vp"></div></div>
    <div class="flowb" id="flowb"></div><div class="seatfoot v4" id="sf"></div>`;
  const tk=setInterval(()=>{if(!el.isConnected)return clearInterval(tk);$('#clk',el).textContent=upd()},1000);
  function foot(){const tk2=CASES.filter(e=>e.reported&&e.tasks.some(t=>t.st!=='已完成')).length,rv2=CASES.filter(e=>e.reported&&e.stage==='待复核').length,sg=pend().filter(e=>e.signedBy).length;
    $('#sbk',el).innerHTML=[['待核实告警',pend().length,'crit','<path d="M12 3a6 6 0 0 1 6 6v5l2 3H4l2-3V9a6 6 0 0 1 6-6z"/><path d="M10 20h4"/>'],['待上报事件',sg,'warn','<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>'],['待处理任务',tk2,'blue','<rect x="4" y="4" width="16" height="16" rx="2"/><path d="m8 12 3 3 5-6"/>'],['待复核回执',rv2,'good','<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>']].map(([l,v,c,ic])=>`<div class="sbk sbk-${c}"><i><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">${ic}</svg></i><div><span>${l}</span><b class="num">${v}</b></div></div>`).join('');
    const fe=cur;const fs=!fe?0:fe.stage==='待核实'?1:fe.stage==='待研判'?3:fe.stage==='处置中'?4:fe.stage==='待复核'?5:6;
    $('#flowb',el).innerHTML=`<b>业务流程</b>${['发现异常','核实确认','事件登记','事件上报','跟踪处置','结果复核','闭环归档'].map((x,i)=>`<span class="fs ${i<fs?'done':i===fs?'cur':''}">${x}</span>`).join('<i>→</i>')}<span class="sp"></span><span id="sv" class="muted sm">记录已自动保存</span>`;
    const tasks=CASES.filter(e=>e.reported&&e.tasks.some(t=>t.st!=='已完成')).length,rev=CASES.filter(e=>e.reported&&e.stage==='待复核').length;
    $('#sf',el).innerHTML=`<span>当前值班 <b>${esc(role().user)}</b></span><span>责任任务 <b>省集中监控 · 坐席 03</b></span><span class="sfc">当班未核实 <b class="num">${pend().length}</b></span><span class="sfc">跟进中 <b class="num">${fol().length}</b></span><span class="sfc">待处理任务 <b class="num">${tasks}</b></span><span class="sfc">待复核 <b class="num">${rev}</b></span><span id="sv0" class="muted">记录已自动保存</span><span class="sp"></span><span class="muted sm">新到紧急告警置顶提醒，普通告警不抢焦点</span>`}
  function drawQ(){$('#qn1',el).textContent=pend().length;$('#qn2',el).textContent=fol().length;const L=filt(q==='待核实'?pend():fol());
    $('#urg',el).innerHTML=pend().filter(e=>e.lv<=2).length?`<i></i>紧急待核实 <b class="num">${pend().filter(e=>e.lv<=2).length}</b>`:'';
    $('#ql',el).innerHTML=L.map(e=>{const r=remain(e);return`<div class="qi lv${e.lv} ${e===cur?'on':''} ${e.isNew?'fresh':''} ${e.flags.has('已超时')?'ot':''}" data-id="${e.id}"><div class="r1">${tag(LV[e.lv],LVT[e.lv])}<b>${esc(e.title)}</b></div>
      <div class="r2"><span>${esc(unitOf(e.site))} · ${esc(e.site.name)}</span><span class="num">${fmtT(e.t0).slice(6)}</span></div><div class="r3"><span class="${r.c?'c-'+r.c:'muted'} sm">${q==='待核实'?(e.flags.has('已超时')?'核实'+r.t:'核实'+r.t):esc(e.stage)}</span>${e.signer?`<span class="muted sm">${esc(e.signer)} 已签收</span>`:''}${flagTags({flags:new Set([...e.flags].filter(f=>f!=='已超时'))},FT)}</div></div>`}).join('')||'<div class="empty">当前无匹配异常</div>';
    $$('#ql [data-id]',el).forEach(x=>x.onclick=()=>{cur=caseById(x.dataset.id);cur.isNew=false;view=null;camIx=0;drawQ();drawV();drawP()});foot()}
  const avail=(e,v)=>v==='plan'?!/营业厅/.test(e.site.type):v==='trend'?['gas','water','ess'].includes(kindOf(e))||/温度|超限|液位|压力/.test(e.title):v==='live'||v==='replay'?camerasOf(e.site).some(c=>c.online):true;
  function drawV(){stopAll();const e=cur;if(!e){$('#vw',el).innerHTML='';return}const order=VIEWS[kindOf(e)];view=view||order.find(v=>avail(e,v))||order[0];
    const rec0=order.find(v=>avail(e,v))||order[0];$('#vt',el).innerHTML=['live','replay','plan','trend'].map(k=>`<button data-v="${k}" class="${k===view?'on':''}">${VL[k]}${k===rec0?'<i class="rec">推荐</i>':''}${avail(e,k)?'':'<i class="na">未接入</i>'}</button>`).join('');
    $$('#vt button',el).forEach(b=>b.onclick=()=>{view=b.dataset.v;drawV()});
    const cams=camerasOf(e.site);$('#vx',el).innerHTML='';
    const spl=$('#spl',el);if(spl)spl.onclick=ev=>{const b=ev.target.closest('button');if(b){split=+b.dataset.s;drawV()}};
    if(!avail(e,view)){$('#vw',el).innerHTML=`<div class="na-box"><b>${VL[view]}未接入</b><span>${view==='trend'?'该异常无关联测点数据。请使用实时视频或事发回放核查。':view==='plan'?'该场所图纸尚未接入。可查看场所台账中的位置描述。':'关联摄像机离线或未接入。请联系现场或请求支援。'}</span><span class="muted sm">平台不以虚假画面或数据代替</span></div>`;return}
    if(view==='live'){const pool=[...cams.slice(camIx),...cams.slice(0,camIx)];const L=[...Array(split)].map((_,i)=>pool[i%pool.length]?{...pool[i%pool.length],seed:(pool[i%pool.length].seed||7)+(i>=pool.length?i*13:0)}:null).filter(Boolean);
      $('#vw',el).innerHTML=`<div class="vgrid5 s${split}">${L.map((c,i)=>`<div class="video"><canvas></canvas><span class="osd"><i class="cd st-${c.online?'on':'off'}"></i> ${esc(e.site.name.length>6?'':e.site.name+'-')}${esc(c.name)}</span><span class="osd3">${i===0?'主镜头 · ':''}${c.online?'实时':'离线'} · 模拟画面</span></div>`).join('')}</div>
        <div class="spbar"><span class="muted">分屏布局：</span>${[[1,'1画面'],[4,'4画面'],[6,'1+5画面'],[9,'9画面']].map(([n,l])=>`<button data-s="${n}" class="${n===split?'on':''}">${l}</button>`).join('')}<span class="sp"></span><button data-tour>轮巡</button><button data-fav>收藏</button><button data-lay>布局管理</button></div>
        <div class="vsig"><span>同步信号</span>${['设备状态：'+(e.cat==='安防'?'防区告警':'报警'),'通信质量：良好','采集延迟：1.2 秒'].map(x=>`<em>${x}</em>`).join('')}</div>
        <div class="row vbtn"><span class="muted sm">摄像机</span>${cams.slice(0,6).map((c,i)=>`<button class="chip ${i===camIx?'on':''} ${c.online?'':'off'}" data-c="${i}">${esc(c.name.slice(0,8))}</button>`).join('')}<span class="sp"></span><button class="btn sm" data-x="shot">视频截图</button><button class="btn sm" data-x="near">查看近况</button></div>`;
      $$('#vw canvas',el).forEach((cv,i)=>attachVideo(cv,{...L[i],hot:i===0&&e.lv<=2}));$$('[data-c]',el).forEach(b=>b.onclick=()=>{camIx=+b.dataset.c;drawV()});$$('[data-s]',el).forEach(b=>b.onclick=()=>{split=+b.dataset.s;drawV()});$$('[data-tour],[data-fav],[data-lay]',el).forEach(b=>b.onclick=()=>toast(b.dataset.tour!=null?'已开启轮巡：每 10 秒切换本场所下一组镜头':b.dataset.fav!=null?'已收藏当前画面组合':'布局管理：可保存常用分屏方案'))}
    else if(view==='replay'){const main=cams.find(c=>c.online)||cams[0];const t0=+e.t0-120e3,dur=300e3;const tt=()=>fmtT(new Date(t0+rp.pos*dur)).slice(6);
      $('#vw',el).innerHTML=`<div class="video big1"><canvas></canvas><span class="osd">事发回放 · ${esc(main.name)}</span><span class="osd3" id="rpt">${tt()} · ${rp.play?'播放中':'已暂停'} · ${rp.spd}×</span></div>
        <div class="scrub v4"><button class="ibtn sm" id="rpp">${rp.play?'❚❚':'▶'}</button><span class="num">${fmtT(new Date(t0)).slice(6)}</span><div class="bar" id="rpb"><i style="width:${rp.pos*100}%"></i><b style="left:${rp.pos*100}%"></b><u style="left:40%" title="告警发生"></u></div><span class="num">${fmtT(new Date(t0+dur)).slice(6)}</span><div class="seg sm" id="rps">${[1,2,4].map(n=>`<button data-k="${n}" class="${n===rp.spd?'on':''}">${n}×</button>`).join('')}</div></div>
        <div class="row vbtn"><button class="btn sm" data-x="clip">截取片段为证据</button><button class="btn sm" data-x="jump">定位到告警时刻</button></div>`;
      attachVideo($('#vw canvas',el),{...main,hot:e.lv<=2});
      $('#rpp',el).onclick=()=>{rp.play=!rp.play;drawV()};$('#rps',el).onclick=ev=>{const b=ev.target.closest('button');if(b){rp.spd=+b.dataset.k;drawV()}};
      $('#rpb',el).onclick=ev=>{const r=ev.currentTarget.getBoundingClientRect();rp.pos=Math.max(0,Math.min(1,(ev.clientX-r.left)/r.width));drawV()}}
    else if(view==='plan'){$('#vw',el).innerHTML=`<svg viewBox="0 0 800 420" class="plan"><rect x="20" y="20" width="760" height="380" rx="6" class="pl-o"/>${[[40,40,220,160,'主控楼'],[280,40,220,160,'高压室'],[520,40,240,160,'泵房'],[40,220,320,160,'主变区'],[380,220,380,160,e.area==='—'?'储能舱区':e.area]].map(([x,y,w,h,n])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" class="pl-r"/><text x="${x+12}" y="${y+24}" class="pl-t">${n}</text>`).join('')}
      ${[[90,120],[180,150],[330,110],[440,160],[600,120],[700,170],[100,300],[250,330],[460,280]].map(([x,y])=>`<rect x="${x-5}" y="${y-5}" width="10" height="10" class="pl-dv"/>`).join('')}<circle cx="610" cy="300" r="22" class="pl-p"/><circle cx="610" cy="300" r="7" class="pl-d"/><text x="640" y="305" class="pl-t b">${esc(e.obj)}</text>
      ${cams.slice(0,4).map((c,i)=>`<g transform="translate(${120+i*170},${i%2?200:205})"><path d="M0 0 l16 -8 v16z" class="pl-c ${c.online?'':'off'}"/><text x="20" y="5" class="pl-s">${esc(c.name.slice(0,6))}</text></g>`).join('')}<g transform="translate(560,360)"><rect width="16" height="10" class="pl-f"/><text x="22" y="9" class="pl-s">消火栓</text></g></svg>
      <div class="legend" style="padding:0 14px 10px"><span><i style="background:var(--crit);border-radius:50%"></i>异常点位</span><span><i style="background:var(--text3)"></i>设备</span><span><i style="background:var(--cyan)"></i>摄像机</span><span><i style="background:var(--good)"></i>关联消防设施</span><span class="muted">图纸 v2.3</span></div>`}
    else{const k=kindOf(e);const cfg={gas:['可燃气体浓度','%LEL',20,v=>v<20?6+Math.random()*3:14+v],water:['不利点压力','MPa',.15],ess:['簇温','℃',55],fire:['探测器烟雾浓度','dB/m',.1],perim:['围栏电压','kV',5],access:['通行次数','次',10]}[k];
      $('#vw',el).innerHTML=`<div class="rv tr3"><div><span>实时值</span><b class="num c-crit">${esc(e.val!=='—'?e.val:k==='gas'?'18 %LEL':'—')}</b></div><div><span>阈值</span><b class="num">${cfg[2]} ${cfg[1]}</b></div><div><span>异常发生</span><b class="num">${fmtT(e.t0).slice(6)}</b></div></div><div id="tc" style="padding:4px 14px"></div><div class="vsig"><span>关联信号</span><em>设备状态：在线</em><em>通信质量：良好</em><em>数据更新：${esc(e.fresh)}</em></div>`;
      const x=[...Array(30)].map((_,i)=>fmtT(new Date(+e.t0-(20-i)*60e3)).slice(6));const th=cfg[2];const v=x.map((_,i)=>+(i<20?th*(.55+Math.sin(i)*.06):th*(1.05+(i-20)*.03)).toFixed(3));
      requestAnimationFrame(()=>lineChart($('#tc',el),{x,series:[{name:cfg[0],color:'#36c5ff',values:v},{name:'阈值',color:'#e5484d',values:x.map(()=>th)}],h:300,unit:cfg[1]}))}
    $$('[data-x]',el).forEach(b=>b.onclick=()=>{const k=b.dataset.x;const m={shot:'已截图，已加入本事件证据',near:'已加载异常前后 10 分钟画面',clip:'已截取 30 秒片段为证据',jump:'已定位到告警发生时刻'}[k];toast(m);if(k==='shot'||k==='clip'){draft[cur.id]={...(draft[cur.id]||{}),files:[...(draft[cur.id]?.files||[]),k==='shot'?'截图_'+upd().replace(/:/g,'')+'.png':'片段_30s.mp4']};drawP()}if(k==='jump'){rp.pos=.4;drawV()}})}
  function drawP(){const e=cur;if(!e){$('#vp',el).innerHTML='';return}const d=draft[e.id]||{};const signed=e.signedBy===role().user;const r=remain(e);const tracking=e.stage!=='待核实';
    const info=`<div class="vp-h"><span class="num eid">${e.id}</span>${tag(e.stage==='待核实'?(e.follow?'跟进中':'待核实'):e.stage,e.stage==='待核实'?'warn':'info')}${tag(LV[e.lv],LVT[e.lv])}</div><div class="vp-t">${esc(e.title)}</div>
      <div class="ikv">${[['所属单位',unitOf(e.site)],['发生场所',`${e.site.name} · ${e.area}`],['发生时间',fmtT(e.t0)],['告警次数',e.sig.length+' 次'],['数据更新',e.fresh],['处理状态',tracking?e.stage:'待核实（'+r.t+'）']].map(([k,v])=>`<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div>`;
    let body='';
    if(tracking){const t=e.tasks.find(x=>x.st!=='已完成')||e.tasks[e.tasks.length-1];const B=blockers(e);
      body=`<div class="sub-h">处置跟踪</div><div class="mini-st">${steps(STAGES,STAGES.indexOf(e.stage))}</div>${kv([['接收单位',esc(e.lead),1],['责任人员',esc(t?`${t.team} ${t.who||'待接单'}`:'—'),1],['处置进度',t?esc(`${t.kind} · ${t.st}`):'待派单',1],['处理反馈',esc(t?.fb||'暂无反馈'),1]])}
        <div class="files">${(e.tasks.some(x=>x.fb)?['处置前.jpg','处置后.jpg','压力读数.jpg']:[]).map(f=>`<span class="file">${f}</span>`).join('')||'<span class="muted sm">暂无处置材料</span>'}</div>
        <div class="sub-h">流转记录</div><div class="tlm">${timeline([...e.tl].slice(-4).reverse().map((x,i)=>({t:fmtT(x.t).slice(6),h:`<b>${esc(x.u)}</b> ${esc(x.x)}`,s:i===0?'cur':'done'})))}</div>
        ${e.stage==='待复核'?`<div class="sub-h">结果复核</div>${B.length?`<div class="blk">${B.map(b=>`<div><i></i><span>${esc(b.t)}</span></div>`).join('')}</div>`:'<div class="okbox">处置材料齐全，符合闭环条件</div>'}<div class="acol mt">${pbtn('review','确认闭环','data-a="close" '+(B.length?'disabled':''),'btn pri big')}${pbtn('review','退回补充','data-a="back"')}</div>`:`<div class="acol mt"><button class="btn" data-a="urge">催办</button><button class="btn" data-a="open">打开事件详情</button></div>`}`}
    else if(e.signer&&!signed)body=`<div class="warn-box mt"><b>${esc(e.signer)}</b> 已签收并在处理。你可以补充证据，不能覆盖其结论。</div><div class="row mt"><button class="btn" data-a="evid">附加证据</button></div>`;
    else if(!signed)body=`<div class="info-box mt">签收即实名承担本条核实工作。签收后加载异常前后曲线、设备状态、镜头与在场人员。</div><div class="acol mt">${pbtn('verify','开始核实','data-a="sign"','btn pri big')}<button class="btn" data-a="sup">请求支援</button></div>`;
    else{const c=d.c||'';body=`<div class="sub-h">异常核实</div><div class="radios hz">${['异常属实','疑似误报','暂无法判断'].map(x=>`<label class="${c===x?'on':''}"><input type="radio" name="vc" value="${x}" ${c===x?'checked':''}> ${x}</label>`).join('')}</div><div id="vf"></div>
      <div class="form mt"><label class="full">核实意见<textarea id="vj" rows="2" placeholder="填写现场核实情况">${esc(d.j||'')}</textarea></label></div>
      <div class="sub-h">证据材料（${(d.files||[]).length+2}）</div><div class="evg"><div class="ev v"><canvas data-ev></canvas><em>00:30</em></div><div class="ev"><span>告警信号截图</span></div>${(d.files||[]).map(f=>`<div class="ev"><span>${esc(f)}</span></div>`).join('')}<button class="ev add" data-a="up">＋<span>上传</span></button></div>
      <div class="sub-h">事件协同</div><div class="cops"><button class="btn sm" data-a="call">联系现场</button><button class="btn sm" data-a="evid">附加证据</button><button class="btn sm" data-a="sup">请求支援</button></div>
      <div class="acol mt"><button class="btn pri big" data-a="submit" ${c?'':'disabled'}>${c==='疑似误报'?'提交核实结果（误报复核）':c==='暂无法判断'?'提交核实结果（转交 / 支援）':c==='异常属实'?'提交核实结果（登记并上报）':'提交核实结果'}</button><button class="btn" data-a="sup">请求支援</button></div>`}
    $('#vp',el).innerHTML=`<div class="hd"><h2>当前事项办理</h2></div><div class="bd pd sp-scroll">${info}${body}</div>`;
    const vf=$('#vf',el);if(vf){const c=d.c;vf.innerHTML=c==='异常属实'?`<div class="hint">将形成异常事件记录，按规则上报集中预警中心定级派单。</div>`:
      c==='疑似误报'?`<div class="form mt"><label>误报原因<select id="vr"><option>设备故障</option><option>环境干扰</option><option>人员误触 / 测试</option><option>施工影响</option></select></label><label class="full">核实依据（必填）<input id="vb" value="${esc(d.b||'')}" placeholder="例如：画面无烟火，探测器近 7 天误报 3 次"></label></div>`:
      c==='暂无法判断'?`<div class="form mt"><label>原因<select id="vw2"><option>视频离线 / 视角受限</option><option>数据不足</option><option>需现场确认</option></select></label><label>处理方式<select id="vm"><option>请求现场支援</option><option>转交其他人员</option></select></label><label class="full">核查 / 接收人<select id="vp2"><option>${name()}（${esc(e.site.name.slice(0,2))}运维班 · 在岗）</option><option>王建国（坐席 05）</option></select></label></div>`:'';
      $$('[name=vc]',el).forEach(x=>x.onchange=()=>{draft[e.id]={...d,c:x.value};saved();drawP()});
      const vj=$('#vj',el);vj.oninput=()=>{draft[e.id]={...draft[e.id],j:vj.value};saved()};const vb=$('#vb',el);if(vb)vb.oninput=()=>{draft[e.id]={...draft[e.id],b:vb.value};saved()}}
    $$('#vp [data-a]',el).forEach(b=>b.onclick=()=>act(b.dataset.a));const evc=$('#vp [data-ev]',el);if(evc)attachVideo(evc,{...camerasOf(e.site)[0],hot:e.lv<=2});foot()}
  const saved=()=>{const s=$('#sv',el);if(s)s.textContent='记录已暂存 '+upd()};
  function act(a){const e=cur,me=role().user,d=draft[e.id]||{};
    if(a==='sign'){e.signedBy=me;tl(e,me,'签收核实（坐席 03）');toast('已签收，开始核实');drawP();return}
    if(a==='call'){openModal({title:'联系现场',body:kv([['所属单位',unitOf(e.site)],['现场责任人',`${name()} 138****${String(e.site.id*37%9000+1000)}`],['当班值守',`${name()}（在岗）`]])+'<div class="info-box mt">通话将自动记录时间与结果到事件流转记录。</div>',foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">拨打并记录</button>'});$('#ok').onclick=()=>{tl(e,me,'联系现场责任人');closeDrawer();toast('已拨打（模拟），记录已写入')};return}
    if(a==='up'||a==='evid'){draft[e.id]={...d,files:[...(d.files||[]),'现场照片_'+((d.files||[]).length+1)+'.jpg']};tl(e,me,'附加证据');toast('材料已附加');drawP();return}
    if(a==='sup'){openModal({title:'请求支援',body:`<div class="radios">${['值班主管','所属单位安监负责人','集中预警中心值班台'].map((x,i)=>`<label><input type="checkbox" ${i<2?'checked':''}> ${x}</label>`).join('')}</div><div class="form mt"><label class="full">说明<input value="${esc(e.title)}，需协助核实"></label></div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">发起</button>'});$('#ok').onclick=()=>{tl(e,me,'请求支援');closeDrawer();toast('已发起协同请求（PC + 移动 + 语音）')};return}
    if(a==='open')return ctx.go('case/'+e.id);
    if(a==='urge'){tl(e,me,'催办处置');toast('已催办责任人，原截止时间不变');drawP();return}
    if(a==='close'){e.stage='已关闭';e.close='正常处置关闭';e.flags.clear();if(e.warn)e.warn.st='已解除';tl(e,me,'监控席复核：处置结果符合要求，确认闭环');toast('已确认闭环，结果纳入监管统计');next();return}
    if(a==='back'){e.stage='处置中';tl(e,me,'复核退回：处置材料不完整，补充现场复测');toast('已退回责任单位补充');drawQ();drawP();return}
    if(a==='submit'){const j=($('#vj',el)?.value||'').trim();
      if(d.c==='异常属实'){e.stage='待研判';e.lead=leadOf(e.site);e.reported=true;tl(e,me,'核实结论：异常属实；'+(j||'现场画面与信号一致'));tl(e,me,`事件上报 → ${e.lead}`);toast(`已上报 → ${e.lead}，可在“跟进中”跟踪`)}
      else if(d.c==='疑似误报'){const b=($('#vb',el)?.value||'').trim();if(!b){toast('请填写误报核实依据');return}e.stage='待研判';e.flags.add('疑似误报');e.reported=true;tl(e,me,`核实结论：疑似误报（${$('#vr',el).value}）；${b}`);toast('已提交误报复核，保留核实记录')}
      else{e.follow=true;e.flags.add('待补证');const p=$('#vp2',el).value.replace(/（.*/,'');if($('#vm',el).value==='请求现场支援')e.tasks.push({id:nid('T'),kind:'现场核查',must:true,team:e.site.name.slice(0,2)+'运维班',who:p,st:'待接单',due:later(15),std:'到场确认并回传照片'});tl(e,me,`暂无法判断（${$('#vw2',el).value}）：${$('#vm',el).value} → ${p}`);toast(`已${$('#vm',el).value} → ${p}，条目移入“跟进中”`)}
      next()}}
  function next(){cur=filt(pend())[0]||cur;view=null;drawQ();drawV();drawP();ctx.refreshBadges()}
  $('#qs',el).onclick=ev=>{const b=ev.target.closest('button');if(!b)return;q=b.dataset.q;$$('#qs button',el).forEach(x=>x.classList.toggle('on',x===b));const L=filt(q==='待核实'?pend():fol());if(L.length&&!L.includes(cur)){cur=L[0];view=null;drawV();drawP()}drawQ()};
  $('#fsw',el).onclick=()=>$('#qf',el).classList.toggle('on');
  ['f1','f2','f3','f4'].forEach((k,i)=>$('#'+k,el).onchange=ev=>{fl[['lv','sys','city','sort'][i]]=ev.target.value;drawQ()});$('#f5',el).oninput=ev=>{fl.q=ev.target.value.trim();drawQ()};
  $('#hand',el).onclick=()=>handover();
  const rt=setInterval(()=>{if(!el.isConnected||view!=='replay'||!rp.play)return;rp.pos=(rp.pos+.01*rp.spd)%1;const t=$('#rpt',el),b=$('#rpb',el);if(b){b.querySelector('i').style.width=rp.pos*100+'%';b.querySelector('b').style.left=rp.pos*100+'%'}if(t)t.textContent=fmtT(new Date(+cur.t0-120e3+rp.pos*300e3)).slice(6)+` · 播放中 · ${rp.spd}×`},500);
  const tm=setInterval(()=>{if(!el.isConnected)return clearInterval(tm);const e=pend().find(x=>x.lv<=2&&x!==cur&&!x.popped);if(!e)return;e.popped=true;e.isNew=true;drawQ();
    $('#pop',el).innerHTML=`<div class="popc"><b>新到紧急</b><span>${esc(e.site.name)} ${esc(e.title)}</span><button class="btn sm" data-p="ack">知悉</button><button class="btn sm pri" data-p="go">切换查看</button></div>`;
    $('[data-p=ack]',el).onclick=()=>{$('#pop',el).innerHTML='';toast('本席已知悉（不改变设备或事件状态）')};$('[data-p=go]',el).onclick=()=>{$('#pop',el).innerHTML='';cur=e;e.isNew=false;view=null;drawQ();drawV();drawP()}},16000);
  ctx.onLeave(()=>{clearInterval(tm);clearInterval(tk);clearInterval(rt);stopAll()});
  drawQ();drawV();drawP()}

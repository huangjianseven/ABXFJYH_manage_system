// S02 办理：监控席 —— 左选异常、中看现场、右办当前事项；画面与核实同屏
import {$,$$,esc,tag,kv,openModal,closeDrawer,toast,lineChart,fmtT} from '../ui.js';
import {role,state,name,NOW,later,camerasOf,pick,RI} from '../store.js';
import {attachVideo,stopAll} from '../video.js';
import {CASES,caseById,LV,LVT,FLAG_T,tl,can,pbtn,nid,remain,leadOf} from '../cases.js';
import {sh,upd,flagTags} from './kit.js';

const FT={...FLAG_T,疑似误报:'neutral',跟进中:'cyan'};
export function seatPage(el,ctx){let q='待核实',view='live',cur=null;const draft={};
  const pend=()=>CASES.filter(e=>e.stage==='待核实'&&!e.follow),fol=()=>CASES.filter(e=>e.stage==='待核实'&&e.follow);
  // 一个已被他人签收的样例（并发签收提示）
  const other=pend()[3];if(other&&!other.signer){other.signer='王建国（坐席 05）'}
  const sorted=L=>[...L].sort((a,b)=>a.lv-b.lv||a.t0-b.t0);
  cur=caseById(ctx.arg)||sorted(pend().filter(e=>!e.signer))[0]||pend()[0];
  el.innerHTML=`<div class="seatbar"><b>监控值班</b><span>${esc(state.scopeName||'云南电网 · 全省')}</span><span>白班 08:00–16:00</span><span class="ok"><i></i>采集正常</span><span class="num" id="clk">${upd()}</span><span class="urg" id="urg"></span><span class="sp"></span><button class="btn sm" id="hand">交接班</button></div>
    <div class="seat3"><div class="card sq"><div class="hd"><h2>异常队列</h2><div class="ex"><div class="seg" id="qs"><button data-q="待核实" class="on">待核实 <b class="num" id="qn1"></b></button><button data-q="跟进中">跟进中 <b class="num" id="qn2"></b></button></div></div></div><div id="ql" class="ql"></div></div>
      <div class="card sv"><div class="hd"><div class="tabs vt" id="vt">${[['live','实时视频'],['replay','事发回放'],['plan','平面图'],['trend','测点趋势']].map(([k,l])=>`<button data-v="${k}" class="${k===view?'on':''}">${l}</button>`).join('')}</div></div><div id="vw" class="vwrap"></div><div id="pop" class="pop"></div></div>
      <div class="card sp" id="vp"></div></div>
    <div class="seatfoot"><span>当班人 <b>${esc(role().user)}</b></span><span>当前责任岗 <b>省集中监控 · 坐席 03</b></span><span id="sv">记录已暂存</span><span class="muted">新到紧急消息置顶提醒，普通告警不抢焦点</span></div>`;
  const tk=setInterval(()=>{if(!el.isConnected)return clearInterval(tk);$('#clk',el).textContent=upd()},1000);
  function drawQ(){$('#qn1',el).textContent=pend().length;$('#qn2',el).textContent=fol().length;const L=sorted(q==='待核实'?pend():fol());
    $('#urg',el).innerHTML=pend().filter(e=>e.lv<=2).length?`<i></i>紧急待核实 <b class="num">${pend().filter(e=>e.lv<=2).length}</b>`:'';
    $('#ql',el).innerHTML=L.map(e=>`<div class="qi lv${e.lv} ${e===cur?'on':''} ${e.isNew?'fresh':''}" data-id="${e.id}"><div class="r1">${tag(LV[e.lv],LVT[e.lv])}<b>${esc(e.title)}</b></div>
      <div class="r2"><span>${esc(e.site.name)}</span><span class="num">${fmtT(e.t0).slice(6)}</span></div>${e.signer||e.flags.size?`<div class="r3">${e.signer?`<span class="muted sm">${esc(e.signer)} 已签收</span>`:''}${flagTags(e,FT)}</div>`:''}</div>`).join('')||'<div class="empty">当前无待核实异常</div>';
    $$('#ql [data-id]',el).forEach(x=>x.onclick=()=>{cur=caseById(x.dataset.id);cur.isNew=false;drawQ();drawV();drawP()})}
  function drawV(){stopAll();const e=cur;if(!e){$('#vw',el).innerHTML='';return}const cams=camerasOf(e.site);const main=cams.find(c=>c.online)||cams[0],aux=cams.filter(c=>c!==main)[0]||main;
    if(view==='live'){$('#vw',el).innerHTML=`<div class="vg2"><div class="video big"><canvas></canvas><span class="osd">主镜头 · ${esc(main.name)}</span><span class="osd3">实时 · 模拟画面</span></div><div class="video big"><canvas></canvas><span class="osd">辅镜头 · ${esc(aux.name)}</span><span class="osd3">${aux.online?'实时':'离线'}</span></div></div>
      <div class="vsig"><span>同步信号</span>${['设备状态：'+(e.cat==='安防'?'防区告警':'报警'),'通信质量：良好','采集延迟：1.2 秒'].map(x=>`<em>${x}</em>`).join('')}</div>
      <div class="row vbtn"><button class="btn sm" data-x="near">查看近况</button><button class="btn sm" data-x="clip">截取片段</button><button class="btn sm" data-x="alt">切换备用镜头</button></div>`;
      $$('#vw canvas',el).forEach((cv,i)=>attachVideo(cv,{...(i?aux:main),hot:i===0&&e.lv<=2}))}
    else if(view==='replay'){$('#vw',el).innerHTML=`<div class="video big1"><canvas></canvas><span class="osd">事发回放 · ${esc(main.name)}</span><span class="osd3">${fmtT(new Date(+e.t0-120e3)).slice(6)} – ${fmtT(new Date(+e.t0+180e3)).slice(6)}</span></div>
      <div class="scrub"><span class="num">-2:00</span><div class="bar"><i style="left:40%"></i><b style="left:40%"></b></div><span class="num">+3:00</span></div><div class="row vbtn"><button class="btn sm" data-x="clip">截取片段为证据</button><button class="btn sm" data-x="speed">2 倍速</button></div>`;attachVideo($('#vw canvas',el),{...main,hot:e.lv<=2})}
    else if(view==='plan'){$('#vw',el).innerHTML=`<svg viewBox="0 0 800 420" class="plan"><rect x="20" y="20" width="760" height="380" rx="6" class="pl-o"/>${[[40,40,220,160,'主控楼'],[280,40,220,160,'高压室'],[520,40,240,160,'泵房'],[40,220,320,160,'主变区'],[380,220,380,160,e.area==='—'?'储能舱区':e.area]].map(([x,y,w,h,n])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" class="pl-r"/><text x="${x+12}" y="${y+24}" class="pl-t">${n}</text>`).join('')}
      <circle cx="610" cy="300" r="22" class="pl-p"/><circle cx="610" cy="300" r="7" class="pl-d"/><text x="640" y="305" class="pl-t b">${esc(e.obj)}</text>${cams.slice(0,4).map((c,i)=>`<g transform="translate(${120+i*170},${i%2?200:205})"><path d="M0 0 l16 -8 v16z" class="pl-c ${c.online?'':'off'}"/><text x="20" y="5" class="pl-s">${esc(c.name.slice(0,6))}</text></g>`).join('')}</svg><div class="muted sm" style="padding:0 14px 10px">图纸版本 v2.3 · 点位按测点映射定位 · 离线镜头灰色</div>`}
    else{$('#vw',el).innerHTML=`<div id="tc" style="padding:6px 14px"></div><div class="vsig"><span>关联信号</span><em>水泵状态：1# 自动运行</em><em>液位：2.4 m</em><em>通信质量：良好</em></div>`;const x=[...Array(30)].map((_,i)=>fmtT(new Date(NOW-(29-i)*60e3)).slice(6));
      requestAnimationFrame(()=>lineChart($('#tc',el),{x,series:[{name:'测值',color:'#36c5ff',values:x.map((_,i)=>i<20?60+Math.sin(i)*3:85+i)},{name:'阈值',color:'#e5484d',values:x.map(()=>90)}],h:280}))}
    $$('[data-x]',el).forEach(b=>b.onclick=()=>{const m={near:'已加载异常前后 10 分钟画面',clip:'已截取 30 秒片段，可在核实结论中引用',alt:'已切换至备用镜头（北门枪机）',speed:'回放 2 倍速'}[b.dataset.x];toast(m);if(b.dataset.x==='clip'){draft[cur.id]={...(draft[cur.id]||{}),clip:true};drawP()}})}
  function drawP(){const e=cur;if(!e){$('#vp',el).innerHTML='';return}const d=draft[e.id]||{};const signed=e.signedBy===role().user;const r=remain(e);
    let body=`<div class="vp-h"><span class="num eid">${e.id}</span>${tag(e.follow?'跟进中':'待核实','warn')}</div><div class="vp-t">${esc(e.site.name)} / ${esc(e.area)} / ${esc(e.obj)}</div>
      <div class="muted sm">${fmtT(e.t0).slice(6)} 首次 · ${e.sig.length} 次上报 · ${esc(e.fresh)} · <span class="${r.c?'c-'+r.c:''}">核实${r.t}</span></div>`;
    if(e.signer&&!signed){body+=`<div class="warn-box mt"><b>${esc(e.signer)}</b> 已签收并在处理。你可以补充证据，不能覆盖其结论。</div><div class="row mt"><button class="btn" data-a="evid">补充证据</button></div>`}
    else if(!signed){body+=`<div class="info-box mt">签收即实名承担本条核实工作。签收后加载异常前后曲线、设备状态、镜头与在场人员。</div><div class="acol mt">${pbtn('verify','开始核实','data-a="sign"','btn pri big')}<button class="btn" data-a="sup">请求支援（通知主管）</button></div>`}
    else{const c=d.c||'';body+=`<div class="row mt"><button class="btn sm" data-a="call">联系现场</button><button class="btn sm" data-a="evid">附加证据</button>${d.clip?tag('已引用片段 1 段','cyan'):''}</div>
      <div class="sub-h">核实结论</div><div class="radios hz">${['异常','疑似误报','暂无法判断'].map(x=>`<label><input type="radio" name="vc" value="${x}" ${c===x?'checked':''}> ${x}</label>`).join('')}</div><div id="vf"></div>
      <div class="acol mt"><button class="btn pri big" data-a="submit" ${c?'':'disabled'}>${c==='疑似误报'?'提交误报复核':c==='暂无法判断'?'派现场核查':'提交研判'}</button><button class="btn" data-a="sup">请求支援（通知主管）</button></div>`}
    $('#vp',el).innerHTML=`<div class="hd"><h2>当前事项</h2><div class="ex">${tag(LV[e.lv]+'（源系统）',LVT[e.lv])}</div></div><div class="bd pd">${body}</div>`;
    const vf=$('#vf',el);if(vf){const c=d.c;vf.innerHTML=c==='异常'?`<div class="form mt">${kv([['位置',`${esc(e.site.name)} ${esc(e.area)}`],['对象',esc(e.obj)],['类型',esc(e.type)],['发生时间',fmtT(e.t0)],['关联片段',d.clip?'已截取 1 段':'—']])}<label class="full">现场判断<textarea id="vj" rows="2">${esc(d.j||'画面可见异常，与信号一致')}</textarea></label></div>`:
      c==='疑似误报'?`<div class="form mt"><label>原因<select id="vr"><option>设备故障</option><option>环境干扰</option><option>人员误触 / 测试</option><option>施工影响</option></select></label><label class="full">依据（必填）<input id="vb" value="${esc(d.b||'')}" placeholder="例如：画面无烟火，探测器近 7 天误报 3 次"></label></div><div class="hint">误报需研判岗复核认可后才归档；高风险信号持续可见。</div>`:
      c==='暂无法判断'?`<div class="form mt"><label>核查人<select id="vp2"><option>${name()}（${esc(e.site.name.slice(0,2))}运维班 · 在岗）</option><option>${name()}（安保 · 在岗）</option></select></label><label>下次跟进<select id="vn"><option>15 分钟后</option><option>30 分钟后</option></select></label></div><div class="hint">例如视频离线时标记“待补证”，由现场核查补齐。</div>`:'';
      $$('[name=vc]',el).forEach(x=>x.onchange=()=>{draft[e.id]={...d,c:x.value};$('#sv',el).textContent='记录已暂存 '+upd();drawP()});
      ['vj','vb'].forEach(k=>{const i=$('#'+k,el);if(i)i.oninput=()=>{draft[e.id]={...draft[e.id],[k==='vj'?'j':'b']:i.value};$('#sv',el).textContent='记录已暂存 '+upd()}})}
    $$('#vp [data-a]',el).forEach(b=>b.onclick=()=>act(b.dataset.a))}
  function act(a){const e=cur,me=role().user,d=draft[e.id]||{};
    if(a==='sign'){e.signedBy=me;tl(e,me,'签收核实（坐席 03）');toast('已签收，开始核实');drawP();return}
    if(a==='call'){toast(`已拨打 ${e.site.name} 当班联系人（模拟）`);return}
    if(a==='evid'){d.clip=true;draft[e.id]=d;tl(e,me,'附加证据：视频片段');toast('证据已附加');drawP();return}
    if(a==='sup'){tl(e,me,'请求支援，已通知值班主管');toast('已通知值班主管（PC + 移动 + 语音），可同步申请应急支援');return}
    if(a==='submit'){if(d.c==='异常'){e.stage='待研判';e.lead=leadOf(e.site);tl(e,me,'核实结论：异常；'+(d.j||''));next(`已提交研判 → 接收岗位：${e.lead}`,e)}
      else if(d.c==='疑似误报'){const b=($('#vb',el)?.value||'').trim();if(!b){toast('请填写误报依据');return}e.stage='待研判';e.flags.add('疑似误报');tl(e,me,`核实结论：疑似误报（${$('#vr',el).value}）；${b}`);next('已提交误报复核 → 研判岗复核认可后归档',e)}
      else{e.follow=true;e.flags.add('待补证');const p=$('#vp2',el).value.replace(/（.*/,'');e.tasks.push({id:nid('T'),kind:'现场核查',must:true,team:e.site.name.slice(0,2)+'运维班',who:p,st:'待接单',due:later(15),std:'到场确认并回传照片'});tl(e,me,`暂无法判断：派 ${p} 现场核查，${$('#vn',el).value}跟进`);next(`已派 ${p} 现场核查，条目移入“跟进中”`,null)}}}
  function next(msg,e){toast(msg+(e?'。可在事件处置台跟踪':''));cur=[...pend()].sort((a,b)=>a.lv-b.lv)[0];drawQ();drawV();drawP()}
  $('#qs',el).onclick=ev=>{const b=ev.target.closest('button');if(!b)return;q=b.dataset.q;$$('#qs button',el).forEach(x=>x.classList.toggle('on',x===b));drawQ()};
  $('#vt',el).onclick=ev=>{const b=ev.target.closest('button');if(!b)return;view=b.dataset.v;$$('#vt button',el).forEach(x=>x.classList.toggle('on',x===b));drawV()};
  $('#hand',el).onclick=()=>handover(ctx);
  // 高优先级新告警：固定副窗提示，不抢当前焦点
  const tm=setInterval(()=>{if(!el.isConnected)return clearInterval(tm);const e=pend().find(x=>x.lv<=2&&x!==cur&&!x.popped);if(!e)return;e.popped=true;e.isNew=true;drawQ();
    $('#pop',el).innerHTML=`<div class="popc"><b>新到紧急</b><span>${esc(e.site.name)} ${esc(e.title)}</span><button class="btn sm" data-p="ack">知悉</button><button class="btn sm pri" data-p="go">切换查看</button></div>`;
    $('[data-p=ack]',el).onclick=()=>{$('#pop',el).innerHTML='';toast('本席已知悉（不改变设备或事件状态）')};$('[data-p=go]',el).onclick=()=>{$('#pop',el).innerHTML='';cur=e;e.isNew=false;drawQ();drawV();drawP()}},14000);
  ctx.onLeave(()=>{clearInterval(tm);clearInterval(tk);stopAll()});
  drawQ();drawV();drawP()}

export function handover(){const L=[['未结风险','E-…-017 消防水压偏低（处置中，缺恢复曲线）'],['未结风险','周界 2 防区入侵（待研判，联动部分成功）'],['在办工单','检修单 · 消防维保组 王工（执行中）'],['临时屏蔽','官渡储能电站 烟感 3-014 屏蔽中（14:00 到期）'],['未知回执','指令 C-…-523 门禁锁闭：已接收，无状态回读'],['在场作业','2# 主变检修动火作业（监护人 李强）']];
  openModal({title:'交接班 · 白班 → 中班',body:`<div class="muted">系统自动汇总以下事项，请逐项说明；接班人确认后责任转移，未接事项保留原责任并提醒主管。</div>
    <div class="ho mt">${L.map(([k,v],i)=>`<label><input type="checkbox" ${i!==4?'checked':''}><em>${k}</em><span>${esc(v)}</span></label>`).join('')}</div>
    <div class="form mt"><label>接班人<select><option>${name()}（中班 16:00–24:00）</option></select></label><label class="full">交接说明<input value="呈贡储能 3# 舱仍在应急响应中，关注簇温变化"></label></div>`,
    foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">提交交接</button>'});
  $('#ok').onclick=()=>{const n=$$('.ho input').filter(x=>!x.checked).length;closeDrawer();toast(n?`已交接。${n} 项未被接收，保留原责任并已提醒值班主管`:'已交接，全部事项由接班人确认')}}

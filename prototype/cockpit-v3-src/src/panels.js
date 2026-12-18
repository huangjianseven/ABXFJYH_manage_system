import {SITES,CITIES,COUNTIES,SYS,SYS_CAT,MATC,MATS,ALARMS,EMG,EMG_T,EMG_LOC,WATERS,RISK,LV,sum,pct,fmt,pad,hm,personsOf,mkAlarm,NOW} from './data.js';
import {state,set,onChange,scopeSites,scopeAlarms,scopeHz,scopeName,scopeK,topicOk} from './state.js';
export const $=s=>document.querySelector(s);
export let SCALE=1;const stage=$('#stage');
export let SW=1920,SH=1080;
export function fit(){SCALE=Math.min(innerWidth/1920,innerHeight/1080);SW=innerWidth/SCALE;SH=innerHeight/SCALE;
  stage.style.width=SW+'px';stage.style.height=SH+'px';stage.style.transform=`scale(${SCALE})`;stage.style.left='0px';stage.style.top='0px'}
const tip=$('#tip');
export function showTip(e,html){tip.innerHTML=html;tip.style.display='block';const b=stage.getBoundingClientRect();
  let x=(e.clientX-b.left)/SCALE+14,y=(e.clientY-b.top)/SCALE+14;const w=tip.offsetWidth,h=tip.offsetHeight;
  if(x+w>SW-10)x-=w+28;if(y+h>SH-10)y-=h+28;tip.style.left=x+'px';tip.style.top=y+'px'}
export const hideTip=()=>tip.style.display='none';
let tt;export function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(tt);tt=setTimeout(()=>t.style.display='none',2600)}
const ICO={g:'<span class="dot g"></span>',y:'<span class="dot y"></span>',r:'<span class="dot r"></span>',b:'<span class="dot b"></span>'};

/* ---------- 顶部 ---------- */
function tick(){const d=new Date();const s=Math.floor(d.getSeconds()/30)*30;
  $('#updT').textContent=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(s);
}
function fillSelects(){
  const c=$('#sCity'),k=$('#sCounty'),s=$('#sSite');
  c.innerHTML='<option value="">全部州市</option>'+CITIES.map(x=>`<option value="${x.i}">${x.name}</option>`).join('');c.value=state.city??'';
  const ks=state.city==null?[]:CITIES[state.city].counties;
  k.innerHTML='<option value="">全部县区</option>'+ks.map(i=>`<option value="${i}">${COUNTIES[i].name}</option>`).join('');k.value=state.county??'';k.disabled=state.city==null;
  const ss=SITES.filter(x=>(state.city==null||x.ci===state.city)&&(state.county==null||x.ki===state.county));
  s.innerHTML='<option value="">全部场所</option>'+ss.map(x=>`<option value="${x.id}">${x.name}</option>`).join('');s.value=state.site?state.site.id:'';
}
$('#sCity').onchange=e=>set({city:e.target.value===''?null:+e.target.value,county:null,site:null});
$('#sCounty').onchange=e=>set({county:e.target.value===''?null:+e.target.value,site:null});
$('#sSite').onchange=e=>{const s=e.target.value===''?null:SITES[+e.target.value];set(s?{city:s.ci,county:s.ki,site:s,dim:'3d'}:{site:null})};
$('#topics').onclick=e=>{const b=e.target.closest('button');if(!b)return;document.querySelectorAll('#topics button').forEach(x=>x.setAttribute('aria-pressed',x===b));set({topic:b.dataset.t})};

/* ---------- 左：人员 ---------- */
function renderPerson(){const S=scopeSites();
  const w=sum(S,s=>s.work.workers),h=sum(S,s=>s.work.high),q=sum(S,s=>s.work.qual),g=sum(S,s=>s.work.guard);
  const units=S.filter(s=>s.work.qual||s.work.guard).sort((a,b)=>(b.work.qual+b.work.guard)-(a.work.qual+a.work.guard));
  $('#personBody').innerHTML=`<div class="lights">
    <div class="light"><div class="lbl">${ICO.b}当前作业人数</div><div class="n num">${w}<small>人</small></div><div class="st">${S.filter(s=>s.work.workers).length} 个作业面</div></div>
    <div class="light"><div class="lbl">${h?ICO.y:ICO.g}高风险作业</div><div class="n num" style="color:${h?'#fcc451':'inherit'}">${h}<small>项</small></div><div class="st">动火 · 高处等</div></div>
    <div class="light"><div class="lbl">${q?ICO.r:ICO.g}资质异常</div><div class="n num" style="color:${q?'#ff8080':'#5fd676'}">${q}<small>人</small></div><div class="st">${q?'需立即核查':'全部合规'}</div></div>
    <div class="light"><div class="lbl">${g?ICO.r:ICO.g}监护缺失</div><div class="n num" style="color:${g?'#ff8080':'#5fd676'}">${g}<small>处</small></div><div class="st">${g?'需立即补位':'监护到位'}</div></div></div>
    <div class="unit-hd"><span class="lbl">异常单位</span><span class="mini">点击查看人员与资质档案</span></div>
    <div class="units">${units.slice(0,2).map(s=>`<div class="unit clickable" data-unit="${s.id}"><span class="nm">${s.name}</span>
      ${s.work.qual?`<span class="tag lv1">资质异常 ${s.work.qual}</span>`:'<span></span>'}${s.work.guard?`<span class="tag lv2">监护缺失 ${s.work.guard}</span>`:'<span></span>'}<span class="chev">›</span></div>`).join('')||'<div class="mini" style="padding:8px">当前范围无资质异常或监护缺失</div>'}</div>`;
}
/* 人员下钻抽屉（两层：单位 → 人员档案） */
function openUnit(s){const P=personsOf(s);const dw=$('#drawer');
  dw.innerHTML=`<div class="dw-h"><div class="ti">${s.name} · 作业人员</div><div class="sub">${CITIES[s.ci].name} · ${COUNTIES[s.ki].name} · 当前作业 ${P.length} 人 · 资质异常 ${s.work.qual} 人 · 监护缺失 ${s.work.guard} 处</div><button class="x" id="dwX" aria-label="关闭">×</button></div>
  <div class="dw-b"><table class="pt"><thead><tr><th>姓名</th><th>岗位</th><th>作业面</th><th>安全码</th><th>资质</th><th>监护</th></tr></thead><tbody>
  ${P.map((p,i)=>`<tr class="p" data-pi="${i}"><td>${p.name}</td><td>${p.job}</td><td>${p.face}</td><td><span class="tag ${p.code==='绿码'?'ok':'lv3'}">${p.code}</span></td>
    <td><span class="tag ${p.qual==='有效'?'ok':'lv1'}">${p.qual}</span></td><td><span class="tag ${p.guard==='到位'?'ok':'lv2'}">${p.guard}</span></td></tr>
    <tr class="ar" data-ar="${i}" style="display:none"><td colspan="6" class="arch">资质档案　<b>${p.cert}</b>　证号 <b class="num">${p.certNo}</b>　有效期至 <b class="num">${p.exp}</b><br>
      培训记录　<b>${p.train}</b>　安全考试 <b class="num">${p.safe}</b> 分　作业安全告知卡 <b>已签署</b></td></tr>`).join('')}</tbody></table></div>`;
  dw.classList.add('open');$('#dwX').onclick=()=>dw.classList.remove('open');
  dw.querySelector('tbody').onclick=e=>{const r=e.target.closest('tr.p');if(!r)return;const a=dw.querySelector(`[data-ar="${r.dataset.pi}"]`);a.style.display=a.style.display==='none'?'':'none'}}
/* ---------- 左：财产 ---------- */
function renderProp(){const S=scopeSites();
  const top=[...S].sort((a,b)=>a.risk-b.risk||b.prop.abn-a.prop.abn).slice(0,3);
  $('#propBody').innerHTML=`<div class="stat4">
    <div class="s"><div class="n num">${sum(S,s=>s.prop.sub)}</div><div class="lbl">变电站/换流站</div></div>
    <div class="s"><div class="n num">${sum(S,s=>s.prop.trans)}</div><div class="lbl">变压器</div></div>
    <div class="s"><div class="n num">${sum(S,s=>s.prop.ess)}</div><div class="lbl">储能电站</div></div>
    <div class="s"><div class="n num">${fmt(sum(S,s=>s.prop.key))}</div><div class="lbl">重点设备</div></div></div>
    <div class="mini" style="margin-top:8px">风险位置 TOP3 · <span style="color:#f7a57d">重点设备异常 ${sum(S,s=>s.prop.abn)} 台</span></div>
    <div class="risk-list">${top.map(s=>`<div class="r clickable" data-site="${s.id}"><span class="tag lv${s.risk}">${RISK[s.risk]}</span><span class="nm">${s.name}</span><span class="mini">${CITIES[s.ci].name}</span></div>`).join('')}</div>`}
/* ---------- 左：物资 ---------- */
const MCOL={可用:'#0aac23',待检:'#338ced',临期待换:'#fbb315',缺损:'#dc3c3d',调拨中:'#00a888'};
function renderMat(){const S=scopeSites();
  const rows=MATC.map(c=>{const d={};MATS.forEach(k=>d[k]=sum(S,s=>s.mat[c][k]));d.tot=sum(MATS,k=>d[k]);return[c,d]});
  const due=sum(rows,r=>r[1]['临期待换']),dmg=sum(rows,r=>r[1]['缺损']),mov=sum(rows,r=>r[1]['调拨中']);
  $('#matBody').innerHTML=`<div class="mat-legend">${MATS.map(k=>`<span><i style="background:${MCOL[k]}"></i>${k}</span>`).join('')}</div>
   ${rows.map(([c,d])=>`<div class="mrow"><span class="lbl">${c}</span><div class="stack">${MATS.filter(k=>d[k]>0).map(k=>`<i style="flex:${Math.max(d[k],d.tot*.015)};background:${MCOL[k]}" data-mt="${c}|${k}|${d[k]}|${d.tot}"></i>`).join('')}</div><span class="rt">可用 <b class="num" style="color:var(--text)">${pct(d['可用'],d.tot).toFixed(0)}%</b></span></div>`).join('')}
   <div class="move"><div>该更换 <b class="num" style="color:#fcc451">${due}</b>件</div><div>该修补 <b class="num" style="color:#ff8080">${dmg}</b>件</div><div>调拨在途 <b class="num" style="color:#2fd3b0">${mov}</b>件</div></div>`}
/* ---------- 左：达标 ---------- */
function renderStd(){const S=scopeSites();
  const inner=pct(S.filter(s=>s.std.inner).length,S.length),gov=pct(S.filter(s=>s.std.gov).length,S.length);
  $('#stdBody').innerHTML=`<div class="std-top"><div class="s"><div class="lbl">内部安防<br>总达标率</div><div class="n num">${inner.toFixed(1)}<small>%</small></div></div>
    <div class="s"><div class="lbl">政府安防<br>总达标率</div><div class="n num">${gov.toFixed(1)}<small>%</small></div></div></div>
    <div class="std-lv">${[1,2,3].map(l=>{const ss=S.filter(s=>s.std.level===l),ok=ss.filter(s=>s.std.inner&&s.std.gov).length;
      return`<div data-tip="${LV[l]}目标单位|${ss.length} 个，达标 ${ok} 个"><div class="lbl"><span>${LV[l]}目标</span><b class="num">${ss.length?pct(ok,ss.length).toFixed(1)+'%':'—'}</b></div><div class="bar"><i style="width:${pct(ok,ss.length)}%"></i></div></div>`}).join('')}</div>`}

/* ---------- 中上：全域总览 ---------- */
function devAgg(S){let on=0,tot=0;S.forEach(s=>Object.values(s.dev).forEach(d=>{on+=d.on+d.alarm;tot+=d.tot}));return{on,tot}}
function renderOv(){const S=scopeSites(),A=scopeAlarms(),H=scopeHz();const{on,tot}=devAgg(S);const k=scopeK();
  const today=Math.round(342*k)+A.filter(a=>a.fresh!==undefined&&a.fresh!==false).length;const plan=sum(S,s=>s.duty.plan),act=plan-Math.round(plan*.03);
  const hi=S.filter(s=>s.risk<=2).length;const open=H.filter(h=>h.prog<100).length;
  const items=[['安消场所',S.length,'个',state.city==null?`覆盖 ${CITIES.length} 州市 ${COUNTIES.length} 县区`:scopeName()],['设备在线率',pct(on,tot).toFixed(1),'%','接入 '+fmt(tot)+' 台'],
    ['今日告警',today,'起','高等级 '+A.filter(a=>a.lv<=2).length+' 起',A.some(a=>a.lv===1)],['风险场所',hi,'个','重大 '+S.filter(s=>s.risk===1).length+' · 较大 '+S.filter(s=>s.risk===2).length,hi>0&&S.some(s=>s.risk===1)],
    ['隐患未整改',open,'项',H.filter(h=>h.due<0).length+' 项已超期'],['值班到岗率',pct(act,plan).toFixed(1),'%','实到 '+act+' / 应到 '+plan]];
  const em=S.includes(EMG);
  const ai=em?`${EMG.name} 3# 储能舱存在热失控风险，已自动直达决策层并启动二级响应，现场处置中；${scopeName()}其余场所运行总体平稳，${A.filter(a=>a.cat==='sec').length} 起周界类告警集中在夜间时段，建议加强夜间巡防；${sum(S,s=>s.work.qual)} 名作业人员资质异常需在开工前核查。`
    :`${scopeName()}运行总体平稳：设备在线率 ${pct(on,tot).toFixed(1)}%，实时告警 ${A.length} 起；${sum(S,s=>s.work.qual)} 名作业人员资质异常、${sum(S,s=>s.work.guard)} 处监护缺失需关注；${H.filter(h=>h.due<0).length} 项隐患整改超期。`;
  $('#ovScope').textContent='数据范围：'+scopeName();
  $('#ovBody').innerHTML=`<div class="kpis">${items.map(([l,n,u,d,al])=>`<div class="kpi${al?' alert':''}"><div class="lbl">${l}</div><div class="n num">${n}<small>${u}</small></div><div class="d">${d}</div></div>`).join('')}</div>
    <div class="ai-line"><span class="ai-b">AI 研判</span><span>${ai}</span></div>`}

/* ---------- 中下：设备 ---------- */
const DCOL={on:'var(--good)',alarm:'var(--crit)',fault:'var(--serious)',shield:'var(--neutral)',off:'var(--off)'};
const DNAME={on:'在线',alarm:'告警',fault:'故障',shield:'屏蔽',off:'离线'};
export function stackHtml(d,sys){return`<div class="stack">${['on','alarm','fault','shield','off'].filter(k=>d[k]>0).map(k=>`<i style="flex:${Math.max(d[k],d.tot*.012)};background:${DCOL[k]}" data-sys="${sys}|${k}|${d[k]}|${d.tot}"></i>`).join('')}</div>`}
function renderDev(){const S=scopeSites();
  const list=SYS.filter(k=>state.topic==='all'||state.topic==='emg'||state.topic==='power'||SYS_CAT[k]===state.topic);
  $('#devGrid').innerHTML=list.map(k=>{const d={tot:0,on:0,alarm:0,fault:0,shield:0,off:0};S.forEach(s=>{const x=s.dev[k];if(x)for(const f in d)d[f]+=x[f]});
    if(!d.tot)return`<div class="drow"><span class="nm">${k}</span><span class="mini">本范围未接入</span><span></span></div>`;
    return`<div class="drow${d.alarm?' hl':''}"><span class="nm">${k}</span>${stackHtml(d,k)}<span class="rt">在线率 <b class="num">${pct(d.on+d.alarm,d.tot).toFixed(1)}%</b></span></div>`}).join('')}

/* ---------- 右：告警 ---------- */
function renderAlarm(){const A=scopeAlarms().sort((a,b)=>a.lv-b.lv||b.t-a.t),H=scopeHz();
  $('#aCnt').textContent=A.length;$('#hCnt').textContent=H.length;const box=$('#alist');
  box.innerHTML=state.tab==='alarm'?(A.map(a=>`<div class="aitem${a.lv===1?' pin':''}${a.fresh?' fresh':''}" data-site="${a.site.id}">
      <span class="tag lv${a.lv}">${a.lv===1?'置顶 · ':''}${LV[a.lv]}</span><span class="t1">${a.type}</span><span class="st">${a.status}</span>
      <div class="t2"><span>${a.site.name} · ${CITIES[a.site.ci].name}</span><span class="num">${hm(a.t)}</span></div></div>`).join('')||'<div class="mini" style="padding:20px;text-align:center">当前范围暂无告警</div>')
    :H.map(h=>`<div class="aitem" data-site="${h.site.id}"><span class="tag lv${h.lv}">${LV[h.lv]}隐患</span><span class="t1">${h.type}</span><span class="st" style="color:${h.due<0?'#ff8a8a':'inherit'}">${h.due<0?'超期 '+(-h.due)+' 天':'剩余 '+h.due+' 天'}</span>
      <div class="hz-prog"><span class="mini" style="width:150px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${h.site.name}</span><div class="bar"><i style="width:${h.prog}%"></i></div><span class="mini num">${h.prog}%</span></div></div>`).join('')}
document.querySelector('#p-alarm .tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;state.tab=b.dataset.tab;document.querySelectorAll('#p-alarm .tabs button').forEach(x=>x.setAttribute('aria-selected',x===b));renderAlarm()};
let dir=1;setInterval(()=>{const b=$('#alist');if(b.matches(':hover'))return;if(b.scrollTop+b.clientHeight>=b.scrollHeight-2)dir=-1;if(b.scrollTop<=0)dir=1;b.scrollTop+=dir*.6},40);

/* ---------- 右：值班 ---------- */
function renderDuty(){const S=scopeSites(),A=scopeAlarms(),k=scopeK();const plan=sum(S,s=>s.duty.plan),act=plan-Math.round(plan*.03);
  const st=[['待确认',A.filter(a=>a.status==='待确认').length],['已派单',A.filter(a=>a.status==='已派单').length],['处置中',A.filter(a=>/处置中|联动|直达/.test(a.status)).length],['待核验',Math.round(6*k)],['已闭环',Math.round(132*k)]];
  const cities=state.city==null?CITIES.map(c=>[c.name,c.i]):CITIES[state.city].counties.map(i=>[COUNTIES[i].name,i]);
  $('#dutyBody').innerHTML=`<div class="duty-top"><div class="s"><div class="lbl">值班到岗 / 应到</div><div class="n num">${act}<small>/${plan}</small></div></div>
    <div class="s"><div class="lbl">待办事项</div><div class="n num" style="color:#fcc451">${st[0][1]+st[1][1]}<small>件</small></div></div>
    <div class="s"><div class="lbl">今日闭环率</div><div class="n num">${pct(st[4][1],sum(st,s=>s[1])).toFixed(1)}<small>%</small></div></div></div>
    <div class="flow">${st.map(([n,v])=>`<div class="st"><div class="n num">${v}</div><div class="lbl">${n}</div></div>`).join('')}</div>
    <div class="duty-foot"><span>平均响应 <b class="num">2.8</b> 分钟</span><span>平均处置 <b class="num">36</b> 分钟</span><span>超时未闭环 <b class="num" style="color:#ff8a8a">${Math.round(3*k)}</b> 件</span></div>
    <div class="city-close"><div class="mini" style="margin-bottom:6px">值班长</div><div class="lbl" style="line-height:1.8">${state.city==null?'省级：总值班 1 人 · 州市值班长 '+CITIES.length+' 人在岗':scopeName()+'：值班长 1 人 · 安保 '+Math.max(2,Math.round(plan*.4))+' 人 · 消防 '+Math.max(1,Math.round(plan*.3))+' 人'}</div></div>`}

/* ---------- 重大事件（扁平直达，只读） ---------- */
function renderMajor(){const show=state.topic!=='sec'&&(state.city==null||state.city===EMG.ci)&&(state.site==null||state.site===EMG);const m=$('#major');m.style.display=show?'':'none';if(!show)return;
  const at=x=>hm(new Date(EMG_T.getTime()+x*60000));const min=Math.max(1,Math.round((Date.now()-EMG_T)/60000));
  m.innerHTML=`<div class="mh"><span class="lv">一级</span><span class="ti">重大事件 · 储能舱热失控风险</span><span class="lv" style="background:#6b5a1a">演示</span><span class="direct">系统直推决策层</span></div>
  <div class="brief"><b>${EMG.name}</b> · 3# 储能舱 T-0312 <b class="num">68.4℃</b> · 工单 <span class="num">GD-20261217-0042</span> · 持续 <b class="num">${min}</b> 分钟</div>
  <div class="mb"><span>站所</span><span><b>${EMG_LOC()} · ${EMG.name}</b></span>
    <span>设备</span><span><b>3# 储能舱 · 2 簇温度传感器 T-0312</b>　最高 <b class="num">68.4℃</b></span>
    <span>工单</span><span><b class="num">GD-20261217-0042</b>　应急处置 · 值班主管负责</span>
    <span>时间</span><span><b class="num">${at(0)}</b> 发生 · <b class="num">${at(1)}</b> 直达省级决策层 · 持续 <b class="num">${min}</b> 分钟</span></div>
  <div class="steps"><div class="done">异常感知</div><div class="done">风险研判</div><div class="done">自动联动</div><div class="done">二级响应</div><div class="cur">现场处置</div><div>闭环复盘</div></div>
  <span class="upd">最新进展 ${at(18)}：舱内温度回落至 52.1℃，持续监测；应急队伍 2 支到场，属地消防已联动</span>`}
$('#major').onclick=()=>set({city:EMG.ci,county:EMG.ki,site:EMG,dim:'3d',focus:'cab3'});

/* ---------- 智能问答 ---------- */
const msgs=$('#msgs');function say(t,w){const d=document.createElement('div');d.className='m '+w;d.textContent=t;msgs.appendChild(d);msgs.scrollTop=msgs.scrollHeight}
const QS=['现在有哪些重大事件？','哪些单位人员资质异常？','生成今日安消态势汇报','哪些物资该更换了？','调看呈贡储能电站 3# 舱'];
$('#chips').innerHTML=QS.map(q=>`<button>${q}</button>`).join('');$('#chips').onclick=e=>{const b=e.target.closest('button');if(b)ask(b.textContent)};
$('#aiForm').onsubmit=e=>{e.preventDefault();const v=$('#aiIn').value.trim();if(v){ask(v);$('#aiIn').value=''}};
$('#ai-fab').onclick=()=>{$('#ai').classList.add('open');if(!msgs.children.length)say('您好，我是安消智能助手。可以用自然语言查询态势、调看画面、生成汇报材料和处置提示。当前数据范围：'+scopeName()+'。','b')};
$('#aiClose').onclick=()=>$('#ai').classList.remove('open');
function ask(q){say(q,'u');const S=scopeSites(),A=scopeAlarms();let a;
  if(/重大|事件|告警/.test(q))a=`当前重大事件 1 起，已由系统直推至省级决策层：\n· 站所：${EMG_LOC()} ${EMG.name}\n· 设备：3# 储能舱 2 簇温度传感器 T-0312，最高 68.4℃\n· 工单：GD-20261217-0042，现场处置中，温度已回落。\n另有二级告警 ${A.filter(x=>x.lv===2).length} 起，均在处置流程中。`;
  else if(/资质|人员|监护/.test(q)){const u=S.filter(s=>s.work.qual||s.work.guard).slice(0,6);a=`${scopeName()}资质异常 ${sum(S,s=>s.work.qual)} 人、监护缺失 ${sum(S,s=>s.work.guard)} 处，涉及单位：\n`+u.map(s=>`· ${s.name}：资质异常 ${s.work.qual}，监护缺失 ${s.work.guard}`).join('\n')+'\n可在左侧「异常单位」查看人员清单与资质档案。'}
  else if(/汇报|报告|材料/.test(q)){const{on,tot}=devAgg(S);a=`【${scopeName()}安消态势简报】\n一、总体：接入场所 ${S.length} 个，设备 ${fmt(tot)} 台，在线率 ${pct(on,tot).toFixed(1)}%。\n二、重大事件：${EMG.name} 3# 舱热失控风险，二级响应，处置中。\n三、告警：实时 ${A.length} 起，高等级 ${A.filter(x=>x.lv<=2).length} 起。\n四、人员：当前作业 ${sum(S,s=>s.work.workers)} 人，资质异常 ${sum(S,s=>s.work.qual)} 人。\n五、物资：临期待换 ${sum(S,s=>sum(MATC,c=>s.mat[c]['临期待换']))} 件，缺损 ${sum(S,s=>sum(MATC,c=>s.mat[c]['缺损']))} 件。\n（草稿，可导出为文档后修改）`}
  else if(/物资|更换|临期/.test(q)){a=`${scopeName()}临期待换 ${sum(S,s=>sum(MATC,c=>s.mat[c]['临期待换']))} 件、缺损 ${sum(S,s=>sum(MATC,c=>s.mat[c]['缺损']))} 件，其中消防设备占比最高。地图「物资点位」图层可查看所在库房。`}
  else if(/调看|画面|视频|3#/.test(q)){a=`已切换至「${EMG.name}」数字孪生，定位 3# 储能舱（演示）。`;set({city:EMG.ci,county:EMG.ki,site:EMG,dim:'3d',focus:'cab3'})}
  else a='演示版支持：重大事件、人员资质、态势汇报、物资更换、画面调看。正式版基于内部制度、预案和事件资料回答更多问题。';
  setTimeout(()=>say(a,'b'),350)}

/* ---------- 通用事件 ---------- */
document.addEventListener('mousemove',e=>{
  const t=e.target.closest('[data-tip]');if(t){const p=t.dataset.tip.split('|');return showTip(e,`<div class="h">${p[0]}</div>${p.slice(1).map(x=>`<div>${x}</div>`).join('')}`)}
  const i=e.target.closest('[data-sys]');if(i){const[s,k,v,tot]=i.dataset.sys.split('|');return showTip(e,`<div class="h">${s} · ${DNAME[k]}</div><div>${fmt(+v)} 台（${pct(+v,+tot).toFixed(1)}%）</div><div class="k">接入 ${fmt(+tot)} 台</div>`)}
  const m=e.target.closest('[data-mt]');if(m){const[c,k,v,tot]=m.dataset.mt.split('|');return showTip(e,`<div class="h">${c} · ${k}</div><div>${fmt(+v)} 件（${pct(+v,+tot).toFixed(1)}%）</div>`)}
  if(!e.target.closest('canvas'))hideTip()});
document.addEventListener('click',e=>{const u=e.target.closest('[data-unit]');if(u)return openUnit(SITES[+u.dataset.unit]);
  const s=e.target.closest('[data-site]');if(s){const x=SITES[+s.dataset.site];set({city:x.ci,county:x.ki,site:x,dim:'3d',focus:x===EMG?'cab3':null})}});

export function renderAll(){fillSelects();renderPerson();renderProp();renderMat();renderStd();renderOv();renderDev();renderAlarm();renderDuty();renderMajor()}
function fsInit(){const b=$('#fsBtn');if(!b)return;const lab=()=>b.querySelector('span').textContent=document.fullscreenElement?'退出全屏':'全屏';
  b.onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen()};document.addEventListener('fullscreenchange',lab)}
export function initPanels(){fsInit();fit();addEventListener('resize',fit);tick();setInterval(tick,1000);renderAll();onChange(renderAll);
  setInterval(()=>{const a=mkAlarm(new Date(),true);a.lv=Math.max(2,a.lv);ALARMS.push(a);if(ALARMS.length>42)ALARMS.splice(ALARMS.findIndex(x=>!x.emg),1);renderOv();renderAlarm();renderDuty();setTimeout(()=>a.fresh=false,2500)},12000);
  setInterval(renderMajor,30000)}

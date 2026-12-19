import {$,$$,esc,tag,kpis,filterBar,bindFilters,mountTable,openDrawer,openModal,closeDrawer,toast,head,prog,kv,timeline,steps,tabs,card,fmtDT,fmtT,pct,ICON,lineChart,barChart,pad,confirmBox} from '../ui.js';
import {SITES,CITIES,WARNS,RULES,PUSH,HAZARDS,EMG,EMG_T,LV,state,role,mySites,NOW,ago,name,mulberry32,personsOf} from '../store.js';

const lvT=['','crit','serious','warn','info'];const MGR=()=>['prov','city','base','pro','cmd'].includes(state.role);
const stT={待确认:'warn',已派单:'info',处置中:'cyan',联动执行中:'cyan',已升级应急:'crit',已关闭:'neutral'};
const CHAIN=['多源接入','告警归一','分级分类','融合研判','通知推送','确认','派单','处置','关闭'];
const catN={fire:'消防',sec:'安保',person:'人员',mat:'物资'};

/* ================= 预警处置工作台 ================= */
import {openDossier} from './dossier.js';
function desk(el,ctx){el.addEventListener('click',e=>{const a=e.target.closest('[data-dos]');if(a)openDossier(a.dataset.dos)});let st='待确认',cur=null;const ST=['待确认','已派单','处置中','联动执行中','已升级应急'];
  el.innerHTML=head('预警处置工作台','待办告警的确认、派单、升级、关闭在同一工作台集中处理')+`<div id="k"></div><div class="grid mt" style="grid-template-columns:440px minmax(0,1fr);align-items:start"><div class="card"><div class="hd" style="height:auto;padding:0 6px"><div id="tb" style="width:100%"></div></div><div id="q" style="max-height:760px;overflow:auto"></div></div><div id="d"></div></div>`;
  const drawK=()=>{$('#k',el).innerHTML=kpis([{l:'待确认',v:WARNS.filter(w=>w.status==='待确认').length,u:'条',tone:'warn'},{l:'处置中',v:WARNS.filter(w=>/派单|处置|联动/.test(w.status)).length,u:'条',tone:'info'},{l:'一级 / 二级',v:`${WARNS.filter(w=>w.lv===1).length} / ${WARNS.filter(w=>w.lv===2).length}`,u:'条',tone:'crit'},{l:'今日已关闭',v:WARNS.filter(w=>w.status==='已关闭').length+86,u:'条',tone:'good'},{l:'平均确认时长',v:'2.8',u:'分钟'}])};
  function drawQ(){$('#tb',el).innerHTML=tabs(ST.map(s=>[s,s.replace('联动执行中','联动中').replace('已升级应急','已升级'),WARNS.filter(w=>w.status===s).length]),st);$$('#tb [data-tab]',el).forEach(b=>b.onclick=()=>{st=b.dataset.tab;drawQ()});
    const L=WARNS.filter(w=>w.status===st).sort((a,b)=>a.lv-b.lv||b.t-a.t);if(!cur||!L.includes(cur))cur=L[0]||null;
    $('#q',el).innerHTML=L.map(w=>`<div class="li" data-w="${w.id}" style="grid-template-columns:4px 1fr;${w===cur?'background:rgba(47,140,255,.18)':''}"><div class="pri" style="background:${['','#e5484d','#f18a59','#fbb315','#338ced'][w.lv]}"></div><div><div class="t1" style="font-size:15px">${tag(LV[w.lv],lvT[w.lv])}${esc(w.type)}</div><div class="t2"><span>${esc(w.site.name)}</span><span>${fmtT(w.t)}</span><span>${catN[w.cat]}</span>${w.merged>1?`<span>归一 ${w.merged} 条</span>`:''}</div></div></div>`).join('')||'<div class="empty">该状态暂无预警</div>';
    $$('[data-w]',el).forEach(d=>d.onclick=()=>{cur=WARNS.find(w=>w.id===d.dataset.w);drawQ()});drawD()}
  function drawD(){const w=cur;if(!w){$('#d',el).innerHTML=card('预警详情','<div class="empty">请选择左侧预警</div>');return}
    const idx={待确认:5,已派单:7,处置中:7,联动执行中:7,已升级应急:7,已关闭:9}[w.status];const r=mulberry32(w.t.getMinutes()+7);
    const raws=[...Array(w.merged)].map((_,i)=>({t:new Date(w.t.getTime()+i*41000),src:i===0?w.src:['视频智能分析','巡检机器狗','人工上报'][i%3],txt:i===0?w.type:['AI 识别疑似烟雾 0.91','红外测温 66℃','值班员电话报告'][i%3]}));
    $('#d',el).innerHTML=card(`${tag(LV[w.lv]+'预警',lvT[w.lv])} ${esc(w.type)}`,`${steps(CHAIN,idx)}
      <div class="grid g2 mt" style="gap:18px"><div><div class="sec"><h4>预警信息</h4>${kv([['事件主编号',`<a class="num" data-dos="${w.ev}">${w.ev} ›</a>`],['预警编号',`<span class="num">${w.id}</span>`],['状态',tag(w.status,stT[w.status])],['场所',esc(w.site.name)],['所属',`${CITIES[w.site.ci].name}`],['类别',catN[w.cat]],['来源系统',w.src],['发生时间',fmtDT(w.t)],['责任人',esc(w.owner)]])}</div>
        <div class="sec"><h4>多源融合研判</h4><div class="note-box">${w.merged>1?`${w.merged} 个系统在 2 分钟内同时触发，关联度 ${(0.82+r()*.15).toFixed(2)}，排除误报，`:'单源触发，结合历史误报率 '+(r()*20).toFixed(0)+'% 研判，'}风险等级定为 <b>${LV[w.lv]}</b>。${w.lv<=2?'建议立即派单现场核实并启动联动预案。':'建议值班员确认后派单处置。'}</div></div></div>
        <div><div class="sec"><h4>归一前原始信号（${w.merged}）</h4>${raws.map(x=>`<div style="padding:7px 0;border-bottom:1px solid var(--line);font-size:14px"><div>${esc(x.txt)}</div><div class="muted" style="font-size:13px">${fmtT(x.t)} · ${esc(x.src)}</div></div>`).join('')}</div>
        <div class="sec"><h4>推送与送达</h4>${[['值班员（大屏 + PC）','已读'],['场所负责人（移动应用）','已读'],['专业主管（移动应用）',w.lv<=2?'已读':'已送达'],...(w.lv===1?[['分管领导（语音）','已接听']]:[])].map(([a,b])=>`<div class="row" style="padding:6px 0;font-size:14px"><span class="sp">${a}</span>${tag(b,b==='已送达'?'info':'good')}</div>`).join('')}</div></div></div>
      <div class="row mt" style="justify-content:flex-end;gap:8px;border-top:1px solid var(--line);padding-top:12px"><button class="btn" id="vv">调阅视频</button><button class="btn" id="an">融合研判与推演</button>
        ${w.status==='待确认'?'<button class="btn pri" id="cf">确认</button>':''}${MGR()&&w.status!=='已升级应急'?'<button class="btn" id="pd">派单</button><button class="btn dan" id="up">升级</button><button class="btn" id="cl">关闭</button>':''}</div>`,`<span class="num">${fmtDT(w.t)}</span>`);
    $('#vv',el).onclick=()=>ctx.go('monitor/video');$('#an',el).onclick=()=>ctx.go('warn/analysis');
    const fin=(s,m)=>{w.status=s;toast(m);drawK();drawQ()};
    if($('#cf',el))$('#cf',el).onclick=()=>fin('处置中','已确认，预警进入处置环节');
    if($('#pd',el))$('#pd',el).onclick=()=>{const P=personsOf(w.site).slice(0,5);openModal({title:'派单',body:`<div class="muted" style="margin-bottom:8px">推荐处置人员（按责任链与距离）</div>${P.map((p,i)=>`<label class="row" style="padding:7px 0;border-bottom:1px solid var(--line);cursor:pointer"><input type="radio" name="pp" ${i?'':'checked'}><span style="width:70px">${p.name}</span><span class="muted sp">${p.job} · ${p.face}</span>${tag(p.qual==='有效'?'资质有效':p.qual,p.qual==='有效'?'good':'crit')}</label>`).join('')}
      <div class="row mt"><span class="muted" style="width:70px">时限</span><select class="inp"><option>30 分钟内到场</option><option>1 小时内</option><option>当日</option></select></div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="pok">派单</button>'});$('#pok').onclick=()=>{closeDrawer();fin('已派单','已派单，工单同步至处置人员工作台')}};
    if($('#up',el))$('#up',el).onclick=()=>confirmBox('升级为应急事件',`将「${esc(w.site.name)} · ${esc(w.type)}」升级为应急事件，推送应急指挥调度中心并通知分管领导。`,'确认升级',()=>fin('已升级应急','已升级，应急指挥调度中心已接收'));
    if($('#cl',el))$('#cl',el).onclick=()=>{openModal({title:'关闭预警',body:`<div class="row" style="margin-bottom:10px"><span class="muted" style="width:80px">关闭原因</span><select class="inp" style="flex:1"><option>处置完毕</option><option>误报</option><option>重复告警</option><option>设备检修测试</option></select></div><div class="row"><span class="muted" style="width:80px">说明</span><input class="inp" style="flex:1"></div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="cok">关闭预警</button>'});$('#cok').onclick=()=>{closeDrawer();fin('已关闭','预警已关闭，进入趋势与根因分析样本')}}}
  drawK();drawQ()}

/* ================= 预警事件中心 ================= */
function events(el,ctx){let f={};
  el.innerHTML=head('预警事件中心','六大系统告警统一进入事件总线，归一为标准预警事件并统一编码；按等级、类型、场所、时段分级分类管理')+
    kpis([1,2,3,4].map(l=>({l:LV[l]+'预警',v:WARNS.filter(w=>w.lv===l).length,u:'条',tone:lvT[l]})).concat([{l:'归一前原始告警',v:WARNS.reduce((t,w)=>t+w.merged,0)+212,u:'条',s:'归一压缩率 78.4%'}]))+`<div class="mt"></div>`+
    filterBar([{k:'q',type:'text',ph:'编号、场所、类型'},{k:'l',l:'等级',opts:['一级','二级','三级','四级']},{k:'c',l:'类别',opts:['消防','安保','人员','物资']},{k:'s',l:'状态',opts:Object.keys(stT)},{k:'p',l:'时段',opts:['白天 08–20','夜间 20–08']}])+`<div id="tbl"></div>`;
  const T=mountTable($('#tbl',el),{rows:WARNS,onRow:w=>{ctx.go('warn/desk')},cols:[{t:'预警编号',r:w=>`<span class="num">${w.id}</span>`},{t:'等级',r:w=>tag(LV[w.lv],lvT[w.lv])},{t:'类别',r:w=>catN[w.cat]},{t:'预警事件',k:'type'},{t:'场所',r:w=>esc(w.site.name)},{t:'来源系统',k:'src'},{t:'归一',align:'r',r:w=>w.merged},{t:'发生时间',r:w=>fmtT(w.t)},{t:'状态',r:w=>tag(w.status,stT[w.status])}]});
  bindFilters(el,v=>{f=v;T.set(WARNS.filter(w=>(!f.l||LV[w.lv]===f.l)&&(!f.c||catN[w.cat]===f.c)&&(!f.s||w.status===f.s)&&(!f.q||(w.id+w.site.name+w.type).includes(f.q))&&(!f.p||(f.p.startsWith('白天')?w.t.getHours()>=8&&w.t.getHours()<20:w.t.getHours()<8||w.t.getHours()>=20))).sort((a,b)=>a.lv-b.lv||b.t-a.t))})}

/* ================= 人财物异常预警 ================= */
function prm(el,ctx){const S=SITES;const sum=f=>S.reduce((t,s)=>t+f(s),0);
  const G=[['人员异常','#2f8cff',[['陌生人员',12],['超时滞留',7],['证书到期',sum(s=>s.cert.soon)],['值班脱岗',3],['资质异常入场',sum(s=>s.work.qual)]]],
    ['财产异常','#e76624',[['周界入侵',9],['设备异常',sum(s=>s.prop.abn)],['烟火风险',4],['重点部位异常',6]]],
    ['物资异常','#00a888',[['临期',sum(s=>s.mat['消防设备']['临期待换'])],['库存不足',sum(s=>s.mat['应急物资']['缺损']>2?1:0)+11],['缺损',sum(s=>s.mat['消防设备']['缺损'])],['未按计划更换',8]]]];
  el.innerHTML=head('人财物异常预警','针对人员、财产、物资异常主动提醒，推送至各级责任人')+`<div class="grid g3">${G.map(([t,c,items])=>card(t,`<div class="grid g2" style="gap:8px">${items.map(([n,v])=>`<div class="mini-stat" style="cursor:pointer" data-n="${n}"><span class="v num" style="color:${v?c:'inherit'}">${v}</span><span class="l">${n}</span></div>`).join('')}</div>`)).join('')}</div><div class="mt" id="list"></div>`;
  const rows=[...Array(36)].map((_,i)=>{const g=G[i%3];const it=g[2][i%g[2].length];const s=S[(i*7)%S.length];return{g:g[0],n:it[0],s,t:ago(i*23+5),obj:g[0]==='人员异常'?`${personsOf(s)[0]?.name||'—'}`:g[0]==='物资异常'?`${['干粉灭火器 4kg','正压式呼吸器','应急照明灯','防毒面具'][i%4]}`:`${['周界防区 3','1# 主变','电缆层','蓄电池室'][i%4]}`,st:i%4===0?'待处理':'已推送'}});
  const T=mountTable($('#list',el),{rows,cols:[{t:'时间',r:x=>fmtT(x.t)},{t:'类别',r:x=>tag(x.g,x.g==='人员异常'?'info':x.g==='财产异常'?'serious':'teal')},{t:'异常类型',k:'n'},{t:'对象',r:x=>esc(x.obj)},{t:'场所',r:x=>esc(x.s.name)},{t:'状态',r:x=>tag(x.st,x.st==='待处理'?'warn':'good')},{t:'',r:()=>'<button class="btn sm">查看</button>'}]});
  $$('[data-n]',el).forEach(d=>d.onclick=()=>T.set(rows.filter(r=>r.n===d.dataset.n)))}

/* ================= 融合研判与事件链推演 ================= */
function analysis(el,ctx){
  el.innerHTML=head('多源事件融合研判与事件链推演','关联多系统同时触发情况，自动过滤误报并研判风险等级；基于机理模型推演风险扩散路径和次生影响')+
    `<div class="filters"><label class="fld">研判对象<select><option>${WARNS[WARNS.length-1].id} · ${esc(EMG.name)} 3# 储能舱热失控风险</option></select></label><span class="sp"></span>${tag('一级 · 已升级应急','crit')}</div>
    <div class="grid g2"><div id="fu"></div><div id="ch"></div></div><div class="mt" id="aff"></div>`;
  const src=[['储能消防','3# 舱 2 簇 T-0312 68.4℃',30],['视频智能分析','舱外疑似烟雾 0.91',95],['可燃气体','舱内 CO 42 ppm',160],['巡检机器狗','红外测温 66℃',225],['消防主机','感温探测器 3-012 动作',290]];
  $('#fu',el).innerHTML=card('多源融合研判',`<svg viewBox="0 0 560 330" style="width:100%">${src.map(([s,t,y])=>`<g><rect x="10" y="${y-22}" width="200" height="44" rx="6" fill="#11243f" stroke="#284a78"/><text x="22" y="${y-3}" fill="#e8f0fb" font-size="14">${s}</text><text x="22" y="${y+14}" fill="#a7b8d2" font-size="12">${t}</text>
    <path d="M210 ${y} C 290 ${y} 300 165 370 165" stroke="#36c5ff" stroke-width="1.5" fill="none" opacity=".7"/></g>`).join('')}
    <rect x="370" y="120" width="180" height="90" rx="8" fill="rgba(229,72,77,.15)" stroke="#e5484d"/><text x="460" y="150" text-anchor="middle" fill="#ff8f92" font-size="15" font-weight="600">融合研判结论</text><text x="460" y="174" text-anchor="middle" fill="#e8f0fb" font-size="13">5 源一致 · 关联度 0.96</text><text x="460" y="196" text-anchor="middle" fill="#e8f0fb" font-size="13">排除误报 · 定级一级</text></svg>
    <div class="note-box">5 个独立来源在 4 分 20 秒内相继触发且空间位置一致（3# 舱 2 簇），历史同类误报率 2.1%，判定为真实热失控早期征兆。</div>`);
  const N=[['3# 舱 2 簇',280,40,'#e5484d','起始'],['3# 舱 1、3 簇',150,120,'#e5484d','0.82'],['3# 舱 PCS',410,120,'#f18a59','0.64'],['2#、4# 储能舱',90,215,'#f18a59','0.41'],['汇流柜 / 电缆沟',280,215,'#fbb315','0.33'],['高压配电室',470,215,'#fbb315','0.18'],['站区停电 · 人员疏散',280,300,'#338ced','次生']];
  const E=[[0,1],[0,2],[1,3],[1,4],[2,4],[2,5],[4,6],[5,6]];
  $('#ch',el).innerHTML=card('事件链风险推演',`<svg viewBox="0 0 560 340" style="width:100%"><defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#5c7090"/></marker></defs>
    ${E.map(([a,b])=>`<line x1="${N[a][1]}" y1="${N[a][2]+18}" x2="${N[b][1]}" y2="${N[b][2]-18}" stroke="#5c7090" stroke-width="1.5" marker-end="url(#ar)"/>`).join('')}
    ${N.map(([n,x,y,c,p])=>`<g><rect x="${x-70}" y="${y-18}" width="140" height="36" rx="6" fill="${c}22" stroke="${c}"/><text x="${x}" y="${y+2}" text-anchor="middle" fill="#e8f0fb" font-size="13">${n}</text><text x="${x}" y="${y+15}" text-anchor="middle" fill="#a7b8d2" font-size="11">${p==='起始'||p==='次生'?p:'波及概率 '+p}</text></g>`).join('')}</svg>`,'机理模型 · 30 分钟窗口');
  $('#aff',el).innerHTML=card('可能波及的设备和区域',`<div id="at"></div>`);
  mountTable($('#at',el),{noPager:true,rows:[['3# 储能舱 1、3 簇','储能舱区',0.82,'5 分钟','舱体通风、气体灭火待命'],['3# 舱 PCS 变流器','储能舱区',0.64,'10 分钟','断开 PCS 直流侧'],['2#、4# 储能舱','储能舱区',0.41,'15 分钟','加强温度监测，喷淋预启动'],['汇流柜 / 电缆沟','电缆层',0.33,'20 分钟','电缆沟防火封堵检查'],['高压配电室','高压室',0.18,'30 分钟','准备负荷转移']],
    cols:[{t:'对象',r:r=>r[0]},{t:'区域',r:r=>r[1]},{t:'波及概率',w:200,r:r=>prog(r[2]*100,r[2]>.6?'#e5484d':r[2]>.3?'#f18a59':'#fbb315')},{t:'预计时间',r:r=>r[3]},{t:'建议措施',r:r=>r[4]}]})}

/* ================= 趋势及根因 ================= */
function trend(el,ctx){const r=mulberry32(11);const d=[...Array(30)].map((_,i)=>{const x=new Date(NOW.getTime()-(29-i)*864e5);return`${x.getMonth()+1}/${x.getDate()}`});
  el.innerHTML=head('预警趋势及根因分析','分析消防与安保事件的共同变化、重复异常和空间聚集；开展根因分析、误报分析和高频告警溯源')+
    kpis([{l:'近 30 天预警',v:2846,u:'条'},{l:'误报率',v:'11.6',u:'%',tone:'warn',s:'较上月 −3.2%'},{l:'重复异常',v:186,u:'条',s:'同一点位 24h 内 ≥ 3 次'},{l:'空间聚集',v:4,u:'处',tone:'crit',s:'昆明、曲靖为主'}])+
    `<div class="grid g2 mt"><div id="a"></div><div id="b"></div></div><div class="grid g2 mt"><div id="c"></div><div id="dd"></div></div><div class="mt" id="sg"></div>`;
  $('#a',el).innerHTML=card('消防与安保预警趋势','<div id="c1"></div>');lineChart($('#c1',el),{x:d,series:[{name:'消防',color:'#e76624',values:d.map((_,i)=>Math.round(48+i*.4+r()*16))},{name:'安保',color:'#338ced',values:d.map((_,i)=>Math.round(36+(i>20?14:0)+r()*12))}],unit:'条',h:240});
  $('#b',el).innerHTML=card('各州市预警数量（空间聚集）','<div id="c2"></div>');barChart($('#c2',el),{x:['昆明','曲靖','红河','大理','玉溪','文山','昭通','楚雄','普洱','保山'],series:[{name:'预警',color:'#338ced',values:[612,488,301,276,244,198,187,176,154,132]}],unit:'条',h:262});
  $('#c',el).innerHTML=card('根因分布','<div id="c3"></div>');barChart($('#c3',el),{x:['设备老化','环境干扰（虫鸟、天气）','施工作业误触','人为违规','阈值设置不当','通讯中断'],horizontal:true,series:[{name:'占比',color:'#338ced',values:[28,22,17,13,12,8]}],unit:'%'});
  $('#dd',el).innerHTML=card('误报分析（按来源系统）','<div id="c4"></div>');barChart($('#c4',el),{x:['周界围栏','视频智能分析','火灾报警','门禁道闸','电气火灾','可燃气体'],horizontal:true,series:[{name:'误报率',color:'#e76624',values:[24.1,15.8,9.2,7.4,5.1,3.6]}],unit:'%'});
  $('#sg',el).innerHTML=card('高频告警溯源 TOP 8 与预警建议','<div id="t"></div>');
  mountTable($('#t',el),{noPager:true,rows:SITES.slice(3,11).map((s,i)=>({s,pt:['周界防区 3','感烟探测器 2-031','东侧枪机 AI','防区 5','剩余电流 2# 回路','道闸 2','感温 3-012','可燃气体 G-07'][i],n:[46,38,31,27,22,19,17,15][i],root:['围栏老化松弛','探测器积尘','树叶遮挡触发','虫鸟干扰','负载不平衡','地感线圈故障','环境温度高','通风不良'][i]})),
    cols:[{t:'场所',r:x=>esc(x.s.name)},{t:'点位',k:'pt'},{t:'近 30 天',align:'r',r:x=>`<b class="num">${x.n}</b> 次`},{t:'疑似根因',k:'root'},{t:'建议',r:x=>x.n>30?'生成隐患整改单':'优化阈值 / 例行检修'},{t:'',r:()=>'<button class="btn sm pri">生成整改</button>'}],after:b=>$$('button',b).forEach(x=>x.onclick=()=>toast('已生成隐患整改单，推送责任单位'))})}

/* ================= 隐患整改治理 ================= */
function hazard(el,ctx){const ST=['整改中','超期未改','待复核','已销号'];let st='';
  el.innerHTML=head('隐患整改治理','隐患发现 → 整改 → 复核 → 销号全过程闭环，超期自动提醒',`<button class="btn pri">${ICON.plus}登记隐患</button>`)+kpis(ST.map(s=>({l:s,v:HAZARDS.filter(h=>h.st===s).length,u:'项',tone:s==='超期未改'?'crit':s==='待复核'?'warn':s==='已销号'?'good':'info'})))+`<div class="mt" id="tb"></div><div id="tbl"></div>`;
  const tT={整改中:'info',超期未改:'crit',待复核:'warn',已销号:'good'};
  const drawTb=()=>{$('#tb',el).innerHTML=tabs([['','全部',HAZARDS.length],...ST.map(s=>[s,s,HAZARDS.filter(h=>h.st===s).length])],st);$$('#tb [data-tab]',el).forEach(b=>b.onclick=()=>{st=b.dataset.tab;drawTb();T.set(HAZARDS.filter(h=>!st||h.st===st))})};
  const T=mountTable($('#tbl',el),{rows:HAZARDS,onRow:h=>detail(h),cols:[{t:'隐患编号',r:h=>`<span class="num">${h.id}</span>`},{t:'隐患',k:'type'},{t:'等级',r:h=>tag(LV[h.lv]+'隐患',lvT[h.lv])},{t:'场所',r:h=>esc(h.site.name)},{t:'整改责任人',k:'owner'},{t:'整改进度',w:160,r:h=>prog(h.prog,h.due<0?'#e5484d':null)},{t:'期限',r:h=>`<span class="${h.due<0?'due over':''}">${h.due<0?'超期 '+(-h.due)+' 天':'剩余 '+h.due+' 天'}</span>`},{t:'状态',r:h=>tag(h.st,tT[h.st])}]});
  drawTb();
  function detail(h){const idx={整改中:1,超期未改:1,待复核:2,已销号:4}[h.st];const canCheck=['pro','city','prov'].includes(state.role);
    openDrawer({title:esc(h.type),tags:tag(h.st,tT[h.st])+tag(LV[h.lv]+'隐患',lvT[h.lv]),sub:`<span class="num">${h.id}</span>`,body:`${steps(['发现登记','整改','复核','销号'],idx)}
      <div class="sec mt"><h4>隐患信息</h4>${kv([['场所',esc(h.site.name)],['发现人',esc(h.finder)],['发现时间',fmtDT(h.found)],['整改责任人',esc(h.owner)],['整改进度',h.prog+'%'],['整改期限',h.due<0?`<span class="due over">超期 ${-h.due} 天</span>`:`剩余 ${h.due} 天`]])}</div>
      <div class="sec"><h4>整改记录</h4>${timeline([{h:'提交整改照片 3 张，说明：已完成 '+h.prog+'%',t:fmtDT(ago(300)),s:h.st==='待复核'?'cur':'done'},{h:'责任单位接收整改通知',t:fmtDT(new Date(h.found.getTime()+3600e3))},{h:'视频智能巡检发现并登记',t:fmtDT(h.found)}])}</div>`,
      foot:`<span class="sp"></span>${h.st==='待复核'?(canCheck?'<button class="btn dan" id="no">复核不通过</button><button class="btn pri" id="ok">复核通过并销号</button>':'<span class="muted">复核由安消专业人员或上级管理人员办理</span>'):h.st==='超期未改'?'<button class="btn" id="cu">催办</button>':''}`});
    const a=(id,ns,m)=>{if($('#'+id))$('#'+id).onclick=()=>{if(ns)h.st=ns;if(ns==='已销号')h.prog=100;closeDrawer();drawTb();T.set(HAZARDS.filter(x=>!st||x.st===st));toast(m)}};
    a('ok','已销号','复核通过，隐患已销号');a('no','整改中','复核不通过，已退回整改');a('cu',null,'已向责任人发送催办提醒')}}

/* ================= 预警规则配置 ================= */
function rules(el,ctx){const can=['pro','prov'].includes(state.role);
  el.innerHTML=head('预警规则配置','配置告警触发条件、判定阈值和分级响应策略',can?`<button class="btn pri" id="nw">${ICON.plus}新增规则</button>`:'<span class="muted">当前角色只读，规则由安消专业人员维护</span>')+`<div id="tbl"></div><div class="grid g4 mt" id="lv"></div>`;
  mountTable($('#tbl',el),{rows:RULES,pageSize:12,onRow:r=>edit(r),cols:[{t:'规则编号',r:r=>`<span class="num">${r.id}</span>`},{t:'规则名称',k:'n'},{t:'数据来源',k:'src'},{t:'触发条件',k:'cond'},{t:'预警等级',r:r=>tag(r.lv,lvT[LV.indexOf(r.lv)])},{t:'近 30 天命中',align:'r',r:r=>`<span class="num">${r.hits}</span>`},{t:'启用',r:r=>`<span class="sw ${r.on?'on':''}" data-sw="${r.id}"></span>`},{t:'更新时间',r:r=>fmtT(r.upd)}],
    after:b=>$$('[data-sw]',b).forEach(s=>s.onclick=e=>{e.stopPropagation();if(!can)return toast('无规则维护权限');const r=RULES.find(x=>x.id===s.dataset.sw);r.on=!r.on;s.classList.toggle('on',r.on);toast(`规则「${r.n}」已${r.on?'启用':'停用'}`)})});
  $('#lv',el).innerHTML=[['一级','立即推送值班员、场所负责人、分管领导（语音 + 移动 + 大屏），自动触发联动，5 分钟内确认'],['二级','推送值班员与场所负责人（移动 + PC），15 分钟内确认，可触发联动'],['三级','推送值班员（PC），1 小时内确认派单'],['四级','汇总提醒，纳入日报与隐患跟踪']].map(([l,d],i)=>card(l+'响应策略',`<div class="sub" style="font-size:14px;line-height:1.7">${d}</div>`)).join('');
  if($('#nw',el))$('#nw',el).onclick=()=>edit({n:'',src:'',cond:'',lv:'三级'});
  function edit(r){openModal({title:r.id?`编辑规则 · ${r.n}`:'新增规则',body:[['规则名称',r.n],['数据来源',r.src],['触发条件',r.cond]].map(([k,v])=>`<div class="row" style="margin-bottom:10px"><span class="muted" style="width:80px">${k}</span><input class="inp" style="flex:1" value="${esc(v)}" ${can?'':'disabled'}></div>`).join('')+
    `<div class="row"><span class="muted" style="width:80px">预警等级</span><select class="inp" ${can?'':'disabled'}>${['一级','二级','三级','四级'].map(l=>`<option ${l===r.lv?'selected':''}>${l}</option>`)}</select></div>`,foot:can?'<button class="btn" data-close>取消</button><button class="btn pri" id="sv">保存</button>':'<button class="btn" data-close>关闭</button>'});if($('#sv'))$('#sv').onclick=()=>{closeDrawer();toast('规则已保存，下一条信号起生效')}}}

/* ================= 多通道消息推送 ================= */
function push(el,ctx){let f={};const n=s=>PUSH.filter(p=>p.st===s).length;
  el.innerHTML=head('多通道消息推送','按事件等级和责任链通过大屏、PC、移动应用、语音或批准的短信渠道推送消息，记录送达、阅读和超时')+
    kpis([{l:'推送总数',v:PUSH.length,u:'条'},{l:'送达率',v:(100-pct(n('发送失败'),PUSH.length)).toFixed(1),u:'%',tone:'good'},{l:'阅读率',v:pct(n('已读'),PUSH.length).toFixed(1),u:'%',tone:'info'},{l:'未读超时',v:n('未读超时'),u:'条',tone:'warn'},{l:'发送失败',v:n('发送失败'),u:'条',tone:'crit'}])+`<div class="mt"></div>`+
    filterBar([{k:'c',l:'渠道',opts:['大屏','PC','移动应用','语音','短信（已审批渠道）']},{k:'s',l:'状态',opts:['已读','已送达','未读超时','发送失败']}])+`<div id="tbl"></div>`;
  const T=mountTable($('#tbl',el),{rows:PUSH,cols:[{t:'推送时间',r:p=>fmtT(p.t)},{t:'预警',r:p=>`${tag(LV[p.w.lv],lvT[p.w.lv])} ${esc(p.w.type)}`},{t:'场所',r:p=>esc(p.w.site.name)},{t:'渠道',k:'ch'},{t:'接收人',k:'to'},{t:'状态',r:p=>tag(p.st,{已读:'good',已送达:'info',未读超时:'warn',发送失败:'crit'}[p.st])},{t:'',r:p=>p.st==='未读超时'||p.st==='发送失败'?'<button class="btn sm">补发</button>':''}],after:b=>$$('button',b).forEach(x=>x.onclick=()=>toast('已按责任链补发并升级提醒'))});
  bindFilters(el,v=>{f=v;T.set(PUSH.filter(p=>(!f.c||p.ch===f.c)&&(!f.s||p.st===f.s)))})}

export default{key:'warn',label:'风险预警与隐患治理',note:'多源异常接入 → 告警归一 → 分级分类 → 人财物异常识别 → 多源融合研判 → 通知推送 → 确认/派单/升级/关闭 → 趋势及根因分析。',pages:[
  {k:'desk',l:'预警处置工作台',render:desk,cnt:()=>WARNS.filter(w=>w.status==='待确认').length},{k:'events',l:'预警事件中心',render:events},{k:'prm',l:'人财物异常预警',render:prm},{k:'analysis',l:'融合研判与事件链推演',render:analysis},
  {k:'trend',l:'预警趋势及根因分析',render:trend},{sep:true},{k:'hazard',l:'隐患整改治理',render:hazard},{k:'rules',l:'预警规则配置',render:rules},{k:'push',l:'多通道消息推送',render:push}]};

// 新增功能页：W01/W02/W08、场景办理队列、O12、指标口径、G10、L03–L09、R03/R04
import {$,$$,esc,tag,kv,card,mountTable,openModal,openDrawer,closeDrawer,toast,fmtT,fmtDT,steps,lineChart,barChart,tabs,timeline} from '../ui.js';
import {SITES,CITIES,PEOPLE,MATERIALS,RESOURCES,NOW,ago,later,name,RI,pick,role,EMG} from '../store.js';
import {CASES,E_ESS,E_PERIM,E_WATER,LV,LVT,can,pbtn,tl,nid,YMD} from '../cases.js';
import {sh,kp,ratio,bindKpi,updLine,empty} from './kit.js';

const C={b:'#2f8cff',c:'#36c5ff',g:'#16b34a',o:'#f18a59',y:'#fbb315',r:'#e5484d',n:'#7d8aa3'};
const days=n=>[...Array(n)].map((_,i)=>{const d=new Date(NOW-(n-1-i)*864e5);return(d.getMonth()+1)+'/'+d.getDate()});

/* ---------- W01 多源告警归一 ---------- */
const w01=(el,ctx)=>{const SRC=[['消防主机（海湾 GST）','火灾报警',412,'0.4 秒','正常',3],['消防水系统网关','消防水',96,'1.1 秒','正常',0],['电气火灾监控','电气火灾',138,'2.3 秒','正常',1],['储能 BMS / 消防','储能消防',64,'0.8 秒','正常',0],['周界围栏主机','周界围栏',220,'0.6 秒','延迟',2],['门禁道闸平台','门禁道闸',301,'1.4 秒','正常',0],['视频 AI 分析','视频监控',512,'3.2 秒','正常',5],['感知网关 GW-11（曲靖）','多类',88,'64 秒','延迟',0]];
  el.innerHTML=sh(ctx,'w01','多源告警归一','来源目录维护原码、类型、位置、对象、发生时间、恢复标记及标准编码；接入失败、未知来源和延迟补报可查询重处理',updLine())+
    kp([{per:'本期',l:'今日接收原始信号',v:'12,486',u:'条'},{per:'本期',l:'归一后有效信号',v:'1,904',u:'条',s:'传输重发 318 条仅记日志'},{per:'当前',l:'未识别原码',v:11,u:'个',tone:'warn',s:'进入映射核对'},{per:'当前',l:'延迟补报',v:2,u:'个来源',tone:'serious'}])+
    `<div class="grid mt" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);align-items:start">${card('来源目录',`<div id="st"></div>`)}${card('防重与关联规则（按顺序执行）',`<div class="pd"><ol class="ol2"><li><b>来源系统 + 来源记录号 + 变化序号</b>：区分传输重发、持续异常和恢复。无稳定编号时用联调确认的替代键，低置信度进入核对队列。</li><li><b>同场所、对象或已知拓扑 + 风险类型 + 时间窗 + 未结状态</b>：满足明确规则才自动挂接；仅时间接近或同站不同故障只提示关联。</li><li><b>主管可合并、拆分、纠错</b>：保留原号、关系、理由和历史；已下发任务不复制。</li><li><b>设备恢复只更新信号状态</b>：关闭后迟到数据补入历史；真正复发新建主号并标记“复发”。</li></ol></div>`)}</div>
    <div class="mt">${card('未识别原码 · 映射核对',`<div id="ut"></div>`)}</div>`;
  mountTable($('#st',el),{rows:SRC,noPager:true,cols:[{t:'来源',r:r=>`<b>${r[0]}</b>`},{t:'标准类型',k:1},{t:'今日信号',align:'r',r:r=>r[2]},{t:'平均延迟',r:r=>r[3]},{t:'状态',r:r=>tag(r[4],r[4]==='正常'?'good':'warn')},{t:'未识别',r:r=>r[5]?tag(r[5]+' 个','warn'):'0'}]});
  mountTable($('#ut',el),{rows:[['GST','0x3F21','火警 · 回路 4 地址 33','火警（候选 0.92）'],['GST','0x3F2A','未知','—'],['AI','SMK_V2','视频烟雾 v2','视频烟火识别（候选 0.88）']],noPager:true,cols:[{t:'来源',k:0},{t:'原码',r:r=>`<span class="num">${r[1]}</span>`},{t:'原始译文',k:2},{t:'建议映射',k:3},{t:'',w:150,r:()=>pbtn('judge','确认映射','data-mp','btn sm pri')}]});
  $$('[data-mp]',el).forEach(b=>b.onclick=()=>toast('映射已确认，后续信号按标准编码归一'))};

/* ---------- W02 告警分级分类 ---------- */
const w02=(el,ctx)=>{el.innerHTML=sh(ctx,'w02','告警分级分类','分开显示源系统等级、平台处置优先级和应急响应级别；按风险类型、场所、时段映射，人工调整留依据')+
  `<div class="lvx3">${[['源系统等级','设备自身给出（如 火警 / 故障 / 监管），只记录不改写','火警 · 故障 · 动作 · 反馈 · 屏蔽'],['平台处置优先级','研判岗按风险类型 × 场所重要度 × 时段确定，决定时限与通知范围','一级 · 二级 · 三级 · 四级'],['应急响应级别','授权指挥员正式启动时确定，与预案对应','一级响应 · 二级响应 · 三级响应']].map(([t,d,v],i)=>`<div class="card"><div class="bd pd"><div class="lvn num">${i+1}</div><b>${t}</b><div class="muted sm">${d}</div><div class="mt">${v}</div></div></div>`).join('')}</div>`+
  `<div class="mt">${card('映射矩阵（场所重要度 × 风险类型 → 平台优先级）',`<table class="tbl mx"><thead><tr><th>风险类型</th><th>储能电站</th><th>枢纽变电站</th><th>一般变电站</th><th>办公 / 仓库</th></tr></thead><tbody>${[['火警（已核实）',1,1,2,2],['储能热失控征兆',1,'—','—','—'],['消防水压偏低',2,2,3,3],['周界入侵',2,2,3,3],['电气火灾超限',2,3,3,3],['设备故障 / 离线',3,3,4,4],['资质临期 / 物资临期',4,4,4,4]].map(r=>`<tr><td>${r[0]}</td>${r.slice(1).map(v=>`<td class="c">${v==='—'?'—':tag(LV[v],LVT[v])}</td>`).join('')}</tr>`).join('')}</tbody></table>`,'<span class="muted sm">夜间（22:00–06:00）无人值守站点自动上调一级</span>')}</div>`};

/* ---------- W08 事件链风险推演 ---------- */
const w08=(el,ctx)=>{el.innerHTML=sh(ctx,'w08','事件链风险推演','仅在有可靠拓扑和经验证模型的场所显示潜在传播路径、次生影响、假设与不确定性；条件不足只显示邻近对象')+
  `<div class="grid mt" style="grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);align-items:start">${card(`${esc(EMG.name)} · 3# 舱热失控推演`,`<svg viewBox="0 0 760 300" class="chain">${[[60,150,'3# 舱 2 簇','68 ℃','hot'],[260,70,'3# 舱整舱','热蔓延','p1'],[260,230,'舱内可燃气体','积聚','p2'],[470,70,'2# / 4# 舱','相邻 6 m','p2'],[470,230,'35 kV 配电室','烟气','p3'],[680,150,'站用电中断','次生','p3']].map(([x,y,n,s,c])=>`<g transform="translate(${x},${y})"><rect x="-70" y="-28" width="140" height="56" rx="8" class="cn ${c}"/><text y="-4" class="cn-t">${n}</text><text y="16" class="cn-s">${s}</text></g>`).join('')}
    ${[[130,150,190,80,'62%'],[130,150,190,222,'38%'],[330,70,400,70,'24%（假设冷却持续）'],[330,230,400,230,'15%'],[540,230,610,160,'8%']].map(([a,b,c,d,p])=>`<path d="M${a} ${b} L${c} ${d}" class="ce"/><text x="${(a+c)/2}" y="${(b+d)/2-8}" class="ce-t">${p}</text>`).join('')}</svg>`)}
  ${card('假设与不确定性',`<div class="pd">${kv([['模型','储能热蔓延 v1.3（2026-09 验证）'],['输入','簇温、烟感、CO、舱间距、冷却状态'],['关键假设','舱外冷却持续；舱门保持关闭'],['不确定性','概率区间 ±12%；无风速数据']])}<div class="warn-box mt">推演为辅助参考，以现场指挥判断为准；推演区域在现场图上以虚线显示。</div><div class="row mt"><button class="btn sm" data-adopt>采纳为研判依据</button><button class="btn sm" data-rej>驳回（记录理由）</button></div></div>`)}</div>`;
  $('[data-adopt]',el).onclick=()=>toast('已采纳，写入主事件研判依据');$('[data-rej]',el).onclick=()=>toast('已驳回，理由已记录用于模型评估')};

/* ---------- 场景办理队列（S03/S04/S05/S07） ---------- */
const Q={S03:{id:'q03',t:'在岗与准入办理',d:'应到未到、待离场核验、资质临期、异常通行。现场执行人不因监控席换班改变',items:[['应到未到','呈贡储能站值守 · 白班','王磊','查替班人',1],['应到未到','省监控坐席 05','李芳','发起换班',1],['授权到期仍在场','官渡变电站 · 施工人员 2 人（接待人 何静）','门岗 / 接待人','核验离场',2],['撤权待核实','门禁撤权回执缺失 · 临时卡 T-0331','门禁平台','核查回执',2],['资质临期','消防设施操作员证 · 15 天后到期','赵勇','发起续证',3],['资质临期','电工证 · 22 天后到期','孙涛','发起续证',3],['异常通行','北门尾随通行 2 次（无授权）','门岗','核对通行',2]]},
  S04:{id:'q04',t:'资源与差异办理',d:'账实差异、临期批次、低于保障下限品类。盘点差异未经复核不得直接覆盖原账',items:[['账实差异','防火毯：账面 20 / 实盘 17（昆明应急物资库 A-03）','何静','核实差异',2],['低于下限','正压呼吸器：可用 6 / 下限 8','何静','发起调拨',2],['临期批次','干粉灭火器 MFZ/ABC4 · 24 具 30 天内到期','呈贡运维班','发起更换',3],['到货未安装','灭火器 12 具已到货，未安装（保持待更换）','呈贡运维班','安排安装',3],['故障资产','2# 主变油色谱在线装置故障','变电运维','派检修',3],['屏蔽到期','烟感 3-014 屏蔽 14:00 到期','马军','解除核验',2]]},
  S05:{id:'q05',t:'作业与补检办理',d:'漏检点补检、作业票核验、停工复工；同一计划、周期、点位不重复派发',items:[['停工待复核','2# 主变检修动火：监护人变更，资格未核验','李强','核验并申请复工',1],['漏检','储能舱区 P-07（机器狗 R-01 通信中断）','巡检组','安排补检',2],['漏检','周界北段 P-21、P-22（无人机航线受阻）','巡检组','安排补检',2],['作业冲突','2# 主变区 动火 × 巡检 14:00–16:00','调度','调整时段',2],['待验收','10 kV 开关柜检修动火完工检查','何静','验收归档',3]]},
  S07:{id:'q07',t:'督办与复评',d:'监管只读履职数据、发起督办与复评，不修改源单',items:[['申诉待复评','曲靖局：11 月“按时签收率”扣分申诉（3 张任务）','黄伟','复评',2],['督办回收','昆明局：值班到岗率低于 95% 情况说明','昆明局安监部','查看回复',3],['逾期隐患','玉溪：消防通道占用整改逾期 6 天','玉溪局','督办',2],['数据质量','曲靖 12 个点位无有效坐标（先质量核查，不判失职）','信息中心','派回修正',3]]}};
const queue=sc=>(el,ctx)=>{const q=Q[sc];const L=q.items.map(x=>({k:x[0],o:x[1],who:x[2],a:x[3],lv:x[4],done:false}));
  const draw=()=>{el.innerHTML=sh(ctx,q.id,q.t,q.d,updLine())+kp([...new Set(L.map(x=>x.k))].slice(0,5).map(k=>({per:'当前',l:k,v:L.filter(x=>x.k===k&&!x.done).length,u:'项',tone:L.find(x=>x.k===k).lv===1?'crit':'warn'})))+`<div class="mt" id="qt"></div>`;
    mountTable($('#qt',el),{rows:L,noPager:true,cols:[{t:'类型',w:140,r:x=>tag(x.k,x.lv===1?'crit':x.lv===2?'warn':'info')},{t:'对象',r:x=>`<b>${esc(x.o)}</b>`},{t:'当前负责',w:150,r:x=>esc(x.who)},{t:'状态',w:100,r:x=>x.done?tag('已处理','good'):tag('待处理','warn')},{t:'',w:150,r:(x,i)=>x.done?'':`<button class="btn sm pri" data-i="${L.indexOf(x)}">${x.a}</button>`}]});
    $$('[data-i]',el).forEach(b=>b.onclick=()=>{const x=L[b.dataset.i];openModal({title:`${x.a} · ${x.k}`,body:`${kv([['对象',esc(x.o)],['当前负责',esc(x.who)]])}<div class="form mt"><label class="full">处理说明<input value="${x.a==='复评'?'核对原始签收记录，2 张属改派不重置计时，维持；1 张系统时钟异常，撤销扣分':'已联系责任人处理'}"></label></div>${sc==='S07'?'<div class="info-box mt">复评保留依据及新旧结果；监管岗不能修改源单。</div>':''}`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">提交</button>'});
      $('#ok').onclick=()=>{x.done=true;closeDrawer();toast('已提交，处理结果写入对应台账与审计记录');draw()}})};draw()};

/* ---------- O12 指令下发与回执 ---------- */
const CMDL=[{id:`C-${YMD}-523`,dev:'官渡变电站 北门门禁',act:'锁闭',src:'人工 · 马军',ev:E_PERIM.id,st:'结果未知',k:3,note:'已接收，无状态回读'},{id:`C-${YMD}-521`,dev:`${EMG.name} 3# 舱排风机`,act:'启动',src:'联动 · 储能舱热失控 v4',ev:E_ESS.id,st:'已验证成功',k:6},{id:`C-${YMD}-520`,dev:'五华变电站 火灾报警主机',act:'屏蔽 3-014',src:'人工 · 马军 / 复核 周敏',ev:'—',st:'已验证成功',k:6},{id:`C-${YMD}-517`,dev:'西山变电站 广播',act:'播放驱离',src:'联动 · 周界入侵 v2',ev:'—',st:'明确失败',k:4,note:'设备返回错误码 E-12'},{id:`C-${YMD}-515`,dev:'呈贡变电站 周界 3 防区',act:'布防',src:'人工 · 马军',ev:'—',st:'已取消',k:1,note:'未下发前取消'}];
const CST=['待校验','待批准','已下发','已接收','执行反馈','结果核验'];
const o12=(el,ctx)=>{el.innerHTML=sh(ctx,'o12','指令下发与回执','人工与联动共用指令流水。终态区分已验证成功、明确失败、已取消；结果未知持续跟踪，未下发才可取消',updLine())+
  kp([{per:'本期',l:'今日指令',v:64,u:'条'},{per:'本期',l:'已验证成功',v:58,u:'条',tone:'good'},{per:'当前',l:'结果未知',v:1,u:'条',tone:'serious',s:'禁用自动重发，人工核实'},{per:'本期',l:'明确失败',v:2,u:'条',tone:'crit'}])+`<div class="mt" id="ct"></div>`;
  mountTable($('#ct',el),{rows:CMDL,noPager:true,onRow:c=>openDrawer({title:`指令 ${c.id}`,tags:tag(c.st,c.st==='已验证成功'?'good':c.st==='结果未知'?'serious':c.st==='明确失败'?'crit':'neutral'),sub:`${esc(c.dev)} · ${c.act}`,width:620,
    body:`${steps(CST,c.k)}<div class="mt">${kv([['来源',esc(c.src)],['关联事件',c.ev],['说明',esc(c.note||'回读状态与预期一致')]])}</div>${c.st==='结果未知'?'<div class="warn-box mt">状态回读与预期不符或缺失时禁止显示成功；已派现场核查，迟到回执只更新原记录。</div>':''}`,foot:c.st==='结果未知'?`<button class="btn" data-close>关闭</button><button class="btn pri" id="ck">派现场核查</button>`:''}),
    cols:[{t:'指令号',r:c=>`<span class="num">${c.id}</span>`},{t:'设备',r:c=>esc(c.dev)},{t:'动作',k:'act'},{t:'来源',r:c=>esc(c.src)},{t:'进度',w:300,r:c=>`<div class="mini-steps">${CST.map((s,i)=>`<i class="${i<c.k?'d':''} ${c.st==='明确失败'&&i===c.k-1?'f':''} ${c.st==='结果未知'&&i===c.k-1?'u':''}" title="${s}"></i>`).join('')}</div>`},{t:'结果',r:c=>tag(c.st,c.st==='已验证成功'?'good':c.st==='结果未知'?'serious':c.st==='明确失败'?'crit':'neutral')}]});
  document.addEventListener('click',function h(ev){if(!el.isConnected)return document.removeEventListener('click',h);if(ev.target.id==='ck'){closeDrawer();toast('已派现场核查任务，结果核清前不重复下发')}})};

/* ---------- 指标口径与对账 ---------- */
const MET=[['有效事件数','期间首次发生、已确认为有效的主事件号去重数','跨班未结不重复计入新增；归并、误报不计；待核实另列',[1904,null]],['接入完整率','已完成有效映射和接入验证的对象数 ÷ 应接对象数','按设备、场所、系统分别统计；短时离线不等于未接入',[4812,5034]],['设备在线率','满足在线判据的设备数 ÷ 当前应在线设备数','无状态证明不计在线；计划停运排除需依据',[4670,4812]],['持证合格率','必需证书均覆盖履职时段的人员岗位组合 ÷ 应持证组合','一人多岗分开核查',[1288,1311]],['巡检按期完成率','原期限内完成全部必检点并符合证据要求的任务 ÷ 本期到期应检任务','漏检和逾期补检单列',[77,86]],['按时签收率','首次有效签收不晚于期限的任务 ÷ 签收期限已到的有效任务','未签收且已逾期计入分母；改派不重置期限',[7,10]],['隐患按期整改率','原期限内验收通过的隐患 ÷ 原期限在本期的应整改隐患','延期同时展示调整后口径',[118,129]],['联动成功率','必需动作全部核验成功的实例 ÷ 应完成的有效实例','部分成功、超期未知不计成功',[41,46]],['临期更换完成率','到期前完成更换并验收的应换数量 ÷ 本期应换数量','到货、领用不等于完成',[0,0]],['事件按期闭环率','规定期限内复核关闭的有效主事件 ÷ 关闭期限已到的应结有效主事件','未关闭逾期事件保留在分母',[212,231]]];
const metrics=(el,ctx)=>{el.innerHTML=sh(ctx,'g00','指标口径与对账','看板与考核共用同一口径。所有比例同时展示分子、分母及排除项；分母为 0 显示“不适用”，不能显示 100%')+`<div id="mt"></div><div class="mt">${card('对账算例 · 按时签收率',`<div class="pd"><div class="muted">某期 10 张有效任务达到签收期限：7 张按时、2 张迟签、1 张仍未签 → <b>70%</b>。点击卡片应看到全部 10 张，切换“未达标”看到 3 张及原因。</div><div class="row mt"><div class="seg" id="sg"><button class="on" data-s="all">全部 10</button><button data-s="no">未达标 3</button></div></div><div id="sx" class="mt"></div></div>`)}</div>`;
  mountTable($('#mt',el),{rows:MET,noPager:true,cols:[{t:'指标',w:150,r:m=>`<b>${m[0]}</b>`},{t:'计算方式',r:m=>`<span class="sm">${m[1]}</span>`},{t:'防止误读',r:m=>`<span class="sm muted">${m[2]}</span>`},{t:'本期值',w:150,r:m=>{if(m[3][1]===null)return`<b class="num">${m[3][0]}</b> 个`;const r=ratio(m[3][0],m[3][1]);return`<b class="num">${r.v}</b>${r.u} <span class="muted sm num">${r.s}</span>`}}]});
  const S=[...Array(10)].map((_,i)=>({id:nid('T'),st:i<7?'按时签收':i<9?'迟签':'未签收（已逾期）',who:name()}));const ds=f=>mountTable($('#sx',el),{rows:f==='no'?S.filter(s=>s.st!=='按时签收'):S,noPager:true,cols:[{t:'任务',r:s=>`<span class="num">${s.id}</span>`},{t:'执行人',k:'who'},{t:'结果',r:s=>tag(s.st,s.st==='按时签收'?'good':'warn')}]});ds('all');
  $('#sg',el).onclick=e=>{const b=e.target.closest('button');if(!b)return;$$('#sg button',el).forEach(x=>x.classList.toggle('on',x===b));ds(b.dataset.s)}};

/* ---------- G10 安消一体化考核 ---------- */
const g10=(el,ctx)=>{const ST=['定义指标与分母','样本试算','发布生效版本','冻结周期明细','单位核对与申诉','独立复评','发布结果'];
  el.innerHTML=sh(ctx,'g10','安消一体化考核','扣分须能查看原始证据、规则、计算过程和责任期间；数据缺失先走质量核查，不自动判定个人失职')+card('2026 年 11 月考核 · 指标版本 v2026.3',`<div class="pd">${steps(ST,4)}</div>`)+
  `<div class="mt" id="at"></div>`;mountTable($('#at',el),{rows:CITIES.slice(0,10).map((c,i)=>({c:c.name,s:96-i*1.3-(i%3),d:i%4===1?'申诉中':'已核对',x:i%3})),noPager:true,cols:[{t:'单位',k:'c'},{t:'得分',r:r=>`<b class="num">${r.s.toFixed(1)}</b>`},{t:'扣分项',r:r=>r.x?`<a class="link">${r.x} 项（查看依据）</a>`:'—'},{t:'核对状态',r:r=>tag(r.d,r.d==='申诉中'?'warn':'good')},{t:'',w:120,r:r=>r.d==='申诉中'?`<button class="btn sm pri" data-rv>复评</button>`:''}]});
  $$('[data-rv]',el).forEach(b=>b.onclick=()=>ctx.go('q07'));$$('.link',el).forEach(a=>a.onclick=()=>openDrawer({title:'扣分依据',sub:'按时签收率 · 70%（目标 95%）',body:`${kv([['规则','按时签收率 v2026.3'],['计算','7 ÷ 10'],['责任期间','11-01 至 11-30'],['原始记录','10 张任务（可下钻）']])}<div class="info-box mt">已发布结果更正时保留前后版本和原因。</div>`}))};

/* ---------- L03–L06 专项联动 ---------- */
const SCN={l03:['火警安消联动','火灾报警（已核实或双探测器）',[['视频复核调取','自动','信息类'],['告警与处置卡推送','自动','信息类'],['应急广播','人工确认','物理环境'],['门禁疏散开启','人工确认','物理环境'],['声光报警','由专业系统联锁','仅监视'],['喷淋 / 气体灭火','由专业系统联锁','仅监视']]],
  l04:['周界入侵联动','周界防区触网 / 断线',[['调取关联预置位','自动','信息类'],['镜头离线 → 备用镜头','自动','信息类'],['抓拍留存','自动','信息类'],['推送岗位处置卡','自动','信息类'],['现场广播驱离','人工确认','物理环境'],['门禁策略调整','人工确认','物理环境']]],
  l05:['人车通行联动','异常人车（无授权、尾随、黑名单）',[['抓拍与比对','自动','信息类'],['门岗提示复核','自动','信息类'],['道闸拦截','获批自动执行（试点站）','物理环境'],['单次识别不形成违规结论','规则','—']]],
  l06:['重点防火部位联动','重点部位烟温 + 视频烟火',[['调取部位视频','自动','信息类'],['声光提示','人工确认','物理环境'],['通风停止','人工确认','物理环境'],['喷淋','由专业系统联锁','仅监视'],['门禁','人工确认','物理环境']]]};
const scene=id=>(el,ctx)=>{const [t,trg,acts]=SCN[id];el.innerHTML=sh(ctx,id,t,`触发：${trg}。平台不覆盖现场保护逻辑，不绕过专业控制系统；单一视频识别不得直接决定灭火、通风、锁闭等高影响动作`)+
  `<div class="grid mt" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);align-items:start">${card('动作与分档',`<div class="pd"><div class="flow">${acts.map(([n,m,k])=>`<div class="fn2 ${/自动/.test(m)?'ok':/人工/.test(m)?'wait':'run'}"><b>${n}</b><span>${m}</span><em>${k}</em></div>`).join('<i class="ar">›</i>')}</div></div>`)}
  ${card('适用场所与版本',`<div class="pd">${kv([['生效版本','v'+RI(2,5)+'（2026-11 发布）'],['适用场所',RI(40,180)+' 个'],['本期触发',RI(5,40)+' 次'],['成功率',RI(86,98)+'%（部分成功不计）']])}<div class="row mt"><button class="btn sm" data-go="l01">编辑（生成草稿）</button><button class="btn sm" data-go="l08">执行记录</button></div></div>`)}</div>`;
  $$('[data-go]',el).forEach(b=>b.onclick=()=>ctx.go(b.dataset.go))};

/* ---------- L07 人机协同联动 ---------- */
const l07=(el,ctx)=>{const M=[['机器狗 R-01',EMG.name,'储能舱区巡检','通信中断 42 秒','失联转人工','crit'],['无人机 UAV-02','官渡变电站','周界北段航线巡检','返航中 · 电量 31%','回坞中','warn'],['巡检机器人 IR-05','五华变电站','高压室例行巡检','在线 · 点位 8/12','执行中','good'],['无人机 UAV-04','呈贡储能电站','应急空中侦察','在线 · 高度 60 m','应急调用','cyan']];
  el.innerHTML=sh(ctx,'l07','人机协同联动','关联机器人、机器狗和无人机任务，显示图像、位置、通信、回坞与接管状态；授权远控交由专业控制端，失联转人工保障')+
  kp([{per:'当前',l:'在线装备',v:11,u:'台',tone:'good'},{per:'当前',l:'执行任务',v:6,u:'个'},{per:'当前',l:'失联 / 待接管',v:1,u:'台',tone:'crit'},{per:'本期',l:'协同完成率',...ratio(38,41)}])+`<div class="grid g2 mt">${M.map(m=>card(`${m[0]}`,`<div class="pd">${kv([['场所',m[1]],['任务',m[2]],['状态',m[3]]])}<div class="row mt">${m[5]==='crit'?'<button class="btn sm pri" data-tk>转人工保障</button>':''}<button class="btn sm" data-rc>在专业控制端打开</button></div></div>`,tag(m[4],m[5]))).join('')}</div>`;
  $$('[data-tk]',el).forEach(b=>b.onclick=()=>toast('已生成人工巡检补位任务，漏检点位单列'));$$('[data-rc]',el).forEach(b=>b.onclick=()=>toast('远程操控在专业控制端进行，平台只记录状态'))};

/* ---------- L08 联动执行监测与人工接管 ---------- */
const l08=(el,ctx)=>{const I=CASES.flatMap(e=>e.link.map(l=>({e,l})));const extra=[{id:`L-${YMD}-028`,plan:'火警安消联动 v4',site:'盘龙物资仓库',st:'全成功',n:5},{id:`L-${YMD}-027`,plan:'人车通行联动 v1',site:'五华变电站',st:'失败',n:3},{id:`L-${YMD}-025`,plan:'重点防火部位联动 v2',site:'西山变电站',st:'已终止',n:4}];
  let sel=I[1]||I[0];
  const draw=()=>{const take=I.flatMap(x=>x.l.steps.filter(s=>/待人工/.test(s[2])));
    el.innerHTML=sh(ctx,'l08','联动执行监测与人工接管','逐步显示耗时、请求、回执、实际状态。未知项未核清时实例不能显示全成功；已发生的现场动作不做通用反向回滚',updLine())+
    kp([{per:'当前',l:'执行中实例',v:I.length,u:'个'},{per:'当前',l:'待人工接管',v:take.length,u:'步',tone:'warn'},{per:'当前',l:'回读未知',v:1,u:'步',tone:'serious'},{per:'本期',l:'全成功',v:41,u:'个',tone:'good'},{per:'本期',l:'部分成功 / 失败',v:'4 / 1',u:'个',tone:'crit'}])+
    `<div class="grid mt" style="grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);align-items:start">${card('联动实例',`<div class="lki">${I.map((x,i)=>`<div class="li2 ${x===sel?'on':''}" data-i="${i}"><b>${esc(x.l.plan)}</b><span class="muted sm">${esc(x.e.site.name)} · <span class="num">${x.l.id}</span></span>${tag(x.l.st,x.l.st==='全成功'?'good':'serious')}</div>`).join('')}${extra.map(x=>`<div class="li2 dim"><b>${x.plan}</b><span class="muted sm">${x.site} · <span class="num">${x.id}</span></span>${tag(x.st,x.st==='全成功'?'good':x.st==='失败'?'crit':'neutral')}</div>`).join('')}</div>`)}
    ${card(`${esc(sel.l.plan)} · <span class="num">${sel.l.id}</span>`,`<div class="pd"><div class="muted sm">主事件 <a class="link" data-ev="${sel.e.id}">${sel.e.id}</a> · ${esc(sel.e.site.name)} · 预案版本锁定，后续修订不改变在途实例</div>
      <table class="tbl mt"><thead><tr><th>步骤</th><th>分档</th><th>耗时</th><th>结果</th><th></th></tr></thead><tbody>${sel.l.steps.map((s,i)=>`<tr><td>${esc(s[0])}</td><td>${s[1]}</td><td class="num">${/待/.test(s[2])?'—':(0.4+i*0.7).toFixed(1)+' 秒'}</td><td>${tag(s[2],/成功|已完成/.test(s[2])?'good':/失败/.test(s[2])?'crit':'warn')}</td><td>${/待人工/.test(s[2])?pbtn('ctlReview','人工确认',`data-s="${i}"`,'btn sm pri'):/失败/.test(s[2])?`<button class="btn sm" data-r="${i}">受控重试</button>`:''}</td></tr>`).join('')}</tbody></table>
      <div class="info-box mt">只有明确失败且验证可安全重复的动作才允许有界重试（最多 2 次）。接管后暂停相关自动步骤，人工完成需补证。</div></div>`,tag(sel.l.st,sel.l.st==='全成功'?'good':'serious'))}</div>`;
    $$('[data-i]',el).forEach(d=>d.onclick=()=>{sel=I[+d.dataset.i];draw()});const ev=$('[data-ev]',el);if(ev)ev.onclick=()=>ctx.go('case/'+ev.dataset.ev);
    $$('[data-s]',el).forEach(b=>b.onclick=()=>{const s=sel.l.steps[+b.dataset.s];openModal({title:`人工确认：${s[0]}`,body:`${kv([['联动',esc(sel.l.plan)],['场所',esc(sel.e.site.name)],['已执行步骤',sel.l.steps.filter(x=>/成功|完成/.test(x[2])).length+' 步'],['最新设备状态','在线 · 3 秒前'],['确认人',`${esc(role().user)}（${esc(role().name)}）`]])}<div class="warn-box mt">${/灭火/.test(s[0])?'气体灭火启动前须确认舱内无人员并已完成声光、广播告警；指令交专业系统执行并回读。':'该动作影响现场物理环境，请确认事件已核实。'}</div>`,foot:'<button class="btn" data-close>暂不执行</button><button class="btn pri" id="ok">确认执行</button>'});
      $('#ok').onclick=()=>{s[2]='已验证成功（人工确认）';if(!sel.l.steps.some(x=>/待|失败|未知/.test(x[2])))sel.l.st='全成功';tl(sel.e,role().user,`人工确认联动步骤：${s[0]}`);closeDrawer();toast('已确认，指令下发并回读成功；结果写回事件时间线');draw()}});
    $$('[data-r]',el).forEach(b=>b.onclick=()=>toast('该步骤为“明确失败：镜头离线”，不可安全重试；已切备用镜头并派现场核查'))};draw()};

/* ---------- L09 预案库与动作分档 ---------- */
const l09=(el,ctx)=>{const D=[['储能电站',['信息展示 / 视频调阅','自动'],['排风启动','获批自动执行'],['簇停机（BMS）','获批自动执行'],['声光广播','获批自动执行'],['气体灭火','人工确认'],['门禁疏散','人工确认']],['枢纽变电站',['信息展示 / 视频调阅','自动'],['声光广播','人工确认'],['门禁疏散','人工确认'],['喷淋','仅监视']],['一般变电站',['信息展示 / 视频调阅','自动'],['广播驱离','人工确认'],['门禁','仅监视'],['喷淋','仅监视']]];
  el.innerHTML=sh(ctx,'l09','联动预案库与动作分档','按站、设备、动作配置“仅监视 / 人工确认 / 获批自动执行”；无明确授权默认仅监视。配置与发布分权，试跑禁止下发真实指令')+
  `<div class="grid g3 mt">${D.map(([s,...a])=>card(s,`<div class="pd">${a.map(([n,m])=>`<div class="pl"><span>${n}</span>${tag(m,m==='自动'?'good':m==='获批自动执行'?'info':m==='人工确认'?'warn':'neutral')}</div>`).join('')}</div>`)).join('')}</div>`+
  `<div class="mt">${card('预案版本',`<div id="pt"></div>`,pbtn('publish','审核发布 v5','id="pb"','btn sm pri'))}</div>`;
  mountTable($('#pt',el),{rows:[['火警安消联动','v5','试跑通过 · 待发布','陈静','—'],['火警安消联动','v4','生效中','陈静','周敏'],['周界入侵联动','v2','生效中','陈静','周敏'],['储能舱热失控联动','v4','生效中','陈静','刘建国'],['人车通行联动','v1','生效中','陈静','周敏']],noPager:true,cols:[{t:'预案',k:0},{t:'版本',k:1},{t:'状态',r:r=>tag(r[2],/待发布/.test(r[2])?'warn':'good')},{t:'配置人',k:3},{t:'发布人',k:4}]});
  const pb=$('#pb',el);if(pb)pb.onclick=()=>{openModal({title:'审核发布 · 火警安消联动 v5',body:`${kv([['适用场所','86 个'],['触发与恢复条件','已校验'],['互斥动作','无冲突'],['超时分支','已配置'],['责任系统 / 接管岗位','已配置'],['试跑','历史样本 12 例，将触达 4 类对象（未下发真实指令）']])}<div class="info-box mt">新版本只替代未来触发，在途实例继续引用 v4。</div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">发布</button>'});$('#ok').onclick=()=>{closeDrawer();toast('v5 已发布，对未来触发生效')}}};

/* ---------- R03 / R04 ---------- */
const r03=(el,ctx)=>{const T=RESOURCES.filter(r=>r.kind==='应急队伍');el.innerHTML=sh(ctx,'r03','应急人员与持证台账','从统一人员库按队伍、岗位、技能、证书、在岗和可联系状态筛选；联系方式按权限显示')+kp([{per:'当前',l:'应急队伍',v:T.length,u:'支'},{per:'当前',l:'待命',v:T.filter(t=>t.st==='待命').length,u:'支',tone:'good'},{per:'当前',l:'持证有效',v:'97.8',u:'%'},{per:'当前',l:'不可联系',v:2,u:'人',tone:'warn'}])+`<div class="mt" id="rt"></div>`;
  mountTable($('#rt',el),{rows:T,pageSize:12,cols:[{t:'队伍',r:t=>`<b>${esc(t.n)}</b>`},{t:'州市',r:t=>esc(CITIES[t.ci].name)},{t:'人数',r:t=>t.cnt+' 人'},{t:'技能',r:()=>pick(['电气抢修','初期灭火','综合救援'])},{t:'持证',r:()=>tag('有效','good')},{t:'状态',r:t=>tag(t.st,t.st==='待命'?'good':'warn')},{t:'联系方式',r:()=>can('startR')?'138****'+RI(1000,9999):'<span class="muted sm">无权查看</span>'}]})};
const r04=(el,ctx)=>{el.innerHTML=sh(ctx,'r04','应急物资与装备台账','可用量 = 合格在库 − 有效预占；在途不计入目的库。出库同步核销预占，避免重复扣减')+
  card('可用量算例',`<div class="pd"><div class="calc"><div><b class="num">10</b><span>合格在库</span></div><i>−</i><div><b class="num">4</b><span>有效预占</span></div><i>=</i><div class="hl"><b class="num">6</b><span>可再派</span></div></div><div class="muted sm mt">已预占的 4 件发出后：合格在库 6、预占 0、可再派仍为 6。并发调拨以提交时的可用量为准（第二单 4 件提示缺口 2 并推荐其他库位）。</div></div>`)+`<div class="mt" id="mt"></div>`;
  mountTable($('#mt',el),{rows:MATERIALS.slice(0,40),pageSize:10,cols:[{t:'编码',r:m=>`<span class="num">${m.code}</span>`},{t:'品类',k:'c'},{t:'库位',k:'place'},{t:'合格在库',r:m=>m['可用']},{t:'预占',r:m=>m['调拨中']||0},{t:'可用',r:m=>`<b>${Math.max(0,m['可用']-(m['调拨中']||0))}</b>`},{t:'待检',r:m=>m['待检']||0},{t:'临期',r:m=>m['临期待换']||0}]})};

export default{w01,w02,w08,queue,o12,metrics,g10,scene,l07,l08,l09,r03,r04};

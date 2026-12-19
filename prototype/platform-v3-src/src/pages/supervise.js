import {$,$$,esc,tag,kpis,mountTable,openDrawer,toast,head,prog,kv,timeline,steps,tabs,card,fmtDT,fmtT,pct,fmtN,ICON,barChart,lineChart,stackBar} from '../ui.js';
import {SITES,CITIES,COUNTIES,HAZARDS,WARNS,PEOPLE,PROPS,MATERIALS,state,NOW,ago,mulberry32,name} from '../store.js';

const CITY8=CITIES.map(c=>c.name.replace(/市|州/,''));
const r0=mulberry32(19);const rnd=(a,b)=>a+r0()*(b-a);

/* ================= 运行监管 ================= */
function run(el,ctx){const S=SITES;let tot=0,on=0;S.forEach(s=>Object.values(s.dev).forEach(d=>{tot+=d.tot;on+=d.on+d.alarm}));
  el.innerHTML=head('全域接入运行监管','监管设备接入、系统运行、场所和数据接入完整性；结合设备运行履历开展健康度评估')+
    kpis([{l:'接入完整率',v:'96.8',u:'%',tone:'good',s:'应接 188 · 已接 182 场所'},{l:'设备在线率',v:pct(on,tot).toFixed(1),u:'%',tone:'good'},{l:'系统运行正常',v:'6/6',u:'',s:'六大系统'},{l:'健康度 < 80 设备',v:214,u:'台',tone:'warn'},{l:'超期未维保',v:37,u:'台',tone:'crit'}])+
    `<div class="grid g2 mt"><div id="a"></div><div id="b"></div></div><div class="mt" id="c"></div>`;
  $('#a',el).innerHTML=card('各州市接入完整率','<div id="c1"></div>');barChart($('#c1',el),{x:CITY8,series:[{name:'完整率',color:'#338ced',values:CITY8.map(()=>+rnd(88,100).toFixed(1))}],unit:'%',h:260});
  $('#b',el).innerHTML=card('设备健康度分布','<div id="c2"></div>');barChart($('#c2',el),{x:['≥ 95','90–95','80–90','70–80','< 70'],series:[{name:'设备',color:'#338ced',values:[38420,9870,3940,1250,680]}],unit:'台',h:260});
  $('#c',el).innerHTML=card('安消设施设备运行履历与健康监管',`<div id="t"></div>`);
  mountTable($('#t',el),{rows:SITES.slice(0,30).map((s,i)=>({s,dev:['火灾报警主机','消防水泵','周界控制器','门禁控制器','储能消防主机'][i%5],h:Math.round(rnd(62,99)),mt:ago(Math.round(rnd(1440,200000))),f:Math.round(rnd(0,9))})).sort((a,b)=>a.h-b.h),
    cols:[{t:'场所',r:x=>esc(x.s.name)},{t:'设备',k:'dev'},{t:'健康度',w:180,r:x=>prog(x.h,x.h<80?'#e5484d':x.h<90?'#fbb315':null)},{t:'近一年故障',align:'r',r:x=>x.f+' 次'},{t:'最近维保',r:x=>fmtT(x.mt)},{t:'维保状态',r:x=>NOW-x.mt>180*864e5?tag('超期','crit'):tag('正常','good')}]})}

/* ================= 数据质量 ================= */
function data(el,ctx){
  el.innerHTML=head('数据质量监管','监管编码、重复、缺失、冲突等问题，追溯数据血缘并跟踪整改')+
    kpis([{l:'数据质量得分',v:'91.4',u:'分',tone:'good'},{l:'编码不规范',v:128,u:'条',tone:'warn'},{l:'重复记录',v:64,u:'条',tone:'warn'},{l:'关键字段缺失',v:213,u:'条',tone:'crit'},{l:'跨系统冲突',v:39,u:'条',tone:'crit'}])+
    `<div class="grid mt" style="grid-template-columns:minmax(0,1fr) 520px;align-items:start"><div id="t"></div><div id="lin"></div></div>`;
  const K=['编码不规范','重复记录','关键字段缺失','跨系统冲突'];
  mountTable($('#t',el),{rows:[...Array(40)].map((_,i)=>({k:K[i%4],s:SITES[(i*3)%SITES.length],obj:['设备档案','人员档案','物资台账','场所台账'][i%4],d:['设备编码 53XX 段重复 6 条','证书有效期为空','物资编码不符合规则','场所面积与图纸不一致'][i%4],st:['待整改','整改中','已整改'][i%3]})),
    cols:[{t:'问题类型',r:x=>tag(x.k,x.k==='跨系统冲突'||x.k==='关键字段缺失'?'crit':'warn')},{t:'数据对象',k:'obj'},{t:'场所',r:x=>esc(x.s.name)},{t:'问题描述',k:'d'},{t:'状态',r:x=>tag(x.st,x.st==='已整改'?'good':'info')}]});
  $('#lin',el).innerHTML=card('数据血缘 · 设备档案',`<svg viewBox="0 0 500 300" style="width:100%">${[['消防主机系统',40],['周界系统',100],['视频平台',160],['资产管理系统',220]].map(([n,y])=>`<rect x="10" y="${y}" width="140" height="36" rx="5" fill="#11243f" stroke="#284a78"/><text x="80" y="${y+23}" text-anchor="middle" font-size="13" fill="#e8f0fb">${n}</text><path d="M150 ${y+18} C 200 ${y+18} 200 150 240 150" fill="none" stroke="#36c5ff" stroke-width="1.4" opacity=".7"/>`).join('')}
    <rect x="240" y="126" width="110" height="48" rx="6" fill="rgba(54,197,255,.12)" stroke="#36c5ff"/><text x="295" y="148" text-anchor="middle" font-size="13" fill="#e8f0fb">统一数据底座</text><text x="295" y="165" text-anchor="middle" font-size="11" fill="#a7b8d2">清洗 · 编码映射</text>
    <path d="M350 150 L390 150" stroke="#36c5ff" stroke-width="1.4"/><rect x="390" y="126" width="100" height="48" rx="6" fill="#11243f" stroke="#284a78"/><text x="440" y="155" text-anchor="middle" font-size="13" fill="#e8f0fb">设备档案</text></svg>
    <div class="note-box">冲突字段“设备编码”：资产管理系统与消防主机系统各 1 套编码，已按平台统一编码规则建立映射 2,104 条，待人工确认 39 条。</div>`)}

/* ================= 人财物监管 ================= */
function prm(el,ctx){let tb='p';
  el.innerHTML=head('人财物监管','人员履职与持证、财产账实一致性、物资库存全过程监管')+`<div id="tb"></div><div id="b"></div>`;
  const draw=()=>{$('#tb',el).innerHTML=tabs([['p','人员履职与持证'],['a','财产账实一致性'],['m','物资库存']],tb);$$('#tb [data-tab]',el).forEach(b=>b.onclick=()=>{tb=b.dataset.tab;draw()});const B=$('#b',el);
    if(tb==='p'){B.innerHTML=kpis([{l:'到岗率',v:'97.1',u:'%',tone:'good'},{l:'持证有效率',v:'96.4',u:'%',tone:'good'},{l:'培训完成率',v:'92.8',u:'%'},{l:'资质异常作业',v:SITES.reduce((t,s)=>t+s.work.qual,0),u:'人次',tone:'crit'}])+'<div class="mt" id="c"></div>';
      $('#c',B).innerHTML=card('各州市持证有效率与到岗率','<div id="c1"></div>');barChart($('#c1',B),{x:CITY8,series:[{name:'持证有效率',color:'#338ced',values:CITY8.map(()=>+rnd(90,99.5).toFixed(1))},{name:'到岗率',color:'#00a888',values:CITY8.map(()=>+rnd(92,99.8).toFixed(1))}],unit:'%',h:280})}
    else if(tb==='a'){B.innerHTML=kpis([{l:'账实一致率',v:'97.6',u:'%',tone:'good'},{l:'差异资产',v:46,u:'项',tone:'warn'},{l:'整改中',v:18,u:'项'},{l:'本月核对',v:132,u:'场所'}])+'<div class="mt" id="t"></div>';
      mountTable($('#t',B),{rows:PROPS.slice(0,24).map((p,i)=>({...p,d:['位置不一致','台账有现场无','现场有台账无','状态不一致'][i%4],st:['待核对','整改中','已一致'][i%3]})),cols:[{t:'资产编码',r:p=>`<span class="num">${p.code}</span>`},{t:'场所',r:p=>esc(p.s.name)},{t:'差异类型',r:p=>tag(p.d,'warn')},{t:'责任人',k:'owner'},{t:'状态',r:p=>tag(p.st,p.st==='已一致'?'good':'info')}]})}
    else{B.innerHTML=kpis([{l:'库存满足率',v:'95.2',u:'%',tone:'good'},{l:'临期未更换',v:MATERIALS.reduce((t,m)=>t+m['临期待换'],0),u:'件',tone:'warn'},{l:'缺损未补充',v:MATERIALS.reduce((t,m)=>t+m['缺损'],0),u:'件',tone:'crit'},{l:'报废待处置',v:57,u:'件'}])+'<div class="mt" id="c"></div>';
      $('#c',B).innerHTML=card('各州市临期与缺损','<div id="c1"></div>');barChart($('#c1',B),{x:CITY8,stacked:true,series:[{name:'临期待换',color:'#fbb315',values:CITY8.map(()=>Math.round(rnd(10,60)))},{name:'缺损',color:'#e5484d',values:CITY8.map(()=>Math.round(rnd(4,30)))}],unit:'件',h:280})}};draw()}

/* ================= 过程监管 ================= */
function process(el,ctx){let tb='duty';
  el.innerHTML=head('过程监管','值班值守、隐患整改闭环、事件处置闭环各环节时效监管，纳入考核')+`<div id="tb"></div><div id="b"></div>`;
  const draw=()=>{$('#tb',el).innerHTML=tabs([['duty','值班值守监管'],['hz','隐患整改闭环'],['ev','事件处置闭环']],tb);$$('#tb [data-tab]',el).forEach(b=>b.onclick=()=>{tb=b.dataset.tab;draw()});const B=$('#b',el);
    if(tb==='duty'){B.innerHTML=kpis([{l:'本周到岗率',v:'96.3',u:'%',tone:'good'},{l:'离岗超时',v:11,u:'次',tone:'warn'},{l:'交接班延迟',v:6,u:'次'},{l:'值班记录完整率',v:'93.7',u:'%'}])+'<div class="mt" id="t"></div>';
      mountTable($('#t',B),{rows:CITIES.map((c,i)=>({c,a:+rnd(91,99.6).toFixed(1),o:Math.round(rnd(0,5)),d:Math.round(rnd(0,3)),r:+rnd(86,99).toFixed(1)})).sort((a,b)=>a.a-b.a),cols:[{t:'州市',r:x=>x.c.name},{t:'到岗率',w:200,r:x=>prog(x.a,x.a<95?'#fbb315':null)},{t:'离岗超时',align:'r',k:'o'},{t:'交接延迟',align:'r',k:'d'},{t:'记录完整率',align:'r',r:x=>x.r+'%'},{t:'督办',r:x=>x.a<95?'<button class="btn sm pri">发起督办</button>':''}],after:b=>$$('button',b).forEach(x=>x.onclick=()=>toast('督办已下发至该州市管理人员工作台'))})}
    else if(tb==='hz'){B.innerHTML=kpis([{l:'隐患总数',v:HAZARDS.length*12,u:'项'},{l:'按期整改率',v:'88.5',u:'%',tone:'info'},{l:'超期未改',v:HAZARDS.filter(h=>h.st==='超期未改').length*6,u:'项',tone:'crit'},{l:'复核退回',v:9,u:'项',tone:'warn'}])+'<div class="mt" id="t"></div>';
      mountTable($('#t',B),{rows:HAZARDS,cols:[{t:'隐患',k:'type'},{t:'场所',r:h=>esc(h.site.name)},{t:'整改进度',w:160,r:h=>prog(h.prog,h.due<0?'#e5484d':null)},{t:'期限',r:h=>h.due<0?`<span class="due over">超期 ${-h.due} 天</span>`:`剩余 ${h.due} 天`},{t:'状态',r:h=>tag(h.st,h.st==='超期未改'?'crit':h.st==='已销号'?'good':'info')}]})}
    else{const L=['确认','派单','联动','到场','关闭','复盘'];B.innerHTML=kpis([{l:'事件闭环率',v:'94.6',u:'%',tone:'good'},{l:'平均确认',v:'2.8',u:'分钟'},{l:'平均到场',v:'18.4',u:'分钟'},{l:'超时环节',v:23,u:'次',tone:'warn'}])+'<div class="mt" id="c"></div><div class="mt" id="t"></div>';
      $('#c',B).innerHTML=card('各环节平均时长与标准（分钟）','<div id="c1"></div>');barChart($('#c1',B),{x:L,series:[{name:'实际',color:'#338ced',values:[2.8,4.6,0.4,18.4,46,1440]},{name:'标准',color:'#7d8aa3',values:[5,10,1,30,60,2880]}].map(s=>({...s,values:s.values.map(v=>Math.min(v,60))})),unit:'分钟（复盘按天折算封顶）',h:240});
      mountTable($('#t',B),{rows:WARNS.slice(0,14),cols:[{t:'事件',k:'type'},{t:'场所',r:w=>esc(w.site.name)},...L.slice(0,5).map((l,i)=>({t:l,r:w=>{const v=[2,4,.4,18,46][i]*(0.6+((w.t.getMinutes()+i)%10)/10);const std=[5,10,1,30,60][i];return`<span class="num" style="color:${v>std?'#ff8f92':'inherit'}">${v.toFixed(1)}</span>`}}))]})}};draw()}

/* ================= 安消一体化考核 ================= */
function assess(el,ctx){const rows=CITIES.map(c=>{const s=[rnd(22,30),rnd(18,25),rnd(15,20),rnd(12,15),rnd(7,10)];return{c,s,t:s.reduce((a,b)=>a+b,0)}}).sort((a,b)=>b.t-a.t);
  const D=[['运行管控',30,'#338ced'],['预警处置',25,'#00a888'],['隐患治理',20,'#e76624'],['人财物管理',15,'#a35ad8'],['培训与奖惩',10,'#7d8aa3']];
  el.innerHTML=head('安消一体化考核','配置考核规则，跨域评价各组织与场所；培训、训练、奖惩记录纳入考核',`<button class="btn">考核规则</button><button class="btn pri">${ICON.export}导出考核结果</button>`)+
    `<div class="filters"><label class="fld">考核周期<select><option>2026 年 11 月</option><option>2026 年 10 月</option><option>2026 年三季度</option></select></label><label class="fld">考核对象<select><option>州市</option><option>场所</option></select></label></div>
    <div class="grid" style="grid-template-columns:minmax(0,1fr) 420px;align-items:start"><div id="t"></div><div id="w"></div></div>`;
  mountTable($('#t',el),{rows:rows,noPager:true,cols:[{t:'排名',r:x=>`<b class="num">${rows.indexOf(x)+1}</b>`},{t:'州市',r:x=>x.c.name},{t:'得分构成',w:300,r:x=>stackBar(D.map(([n,m,c],i)=>({n,v:+x.s[i].toFixed(1),c})),x.t)},{t:'总分',align:'r',r:x=>`<b class="num" style="font-size:16px">${x.t.toFixed(1)}</b>`},{t:'等级',r:x=>tag(x.t>=90?'优秀':x.t>=80?'良好':'合格',x.t>=90?'good':x.t>=80?'info':'warn')}]});
  $('#w',el).innerHTML=card('考核维度与权重',D.map(([n,m,c])=>`<div class="row" style="padding:9px 0;border-bottom:1px solid var(--line)"><i style="width:10px;height:10px;border-radius:2px;background:${c}"></i><span class="sp">${n}</span><b class="num">${m}</b> 分</div>`).join('')+'<div class="muted" style="font-size:13px;margin-top:10px">得分自动取自各业务中心数据；考核结果确认通过工作台下发至各级管理人员。</div>')}

/* ================= 专题统计与报表 ================= */
function report(el,ctx){
  el.innerHTML=head('专题统计与报表','按专题组合分析，可穿透到已建报表和原始记录',`<button class="btn pri">${ICON.plus}新建专题报表</button>`)+`<div class="grid g3" id="g"></div>`;
  const R=[['安消运行月报','每月 1 日自动生成','运行、预警、隐患、考核综合'],['储能消防专题','每周一','储能站级、舱级、簇级温度与告警'],['周界安保专题','每周一','防区告警、误报、整改'],['值班值守专题','每日','到岗、交接、记录完整'],['隐患治理专题','每月','发现、整改、超期、复核'],['应急处置专题','按事件','响应、调度、报送、复盘']];
  $('#g',el).innerHTML=R.map(([n,f,d])=>card(n,`<div class="sub" style="font-size:14px">${d}</div><div class="muted" style="font-size:13px;margin-top:6px">生成频率：${f}</div><div class="row mt"><button class="btn sm" data-v>查看</button><button class="btn sm" data-d>${ICON.export}导出</button><span class="sp"></span><span class="muted" style="font-size:13px">最近 ${fmtT(ago(Math.round(rnd(60,10000))))}</span></div>`)).join('');
  $$('[data-v]',el).forEach(b=>b.onclick=()=>toast('打开报表，可穿透到已建报表和原始记录（演示）'));$$('[data-d]',el).forEach(b=>b.onclick=()=>toast('报表已导出（演示）'))}

/* ================= 平台运维 ================= */
function platform(el,ctx){const SV=[['视频接入网关','v3.4.2',99.98],['流媒体服务','v2.8.0',99.95],['事件总线','v1.9.3',99.99],['规则引擎','v2.2.1',99.97],['物联网接入网关','v4.1.0',99.9],['大模型服务','v1.2.0',99.6],['GIS 服务','v5.0.2',99.99],['消息推送服务','v2.6.4',99.93],['数据底座','v3.0.1',99.98]];
  el.innerHTML=head('平台运维管理','网关、流媒体、事件总线、模型服务、服务器、边缘节点的版本、日志、容量、备份与故障处置')+kpis([{l:'服务可用率',v:'99.96',u:'%',tone:'good'},{l:'边缘节点在线',v:'182/188',u:''},{l:'存储使用率',v:'67.4',u:'%'},{l:'最近备份',v:'03:00',u:'',s:'全量备份成功'},{l:'未处理运维告警',v:3,u:'条',tone:'warn'}])+
    `<div class="grid g3 mt">${SV.map(([n,v,a],i)=>card(n,`<div class="row"><span class="dot" style="background:${i===5?'#fbb315':'#16b34a'}"></span><span>${i===5?'GPU 负载偏高':'运行正常'}</span><span class="sp"></span><span class="muted num">${v}</span></div><div class="grid g3 mt" style="gap:8px">${[['可用率',a+'%'],['CPU',Math.round(rnd(18,72))+'%'],['内存',Math.round(rnd(30,78))+'%']].map(([k,x])=>`<div class="mini-stat"><span class="v num" style="font-size:18px">${x}</span><span class="l">${k}</span></div>`).join('')}</div>`)).join('')}</div>`}

export default{key:'supervise',label:'监管评价',note:'监管评价不操作设备，数据取自各业务中心，监督和评价安消管控是否到位、可靠、按标准执行。',pages:[
  {k:'run',l:'全域接入运行监管',render:run},{k:'data',l:'数据质量监管',render:data},{k:'prm',l:'人财物监管',render:prm},{k:'process',l:'过程监管',render:process},{sep:true},
  {k:'assess',l:'安消一体化考核',render:assess},{k:'report',l:'专题统计与报表',render:report},{k:'platform',l:'平台运维管理',render:platform}]};

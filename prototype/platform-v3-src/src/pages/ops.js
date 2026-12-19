import {$,$$,esc,tag,kpis,filterBar,bindFilters,mountTable,openDrawer,openModal,closeDrawer,toast,head,prog,kv,timeline,steps,tabs,card,fmtDT,fmtT,fmtD,fmtN,pct,ICON,stackBar,barChart,confirmBox} from '../ui.js';
import {SITES,CITIES,COUNTIES,PEOPLE,PROPS,MATERIALS,PLACES,AUTHS,CMDS,MATC,MATS,RISK,state,role,NOW,ago,name,KM} from '../store.js';

const CTRL=()=>['base','field','pro'].includes(state.role);
const rT=['','crit','serious','warn','info'];
const MCOL={可用:'#16b34a',待检:'#338ced',临期待换:'#fbb315',缺损:'#e5484d',调拨中:'#00a888'};

/* ================= 人员档案与资质 ================= */
function people(el){let f={};
  el.innerHTML=head('人员档案与资质台账','复用人员档案、培训、资质和绩效资料，形成统一人员视图；统一专业岗位、证书类型、有效期和复核记录',`<button class="btn">${ICON.export}导出</button><button class="btn pri">${ICON.plus}新增人员</button>`)+
    kpis([{l:'人员总数',v:fmtN(PEOPLE.length*48),u:'人'},{l:'持证人员',v:fmtN(PEOPLE.length*41),u:'人',tone:'good'},{l:'30 天内到期',v:SITES.reduce((t,s)=>t+s.cert.soon,0),u:'本',tone:'warn'},{l:'已过期 / 资质不符',v:PEOPLE.filter(p=>p.qual!=='有效').length*6,u:'人',tone:'crit'},{l:'待复核',v:23,u:'条'}])+`<div class="mt"></div>`+
    filterBar([{k:'q',type:'text',ph:'姓名、证号、场所'},{k:'t',l:'人员类型',opts:['内部人员','临时人员','消防人员','专业人员']},{k:'j',l:'岗位',opts:[...new Set(PEOPLE.map(p=>p.job))]},{k:'s',l:'资质状态',opts:['有效','证书过期','资质不符']}])+`<div id="tbl"></div>`;
  const T=mountTable($('#tbl',el),{rows:PEOPLE,onRow:p=>openDrawer({title:esc(p.name)+' · 人员档案',tags:tag(p.type,'info')+tag(p.qual,p.qual==='有效'?'good':'crit'),sub:p.id,body:`<div class="sec"><h4>基本信息</h4>${kv([['所属场所',esc(p.s.name)],['岗位',p.job],['作业面',p.face],['安全码',p.code]])}</div>
      <div class="sec"><h4>资质证书</h4>${kv([['证书类型',p.cert],['证号',`<span class="num">${p.certNo}</span>`],['有效期至',p.exp],['复核记录','2026-06 年度复核通过']])}</div><div class="sec"><h4>培训与绩效</h4>${kv([['培训学时',p.train],['安全考试',p.safe+' 分'],['年度绩效','B+'],['违章记录','无']])}</div>`}),
    cols:[{t:'姓名',k:'name'},{t:'人员类型',r:p=>tag(p.type,'neutral')},{t:'岗位',k:'job'},{t:'所属场所',r:p=>esc(p.s.name)},{t:'证书类型',k:'cert'},{t:'有效期至',r:p=>`<span class="num ${p.qual!=='有效'?'due over':''}">${p.exp}</span>`},{t:'资质状态',r:p=>tag(p.qual,p.qual==='有效'?'good':'crit')},{t:'培训学时',k:'train'}]});
  bindFilters(el,v=>{f=v;T.set(PEOPLE.filter(p=>(!f.t||p.type===f.t)&&(!f.j||p.job===f.j)&&(!f.s||p.qual===f.s)&&(!f.q||(p.name+p.certNo+p.s.name).includes(f.q))))})}

/* ================= 财产台账 ================= */
function prop(el){let f={};
  el.innerHTML=head('财产台账管理','建立变电站、变压器、重点设备与场所位置、运行状态的关联，支撑账实核对和风险定位',`<button class="btn">账实核对</button><button class="btn pri">${ICON.plus}新增财产</button>`)+
    kpis([{l:'变电站 / 换流站',v:PROPS.filter(p=>/变电站|换流站/.test(p.type)).length,u:'座'},{l:'储能电站',v:PROPS.filter(p=>p.type==='储能电站').length,u:'座'},{l:'变压器',v:PROPS.reduce((t,p)=>t+p.trans,0),u:'台'},{l:'重点设备',v:fmtN(PROPS.reduce((t,p)=>t+p.key,0)),u:'台'},{l:'运行异常',v:PROPS.reduce((t,p)=>t+p.abn,0),u:'台',tone:'warn'}])+`<div class="mt"></div>`+
    filterBar([{k:'q',type:'text',ph:'资产编码、场所'},{k:'c',l:'州市',opts:CITIES.map(c=>c.name)},{k:'t',l:'类型',opts:[...new Set(PROPS.map(p=>p.type))]},{k:'r',l:'风险等级',opts:RISK.slice(1)}])+`<div id="tbl"></div>`;
  const T=mountTable($('#tbl',el),{rows:PROPS,cols:[{t:'资产编码',r:p=>`<span class="num">${p.code}</span>`},{t:'场所',r:p=>esc(p.s.name)},{t:'类型',k:'type'},{t:'位置',r:p=>`${CITIES[p.s.ci].name} · ${COUNTIES[p.s.ki].name}`},{t:'变压器',align:'r',k:'trans'},{t:'重点设备',align:'r',k:'key'},{t:'运行状态',r:p=>p.abn?tag('异常 '+p.abn,'warn'):tag('正常','good')},{t:'风险等级',r:p=>tag(RISK[p.risk],rT[p.risk])},{t:'责任人',k:'owner'},{t:'最近核对',r:p=>fmtD(p.check)}]});
  bindFilters(el,v=>{f=v;T.set(PROPS.filter(p=>(!f.c||CITIES[p.s.ci].name===f.c)&&(!f.t||p.type===f.t)&&(!f.r||RISK[p.risk]===f.r)&&(!f.q||(p.code+p.s.name).includes(f.q))))})}

/* ================= 物资台账 ================= */
function material(el){let f={},tb='台账';
  el.innerHTML=head('物资台账管理','统一安保、劳保、消防物资分类、编码、位置和责任单位；管理采购需求、领用、补充、缺损、报废、临期更换及项目需求计划',`<button class="btn">领用登记</button><button class="btn pri">${ICON.plus}采购需求</button>`)+
    `<div id="k"></div><div class="mt" id="tb"></div><div id="body"></div>`;
  const tot=k=>MATERIALS.reduce((t,m)=>t+m[k],0);
  $('#k',el).innerHTML=kpis([{l:'物资总量',v:fmtN(tot('tot')),u:'件'},...['临期待换','缺损','待检','调拨中'].map((k,i)=>({l:k,v:fmtN(tot(k)),u:'件',tone:['warn','crit','info',''][i]})),{l:'采购需求计划',v:12,u:'项',s:'待审批 3'}]);
  const draw=()=>{$('#tb',el).innerHTML=tabs([['台账','物资台账'],['flow','领用 / 补充 / 报废'],['plan','采购需求与项目计划']],tb);$$('#tb [data-tab]',el).forEach(b=>b.onclick=()=>{tb=b.dataset.tab;draw()});const B=$('#body',el);
    if(tb==='台账'){B.innerHTML=filterBar([{k:'q',type:'text',ph:'物资编码、存放位置'},{k:'c',l:'类别',opts:MATC},{k:'ci',l:'州市',opts:CITIES.map(c=>c.name)}])+'<div id="tbl"></div>';
      const T=mountTable($('#tbl',el),{rows:MATERIALS,cols:[{t:'物资编码',r:m=>`<span class="num">${m.code}</span>`},{t:'类别',k:'c'},{t:'存放位置',r:m=>esc(m.place)},{t:'责任单位',r:m=>esc(m.s.name)},{t:'总量',align:'r',k:'tot'},{t:'状态构成',w:240,r:m=>stackBar(MATS.map(k=>({n:k,v:m[k],c:MCOL[k]})),m.tot)},{t:'临期待换',align:'r',r:m=>m['临期待换']?`<b style="color:#fcc95c">${m['临期待换']}</b>`:'0'},{t:'缺损',align:'r',r:m=>m['缺损']?`<b style="color:#ff8f92">${m['缺损']}</b>`:'0'},{t:'责任人',k:'owner'}]});
      bindFilters(B,v=>{f=v;T.set(MATERIALS.filter(m=>(!f.c||m.c===f.c)&&(!f.ci||CITIES[m.s.ci].name===f.ci)&&(!f.q||(m.code+m.place).includes(f.q))))});
      B.insertAdjacentHTML('afterbegin',`<div class="legend" style="margin-bottom:10px">${MATS.map(k=>`<span><i style="background:${MCOL[k]}"></i>${k}</span>`).join('')}</div>`)}
    else if(tb==='flow'){B.innerHTML='<div id="tbl"></div>';mountTable($('#tbl',el),{rows:[...Array(30)].map((_,i)=>({t:ago(i*97+12),k:['领用','补充','报废','临期更换','缺损登记'][i%5],m:['干粉灭火器 4kg','正压式呼吸器','安全帽','绝缘手套','应急照明灯','灭火毯'][i%6],n:1+(i*7)%12,s:SITES[(i*5)%SITES.length],who:name()})),
      cols:[{t:'时间',r:x=>fmtT(x.t)},{t:'业务',r:x=>tag(x.k,x.k==='报废'||x.k==='缺损登记'?'crit':x.k==='临期更换'?'warn':'info')},{t:'物资',k:'m'},{t:'数量',align:'r',k:'n'},{t:'单位',r:x=>esc(x.s.name)},{t:'经办人',k:'who'}]})}
    else{B.innerHTML='<div id="tbl"></div>';mountTable($('#tbl',el),{rows:CITIES.slice(0,12).map((c,i)=>({c,n:`${c.name} 2027 年${['消防物资采购需求','安保器材更新','劳保用品集中采购'][i%3]}`,amt:(30+i*7)+' 万元',st:['待审批','已审批','实施中','已完成'][i%4],p:[0,20,60,100][i%4]})),
      cols:[{t:'计划名称',k:'n'},{t:'州市',r:x=>x.c.name},{t:'金额',k:'amt'},{t:'实施进度',w:180,r:x=>prog(x.p)},{t:'状态',r:x=>tag(x.st,x.st==='待审批'?'warn':x.st==='已完成'?'good':'info')}]})}};draw()}

/* ================= 场所与区域 ================= */
function place(el){
  el.innerHTML=head('场所与区域台账管理','统一管理场所、建筑基础信息、重点部位、消防图纸、设备分类目录和设备基础档案',`<button class="btn pri">${ICON.plus}新增场所</button>`)+
    kpis([{l:'场所',v:PLACES.length,u:'个'},{l:'建筑',v:PLACES.reduce((t,p)=>t+p.bld,0),u:'栋'},{l:'重点部位',v:PLACES.reduce((t,p)=>t+p.key,0),u:'处'},{l:'消防图纸完整率',v:pct(PLACES.filter(p=>p.draw).length,PLACES.length).toFixed(1),u:'%',tone:'warn'},{l:'设备档案',v:fmtN(PLACES.reduce((t,p)=>t+p.dev,0)),u:'台'}])+`<div class="mt" id="tbl"></div>`;
  mountTable($('#tbl',el),{rows:PLACES,onRow:p=>openDrawer({title:esc(p.s.name),tags:tag(p.s.type,'info'),sub:p.code,body:`<div class="sec"><h4>场所信息</h4>${kv([['所在州市',CITIES[p.s.ci].name],['县区',COUNTIES[p.s.ki].name],['建筑',p.bld+' 栋'],['重点部位',p.key+' 处'],['消防图纸',p.draw?'已上传（平面图、系统图）':'<span class="due over">缺失</span>'],['设备档案',fmtN(p.dev)+' 台']])}</div>
      <div class="sec"><h4>设备分类目录</h4>${kv(Object.entries(p.s.dev).map(([k,d])=>[k,d.tot+' 台']))}</div>`}),
    cols:[{t:'场所编码',r:p=>`<span class="num">${p.code}</span>`},{t:'场所',r:p=>esc(p.s.name)},{t:'类型',r:p=>p.s.type},{t:'州市 / 县区',r:p=>`${CITIES[p.s.ci].name} · ${COUNTIES[p.s.ki].name}`},{t:'建筑',align:'r',k:'bld'},{t:'重点部位',align:'r',k:'key'},{t:'消防图纸',r:p=>p.draw?tag('已上传','good'):tag('缺失','crit')},{t:'设备档案',align:'r',r:p=>fmtN(p.dev)}]})}

/* ================= 通行授权 ================= */
function auth(el){let f={};
  el.innerHTML=head('人员通行授权管理','复用内部人员门禁、区域和时段授权，统一权限目录；关联临时登记、通行授权、入场时间和离场核验',`<button class="btn pri">${ICON.plus}临时人员登记</button>`)+
    kpis([{l:'有效授权',v:AUTHS.filter(a=>a.st==='有效').length*38,u:'人'},{l:'临时人员在场',v:AUTHS.filter(a=>a.st==='在场').length,u:'人',tone:'info'},{l:'今日已离场核验',v:AUTHS.filter(a=>a.st==='已离场').length,u:'人',tone:'good'},{l:'超时未离场',v:2,u:'人',tone:'crit'}])+`<div class="mt"></div>`+
    filterBar([{k:'q',type:'text',ph:'姓名、单位'},{k:'k',l:'人员类型',opts:['内部人员','临时人员']},{k:'s',l:'状态',opts:['有效','在场','已离场']}])+`<div id="tbl"></div>`;
  const T=mountTable($('#tbl',el),{rows:AUTHS,cols:[{t:'授权编号',r:a=>`<span class="num">${a.id}</span>`},{t:'姓名',k:'who'},{t:'类型',r:a=>tag(a.kind,a.kind==='临时人员'?'warn':'neutral')},{t:'单位',k:'unit'},{t:'场所',r:a=>esc(a.s.name)},{t:'授权区域',k:'area'},{t:'授权时段',k:'time'},{t:'入场',r:a=>a.inT?fmtT(a.inT):'—'},{t:'离场核验',r:a=>a.outT?fmtT(a.outT):a.kind==='临时人员'?'<span class="due near">未离场</span>':'—'},{t:'状态',r:a=>tag(a.st,a.st==='在场'?'info':a.st==='已离场'?'good':'cyan')}]});
  bindFilters(el,v=>{f=v;T.set(AUTHS.filter(a=>(!f.k||a.kind===f.k)&&(!f.s||a.st===f.s)&&(!f.q||(a.who+a.unit).includes(f.q))))})}

/* ================= 远程控制（消防主机 / 周界 / 门禁） ================= */
function control(el,ctx){let tb='fire';
  const DEV={fire:['火灾报警主机',['消音','复位','屏蔽','取消屏蔽']],perim:['周界围栏',['布防','撤防','电压调节']],gate:['门禁道闸',['远程开闸','锁闭','放行','疏散授权']]};
  el.innerHTML=head('授权设备远程控制','在授权范围内对前端单台设备进行人工远程操作；优先调用已建控制能力，平台补充权限校验、二次确认与结果回读')+
    (CTRL()?'':`<div class="warn-box" style="margin-bottom:12px">当前角色「${role().name}」无设备控制权限，仅可查看。设备控制仅向经授权的值班员和管理员开放。</div>`)+`<div id="tb"></div><div id="tbl"></div>`;
  const devs=k=>SITES.filter(s=>s.ci===KM).slice(0,14).map((s,i)=>({s,k,n:`${s.name} ${DEV[k][0]}${k==='fire'?'':' '+(1+i%3)+'#'}`,st:k==='fire'?(i%5===2?'屏蔽 3 点':i%7===3?'故障':'正常监视'):k==='perim'?(i%4===0?'撤防':'布防 · 8.6 kV'):(i%6===1?'锁闭':'常闭'),online:i%9!==4}));
  const draw=()=>{$('#tb',el).innerHTML=tabs([['fire','消防主机远程控制'],['perim','周界围栏布撤防'],['gate','门禁道闸远程控制']],tb);$$('#tb [data-tab]',el).forEach(b=>b.onclick=()=>{tb=b.dataset.tab;draw()});
    mountTable($('#tbl',el),{rows:devs(tb),cols:[{t:'设备',r:d=>esc(d.n)},{t:'场所',r:d=>esc(d.s.name)},{t:'在线',r:d=>d.online?tag('在线','good'):tag('离线','neutral')},{t:'当前状态',r:d=>tag(d.st,/故障|撤防|屏蔽/.test(d.st)?'warn':'info')},
      {t:'远程操作',r:d=>DEV[tb][1].map(op=>`<button class="btn sm" data-op="${op}" ${!CTRL()||!d.online?'disabled':''} ${!CTRL()?'title="无控制权限"':''}>${op}</button>`).join(' ')}],
      after:b=>$$('[data-op]',b).forEach(x=>x.onclick=()=>{const d=devs(tb)[+x.closest('tr').dataset.i];const op=x.dataset.op;
        openModal({title:'远程操作二次确认',body:`${kv([['设备',esc(d.n)],['操作',`<b>${op}</b>`],['操作人',`${role().user}（${role().name}）`],['授权级别',state.role==='field'?'值班员 · 二级授权':'管理员 · 一级授权']])}<div class="warn-box mt">${op==='疏散授权'||op==='撤防'||op==='屏蔽'?'该操作会降低现场防护能力，请确认已与现场人员核实。':'指令将统一编号下发，并回读设备执行结果。'}</div>
          <div class="row mt"><span class="muted" style="width:80px">操作原因</span><input class="inp" style="flex:1" placeholder="必填，例如：现场确认为误报"></div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="go">确认下发</button>'});
        $('#go').onclick=()=>{closeDrawer();toast(`指令已下发：${op}，等待回读…`);setTimeout(()=>toast(`执行成功：${d.n} ${op}（回读耗时 2.3 秒）`),1600)}})})};draw()}

/* ================= 指令下发与回执 ================= */
function command(el){let f={};const n=s=>CMDS.filter(c=>c.st===s).length;
  el.innerHTML=head('指令下发与回执','统一生成指令编号，记录下发、接收、执行、回读、超时和失败补偿，防止只发指令不核结果')+
    kpis([{l:'今日指令',v:CMDS.length,u:'条'},{l:'执行成功',v:n('执行成功'),u:'条',tone:'good'},{l:'执行失败',v:n('执行失败'),u:'条',tone:'crit'},{l:'超时未回执',v:n('超时未回执'),u:'条',tone:'warn'},{l:'已补偿',v:n('已补偿'),u:'条',tone:'info'},{l:'平均回读',v:(CMDS.reduce((t,c)=>t+c.cost,0)/CMDS.length).toFixed(1),u:'秒'}])+`<div class="mt"></div>`+
    filterBar([{k:'q',type:'text',ph:'指令编号、场所、操作人'},{k:'d',l:'设备',opts:['火灾报警主机','周界围栏','门禁道闸']},{k:'s',l:'结果',opts:['执行成功','执行失败','超时未回执','已补偿']}])+`<div id="tbl"></div>`;
  const sT={执行成功:'good',执行失败:'crit',超时未回执:'warn',已补偿:'info'};
  const T=mountTable($('#tbl',el),{rows:CMDS,onRow:c=>openDrawer({title:`指令 ${c.id}`,tags:tag(c.st,sT[c.st]),sub:`${esc(c.s.name)} · ${c.dev} · ${c.op}`,body:`${steps(['生成指令','下发','设备接收','执行','结果回读'],c.st==='执行成功'||c.st==='已补偿'?5:c.st==='超时未回执'?3:4)}
    <div class="sec mt"><h4>指令信息</h4>${kv([['指令编号',`<span class="num">${c.id}</span>`],['设备',c.dev],['操作',c.op],['操作人',esc(c.who)],['授权',c.auth],['下发时间',fmtDT(c.t)],['回读耗时',c.cost+' 秒'],['失败原因',c.reason||'—']])}</div>
    <div class="sec"><h4>操作留痕</h4>${timeline([{h:'结果回读：'+c.st,t:fmtDT(new Date(c.t.getTime()+c.cost*1000)),s:c.st==='执行成功'?'done':'bad'},{h:'设备接收指令',t:fmtDT(new Date(c.t.getTime()+400))},{h:'权限校验通过，指令下发',t:fmtDT(c.t)}])}</div>`,
    foot:c.st==='执行失败'||c.st==='超时未回执'?'<button class="btn pri" id="re">失败补偿（重新下发）</button>':''}),
    cols:[{t:'指令编号',r:c=>`<span class="num">${c.id}</span>`},{t:'下发时间',r:c=>fmtT(c.t)},{t:'场所',r:c=>esc(c.s.name)},{t:'设备',k:'dev'},{t:'操作',k:'op'},{t:'操作人',k:'who'},{t:'授权',k:'auth'},{t:'回读',align:'r',r:c=>c.cost+' 秒'},{t:'结果',r:c=>tag(c.st,sT[c.st])}]});
  bindFilters(el,v=>{f=v;T.set(CMDS.filter(c=>(!f.d||c.dev===f.d)&&(!f.s||c.st===f.s)&&(!f.q||(c.id+c.s.name+c.who).includes(f.q))))});
  document.addEventListener('click',function h(e){if(e.target.id==='re'){closeDrawer();toast('已重新下发并记录补偿');document.removeEventListener('click',h)}})}

export default{key:'ops',label:'管控运维',note:'管控运维是专业管理与执行中心：负责人员、财产、物资、场所台账与通行授权，并作为授权设备控制指令的统一执行入口。',pages:[
  {k:'people',l:'人员档案与资质台账',render:people},{k:'prop',l:'财产台账管理',render:prop},{k:'material',l:'物资台账管理',render:material},{k:'place',l:'场所与区域台账',render:place},{k:'auth',l:'人员通行授权管理',render:auth},{sep:true},
  {k:'control',l:'授权设备远程控制',render:control},{k:'command',l:'指令下发与回执',render:command}]};

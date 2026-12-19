// S09 办理：应急席 —— 从事件直达现场；左任务与缺口、中现场图、右回传与报送；底部固定三项操作
import {$,$$,esc,tag,kv,openModal,closeDrawer,toast,fmtT,timeline} from '../ui.js';
import {role,EMG,EMG_T,NOW,name} from '../store.js';
import {E_ESS,blockers,can,pbtn,tl,elapsed} from '../cases.js';
import {sh,upd} from './kit.js';

export function escPage(el,ctx){const e=E_ESS,R=e.resp;let layers={warn:true,route:true,water:true,team:true,prop:true},mapFail=false;
  const T=[{n:'现场警戒（30 m）',who:'呈贡运维班 赵勇',st:'执行中',k:'原任务纳入'},{n:'舱外冷却',who:'呈贡消防救援站',st:'已到场',k:'外部'},{n:'防火毯、正压呼吸器调拨',who:'昆明应急物资库 何静',st:'在途 · 预计 6 分钟',k:'调度'},{n:'BMS 数据远程支持',who:'设备厂家',st:'进行中',k:'外部'},{n:'2# / 4# 舱温度监测',who:'坐席 03 李志远',st:'进行中',k:'原任务纳入'}];
  const GAP=[['正压呼吸器','需 6 套，到场 2 套','4 套在途'],['照明设备','夜间照明 2 组','未落实']];
  const RET=[{t:new Date(+NOW-60e3),h:'<b>赵勇</b>　簇温回落至 52 ℃，2# / 4# 舱温度正常',s:'cur'},{t:new Date(+NOW-6*60e3),h:'<b>119 指挥员</b>　舱外冷却持续，未见明火'},{t:new Date(+NOW-12*60e3),h:'<b>何静</b>　物资车已出发（4 套呼吸器）'},{t:new Date(+EMG_T+16*60e3),h:'<b>系统</b>　119 到场（2 车 12 人）'}];
  const REP=[{t:new Date(+EMG_T+12*60e3),h:'首报 · 已报送呈贡区应急局 <span class="muted">接收凭据 RC-0118</span>'},{t:new Date(+NOW-8*60e3),h:'续报 1 · 已报送 <span class="muted">核实事实 4 条 / 待核信息 1 条</span>'},{t:new Date(+NOW+22*60e3),h:'续报 2 · 计划 <span class="muted">30 分钟一次</span>',s:'todo'}];
  const draw=()=>{el.innerHTML=`<div class="esch"><div class="eh-l"><i class="pls"></i><div><div class="eh-t">${esc(EMG.name)} ${esc(e.title)}</div><div class="eh-m"><span class="num">${R.id}</span><span>${tag(R.st,'crit')} ${esc(R.lv)}</span><span>指挥员 <b>${esc(R.cmd)}</b></span><span>已历时 ${elapsed(e)}</span><span>信息更新 <b class="num">${upd()}</b></span></div></div></div>
      <div class="eh-r"><span class="perm ${can('startR')?'on':''}">${can('startR')?'当前权限：授权指挥员（可调整、解除）':'当前权限：查看与协同（启动、调整、解除需授权指挥员）'}</span><a href="#/case/${e.id}" class="btn sm">主事件 ${e.id}</a></div></div>
    <div class="esc3"><div class="card"><div class="hd"><h2>任务与资源缺口</h2></div><div class="bd pd">
        <div class="sub-h">已在现场 / 已派出（${T.length}）<span class="muted sm">原任务保留单号与负责人</span></div>${T.map(t=>`<div class="et"><div><b>${esc(t.n)}</b><span class="muted sm">${esc(t.who)}</span></div>${tag(t.st,/到场|执行|进行/.test(t.st)?'good':'cyan')}${t.k==='原任务纳入'?'<em>纳入</em>':''}</div>`).join('')}
        <div class="sub-h">资源缺口（${GAP.length}）</div>${GAP.map(g=>`<div class="gap"><b>${g[0]}</b><span>${g[1]}</span>${tag(g[2],g[2]==='未落实'?'crit':'warn')}</div>`).join('')}
        <div class="sub-h">失联任务</div><div class="muted sm">无。队伍超过 10 分钟无回传将在此提示，可一键联系负责人。</div></div></div>
      <div class="card emap"><div class="hd"><h2>现场图</h2><div class="ex">${Object.entries({warn:'警戒区',route:'疏散路线',water:'水源',team:'队伍',prop:'重点财产'}).map(([k,l])=>`<label class="lyr"><input type="checkbox" data-l="${k}" ${layers[k]?'checked':''}>${l}</label>`).join('')}<label class="lyr dim"><input type="checkbox" id="mf" ${mapFail?'checked':''}>模拟地图失败</label></div></div><div class="bd" id="mp"></div></div>
      <div class="card"><div class="hd"><h2>现场回传</h2></div><div class="bd pd">${timeline(RET.map(x=>({...x,t:fmtT(x.t).slice(6)})))}
        <div class="sub-h">报送时间线</div>${timeline(REP.map(x=>({...x,t:fmtT(x.t).slice(6)})))}<div class="hint">报送区分“核实事实”和“待核信息”；渠道失败提示备用路径并补记电话协同。</div></div></div></div>
    <div class="escbar"><button class="btn pri" data-b="disp">调度资源</button><button class="btn" data-b="cmd">记录指令</button><button class="btn" data-b="rep">报送进展</button><span class="sp"></span>${pbtn('startR','调整响应','data-b="adj"')}${pbtn('startR','解除响应','data-b="end"','btn danger')}</div>`;
    drawMap();$$('[data-l]',el).forEach(c=>c.onchange=()=>{layers[c.dataset.l]=c.checked;drawMap()});$('#mf',el).onchange=x=>{mapFail=x.target.checked;drawMap()};
    $$('[data-b]',el).forEach(b=>b.onclick=()=>bar(b.dataset.b))};
  function drawMap(){const m=$('#mp',el);if(mapFail){m.innerHTML=`<div class="mfail"><div class="warn-box">地图服务不可用，已切换文字现场信息（位置更新于 ${fmtT(new Date(NOW-90e3)).slice(6)}）</div>${kv([['站点地址','昆明市呈贡区 · 储能电站（演示）'],['事发位置','站内东侧 3# 储能舱'],['警戒范围','以 3# 舱为中心 30 m'],['水源','消防水池（西北角，380 m³）'],['疏散路线','东门 → 站外停车场'],['联系人','赵勇 138****6627']])}<div class="muted sm mt">无有效坐标时不输出就近排名。</div></div>`;return}
    const L=layers;m.innerHTML=`<svg viewBox="0 0 760 470" class="smap"><rect x="10" y="10" width="740" height="450" rx="8" class="sm-bg"/>
      <rect x="40" y="40" width="200" height="120" rx="4" class="sm-b"/><text x="52" y="64" class="sm-t">综合楼</text><rect x="280" y="40" width="170" height="120" rx="4" class="sm-b"/><text x="292" y="64" class="sm-t">35 kV 配电室</text>
      ${[0,1,2,3,4].map(i=>`<rect x="${300+i*82}" y="250" width="64" height="120" rx="3" class="sm-b ${i===2?'hot':''}"/><text x="${314+i*82}" y="392" class="sm-s">${i+1}# 舱</text>`).join('')}
      ${L.prop?`<rect x="374" y="244" width="76" height="132" rx="4" class="sm-prop"/><rect x="538" y="244" width="76" height="132" rx="4" class="sm-prop"/><text x="380" y="236" class="sm-s p">重点财产 · 4,600 万</text>`:''}
      ${L.warn?`<circle cx="496" cy="310" r="120" class="sm-warn"/><text x="560" y="196" class="sm-s w">警戒区 30 m</text>`:''}
      ${L.route?`<path d="M496 250 L496 200 L700 200 L700 70" class="sm-route"/><text x="610" y="64" class="sm-s g">疏散 → 东门</text>`:''}
      ${L.water?`<g transform="translate(70,330)"><rect width="110" height="70" rx="4" class="sm-water"/><text x="12" y="40" class="sm-t">消防水池</text></g>`:''}
      ${L.team?[[640,330,'119 · 2 车'],[230,230,'运维班 3 人'],[700,120,'物资车（在途）']].map(([x,y,n],i)=>`<g transform="translate(${x},${y})"><circle r="11" class="sm-team ${i===2?'mv':''}"/><text x="16" y="5" class="sm-s">${n}</text></g>`).join(''):''}
      <g transform="translate(496,310)"><circle r="16" class="sm-fire"/><circle r="6" fill="#fff"/></g><text x="420" y="455" class="sm-s">推演区域为虚线并标明假设；手工标绘记录作者、时间、版本</text></svg>`}
  function bar(b){const me=role().user;
    if(b==='disp'){openModal({title:'调度资源 · 就近推荐',body:`<div class="muted">已过滤资质、在岗、可用和占用状态，按预计到场时间排序。选定后暂占，签收后确认调派。</div><table class="tbl mt"><thead><tr><th></th><th>资源</th><th>预计到场</th><th>状态更新</th><th>理由</th></tr></thead><tbody>${[['照明车 1 台（呈贡供电所）','9 分钟','1 分钟前','可用 · 持证司机在岗'],['照明组 2 人（官渡运维班）','14 分钟','3 分钟前','在岗 · 无占用'],['移动照明灯 4 套（昆明应急物资库）','18 分钟','实时','合格在库 6 · 预占 0']].map((r,i)=>`<tr><td><input type="radio" name="rs" ${i?'':'checked'}></td>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">暂占并派单</button>'});
      $('#ok').onclick=()=>{tl(e,me,'调度照明车 1 台，已暂占，等待签收');closeDrawer();toast('已暂占并派单。签收后确认调派；拒接或超时进入改派队列')}}
    if(b==='cmd'){openModal({title:'记录指令',body:`<div class="form"><label>接收对象<select><option>呈贡运维班</option><option>119 现场指挥员</option><option>坐席 03</option></select></label><label class="full">指令内容<textarea rows="3">保持 2# / 4# 舱温度监测，每 5 分钟回传一次。</textarea></label></div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">记录并下达</button>'});$('#ok').onclick=()=>{closeDrawer();toast('指令已记录到时间线，接收方签收后生效')}}
    if(b==='rep'){openModal({title:'报送进展（续报 2）',body:`<div class="form"><label class="full">核实事实<textarea rows="3">3# 舱簇温回落至 52 ℃；119 舱外冷却持续；无人员伤亡；储能已解列，未影响供电。</textarea></label><label class="full">待核信息<input value="热失控起因待厂家分析"></label><label>报送渠道<select><option>应急管理局报送系统</option><option>电话（需补记时间、对方、结果）</option></select></label></div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">提交审核后报送</button>'});$('#ok').onclick=()=>{closeDrawer();toast('报送稿已提交授权岗审核，报送后保留版本与接收凭据')}}
    if(b==='adj'){openModal({title:'调整响应',body:`<div class="form"><label>响应级别<select><option>二级响应（当前）</option><option>三级响应</option><option>一级响应</option></select></label><label class="full">依据<input value="簇温持续回落，相邻舱正常"></label></div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">确认调整</button>'});$('#ok').onclick=()=>{closeDrawer();toast('调整已记录，通知全部参与岗位')}}
    if(b==='end'){const B=blockers(e).filter(x=>x.a!=='resp');openModal({title:'解除响应',body:`${kv([['现场反馈','簇温 52 ℃，持续下降'],['剩余风险','3# 舱需厂家检测，暂不复电'],['资源去向','119 撤离；物资 4 套待归还'],['剩余任务接收','呈贡运维班（待确认）']])}
      <div class="warn-box mt">解除后撤销临时授权；遗留事项确认移交后继续跟踪。${B.length?`主事件仍有 ${B.length} 项未满足关单条件，将回到“处置中”，不会关闭。`:''}</div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri danger" id="ok">确认解除</button>'});
      $('#ok').onclick=()=>{R.st='已解除';e.flags.delete('应急响应中');tl(e,me,'解除二级响应；临时授权已回收，剩余任务移交呈贡运维班');closeDrawer();toast('响应已解除，主事件回到处置中继续跟踪');ctx.refreshBadges();ctx.go('case/'+e.id)}}}
  const tk=setInterval(()=>{if(!el.isConnected)return clearInterval(tk);const u=$('.eh-m b.num',el);if(u)u.textContent=upd()},1000);ctx.onLeave(()=>clearInterval(tk));
  draw()}

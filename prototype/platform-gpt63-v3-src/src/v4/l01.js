// L01 · 联动预案可视化编排：组件库拖拽 → 画布连线 / 并行 / 分支 / 汇聚 / 失败与恢复 → 节点属性 → 校验 / 模拟试跑 / 版本 / 草稿 / 审核
import {$,$$,esc,tag,kv,openModal,closeDrawer,toast,fmtDT} from '../ui.js';
import {role,NOW,ago} from '../store.js';
import {canvas,NT,ACTK,PL} from './flow.js';
import {flowFor,actFor,ACTS,VERS,sceneN,SCENES} from './lkdata.js';

const PLAN={name:'储能电站火警安消联动',code:'LP-2026-001',scene:'l03',ver:'v5',st:'草稿',scope:'昆明供电局 · 呈贡储能电站等 92 个场所',saved:null,review:null,records:[]};
let MODEL=null;
const F={trigger:[['name','事件名称'],['source','事件来源',['消防主机 / 烟温感','消防主机','烟感探测器','温感探测器','人工确认的火灾事件']],['scene','所属业务场景',SCENES.map(s=>s.n)],['etype','事件类型',['火灾报警','周界入侵','人员通行异常','车辆通行异常','设备异常']],['level','事件等级',['一级、二级','一级','二级以上','全部']],['cond','触发条件'],['mode','触发方式',['自动','人工确认后触发']],['desc','事件说明','ta'],['up','关联上游设备 / 信号']],
  cond:[['obj','判断对象'],['field','判断字段',['确认结果','设备状态','事件等级','事件类型']],['op','判断条件',['=','≠','>','≥','<','包含']],['value','判断值'],['combo','多条件组合',['且','或']],['yes','满足时去向（是）'],['no','不满足时去向（否）']],
  precheck:[['device','校验设备'],['online','设备在线状态',['在线','在线或备用在线']],['run','设备运行状态',['正常','非故障']],['perm','控制权限',['联动执行权限','人工确认权限','仅监视']],['lock','安全联锁条件'],['timeout','校验超时（秒）','n'],['onfail','校验失败处理',['通知运维 + 转人工','终止并记录','跳过该动作']]],
  action:[['kind','动作类型',ACTK],['scene','所属联动场景',SCENES.map(s=>s.n)],['device','目标设备'],['system','目标系统'],['mode','执行模式（来自 L09 动作分档）','mode'],['param','动作参数'],['order','执行顺序','n'],['timeout','超时时间（秒）','n'],['receipt','执行回执要求',['执行回执 + 状态回读','状态回读','送达回执','播放回执','画面调取成功']],['onfail','失败处理策略',['重试 1 次后转人工','通知责任岗位','切换备用设备','记录并提示']]],
  wait:[['target','等待对象'],['rtype','回执类型',['执行回执 + 状态回读','状态回读','送达回执']],['wait','等待时间（秒）','n'],['ok','成功判断条件'],['to','超时判断条件'],['none','未收到回执处理',['转失败处理','人工核实','继续并标记未知']]],
  fail:[['ftype','失败类型'],['count','失败次数','n'],['retry','是否允许重试',['是','否']],['maxRetry','最大重试次数','n'],['gap','重试间隔（秒）','n'],['notify','失败通知对象'],['takeover','是否转人工接管',['是','否']]],
  recover:[['cond','恢复触发条件'],['dev','关联设备状态'],['confirm','恢复确认要求',['现场确认','系统回读确认','值班主管确认']],['done','恢复完成条件'],['onfail','恢复失败处理',['人工跟踪','升级值班主管']]],
  parallel:[['branch','并行说明']],merge:[['mode','汇聚方式',['全部完成','任一完成','多数完成']]],delay:[['wait','等待时间（秒）','n'],['until','或等待条件']],end:[['result','结束结果',['正常结束','异常结束（已记录原因）']]]};
const REQ={trigger:['source','etype','cond'],cond:['field','value'],precheck:['device','timeout'],action:['device','system','mode','timeout'],wait:['wait'],fail:['takeover'],recover:['cond']};

export function editorPage(el,ctx){if(!MODEL)MODEL=JSON.parse(JSON.stringify(flowFor('l03','v4')));const M=MODEL;let view='edit',cv,res=null,simLog=[],btab='val',busy=false;
  el.innerHTML=`<div class="ed-top"><div class="ed-info"><div class="ed-n"><input id="pn" value="${esc(PLAN.name)}"><span class="edit-chip">● 编辑中</span></div>
      <div class="ed-m"><span class="num">${PLAN.code}</span><span>场景 <select id="psc">${SCENES.map(s=>`<option value="${s.id}" ${s.id===PLAN.scene?'selected':''}>${s.n}</option>`).join('')}</select></span><span>版本 <b class="num" id="pv">${PLAN.ver}</b></span><span>状态 <b id="pst">${tag(PLAN.st,'warn')}</b></span><span>适用 ${esc(PLAN.scope)}</span><span class="muted" id="psv">${PLAN.saved?'草稿保存于 '+fmtDT(PLAN.saved):'尚未保存'}</span></div></div>
    <div class="ed-acts"><select id="pview" title="页面视角"><option value="edit">视角：预案编排人员</option><option value="review">视角：审核人员</option><option value="view">视角：查看人员</option></select>
      <button class="btn" id="bv">版本管理</button><button class="btn" id="bc">预案校验</button><button class="btn" id="bs">模拟试跑</button><button class="btn" id="bd">保存草稿</button><button class="btn pri" id="bu">提交审核</button><button class="btn" id="bm">更多 ▾</button></div></div>
    <div class="ed3"><div class="card pal" id="pal"></div><div class="card cvw"><div class="cv-tb" id="tb"></div><div id="cv"></div></div><div class="card prp" id="prp"></div></div>
    <div class="ed-bot card"><div class="eb-s" id="sb"></div><div class="eb-p" id="bp"></div></div>`;
  /* 组件库 */
  const PAL=[['事件与条件',[['trigger'],['cond'],['precheck']]],['联动动作',ACTK.map(k=>['action',k])],['流程控制',[['parallel'],['merge'],['delay'],['wait'],['end']]],['异常与恢复',[['fail'],['recover']]]];
  function pal(){const ro=view!=='edit';$('#pal',el).innerHTML=`<div class="hd"><h2>节点组件库</h2></div><div class="bd pl-bd">${ro?'<div class="info-box sm">当前视角不可编辑，组件库已锁定</div>':'<div class="muted sm" style="margin-bottom:6px">拖拽到画布，或点击添加到画布中央</div>'}${PAL.map(([g,L])=>`<div class="pg"><div class="pg-h">${g}</div>${L.map(([t,k])=>`<div class="pi2 t-${NT[t].cls} ${ro?'dis':''}" draggable="${!ro}" data-t="${t}|${k||''}"><span class="ic">${t==='action'?{视频联动:'◉',声光报警:'✺',门禁控制:'⊟',通风排烟:'≋',喷淋控制:'☂',设备断电:'⏻',信息推送:'✉',应急广播:'📢'}[k]:NT[t].ico}</span>${k||NT[t].l}</div>`).join('')}</div>`).join('')}
    <div class="pg"><div class="pg-h">颜色说明</div><div class="clg">${[['red','触发事件'],['orange','条件 / 前置校验'],['blue','联动动作'],['green','等待回执'],['ored','失败分支'],['gray','恢复 / 结束'],['teal','流程控制']].map(([c,l])=>`<span><i class="t-${c}"></i>${l}</span>`).join('')}</div></div></div>`;
    $$('.pi2',el).forEach(p=>{if(ro)return;p.ondragstart=e=>e.dataTransfer.setData('text/node',p.dataset.t);p.onclick=()=>{const [t,k]=p.dataset.t.split('|');cv.add(t,k||null);stat()}})}
  function tb(){const ro=view!=='edit';$('#tb',el).innerHTML=`${ro?'':`<button class="ibtn" data-k="undo" title="撤销 Ctrl+Z" ${cv&&cv.canUndo()?'':'disabled'}>↶</button><button class="ibtn" data-k="redo" title="重做 Ctrl+Y" ${cv&&cv.canRedo()?'':'disabled'}>↷</button><i class="sep"></i><button class="ibtn" data-k="copy" title="复制节点">⧉</button><button class="ibtn" data-k="del" title="删除（Delete）">🗑</button><i class="sep"></i><button class="btn sm" data-k="layout">自动布局</button><button class="btn sm" data-k="align">对齐网格</button><i class="sep"></i>`}
    <button class="ibtn" data-k="zo" title="缩小">－</button><span class="num zp" id="zp">${cv?cv.zoomPct():100}%</span><button class="ibtn" data-k="zi" title="放大">＋</button><button class="btn sm" data-k="fit">适应画布</button><button class="btn sm" data-k="full">全屏</button><span class="sp"></span><span class="muted sm">${ro?'只读：可查看节点与配置':'拖动节点移动 · 从右侧 / 下方圆点拖出连线 · 滚轮缩放 · 拖动空白处平移'}</span>`;
    $$('#tb [data-k]',el).forEach(b=>b.onclick=()=>tool(b.dataset.k))}
  function tool(k){if(k==='undo')cv.undo();if(k==='redo')cv.redo();if(k==='copy'){if(!cv.copy())toast('请先选中一个节点')}if(k==='del'){if(!cv.del())toast('请先选中节点或连线')}if(k==='layout')cv.layout();if(k==='align')cv.align();if(k==='zo')cv.zoom(.85);if(k==='zi')cv.zoom(1.15);if(k==='fit')cv.fit();
    if(k==='full'){const w=$('.cvw',el);if(document.fullscreenElement)document.exitFullscreen();else w.requestFullscreen?.().then(()=>setTimeout(()=>cv.fit(),200)).catch(()=>toast('浏览器不允许全屏'))}tb();stat()}
  function mount(){cv=canvas($('#cv',el),{model:M,edit:view==='edit',h:Math.max(470,Math.min(640,innerHeight-430)),uid:'ed',toast,onSelect:s=>props(s),onChange:()=>{tb();stat();if(res)res=null}})}
  /* 属性面板 */
  function props(s){const box=$('#prp',el);const ro=view!=='edit';
    if(!s){box.innerHTML=`<div class="hd"><h2>节点属性配置</h2></div><div class="bd pd"><div class="empty"><b>未选中节点</b><div class="muted">点击画布中的节点或连线查看、编辑配置</div></div>${kv([['预案编号',PLAN.code],['节点',M.nodes.length+' 个'],['连线',M.edges.length+' 条']])}</div>`;return}
    if(s.e){const e=M.edges.find(x=>x.id===s.e);if(!e)return props(null);const a=M.nodes.find(n=>n.id===e.from),b=M.nodes.find(n=>n.id===e.to);
      box.innerHTML=`<div class="hd"><h2>连线</h2></div><div class="bd pd">${kv([['起点',esc(a.name)],['出口',PL[e.fp]||'输出'],['终点',esc(b.name)],['关系',e.fp==='out'?'串行 / 并行流转':'条件分支']])}${ro?'':`<div class="row mt"><button class="btn sm danger" id="dle">删除连线</button></div>`}</div>`;const d=$('#dle',el);if(d)d.onclick=()=>{cv.del();stat()};return}
    const n=M.nodes.find(x=>x.id===s.n);if(!n)return props(null);const T=NT[n.type];const ac=n.type==='action'?actFor(PLAN.scene,n.name):null;
    const fld=([k,l,o])=>{const v=n.props[k]??'';const dis=ro?'disabled':'';
      if(o==='mode'){const allowed=ac?(ac.mode==='获批自动执行'?['获批自动执行','人工确认','仅监视']:ac.mode==='人工确认'?['人工确认','仅监视']:['仅监视']):['仅监视','人工确认','获批自动执行'];
        return`<label class="full">${l}<select data-k="${k}" ${dis}>${['获批自动执行','人工确认','仅监视'].map(m=>`<option ${m===v?'selected':''} ${allowed.includes(m)?'':'disabled'}>${m}${allowed.includes(m)?'':'（超出 L09 授权）'}</option>`).join('')}</select><span class="hint">${ac?`L09 配置 ${ac.id}：${ac.station} · ${ac.mode}（编排不得提高执行权限）`:'L09 未找到对应动作分档配置，执行模式默认仅监视'}</span></label>`}
      if(Array.isArray(o))return`<label>${l}<select data-k="${k}" ${dis}><option value="">请选择</option>${o.map(x=>`<option ${x===v?'selected':''}>${x}</option>`).join('')}</select></label>`;
      if(o==='ta')return`<label class="full">${l}<textarea data-k="${k}" rows="2" ${dis}>${esc(v)}</textarea></label>`;
      return`<label class="${o==='n'?'':'full'}">${l}<input data-k="${k}" ${o==='n'?'type="number"':''} value="${esc(v)}" ${dis}></label>`};
    const miss=(REQ[n.type]||[]).filter(k=>!n.props[k]);
    box.innerHTML=`<div class="hd"><h2><i class="dot t-${T.cls}"></i>${T.l}属性</h2>${miss.length?`<div class="ex">${tag('缺 '+miss.length+' 项必填','warn')}</div>`:''}</div><div class="bd pd prp-bd"><div class="form"><label class="full">节点名称<input data-k="__name" value="${esc(n.name)}" ${ro?'disabled':''}></label>${(F[n.type]||[]).map(fld).join('')}</div>
      ${n.type==='action'&&ac?`<div class="sub-h">关联动作分档</div>${kv([['配置',`<span class="num">${ac.id}</span> · ${esc(ac.station)}`],['授权角色',esc(ac.roles)],['前置校验',esc(ac.checks.join('、'))],['失败处理',esc(ac.fail)]])}`:''}
      ${ro?'':`<div class="row mt"><button class="btn pri" id="sv">保存节点</button><button class="btn" id="cp">复制</button><button class="btn danger" id="dl">删除</button></div>`}</div>`;
    $$('#prp [data-k]',el).forEach(i=>i.oninput=i.onchange=()=>{const k=i.dataset.k;if(k==='__name')n.name=i.value;else n.props[k]=i.value;if(k==='kind'&&!n.name)n.name=i.value;cv.draw()});
    const sv=$('#sv',el);if(sv){sv.onclick=()=>{cv.commit();toast('节点配置已保存，画布已更新');props(s);stat()};$('#cp',el).onclick=()=>cv.copy();$('#dl',el).onclick=()=>{cv.del();stat()}}}
  /* 校验 */
  function validate(){const R=[];const out=id=>M.edges.filter(e=>e.from===id),inn=id=>M.edges.filter(e=>e.to===id);const trg=M.nodes.filter(n=>n.type==='trigger');
    if(!trg.length)R.push(['error','缺少触发事件节点',null]);
    const reach=new Set();const q=trg.map(n=>n.id);while(q.length){const id=q.shift();if(reach.has(id))continue;reach.add(id);out(id).forEach(e=>q.push(e.to))}
    M.nodes.forEach(n=>{const T=NT[n.type];
      if(!out(n.id).length&&!inn(n.id).length)R.push(['error',`「${n.name}」未连接任何节点`,n.id]);
      else if(n.type!=='trigger'&&!reach.has(n.id))R.push(['error',`「${n.name}」从触发事件无法到达`,n.id]);
      if(n.type!=='end'&&!out(n.id).length&&(out(n.id).length||inn(n.id).length))R.push(['error',`「${n.name}」没有后续节点，流程无法正常结束`,n.id]);
      const miss=(REQ[n.type]||[]).filter(k=>!n.props[k]);if(miss.length)R.push([n.type==='action'||n.type==='trigger'?'error':'warn',`「${n.name}」属性未配置完整：${miss.map(k=>(F[n.type].find(f=>f[0]===k)||[k,k])[1]).join('、')}`,n.id]);
      if(T.ports.length>1)T.ports.forEach(p=>{if(!out(n.id).some(e=>e.fp===p))R.push([n.type==='cond'||n.type==='precheck'?'error':'warn',`「${n.name}」缺少“${PL[p]}”分支去向`,n.id])});
      if(n.type==='parallel'){if(out(n.id).length<2)R.push(['warn',`「${n.name}」并行出口少于 2 个`,n.id]);const seen=new Set(),qq=out(n.id).map(e=>e.to);let ok=false;while(qq.length){const id=qq.shift();if(seen.has(id))continue;seen.add(id);const x=M.nodes.find(y=>y.id===id);if(x&&x.type==='merge'){ok=true;break}out(id).forEach(e=>qq.push(e.to))}if(!ok)R.push(['warn',`「${n.name}」没有对应的汇聚合流节点`,n.id])}
      if(n.type==='action'){const ac=actFor(PLAN.scene,n.name);if(!ac)R.push(['warn',`「${n.name}」未在 L09 动作分档中找到配置，按仅监视处理`,n.id]);else if(n.props.mode&&n.props.mode!==ac.mode&&ac.mode!=='获批自动执行'&&n.props.mode==='获批自动执行')R.push(['error',`「${n.name}」执行模式超出 L09 授权（${ac.mode}）`,n.id]);
        const up=new Set(),qq=[n.id];while(qq.length){const id=qq.shift();inn(id).forEach(e=>{if(!up.has(e.from)){up.add(e.from);qq.push(e.from)}})}if(n.props.mode!=='仅监视'&&![...up].some(id=>M.nodes.find(x=>x.id===id)?.type==='precheck'))R.push(['warn',`「${n.name}」上游没有前置校验，不满足动作授权要求`,n.id])}});
    if(!M.nodes.some(n=>n.type==='fail'))R.push(['error','流程缺少失败分支，异常处理不完整',null]);if(!M.nodes.some(n=>n.type==='end'))R.push(['error','流程缺少结束节点',null]);
    if(!R.length)R.push(['pass','校验通过：节点、连线、属性、分支、汇聚、授权与异常处理均完整',null]);
    const seen=new Set();res=R.filter(r=>{const k=r[1];if(seen.has(k))return false;seen.add(k);return true});return res}
  /* 底部 */
  function stat(){const R=res;const e=R?R.filter(r=>r[0]==='error').length:null,w=R?R.filter(r=>r[0]==='warn').length:null;const acts=M.nodes.filter(n=>n.type==='action');const br=M.nodes.filter(n=>n.type==='cond'||n.type==='parallel'||n.type==='precheck').length;
    const est=M.nodes.filter(n=>['action','precheck','wait','delay'].includes(n.type)&&n.props.mode!=='仅监视').reduce((a,n)=>a+(+n.props.timeout||+n.props.wait||5),0);
    $('#sb',el).innerHTML=`<span class="eb-r ${R?(e?'e':w?'w':'p'):''}" id="vr">${R?(e?`校验：${e} 个错误 · ${w} 个警告`:w?`校验：通过（${w} 个警告）`:'校验：通过'):'校验：未校验'}</span><span>节点 <b class="num">${M.nodes.length}</b></span><span>动作 <b class="num">${acts.length}</b></span><span>分支 <b class="num">${br}</b></span><span>连线 <b class="num">${M.edges.length}</b></span><span>预计执行 <b class="num">≤ ${est}</b> 秒</span><span class="sp"></span><div class="seg sm"><button data-b="val" class="${btab==='val'?'on':''}">校验结果</button><button data-b="sim" class="${btab==='sim'?'on':''}">试跑记录</button><button data-b="rec" class="${btab==='rec'?'on':''}">审核记录</button></div>`;
    $$('#sb [data-b]',el).forEach(b=>b.onclick=()=>{btab=b.dataset.b;stat()});const vr=$('#vr',el);vr.onclick=()=>{validate();btab='val';stat()};
    const bp=$('#bp',el);
    if(btab==='val')bp.innerHTML=R?`<div class="vl">${R.map((r,i)=>`<div class="vi2 ${r[0]}" data-i="${i}"><b>${{error:'错误',warn:'警告',pass:'通过'}[r[0]]}</b><span>${esc(r[1])}</span>${r[2]?'<em>定位 ›</em>':''}</div>`).join('')}</div>`:'<div class="muted sm">点击“预案校验”检查流程完整性。存在错误时不允许提交审核。</div>';
    else if(btab==='sim')bp.innerHTML=simLog.length?`<div class="slog">${simLog.map(l=>`<div class="${l.k||''}"><span class="num">${l.t}</span>${esc(l.m)}</div>`).join('')}</div>`:'<div class="muted sm">尚未试跑。模拟试跑只使用模拟数据，不向真实设备下发指令。</div>';
    else bp.innerHTML=PLAN.records.length?`<div class="slog">${PLAN.records.map(r=>`<div><span class="num">${fmtDT(r.t)}</span>${esc(r.who)} · ${esc(r.a)}${r.op?' · 意见：'+esc(r.op):''}</div>`).join('')}</div>`:'<div class="muted sm">暂无审核记录</div>';
    $$('#bp [data-i]',el).forEach(d=>d.onclick=()=>{const r=R[+d.dataset.i];if(r[2])cv.select(r[2])})}
  /* 模拟试跑 */
  function sim(){if(busy)return;openModal({title:'模拟试跑 · 测试环境',body:`<div class="warn-box">模拟试跑使用测试数据，不向真实消防、门禁或其他现场设备下发控制指令。</div><div class="form mt">
      <label>模拟事件类型<select id="s1"><option>火灾报警</option><option>周界入侵</option></select></label><label>事件等级<select id="s2"><option>一级</option><option>二级</option><option>三级</option></select></label>
      <label>设备状态<select id="s3"><option>在线</option><option>离线</option></select></label><label>人工确认结果<select id="s4"><option>通过</option><option>不通过</option></select></label><label>回执情况<select id="s5"><option>正常回执</option><option>超时未回执</option></select></label><label>测试数据<select><option>样本 #12（呈贡储能 3# 舱）</option><option>样本 #07（官渡变电站）</option></select></label></div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">开始试跑</button>'});
    $('#ok').onclick=()=>{const p={dev:$('#s3').value,cf:$('#s4').value,rc:$('#s5').value,evt:$('#s1').value,lv:$('#s2').value};closeDrawer();run(p)}}
  function run(p){busy=true;simLog=[];btab='sim';const st={};const t0=Date.now();const lg=(m,k)=>{simLog.push({t:((Date.now()-t0)/1000).toFixed(1)+'s',m,k});stat()};
    const out=id=>M.edges.filter(e=>e.from===id),inn=id=>M.edges.filter(e=>e.to===id);const trg=M.nodes.find(n=>n.type==='trigger');if(!trg){toast('缺少触发事件节点，无法试跑');busy=false;return}
    lg(`开始试跑：${p.evt} · ${p.lv} · 设备${p.dev} · 人工确认${p.cf} · ${p.rc}`,'h');let tokens=[trg.id];const done=new Set(),arrived={};const path=[];let fails=[];
    const tick=()=>{if(!el.isConnected)return;if(!tokens.length){const ok=!fails.length;lg(`试跑结束：${ok?'全部路径正常结束':'存在失败分支：'+fails.join('；')}。执行路径 ${path.length} 个节点，未下发任何真实指令。`,ok?'ok':'bad');
        PLAN.records.unshift({t:new Date(),who:role().user,a:`模拟试跑（${ok?'通过':'有失败分支'}）`});busy=false;cv.setStatus(st);return}
      const next=[];tokens.forEach(id=>{const n=M.nodes.find(x=>x.id===id);if(!n)return;
        if(n.type==='merge'){const need=inn(id).filter(e=>st[e.from]&&st[e.from]!=='skip').length||1;arrived[id]=(arrived[id]||0)+1;if(arrived[id]<need){st[id]='wait';return}}
        if(done.has(id))return;done.add(id);path.push(n.name);let fp='out',s='ok';
        if(n.type==='precheck'){fp=p.dev==='在线'?'ok':'fail';s=fp==='ok'?'ok':'bad';lg(`${n.name}：设备${p.dev} → ${PL[fp]}`,s==='ok'?'':'bad')}
        else if(n.type==='cond'){fp=p.cf==='通过'?'yes':'no';lg(`${n.name}：${n.props.field||'判断'} ${n.props.op||'='} ${n.props.value||''} → ${PL[fp]}`)}
        else if(n.type==='wait'){fp=p.rc==='正常回执'?'ok':'timeout';s=fp==='ok'?'ok':'bad';lg(`${n.name}：${fp==='ok'?'全部回执已返回':'等待 '+(n.props.wait||60)+' 秒超时'}`,s==='ok'?'':'bad')}
        else if(n.type==='action'){s=n.props.mode==='人工确认'?(p.cf==='通过'?'ok':'skip'):'ok';lg(`${n.name}：${n.props.mode||'未配置'} → ${n.props.mode==='仅监视'?'获取专业系统状态':s==='skip'?'人工未确认，动作跳过':'模拟执行成功（未下发真实指令）'}`)}
        else if(n.type==='fail'){s='bad';fails.push(n.name);lg(`${n.name}：${n.props.retry==='是'?'重试 '+(n.props.maxRetry||1)+' 次失败，':''}${n.props.takeover==='是'?'转人工接管':'通知责任岗位'}`,'bad')}
        else if(n.type==='parallel')lg(`${n.name}：同时启动 ${out(id).length} 个分支`);
        else if(n.type==='merge')lg(`${n.name}：分支全部到达，汇总结果`);
        else if(n.type==='end')lg(`${n.name}`);else lg(`${n.name}：完成`);
        st[id]=s;const es=n.type==='parallel'?out(id):out(id).filter(e=>e.fp===fp||NT[n.type].ports.length===1);es.forEach(e=>{st['e:'+e.id]='act';next.push(e.to)})});
      Object.keys(st).forEach(k=>{if(st[k]==='run')st[k]='ok'});next.forEach(id=>{if(!done.has(id))st[id]=st[id]==='wait'?'wait':'run'});cv.setStatus({...st});tokens=[...new Set(next)];setTimeout(tick,650)};
    cv.setStatus({});setTimeout(tick,300)}
  /* 顶部操作 */
  $('#bc',el).onclick=()=>{validate();btab='val';stat();const e=res.filter(r=>r[0]==='error').length;toast(e?`校验发现 ${e} 个错误，点击结果可定位节点`:'校验通过')};
  $('#bs',el).onclick=sim;
  $('#bd',el).onclick=()=>{if(view!=='edit')return toast('当前视角不可保存');PLAN.name=$('#pn',el).value;PLAN.saved=new Date();try{localStorage.setItem('lp-draft',JSON.stringify({PLAN,M}))}catch(e){}$('#psv',el).textContent='草稿保存于 '+fmtDT(PLAN.saved);PLAN.records.unshift({t:new Date(),who:role().user,a:'保存草稿 '+PLAN.ver});toast('草稿已保存：节点、连线、属性、布局与基本信息')};
  $('#bu',el).onclick=()=>{if(view==='review')return review();if(view!=='edit')return toast('查看人员不能提交审核');validate();const e=res.filter(r=>r[0]==='error').length;stat();if(e){btab='val';stat();return toast(`存在 ${e} 个阻断性错误，不允许提交审核`)}
    openModal({title:'提交审核',body:`${kv([['预案',`${esc(PLAN.name)} · ${PLAN.ver}`],['提交人',role().user],['提交时间',fmtDT(new Date())],['校验结果',res.some(r=>r[0]==='warn')?`通过（${res.filter(r=>r[0]==='warn').length} 个警告）`:'通过'],['模拟试跑',simLog.length?'已试跑':'未试跑（建议先试跑）']])}<div class="form mt"><label class="full">修改说明<textarea rows="2">新增储能站自动广播适用范围；完善失败分支与恢复条件。</textarea></label></div>`,foot:'<button class="btn" data-close>取消</button><button class="btn pri" id="ok">提交</button>'});
    $('#ok').onclick=()=>{PLAN.st='待审核';PLAN.records.unshift({t:new Date(),who:role().user,a:'提交审核'});closeDrawer();hdr();btab='rec';stat();toast('已提交审核，审核人：周敏')}};
  function review(){openModal({title:'审核预案',body:`${kv([['预案',`${esc(PLAN.name)} · ${PLAN.ver}`],['状态',PLAN.st],['校验',res?(res.some(r=>r[0]==='error')?'有错误':'通过'):'未校验'],['试跑',simLog.length?'已试跑':'无试跑记录']])}<div class="form mt"><label class="full">审核意见<textarea id="op" rows="2">流程完整，动作模式符合 L09 授权。</textarea></label></div>`,foot:'<button class="btn" id="bk">退回修改</button><button class="btn pri" id="ok">审核通过</button>'});
    $('#bk').onclick=()=>{PLAN.st='草稿';PLAN.records.unshift({t:new Date(),who:role().user+'（审核）',a:'退回修改',op:$('#op').value});closeDrawer();hdr();btab='rec';stat();toast('已退回编排人员')};
    $('#ok').onclick=()=>{PLAN.st='已发布';PLAN.records.unshift({t:new Date(),who:role().user+'（审核）',a:'审核通过并发布 '+PLAN.ver,op:$('#op').value});closeDrawer();hdr();btab='rec';stat();toast('已发布，新版本只对未来触发生效，历史版本保留')}}
  function hdr(){$('#pst',el).innerHTML=tag(PLAN.st,PLAN.st==='已发布'?'good':PLAN.st==='待审核'?'info':'warn');$('#bu',el).textContent=view==='review'?'审核':'提交审核'}
  $('#bv',el).onclick=()=>{const V=VERS.l03;openModal({title:'版本管理',body:`<table class="tbl"><thead><tr><th></th><th>版本</th><th>状态</th><th>修改人</th><th>时间</th><th>修改说明</th><th></th></tr></thead><tbody>${V.map((v,i)=>`<tr><td><input type="checkbox" data-c="${v.v}" ${i<2?'checked':''}></td><td class="num">${v.v}</td><td>${tag(v.st,v.st==='生效中'?'good':v.st==='草稿'?'warn':'neutral')}</td><td>${v.who}</td><td>${fmtDT(v.ct)}</td><td class="sm">${esc(v.note)}</td><td>${v.st!=='草稿'?`<a class="link" data-cp="${v.v}">复制为新版本</a>`:''}</td></tr>`).join('')}</tbody></table><div id="vd" class="mt"></div>`,foot:'<button class="btn" data-close>关闭</button><button class="btn pri" id="vc">对比所选两个版本</button>'});
    $('#vc').onclick=()=>{const c=$$('[data-c]').filter(x=>x.checked).map(x=>x.dataset.c);if(c.length!==2)return toast('请选择两个版本');const [a,b]=c;const A=flowFor('l03',a==='v5'?'v4':a).nodes.map(n=>n.name),B=flowFor('l03',b==='v5'?'v4':b).nodes.map(n=>n.name);
      $('#vd').innerHTML=`<div class="diff">${[...new Set([...A,...B])].map(n=>`<div class="${A.includes(n)&&B.includes(n)?'':A.includes(n)?'add':'del'}">${A.includes(n)&&B.includes(n)?'　':A.includes(n)?'＋':'－'} ${esc(n)}</div>`).join('')}</div><div class="muted sm mt">${a} 相对 ${b}：绿色为新增，红色为删除。</div>`};
    $$('[data-cp]').forEach(x=>x.onclick=()=>{closeDrawer();toast(`已基于 ${x.dataset.cp} 复制生成新草稿（不覆盖已发布版本）`)})};
  $('#bm',el).onclick=()=>{openModal({title:'更多操作',body:`<div class="acol"><button class="btn" id="m1">复制预案</button><button class="btn" id="m2">导出（JSON）</button><button class="btn" id="m3">导入</button><button class="btn" id="m4">恢复上次保存的草稿</button></div>`,foot:'<button class="btn" data-close>关闭</button>'});
    $('#m1').onclick=()=>{closeDrawer();toast('已复制为“储能电站火警安消联动（副本）” v1 草稿')};
    $('#m2').onclick=()=>{const b=new Blob([JSON.stringify({plan:PLAN,flow:M},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=PLAN.code+'_'+PLAN.ver+'.json';a.click();closeDrawer();toast('已导出')};
    $('#m3').onclick=()=>{closeDrawer();toast('导入需选择预案 JSON 文件（原型演示）')};
    $('#m4').onclick=()=>{try{const d=JSON.parse(localStorage.getItem('lp-draft')||'null');if(!d)throw 0;M.nodes=d.M.nodes;M.edges=d.M.edges;cv.commit();cv.draw();cv.fit();toast('已恢复草稿')}catch(e){toast('没有已保存的草稿')}closeDrawer()}};
  $('#pview',el).onchange=e=>{view=e.target.value;pal();mount();tb();props(null);hdr();stat();toast(view==='edit'?'预案编排人员：完整编辑权限':view==='review'?'审核人员：可查看全部配置并审核':'查看人员：只读')};
  $('#psc',el).onchange=e=>{PLAN.scene=e.target.value;toast(`所属场景改为「${sceneN(PLAN.scene)}」，动作执行模式将按该场景的 L09 分档校验`)};
  const kd=ev=>{if(!el.isConnected)return document.removeEventListener('keydown',kd);if(view!=='edit'||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;
    if(ev.key==='Delete'||ev.key==='Backspace'){if(cv.del())stat();ev.preventDefault()}if((ev.ctrlKey||ev.metaKey)&&ev.key==='z'){cv.undo();tb();ev.preventDefault()}if((ev.ctrlKey||ev.metaKey)&&ev.key==='y'){cv.redo();tb();ev.preventDefault()}if((ev.ctrlKey||ev.metaKey)&&ev.key==='d'){cv.copy();ev.preventDefault()}};
  document.addEventListener('keydown',kd);
  pal();mount();tb();props(null);hdr();stat();
  const zt=setInterval(()=>{if(!el.isConnected)return clearInterval(zt);const z=$('#zp',el);if(z)z.textContent=cv.zoomPct()+'%'},400)}

/* ============================================================
   工作台业务种类：每种业务定义「环节 / 当前环节 / 能力调用 / 环节表单 / 提交逻辑 / 流转记录」
   提交直接改写共享业务对象，场景中心、报警中心、驾驶舱统计随之变化
   ============================================================ */
const REPAIR_MODS = ['water', 'fire', 'property', 'inspection'];
const ALARM_SCENE = { personnel:'S03', access:'S03', materials:'S04', property:'S04', inspection:'S05', fire:'S02', water:'S02', perimeter:'S02', fence:'S02', emergency:'S08' };
function alarmSteps(a){
  if(a.module === 'personnel'){ const p = state.personnel.find(x => x.id === a.sourceId); if(p && p.flow) return ['报警触发'].concat(FLOW_STEPS.map(s => s.title)); }
  const r = REPAIR_MODS.includes(a.module);
  return ['报警触发', '现场核实', '问题研判', r ? '维修派单' : '处置派单', r ? '现场维修' : '现场处置', '结果复核', '关闭归档'];
}
function lastIdx(a, node){ const rs = alarmRecords(a); for(let i = rs.length - 1; i >= 0; i--) if(rs[i].node === node) return i; return -1; }
function alarmCur(a){
  if(a.module === 'personnel'){ const p = state.personnel.find(x => x.id === a.sourceId); if(p && p.flow) return a.status === 'resolved' ? 7 : 1 + Math.min(p.flow.step, 5); }
  if(a.status === 'resolved') return 7;
  if(a.status === 'active') return 1;
  if(lastIdx(a, 'judge') < 0) return 2;
  if(!a.assignee) return 3;
  const rj = lastIdx(a, 'reject'), fb = lastIdx(a, 'feedback');
  if(fb < 0 || fb < rj) return 4;
  const rv = lastIdx(a, 'review');
  if(rv < fb) return 5;
  return 6;
}
/* 报警中心流程时间轴：补充「问题研判 / 结果复核 / 复核退回」节点，与工作台环节一致 */
const _baseAlarmTimeline = alarmTimeline;
window.alarmTimeline = function(a){
  const arr = _baseAlarmTimeline(a);
  const extra = alarmRecords(a).filter(r => ['judge', 'review', 'reject'].includes(r.node)).map(r => ({ time:r.time, title:r.title, desc:r.note, by:r.by, state:'done' }));
  if(!extra.length) return arr;
  const out = arr.slice(0, 2).concat(extra.filter(x => x.title === '问题研判'), arr.slice(2, arr.length - 1), extra.filter(x => x.title !== '问题研判'), arr.slice(arr.length - 1));
  return out;
};

function srcBody(type, ctx){ const b = DRAWER_BUILDERS[type]; if(!b) return ''; try{ const d = b(ctx); return d ? `<div class="xw-embed">${d.body}</div>` : ''; }catch(e){ console.error(e); return ''; } }
function siteOfAlarm(a){ return a.site || '500kV 祥云变电站'; }
function primaryCamOfAlarm(a){
  if(a.module === 'water'){ const r = waterRoomById(a.sourceId); return r ? r.camId : ''; }
  if(a.module === 'perimeter'){ const s = segmentById(a.sourceId); return s ? s.cameraId : 'CAM-01'; }
  if(a.module === 'fence'){ const z = zoneById(a.sourceId); return z ? z.cameraId : ''; }
  if(a.module === 'access'){ if(a.sourceKind === 'device') return 'VC-' + a.sourceId; return 'VC-DEV-02'; }
  if(a.module === 'materials') return 'VC-XY-WH';
  if(a.module === 'fire') return 'VC-XY-CBL';
  if(a.module === 'property' || a.module === 'inspection') return 'VC-XY-YARD';
  return '';
}
function historyCapHTML(list, recs){
  return `<div class="xw-hist">
    <div class="xw-hist-c"><div class="xw-blk-h"><b>关联告警记录</b><span>同对象 / 同站点 · ${list.length} 条</span></div>
      ${list.length ? `<table class="tbl compact"><thead><tr><th>级别</th><th>告警</th><th>时间</th><th>状态</th></tr></thead><tbody>${list.slice(0, 10).map(a => `<tr class="clickable" data-action="open-alarm" data-id="${a.id}"><td>${levelBadge(a.level)}</td><td>${esc(a.title)}<div class="cell-sub">${esc(a.id)}</div></td><td class="num nowrap">${esc(fmtMD(a.time))}</td><td>${alarmStatusBadge(a.status)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty-note">无关联告警</div>'}</div>
    <div class="xw-hist-c"><div class="xw-blk-h"><b>运行 / 处置历史</b><span>${recs.length} 条</span></div>
      ${recs.length ? `<div class="logs">${recs.slice(0, 12).map(r => `<div class="log-item"><span class="log-time">${esc(String(r.time).slice(5, 16))}</span><span class="log-text"><b>${esc(r.type || r.title || '')}</b>${r.by ? ' · ' + esc(r.by) : ''}：${esc(r.text || r.note || '')}</span></div>`).join('')}</div>` : '<div class="empty-note">暂无历史记录</div>'}</div>
  </div>`;
}

/* ================= 1. 报警处置（全部业务模块的报警） ================= */
const JUDGE_CAUSES = {
  water:['控制柜电源缺相 / 断路器跳闸', '泵体机械故障（卡阻 / 轴承损坏）', '管网渗漏或阀门误关', '压力变送器故障（误报）', '水池补水失效'],
  fire:['探测器真实火情', '探测器污染 / 受潮误报', '施工粉尘触发', '回路通讯故障', '主机电源故障'],
  perimeter:['人员翻越 / 入侵', '动物或植被触发', '围栏线路破坏', '设备故障 / 离线', '恶劣天气误报'],
  fence:['未授权人员进入', '授权过期仍进入', '尾随进入', '标签离线', '视频分析误报'],
  access:['凭证 / 权限异常', '通行证过期', '设备通讯故障', '越权尝试', '人员操作不当'],
  property:['设备本体缺陷', '运行工况异常（过负荷 / 环境温度）', '传感器故障', '检修超期', '账实不符'],
  inspection:['设备发热缺陷', '渗漏油', '表计异常', '机器人自身故障', '识别误报'],
  materials:['库存低于安全线', '物资临近有效期', '物资已过期', '账实不符'],
  def:['设备故障', '人为原因', '环境因素', '系统误报']
};
const PLAN_OPTS = ['现场维修处置', '更换部件', '联系厂家维保', '转隐患治理（同时生成隐患）', '启动应急响应（同时生成应急事件）'];
function alarmLive(a){
  if(a.module === 'water'){ const r = waterRoomById(a.sourceId); if(!r) return ''; const out = r.pipes.find(p => p.key === 'out'), hyd = r.pipes.find(p => p.key === 'hyd'); const p2 = r.pumps.find(p => p.fault || p.power !== '正常');
    return wbLive([{ k:'泵出口总管', v: out ? out.val.toFixed(2) + ' MPa' : '—', bad: out && out.val < out.lo, ok: out && out.val >= out.lo, tag:'下限 0.35' }, { k:'消火栓环网', v: hyd ? hyd.val.toFixed(2) + ' MPa' : '—', bad: hyd && hyd.val < hyd.lo, ok: hyd && hyd.val >= hyd.lo }, { k:'故障泵组', v: p2 ? p2.name.replace('消火栓', '') : '无', bad: !!p2, ok: !p2 }, { k:'水池液位', v: r.tanks[0].level.toFixed(2) + ' m', bad: r.tanks[0].level < r.tanks[0].low, ok: r.tanks[0].level >= r.tanks[0].low }]); }
  if(a.module === 'fire'){ const h = fireHostById(a.sourceId); if(!h) return ''; return wbLive([{ k:'主机状态', v: fireHostStatus(h).label, bad: h.fire > 0 || !h.online }, { k:'火警点位', v: h.fire + ' 个', bad: h.fire > 0, ok: !h.fire }, { k:'控制方式', v: h.mode }, { k:'主电 / 备电', v: `${h.mainPower}/${h.backupPower}` }]); }
  return '';
}
function alarmCaps(a, it){
  const site = siteOfAlarm(a); const cam = primaryCamOfAlarm(a); const key = it.key;
  const vid = { key:'vid', label:'实时监控画面', icon:'video', render: () => videoCapHTML(key, site, cam, { time: a.time.length === 16 ? a.time + ':00' : a.time }) };
  const sameSrc = state.alarms.filter(x => x.id !== a.id && (x.sourceId === a.sourceId || x.site === site)).sort((x, y) => y.time.localeCompare(x.time));
  const hist = recs => ({ key:'his', label:'历史与告警记录', icon:'clipboard', render: () => historyCapHTML(sameSrc, recs) });
  const m = a.module;
  if(m === 'water'){ const r = waterRoomById(a.sourceId);
    return [
      { key:'mon', label:'水系统监测详情', icon:'droplet', render: () => waterRoomPanelHTML(r, { embed:true }) },
      vid,
      { key:'dev', label:'设备运行数据', icon:'activity', render: () => waterDeviceDataHTML(r) },
      hist(r ? r.records : [])
    ]; }
  if(m === 'fire'){ const h = fireHostById(a.sourceId); return [{ key:'host', label:'消防主机详情', icon:'flame', render: () => `<div class="xw-capbar"><button class="btn btn-sm btn-primary" data-action="fire-ctrl-go" data-id="${h ? h.id : ''}">${icon('sliders', 13)}打开主机控制台（消音 / 复位 / 联动）</button></div>` + srcBody('fireHost', { id: a.sourceId }) }, vid, hist(state.fireRecords.filter(x => x.hostId === a.sourceId).map(x => ({ time:x.time, type:x.category, text:x.title + '：' + x.detail, by:x.operator })))]; }
  if(m === 'perimeter') return [{ key:'seg', label:'周界段详情', icon:'shield', render: () => srcBody('segment', { id: a.sourceId }) }, vid, hist([])];
  if(m === 'fence') return [{ key:'zone', label:'围栏详情', icon:'scan', render: () => srcBody('zone', { id: a.sourceId }) }, vid, hist([])];
  if(m === 'access'){ const type = a.sourceKind === 'device' ? 'device' : a.sourceKind === 'temp' ? 'temp' : a.sourceKind === 'record' ? 'access' : 'staff'; return [{ key:'src', label: type === 'device' ? '门禁设备详情' : '人员 / 通行详情', icon:'lock', render: () => srcBody(type, { id: a.sourceId }) }, vid, hist([])]; }
  if(m === 'materials') return [{ key:'mat', label:'物资档案', icon:'box', render: () => srcBody('material', { id: a.sourceId }) }, { key:'vid', label:'库房监控画面', icon:'video', render: vid.render }, hist([])];
  if(m === 'property') return [{ key:'eq', label:'设备档案与运行数据', icon:'building', render: () => srcBody('equipment', { id: a.sourceId, tab:'base' }) }, vid, hist([])];
  if(m === 'inspection'){ const type = a.sourceKind === 'robot' ? 'robot' : 'task'; return [{ key:'ins', label: type === 'robot' ? '机器人详情' : '巡检任务与图传', icon:'bot', render: () => srcBody(type, { id: a.sourceId }) }, vid, hist([])]; }
  if(m === 'personnel') return [{ key:'per', label:'人员档案与问题解决流程', icon:'badge', render: () => srcBody('person', { id: a.sourceId }) }, hist([])];
  return [vid, hist([])];
}
wbKind('alarm', {
  label:'报警处置', icon:'bell',
  get: id => alarmById(id),
  todo: () => state.alarms.filter(a => a.status !== 'resolved'),
  isDone: a => a.status === 'resolved',
  steps: alarmSteps, cur: alarmCur,
  item: a => { const pf = a.module === 'personnel' ? (state.personnel.find(x => x.id === a.sourceId) || {}).flow : null; return { title:a.title, biz: a.module === 'personnel' ? '持证处置' : (ALARM_TYPE_META[a.module] || {}).short ? ALARM_TYPE_META[a.module].short + '报警' : '报警处置', level:a.level, scene: a.scene || ALARM_SCENE[a.module] || 'S06', time:a.time, due: a.deadline || (pf && pf.dueDate ? pf.dueDate + ' 18:00' : addMinutes((a.time.length === 16 ? a.time + ':00' : a.time), a.level === 'critical' ? 240 : a.level === 'major' ? 1440 : 4320).slice(0, 16)), region:a.region, site:a.site, location:a.location, src: MODULE_SHORT[a.module] || a.module }; },
  capFor: (a, it) => { const c = alarmCaps(a, it); const cur = alarmCur(a); if(a.module === 'water'){ return cur === 1 ? 'vid' : cur === 2 ? 'dev' : cur >= 5 ? 'mon' : 'mon'; } return c[0] && c[0].key; },
  caps: alarmCaps,
  stageTip: a => alarmCur(a) === 1 ? '结合实时画面与监测数据核实报警真实性' : alarmCur(a) === 5 ? '依据实时监测数据复核处置结果' : '填写本环节业务表单，提交后自动流转至下一环节',
  info: (a, it) => wbInfoGrid([['报警编号', `<span class="num">${esc(a.id)}</span>`], ['报警类型', esc((ALARM_TYPE_META[a.module] || {}).label || a.module) + ' · ' + esc(alarmSubtypeLabel(a.module, a.subtype))], ['发生时间', `<span class="num">${esc(a.time)}</span>`], ['报警状态', alarmStatusBadge(a.status)], ['处置人', esc(a.handler || '—')], ['责任人', esc(a.assignee || '—')], ['报警描述', esc(a.detail), true]]),
  timeline: a => [{ time:a.time, title:'报警触发', by:'监测系统', note:a.detail }].concat(alarmRecords(a).map(r => ({ time:r.time, title:r.title, by:r.by, note:r.note }))),
  labels: () => ({ verify:'核实方式', conclusion:'核实结论', note:'说明', handler:'核实人', cause:'原因分析', impact:'影响评估', plan:'处置方案', risk:'风险等级', assignee:'责任人', team:'维修班组', deadline:'处置时限', parts:'备件需求', measures:'处置措施', restored:'恢复运行', way:'复核方式', review:'复核结论', result:'处置结果', kb:'知识库' }),
  form: (a, it) => {
    const cur = alarmCur(a); const live = alarmLive(a);
    if(a.module === 'personnel'){ const p = state.personnel.find(x => x.id === a.sourceId); const s = FLOW_STEPS[p.flow.step];
      return `${wbBlock('当前环节要求', `<div class="note-box info">${icon('info', 15)}<div><b>${esc(s.title)}</b>：${esc(s.desc)}<br>责任人 ${esc(p.flow.owner)} · 处置期限 ${esc(p.flow.dueDate)}</div></div>`)}
        <div class="form-grid">${xField('办理说明', xText('note', `已完成「${s.title}」：`, { rows:3 }), { full:true, req:true })}${xField('办理人', alarmHandlerSelect('handler', p.flow.owner))}${xField('完成时间', xInput('done', nowStr()))}</div>`; }
    const causes = JUDGE_CAUSES[a.module] || JUDGE_CAUSES.def;
    if(cur === 1) return `${live ? wbBlock('实时数据（调用场景监测能力）', live, '数据随监测刷新') : ''}
      <div class="form-grid">
        ${xField('核实方式', wbChecks('verify', ['视频远程核查', '现场查看', '电话核实', '监测数据核对'], ['视频远程核查', '监测数据核对']), { full:true, req:true })}
        ${xField('核实结论', wbRadio('conclusion', [{ value:'属实', label:'报警属实，需处置' }, { value:'误报', label:'核实为误报，直接关闭' }], '属实'), { full:true, req:true })}
        ${xField('现场情况说明', xText('note', a.module === 'water' ? '现场核实：2# 消火栓备用泵控制柜 B 相无电压，柜内 B 相熔断器熔断；泵出口压力表读数约 0.30 MPa，与系统数据一致。' : '已通过视频与现场核实，报警属实。', { rows:3 }), { full:true, req:true })}
        ${xField('核实人', alarmHandlerSelect('handler', alarmSuggestedHandler(a)), { full:true, req:true })}
      </div>`;
    if(cur === 2) return `${live ? wbBlock('实时数据', live) : ''}
      <div class="form-grid">
        ${xField('原因分析', xSel('cause', causes, causes[0]), { full:true, req:true })}
        ${xField('影响评估', wbRadio('impact', ['影响消防 / 安防功能', '一般影响', '无实质影响'], a.level === 'critical' ? '影响消防 / 安防功能' : '一般影响'), { full:true })}
        ${xField('风险等级', xSel('risk', ['高', '中', '低'], a.level === 'critical' ? '高' : '中'))}
        ${xField('处置方案', xSel('plan', PLAN_OPTS, PLAN_OPTS[0]))}
        ${xField('研判说明', xText('note', a.module === 'water' ? '研判：备用泵控制柜 B 相熔断器熔断导致缺相，主泵正常；主泵故障时备用泵无法投入，影响消防供水可靠性，需立即维修并做启泵试验。' : '研判原因明确，按方案处置。', { rows:3 }), { full:true, req:true })}
      </div>`;
    if(cur === 3) return `<div class="form-grid">
        ${xField(REPAIR_MODS.includes(a.module) ? '维修责任人' : '处置责任人', alarmHandlerSelect('assignee', a.module === 'water' ? '郭文博' : alarmSuggestedHandler(a)), { req:true })}
        ${xField('维修 / 处置班组', xSel('team', ['变电运维班', '变电检修班', '消防维保单位（云南消防维保工程有限公司）', '安保班组', '厂家售后'], a.module === 'water' || a.module === 'fire' ? '消防维保单位（云南消防维保工程有限公司）' : '变电运维班'), { req:true })}
        ${xField('处置时限', xInput('deadline', deadlineIn(a.level === 'critical' ? 2 : 8), { type:'datetime-local' }), { req:true })}
        ${xField('工单编号', xInput('order', 'GD-' + TODAY.replace(/-/g, '') + '-' + String(a.id).slice(-3), { attrs:'readonly' }))}
        ${xField('备件 / 工器具需求', xText('parts', a.module === 'water' ? 'RT18 熔断器 32A × 3、万用表、绝缘工具一套' : '', { rows:2 }), { full:true })}
        ${xField('派单说明', xText('note', '请立即赶赴现场处置，完成后上传维修照片并做功能试验。', { rows:2 }), { full:true })}
      </div>`;
    if(cur === 4) return `${live ? wbBlock('实时数据（维修前后对比）', live) : ''}
      <div class="form-grid">
        ${xField('到场时间', xInput('arrive', nowStr()), { req:true })}
        ${xField('处置人', alarmHandlerSelect('by', a.assignee || '郭文博'), { req:true })}
        ${xField('处置措施', wbChecks('measures', a.module === 'water' ? ['断电挂牌、验电', '更换 B 相熔断器', '紧固控制柜接线端子', '恢复三相供电并核相', '手动启泵试验 60 秒'] : ['现场排查', '故障部件处理 / 更换', '功能测试', '恢复运行'], a.module === 'water' ? ['断电挂牌、验电', '更换 B 相熔断器', '恢复三相供电并核相'] : ['现场排查']), { full:true, req:true })}
        ${xField('是否恢复运行', wbRadio('restored', [{ value:'是', label:'已恢复正常运行' }, { value:'否', label:'未恢复，需继续处置' }], '是'), { full:true })}
        ${xField('维修结果说明', xText('note', a.module === 'water' ? '已更换 B 相熔断器并紧固端子，三相电压恢复 380V；手动启动 2# 备用泵运行 60 秒，出口压力 0.62 MPa，电流正常，已切回自动状态。' : '已完成处置并恢复运行。', { rows:3 }), { full:true, req:true })}
      </div>
      <div class="x-hint">${icon('info', 12)} 须上传维修后现场照片（可在「实时监控画面」抓拍附加）。</div>`;
    if(cur === 5){ const checks = alarmReviewChecks(a);
      return `${wbBlock('复核检查项（实时数据自动比对）', `<div class="xw-chk">${checks.map(c => `<div class="${c.ok ? 'ok' : 'bad'}">${icon(c.ok ? 'check' : 'x', 13)}<span>${esc(c.k)}</span><b class="num">${esc(c.v)}</b></div>`).join('')}</div>`)}
      <div class="form-grid">
        ${xField('复核方式', wbChecks('way', ['远程数据复核', '视频复核', '现场复核'], ['远程数据复核', '视频复核']), { full:true, req:true })}
        ${xField('复核结论', wbRadio('review', [{ value:'通过', label:'复核通过' }, { value:'退回', label:'退回重新处置', tone:'warn' }], checks.every(c => c.ok) ? '通过' : '退回'), { full:true, req:true })}
        ${xField('复核意见', xText('note', checks.every(c => c.ok) ? '复核通过：监测数据已恢复正常，视频复核现场无异常。' : '复核未通过：监测数据仍未恢复，退回重新处置。', { rows:3 }), { full:true, req:true })}
      </div>`; }
    return `<div class="form-grid">
        ${xField('处置结果', xSel('result', ALARM_RESULT_OPTIONS, REPAIR_MODS.includes(a.module) ? '已恢复运行' : '已处置'), { req:true })}
        ${xField('归档人', alarmHandlerSelect('reviewer', '值班员 李明'), { req:true })}
        ${xField('归档说明', xText('note', '处置完成并复核通过，关闭报警并归档；处置过程与证据已同步至报警中心闭环归档。', { rows:3 }), { full:true, req:true })}
        ${xField('知识沉淀', wbChecks('kb', ['纳入典型案例库', '同步更新设备缺陷库'], []), { full:true })}
      </div>`;
  },
  validate: (a, d, it) => {
    if(a.module === 'personnel') return d.note.length < 6 ? '请填写办理说明（不少于 6 个字）。' : '';
    const cur = alarmCur(a); const ev = wbEvidOf(it.key).length;
    if(cur === 1){ if(!d.verify.length) return '请至少选择一种核实方式。'; if(d.note.length < 6) return '请填写现场情况说明。'; if(d.conclusion === '属实' && !ev && ['water', 'fire', 'perimeter', 'fence'].includes(a.module)) return '报警属实时须上传至少 1 张现场照片或视频抓拍作为核实依据。'; }
    if(cur === 2 && d.note.length < 6) return '请填写研判说明。';
    if(cur === 3){ if(!d.assignee) return '请选择责任人。'; if(!d.deadline) return '请设定处置时限。'; }
    if(cur === 4){ if(!d.measures.length) return '请勾选已采取的处置措施。'; if(d.note.length < 6) return '请填写维修结果说明。'; if(!wbEvidOf(it.key).filter(e => e.stage === it.stage).length) return '请上传维修后的现场照片（或在实时监控画面中抓拍附加）。'; }
    if(cur === 5){ if(!d.way.length) return '请选择复核方式。'; if(d.review === '通过' && !alarmReviewChecks(a).every(c => c.ok)) return '复核检查项仍有不合格（实时数据未恢复），不能复核通过，请选择「退回重新处置」。'; }
    if(cur === 6 && d.note.length < 4) return '请填写归档说明。';
    return '';
  },
  submit: (a, d, it) => {
    if(a.module === 'personnel'){ const res = advancePersonFlow(a.sourceId); if(!res) return { error:'流程推进失败。' }; return { note:d.note, fin: res.done ? `${res.person.name} 已完成${res.type}，证书有效期更新至 ${res.expireDate}，关联报警已自动关闭。` : '' }; }
    const cur = alarmCur(a);
    if(cur === 1){
      if(d.conclusion === '误报'){ ackAlarm(a.id, { handler:d.handler, note:d.note }); resolveAlarm(a.id, { result:'误报', reviewer:d.handler, resolveNote:'现场核实为误报：' + d.note }); return { note:'核实为误报，直接关闭归档', fin:'核实为误报，报警已关闭归档。' }; }
      ackAlarm(a.id, { handler:d.handler, note:`【现场核实】${d.verify.join('、')}：${d.note}` });
      if(a.module === 'water'){ const r = waterRoomById(a.sourceId); r.records.unshift({ time: nowStr(), type:'巡检', text:'现场核实：' + d.note, by: d.handler }); }
      return { note:d.note, tip:'报警属实，已转入问题研判：左侧已切换到「设备运行数据」，可结合泵组电流、电源与压力曲线研判原因。' };
    }
    if(cur === 2){
      pushAlarmRecord(a, 'judge', '问题研判', '值班员 李明', `${d.cause}；影响：${d.impact}；风险：${d.risk}；方案：${d.plan}。${d.note}`);
      let tip = '';
      if(/隐患/.test(d.plan)){ const h = { id:'HZ-2026-' + (130 + state.hazards.length), title:'报警转隐患：' + a.title, region:a.region, site:a.site, location:a.location, category: (ALARM_TYPE_META[a.module] || {}).label || '设备设施', level: a.level === 'critical' ? '较大' : '一般', source:'报警转隐患', finder:'李明', foundAt: nowStr(), unit:'属地运维班', owner:'', deadline: TODAY, step:0, desc:a.detail, records:[], photos:[], fromAlarm:a.id }; state.hazards.unshift(h); tip = `已同步生成隐患 ${h.id}，进入隐患治理待办。`; }
      if(/应急/.test(d.plan)){ const ev = { id: genEmEventId(), title:a.title, type: a.module === 'fire' ? 'fire' : a.module === 'perimeter' || a.module === 'fence' ? 'security' : 'device', level:a.level, region:a.region, site:a.site, location:a.location, source:'报警升级：' + a.id, alarmId:a.id, planId:'', status:'pending', time: nowStr(), startedAt:null, closedAt:null, commander:null, summary:'', teams:[], actions:[], logs:[{ time: nowFull(), title:'事件生成', text:'由工作台问题研判升级为应急事件' }] }; state.emergencyEvents.unshift(ev); tip = `已升级生成应急事件 ${ev.id}，进入应急指挥待办。`; }
      return { note:d.note, tip: tip || '研判完成，已转入派单：请指派维修责任人与时限。' };
    }
    if(cur === 3){ dispatchAlarm(a.id, { assignee:d.assignee, deadline:d.deadline.replace('T', ' '), note:`${d.order} · ${d.team}${d.parts ? ' · 备件：' + d.parts : ''}；${d.note}` }); return { note:`派单至 ${d.assignee}（${d.team}）` }; }
    if(cur === 4){
      addAlarmProgress(a.id, { by:d.by, note:`【现场维修】${d.measures.join('、')}。${d.note}${d.restored === '是' ? '（已恢复运行）' : '（未恢复）'}` });
      if(d.restored === '是') alarmApplyRepair(a, d);
      return { note:d.note, tip:'维修已反馈，已转入结果复核：左侧已切换到监测详情，复核检查项会自动比对实时数据。' };
    }
    if(cur === 5){
      if(d.review === '退回'){ pushAlarmRecord(a, 'reject', '复核退回', '值班员 李明', d.note); return { note:'退回重新处置：' + d.note, tip:'已退回「现场维修」环节，请重新处置后再提交复核。' }; }
      pushAlarmRecord(a, 'review', '结果复核', '值班员 李明', `${d.way.join('、')}：${d.note}`); return { note:d.note };
    }
    resolveAlarm(a.id, { result:d.result, reviewer:d.reviewer, resolveNote:d.note });
    if(a.module === 'water'){ const r = waterRoomById(a.sourceId); r.records.unshift({ time: nowStr(), type:'维修', text:`告警 ${a.id} 处置完成并关闭归档（${d.result}）`, by:d.reviewer }); }
    return { note:d.note, fin:`报警已关闭归档（${d.result}），报警中心闭环归档、侧栏角标与总览统计已同步更新。` };
  },
  finText: a => `报警 ${a.id} 已闭环归档（${a.result || '已处置'}），可在报警中心「闭环归档」中查看同一条记录。`
});
function alarmReviewChecks(a){
  if(a.module === 'water'){ const r = waterRoomById(a.sourceId); if(!r) return [];
    const out = r.pipes.find(p => p.key === 'out'), hyd = r.pipes.find(p => p.key === 'hyd');
    const out2 = [];
    if(a.subtype === 'pump' || a.subtype === 'pressure'){ out2.push({ k:'泵出口总管压力 ≥ 0.35 MPa', v: out.val.toFixed(2) + ' MPa', ok: out.val >= out.lo }); out2.push({ k:'消火栓环网压力 ≥ 0.35 MPa', v: hyd.val.toFixed(2) + ' MPa', ok: hyd.val >= hyd.lo }); r.pumps.filter(p => p.type === '消火栓泵').forEach(p => out2.push({ k:`${p.name} 电源`, v: p.power, ok: p.power === '正常' })); }
    if(a.subtype === 'level') out2.push({ k:'消防水池液位 ≥ 下限', v: r.tanks[0].level.toFixed(2) + ' m', ok: r.tanks[0].level >= r.tanks[0].low });
    if(a.subtype === 'jockey') out2.push({ k:'稳压泵启停 ≤ 10 次/小时', v: r.jockeyStarts + ' 次', ok: r.jockeyStarts <= 10 });
    return out2; }
  if(a.module === 'fire'){ const h = fireHostById(a.sourceId); return h ? [{ k:'主机在线', v: h.online ? '在线' : '离线', ok: h.online }, { k:'火警点位清零 / 已复位', v: h.fire + ' 个', ok: true }] : []; }
  return [{ k:'处置反馈已提交', v:'是', ok:true }, { k:'现场照片已上传', v:'是', ok:true }];
}
function alarmApplyRepair(a, d){
  if(a.module === 'water'){ const r = waterRoomById(a.sourceId); if(!r) return;
    if(a.subtype === 'pump' || a.subtype === 'pressure'){ r.pumps.forEach(p => { if(p.power !== '正常' || p.fault){ p.power = '正常'; delete p.fault; p.lastTest = TODAY; } }); waterRecalc(r); }
    if(a.subtype === 'level'){ r.tanks[0].level = 3.72; r.valves.forEach(v => v.state = v.expect); }
    if(a.subtype === 'jockey'){ r.jockeyStarts = 4; }
    r.records.unshift({ time: nowStr(), type:'维修', text:`维修完成：${d.measures.join('、')}`, by: d.by || '郭文博' });
  }
}
function waterDeviceDataHTML(r){
  if(!r) return '';
  const labels = hourLabels(24);
  const curr = r.pumps.filter(p => p.type !== '稳压泵').map((p, i) => ({ name:p.name, color:['#1565e8', '#e5484d', '#12a150', '#6b5ce7'][i], data: Array.from({ length:24 }, (_, k) => k === 23 ? (p.run ? p.current : 0) : (k % 8 === 3 && i === 0 ? 77.4 : 0)) }));
  return `<div class="xw-dev">
    <table class="tbl compact"><thead><tr><th>泵组</th><th>状态</th><th>控制</th><th>电源（A/B/C 相）</th><th>电流</th><th>流量</th><th>电机温度</th><th>累计运行</th><th>上次测试</th></tr></thead><tbody>
      ${r.pumps.map(p => { const s = pumpStatus(p); return `<tr><td><b>${esc(p.name)}</b><div class="cell-sub">${esc(p.type)} · ${p.kw} kW</div></td><td>${badge(s.label, s.tone)}</td><td>${esc(p.mode)}</td><td class="num ${p.power !== '正常' ? 'text-red' : ''}">${p.power === '缺相' ? '380 / <b>0</b> / 380 V' : '380 / 380 / 380 V'}</td><td class="num">${p.run ? p.current + ' A' : '0 A'}</td><td class="num">${p.run ? p.flow + ' L/s' : '—'}</td><td class="num">${p.temp} ℃</td><td class="num">${p.hours} h</td><td class="num">${esc(p.lastTest)}</td></tr>`; }).join('')}
    </tbody></table>
    <div class="xw-dev-c">
      <div><div class="xw-blk-h"><b>泵出口 / 环网压力（24h）</b><span>MPa · 红线为下限</span></div>${xLineChart({ series: r.pipes.slice(0, 2).map((pp, i) => ({ name:pp.name, color:['#1565e8', '#e8982e'][i], data: pp.trend.slice(0, 23).concat([pp.val]) })), labels, lo:0.35, h:200, min:0, unit:' MPa', every:4 })}</div>
      <div><div class="xw-blk-h"><b>泵组运行电流（24h）</b><span>A · 含月度启泵测试</span></div>${xLineChart({ series: curr, labels, h:200, min:0, dec:0, unit:' A', every:4 })}</div>
    </div>
    <div class="xw-blk-h" style="margin-top:6px"><b>稳压泵启停统计</b><span>近 1 小时 ${r.jockeyStarts} 次 · 阈值 10 次</span></div>
    ${miniProgress(Math.min(100, r.jockeyStarts * 10), r.jockeyStarts > 10 ? 'red' : '')}
  </div>`;
}

/* ================= 2. 应急事件 ================= */
const EVENT_STEPS = ['事件接报', '一键启动响应', '联动处置', '结束响应', '复盘归档'];
function eventCur(ev){ if(ev.status === 'pending') return 1; if(ev.status === 'responding') return ev.wbProg ? 3 : 2; return ev.wbArchived ? 5 : 4; }
wbKind('event', {
  label:'应急事件', icon:'siren',
  get: id => emEventById(id),
  todo: () => state.emergencyEvents.filter(e => e.status !== 'closed' || (e.wbTouched && !e.wbArchived)),
  isDone: e => e.status === 'closed' && !!e.wbArchived,
  steps: () => EVENT_STEPS, cur: eventCur,
  item: e => ({ title:e.title, biz:'应急事件', level:e.level || 'critical', scene:'S08', time:e.time, due: addMinutes((String(e.time).length === 16 ? e.time + ':00' : e.time), 120).slice(0, 16), region:e.region, site:e.site, location:e.location, src: e.source || '应急指挥' }),
  caps: (e, it) => [
    { key:'ev', label:'事件详情与联动', icon:'siren', render: () => srcBody('emergencyEvent', { id:e.id }) },
    { key:'vid', label:'现场实时画面', icon:'video', render: () => videoCapHTML(it.key, e.site, e.site === '500kV 祥云变电站' ? 'VC-XY-CBL' : '', { time: String(e.time).length === 16 ? e.time + ':00' : e.time }) },
    { key:'host', label:'消防主机', icon:'flame', render: () => { const h = emHostForEvent(e); return h ? `<div class="xw-capbar"><button class="btn btn-sm btn-primary" data-action="fire-ctrl-go" data-id="${h.id}">${icon('sliders', 13)}主机控制台</button></div>` + srcBody('fireHost', { id:h.id }) : '<div class="empty-note">无关联消防主机</div>'; } },
    { key:'team', label:'应急队伍与力量', icon:'users', render: () => `<div class="xw-teams">${state.emergencyTeams.slice(0, 8).map(t => `<div class="xw-team"><b>${esc(t.name)}</b><span>${esc(t.site || '')} · 队长 ${esc(t.leader || '')} · ${t.members || ''} 人 · 在岗 ${t.onDuty || ''}</span>${badge(t.status || '待命', TEAM_STATUS_TONE[t.status] || 'b-green')}</div>`).join('')}</div>` }
  ],
  capFor: () => 'ev',
  info: e => wbInfoGrid([['事件编号', `<span class="num">${esc(e.id)}</span>`], ['事件状态', badge(emEventStatusMeta(e.status).label, emEventStatusMeta(e.status).tone)], ['事发时间', `<span class="num">${esc(e.time)}</span>`], ['执行预案', esc((emPlanById(e.planId) || {}).name || '—')], ['指挥长', esc(e.commander || '—')], ['事件来源', esc(e.source || '—')]]),
  timeline: e => (e.logs || []).map(l => ({ time:l.time, title:l.title, by:'', note:l.text })),
  labels: () => ({ plan:'联动预案', note:'说明', teams:'出动队伍', units:'协同单位', summary:'响应总结', review:'复盘结论', improve:'改进措施' }),
  form: e => {
    const cur = eventCur(e);
    if(cur === 1){ const plans = state.emergencyPlans.filter(p => p.enabled); const def = emDefaultPlanId(e);
      return `<div class="form-grid">${xField('联动预案', xSel('plan', plans.map(p => ({ value:p.id, label:`${p.code} · ${p.name}` })), def), { full:true, req:true })}
        ${xField('响应级别', wbRadio('lv', ['Ⅰ级', 'Ⅱ级', 'Ⅲ级'], e.level === 'critical' ? 'Ⅱ级' : 'Ⅲ级'), { full:true })}
        ${xField('指挥说明', xText('note', '值班长一键启动应急响应，按预案自动执行联动并通知应急队伍。', { rows:3 }), { full:true, req:true })}</div>`; }
    if(cur === 2) return `<div class="form-grid">${xField('出动队伍', wbChecks('teams', state.emergencyTeams.slice(0, 6).map(t => t.name), state.emergencyTeams.slice(0, 2).map(t => t.name)), { full:true, req:true })}
        ${xField('协同单位', wbChecks('units', ['属地消防救援站', '属地公安', '120 急救', '供电公司调度'], ['属地消防救援站']), { full:true })}
        ${xField('现场处置进展', xText('note', '微型消防站已到场，确认电缆夹层感烟探测器报警为局部过热冒烟，已切断相关回路并使用干粉灭火器处置，无明火，人员无伤亡。', { rows:4 }), { full:true, req:true })}</div>`;
    if(cur === 3) return `<div class="form-grid">${xField('响应总结', xText('summary', '现场处置完毕，隐患已消除，联动设备已复位，应急响应结束转入常态管理。', { rows:4 }), { full:true, req:true })}</div>`;
    return `<div class="form-grid">${xField('复盘结论', xText('review', '响应及时，联动预案执行完整；电缆夹层存在局部过热隐患，需纳入隐患治理。', { rows:3 }), { full:true, req:true })}${xField('改进措施', xText('improve', '1. 电缆夹层增设测温光纤；2. 修订联动预案通知时限。', { rows:3 }), { full:true })}</div>`;
  },
  validate: (e, d) => { const cur = eventCur(e); if(cur === 1 && !d.plan) return '请选择联动预案。'; if(cur === 2 && !d.teams.length) return '请选择出动队伍。'; if(cur === 2 && d.note.length < 6) return '请填写现场处置进展。'; if(cur === 3 && d.summary.length < 6) return '请填写响应总结。'; if(cur === 4 && d.review.length < 6) return '请填写复盘结论。'; return ''; },
  submit: (e, d) => {
    const cur = eventCur(e); e.wbTouched = true;
    if(cur === 1){ const r = launchEmergencyResponse(e.id, d.plan, d.note); if(!r || r.ok === false) return { error: (r && r.msg) || '启动失败' }; return { note:d.note, tip:'应急响应已启动，预案联动动作已自动执行，请组织联动处置。' }; }
    if(cur === 2){ e.wbProg = true; (d.teams || []).forEach(n => { const t = state.emergencyTeams.find(x => x.name === n); if(t) t.status = '出动'; }); e.logs.push({ time: nowFull(), title:'联动处置', text:`出动 ${d.teams.join('、')}${d.units.length ? '；通知 ' + d.units.join('、') : ''}。${d.note}` }); return { note:d.note }; }
    if(cur === 3){ const r = endEmergencyResponse(e.id, d.summary); if(!r || r.ok === false) return { error:(r && r.msg) || '结束失败' }; state.emergencyTeams.forEach(t => { if(t.status === '出动') t.status = '归队'; }); return { note:d.summary }; }
    e.wbArchived = true; e.logs.push({ time: nowFull(), title:'复盘归档', text: d.review + (d.improve ? '；改进：' + d.improve : '') }); return { note:d.review, fin:'应急事件已复盘归档，事件时间线与应急指挥中心同步。' };
  }
});

/* ================= 3. 隐患治理 ================= */
wbKind('hazard', {
  label:'隐患治理', icon:'alert',
  get: id => hazardById(id),
  todo: () => state.hazards.filter(h => h.step < 5),
  isDone: h => h.step >= 5,
  steps: () => HAZARD_STEPS, cur: h => h.step,
  item: h => ({ title:h.title, biz: h.supervise ? '督办' : '隐患治理', level: h.level === '重大' ? 'critical' : h.level === '较大' ? 'major' : 'minor', scene: h.supervise ? 'S09' : 'S06', time:h.foundAt, due:h.deadline + ' 18:00', region:h.region, site:h.site, location:h.location, src:h.source }),
  caps: (h, it) => [
    { key:'arc', label:'隐患档案', icon:'file', render: () => hazardArchiveHTML(h) },
    { key:'vid', label:'现场实时画面', icon:'video', render: () => videoCapHTML(it.key, h.site, '', { time: h.foundAt + ':00' }) },
    { key:'his', label:'关联告警与历史', icon:'clipboard', render: () => historyCapHTML(state.alarms.filter(a => a.site === h.site).sort((x, y) => y.time.localeCompare(x.time)), h.records.map(r => ({ time:r.time, title:r.title, by:r.by, note:r.note }))) }
  ],
  info: h => wbInfoGrid([['隐患编号', `<span class="num">${esc(h.id)}</span>`], ['隐患等级', badge(h.level, h.level === '一般' ? 'b-blue' : 'b-amber')], ['隐患类别', esc(h.category)], ['发现来源', esc(h.source)], ['整改单位', esc(h.unit)], ['整改期限', `<span class="num">${esc(h.deadline)}</span>`]]),
  timeline: h => h.records.map(r => ({ time:r.time, title:r.title, by:r.by, note:r.note })),
  labels: () => ({ level:'隐患等级', category:'隐患类别', unit:'整改单位', owner:'整改责任人', deadline:'整改期限', note:'说明', req:'整改要求', measures:'整改措施', cost:'整改费用', accept:'验收结论' }),
  form: h => {
    const s = h.step;
    if(s === 0) return `<div class="form-grid">${xField('隐患等级', wbRadio('level', ['重大', '较大', '一般'], h.level), { full:true, req:true })}${xField('隐患类别', xSel('category', ['消防设施', '消防管理', '消防通道', '电气安全', '安防监测', '作业安全'], h.category))}${xField('整改单位', xInput('unit', h.unit))}${xField('整改责任人', xInput('owner', h.owner || '李强'))}${xField('整改期限', xInput('deadline', h.deadline, { type:'date' }))}${xField('评估说明', xText('note', '按隐患分级标准评估定级，列入整改计划。'), { full:true, req:true })}</div>`;
    if(s === 1) return `<div class="form-grid">${xField('整改责任人', xInput('owner', h.owner || '王林'), { req:true })}${xField('整改期限', xInput('deadline', h.deadline, { type:'date' }), { req:true })}${xField('整改要求', xText('req', h.supervise ? '1. 补齐消防控制室值班记录并落实双人值班；2. 更换过期灭火器 6 具；3. 整改完成后上传照片并申请验收。' : '按规范完成整改，上传整改前后照片。', { rows:3 }), { full:true, req:true })}${xField('督办', wbChecks('sup', ['列入督办清单', '短信提醒责任人'], h.supervise ? ['列入督办清单', '短信提醒责任人'] : []), { full:true })}</div>`;
    if(s === 2) return `<div class="form-grid">${xField('整改措施', xText('measures', h.supervise ? '已补录值班记录并调整排班为双人值班；已更换 4kg 干粉灭火器 6 具（新批次有效期至 2031-11）。' : '已完成整改。', { rows:4 }), { full:true, req:true })}${xField('完成时间', xInput('done', nowStr()))}${xField('整改费用（元）', xInput('cost', '1680'))}${xField('说明', xText('note', '整改完成，申请验收。', { rows:2 }), { full:true })}</div><div class="x-hint">${icon('info', 12)} 须上传整改后照片。</div>`;
    if(s === 3) return `${wbBlock('整改情况', `<div class="note-box info">${icon('info', 15)}<div>${esc((h.records.filter(r => r.step === 2).slice(-1)[0] || {}).note || '—')}</div></div>`)}<div class="form-grid">${xField('验收结论', wbRadio('accept', [{ value:'通过', label:'验收通过' }, { value:'退回', label:'退回重新整改', tone:'warn' }], '通过'), { full:true, req:true })}${xField('验收意见', xText('note', '现场复核整改到位，符合规范要求，同意验收。', { rows:3 }), { full:true, req:true })}</div>`;
    return `<div class="form-grid">${xField('销号说明', xText('note', '隐患整改闭环，销号归档。', { rows:3 }), { full:true, req:true })}</div>`;
  },
  validate: (h, d, it) => { if(d.note !== undefined && d.note.length < 4 && h.step !== 2) return '请填写说明。'; if(h.step === 2){ if(d.measures.length < 6) return '请填写整改措施。'; if(!wbEvidOf(it.key).length) return '请上传整改后照片。'; } return ''; },
  submit: h => null,
  _submit: (h, d) => {
    const s = h.step; const by = '李明';
    if(s === 0){ Object.assign(h, { level:d.level, category:d.category, unit:d.unit, owner:d.owner, deadline:d.deadline }); }
    if(s === 1){ Object.assign(h, { owner:d.owner, deadline:d.deadline }); if(d.sup.includes('列入督办清单')) h.supervise = true; }
    if(s === 3 && d.accept === '退回'){ h.records.push({ time: nowStr(), step:3, title:'整改验收（退回）', by, note:d.note }); h.step = 2; return { note:'退回：' + d.note, tip:'已退回「整改实施」，请重新整改后提交。' }; }
    h.records.push({ time: nowStr(), step:s, title: HAZARD_STEPS[s], by, note: d.note || d.req || d.measures || '' });
    h.step = s + 1; if(h.step >= 5) h.closedAt = nowStr();
    return { note: d.note || d.req || d.measures, fin:'隐患已销号归档，隐患台账与监管考核统计同步更新。' };
  }
});
WB_KINDS.hazard.submit = WB_KINDS.hazard._submit;
function hazardArchiveHTML(h){
  return `<div class="xw-arc">${wbInfoGrid([['隐患名称', esc(h.title), true], ['站点 / 位置', esc(h.site + ' · ' + h.location), true], ['发现人', esc(h.finder)], ['发现时间', `<span class="num">${esc(h.foundAt)}</span>`], ['整改责任人', esc(h.owner || '—')], ['当前环节', esc(HAZARD_STEPS[Math.min(h.step, 4)])], ['隐患描述', esc(h.desc), true]])}
    ${h.fromAlarm ? `<div class="note-box info" style="margin-top:10px">${icon('bell', 15)}<div>由报警 <a class="link-btn" data-action="open-alarm" data-id="${h.fromAlarm}">${esc(h.fromAlarm)}</a> 研判转入</div></div>` : ''}</div>`;
}

/* ================= 4. 特殊作业许可 ================= */
function gasOk(d){ const o2 = parseFloat(d.o2), lel = parseFloat(d.lel), co = parseFloat(d.co), h2s = parseFloat(d.h2s); return { o2: o2 >= 19.5 && o2 <= 23.5, lel: lel >= 0 && lel < 10, co: co >= 0 && co <= 24, h2s: h2s >= 0 && h2s <= 6.6 }; }
wbKind('work', {
  label:'作业许可', icon:'flame',
  get: id => workById(id),
  todo: () => state.works.filter(w => w.step >= 1 && w.step < 6),
  isDone: w => w.step >= 6,
  steps: () => WORK_STEPS, cur: w => w.step,
  item: w => ({ title:w.title, biz:w.type, level: w.type === '一级动火' || w.type === '受限空间' ? 'major' : 'minor', scene:'S05', time: (w.records[0] || {}).time || w.planStart, due:w.planStart, region:w.region, site:w.site, location:w.location, src:`${w.company} · 申请人 ${w.applicant}` }),
  caps: (w, it) => [
    { key:'vid', label:'作业现场监控', icon:'video', render: () => videoCapHTML(it.key, w.site, w.camId || '', {}) },
    { key:'pp', label:'作业人员与准入', icon:'users', render: () => workPeopleHTML(w) },
    { key:'his', label:'作业票与历史', icon:'clipboard', render: () => historyCapHTML(state.alarms.filter(a => a.site === w.site && /动火|电缆夹层|作业/.test(a.title + a.location)), w.records.map(r => ({ time:r.time, title:r.title, by:r.by, note:r.note }))) }
  ],
  capFor: w => w.step === 3 ? 'vid' : w.step === 1 ? 'pp' : 'vid',
  info: w => wbInfoGrid([['作业票号', `<span class="num">${esc(w.id)}</span>`], ['作业类型', badge(w.type, 'b-red')], ['作业单位', esc(w.company)], ['作业人数', w.people + ' 人'], ['计划时段', `<span class="num">${esc(w.planStart.slice(5))} ~ ${esc(w.planEnd.slice(11))}</span>`, true], ['作业内容', esc(w.content), true]]),
  timeline: w => w.records.map(r => ({ time:r.time, title:r.title, by:r.by, note:r.note })),
  labels: () => ({ measures:'安全措施', o2:'氧气 %', lel:'可燃气 %LEL', co:'CO ppm', h2s:'H2S ppm', checker:'核查人', approve:'审批结论', cond:'审批条件', guardian:'监护人', start:'实际开工', patrol:'监护记录', video:'视频监护', clean:'完工检查', note:'说明' }),
  form: w => {
    const s = w.step;
    if(s === 1) return `${wbBlock('安全措施逐项核查', wbChecks('measures', w.measures, [], 'col'), '须全部落实')}
      ${wbBlock('动火前气体检测', `<div class="xw-gas">${[['o2', '氧气 O₂', '%', '19.5~23.5', '20.9'], ['lel', '可燃气体', '%LEL', '< 10', '0'], ['co', '一氧化碳 CO', 'ppm', '≤ 24', '0'], ['h2s', '硫化氢 H₂S', 'ppm', '≤ 6.6', '0']].map(([k, l, u, r, v]) => `<label><span>${l}<em>${r} ${u}</em></span><input class="input" name="${k}" value="${v}"></label>`).join('')}</div>`)}
      <div class="form-grid">${xField('核查人', alarmHandlerSelect('checker', '郭文博'), { req:true })}${xField('核查说明', xText('note', '现场措施逐项落实，气体检测合格，同意提交审批。', { rows:2 }), { full:true, req:true })}</div>`;
    if(s === 2) return `<div class="form-grid">${xField('审批结论', wbRadio('approve', [{ value:'同意', label:'同意作业' }, { value:'退回', label:'退回补充措施', tone:'warn' }], '同意'), { full:true, req:true })}${xField('有效时段', xInput('valid', `${w.planStart} ~ ${w.planEnd.slice(11)}`))}${xField('审批人', xInput('approver', '孙晓梅（安全监察部）', { attrs:'readonly' }))}${xField('审批条件', xText('cond', w.type === '一级动火' ? '作业期间电缆夹层感烟探测器临时屏蔽，消控室专人值守；作业结束立即恢复。' : '按措施执行。', { rows:2 }), { full:true })}${xField('审批意见', xText('note', '措施完备，同意作业。', { rows:2 }), { full:true, req:true })}</div>`;
    if(s === 3) return `<div class="form-grid">${xField('监护人', alarmHandlerSelect('guardian', w.guardian || '郭文博'), { req:true })}${xField('实际开工', xInput('start', nowStr()), { req:true })}${xField('视频监护', wbChecks('video', ['已通过作业现场监控核查作业过程', '已核对作业人员与准入名单一致'], ['已通过作业现场监控核查作业过程']), { full:true, req:true })}${xField('监护记录', xText('patrol', '作业过程规范，灭火器材到位，无异常。', { rows:3 }), { full:true, req:true })}${xField('异常情况', wbRadio('abn', ['无异常', '有异常已处置'], '无异常'), { full:true })}</div>`;
    if(s === 4) return `<div class="form-grid">${xField('完工检查', wbChecks('clean', ['作业现场清理完毕', '余火 / 火种检查无残留', '留守观察 30 分钟无异常', w.type === '一级动火' ? '已恢复感烟探测器屏蔽' : '已恢复现场安全设施'], [], 'col'), { full:true, req:true })}${xField('验收结论', wbRadio('accept', ['验收合格', '不合格'], '验收合格'), { full:true })}${xField('验收说明', xText('note', '作业完工，现场清理完毕，留守观察无异常，验收合格。', { rows:2 }), { full:true, req:true })}</div><div class="x-hint">${icon('info', 12)} 须上传完工现场照片。</div>`;
    return `<div class="form-grid">${xField('归档说明', xText('note', '作业许可全流程完成，作业票归档。', { rows:3 }), { full:true, req:true })}</div>`;
  },
  validate: (w, d, it) => {
    const s = w.step;
    if(s === 1){ if(d.measures.length < w.measures.length) return `安全措施须全部落实（已勾选 ${d.measures.length} / ${w.measures.length} 项）。`; const g = gasOk(d); const bad = Object.keys(g).filter(k => !g[k]); if(bad.length) return `气体检测不合格：${bad.map(k => ({ o2:'氧气', lel:'可燃气体', co:'CO', h2s:'H2S' })[k]).join('、')} 超出允许范围，禁止动火。`; if(!wbEvidOf(it.key).length) return '请上传措施落实现场照片。'; }
    if(s === 3 && !d.video.length) return '请确认已进行视频监护。';
    if(s === 4){ if(d.clean.length < 4) return '完工检查项须全部确认。'; if(!wbEvidOf(it.key).filter(e => e.stage === '完工验收').length) return '请上传完工现场照片。'; }
    if(d.note !== undefined && d.note.length < 4) return '请填写说明。';
    return '';
  },
  submit: (w, d) => {
    const s = w.step; const by = s === 2 ? '孙晓梅' : '李明';
    if(s === 1) w.gas = { o2:d.o2, lel:d.lel, co:d.co, h2s:d.h2s };
    if(s === 2 && d.approve === '退回'){ w.records.push({ time: nowStr(), step:2, title:'作业审批（退回）', by, note:d.note }); w.step = 1; return { note:'退回：' + d.note, tip:'已退回「安全措施核查」。' }; }
    if(s === 2) w.approvedBy = '孙晓梅';
    if(s === 3) w.guardian = d.guardian;
    w.records.push({ time: nowStr(), step:s, title: WORK_STEPS[s], by, note: d.note || d.patrol || '' });
    w.step = s + 1; if(w.step >= 6) w.closedAt = nowStr();
    return { note: d.note || d.patrol, fin:'作业许可已归档，作业票与监护记录可在特殊作业台账查询。' };
  }
});
function workPeopleHTML(w){
  const tp = w.id === 'WP-20261222-036' ? state.tempStaff.find(t => t.id === 'TP-07') : null;
  const crew = w.crew || [];
  const g = w.guardian ? state.personnel.find(p => p.name === w.guardian) : state.personnel.find(p => p.id === 'PER-014');
  return `<div class="xw-pp">${tp ? `<div class="note-box ${tp.review === 'pending' ? 'warn' : 'success'}">${icon('users', 15)}<div>外协准入报备 <b>${esc(tp.name)} 等 ${tp.members || 1} 人</b>（${esc(tp.company)}）：${tp.review === 'pending' ? '准入审核中，审核通过前不得进场作业' : '准入已审核通过，门禁授权已下发'} ${tp.review === 'pending' ? `<a class="link-btn" data-action="wb-open" data-key="access:${tp.id}">去办理准入审核</a>` : ''}</div></div>` : ''}
    <div class="xw-blk-h"><b>作业人员</b><span>${esc(w.company)} · ${crew.length || w.people} 人</span></div>
    <table class="tbl compact"><thead><tr><th>姓名</th><th>作业角色</th><th>特种作业 / 培训证书</th><th>有效期至</th><th>状态</th></tr></thead><tbody>${crew.map(c => { const ok = c[3] > TODAY; return `<tr><td><b>${esc(c[0])}</b></td><td>${esc(c[1])}</td><td>${esc(c[2])}</td><td class="num">${esc(c[3])}</td><td>${badge(ok ? '有效' : '超期', ok ? 'b-green' : 'b-red')}</td></tr>`; }).join('') || `<tr><td colspan="5"><div class="empty-note">申请单未附人员名单</div></td></tr>`}</tbody></table>
    ${g ? `<div class="xw-blk-h" style="margin-top:6px"><b>站内监护人</b><span>须持有效消防证</span></div><div class="xw-kv"><span>监护人</span><b>${esc(g.name)} · ${esc(g.job)}</b><span>证书</span><b>${esc(g.certName || '—')} ${badge(certInfo(g).label, certInfo(g).tone)}</b></div>` : ''}
  </div>`;
}

/* ================= 5. 物资临期更换 ================= */
wbKind('matx', {
  label:'物资更换', icon:'box',
  get: id => matxById(id),
  todo: () => state.matx.filter(x => x.step < 4),
  isDone: x => x.step >= 4,
  steps: () => MATX_STEPS, cur: x => x.step,
  item: x => { const m = state.materials.find(y => y.id === x.materialId) || {}; return { title: `${x.title}：${m.name || ''}`, biz:'物资更换', level:'minor', scene:'S04', time: TODAY + ' 08:30', due: m.expiryDate ? m.expiryDate + ' 17:00' : '', region:x.region, site:x.site, location:'综合仓库 · ' + (m.location || ''), src:'物资临期规则' }; },
  caps: (x, it) => [
    { key:'mat', label:'物资档案与出入库', icon:'box', render: () => srcBody('material', { id:x.materialId }) },
    { key:'vid', label:'库房监控画面', icon:'video', render: () => videoCapHTML(it.key, x.site, 'VC-XY-WH', {}) }
  ],
  info: x => { const m = state.materials.find(y => y.id === x.materialId) || {}; return wbInfoGrid([['物资', esc(m.name || '—'), true], ['当前库存', `${m.stock} ${esc(m.unit || '')}`], ['有效期至', `<span class="num">${esc(m.expiryDate || '—')}</span>`], ['库位', esc(m.location || '—')], ['状态', materialFlags(m).map(f => badge(f.label, f.tone)).join(' ')]]); },
  timeline: x => x.records,
  labels: () => ({ qty:'更换数量', exp:'新批次有效期', supplier:'供应商', note:'说明', accept:'验收结论' }),
  form: x => { const m = state.materials.find(y => y.id === x.materialId) || {};
    if(x.step === 0) return `<div class="form-grid">${xField('更换数量', xInput('qty', String(Math.min(m.stock || 0, x.qty) || x.qty), { type:'number' }), { req:true })}${xField('新批次有效期', xInput('exp', '2029-12-31', { type:'date' }), { req:true })}${xField('供应商', xInput('supplier', m.supplier || ''))}${xField('申请说明', xText('note', x.reason, { rows:2 }), { full:true, req:true })}</div>`;
    if(x.step === 1) return `<div class="note-box info">${icon('info', 15)}<div>提交后将在物资台账写入「出库（临期物资）」与「入库（新批次）」两条记录，并更新有效期。</div></div><div class="form-grid">${xField('出库数量', xInput('qty', String(x.qtyOk || x.qty), { type:'number' }), { req:true })}${xField('经办人', xInput('by', m.keeper || '何丽'))}${xField('说明', xText('note', '临期物资已出库报废处理，新批次已上架。', { rows:2 }), { full:true, req:true })}</div>`;
    if(x.step === 2) return `<div class="form-grid">${xField('验收结论', wbRadio('accept', [{ value:'通过', label:'验收通过' }, { value:'退回', label:'退回', tone:'warn' }], '通过'), { full:true })}${xField('验收意见', xText('note', '新批次外观、合格证与有效期核验无误。', { rows:2 }), { full:true, req:true })}</div>`;
    return `<div class="form-grid">${xField('归档说明', xText('note', '物资更换完成归档。', { rows:2 }), { full:true, req:true })}</div>`; },
  validate: (x, d) => { if((x.step === 0 || x.step === 1) && !(+d.qty > 0)) return '请填写有效数量。'; if(d.note.length < 4) return '请填写说明。'; return ''; },
  submit: (x, d) => {
    const m = state.materials.find(y => y.id === x.materialId);
    if(x.step === 0){ x.qtyOk = +d.qty; x.newExp = d.exp; }
    if(x.step === 1 && m){ const q = +d.qty; m.logs = m.logs || []; m.logs.unshift({ time: nowStr(), type:'出库', qty:q, note:'临期物资更换出库（' + x.id + '）', by: d.by || '何丽', after: m.stock - q }); m.logs.unshift({ time: nowStr(), type:'入库', qty:q, note:'新批次入库，有效期至 ' + (x.newExp || '2029-12-31'), by: d.by || '何丽', after: m.stock }); m.expiryDate = x.newExp || '2029-12-31'; m.lastCheck = TODAY; }
    if(x.step === 2 && d.accept === '退回'){ x.records.push({ time: nowStr(), title:'验收（退回）', by:'李明', note:d.note }); x.step = 1; return { note:d.note }; }
    x.records.push({ time: nowStr(), title: MATX_STEPS[x.step], by:'李明', note:d.note });
    x.step++;
    return { note:d.note, fin:'物资已完成更换，物资台账有效期与库存记录已更新，临期提醒自动解除。' };
  }
});

/* ================= 6. 智能巡检任务规划 ================= */
wbKind('insp', {
  label:'巡检规划', icon:'bot',
  get: id => inspPlanById(id),
  todo: () => state.inspPlans.filter(x => x.step < 4),
  isDone: x => x.step >= 4,
  steps: () => PLAN_STEPS, cur: x => x.step,
  item: x => ({ title:x.title, biz:'巡检规划', level:'minor', scene:'S05', time: TODAY + ' 10:00', due: x.date + ' 08:00', region:x.region, site:x.site, location:x.area, src:'巡检计划' }),
  caps: (x, it) => [
    { key:'rb', label:'机器人档案', icon:'bot', render: () => srcBody('robot', { id:x.robotId }) },
    { key:'vid', label:'巡检区域监控', icon:'video', render: () => videoCapHTML(it.key, x.site, 'VC-XY-YARD', {}) },
    { key:'his', label:'历史巡检任务', icon:'clipboard', render: () => `<table class="tbl compact"><thead><tr><th>任务</th><th>机器人</th><th>时段</th><th>点位</th><th>异常</th><th>状态</th></tr></thead><tbody>${state.tasks.slice(0, 10).map(t => `<tr class="clickable" data-action="open-task" data-id="${t.id}"><td><b>${esc(t.name)}</b><div class="cell-sub">${esc(t.id)}</div></td><td>${esc((robotById(t.robotId) || {}).name || '—')}</td><td class="num">${esc(t.planStart)}-${esc(t.planEnd)}</td><td class="num">${t.pointsDone}/${t.pointsTotal}</td><td class="num">${t.anomalies}</td><td>${badge(t.status, t.status === '已完成' ? 'b-green' : t.status === '执行中' ? 'b-blue' : 'b-gray')}</td></tr>`).join('')}</tbody></table>` }
  ],
  info: x => wbInfoGrid([['规划编号', `<span class="num">${esc(x.id)}</span>`], ['巡检日期', `<span class="num">${esc(x.date)}</span>`], ['执行机器人', esc((robotById(x.robotId) || {}).name || '—')], ['巡检点位', x.points + ' 个'], ['巡检区域', esc(x.area), true]]),
  timeline: x => x.records,
  labels: () => ({ robot:'执行机器人', date:'巡检日期', start:'开始', end:'结束', area:'巡检区域', points:'点位数', items:'巡检项目', note:'说明', approve:'审核结论' }),
  form: x => {
    if(x.step === 0) return `<div class="form-grid">${xField('执行机器人', xSel('robot', state.robots.map(r => ({ value:r.id, label:`${r.name}（${r.typeLabel || ROBOT_TYPE_LABEL[r.type]} · ${r.status} · 电量 ${r.battery}%）` })), x.robotId), { full:true, req:true })}${xField('巡检日期', xInput('date', x.date, { type:'date' }), { req:true })}${xField('点位数', xInput('points', String(x.points), { type:'number' }))}${xField('开始时间', xInput('start', x.start, { type:'time' }))}${xField('结束时间', xInput('end', x.end, { type:'time' }))}${xField('巡检区域', xInput('area', x.area), { full:true, req:true })}${xField('巡检项目', wbChecks('items', ['红外测温', '表计读数', '渗漏油识别', '异物识别', '局放检测', '门窗状态'], x.items), { full:true, req:true })}${xField('规划说明', xText('note', '明日全站例行巡检，避开 10:30 后检修作业时段。', { rows:2 }), { full:true, req:true })}</div>`;
    if(x.step === 1) return `<div class="form-grid">${xField('审核结论', wbRadio('approve', [{ value:'通过', label:'审核通过' }, { value:'退回', label:'退回修改', tone:'warn' }], '通过'), { full:true })}${xField('审核意见', xText('note', '巡检路线与时段合理，同意下发。', { rows:2 }), { full:true, req:true })}</div>`;
    if(x.step === 2) return `<div class="note-box info">${icon('info', 15)}<div>提交后将在「巡检任务台账」生成一条待执行任务，机器人按计划时段自动执行。</div></div><div class="form-grid">${xField('下发说明', xText('note', '任务已下发至机器人调度系统。', { rows:2 }), { full:true, req:true })}</div>`;
    return `<div class="form-grid">${xField('归档说明', xText('note', '规划已下发执行，归档。', { rows:2 }), { full:true, req:true })}</div>`;
  },
  validate: (x, d) => { if(x.step === 0 && !d.items.length) return '请至少选择一个巡检项目。'; if(d.note.length < 4) return '请填写说明。'; return ''; },
  submit: (x, d) => {
    if(x.step === 0) Object.assign(x, { robotId:d.robot, date:d.date, start:d.start, end:d.end, area:d.area, points:+d.points || x.points, items:d.items });
    if(x.step === 1 && d.approve === '退回'){ x.records.push({ time: nowStr(), title:'规划审核（退回）', by:'刘思远', note:d.note }); x.step = 0; return { note:d.note }; }
    if(x.step === 2){ const tid = 'XJ-' + x.date.replace(/-/g, '') + '-' + String(state.tasks.length + 1).padStart(2, '0'); state.tasks.unshift({ id:tid, name:x.title.replace(/（.*）/, '') + '（' + x.date.slice(5) + '）', type:'例行巡检', robotId:x.robotId, area:x.area, planStart:x.start, planEnd:x.end, pointsTotal:x.points, pointsDone:0, anomalies:0, status:'待执行', region:x.region, site:x.site }); x.taskId = tid; }
    x.records.push({ time: nowStr(), title: PLAN_STEPS[x.step], by:'李明', note:d.note });
    x.step++;
    return { note:d.note, tip: x.step === 3 ? `已在巡检任务台账生成任务 ${x.taskId}。` : '', fin:`巡检任务 ${x.taskId || ''} 已下发并归档，可在「巡检任务」中跟踪执行。` };
  }
});

/* ================= 7. 值班值守排班方案（WB-011） ================= */
function dutyTreeHTML(sel, name='unit'){
  const walk = (nodes, depth) => nodes.map(n => `<div class="xd-node d${depth}">
      ${n.kind === '值守单元' ? `<label class="xd-leaf ${n.id === sel ? 'on' : ''}"><input type="radio" name="${name}" value="${n.id}" ${n.id === sel ? 'checked' : ''}><span class="xd-ic">${icon('shieldCheck', 13)}</span><b>${esc(n.name)}</b><em>${n.teams.length} 个班组 · ${n.people.length} 人</em></label>` : `<div class="xd-h"><span class="xd-ic">${icon(n.kind === '公司' ? 'layers' : n.kind === '单位' ? 'building' : 'mapPin', 13)}</span><b>${esc(n.name)}</b><em>${esc(n.kind)}</em></div>`}
      ${n.children ? walk(n.children, depth + 1) : ''}
      ${n.kind === '值守单元' && n.id === sel ? `<div class="xd-teams">${n.teams.map(t => `<span>${icon('users', 11)}${esc(t)}</span>`).join('')}</div>` : ''}
    </div>`).join('');
  return `<div class="xd-tree">${walk(DUTY_TREE, 0)}</div>`;
}
function shiftPlanBriefHTML(sp){
  const plan = sp.plan; if(!plan) return '';
  const unit = dutyNode(sp.unitId); const post = unit ? unit.node.post : 'POST-05';
  const rows = plan.rows.filter(r => r.postId === post);
  return `<div class="xd-plan"><div class="xd-plan-s">${[['班制', plan.systemName], ['周期', `${plan.dates[0].slice(5)} 起 ${plan.dates.length} 天`], ['值守岗位', (postById(post) || {}).name || '—'], ['排班人次', rows.length], ['待排缺口', plan.gaps.filter(g => g.postId === post).length], ['排除人员', plan.excluded.length + ' 人']].map(([k, v]) => `<div><span>${k}</span><b>${esc(String(v))}</b></div>`).join('')}</div>
    <div class="x-hint">${icon('info', 12)} 完整排班表（人员 × 日期 · 班次 · 轮休）见左侧「排班方案（AI 生成）」</div>
    ${plan.warnings.length ? `<div class="note-box warn" style="margin-top:8px">${icon('alert', 15)}<div>${plan.warnings.slice(0, 2).map(w => esc(w)).join('<br>')}</div></div>` : ''}</div>`;
}
function shiftPlanTableHTML(sp){
  const plan = sp.plan; if(!plan) return '';
  const unit = dutyNode(sp.unitId); const post = unit ? unit.node.post : 'POST-05';
  const rows = plan.rows.filter(r => r.postId === post);
  const people = [...new Set(rows.map(r => r.staffId))].map(id => state.personnel.find(p => p.id === id)).filter(Boolean);
  const cls = s => (SHIFT_DEFS.find(x => x.code === s) || {}).cls || 'sh-1';
  return `<div class="xd-plan">
    <div class="xd-plan-s">${[['班制', plan.systemName], ['排班周期', `${plan.dates[0]} 起 ${plan.dates.length} 天`], ['值守岗位', (postById(post) || {}).name || '—'], ['排班人次', rows.length], ['待排缺口', plan.gaps.filter(g => g.postId === post).length], ['排除人员', plan.excluded.length + ' 人']].map(([k, v]) => `<div><span>${k}</span><b>${esc(String(v))}</b></div>`).join('')}</div>
    <div class="table-wrap"><table class="tbl compact xd-tbl"><thead><tr><th>值守人员</th>${plan.dates.map(d => `<th class="num">${d.slice(5)}<div class="cell-sub">${WEEKDAYS[parseYMD(d).getDay()]}</div></th>`).join('')}<th>班次</th><th>轮休</th></tr></thead><tbody>
      ${people.map(p => { const mine = rows.filter(r => r.staffId === p.id); const i = certInfo(p); return `<tr><td><b>${esc(p.name)}</b><div class="cell-sub">${esc(p.job)} · ${badge(i.label, i.tone, false)}</div></td>${plan.dates.map(d => { const s = mine.filter(r => r.date === d); return `<td>${s.length ? s.map(r => `<span class="shift-tag ${cls(r.shift)}">${esc(r.shift)}</span>`).join('') : '<span class="xd-rest">休</span>'}</td>`; }).join('')}<td class="num">${mine.length}</td><td class="num">${plan.dates.filter(d => !mine.some(r => r.date === d)).length} 天</td></tr>`; }).join('')}
    </tbody></table></div>
    ${plan.warnings.length ? `<div class="note-box warn" style="margin-top:8px">${icon('alert', 15)}<div>${plan.warnings.map(w => esc(w)).join('<br>')}</div></div>` : ''}
  </div>`;
}
wbKind('shift', {
  label:'排班方案', icon:'calendar',
  get: id => shiftPlanById(id),
  todo: () => state.shiftPlans.filter(x => x.step < 5),
  isDone: x => x.step >= 5,
  steps: () => SHIFT_PLAN_STEPS, cur: x => x.step,
  item: x => ({ title:x.title, biz:'值班排班', level:'major', scene:'S03', time: TODAY + ' 09:00', due: x.start + ' 08:00', region:x.region, site:x.site, location:(dutyNode(x.unitId) || { node:{ name:'' } }).node.name, src:'值班值守管理' }),
  caps: (x, it) => [
    ...(x.plan ? [{ key:'plan', label:'排班方案（AI 生成）', icon:'ai', render: () => shiftPlanTableHTML(x) }] : []),
    { key:'tree', label:'组织资源树', icon:'layers', render: () => `<div class="xd-cap">${dutyTreeHTML(x.unitId, 'unit-view')}<div class="x-hint">${icon('info', 12)} 在右侧「排班需求确认」表单中选择值守单元；树中展示公司 → 单位 → 场所 → 值守单元 → 班组。</div></div>` },
    { key:'people', label:'值守人员与持证', icon:'badge', render: () => { const u = dutyNode(x.unitId); const ps = u ? u.node.people.map(id => state.personnel.find(p => p.id === id)).filter(Boolean) : []; return `<table class="tbl compact"><thead><tr><th>人员</th><th>岗位</th><th>证书</th><th>持证状态</th><th>排班资格</th></tr></thead><tbody>${ps.map(p => { const i = certInfo(p); const e = scheduleEligible(p); return `<tr class="clickable" data-action="open-person" data-id="${p.id}"><td><b>${esc(p.name)}</b></td><td>${esc(p.job)}</td><td>${esc(p.certName || '未持证')}</td><td>${badge(i.label, i.tone)}</td><td>${e.ok ? badge('可排班', 'b-green') : badge('暂停 · ' + e.reason, 'b-red')}</td></tr>`; }).join('')}</tbody></table>`; } },
    { key:'cur', label:'当前排班', icon:'calendar', render: () => { const rows = state.schedule.filter(r => r.postId === 'POST-05'); const dates = [...new Set(rows.map(r => r.date))].sort(); return `<table class="tbl compact"><thead><tr><th>日期</th><th>消防控制室值班</th></tr></thead><tbody>${dates.map(d => `<tr><td class="num">${d}</td><td>${rows.filter(r => r.date === d).map(r => `${esc((state.personnel.find(p => p.id === r.staffId) || {}).name || '')} <span class="shift-tag ${(SHIFT_DEFS.find(s => s.code === r.shift) || {}).cls || ''}">${esc(r.shift)}</span>`).join('　')}</td></tr>`).join('')}</tbody></table>`; } }
  ],
  capFor: x => x.plan && x.step >= 1 && x.step <= 3 ? 'plan' : x.step === 0 ? 'tree' : x.step === 1 ? 'people' : 'cur',
  info: x => wbInfoGrid([['方案编号', `<span class="num">${esc(x.id)}</span>`], ['值守单元', esc((dutyNode(x.unitId) || { path:[] }).path.map(n => n.name).slice(1).join(' / '))], ['班制', esc((SHIFT_SYSTEMS.find(s => s.code === x.system) || {}).name || '')], ['排班周期', `<span class="num">${esc(x.start)} · ${x.days} 天</span>`]]),
  timeline: x => x.records,
  labels: () => ({ unit:'值守单元', system:'班制', start:'开始日期', days:'周期（天）', note:'说明', approve:'审核结论', scope:'发布范围' }),
  form: x => {
    if(x.step === 0) return `${wbBlock('选择值守场所与班组（组织资源树）', dutyTreeHTML(x.unitId))}
      ${wbBlock('排班模式', `<div class="xd-sys">${[['four-three', '四班三倒', '早 → 中 → 夜 → 休，8 小时一班'], ['three-two', '三班二倒', '白班 → 长夜班 → 休，12 小时一班'], ['four-two', '四班二倒', '白班 → 夜班 → 休 → 休']].map(([c, n, t]) => `<label class="${x.system === c ? 'on' : ''}"><input type="radio" name="system" value="${c}" ${x.system === c ? 'checked' : ''}><b>${n}</b><span>${t}</span></label>`).join('')}</div>`)}
      <div class="form-grid">${xField('排班开始日期', xInput('start', x.start, { type:'date' }), { req:true })}${xField('排班周期', xSel('days', ['7', '14'], String(x.days)))}${xField('需求说明', xText('note', '消防控制室 24 小时值守，值班人员须持有效消防设施操作员证。', { rows:2 }), { full:true, req:true })}</div>`;
    if(x.step === 1) return `${wbBlock('排班参数', `<div class="xd-par"><span>${esc((dutyNode(x.unitId) || { node:{} }).node.name)}</span><span>${esc((SHIFT_SYSTEMS.find(s => s.code === x.system) || {}).name)}</span><span>${esc(x.start)} 起 ${x.days} 天</span></div>`)}
      <div class="xd-ai"><button type="button" class="btn btn-primary" data-action="wb-ai-shift" data-id="${x.id}">${icon('ai', 15)}AI 一键排班</button><span>按班制轮转规则自动排班，并自动排除证书超期 / 未持证人员</span></div>
      ${x.plan ? shiftPlanBriefHTML(x) : `<div class="empty-note" style="margin:10px 0">尚未生成排班方案，请点击「AI 一键排班」。</div>`}
      <div class="form-grid">${xField('方案说明', xText('note', '已按所选班制生成排班方案，提交审核。', { rows:2 }), { full:true, req:true })}</div>`;
    if(x.step === 2) return `${shiftPlanBriefHTML(x)}<div class="form-grid">${xField('审核结论', wbRadio('approve', [{ value:'通过', label:'审核通过' }, { value:'退回', label:'退回重新编制', tone:'warn' }], '通过'), { full:true })}${xField('审核意见', xText('note', '班次覆盖完整，值守人员持证有效，同意发布。', { rows:2 }), { full:true, req:true })}${xField('审核人', xInput('auditor', '孙晓梅（安全监察部）', { attrs:'readonly' }))}</div>`;
    if(x.step === 3) return `${shiftPlanBriefHTML(x)}<div class="form-grid">${xField('发布范围', wbChecks('scope', ['同步至排班管理', '通知值守人员（短信 / APP）', '同步门禁值守时段权限'], ['同步至排班管理', '通知值守人员（短信 / APP）', '同步门禁值守时段权限']), { full:true, req:true })}${xField('发布说明', xText('note', '排班方案已发布执行。', { rows:2 }), { full:true, req:true })}</div>`;
    return `<div class="form-grid">${xField('归档说明', xText('note', '排班方案发布执行，归档备查。', { rows:2 }), { full:true, req:true })}</div>`;
  },
  validate: (x, d) => { if(x.step === 0 && !d.unit) return '请在组织资源树中选择值守单元。'; if(x.step === 1 && !x.plan) return '请先点击「AI 一键排班」生成排班方案。'; if(x.step === 3 && !d.scope.includes('同步至排班管理')) return '发布范围须包含「同步至排班管理」。'; if(d.note.length < 4) return '请填写说明。'; return ''; },
  submit: (x, d) => {
    if(x.step === 0){ Object.assign(x, { unitId:d.unit, system:d.system || x.system, start:d.start, days:+d.days || 7, plan:null }); }
    if(x.step === 2 && d.approve === '退回'){ x.records.push({ time: nowStr(), title:'排班方案审核（退回）', by:'孙晓梅', note:d.note }); x.step = 1; x.plan = null; return { note:d.note, tip:'已退回「排班方案生成」，请重新生成方案。' }; }
    if(x.step === 3){ const plan = x.plan; const ds = new Set(plan.dates); state.schedule = state.schedule.filter(r => !ds.has(r.date)).concat(plan.rows.map(r => ({ id:r.id + '-' + x.id, postId:r.postId, date:r.date, staffId:r.staffId, shift:r.shift, note:r.note }))); state.shiftSystem = plan.system; state.scheduleRange = { start: plan.dates[0], end: plan.dates[plan.dates.length - 1] }; }
    x.records.push({ time: nowStr(), title: SHIFT_PLAN_STEPS[x.step], by: x.step === 2 ? '孙晓梅' : '李明', note:d.note });
    x.step++;
    return { note:d.note, tip: x.step === 1 ? '需求已确认，请点击「AI 一键排班」生成方案。' : x.step === 4 ? '排班已发布并同步至「人员管理 → 排班管理」。' : '', fin:'排班方案已归档，排班管理页面已按新方案展示。' };
  }
});
onAction('wb-ai-shift', el => {
  const x = shiftPlanById(el.dataset.id); if(!x) return;
  const dates = []; const s = parseYMD(x.start); for(let i = 0; i < x.days; i++){ const d = new Date(s); d.setDate(d.getDate() + i); dates.push(fmtYMD(d)); }
  x.plan = aiShiftPlan({ system:x.system, start:dates[0], end:dates[dates.length - 1] });
  wbCapLog(`AI 一键排班：${x.plan.systemName}，生成 ${x.plan.rows.length} 个班次`); state.ui.wb.cap = 'plan';
  toast(`AI 已按「${x.plan.systemName}」生成 ${x.plan.dates.length} 天排班方案，自动排除 ${x.plan.excluded.length} 名持证异常人员。`, 'success', 'AI 一键排班');
  renderView({ preserve:true });
});

/* ================= 8. 外协人员准入报备 ================= */
const ACCESS_STEPS = ['报备提交', '资质审核', '准入授权', '授权归档'];
function accessCur(t){ if(t.review === 'pending') return 1; if(t.review === 'approved' && !t.wbAuth) return 2; if(t.wbAuth && !t.wbArchived) return 3; return 4; }
wbKind('access', {
  label:'准入审核', icon:'userCheck',
  get: id => tempById(id),
  todo: () => state.tempStaff.filter(t => t.review === 'pending' || (t.wbTouched && !t.wbArchived && t.review !== 'rejected')),
  isDone: t => t.review === 'rejected' || !!t.wbArchived,
  steps: () => ACCESS_STEPS, cur: accessCur,
  item: t => ({ title:`外协人员入场准入审核：${t.company} ${t.name} 等 ${t.members || 1} 人`, biz:'准入审核', level:'major', scene:'S03', time: (t.reviewLogs && t.reviewLogs[0] || {}).time || TODAY, due: t.startDate + ' 08:00', region:'大理州', site:'500kV 祥云变电站', location: t.gate, src:'门禁报备' }),
  caps: (t, it) => [
    { key:'tp', label:'报备人员详情', icon:'users', render: () => srcBody('temp', { id:t.id }) },
    { key:'vid', label:'通道实时画面', icon:'video', render: () => videoCapHTML(it.key, '500kV 祥云变电站', 'VC-DEV-02', {}) }
  ],
  capFor: () => 'tp',
  info: t => wbInfoGrid([['报备编号', `<span class="num">${esc(t.id)}</span>`], ['单位', esc(t.company)], ['人数', (t.members || 1) + ' 人'], ['通行期', `<span class="num">${esc(t.startDate)} ~ ${esc(t.endDate)}</span>`], ['事由', esc(t.reason), true]]),
  timeline: t => (t.reviewLogs || []).map(l => ({ time:l.time, title:l.action, by:l.by, note:l.note })),
  labels: () => ({ check:'资质核验', decision:'审核结论', zones:'授权区域', cred:'通行凭证', escort:'陪同人', note:'说明' }),
  form: t => {
    const c = accessCur(t);
    if(c === 1) return `${wbBlock('报备资料', `<div class="xw-kv"><span>持证情况</span><b>${esc(t.certs || '—')}</b><span>陪同人</span><b>${esc(t.escort)}</b><span>备注</span><b>${esc(t.note || '—')}</b></div>`)}
      <div class="form-grid">${xField('资质核验', wbChecks('check', ['身份证件核验', '特种作业证有效', '三级安全教育 / 培训合格', '工伤 / 意外保险'], ['身份证件核验', '特种作业证有效', '三级安全教育 / 培训合格', '工伤 / 意外保险']), { full:true, req:true })}${xField('审核结论', wbRadio('decision', [{ value:'通过', label:'审核通过' }, { value:'驳回', label:'驳回', tone:'warn' }], '通过'), { full:true })}${xField('审核意见', xText('note', '资质齐全有效，同意入场。', { rows:2 }), { full:true, req:true })}</div>`;
    if(c === 2) return `<div class="form-grid">${xField('授权区域', wbChecks('zones', state.fences.slice(0, 8).map(f => ({ value:f.id, label:`${f.code} ${f.name}（${f.type}）` })), t.zones || []), { full:true, req:true })}${xField('通行凭证', xSel('cred', ['临时 IC 卡', '临时通行码', '人脸识别授权'], t.credential))}${xField('陪同人', xInput('escort', t.escort))}${xField('授权说明', xText('note', '授权已下发至门禁与道闸，限作业时段通行。', { rows:2 }), { full:true, req:true })}</div>`;
    return `<div class="form-grid">${xField('归档说明', xText('note', '准入审核与授权完成，归档。', { rows:2 }), { full:true, req:true })}</div>`;
  },
  validate: (t, d) => { const c = accessCur(t); if(c === 1 && d.decision === '通过' && d.check.length < 4) return '资质核验项未全部通过，不能审核通过。'; if(c === 2 && !d.zones.length) return '请选择授权区域。'; if(d.note.length < 4) return '请填写说明。'; return ''; },
  submit: (t, d) => {
    const c = accessCur(t); const by = '孙晓梅（安全监察部）'; t.wbTouched = true; t.reviewLogs = t.reviewLogs || [];
    if(c === 1){ if(d.decision === '驳回'){ t.review = 'rejected'; t.reviewLogs.push({ time: nowStr(), by, action:'审核驳回', note:d.note }); return { note:'驳回：' + d.note, fin:'报备已驳回，驳回原因已通知报备单位。' }; }
      t.review = 'approved'; t.approvedBy = by; t.reviewLogs.push({ time: nowStr(), by, action:'审核通过', note:`${d.check.join('、')}；${d.note}` }); return { note:d.note }; }
    if(c === 2){ t.zones = d.zones; t.credential = d.cred; t.escort = d.escort; t.wbAuth = true; t.reviewLogs.push({ time: nowStr(), by:'李明', action:'准入授权', note:`可入 ${d.zones.length} 个区域，凭证 ${d.cred}；${d.note}` }); return { note:d.note }; }
    t.wbArchived = true; t.reviewLogs.push({ time: nowStr(), by:'李明', action:'授权归档', note:d.note }); return { note:d.note, fin:'准入授权已归档，门禁与道闸「报备人员」同步显示审核通过。' };
  }
});

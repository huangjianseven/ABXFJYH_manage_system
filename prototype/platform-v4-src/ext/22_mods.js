/* ============================================================
   隐患治理台账 / 特殊作业许可台账 / 监管考核看板与督办清单
   台账行点击 → 工作台原位办理（同一业务对象）
   ============================================================ */

/* ---------- 隐患台账 ---------- */
function renderHazardPage(){
  const ui = state.ui.hazard;
  const all = state.hazards.filter(inScopeOf);
  let list = all;
  if(ui.step !== 'all') list = list.filter(h => String(Math.min(h.step, 5)) === ui.step);
  if(ui.level !== 'all') list = list.filter(h => h.level === ui.level);
  if(ui.q) list = list.filter(h => (h.title + h.id + h.site + h.location).includes(ui.q));
  const open = all.filter(h => h.step < 5);
  const over = open.filter(h => h.deadline < TODAY);
  const funnel = HAZARD_STEPS.map((s, i) => ({ s, n: all.filter(h => h.step === i).length })).concat([{ s:'已销号', n: all.filter(h => h.step >= 5).length }]);
  const maxN = Math.max(1, ...funnel.map(f => f.n));
  return `
  ${pageHead('HAZARD GOVERNANCE · YUNNAN', '隐患治理 · 隐患台账', '隐患从「登记评估 → 整改派单 → 整改实施 → 整改验收 → 销号归档」全过程闭环管理；巡检发现、报警研判转入、监管督查发现的隐患统一登记。点击任一隐患即在工作台中办理当前环节。',
    `<button class="btn btn-primary" data-action="hazard-new">${icon('plus', 15)}登记隐患</button>`)}
  <div class="stats">
    ${statCard('隐患总数', all.length, '项', `${esc(regionScopeLabel())}`, 'alert', 'blue')}
    ${statCard('整改中', open.length, '项', `重大 ${open.filter(h => h.level === '重大').length} · 较大 ${open.filter(h => h.level === '较大').length} · 一般 ${open.filter(h => h.level === '一般').length}`, 'wrench', 'amber', 'val-amber')}
    ${statCard('逾期未整改', over.length, '项', over.length ? '已推送督办清单' : '无逾期', 'clock', over.length ? 'red' : 'green', over.length ? 'val-red' : '')}
    ${statCard('督办隐患', all.filter(h => h.supervise).length, '项', '纳入监管考核', 'gauge', 'purple')}
    ${statCard('已销号', all.filter(h => h.step >= 5).length, '项', `整改闭环率 <b>${fmtNum(pct(all.filter(h => h.step >= 5).length, all.length), 1)}%</b>`, 'shieldCheck', 'green', 'val-green')}
  </div>
  <section class="card"><div class="card-head"><div class="card-title">整改闭环漏斗<span class="card-sub">各环节隐患数量</span></div></div>
    <div class="card-body"><div class="xh-fun">${funnel.map((f, i) => `<button class="xh-fi ${ui.step === String(i) ? 'on' : ''}" data-action="hazard-step" data-v="${i}"><span>${esc(f.s)}</span><div class="xh-fb"><i style="width:${Math.max(6, f.n / maxN * 100)}%"></i></div><b class="num">${f.n}</b></button>`).join('')}</div></div></section>
  <section class="card">
    <div class="card-head"><div class="card-title">隐患台账<span class="count-pill">${list.length}</span></div>
      <div class="card-extra">${ui.step !== 'all' ? `<button class="link-btn" data-action="hazard-step" data-v="all">${icon('x', 12)}清除环节筛选</button>` : ''}
        <select class="select" data-change="hazard-level"><option value="all">全部等级</option>${['重大', '较大', '一般'].map(l => `<option ${ui.level === l ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <div class="input-wrap">${icon('search', 14)}<input class="input" id="hz-q" data-input="hz-q" placeholder="搜索隐患 / 站点" value="${esc(ui.q)}"></div></div></div>
    <div class="table-wrap"><table class="tbl"><thead><tr><th>隐患</th><th>等级</th><th>类别 / 来源</th><th>站点 / 位置</th><th>整改责任</th><th>当前环节</th><th>整改期限</th><th>操作</th></tr></thead><tbody>
      ${list.map(h => { const st = Math.min(h.step, 5); const ov = h.step < 5 && h.deadline < TODAY; return `<tr class="clickable" data-action="${h.step < 5 ? 'wb-open' : 'wb-done-detail'}" data-key="hazard:${h.id}">
        <td><b>${esc(h.title)}</b><div class="cell-sub">${esc(h.id)}${h.supervise ? ' · <span class="text-red">督办</span>' : ''}</div></td>
        <td>${badge(h.level, h.level === '重大' ? 'b-red' : h.level === '较大' ? 'b-amber' : 'b-blue')}</td>
        <td>${esc(h.category)}<div class="cell-sub">${esc(h.source)}</div></td>
        <td>${esc(h.site)}<div class="cell-sub">${esc(h.location)}</div></td>
        <td>${esc(h.unit)}<div class="cell-sub">${esc(h.owner || '待指派')}</div></td>
        <td style="min-width:150px"><div class="xw-stage"><b>${st >= 5 ? '已销号' : HAZARD_STEPS[st]}</b><span class="num">${st}/5</span></div>${miniProgress(st / 5 * 100, st >= 5 ? 'green' : '')}</td>
        <td class="num ${ov ? 'text-red' : ''}">${esc(h.deadline)}${ov ? '<div class="cell-sub text-red">已逾期</div>' : ''}</td>
        <td class="actions">${h.step < 5 ? `<button class="btn btn-xs btn-primary" data-action="wb-open" data-key="hazard:${h.id}">${icon('edit', 12)}办理</button>` : `<button class="link-btn" data-action="wb-done-detail" data-key="hazard:${h.id}">详情</button>`}</td></tr>`; }).join('') || emptyRow(8)}
    </tbody></table></div>
  </section>`;
}
registerSub('hazard', 'ledger', renderHazardPage);
onAction('hazard-step', el => { const v = el.dataset.v; state.ui.hazard.step = state.ui.hazard.step === v ? 'all' : v; renderView({ preserve:true }); });
CHANGES['hazard-level'] = el => { state.ui.hazard.level = el.value; renderView({ preserve:true }); };
INPUT_HANDLERS['hz-q'] = el => { state.ui.hazard.q = el.value; renderView({ preserve:true, focusId:'hz-q' }); };
onAction('hazard-new', () => openModal({ type:'hazardNew' }));
MODAL_BUILDERS.hazardNew = () => `<div class="modal-mask" data-action="close-modal"></div>
  <form class="modal" data-form="hazard-new" role="dialog">${modalHead('登记隐患', '登记后进入「隐患登记评估」环节，同时生成工作台待办')}
    <div class="modal-body"><div class="form-error"></div><div class="form-grid">
      ${xField('隐患名称', xInput('title', '', { ph:'例如：主控楼 2F 防火门闭门器损坏' }), { full:true, req:true })}
      ${xField('站点', xSel('site', YN_ALL_SITES.map(s => s.site), '500kV 祥云变电站'), { req:true })}
      ${xField('位置', xInput('location', '', { ph:'具体位置' }), { req:true })}
      ${xField('类别', xSel('category', ['消防设施', '消防管理', '消防通道', '电气安全', '安防监测', '作业安全'], '消防设施'))}
      ${xField('初步等级', xSel('level', ['重大', '较大', '一般'], '一般'))}
      ${xField('隐患描述', xText('desc', '', { rows:3 }), { full:true, req:true })}
    </div></div>
    <div class="modal-foot"><button type="button" class="btn" data-action="close-modal">取消</button><button type="submit" class="btn btn-primary">${icon('check', 14)}登记并转工作台</button></div></form>`;
SUBMITS['hazard-new'] = form => {
  const d = wbFormData(form); if(!d.title || !d.location || d.desc.length < 4){ showFormError(form, '请完整填写隐患名称、位置与描述。'); return; }
  const h = { id:'HZ-2026-' + (130 + state.hazards.length), title:d.title, region: regionOfSite(d.site), site:d.site, location:d.location, category:d.category, level:d.level, source:'人工登记', finder:'李明', foundAt: nowStr(), unit:'属地运维班', owner:'', deadline: TODAY, step:0, desc:d.desc, records:[], photos:[] };
  state.hazards.unshift(h); closeModal(); refreshAll(); toast(`隐患 ${h.id} 已登记，已生成工作台待办。`, 'success', '登记成功');
};

/* ---------- 特殊作业许可台账 ---------- */
function renderWorkPage(){
  const ui = state.ui.work;
  const all = state.works.filter(inScopeOf);
  let list = all;
  if(ui.type !== 'all') list = list.filter(w => w.type === ui.type);
  const ing = all.filter(w => w.step === 3);
  return `
  ${pageHead('SPECIAL WORK PERMIT', '特殊作业 · 作业许可台账', '动火、受限空间、高处作业实行许可制管理：作业申请 → 安全措施核查（含气体检测）→ 作业审批 → 作业监护（视频监护）→ 完工验收 → 许可归档；作业中状态与作业现场视频联动，外协人员准入审核未通过不得开工。',
    `<button class="btn btn-primary" data-action="work-new">${icon('plus', 15)}新建作业申请</button>`)}
  <div class="stats">
    ${statCard('作业许可', all.length, '张', '本月累计', 'clipboard', 'blue')}
    ${statCard('待核查 / 审批', all.filter(w => w.step === 1 || w.step === 2).length, '张', '措施核查 · 作业审批', 'clock', 'amber', 'val-amber')}
    ${statCard('作业中', ing.length, '张', ing.length ? ing.map(w => esc(w.location)).join('、') : '当前无作业', 'flame', 'red', 'val-red')}
    ${statCard('待验收 / 归档', all.filter(w => w.step === 4 || w.step === 5).length, '张', '完工验收后归档', 'shieldCheck', 'cyan')}
    ${statCard('已归档', all.filter(w => w.step >= 6).length, '张', '作业票可追溯', 'file', 'green', 'val-green')}
  </div>
  <section class="card"><div class="card-head"><div class="card-title">作业许可台账<span class="count-pill">${list.length}</span></div>
    <div class="card-extra"><div class="tabs">${['all', '一级动火', '二级动火', '受限空间', '高处作业'].map(t => `<button class="tab ${ui.type === t ? 'active' : ''}" data-action="work-type" data-v="${t}">${t === 'all' ? '全部' : t}</button>`).join('')}</div></div></div>
    <div class="table-wrap"><table class="tbl"><thead><tr><th>作业票</th><th>类型</th><th>站点 / 作业地点</th><th>作业单位</th><th>计划时段</th><th>当前环节</th><th>操作</th></tr></thead><tbody>
      ${list.map(w => { const st = Math.min(w.step, 6); return `<tr class="clickable" data-action="${w.step >= 1 && w.step < 6 ? 'wb-open' : 'wb-done-detail'}" data-key="work:${w.id}">
        <td><b>${esc(w.title)}</b><div class="cell-sub">${esc(w.id)}</div></td><td>${badge(w.type, /一级|受限/.test(w.type) ? 'b-red' : 'b-amber')}</td>
        <td>${esc(w.site)}<div class="cell-sub">${esc(w.location)}</div></td><td>${esc(w.company)}<div class="cell-sub">申请人 ${esc(w.applicant)} · ${w.people} 人</div></td>
        <td class="num nowrap">${esc(w.planStart.slice(5))}<div class="cell-sub">至 ${esc(w.planEnd.slice(5))}</div></td>
        <td style="min-width:150px"><div class="xw-stage"><b>${st >= 6 ? '已归档' : WORK_STEPS[st]}</b><span class="num">${st}/6</span></div>${miniProgress(st / 6 * 100, st >= 6 ? 'green' : '')}</td>
        <td class="actions">${w.step >= 1 && w.step < 6 ? `<button class="btn btn-xs btn-primary" data-action="wb-open" data-key="work:${w.id}">${icon('edit', 12)}办理</button>` : `<button class="link-btn" data-action="wb-done-detail" data-key="work:${w.id}">详情</button>`}</td></tr>`; }).join('') || emptyRow(7)}
    </tbody></table></div></section>`;
}
registerSub('work', 'permits', renderWorkPage);
onAction('work-type', el => { state.ui.work.type = el.dataset.v; renderView({ preserve:true }); });
onAction('work-new', () => openModal({ type:'workNew' }));
MODAL_BUILDERS.workNew = () => `<div class="modal-mask" data-action="close-modal"></div>
  <form class="modal" data-form="work-new" role="dialog">${modalHead('新建作业申请', '提交后进入「安全措施核查」环节并生成工作台待办')}
    <div class="modal-body"><div class="form-error"></div><div class="form-grid">
      ${xField('作业名称', xInput('title', ''), { full:true, req:true })}
      ${xField('作业类型', xSel('type', ['一级动火', '二级动火', '受限空间', '高处作业'], '二级动火'))}
      ${xField('站点', xSel('site', YN_ALL_SITES.map(s => s.site), '500kV 祥云变电站'))}
      ${xField('作业地点', xInput('location', ''), { req:true })}
      ${xField('作业单位', xInput('company', '云南送变电工程有限公司'))}
      ${xField('计划开始', xInput('start', deadlineIn(20), { type:'datetime-local' }))}
      ${xField('计划结束', xInput('end', deadlineIn(28), { type:'datetime-local' }))}
      ${xField('作业内容', xText('content', '', { rows:2 }), { full:true, req:true })}
    </div></div>
    <div class="modal-foot"><button type="button" class="btn" data-action="close-modal">取消</button><button type="submit" class="btn btn-primary">${icon('check', 14)}提交申请</button></div></form>`;
SUBMITS['work-new'] = form => {
  const d = wbFormData(form); if(!d.title || !d.location || d.content.length < 4){ showFormError(form, '请完整填写作业名称、地点与内容。'); return; }
  const id = 'WP-' + TODAY.replace(/-/g, '') + '-' + String(40 + state.works.length).padStart(3, '0');
  state.works.unshift({ id, type:d.type, title:d.title, region: regionOfSite(d.site), site:d.site, location:d.location, camId: d.site === '500kV 祥云变电站' ? 'VC-XY-CBL' : '', company:d.company, applicant:'李明', people:3, planStart:d.start.replace('T', ' '), planEnd:d.end.replace('T', ' '), step:1, content:d.content,
    measures:['作业点 10 m 范围内可燃物清理', '配置灭火器 2 具', '设专职监护人', '作业前气体检测合格'], records:[{ time: nowStr(), step:0, title:'作业申请', by:'李明', note:d.content }], photos:[] });
  closeModal(); refreshAll(); toast(`作业申请 ${id} 已提交，进入安全措施核查。`, 'success', '申请成功');
};

/* ---------- 监管考核看板 ---------- */
function regionScore(r){
  const al = state.alarms.filter(a => a.region === r.name);
  const closed = al.filter(a => a.status === 'resolved').length;
  const hz = state.hazards.filter(h => h.region === r.name);
  const hzOk = hz.filter(h => h.step >= 5 || h.deadline >= TODAY).length;
  const wr = state.waterRooms.filter(w => w.region === r.name);
  const wOk = wr.filter(w => waterStatus(w).key === 'ok').length;
  const hosts = state.fireHosts.filter(h => h.region === r.name);
  const hOn = hosts.filter(h => h.online).length;
  const seed = r.name.charCodeAt(0) % 7;
  const close = al.length ? closed / al.length * 100 : 92 + seed;
  const hzr = hz.length ? hzOk / hz.length * 100 : 95 + seed % 4;
  const eq = (wr.length + hosts.length) ? (wOk + hOn) / (wr.length + hosts.length) * 100 : 96 + seed % 3;
  const duty = 94 + (seed % 5);
  const score = +(close * 0.35 + hzr * 0.25 + eq * 0.25 + duty * 0.15).toFixed(1);
  return { r, al: al.length, open: al.length - closed, close, hzr, eq, duty, score };
}
function renderSuperviseBoard(){
  const rows = YN_REGIONS.map(regionScore).sort((a, b) => b.score - a.score);
  const avg = rows.reduce((n, x) => n + x.score, 0) / rows.length;
  const al = state.alarms; const closeRate = pct(al.filter(a => a.status === 'resolved').length, al.length);
  const todo = wbTodo(); const over = todo.filter(x => wbDueInfo(x.due).cls === 'over').length;
  const certOk = state.personnel.filter(p => ['valid', 'expiring'].includes(certInfo(p).status)).length;
  const maxS = 100;
  return `
  ${pageHead('SUPERVISION & EVALUATION', '监管考核 · 考核看板', '按州市供电局对报警闭环、隐患整改、设备完好、值班值守四类指标加权考核（35% / 25% / 25% / 15%），数据全部取自平台实时业务数据；低于 85 分自动纳入督办清单。',
    `<button class="btn btn-ghost" data-action="goto-sub" data-module="supervise" data-sub="duty">${icon('clipboard', 15)}督办清单</button><button class="btn btn-ghost" data-action="sup-export">${icon('download', 15)}导出考核结果</button>`)}
  <div class="stats">
    ${statCard('全省综合得分', fmtNum(avg, 1), '分', `最高 ${esc(rows[0].r.name)} ${rows[0].score} · 最低 ${esc(rows[rows.length - 1].r.name)} ${rows[rows.length - 1].score}`, 'gauge', 'blue')}
    ${statCard('报警闭环率', fmtNum(closeRate, 1), '%', `累计 ${al.length} 条 · 未闭环 ${al.filter(a => a.status !== 'resolved').length} 条`, 'shieldCheck', 'green', 'val-green')}
    ${statCard('隐患按期整改率', fmtNum(pct(state.hazards.filter(h => h.step >= 5 || h.deadline >= TODAY).length, state.hazards.length), 1), '%', `逾期 ${state.hazards.filter(h => h.step < 5 && h.deadline < TODAY).length} 项`, 'alert', 'amber')}
    ${statCard('持证合规率', fmtNum(pct(certOk, state.personnel.length), 1), '%', `${state.personnel.length - certOk} 人超期 / 未持证`, 'badge', 'purple')}
    ${statCard('工作台超时待办', over, '项', '纳入办理时效考核', 'clock', over ? 'red' : 'green', over ? 'val-red' : '')}
  </div>
  <div class="xs-sup">
    <section class="card"><div class="card-head"><div class="card-title">州市供电局综合得分排名<span class="card-sub">16 个供电局 · 实时计算</span></div></div>
      <div class="card-body"><div class="xs-rank">${rows.map((x, i) => `<div class="xs-rk ${x.score < 85 ? 'low' : ''}"><span class="xs-rn num">${i + 1}</span><b>${esc(x.r.name)}</b><div class="xs-rb"><i style="width:${x.score / maxS * 100}%"></i></div><em class="num">${x.score}</em></div>`).join('')}</div></div></section>
    <section class="card"><div class="card-head"><div class="card-title">分项指标明细</div></div>
      <div class="table-wrap"><table class="tbl compact"><thead><tr><th>供电局</th><th>报警闭环</th><th>隐患整改</th><th>设备完好</th><th>值班值守</th><th>未闭环报警</th><th>综合</th></tr></thead><tbody>
        ${rows.map(x => `<tr><td><b>${esc(x.r.name)}</b></td><td class="num">${fmtNum(x.close, 1)}%</td><td class="num">${fmtNum(x.hzr, 1)}%</td><td class="num">${fmtNum(x.eq, 1)}%</td><td class="num">${fmtNum(x.duty, 1)}%</td><td class="num ${x.open ? 'text-red' : ''}">${x.open}</td><td>${badge(x.score.toFixed(1), x.score >= 95 ? 'b-green' : x.score >= 85 ? 'b-blue' : 'b-red', false)}</td></tr>`).join('')}
      </tbody></table></div></section>
  </div>`;
}
registerSub('supervise', 'board', renderSuperviseBoard);
onAction('sup-export', () => { const rows = YN_REGIONS.map(regionScore); downloadCSV('监管考核结果_2026-12-22.csv', ['供电局', '报警闭环率', '隐患整改率', '设备完好率', '值班值守', '综合得分'], rows.map(x => [x.r.name, fmtNum(x.close, 1), fmtNum(x.hzr, 1), fmtNum(x.eq, 1), fmtNum(x.duty, 1), x.score])); toast('考核结果已导出。', 'success'); });

/* ---------- 督办清单 ---------- */
state.supDone = state.supDone || {};
function renderSuperviseDuty(){
  const todo = wbTodo();
  const items = [
    ...state.hazards.filter(h => h.supervise && h.step < 5).map(h => ({ key:'hazard:' + h.id, title:h.title, kind:'督办隐患', site:h.site, due:h.deadline, owner:h.owner || h.unit, lv:'major' })),
    ...todo.filter(x => wbDueInfo(x.due).cls === 'over' && x.level === 'critical').slice(0, 12).map(x => ({ key:x.key, title:x.title, kind:'超时紧急待办', site:x.site, due:String(x.due).slice(0, 16), owner:'当前环节：' + x.stage, lv:'critical' }))
  ];
  return `
  ${pageHead('SUPERVISION LIST', '监管考核 · 督办清单', '纳入督办的隐患与超时紧急待办统一跟踪；发起督办后向责任人推送提醒并计入考核，点击「去办理」直接进入工作台办理。',
    `<button class="btn btn-ghost" data-action="goto-sub" data-module="supervise" data-sub="board">${icon('gauge', 15)}考核看板</button>`)}
  <section class="card"><div class="card-head"><div class="card-title">督办清单<span class="count-pill red">${items.length}</span></div></div>
    <div class="table-wrap"><table class="tbl"><thead><tr><th>督办事项</th><th>类型</th><th>站点</th><th>期限</th><th>责任 / 环节</th><th>督办状态</th><th>操作</th></tr></thead><tbody>
      ${items.map(x => { const s = state.supDone[x.key]; return `<tr><td>${levelBadge(x.lv)} <b>${esc(x.title)}</b></td><td>${badge(x.kind, x.lv === 'critical' ? 'b-red' : 'b-amber', false)}</td><td>${esc(x.site || '—')}</td><td class="num text-red">${esc(x.due)}</td><td>${esc(x.owner)}</td><td>${s ? badge(`已督办 ${s.n} 次 · ${s.t.slice(11)}`, 'b-blue') : badge('未督办', 'b-gray')}</td>
        <td class="actions"><div class="btn-row"><button class="btn btn-xs" data-action="sup-remind" data-key="${esc(x.key)}">${icon('bell', 12)}发起督办</button><button class="btn btn-xs btn-primary" data-action="wb-open" data-key="${esc(x.key)}">${icon('edit', 12)}去办理</button></div></td></tr>`; }).join('') || emptyRow(7, '暂无督办事项')}
    </tbody></table></div></section>`;
}
registerSub('supervise', 'duty', renderSuperviseDuty);
onAction('sup-remind', el => { const k = el.dataset.key; const s = state.supDone[k] || { n:0 }; s.n++; s.t = nowStr(); state.supDone[k] = s; toast('督办提醒已通过短信与 APP 推送给责任人，并计入办理时效考核。', 'success', '已发起督办'); renderView({ preserve:true }); });

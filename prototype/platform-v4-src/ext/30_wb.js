/* ============================================================
   统一业务办理工作台
   · 待办 = 各场景业务对象当前所处环节的实时投影（报警 / 应急事件 / 隐患 / 作业许可 / 物资更换 / 巡检规划 / 排班方案 / 准入报备）
   · 点击待办 → 在工作台内原位办理：上方环节进度，左侧调用场景能力（监测详情 / 实时画面 / 设备数据 / 历史记录），右侧当前环节业务表单
   · 提交 → 直接改写同一业务对象（与报警中心、各场景台账同源），自动流转并展示下一环节的实际表单
   ============================================================ */
const WB_KINDS = {};
function wbKind(name, def){ WB_KINDS[name] = def; }
const LV_ORDER = { critical:0, major:1, minor:2 };
const WB_TABS = [
  { key:'all', label:'全部待办' },
  { key:'alarm', label:'报警处置', kinds:['alarm'] },
  { key:'event', label:'应急事件', kinds:['event'] },
  { key:'hazard', label:'隐患治理', kinds:['hazard'] },
  { key:'work', label:'作业许可', kinds:['work', 'insp'] },
  { key:'people', label:'人员与排班', kinds:['shift', 'access'] },
  { key:'res', label:'物资保障', kinds:['matx'] }
];

function wbTodo(){
  const out = [];
  Object.keys(WB_KINDS).forEach(k => { const K = WB_KINDS[k]; K.todo().forEach(o => { const it = wbItemOf(k, o); if(it && inScopeOf(it)) out.push(it); }); });
  return out;
}
function wbItemOf(kind, o){
  const K = WB_KINDS[kind]; if(!K || !o) return null;
  const base = K.item(o); const steps = K.steps(o); const cur = K.cur(o);
  return Object.assign({ kind, key: kind + ':' + o.id, id: o.id, obj:o, steps, cur, stage: steps[Math.min(cur, steps.length - 1)], done: K.isDone(o) }, base);
}
function wbFind(key){ if(!key) return null; const i = key.indexOf(':'); const kind = key.slice(0, i), id = key.slice(i + 1); const K = WB_KINDS[kind]; if(!K) return null; const o = K.get(id); return o ? wbItemOf(kind, o) : null; }
function wbDueInfo(due){
  if(!due) return { text:'—', cls:'' };
  const d = new Date(String(due).replace(' ', 'T').length <= 10 ? due + 'T23:59' : String(due).replace(' ', 'T'));
  const h = (d - simNow()) / 3600000;
  if(h < 0) return { text:`已超时 ${Math.ceil(-h / 24) >= 1 && -h >= 24 ? Math.floor(-h / 24) + ' 天' : Math.ceil(-h) + ' 小时'}`, cls:'over' };
  if(h < 24) return { text:`剩余 ${Math.max(1, Math.round(h))} 小时`, cls:'soon' };
  return { text:`剩余 ${Math.round(h / 24)} 天`, cls:'' };
}
function wbSortList(list){ return list.sort((a, b) => (LV_ORDER[a.level] - LV_ORDER[b.level]) || String(b.time).localeCompare(String(a.time))); }

/* ---------- 证据附件（照片上传 / 视频抓拍） ---------- */
state.wbEvid = {};
function wbEvidOf(key){ return state.wbEvid[key] || (state.wbEvid[key] = []); }
function wbAttachSnapshot(key, snap){ wbEvidOf(key).push({ name:`${snap.camName} ${snap.mode}抓拍 ${snap.time.slice(11)}`, src:'', cam:snap.camId, stage: (wbFind(key) || {}).stage || '', time: snap.time, kind:'snap' }); }
const WB_CAPLOG = {};
function wbCapLog(text){ const k = state.ui.wb && state.ui.wb.handling; if(!k) return; (WB_CAPLOG[k] = WB_CAPLOG[k] || []).unshift({ time: nowStr(), text }); }
function evidThumb(e){
  const cam = e.cam && videoCamById(e.cam);
  const img = e.src ? `<img src="${e.src}" alt="">` : cctvSceneSVG({ scene: cam ? cam.scene : 'gate' });
  return `<div class="xw-ev"><div class="xw-ev-i">${img}${e.kind === 'snap' ? `<span class="xw-ev-tag">${icon('snapshot', 10)}抓拍</span>` : ''}</div><b title="${esc(e.name)}">${esc(e.name)}</b><span>${esc(e.stage)} · ${esc(String(e.time).slice(11, 16))}</span></div>`;
}

/* ---------- 九大场景接入条 ---------- */
function sceneStripHTML(list){
  const ui = state.ui.wb;
  return `<div class="xs-strip">${SCENES.map(s => {
    const n = list.filter(x => x.scene === s.key).length;
    const crit = list.filter(x => x.scene === s.key && x.level === 'critical').length;
    if(s.key === 'S01') return `<a class="xs-tile s01" href="${COCKPIT_URL}" title="打开安消综合驾驶舱"><div class="xs-top"><span class="xs-ico">${icon(s.icon, 17)}</span><em class="xs-go">${icon('arrowRight', 14)}</em></div><b>${s.name}</b><small>驾驶舱一屏统览</small></a>`;
    return `<button class="xs-tile ${ui.scene === s.key ? 'on' : ''} ${n ? '' : 'zero'}" data-action="wb-scene" data-s="${s.key}"><div class="xs-top"><span class="xs-ico">${icon(s.icon, 17)}</span><em class="num">${n}</em></div><b>${s.name}</b><small>${crit ? `<i class="text-red">紧急 ${crit}</i> · ` : ''}${n ? '项待办' : '暂无待办'}</small></button>`;
  }).join('')}</div>`;
}

/* ---------- 页面：我的待办 ---------- */
function renderWbTodoPage(){
  const ui = state.ui.wb;
  if(ui.handling){ const it = wbFind(ui.handling); if(it) return renderWbHandle(it); ui.handling = null; }
  const all = wbTodo();
  const tab = WB_TABS.find(t => t.key === ui.tab) || WB_TABS[0];
  let list = all.filter(x => !tab.kinds || tab.kinds.includes(x.kind));
  if(ui.scene !== 'all') list = list.filter(x => x.scene === ui.scene);
  if(ui.level !== 'all') list = list.filter(x => x.level === ui.level);
  if(ui.q) list = list.filter(x => (x.title + x.id + (x.site || '') + x.stage + x.biz).includes(ui.q));
  wbSortList(list);
  const soon = all.filter(x => wbDueInfo(x.due).cls === 'soon').length, over = all.filter(x => wbDueInfo(x.due).cls === 'over').length;
  const todayDone = state.wbDone.filter(d => String(d.time).startsWith(TODAY)).length;
  const page = ui.page || 1, per = 12, pages = Math.max(1, Math.ceil(list.length / per));
  const pg = Math.min(page, pages); const rows = list.slice((pg - 1) * per, pg * per);
  const rowsHTML = rows.map(x => {
    const dd = wbDueInfo(x.due); const pc = Math.round(x.cur / (x.steps.length - 1) * 100);
    return `<tr class="clickable lv-${x.level}" data-action="wb-open" data-key="${esc(x.key)}">
      <td class="nowrap">${levelBadge(x.level)}</td>
      <td><div class="xw-t"><span class="xw-k k-${x.kind}">${icon(WB_KINDS[x.kind].icon, 13)}${esc(x.biz)}</span><b>${esc(x.title)}</b></div><div class="cell-sub">${esc(x.id)} · 来源：${esc(x.src)} · 发起 ${esc(fmtMD(x.time))}</div></td>
      <td class="nowrap"><span class="xs-chip">${esc(sceneByKey(x.scene).name)}</span></td>
      <td class="nowrap"><div class="xw-stage"><b>${esc(x.stage)}</b><span class="num">${x.cur}/${x.steps.length - 1}</span></div>${miniProgress(pc)}</td>
      <td><div>${esc(x.site || '—')}</div><div class="cell-sub">${esc(x.location || '')}</div></td>
      <td class="nowrap"><div class="num">${esc(x.due ? String(x.due).slice(5, 16) : '—')}</div><div class="xw-due ${dd.cls}">${esc(dd.text)}</div></td>
      <td class="actions"><button class="btn btn-xs btn-primary" data-action="wb-open" data-key="${esc(x.key)}">${icon('edit', 12)}办理</button></td>
    </tr>`;
  }).join('');
  return `
  ${pageHead('UNIFIED BUSINESS DESK · 统一业务办理', '我的工作台 · 我的待办', '九大业务场景的待办统一接入：报警处置、应急事件、隐患治理、特殊作业许可、物资更换、巡检规划、值班排班与人员准入。点击待办即在工作台内办理——表单直接调用场景中心的监测详情、实时监控画面、设备运行数据与历史记录，提交后自动流转到下一环节的业务表单，全程无需跳转业务中心。',
    `<button class="btn btn-ghost" data-action="nav" data-module="workbench" data-sub="done">${icon('shieldCheck', 15)}我的已办</button>`)}
  <div class="stats">
    ${statCard('我的待办', all.length, '项', `覆盖 ${new Set(all.map(x => x.scene)).size} 个业务场景 · ${esc(regionScopeLabel())}`, 'clipboard', 'blue')}
    ${statCard('紧急待办', all.filter(x => x.level === 'critical').length, '项', '紧急级别优先办理', 'alert', 'red', 'val-red')}
    ${statCard('即将超时', soon, '项', '24 小时内到期', 'clock', 'amber', 'val-amber')}
    ${statCard('已超时', over, '项', over ? '请尽快办理或申请延期' : '无超时待办', 'calendar', over ? 'red' : 'green', over ? 'val-red' : '')}
    ${statCard('今日已办', todayDone, '项', `累计已办 ${state.wbDone.length} 项 · 与报警中心闭环同步`, 'shieldCheck', 'green', 'val-green')}
  </div>
  <section class="card xs-card"><div class="card-head"><div class="card-title">九大业务场景接入<span class="card-sub">点击场景筛选待办 · 再次点击取消</span></div>${ui.scene !== 'all' ? `<div class="card-extra"><button class="link-btn" data-action="wb-scene" data-s="all">${icon('x', 12)}清除场景筛选</button></div>` : ''}</div><div class="card-body">${sceneStripHTML(all)}</div></section>
  <section class="card">
    <div class="card-head"><div class="card-title">待办清单<span class="count-pill">${list.length}</span><span class="card-sub">默认按紧急程度与发起时间排序</span></div></div>
    <div class="toolbar">
      <div class="toolbar-left"><div class="tabs">${WB_TABS.map(t => { const n = all.filter(x => !t.kinds || t.kinds.includes(x.kind)).length; return `<button class="tab ${ui.tab === t.key ? 'active' : ''}" data-action="wb-tab" data-t="${t.key}">${t.label}<span class="tab-count">${n}</span></button>`; }).join('')}</div></div>
      <div class="toolbar-right">
        <select class="select" data-change="wb-level"><option value="all">全部级别</option>${Object.keys(LEVEL_META).map(k => `<option value="${k}" ${ui.level === k ? 'selected' : ''}>${LEVEL_META[k].label}</option>`).join('')}</select>
        <div class="input-wrap">${icon('search', 14)}<input class="input" id="wb-q" data-input="wb-q" placeholder="搜索事项 / 编号 / 站点 / 环节" value="${esc(ui.q)}"></div>
      </div>
    </div>
    <div class="table-wrap"><table class="tbl xw-tbl"><thead><tr><th>级别</th><th>待办事项</th><th>业务场景</th><th>当前环节</th><th>站点 / 位置</th><th>办理期限</th><th>操作</th></tr></thead><tbody>${rowsHTML || emptyRow(7, '当前筛选条件下没有待办')}</tbody></table></div>
    ${pages > 1 ? `<div class="xw-pager"><span>共 ${list.length} 项 · 第 ${pg} / ${pages} 页</span><div>${Array.from({ length: pages }, (_, i) => `<button class="xw-pg ${i + 1 === pg ? 'on' : ''}" data-action="wb-page" data-p="${i + 1}">${i + 1}</button>`).join('')}</div></div>` : ''}
  </section>`;
}
registerSub('workbench', 'todo', renderWbTodoPage);

/* ---------- 办理页 ---------- */
function stepperHTML(steps, cur, done){
  return `<div class="xw-steps">${steps.map((s, i) => { const st = done || i < cur ? 'done' : i === cur ? 'cur' : ''; return `<div class="xw-st ${st}"><span class="xw-sd">${st === 'done' ? icon('check', 12) : i + 1}</span><b>${esc(s)}</b>${i < steps.length - 1 ? '<i></i>' : ''}</div>`; }).join('')}</div>`;
}
function renderWbHandle(it){
  const K = WB_KINDS[it.kind]; const ui = state.ui.wb; const o = it.obj;
  const caps = K.caps(o, it);
  if(!caps.find(c => c.key === ui.cap)) ui.cap = caps[0] ? caps[0].key : '';
  const cap = caps.find(c => c.key === ui.cap);
  const dd = wbDueInfo(it.due);
  const n = ui.notice && ui.notice.key === it.key ? ui.notice : null;
  const evid = wbEvidOf(it.key);
  const tl = K.timeline(o);
  const capLog = WB_CAPLOG[it.key] || [];
  const formHTML = it.done ? wbCompleteHTML(it) : `
    <form class="xw-form" data-form="wb-submit" data-key="${esc(it.key)}" data-stage="${it.cur}">
      <div class="xw-form-h"><span class="xw-fs">${it.cur + 1}</span><div><b>${esc(it.stage)}</b><span>${esc(K.stageTip ? K.stageTip(o, it) : '填写本环节业务表单，提交后自动流转至下一环节')}</span></div></div>
      <div class="form-error"></div>
      <div class="xw-form-b">${K.form(o, it)}
        <div class="xw-evid">
          <div class="xw-evid-h"><b>${icon('upload', 13)}现场照片 / 证据附件</b><span>${evid.length ? `已附 ${evid.length} 项` : '可上传照片，或在「实时监控画面」中抓拍自动附加'}</span></div>
          <div class="xw-evs">${evid.map(evidThumb).join('')}<label class="xw-up">${icon('plus', 16)}<span>上传照片</span><input type="file" accept="image/*" multiple data-change="wb-file" data-key="${esc(it.key)}" hidden></label></div>
        </div>
      </div>
      <div class="xw-form-f">
        <span class="xw-next">${icon('route', 13)}提交后自动流转：<b>${esc(it.steps[it.cur + 1] || '办结归档')}</b></span>
        <button type="button" class="btn" data-action="wb-draft">${icon('file', 13)}保存草稿</button>
        <button type="submit" class="btn btn-primary">${icon('check', 14)}提交「${esc(it.stage)}」</button>
      </div>
    </form>`;
  return `
  <div class="xw-hd">
    <button class="btn" data-action="wb-back">${icon('chevronLeft', 15)}返回待办</button>
    <div class="xw-hd-m">
      <div class="xw-hd-t">${levelBadge(it.level)}<span class="xw-k k-${it.kind}">${icon(K.icon, 13)}${esc(it.biz)}</span><h2>${esc(it.title)}</h2><span class="num xw-hd-id">${esc(it.id)}</span></div>
      <div class="xw-hd-s"><span class="xs-chip">${esc(sceneByKey(it.scene).name)}</span>${icon('mapPin', 12)}${esc(it.region || '')} · <b>${esc(it.site || '—')}</b>${it.location ? ' · ' + esc(it.location) : ''}<span class="xw-hd-src">来源：${esc(it.src)}</span></div>
    </div>
    <div class="xw-hd-k"><div><span>当前环节</span><b class="${it.done ? 'text-green' : 'c-blue'}">${it.done ? '已办结' : esc(it.stage)}</b></div><div><span>办理期限</span><b class="num">${esc(it.due ? String(it.due).slice(5, 16) : '—')}</b><em class="xw-due ${dd.cls}">${it.done ? '' : esc(dd.text)}</em></div><div><span>当前办理人</span><b>李明</b></div></div>
  </div>
  <section class="card xw-flow">${stepperHTML(it.steps, it.cur, it.done)}</section>
  ${n ? `<div class="xw-notice ${n.done ? 'fin' : ''}">${icon(n.done ? 'shieldCheck' : 'check', 16)}<div><b>${esc(n.title)}</b><span>${esc(n.text)}</span></div><button class="xw-nx" data-action="wb-notice-x">${icon('x', 13)}</button></div>` : ''}
  <div class="xw-grid">
    <div class="xw-left">
      <section class="card xw-caps">
        <div class="xw-cap-tabs">${caps.map(c => `<button class="${c.key === ui.cap ? 'on' : ''}" data-action="wb-cap" data-c="${c.key}">${icon(c.icon, 14)}${esc(c.label)}</button>`).join('')}<span class="xw-cap-note">${icon('layers', 12)}场景中心能力 · 与业务台账同一数据源</span></div>
        <div class="xw-cap-b">${cap ? cap.render(o, it) : ''}</div>
      </section>
      <div class="xw-row2">
        <section class="card"><div class="card-head"><div class="card-title">流转记录<span class="count-pill">${tl.length}</span><span class="card-sub">与报警中心 / 场景台账同步</span></div></div>
          <div class="card-body"><div class="xw-tl">${tl.length ? [...tl].reverse().map(r => `<div class="xw-tli"><span class="xw-tld"></span><div><b>${esc(r.title)}</b><span class="num">${esc(String(r.time).slice(5, 16))} · ${esc(r.by || '系统')}</span>${r.note ? `<p>${esc(r.note)}</p>` : ''}</div></div>`).join('') : '<div class="empty-note">暂无流转记录</div>'}</div></div></section>
        <section class="card"><div class="card-head"><div class="card-title">能力调用留痕<span class="count-pill">${capLog.length}</span><span class="card-sub">视频调阅 / 云台 / 回放 / 抓拍</span></div></div>
          <div class="card-body">${capLog.length ? `<div class="logs">${capLog.slice(0, 8).map(l => `<div class="log-item"><span class="log-time">${esc(l.time.slice(11))}</span><span class="log-text">${esc(l.text)}</span></div>`).join('')}</div>` : '<div class="empty-note">在左侧调用实时画面、云台、录像回放或抓拍后自动记录</div>'}</div></section>
      </div>
    </div>
    <aside class="xw-right">
      <section class="card xw-formc">${formHTML}</section>
      <section class="card"><div class="card-head"><div class="card-title">业务信息</div></div><div class="card-body">${K.info(o, it)}</div></section>
    </aside>
  </div>`;
}
function wbCompleteHTML(it){
  const K = WB_KINDS[it.kind];
  const next = wbSortList(wbTodo()).find(x => x.key !== it.key);
  return `<div class="xw-fin">
    <span class="xw-fin-i">${icon('shieldCheck', 30)}</span>
    <b>流程已办结归档</b>
    <p>${esc(K.finText ? K.finText(it.obj) : '全部环节已完成，结果已同步至场景台账、报警中心与驾驶舱统计。')}</p>
    <div class="xw-fin-b">
      <button class="btn" data-action="wb-back">${icon('chevronLeft', 14)}返回待办</button>
      <button class="btn btn-ghost" data-action="wb-done-detail" data-key="${esc(it.key)}">${icon('eye', 14)}查看办理详情</button>
      ${next ? `<button class="btn btn-primary" data-action="wb-open" data-key="${esc(next.key)}">${icon('arrowRight', 14)}办理下一条</button>` : ''}
    </div>
    ${next ? `<div class="xw-fin-n">下一条：${levelBadge(next.level)} ${esc(next.title)}</div>` : ''}
  </div>`;
}

/* ---------- 页面：我的已办 ---------- */
function renderWbDonePage(){
  const ui = state.ui.wb;
  let list = [...state.wbDone];
  if(ui.doneKind !== 'all') list = list.filter(d => d.kind === ui.doneKind);
  if(ui.doneQ) list = list.filter(d => (d.title + d.refId + d.stage + d.by).includes(ui.doneQ));
  list.sort((a, b) => b.time.localeCompare(a.time));
  const kinds = [['all', '全部']].concat(Object.keys(WB_KINDS).map(k => [k, WB_KINDS[k].label]));
  const closed = state.wbDone.filter(d => d.final).length;
  return `
  ${pageHead('UNIFIED BUSINESS DESK · DONE', '我的工作台 · 我的已办', '每次环节提交都会留下一条已办记录；点击任一已办可查看该业务从发起到归档的完整办理过程、各环节表单内容与证据附件。',
    `<button class="btn btn-ghost" data-action="nav" data-module="workbench" data-sub="todo">${icon('clipboard', 15)}返回我的待办</button>`)}
  <div class="stats">
    ${statCard('累计已办', state.wbDone.length, '项', '环节提交记录', 'shieldCheck', 'green', 'val-green')}
    ${statCard('今日已办', state.wbDone.filter(d => d.time.startsWith(TODAY)).length, '项', `数据基准 ${TODAY}`, 'calendar', 'blue')}
    ${statCard('办结归档', closed, '项', '流程走到最后一个环节并归档', 'clipboard', 'cyan')}
    ${statCard('当前待办', wbTodo().length, '项', '待办与已办数量实时同步', 'bell', 'amber', 'val-amber')}
  </div>
  <section class="card">
    <div class="card-head"><div class="card-title">已办记录<span class="count-pill">${list.length}</span></div></div>
    <div class="toolbar"><div class="toolbar-left"><div class="tabs">${kinds.map(([k, l]) => `<button class="tab ${ui.doneKind === k ? 'active' : ''}" data-action="wb-dkind" data-k="${k}">${esc(l)}</button>`).join('')}</div></div>
      <div class="toolbar-right"><div class="input-wrap">${icon('search', 14)}<input class="input" id="wb-dq" data-input="wb-dq" placeholder="搜索事项 / 编号 / 环节" value="${esc(ui.doneQ)}"></div></div></div>
    <div class="table-wrap"><table class="tbl"><thead><tr><th>办理时间</th><th>业务事项</th><th>业务场景</th><th>办理环节</th><th>办理人</th><th>办理意见</th><th>当前状态</th><th>操作</th></tr></thead><tbody>
      ${list.map(d => { const it = wbFind(d.kind + ':' + d.refId); const stNow = it ? (it.done ? badge('已办结', 'b-green') : badge('流转中 · ' + it.stage, 'b-blue')) : badge('已归档', 'b-gray');
        return `<tr class="clickable" data-action="wb-done-detail" data-key="${esc(d.kind + ':' + d.refId)}" data-rec="${esc(d.id)}">
        <td class="num nowrap">${esc(d.time)}</td><td><div class="xw-t"><span class="xw-k k-${d.kind}">${icon((WB_KINDS[d.kind] || {}).icon || 'file', 13)}${esc((WB_KINDS[d.kind] || {}).label || d.kind)}</span><b>${esc(d.title)}</b></div><div class="cell-sub">${esc(d.refId)}</div></td>
        <td class="nowrap"><span class="xs-chip">${esc(sceneByKey(d.scene).name)}</span></td><td class="nowrap"><b>${esc(d.stage)}</b></td><td class="nowrap">${esc(d.by)}</td><td><div class="xw-note">${esc(d.note || '—')}</div></td><td class="nowrap">${stNow}</td>
        <td class="actions"><button class="link-btn" data-action="wb-done-detail" data-key="${esc(d.kind + ':' + d.refId)}" data-rec="${esc(d.id)}">详情</button></td></tr>`; }).join('') || emptyRow(8, '暂无已办记录')}
    </tbody></table></div>
  </section>`;
}
registerSub('workbench', 'done', renderWbDonePage);

/* 已办详情抽屉：完整办理过程 */
DRAWER_BUILDERS.wbDone = ctx => {
  const it = wbFind(ctx.key); const rec = ctx.rec ? state.wbDone.find(d => d.id === ctx.rec) : null;
  const kind = ctx.key.split(':')[0]; const K = WB_KINDS[kind];
  const recs = state.wbDone.filter(d => d.kind + ':' + d.refId === ctx.key).slice().reverse();
  const title = it ? it.title : rec ? rec.title : ctx.key;
  const tl = it ? K.timeline(it.obj) : [];
  const evid = wbEvidOf(ctx.key);
  const formRows = r => Object.keys(r.form || {}).filter(k => r.form[k] !== '' && r.form[k] != null && !(Array.isArray(r.form[k]) && !r.form[k].length)).map(k => `<div class="info-item ${String(r.form[k]).length > 26 ? 'full' : ''}"><div class="k">${esc(k)}</div><div class="v">${esc(Array.isArray(r.form[k]) ? r.form[k].join('、') : r.form[k])}</div></div>`).join('');
  return {
    eyebrow:'DONE DETAIL · 办理详情', title, wide:true,
    sub: `${esc(ctx.key.split(':')[1])} · ${esc(K ? K.label : '')} · ${it ? (it.done ? '已办结归档' : '当前环节「' + esc(it.stage) + '」') : '已归档'}`,
    body: `
      ${it ? `<div class="section"><div class="section-title"><span class="st-left">流程进度</span><span class="st-extra">${it.done ? '全部环节已完成' : `${it.cur} / ${it.steps.length - 1}`}</span></div>${stepperHTML(it.steps, it.cur, it.done)}</div>` : ''}
      ${it ? `<div class="section"><div class="section-title"><span class="st-left">业务信息</span></div>${K.info(it.obj, it)}</div>` : ''}
      <div class="section"><div class="section-title"><span class="st-left">各环节办理表单</span><span class="st-extra">共 ${recs.length} 次提交</span></div>
        ${recs.map(r => `<div class="xw-dr ${rec && rec.id === r.id ? 'on' : ''}"><div class="xw-dr-h"><b>${esc(r.stage)}</b><span class="num">${esc(r.time)} · ${esc(r.by)}</span></div>${r.note ? `<p>${esc(r.note)}</p>` : ''}${formRows(r) ? `<div class="info-grid">${formRows(r)}</div>` : ''}</div>`).join('') || '<div class="empty-note">无工作台提交记录（历史数据）</div>'}</div>
      ${evid.length ? `<div class="section"><div class="section-title"><span class="st-left">证据附件</span><span class="st-extra">${evid.length} 项</span></div><div class="xw-evs">${evid.map(evidThumb).join('')}</div></div>` : ''}
      ${tl.length ? `<div class="section"><div class="section-title"><span class="st-left">完整流转记录</span></div><div class="logs">${tl.map(r => `<div class="log-item"><span class="log-time">${esc(String(r.time).slice(5, 16))}</span><span class="log-text"><b>${esc(r.title)}</b> · ${esc(r.by || '系统')}${r.note ? '：' + esc(r.note) : ''}</span></div>`).join('')}</div></div>` : ''}`,
    foot: `<button class="btn" data-action="close-drawer">关闭</button>${it && !it.done ? `<button class="btn btn-primary" data-action="wb-open" data-key="${esc(it.key)}">${icon('edit', 14)}继续办理</button>` : ''}`
  };
};

/* ---------- 提交 ---------- */
function wbFormData(form){
  const d = {};
  form.querySelectorAll('[name]').forEach(el => {
    const n = el.name;
    if(el.type === 'checkbox'){ if(!(n in d)) d[n] = []; if(el.checked) d[n].push(el.value); }
    else if(el.type === 'radio'){ if(el.checked) d[n] = el.value; else if(!(n in d)) d[n] = ''; }
    else d[n] = (el.value || '').trim();
  });
  return d;
}
SUBMITS['wb-submit'] = form => {
  clearFormError(form);
  const key = form.dataset.key; const it = wbFind(key); if(!it){ toast('业务对象不存在或已办结。', 'warn'); return; }
  const K = WB_KINDS[it.kind]; const data = wbFormData(form);
  const err = K.validate ? K.validate(it.obj, data, it) : '';
  if(err){ showFormError(form, err); return; }
  const fromStage = it.stage;
  const res = K.submit(it.obj, data, it) || {};
  if(res.error){ showFormError(form, res.error); return; }
  const after = wbFind(key);
  const final = !after || after.done;
  const labels = K.labels ? K.labels(it) : {};
  const shown = {}; Object.keys(data).forEach(k => { if(labels[k]) shown[labels[k]] = data[k]; });
  state.wbDone.unshift({ id: xid('DN', 5), time: nowStr(), kind: it.kind, refId: it.id, stage: fromStage, title: it.title, scene: it.scene, by: '李明', note: res.note || data.note || data.opinion || '', form: shown, final });
  state.ui.wb.notice = { key, done: final,
    title: final ? `「${fromStage}」已提交，流程已办结归档` : `「${fromStage}」已提交，已自动流转至「${after.stage}」`,
    text: final ? (res.fin || '结果已同步至场景台账、报警中心统计与驾驶舱。') : (res.tip || `右侧已展示「${after.stage}」环节的业务表单，请继续办理。`) };
  if(!final && K.capFor){ const c = K.capFor(after.obj, after); if(c) state.ui.wb.cap = c; }
  refreshAll();
  const v = document.getElementById('view'); if(v) v.scrollTop = 0;
  toast(final ? '流程已办结归档，待办 / 已办数量已同步更新。' : `已流转至「${after.stage}」`, 'success', `「${fromStage}」提交成功`);
};

/* ---------- 交互 ---------- */
onAction('wb-open', el => {
  const key = el.dataset.key; if(!wbFind(key)){ toast('该业务已办结或不存在。', 'info'); return; }
  closeDrawer();
  state.ui.wb.handling = key; state.ui.wb.notice = null; state.ui.wb.cap = '';
  const K = WB_KINDS[key.split(':')[0]]; const it = wbFind(key); if(K.capFor){ const c = K.capFor(it.obj, it); if(c) state.ui.wb.cap = c; }
  if(state.module !== 'workbench' || state.sub !== 'todo'){ state.module = 'workbench'; state.sub = 'todo'; }
  refreshAll(); const v = document.getElementById('view'); if(v) v.scrollTop = 0;
});
onAction('wb-back', () => { state.ui.wb.handling = null; state.ui.wb.notice = null; refreshAll(); });
onAction('wb-cap', el => { state.ui.wb.cap = el.dataset.c; wbCapLog(`调用能力：${el.textContent.trim()}`); renderView({ preserve:true }); });
onAction('wb-tab', el => { state.ui.wb.tab = el.dataset.t; state.ui.wb.page = 1; renderView({ preserve:true }); });
onAction('wb-scene', el => { const s = el.dataset.s; state.ui.wb.scene = state.ui.wb.scene === s ? 'all' : s; state.ui.wb.page = 1; renderView({ preserve:true }); });
onAction('wb-page', el => { state.ui.wb.page = +el.dataset.p; renderView({ preserve:true }); });
onAction('wb-notice-x', () => { state.ui.wb.notice = null; renderView({ preserve:true }); });
onAction('wb-draft', () => toast('已保存草稿，可稍后继续办理。', 'info'));
onAction('wb-dkind', el => { state.ui.wb.doneKind = el.dataset.k; renderView({ preserve:true }); });
onAction('wb-done-detail', el => openDrawer({ type:'wbDone', key: el.dataset.key, rec: el.dataset.rec || '' }));
CHANGES['wb-level'] = el => { state.ui.wb.level = el.value; state.ui.wb.page = 1; renderView({ preserve:true }); };
INPUT_HANDLERS['wb-q'] = el => { state.ui.wb.q = el.value; state.ui.wb.page = 1; renderView({ preserve:true, focusId:'wb-q' }); };
INPUT_HANDLERS['wb-dq'] = el => { state.ui.wb.doneQ = el.value; renderView({ preserve:true, focusId:'wb-dq' }); };
CHANGES['wb-file'] = el => {
  const key = el.dataset.key; const it = wbFind(key); const files = [...(el.files || [])]; if(!files.length) return;
  let left = files.length;
  files.forEach(f => { const rd = new FileReader(); rd.onload = () => { wbEvidOf(key).push({ name: f.name, src: rd.result, stage: it ? it.stage : '', time: nowStr(), kind:'photo' }); if(--left === 0){ wbCapLog(`上传现场照片 ${files.length} 张`); renderView({ preserve:true }); toast(`已上传 ${files.length} 张现场照片`, 'success'); } }; rd.readAsDataURL(f); });
};
/* 离开工作台时清空办理态（从侧栏进入其他模块后返回仍回到列表） */
const _baseSwitch = window.switchModule;
window.switchModule = function(mod, sub){ if(mod !== 'workbench') state.ui.wb.handling = null; return _baseSwitch(mod, sub); };
onAction('nav', el => {
  const mod = el.dataset.module, sub = el.dataset.sub || null;
  if(mod === 'workbench' && state.module === 'workbench' && state.ui.wb.handling){ state.ui.wb.handling = null; state.ui.wb.notice = null; switchModule(mod, sub || 'todo'); return; }
  if(mod === state.module && (!sub || sub === state.sub)){ const droot = document.getElementById('drawer-root'); if(droot){ droot.classList.remove('open'); droot.innerHTML = ''; state.drawerCtx = null; } return; }
  switchModule(mod, sub);
});

/* ---------- 表单小部件 ---------- */
function wbRadio(name, opts, val){ return `<div class="xw-radio">${opts.map(o => { const v = typeof o === 'string' ? o : o.value; const l = typeof o === 'string' ? o : o.label; const t = typeof o === 'object' && o.tone ? o.tone : ''; return `<label class="${t}"><input type="radio" name="${name}" value="${esc(v)}" ${v === val ? 'checked' : ''}><span>${esc(l)}</span></label>`; }).join('')}</div>`; }
function wbChecks(name, opts, vals=[], cls=''){ return `<div class="xw-checks ${cls}">${opts.map(o => { const v = typeof o === 'string' ? o : o.value; const l = typeof o === 'string' ? o : o.label; return `<label><input type="checkbox" name="${name}" value="${esc(v)}" ${vals.includes(v) ? 'checked' : ''}><span>${esc(l)}</span></label>`; }).join('')}</div>`; }
function wbLive(items){ return `<div class="xw-live">${items.map(i => `<div class="${i.bad ? 'bad' : i.ok ? 'ok' : ''}"><span>${esc(i.k)}</span><b class="num">${esc(i.v)}</b>${i.tag ? `<em>${esc(i.tag)}</em>` : ''}</div>`).join('')}</div>`; }
function wbBlock(title, inner, sub=''){ return `<div class="xw-blk"><div class="xw-blk-h"><b>${esc(title)}</b>${sub ? `<span>${sub}</span>` : ''}</div>${inner}</div>`; }
function wbInfoGrid(rows){ return `<div class="info-grid">${rows.filter(Boolean).map(([k, v, full]) => `<div class="info-item ${full ? 'full' : ''}"><div class="k">${esc(k)}</div><div class="v">${v}</div></div>`).join('')}</div>`; }
function deadlineIn(h){ const d = new Date(simNow().getTime() + h * 3600000); return `${fmtYMD(d)}T${pad2(d.getHours())}:00`; }

/* ---------- 表单草稿保持：调用能力（切换标签 / 云台 / 抓拍 / 上传）导致页面重绘时，保留已填写内容 ---------- */
const WB_DRAFT = {};
function wbDraftKey(form){ return form.dataset.key + '|' + form.dataset.stage; }
function wbSaveDraft(){
  const form = document.querySelector('form.xw-form'); if(!form) return;
  const vals = []; form.querySelectorAll('[name]').forEach(el => vals.push({ n: el.name, v: el.value, c: el.checked, t: el.type }));
  WB_DRAFT[wbDraftKey(form)] = vals;
}
function wbRestoreDraft(){
  const form = document.querySelector('form.xw-form'); if(!form) return;
  const vals = WB_DRAFT[wbDraftKey(form)]; if(!vals) return;
  const els = [...form.querySelectorAll('[name]')];
  vals.forEach(v => {
    const el = (v.t === 'checkbox' || v.t === 'radio') ? els.find(e => e.name === v.n && e.value === v.v) : els.find(e => e.name === v.n);
    if(!el) return;
    if(v.t === 'checkbox' || v.t === 'radio') el.checked = v.c; else el.value = v.v;
  });
}
(function(){
  const inner = window.renderView;
  window.renderView = function(opts={}){ wbSaveDraft(); inner(opts); wbRestoreDraft(); };
})();
const _wbSubmit = SUBMITS['wb-submit'];
SUBMITS['wb-submit'] = form => { const k = wbDraftKey(form); _wbSubmit(form); const f2 = document.querySelector('form.xw-form'); if(!f2 || wbDraftKey(f2) !== k) delete WB_DRAFT[k]; };

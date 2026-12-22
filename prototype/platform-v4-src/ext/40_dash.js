/* ============================================================
   运行总览：在原驾驶舱 KPI 之后加入「九大场景接入 + 我的待办 + 现场监测快照」
   ============================================================ */
const _baseDash = window.renderDashboardPage;
window.renderDashboardPage = function(){
  const html = _baseDash();
  const todo = wbSortList(wbTodo());
  const rooms = waterRoomsInScope(); const cams = videoCams().filter(inScopeOf);
  const hosts = state.fireHosts.filter(inScopeOf);
  const band = `
  <section class="card xs-card" style="margin-bottom:16px"><div class="card-head"><div class="card-title">九大业务场景 · 统一接入<span class="card-sub">各场景待办实时汇入「我的工作台」，点击场景进入对应待办</span></div><div class="card-extra"><button class="link-btn" data-action="nav" data-module="workbench" data-sub="todo">进入我的工作台${icon('chevronRight', 13)}</button></div></div>
    <div class="card-body">${sceneStripHTML(todo).replace(/data-action="wb-scene"/g, 'data-action="dash-scene"')}</div></section>
  <div class="xd-band">
    <section class="card"><div class="card-head"><div class="card-title">我的待办<span class="count-pill">${todo.length}</span><span class="card-sub">按紧急程度排序 · 点击直接办理</span></div><div class="card-extra"><button class="link-btn" data-action="nav" data-module="workbench" data-sub="todo">全部待办${icon('chevronRight', 13)}</button></div></div>
      <div class="card-body xd-todo">${todo.slice(0, 6).map(x => { const dd = wbDueInfo(x.due); return `<div class="xd-ti" data-action="wb-open" data-key="${esc(x.key)}">${levelBadge(x.level)}<span class="xw-k k-${x.kind}">${icon(WB_KINDS[x.kind].icon, 12)}${esc(x.biz)}</span><b>${esc(x.title)}</b><em>${esc(x.stage)}</em><i class="xw-due ${dd.cls}">${esc(dd.text)}</i><button class="btn btn-xs btn-primary">办理</button></div>`; }).join('') || '<div class="empty-note">暂无待办</div>'}</div></section>
    <section class="card"><div class="card-head"><div class="card-title">现场监测快照<span class="card-sub">${esc(regionScopeLabel())}</span></div></div>
      <div class="card-body xd-snap">
        <button class="xd-sn" data-action="nav" data-module="water" data-sub="monitor"><span class="stat-ico tone-cyan">${icon('droplet', 17)}</span><div><b>消防水系统</b><span>泵房 ${rooms.length} 座 · 告警 <em class="text-red">${rooms.filter(r => waterStatus(r).key === 'alarm').length}</em> · 预警 ${rooms.filter(r => waterStatus(r).key === 'warn').length}</span></div>${icon('chevronRight', 14)}</button>
        <button class="xd-sn" data-action="nav" data-module="fire" data-sub="hosts"><span class="stat-ico tone-red">${icon('flame', 17)}</span><div><b>消防主机</b><span>在线 ${hosts.filter(h => h.online).length}/${hosts.length} · 火警 <em class="text-red">${hosts.filter(h => h.fire > 0).length}</em> 台</span></div>${icon('chevronRight', 14)}</button>
        <button class="xd-sn" data-action="nav" data-module="video" data-sub="wall"><span class="stat-ico tone-blue">${icon('video', 17)}</span><div><b>视频汇聚</b><span>在线 ${cams.filter(c => c.online).length}/${cams.length} 路 · 球机 ${cams.filter(c => c.ptz).length} 路</span></div>${icon('chevronRight', 14)}</button>
        <button class="xd-sn" data-action="nav" data-module="hazard" data-sub="ledger"><span class="stat-ico tone-amber">${icon('alert', 17)}</span><div><b>隐患治理</b><span>整改中 ${state.hazards.filter(h => h.step < 5).length} 项 · 督办 ${state.hazards.filter(h => h.supervise && h.step < 5).length} 项</span></div>${icon('chevronRight', 14)}</button>
        <button class="xd-sn" data-action="nav" data-module="work" data-sub="permits"><span class="stat-ico tone-purple">${icon('flame', 17)}</span><div><b>特殊作业</b><span>作业中 ${state.works.filter(w => w.step === 3).length} · 待审批 ${state.works.filter(w => w.step === 1 || w.step === 2).length}</span></div>${icon('chevronRight', 14)}</button>
      </div></section>
  </div>`;
  const i = html.indexOf('<section class="dash-grid">');
  return i < 0 ? band + html : html.slice(0, i) + band + html.slice(i);
};
onAction('dash-scene', el => { state.ui.wb.scene = el.dataset.s; state.ui.wb.tab = 'all'; state.ui.wb.handling = null; switchModule('workbench', 'todo'); });

/* ============================================================
   地址路由：#/模块/子页（可分享、可被驾驶舱深链调用）
   兼容驾驶舱 V6 旧入口：#/home/todo、#/warn/desk、#/emergency/command、#/ops/people|prop|material
   ============================================================ */
const ROUTE_ALIAS = {
  'home':['workbench', 'todo'], 'home/todo':['workbench', 'todo'], 'home/done':['workbench', 'done'],
  'warn/desk':['workbench', 'todo', 'alarm'], 'emergency/command':['emergency', 'situation'],
  'ops/people':['personnel', 'ledger'], 'ops/prop':['property', 'ledger'], 'ops/material':['materials', 'ledger']
};
function routeFromHash(){
  const raw = decodeURIComponent((location.hash || '').replace(/^#\/?/, ''));
  if(!raw) return null;
  const al = ROUTE_ALIAS[raw];
  if(al) return { mod:al[0], sub:al[1], tab:al[2] };
  const [mod, sub, h] = raw.split('/');
  if(mod === 'handle' && sub){ return { mod:'workbench', sub:'todo', handle: sub + (h ? ':' + h : '') }; }
  if(navNode(mod) || mod === 'dashboard') return { mod, sub: sub || null };
  return { mod:'dashboard', sub:null };
}
let ROUTE_LOCK = false;
function applyRoute(){
  const r = routeFromHash(); if(!r) return;
  ROUTE_LOCK = true;
  if(r.tab){ state.ui.wb.tab = r.tab; }
  switchModule(r.mod, r.sub);
  if(r.handle && wbFind(r.handle)){ state.ui.wb.handling = r.handle; refreshAll(); }
  ROUTE_LOCK = false;
}
(function(){
  const sw = window.switchModule;
  window.switchModule = function(mod, sub){
    const res = sw(mod, sub);
    if(!ROUTE_LOCK){ const h = '#/' + state.module + (state.sub ? '/' + state.sub : ''); if(location.hash !== h) history.replaceState(null, '', h); }
    return res;
  };
})();
window.addEventListener('hashchange', applyRoute);
document.addEventListener('DOMContentLoaded', () => setTimeout(() => { if(location.hash) applyRoute(); }, 0));

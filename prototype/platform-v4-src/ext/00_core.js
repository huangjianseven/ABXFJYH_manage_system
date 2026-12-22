/* ============================================================
   安消集约化管理平台 · 扩展内核
   以上传高保真原型为设计基座：沿用其设计令牌、组件、交互框架与业务数据；
   按「九大业务场景」重组导航，新增统一业务办理工作台与场景能力模块。
   所有新增模块与原模块共用同一个 state（报警、人员、设备、排班……），不另建数据。
   ============================================================ */
const COCKPIT_URL = '安消综合驾驶舱_V6.html';

/* ---------- 九大业务场景 ---------- */
const SCENES = [
  { key:'S01', name:'全域安消态势', short:'态势', icon:'monitor' },
  { key:'S02', name:'现场监测与设备运行', short:'监测', icon:'video' },
  { key:'S03', name:'人员准入与在岗履职', short:'人员', icon:'badge' },
  { key:'S04', name:'场所与物资保障', short:'物资', icon:'box' },
  { key:'S05', name:'巡检与特殊作业', short:'作业', icon:'bot' },
  { key:'S06', name:'风险预警与隐患治理', short:'隐患', icon:'alert' },
  { key:'S07', name:'安消联动响应', short:'联动', icon:'route' },
  { key:'S08', name:'应急指挥调度', short:'应急', icon:'siren' },
  { key:'S09', name:'监管考核与运营评价', short:'考核', icon:'gauge' }
];
const sceneByKey = k => SCENES.find(s => s.key === k) || SCENES[0];

/* ---------- 新增模块配置 ---------- */
Object.assign(MODULES, {
  workbench: { name:'我的工作台', crumb:'我的工作台', group:'统一业务办理', icon:'clipboard' },
  video:     { name:'视频汇聚', crumb:'视频汇聚', group:'现场监测与设备运行', icon:'video' },
  water:     { name:'消防水系统', crumb:'消防水系统', group:'现场监测与设备运行', icon:'droplet' },
  hazard:    { name:'隐患治理', crumb:'隐患治理', group:'风险预警与隐患治理', icon:'alert' },
  work:      { name:'特殊作业', crumb:'特殊作业', group:'巡检与特殊作业', icon:'flame' },
  supervise: { name:'监管考核', crumb:'监管考核', group:'监管考核与运营评价', icon:'gauge' }
});
/* 原模块归入九大场景分组（面包屑第一级） */
const MODULE_GROUP = {
  dashboard:'全域安消态势', workbench:'统一业务办理',
  video:'现场监测与设备运行', fire:'现场监测与设备运行', water:'现场监测与设备运行', perimeter:'现场监测与设备运行', fence:'现场监测与设备运行',
  personnel:'人员准入与在岗履职', access:'人员准入与在岗履职',
  materials:'场所与物资保障', property:'场所与物资保障',
  inspection:'巡检与特殊作业', work:'巡检与特殊作业',
  alarmCenter:'风险预警与隐患治理', hazard:'风险预警与隐患治理',
  emergency:'安消联动与应急指挥', supervise:'监管考核与运营评价'
};
Object.keys(MODULE_GROUP).forEach(k => { if(MODULES[k]) MODULES[k].group = MODULE_GROUP[k]; });
MODULE_SHORT.water = '消防水系统'; MODULE_SHORT.hazard = '隐患治理'; MODULE_SHORT.work = '特殊作业';
MODULE_SHORT.video = '视频汇聚'; MODULE_SHORT.workbench = '工作台'; MODULE_SHORT.supervise = '监管考核';
MODULE_ALARM_PREFIX.water = 'WAT';
ALARM_MODULES.push('water');
ALARM_TYPE_ORDER.splice(ALARM_TYPE_ORDER.indexOf('fire') + 1, 0, 'water');
ALARM_TYPE_META.water = { label:'消防水系统', short:'水系统', icon:'droplet', tone:'cyan', desc:'消防泵组、管网压力、水池液位与阀门状态异常' };
ALARM_SUBTYPE_LABELS.water = { pump:'消防泵异常', pressure:'管网压力异常', level:'水池液位异常', valve:'阀门状态异常', jockey:'稳压泵频繁启停' };

/* ---------- 侧边导航：按九大场景分组 ---------- */
const NAV_GROUPS = [
  { title:'总览与办理', items:[
    { key:'dashboard', label:'运行总览', icon:'dashboard' },
    { key:'workbench', label:'我的工作台', icon:'clipboard', subs:[
      { key:'todo', label:'我的待办', icon:'bell' },
      { key:'done', label:'我的已办', icon:'shieldCheck' }
    ]}
  ]},
  { title:'现场监测与设备运行', items:[
    { key:'video', label:'视频汇聚', icon:'video', subs:[
      { key:'wall', label:'多画面监控', icon:'monitor' },
      { key:'playback', label:'录像回放', icon:'record' }
    ]},
    'fire',
    { key:'water', label:'消防水系统', icon:'droplet', subs:[
      { key:'monitor', label:'水系统监测', icon:'gauge' },
      { key:'records', label:'运行记录', icon:'clipboard' }
    ]},
    'perimeter', 'fence'
  ]},
  { title:'人员准入与在岗履职', items:['personnel', 'access'] },
  { title:'场所与物资保障', items:['materials', 'property'] },
  { title:'巡检与特殊作业', items:['inspection',
    { key:'work', label:'特殊作业', icon:'flame', subs:[
      { key:'permits', label:'作业许可台账', icon:'clipboard' }
    ]}
  ]},
  { title:'风险预警与隐患治理', items:['alarmCenter',
    { key:'hazard', label:'隐患治理', icon:'alert', subs:[
      { key:'ledger', label:'隐患台账', icon:'clipboard' }
    ]}
  ]},
  { title:'安消联动与应急指挥', items:['emergency'] },
  { title:'监管考核与运营评价', items:[
    { key:'supervise', label:'监管考核', icon:'gauge', subs:[
      { key:'board', label:'考核看板', icon:'gauge' },
      { key:'duty', label:'督办清单', icon:'clipboard' }
    ]}
  ]}
];
(function rebuildNav(){
  const old = NAV_TREE.splice(0, NAV_TREE.length);
  const byKey = k => old.find(n => n.key === k);
  NAV_GROUPS.forEach(g => g.items.forEach((it, i) => {
    const node = typeof it === 'string' ? Object.assign({}, byKey(it)) : it;
    if(typeof it === 'string') g.items[i] = node;
    node.group = g.title;
    NAV_TREE.push(node);
  }));
  /* 联动预案库更名为「安消联动预案库」，归入安消联动与应急指挥 */
  const em = NAV_TREE.find(n => n.key === 'emergency');
  if(em){ em.label = '联动与应急'; const p = em.subs.find(s => s.key === 'plans'); if(p) p.label = '安消联动预案库'; }
})();

/* 侧边栏：分组标题 + 模块 + 子菜单（覆盖原实现） */
function renderSidebar(){
  const onlineCams = state.cameras.filter(c => c.online).length + (typeof videoCams === 'function' ? videoCams().filter(c => c.online && !c.legacy).length : 0);
  const allCams = state.cameras.length + (typeof videoCams === 'function' ? videoCams().filter(c => !c.legacy).length : 0);
  const onlineRobots = state.robots.filter(r => r.status !== '离线' && r.status !== '维护').length;
  const onlineTotal = onlineCams + onlineRobots, allTotal = allCams + state.robots.length;
  const bubble = key => key === 'workbench' ? (typeof wbTodo === 'function' ? wbTodo().length : 0)
    : key === 'alarmCenter' ? activeCount()
    : key === 'emergency' ? state.emergencyEvents.filter(e => e.status !== 'closed').length : 0;
  const nodeHTML = node => {
    const active = state.module === node.key;
    const cnt = bubble(node.key);
    if(!node.subs){
      return `<button class="nav-item ${active ? 'active' : ''}" data-action="nav" data-module="${node.key}" title="${esc(node.label)}">${icon(node.icon, 18)}<span class="nav-label">${esc(node.label)}</span></button>`;
    }
    const subs = node.subs.map(sb => {
      const sa = active && state.sub === sb.key;
      const sc = node.key === 'workbench' && sb.key === 'todo' ? cnt : 0;
      return `<button class="nav-sub ${sa ? 'active' : ''}" data-action="nav" data-module="${node.key}" data-sub="${sb.key}" title="${esc(node.label)} · ${esc(sb.label)}">${icon(sb.icon, 14)}<span class="nav-label">${esc(sb.label)}</span>${sc ? `<span class="nav-sub-badge">${sc}</span>` : ''}</button>`;
    }).join('');
    return `<div class="nav-mod ${active ? 'open' : ''}">
      <button class="nav-item nav-parent ${active ? 'active' : ''}" data-action="nav" data-module="${node.key}" title="${esc(node.label)}">${icon(node.icon, 18)}<span class="nav-label">${esc(node.label)}</span><span class="nav-trail">${cnt ? `<span class="nav-parent-badge ${node.key === 'workbench' ? 'blue' : ''}">${cnt}</span>` : ''}<span class="nav-caret">${icon(active ? 'chevronDown' : 'chevronRight', 14)}</span></span></button>
      ${active ? `<div class="nav-subs">${subs}</div>` : ''}
    </div>`;
  };
  const nav = NAV_GROUPS.map(g => `<div class="nav-group x-ng">${esc(g.title)}</div>${g.items.map(nodeHTML).join('')}`).join('');
  document.getElementById('sidebar').innerHTML = `
    <div class="brand">
      <div class="brand-logo">${icon('shieldCheck', 23)}</div>
      <div class="brand-text">
        <div class="brand-name">安消集约化管理平台</div>
        <div class="brand-sub">SAFETY &amp; FIRE OS</div>
      </div>
    </div>
    <nav class="nav x-nav">${nav}</nav>
    <div class="sidebar-foot">
      <div class="sys-card">
        <div class="sys-row"><span>平台状态</span><b><i class="live-dot"></i>运行正常</b></div>
        <div class="sys-row"><span>在线感知设备</span><b>${onlineTotal} / ${allTotal}</b></div>
        <div class="sys-row"><span>数据基准</span><b>2026-12-22</b></div>
      </div>
      <button class="side-reset" data-action="reset-demo" title="重置演示数据">${icon('refresh', 14)}<span>重置演示数据</span></button>
    </div>`;
  const cur = document.querySelector('#sidebar .nav-item.active');
  if(cur && cur.scrollIntoView){ const nv = document.querySelector('#sidebar .nav'); if(nv && (cur.offsetTop > nv.scrollTop + nv.clientHeight - 120 || cur.offsetTop < nv.scrollTop)) nv.scrollTop = Math.max(0, cur.offsetTop - 160); }
}

/* 顶栏：增加「驾驶舱」入口与「我的待办」快捷入口（覆盖原实现，其余保持一致） */
function renderTopbar(){
  const cur = state.module; const now = simNow();
  const active = activeCount();
  const node = navNode(cur), subMeta = navSub(cur, state.sub);
  const todo = typeof wbTodo === 'function' ? wbTodo().length : 0;
  const crumbTail = cur === 'workbench' && state.ui.wb && state.ui.wb.handling ? `<span class="sep">/</span><b>业务办理</b>` : '';
  const crumb = cur === 'dashboard'
    ? `<div class="crumb"><span>全域安消态势</span><span class="sep">/</span><b>安全运行总览</b></div>`
    : `<div class="crumb"><span>${esc(MODULES[cur].group)}</span><span class="sep">/</span><span>${esc(node ? node.label : MODULES[cur].name)}</span><span class="sep">/</span>${crumbTail ? `<span>${esc(subMeta ? subMeta.label : '')}</span>${crumbTail}` : `<b>${esc(subMeta ? subMeta.label : MODULES[cur].name)}</b>`}</div>`;
  document.getElementById('topbar').innerHTML = `
    ${crumb}
    <div class="topbar-right">
      <a class="x-cockpit" href="${COCKPIT_URL}" title="打开安消综合驾驶舱">${icon('monitor', 15)}<span>驾驶舱</span>${icon('arrowRight', 13)}</a>
      ${regionPickerHTML()}
      <div class="clock"><div class="clock-date" id="topbar-date">${fmtYMD(now)} ${WEEKDAYS[now.getDay()]}</div><div class="clock-time" id="topbar-time">${fmtHMS(now)}</div></div>
      <button class="x-todo-btn ${cur === 'workbench' ? 'on' : ''}" data-action="nav" data-module="workbench" data-sub="todo" title="进入我的工作台">${icon('clipboard', 16)}<span>我的待办</span><span class="count">${todo}</span></button>
      <button class="alarm-btn ${cur === 'alarmCenter' ? 'on' : ''}" data-action="open-alarm-center" title="进入报警中心">${icon('bell', 16)}<span>报警中心</span><span class="count" id="topbar-alarm-count">${active}</span>${active > 0 ? '<span class="pulse-ring"></span>' : ''}</button>
      <div class="user-chip"><span class="avatar">李</span><div class="user-meta"><b>李明</b><span>当班值长 · 安全管控中心</span></div></div>
    </div>`;
}

/* 视图渲染：沿用原逻辑；工作台办理页不重置滚动 */
const _baseRenderView = window.renderView;
window.renderView = function(opts={}){ _baseRenderView(opts); afterViewRender(); };
const AFTER_RENDER = [];
function afterViewRender(){ AFTER_RENDER.forEach(f => { try{ f(); }catch(e){ console.error(e); } }); }

/* 小工具 */
const xid = (p, n=3) => p + '-' + String(Math.floor(Math.random() * Math.pow(10, n))).padStart(n, '0');
function fmtMD(s){ return String(s || '').slice(5, 16); }
function addMinutes(full, m){ const d = new Date(String(full).replace(' ', 'T')); d.setMinutes(d.getMinutes() + m); return fmtFull(d); }
function sitesOfRegion(name){ const r = YN_REGIONS.find(x => x.name === name); return r ? r.sites : []; }
function regionOfSite(site){ const r = YN_REGIONS.find(x => x.sites.some(s => s.name === site)); return r ? r.name : '大理州'; }
function seededRand(seed){ let s = seed % 233280; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
function xSel(name, opts, val, attrs=''){ return `<select class="select" name="${name}" ${attrs}>${opts.map(o => { const v = typeof o === 'string' ? o : o.value; const l = typeof o === 'string' ? o : o.label; return `<option value="${esc(v)}" ${v === val ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`; }
function xField(label, inner, opts={}){ return `<div class="form-item ${opts.full ? 'full' : ''}"><label class="form-label">${esc(label)}${opts.req ? '<span class="req">*</span>' : ''}</label>${inner}${opts.hint ? `<div class="x-hint">${opts.hint}</div>` : ''}</div>`; }
function xText(name, val='', opts={}){ return `<textarea class="input" name="${name}" rows="${opts.rows || 3}" maxlength="${opts.max || 300}" placeholder="${esc(opts.ph || '')}">${esc(val)}</textarea>`; }
function xInput(name, val='', opts={}){ return `<input class="input" name="${name}" type="${opts.type || 'text'}" value="${esc(val)}" placeholder="${esc(opts.ph || '')}" ${opts.attrs || ''}>`; }
function statCard(label, val, unit, sub, ic, tone='blue', cls=''){
  return `<div class="stat ${cls}"><div class="stat-top"><span class="stat-label">${esc(label)}</span><span class="stat-ico tone-${tone}">${icon(ic, 17)}</span></div><div class="stat-val">${val}<small>${esc(unit || '')}</small></div><div class="stat-sub">${sub || ''}</div></div>`;
}
function pageHead(eyebrow, title, desc, actions=''){
  return `<div class="page-head"><div><div class="eyebrow">${esc(eyebrow)}</div><h1>${esc(title)}</h1><p class="page-desc">${desc}</p></div><div class="page-actions"><span class="basis-chip">数据基准 <b>${BASE_LABEL}</b></span>${actions}</div></div>`;
}

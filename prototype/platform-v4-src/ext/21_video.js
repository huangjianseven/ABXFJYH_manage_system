/* ============================================================
   视频汇聚：资源目录树 · 1/4/9 多画面 · 云台控制（方向 / 变倍 / 预置位 / 巡航）· 抓拍 · 录像回放
   画面复用原型的 cctvFeedHTML（真实视频素材 + SVG 实景模拟），摄像头台账复用原周界 / 门禁点位
   videoCapHTML() 供工作台办理页直接调用
   ============================================================ */
const PTZ_PRESETS = ['预置位 1 · 全景', '预置位 2 · 设备近景', '预置位 3 · 出入口', '预置位 4 · 控制柜 / 表计'];
const PTZ_PRESET_POS = [{ x:0, y:0, z:1 }, { x:-14, y:8, z:1.9 }, { x:16, y:-4, z:1.5 }, { x:-6, y:-10, z:2.3 }];
function ptzOf(id){ const m = state.ui.video.ptz; return m[id] || (m[id] = { x:0, y:0, z:1, preset:0, cruise:false }); }
function camFeed(c, opts={}){
  if(!c) return `<div class="xv-empty">${icon('video', 28)}<span>${esc(opts.emptyText || '空闲窗口 · 从左侧目录选择摄像机')}</span></div>`;
  const p = ptzOf(c.id);
  const live = opts.live !== false;
  const feed = cctvFeedHTML({ scene: c.scene, cam: c.cam, seg: c.seg, online: c.online, video: c.video || '', live, rec:true, ch: c.id,
    title: `${c.site} · ${c.name}`, sub: `${c.area}${c.ptz ? ' · 球机' : ' · 枪机'}` });
  return `<div class="xv-ptz" style="--px:${p.x}%;--py:${p.y}%;--pz:${p.z}">${feed}${opts.pbTime ? `<div class="xv-pbts"><span class="xv-pbdot"></span>回放 <b class="js-pb-ts">${esc(opts.pbTime)}</b></div>` : ''}${p.z > 1 ? `<div class="xv-zoom">${p.z.toFixed(1)}×</div>` : ''}</div>`;
}
function camsOfSite(site){ return videoCams().filter(c => c.site === site); }

/* ---------- 资源目录树 ---------- */
function videoTreeHTML(){
  const ui = state.ui.video; const q = (ui.q || '').trim();
  const inWins = new Set(ui.wins.filter(Boolean));
  return YN_REGIONS.map(r => {
    const sites = r.sites.map(s => {
      let cams = camsOfSite(s.name); if(q) cams = cams.filter(c => (c.name + c.area + s.name).includes(q));
      if(q && !cams.length) return '';
      const open = ui.site === s.name || !!q;
      const on = cams.filter(c => c.online).length;
      return `<div class="xv-site ${open ? 'open' : ''}">
        <button class="xv-site-h" data-action="video-site" data-site="${esc(s.name)}" data-region="${esc(r.name)}">${icon(open ? 'chevronDown' : 'chevronRight', 12)}${icon('building', 13)}<span>${esc(s.name)}</span><em>${on}/${cams.length}</em></button>
        ${open ? `<div class="xv-cams">${cams.map(c => `<button class="xv-cam ${inWins.has(c.id) ? 'in' : ''} ${c.online ? '' : 'off'}" data-action="video-pick" data-id="${c.id}" title="${esc(c.area)}"><i class="xv-cd"></i>${icon(c.ptz ? 'camera' : 'video', 13)}<span>${esc(c.name)}</span>${c.ptz ? '<em>球机</em>' : ''}</button>`).join('')}</div>` : ''}
      </div>`;
    }).join('');
    if(!sites) return '';
    const open = ui.treeOpen[r.name] || !!q;
    return `<div class="xv-reg ${open ? 'open' : ''}"><button class="xv-reg-h" data-action="video-region" data-region="${esc(r.name)}">${icon(open ? 'chevronDown' : 'chevronRight', 13)}<b>${esc(r.name)}</b><em>${r.sites.length} 站</em></button>${open ? sites : ''}</div>`;
  }).join('');
}

/* ---------- 云台控制面板 ---------- */
function ptzPanelHTML(c, scope='wall'){
  if(!c) return `<div class="empty-note">选择一个画面窗口后可进行云台控制</div>`;
  const p = ptzOf(c.id); const dis = !c.ptz || !c.online;
  const btn = (d, ic) => `<button class="xv-pd" data-action="video-ptz" data-id="${c.id}" data-op="${d}" ${dis ? 'disabled' : ''}>${icon(ic, 15)}</button>`;
  return `<div class="xv-ptzp">
    <div class="xv-ptz-t"><b>${esc(c.name)}</b><span>${esc(c.id)} · ${c.ptz ? '球机 · 支持云台' : '枪机 · 固定视角'}${c.online ? '' : ' · 离线'}</span></div>
    <div class="xv-dpad">
      <span></span>${btn('up', 'arrowUp')}<span></span>
      ${btn('left', 'chevronLeft')}<button class="xv-pd home" data-action="video-ptz" data-id="${c.id}" data-op="home" ${dis ? 'disabled' : ''}>${icon('crosshair', 15)}</button>${btn('right', 'chevronRight')}
      <span></span>${btn('down', 'arrowDown')}<span></span>
    </div>
    <div class="xv-zm"><button class="btn btn-sm" data-action="video-ptz" data-id="${c.id}" data-op="zo" ${dis ? 'disabled' : ''}>${icon('zoomOut', 14)}变倍 −</button><b class="num">${p.z.toFixed(1)}×</b><button class="btn btn-sm" data-action="video-ptz" data-id="${c.id}" data-op="zi" ${dis ? 'disabled' : ''}>${icon('zoomIn', 14)}变倍 +</button></div>
    <div class="xv-pre">${PTZ_PRESETS.map((t, i) => `<button class="chip ${p.preset === i ? 'active' : ''}" data-action="video-preset" data-id="${c.id}" data-i="${i}" ${dis ? 'disabled' : ''}>${esc(t)}</button>`).join('')}</div>
    <div class="xv-ops">
      <button class="btn btn-sm ${p.cruise ? 'btn-primary' : ''}" data-action="video-cruise" data-id="${c.id}" ${dis ? 'disabled' : ''}>${icon('rotate', 14)}${p.cruise ? '停止巡航' : '预置位巡航'}</button>
      <button class="btn btn-sm" data-action="video-snap" data-id="${c.id}" data-scope="${scope}" ${c.online ? '' : 'disabled'}>${icon('snapshot', 14)}抓拍</button>
      <button class="btn btn-sm" data-action="video-goto-pb" data-id="${c.id}">${icon('record', 14)}录像回放</button>
    </div>
    ${dis && c.online ? `<div class="x-hint">${icon('info', 12)} 固定枪机不支持云台控制，可抓拍与回放录像。</div>` : ''}
  </div>`;
}

/* ---------- 页面：多画面监控 ---------- */
function ensureWins(){
  const ui = state.ui.video;
  if(!ui.wins.length){ ui.wins = ['VC-XY-PUMP', 'CAM-01', 'VC-DEV-04', 'VC-XY-YARD', 'VC-DEV-01', 'CAM-08', 'VC-XY-CBL', 'VC-XY-FCR', 'CAM-04']; }
  while(ui.wins.length < 9) ui.wins.push(null);
}
function renderVideoWallPage(){
  ensureWins();
  const ui = state.ui.video; const cams = videoCams(); const scoped = cams.filter(inScopeOf);
  const n = ui.layout; const wins = ui.wins.slice(0, n);
  if(ui.sel >= n) ui.sel = 0;
  const sel = videoCamById(wins[ui.sel]);
  const siteAl = sel ? state.alarms.filter(a => a.site === sel.site && a.status !== 'resolved').slice(0, 5) : [];
  return `
  ${pageHead('VIDEO CONVERGENCE · YUNNAN', '视频汇聚 · 多画面监控', `汇聚全省 ${YN_ALL_SITES.length} 座变电站周界、门禁道闸、消防泵房、电缆夹层、主变区等摄像机，按「供电局 → 站点 → 点位」资源目录调阅；支持 1 / 4 / 9 画面、云台方向与变倍、预置位与巡航、抓拍留证和录像回放，画面可被工作台办理页直接调用。`,
    `<button class="btn btn-ghost" data-action="goto-sub" data-module="video" data-sub="playback">${icon('record', 15)}录像回放</button>`)}
  <div class="stats">
    ${statCard('接入摄像机', scoped.length, '路', `${esc(regionScopeLabel())} · 覆盖 ${new Set(scoped.map(c => c.site)).size} 座站点`, 'video', 'blue')}
    ${statCard('在线', scoped.filter(c => c.online).length, '路', `在线率 <b>${fmtNum(pct(scoped.filter(c => c.online).length, scoped.length), 1)}%</b> · 离线 ${scoped.filter(c => !c.online).length} 路`, 'wifi', 'green', 'val-green')}
    ${statCard('云台球机', scoped.filter(c => c.ptz).length, '路', '支持方向 / 变倍 / 预置位 / 巡航', 'camera', 'cyan')}
    ${statCard('今日抓拍', state.snapshots.length, '张', '抓拍留证可附加到工作台办理环节', 'snapshot', 'purple')}
    ${statCard('视频联动告警', state.alarms.filter(a => ['perimeter', 'fence', 'access', 'water', 'fire'].includes(a.module) && a.status !== 'resolved' && inScopeOf(a)).length, '条', '周界 / 围栏 / 门禁 / 消防 / 水系统', 'bell', 'red', 'val-red')}
  </div>
  <div class="xv-layout">
    <aside class="card xv-tree">
      <div class="card-head"><div class="card-title">资源目录<span class="card-sub">供电局 → 站点 → 点位</span></div></div>
      <div class="xv-tree-s"><div class="input-wrap">${icon('search', 14)}<input class="input" id="video-q" data-input="video-q" placeholder="搜索站点 / 点位" value="${esc(ui.q || '')}"></div></div>
      <div class="xv-tree-b">${videoTreeHTML()}</div>
    </aside>
    <section class="card xv-wallc">
      <div class="card-head"><div class="card-title">实时画面<span class="card-sub">点击窗口选中后，从左侧目录点选摄像机即可替换画面</span></div>
        <div class="card-extra"><div class="tabs">${[1, 4, 9].map(k => `<button class="tab ${n === k ? 'active' : ''}" data-action="video-layout" data-n="${k}">${k} 画面</button>`).join('')}</div>
        <button class="btn btn-sm" data-action="video-clear">${icon('x', 13)}清空窗口</button></div></div>
      <div class="xv-wall l${n}">${wins.map((id, i) => { const c = videoCamById(id); return `<div class="xv-win ${i === ui.sel ? 'sel' : ''}" data-action="video-win" data-i="${i}">${camFeed(c)}${c ? `<button class="xv-wx" data-action="video-close" data-i="${i}" title="关闭画面">${icon('x', 12)}</button>` : ''}</div>`; }).join('')}</div>
    </section>
    <aside class="xv-side">
      <section class="card"><div class="card-head"><div class="card-title">云台控制</div></div><div class="card-body">${ptzPanelHTML(sel)}</div></section>
      <section class="card"><div class="card-head"><div class="card-title">站点未闭环告警<span class="count-pill red">${siteAl.length}</span></div></div>
        <div class="card-body">${siteAl.length ? siteAl.map(a => `<div class="xv-al" data-action="open-alarm" data-id="${a.id}">${levelBadge(a.level)}<span>${esc(a.title)}</span></div>`).join('') : '<div class="empty-note">该站点暂无未闭环告警</div>'}</div></section>
      <section class="card"><div class="card-head"><div class="card-title">最近抓拍<span class="count-pill">${state.snapshots.length}</span></div></div>
        <div class="card-body">${state.snapshots.length ? `<div class="xv-snaps">${state.snapshots.slice(0, 4).map(s => `<div class="xv-snap"><div class="xv-snap-i">${cctvSceneSVG({ scene: (videoCamById(s.camId) || {}).scene || 'gate' })}</div><span>${esc(s.camName)}</span><em class="num">${esc(fmtMD(s.time))}</em></div>`).join('')}</div>` : '<div class="empty-note">暂无抓拍</div>'}</div></section>
    </aside>
  </div>`;
}
registerSub('video', 'wall', renderVideoWallPage);

/* ---------- 页面：录像回放 ---------- */
function pbSecOf(t){ const m = String(t).match(/(\d{2}):(\d{2})(?::(\d{2}))?$/); return m ? (+m[1]) * 3600 + (+m[2]) * 60 + (+(m[3] || 0)) : 0; }
function secToHMS(s){ s = Math.max(0, Math.min(86399, Math.round(s))); return `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor(s / 60) % 60)}:${pad2(s % 60)}`; }
function renderVideoPlaybackPage(){
  const pb = state.ui.video.pb; const c = videoCamById(pb.cam) || videoCams()[0];
  const date = pb.time.slice(0, 10);
  const cur = pbSecOf(pb.time);
  const marks = state.alarms.filter(a => a.site === c.site && String(a.time).startsWith(date) && ['perimeter', 'fence', 'access', 'water', 'fire', 'inspection', 'emergency'].includes(a.module));
  const gaps = c.online ? [] : [[pbSecOf('14:41'), 86399]];
  const siteCams = camsOfSite(c.site);
  return `
  ${pageHead('VIDEO PLAYBACK', '视频汇聚 · 录像回放', '按站点与点位检索录像，时间轴标注当日告警时刻，点击告警标记即可跳转到告警前后画面；支持倍速播放、逐段检索、抓拍与片段导出，回放画面可作为工作台办理的视频证据。',
    `<button class="btn btn-ghost" data-action="goto-sub" data-module="video" data-sub="wall">${icon('monitor', 15)}多画面监控</button>`)}
  <div class="xv-pb">
    <section class="card xv-pbm">
      <div class="card-head"><div class="card-title">${esc(c.site)} · ${esc(c.name)}<span class="card-sub">${esc(c.area)} · ${esc(c.id)}</span></div>
        <div class="card-extra">
          <select class="select" data-change="pb-cam">${siteCams.map(x => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
          <input class="input" type="date" value="${date}" data-change="pb-date" style="width:150px">
        </div></div>
      <div class="card-body">
        <div class="xv-pbv">${camFeed(c, { live:false, pbTime: `${date} ${secToHMS(cur)}` })}</div>
        <div class="xv-tl">
          <div class="xv-tl-bar" data-action="pb-seek">
            <div class="xv-tl-rec" style="left:0;right:${gaps.length ? (100 - gaps[0][0] / 864) : 0}%"></div>
            ${marks.map(a => `<button class="xv-tl-m lv-${a.level}" style="left:${pbSecOf(a.time) / 864}%" data-action="pb-mark" data-t="${esc(a.time)}" title="${esc(a.time.slice(11))} ${esc(a.title)}"></button>`).join('')}
            <div class="xv-tl-cur" style="left:${cur / 864}%"><span class="num js-pb-cl">${secToHMS(cur)}</span></div>
          </div>
          <div class="xv-tl-ax">${[0, 3, 6, 9, 12, 15, 18, 21, 24].map(h => `<span style="left:${h / 24 * 100}%">${pad2(h)}:00</span>`).join('')}</div>
        </div>
        <div class="xv-pbc">
          <button class="btn btn-sm" data-action="pb-step" data-d="-120">${icon('chevronLeft', 13)}后退 2 分钟</button>
          <button class="btn btn-sm btn-primary" data-action="pb-play">${icon(pb.playing ? 'stop' : 'play', 13)}${pb.playing ? '暂停' : '播放'}</button>
          <button class="btn btn-sm" data-action="pb-step" data-d="120">前进 2 分钟${icon('chevronRight', 13)}</button>
          <div class="tabs">${[1, 2, 4, 8].map(s => `<button class="tab ${pb.speed === s ? 'active' : ''}" data-action="pb-speed" data-s="${s}">${s}×</button>`).join('')}</div>
          <span style="flex:1"></span>
          <button class="btn btn-sm" data-action="video-snap" data-id="${c.id}" data-scope="pb">${icon('snapshot', 13)}抓拍</button>
          <button class="btn btn-sm" data-action="pb-export">${icon('download', 13)}导出片段</button>
        </div>
      </div>
    </section>
    <aside class="xv-side">
      <section class="card"><div class="card-head"><div class="card-title">当日告警标记<span class="count-pill red">${marks.length}</span></div></div>
        <div class="card-body">${marks.length ? marks.sort((a, b) => a.time.localeCompare(b.time)).map(a => `<button class="xv-mk" data-action="pb-mark" data-t="${esc(a.time)}">${levelBadge(a.level)}<div><b>${esc(a.title)}</b><span class="num">${esc(a.time.slice(11))} · 跳转告警前 2 分钟</span></div></button>`).join('') : '<div class="empty-note">该站点当日无告警</div>'}</div></section>
      <section class="card"><div class="card-head"><div class="card-title">录像片段</div></div>
        <div class="card-body">${(c.online ? [['00:00:00', '23:59:59', '连续录像']] : [['00:00:00', '14:41:08', '连续录像'], ['14:41:08', '—', '设备离线，无录像']]).map(s => `<div class="xv-seg"><span class="num">${s[0]} — ${s[1]}</span><em>${s[2]}</em></div>`).join('')}</div></section>
    </aside>
  </div>`;
}
registerSub('video', 'playback', renderVideoPlaybackPage);

/* ---------- 工作台调用：现场视频核查面板 ---------- */
function videoCapHTML(key, site, primaryId, opts={}){
  state.ui.vcap = state.ui.vcap || {};
  const cams = camsOfSite(site);
  const list = [...cams].sort((a, b) => (b.id === primaryId) - (a.id === primaryId));
  const S = state.ui.vcap[key] || (state.ui.vcap[key] = { sel: (list[0] || {}).id, mode:'live', lay:1, t:0 });
  const sel = videoCamById(S.sel) || list[0];
  const t0 = opts.time ? pbSecOf(opts.time) : pbSecOf(nowStr());
  const pbT = S.mode === 'pre' ? t0 - 120 + S.t : S.mode === 'post' ? t0 + S.t : null;
  const wins = S.lay === 1 ? [sel] : [sel, ...list.filter(c => c !== sel)].slice(0, 4);
  return `<div class="xv-cap">
    <div class="xv-cap-l"><div class="xv-cap-h">${icon('video', 14)}摄像机目录<em>${esc(site)} · ${cams.length} 路</em></div>
      ${list.map(c => `<button class="xv-cam ${c.id === S.sel ? 'in' : ''} ${c.online ? '' : 'off'}" data-action="vcap-sel" data-key="${esc(key)}" data-id="${c.id}"><i class="xv-cd"></i>${icon(c.ptz ? 'camera' : 'video', 13)}<span>${esc(c.name)}</span>${c.id === primaryId ? '<em>关联</em>' : c.ptz ? '<em>球机</em>' : ''}</button>`).join('')}
    </div>
    <div class="xv-cap-m">
      <div class="xv-cap-bar"><div class="tabs">${[['live', '实时画面'], ['pre', '告警前 2 分钟'], ['post', '告警后 3 分钟']].map(([k, l]) => `<button class="tab ${S.mode === k ? 'active' : ''}" data-action="vcap-mode" data-key="${esc(key)}" data-m="${k}" ${k !== 'live' && !opts.time ? 'disabled' : ''}>${l}</button>`).join('')}</div>
        <div class="tabs">${[1, 4].map(n => `<button class="tab ${S.lay === n ? 'active' : ''}" data-action="vcap-lay" data-key="${esc(key)}" data-n="${n}">${n} 画面</button>`).join('')}</div></div>
      <div class="xv-wall l${S.lay} cap">${wins.map(c => `<div class="xv-win ${c === sel ? 'sel' : ''}" data-action="vcap-sel" data-key="${esc(key)}" data-id="${c.id}">${camFeed(c, { live: S.mode === 'live', pbTime: pbT != null ? `${String(opts.time).slice(0, 10)} ${secToHMS(pbT)}` : '' })}</div>`).join('')}</div>
      ${S.mode !== 'live' ? `<div class="xv-cap-pb"><button class="btn btn-xs" data-action="vcap-step" data-key="${esc(key)}" data-d="-20">${icon('chevronLeft', 12)}20 秒</button><input type="range" min="0" max="${S.mode === 'pre' ? 120 : 180}" value="${S.t}" data-change="vcap-t" data-key="${esc(key)}"><button class="btn btn-xs" data-action="vcap-step" data-key="${esc(key)}" data-d="20">20 秒${icon('chevronRight', 12)}</button><span class="num">${S.mode === 'pre' ? '告警前' : '告警后'} ${S.mode === 'pre' ? 120 - S.t : S.t} 秒 · ${secToHMS(pbT)}</span></div>` : ''}
    </div>
    <div class="xv-cap-r">${ptzPanelHTML(sel, 'cap:' + key)}</div>
  </div>`;
}

/* ---------- 交互 ---------- */
onAction('video-region', el => { const r = el.dataset.region; state.ui.video.treeOpen[r] = !state.ui.video.treeOpen[r]; renderView({ preserve:true }); });
onAction('video-site', el => { const ui = state.ui.video; ui.site = ui.site === el.dataset.site ? '' : el.dataset.site; renderView({ preserve:true }); });
INPUT_HANDLERS['video-q'] = el => { state.ui.video.q = el.value; renderView({ preserve:true, focusId:'video-q' }); };
onAction('video-layout', el => { state.ui.video.layout = +el.dataset.n; renderView({ preserve:true }); });
onAction('video-win', el => { state.ui.video.sel = +el.dataset.i; renderView({ preserve:true }); });
onAction('video-close', (el, e) => { e.stopPropagation(); state.ui.video.wins[+el.dataset.i] = null; renderView({ preserve:true }); });
onAction('video-clear', () => { state.ui.video.wins = state.ui.video.wins.map(() => null); toast('已清空全部画面窗口。', 'info'); renderView({ preserve:true }); });
onAction('video-pick', el => {
  const ui = state.ui.video; ensureWins(); const c = videoCamById(el.dataset.id);
  ui.wins[ui.sel] = el.dataset.id; ui.site = c.site;
  const nextEmpty = ui.wins.slice(0, ui.layout).findIndex(x => !x);
  if(nextEmpty >= 0 && nextEmpty !== ui.sel) ui.sel = nextEmpty;
  toast(`已调阅 ${c.name}${c.online ? '' : '（设备离线）'}`, c.online ? 'success' : 'warn');
  renderView({ preserve:true });
});
onAction('video-open-cam', el => {
  const c = videoCamById(el.dataset.id); if(!c) return;
  const ui = state.ui.video; ensureWins(); ui.wins[0] = c.id; ui.sel = 0; ui.site = c.site; ui.treeOpen[c.region] = true; ui.layout = Math.max(ui.layout, 1);
  switchModule('video', 'wall');
});
function ptzApply(id, op){
  const c = videoCamById(id); if(!c || !c.ptz || !c.online) return;
  const p = ptzOf(id); const lim = () => (p.z - 1) / p.z * 50 + 6;
  if(op === 'home'){ p.x = 0; p.y = 0; p.z = 1; p.preset = 0; }
  else if(op === 'zi') p.z = Math.min(4, +(p.z + 0.4).toFixed(1));
  else if(op === 'zo') p.z = Math.max(1, +(p.z - 0.4).toFixed(1));
  else { if(p.z < 1.3) p.z = 1.3; const d = { up:[0, 7], down:[0, -7], left:[7, 0], right:[-7, 0] }[op]; p.x += d[0]; p.y += d[1]; }
  const m = lim(); p.x = Math.max(-m, Math.min(m, p.x)); p.y = Math.max(-m, Math.min(m, p.y));
  if(op !== 'home') p.preset = -1;
}
onAction('video-ptz', el => {
  ptzApply(el.dataset.id, el.dataset.op);
  const n = { up:'上仰', down:'下俯', left:'左转', right:'右转', home:'归位', zi:'变倍 +', zo:'变倍 −' }[el.dataset.op];
  wbCapLog(`云台${n}：${(videoCamById(el.dataset.id) || {}).name || ''}`);
  toast(`云台指令「${n}」已执行`, 'success');
  renderView({ preserve:true });
});
onAction('video-preset', el => {
  const p = ptzOf(el.dataset.id); const i = +el.dataset.i; Object.assign(p, PTZ_PRESET_POS[i], { preset:i });
  wbCapLog(`调用${PTZ_PRESETS[i]}：${(videoCamById(el.dataset.id) || {}).name || ''}`);
  toast(`已调用${PTZ_PRESETS[i]}`, 'success'); renderView({ preserve:true });
});
let CRUISE_TIMER = null;
onAction('video-cruise', el => {
  const p = ptzOf(el.dataset.id); p.cruise = !p.cruise;
  clearInterval(CRUISE_TIMER);
  if(p.cruise){ let i = 0; CRUISE_TIMER = setInterval(() => { if(!p.cruise){ clearInterval(CRUISE_TIMER); return; } i = (i + 1) % 4; Object.assign(p, PTZ_PRESET_POS[i], { preset:i }); document.querySelectorAll('.xv-ptz').forEach(w => {}); renderView({ preserve:true }); }, 3500); }
  toast(p.cruise ? '已开始预置位巡航（每 3.5 秒切换）' : '已停止巡航', 'info'); renderView({ preserve:true });
});
onAction('video-snap', el => {
  const c = videoCamById(el.dataset.id); if(!c) return;
  const scope = el.dataset.scope || 'wall';
  const snap = { id: xid('SNAP', 4), camId: c.id, camName: c.name, site: c.site, time: nowStr(), mode: scope === 'pb' ? '回放' : '实时' };
  state.snapshots.unshift(snap);
  if(scope.startsWith('cap:')) wbAttachSnapshot(scope.slice(4), snap);
  toast(`已抓拍「${c.name}」画面${scope.startsWith('cap:') ? '，并附加到当前办理环节证据' : ''}。`, 'success', '抓拍成功');
  renderView({ preserve:true });
});
onAction('video-goto-pb', el => { const c = videoCamById(el.dataset.id); if(!c) return; state.ui.video.pb.cam = c.id; const a = state.alarms.find(x => x.site === c.site && x.status !== 'resolved'); state.ui.video.pb.time = a ? addMinutes(a.time.length === 16 ? a.time + ':00' : a.time, -2).slice(0, 19) : nowFull(); switchModule('video', 'playback'); });
CHANGES['pb-cam'] = el => { state.ui.video.pb.cam = el.value; renderView({ preserve:true }); };
CHANGES['pb-date'] = el => { const pb = state.ui.video.pb; pb.time = el.value + pb.time.slice(10); renderView({ preserve:true }); };
onAction('pb-mark', el => { const pb = state.ui.video.pb; const t = el.dataset.t; pb.time = addMinutes(t.length === 16 ? t + ':00' : t, -2); pb.playing = true; startPb(); renderView({ preserve:true }); toast('已跳转至告警前 2 分钟录像', 'info'); });
onAction('pb-seek', (el, e) => { if(e.target.closest('.xv-tl-m')) return; const r = el.getBoundingClientRect(); const s = (e.clientX - r.left) / r.width * 86400; const pb = state.ui.video.pb; pb.time = pb.time.slice(0, 10) + ' ' + secToHMS(s); renderView({ preserve:true }); });
onAction('pb-step', el => { const pb = state.ui.video.pb; pb.time = pb.time.slice(0, 10) + ' ' + secToHMS(pbSecOf(pb.time) + (+el.dataset.d)); renderView({ preserve:true }); });
onAction('pb-speed', el => { state.ui.video.pb.speed = +el.dataset.s; renderView({ preserve:true }); });
let PB_TIMER = null;
function startPb(){
  clearInterval(PB_TIMER);
  PB_TIMER = setInterval(() => {
    const pb = state.ui.video.pb; if(!pb.playing || state.module !== 'video' || state.sub !== 'playback'){ return; }
    const s = pbSecOf(pb.time) + pb.speed; pb.time = pb.time.slice(0, 10) + ' ' + secToHMS(s);
    document.querySelectorAll('.js-pb-ts').forEach(x => x.textContent = pb.time);
    document.querySelectorAll('.js-pb-cl').forEach(x => x.textContent = secToHMS(s));
    const cur = document.querySelector('.xv-tl-cur'); if(cur) cur.style.left = (s / 864) + '%';
  }, 1000);
}
onAction('pb-play', () => { const pb = state.ui.video.pb; pb.playing = !pb.playing; if(pb.playing) startPb(); renderView({ preserve:true }); });
onAction('pb-export', () => { const pb = state.ui.video.pb; const s = pbSecOf(pb.time); toast(`已生成录像片段 ${secToHMS(s - 60)} — ${secToHMS(s + 120)}（3 分钟），可在下载中心获取。`, 'success', '片段导出'); });
/* 工作台视频核查 */
onAction('vcap-sel', (el, e) => { const S = state.ui.vcap[el.dataset.key]; if(!S) return; S.sel = el.dataset.id; wbCapLog(`调阅摄像机：${(videoCamById(el.dataset.id) || {}).name || ''}`); renderView({ preserve:true }); });
onAction('vcap-mode', el => { const S = state.ui.vcap[el.dataset.key]; S.mode = el.dataset.m; S.t = 0; wbCapLog(S.mode === 'live' ? '切回实时画面' : `检索录像：${S.mode === 'pre' ? '告警前 2 分钟' : '告警后 3 分钟'}`); renderView({ preserve:true }); });
onAction('vcap-lay', el => { state.ui.vcap[el.dataset.key].lay = +el.dataset.n; renderView({ preserve:true }); });
onAction('vcap-step', el => { const S = state.ui.vcap[el.dataset.key]; S.t = Math.max(0, Math.min(S.mode === 'pre' ? 120 : 180, S.t + (+el.dataset.d))); renderView({ preserve:true }); });
CHANGES['vcap-t'] = el => { state.ui.vcap[el.dataset.key].t = +el.value; renderView({ preserve:true }); };
/* 工作台钩子的默认实现（工作台模块加载后覆盖） */
function wbCapLog(){ }
function wbAttachSnapshot(){ }

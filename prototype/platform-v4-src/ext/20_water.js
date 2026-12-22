/* ============================================================
   消防水系统监测：泵房 · 泵组 · 管网压力 · 水池液位 · 阀门 · 实时画面 · 运行记录
   能力以函数形式提供（waterRoomPanelHTML），场景中心页面与工作台办理页共同调用
   ============================================================ */

/* ---------- 泵房实景画面（CCTV 场景） ---------- */
CCTV_SCENE_FN.pumproom = function(uid){
  const pump = (x, run, bad) => `<g transform="translate(${x} 230)">
      <rect x="-48" y="40" width="96" height="16" rx="3" fill="#3d4a57"/>
      <rect x="-40" y="-4" width="56" height="44" rx="8" fill="${bad ? '#8a3b2f' : '#b5352f'}"/><rect x="-40" y="-4" width="56" height="10" rx="5" fill="#d14a3f" opacity=".6"/>
      <circle cx="30" cy="18" r="22" fill="#c43b33"/><circle cx="30" cy="18" r="13" fill="#7f241f"/>
      <circle cx="30" cy="18" r="9" fill="none" stroke="#e7b3ad" stroke-width="2" stroke-dasharray="6 4" class="${run ? 'ctv-spin' : ''}" style="transform-origin:30px 18px"/><circle cx="30" cy="18" r="3" fill="#e7b3ad"/>
      <rect x="22" y="-42" width="16" height="40" fill="#8f99a3"/><rect x="18" y="-50" width="24" height="10" rx="2" fill="#a9b2bb"/>
      <circle cx="30" cy="-62" r="9" fill="#e9edf1" stroke="#58636e" stroke-width="2"/><line x1="30" y1="-62" x2="${run ? 35 : 26}" y2="-67" stroke="#c0392b" stroke-width="2"/>
      ${bad ? `<circle cx="-12" cy="-16" r="6" fill="#ffcf3f" class="ctv-blink"/>` : run ? `<circle cx="-12" cy="-16" r="5" fill="#45e07b"/>` : `<circle cx="-12" cy="-16" r="5" fill="#8b98a6"/>`}
    </g>`;
  return `<defs><linearGradient id="pr-w${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfd8df"/><stop offset="1" stop-color="#9eabb6"/></linearGradient>
    <linearGradient id="pr-f${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7c8a93"/><stop offset="1" stop-color="#4f5c66"/></linearGradient></defs>
    <rect width="640" height="360" fill="url(#pr-w${uid})"/>
    <rect y="268" width="640" height="92" fill="url(#pr-f${uid})"/>
    ${[0,1,2,3,4,5,6,7].map(i => `<line x1="${i * 92}" y1="268" x2="${i * 92 - 60}" y2="360" stroke="#5f6c76" stroke-width="1"/>`).join('')}
    <rect x="0" y="92" width="640" height="16" fill="#c0392b"/><rect x="0" y="112" width="640" height="8" fill="#a7b1ba"/>
    ${[100, 250, 400, 550].map(x => `<rect x="${x}" y="108" width="14" height="70" fill="#b8322c"/>`).join('')}
    <rect x="20" y="24" width="120" height="56" rx="4" fill="#eef2f5" stroke="#8592a0"/><text x="80" y="50" text-anchor="middle" font-size="13" fill="#b8322c" font-weight="700">消防泵房</text><text x="80" y="68" text-anchor="middle" font-size="10" fill="#566370">FIRE PUMP ROOM</text>
    <rect x="510" y="20" width="100" height="70" rx="4" fill="#dfe5ea" stroke="#7d8996"/><rect x="520" y="30" width="36" height="22" fill="#21313f"/><text x="538" y="45" text-anchor="middle" font-size="10" fill="#45e07b" class="ctv-blink">0.31</text>
    <rect x="562" y="30" width="38" height="50" fill="#b9c3cc"/><circle cx="572" cy="66" r="3" fill="#45e07b"/><circle cx="582" cy="66" r="3" fill="#ffcf3f" class="ctv-blink"/><circle cx="592" cy="66" r="3" fill="#8b98a6"/>
    ${pump(90, false, false)}${pump(210, false, true)}${pump(330, false, false)}${pump(450, false, false)}
    <g transform="translate(560 214)"><ellipse cx="0" cy="58" rx="34" ry="6" fill="#000" opacity=".2"/><rect x="-22" y="-30" width="44" height="86" rx="20" fill="#d8dee3" stroke="#8592a0"/><text x="0" y="16" text-anchor="middle" font-size="9" fill="#566370">气压罐</text></g>
    ${cctvPerson(150, 236, { s:0.85, cls:'ctv-walker ctv-walk-slow', body:'#2d5fa8', vest:'#f2f24e', helmet:'#ffd23f' })}`;
};

/* ---------- 计算 ---------- */
function waterRoomsInScope(){ return state.waterRooms.filter(inScopeOf); }
function pumpStatus(p){
  if(p.power !== '正常' || p.fault) return { key:'fault', label:'故障', tone:'b-red' };
  if(p.run) return { key:'run', label:'运行', tone:'b-green' };
  return { key:'stop', label: p.role === '备用泵' ? '备用' : '停止', tone:'b-blue' };
}
function waterIssues(r){
  const arr = [];
  r.pumps.forEach(p => { if(p.power !== '正常' || p.fault) arr.push({ lv:'alarm', text:`${p.name}：${p.fault || '电源' + p.power}` }); });
  r.pipes.forEach(pp => { if(pp.val < pp.lo) arr.push({ lv:'alarm', text:`${pp.name} ${pp.val.toFixed(2)} MPa 低于下限 ${pp.lo}` }); else if(pp.val > pp.hi) arr.push({ lv:'alarm', text:`${pp.name} ${pp.val.toFixed(2)} MPa 超上限` }); });
  r.tanks.forEach(t => { if(t.level < t.low) arr.push({ lv:'alarm', text:`${t.name}液位 ${t.level.toFixed(2)} m 低于下限 ${t.low}` }); });
  r.valves.forEach(v => { if(v.state !== v.expect) arr.push({ lv:'warn', text:`${v.name} 状态「${v.state}」与应处状态「${v.expect}」不符` }); });
  if(r.jockeyStarts > 10) arr.push({ lv:'warn', text:`稳压泵 1 小时启停 ${r.jockeyStarts} 次（阈值 10）` });
  return arr;
}
function waterStatus(r){
  const is = waterIssues(r);
  if(is.some(i => i.lv === 'alarm')) return { key:'alarm', label:'告警', tone:'b-red' };
  if(is.length) return { key:'warn', label:'预警', tone:'b-amber' };
  return { key:'ok', label:'正常', tone:'b-green' };
}
function waterAlarmsOf(r){ return state.alarms.filter(a => a.module === 'water' && a.sourceId === r.id); }

/* ---------- 通用折线图（SVG） ---------- */
function xLineChart(opts){
  const W = opts.w || 640, H = opts.h || 200, pl = 40, pr = 14, pt = 16, pb = 26;
  const all = opts.series.flatMap(s => s.data).concat(opts.lo != null ? [opts.lo] : []);
  let min = opts.min != null ? opts.min : Math.min(...all), max = opts.max != null ? opts.max : Math.max(...all);
  if(max - min < 1e-6){ max += 1; min -= 1; }
  const pad = (max - min) * 0.12; min -= pad; max += pad;
  const n = opts.series[0].data.length;
  const X = i => pl + (W - pl - pr) * i / Math.max(1, n - 1), Y = v => pt + (H - pt - pb) * (1 - (v - min) / (max - min));
  const ticks = [0, 1, 2, 3].map(i => min + (max - min) * i / 3);
  const grid = ticks.map(t => `<line x1="${pl}" x2="${W - pr}" y1="${Y(t)}" y2="${Y(t)}" stroke="#edf2f8"/><text x="${pl - 6}" y="${Y(t) + 4}" text-anchor="end" font-size="10" fill="#94a3b8">${t.toFixed(opts.dec != null ? opts.dec : 2)}</text>`).join('');
  const xl = (opts.labels || []).map((l, i) => i % (opts.every || 4) === 0 || i === n - 1 ? `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" font-size="10" fill="#94a3b8">${esc(l)}</text>` : '').join('');
  const band = opts.lo != null ? `<line x1="${pl}" x2="${W - pr}" y1="${Y(opts.lo)}" y2="${Y(opts.lo)}" stroke="#e5484d" stroke-dasharray="5 4" stroke-width="1.2"/><text x="${W - pr}" y="${Y(opts.lo) - 5}" text-anchor="end" font-size="10" fill="#e5484d">下限 ${opts.lo}</text>` : '';
  const lines = opts.series.map(s => {
    const d = s.data.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');
    const last = s.data[s.data.length - 1];
    return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${X(n - 1)}" cy="${Y(last)}" r="4" fill="#fff" stroke="${s.color}" stroke-width="2"/>`;
  }).join('');
  const hit = opts.series[0].data.map((_, i) => `<rect class="xlc-hit" x="${X(i) - (W - pl - pr) / n / 2}" y="${pt}" width="${(W - pl - pr) / n}" height="${H - pt - pb}" fill="transparent"><title>${esc((opts.labels || [])[i] || '')}\n${opts.series.map(s => `${s.name}：${s.data[i]}${opts.unit || ''}`).join('\n')}</title></rect>`).join('');
  return `<svg class="x-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:${opts.ph || H}px">${grid}${band}${lines}${xl}${hit}</svg>`;
}
function hourLabels(n=24){ const arr = []; for(let i = n - 1; i >= 0; i--){ const h = (15 - i + 48) % 24; arr.push(pad2(h) + ':00'); } return arr; }

/* ---------- 工艺流程图 ---------- */
function waterSchematicSVG(r){
  const anyRun = r.pumps.some(p => p.run && p.type !== '稳压泵');
  const tank = r.tanks[0];
  const tPct = Math.max(0, Math.min(1, tank.level / tank.max));
  const pumps = r.pumps.slice(0, 5);
  const px = i => 262 + i * 108;
  const pumpG = (p, i) => {
    const st = pumpStatus(p); const col = st.key === 'fault' ? '#e5484d' : st.key === 'run' ? '#12a150' : '#5a92ea';
    return `<g class="xw-pump" data-action="water-pump-open" data-room="${r.id}" data-pump="${p.id}" style="cursor:pointer">
      <line x1="${px(i)}" y1="232" x2="${px(i)}" y2="200" stroke="#9fb3c8" stroke-width="5"/>
      <line x1="${px(i)}" y1="150" x2="${px(i)}" y2="96" stroke="${p.run ? '#1565e8' : '#9fb3c8'}" stroke-width="5"/>
      <circle cx="${px(i)}" cy="175" r="25" fill="#fff" stroke="${col}" stroke-width="3"/>
      <g ${p.run ? `class="x-spin" style="transform-origin:${px(i)}px 175px"` : ''}><path d="M${px(i)} 160 L${px(i) + 6} 175 L${px(i)} 190 L${px(i) - 6} 175 Z" fill="${col}" opacity=".85"/><path d="M${px(i) - 15} 175 L${px(i)} 169 L${px(i) + 15} 175 L${px(i)} 181 Z" fill="${col}" opacity=".55"/></g>
      ${st.key === 'fault' ? `<circle cx="${px(i) + 20}" cy="154" r="8" fill="#e5484d" class="x-blink"/><text x="${px(i) + 20}" y="158" text-anchor="middle" font-size="11" fill="#fff" font-weight="700">!</text>` : ''}
      <text x="${px(i)}" y="222" text-anchor="middle" font-size="11" fill="#314765" font-weight="600">${esc(p.name.replace('（气压罐）', ''))}</text>
      <text x="${px(i)}" y="236" text-anchor="middle" font-size="10" fill="${col}">${st.label} · ${p.mode}</text>
    </g>`;
  };
  const pipeVal = k => r.pipes.find(p => p.key === k);
  const gauge = (x, y, pp, label) => { if(!pp) return ''; const bad = pp.val < pp.lo || pp.val > pp.hi; return `<g><rect x="${x - 50}" y="${y - 17}" width="100" height="34" rx="8" fill="${bad ? '#fdeeee' : '#eef5ff'}" stroke="${bad ? '#f2a7a8' : '#bcd3f5'}"/><text x="${x}" y="${y - 2}" text-anchor="middle" font-size="10" fill="#6a7c96">${esc(label)}</text><text x="${x}" y="${y + 12}" text-anchor="middle" font-size="13" font-weight="700" fill="${bad ? '#df3f40' : '#0f56cf'}" font-family="var(--font-num)">${pp.val.toFixed(2)} MPa</text></g>`; };
  return `<svg class="xw-schem" viewBox="0 0 880 280" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="xw-wt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ab2f5"/><stop offset="1" stop-color="#1a6ed8"/></linearGradient></defs>
    <rect x="22" y="120" width="140" height="130" rx="10" fill="#f4f8fc" stroke="#9fb3c8" stroke-width="2"/>
    <rect x="25" y="${123 + 124 * (1 - tPct)}" width="134" height="${124 * tPct}" rx="7" fill="url(#xw-wt)" opacity=".85"/>
    <line x1="22" x2="162" y1="${123 + 124 * (1 - tank.low / tank.max)}" y2="${123 + 124 * (1 - tank.low / tank.max)}" stroke="#e5484d" stroke-dasharray="4 3"/>
    <text x="92" y="112" text-anchor="middle" font-size="12" font-weight="700" fill="#314765">${esc(tank.name)}</text>
    <text x="92" y="190" text-anchor="middle" font-size="18" font-weight="700" fill="#fff" font-family="var(--font-num)">${tank.level.toFixed(2)} m</text>
    <text x="92" y="208" text-anchor="middle" font-size="10" fill="#e6f2ff">有效 ${Math.round(tank.cap * tPct)} / ${tank.cap} m³</text>
    <path d="M162 232 H${px(4) + 10}" stroke="#9fb3c8" stroke-width="6" fill="none"/>
    <path d="M${px(0) - 10} 96 H${px(4) + 10} V60 H840" stroke="${anyRun ? '#1565e8' : '#9fb3c8'}" stroke-width="6" fill="none"/>
    ${anyRun ? `<path d="M${px(0) - 10} 96 H${px(4) + 10} V60 H840" stroke="#9fd0ff" stroke-width="2" fill="none" stroke-dasharray="8 10" class="x-flow"/>` : ''}
        ${pumps.map(pumpG).join('')}
    ${gauge(370, 34, pipeVal('out'), '泵出口总管')}
    ${gauge(590, 34, pipeVal('hyd'), '消火栓环网')}
    ${gauge(810, 112, pipeVal('spr'), '喷淋管网')}
    ${gauge(810, 160, pipeVal('end'), '最不利点')}
    <circle cx="840" cy="60" r="6" fill="${anyRun ? '#12a150' : '#94a3b8'}"/>
  </svg>`;
}

/* ---------- 泵房面板（场景中心 & 工作台共用） ---------- */
function waterRoomPanelHTML(r, opts={}){
  if(!r) return `<div class="empty-note">未找到泵房</div>`;
  const st = waterStatus(r); const issues = waterIssues(r);
  const labels = hourLabels(24);
  const COLORS = ['#1565e8', '#e8982e', '#12a150', '#6b5ce7'];
  const pumpCards = r.pumps.map(p => { const s = pumpStatus(p); return `<div class="xw-pc st-${s.key}">
      <div class="xw-pc-top"><span class="xw-pc-ico">${icon('fan', 16)}</span><div class="xw-pc-n"><b>${esc(p.name)}</b><span>${esc(p.type)} · ${esc(p.role)} · ${p.kw} kW</span></div>${badge(s.label, s.tone)}</div>
      <div class="xw-pc-g">
        <div><span>控制方式</span><b class="${p.mode !== '自动' ? 'warn' : ''}">${esc(p.mode)}</b></div>
        <div><span>电源</span><b class="${p.power !== '正常' ? 'bad' : ''}">${esc(p.power)}</b></div>
        <div><span>运行电流</span><b class="num">${p.run ? p.current + ' A' : '—'}</b></div>
        <div><span>累计运行</span><b class="num">${p.hours} h</b></div>
      </div>
      ${p.fault ? `<div class="fh-issue">${icon('alert', 13)}<span>${esc(p.fault)}</span></div>` : `<div class="xw-pc-test">上次启泵测试 ${esc(p.lastTest)}</div>`}
      ${opts.readonly ? '' : `<div class="xw-pc-ops">
        ${p.type === '稳压泵' ? '' : `<button class="btn btn-xs ${p.run ? '' : 'btn-primary'}" data-action="water-pump-ctl" data-room="${r.id}" data-pump="${p.id}" data-op="${p.run ? 'stop' : 'start'}" ${pumpStatus(p).key === 'fault' && !p.run ? 'disabled title="电源故障，无法远程启泵"' : ''}>${icon(p.run ? 'stop' : 'play', 12)}${p.run ? '远程停泵' : '远程启泵'}</button>`}
        <button class="btn btn-xs" data-action="water-pump-ctl" data-room="${r.id}" data-pump="${p.id}" data-op="mode">${icon('sliders', 12)}切换${p.mode === '自动' ? '手动' : '自动'}</button>
      </div>`}
    </div>`; }).join('');
  const tankHTML = r.tanks.map(t => { const pc = Math.round(t.level / t.max * 100); const bad = t.level < t.low; return `<div class="xw-tank ${bad ? 'bad' : ''}">
      <div class="xw-tank-v"><i style="height:${pc}%"></i><em style="bottom:${t.low / t.max * 100}%"></em></div>
      <div class="xw-tank-i"><b>${esc(t.name)}</b><div class="num">${t.level.toFixed(2)}<small> / ${t.max} m</small></div><span>下限 ${t.low} m · 容积 ${t.cap} m³</span>${bad ? badge('液位低', 'b-red') : badge('正常', 'b-green')}</div>
    </div>`; }).join('');
  const valveHTML = r.valves.map(v => `<div class="xw-valve ${v.state !== v.expect ? 'bad' : ''}"><span class="xw-vd"></span><span class="xw-vn">${esc(v.name)}</span><b>${esc(v.state)}</b>${v.state !== v.expect ? `<span class="text-red">应「${esc(v.expect)}」</span>` : ''}</div>`).join('');
  const cam = videoCamById(r.camId);
  const alarms = waterAlarmsOf(r);
  const recs = r.records.slice(0, opts.embed ? 5 : 7).map(x => `<div class="log-item"><span class="log-time">${esc(fmtMD(x.time))}</span><span class="log-text"><b>${esc(x.type)}</b> · ${esc(x.by)}：${esc(x.text)}</span></div>`).join('');
  return `<div class="xw-room ${opts.embed ? 'embed' : ''}">
    <section class="card">
      <div class="card-head"><div class="card-title">${esc(r.name)} · 系统工艺监测<span class="card-sub">${esc(r.region)} · ${esc(r.site)} · ${esc(r.location)}</span></div>
        <div class="card-extra">${badge(st.label, st.tone)}<span class="ac-scope">${icon('activity', 13)}数据刷新 <b class="js-cctv-clock">${nowFull()}</b></span></div></div>
      <div class="card-body">
        ${issues.length ? `<div class="xw-issues">${issues.map(i => `<span class="xw-iss ${i.lv}">${icon(i.lv === 'alarm' ? 'alert' : 'info', 13)}${esc(i.text)}</span>`).join('')}</div>` : `<div class="note-box success" style="margin-bottom:10px">${icon('shieldCheck', 15)}<div>泵组、管网压力、水池液位与阀门状态均正常。</div></div>`}
        ${waterSchematicSVG(r)}
      </div>
    </section>
    <section class="card">
      <div class="card-head"><div class="card-title">泵组运行状态<span class="count-pill">${r.pumps.length}</span><span class="card-sub">点击工艺图中的泵组可查看单泵档案 · 远程启停泵需二次确认并记录</span></div></div>
      <div class="card-body"><div class="xw-pumps">${pumpCards}</div></div>
    </section>
    <div class="xw-row">
      <section class="card xw-trend">
        <div class="card-head"><div class="card-title">管网压力趋势<span class="card-sub">近 24 小时 · 单位 MPa · 红色虚线为报警下限</span></div>
          <div class="card-extra xw-leg">${r.pipes.map((pp, i) => `<span><i style="background:${COLORS[i]}"></i>${esc(pp.name)} <b class="num">${pp.val.toFixed(2)}</b></span>`).join('')}</div></div>
        <div class="card-body">${xLineChart({ series: r.pipes.map((pp, i) => ({ name: pp.name, color: COLORS[i], data: pp.trend.slice(0, 23).concat([pp.val]) })), labels, lo: 0.35, h: 220, unit:' MPa', min:0, every:3 })}</div>
      </section>
      <section class="card xw-side">
        <div class="card-head"><div class="card-title">水池液位</div></div>
        <div class="card-body">${tankHTML}</div>
        <div class="card-head" style="border-top:1px solid var(--line-2)"><div class="card-title">阀门状态<span class="card-sub">信号阀 / 报警阀 / 电动阀</span></div></div>
        <div class="card-body">${valveHTML}</div>
      </section>
    </div>
    <div class="xw-row">
      <section class="card xw-cam">
        <div class="card-head"><div class="card-title">泵房实时画面<span class="card-sub">${cam ? esc(cam.name) + ' · ' + esc(cam.id) : '未绑定摄像机'}</span></div>
          <div class="card-extra">${cam ? `<button class="link-btn" data-action="video-open-cam" data-id="${cam.id}">${icon('maximize', 13)}视频汇聚中查看</button>` : ''}</div></div>
        <div class="card-body">${cam ? cctvFeedHTML({ scene:'pumproom', online: cam.online, live:true, ch: cam.id, title:`${r.site} · ${cam.name}`, sub: r.location }) : '<div class="empty-note">未绑定摄像机</div>'}</div>
      </section>
      <section class="card xw-logs">
        <div class="card-head"><div class="card-title">告警与运行记录<span class="count-pill red">${alarms.filter(a => a.status !== 'resolved').length}</span></div>
          <div class="card-extra">${opts.embed ? '' : `<button class="link-btn" data-action="goto-sub" data-module="water" data-sub="records">全部记录${icon('chevronRight', 13)}</button>`}</div></div>
        <div class="card-body">
          ${alarms.length ? `<div class="xw-al">${alarms.map(a => `<div class="xw-al-i" data-action="open-alarm" data-id="${a.id}">${levelBadge(a.level)}<span>${esc(a.title)}</span>${alarmStatusBadge(a.status)}</div>`).join('')}</div>` : ''}
          <div class="logs">${recs || '<div class="empty-note">暂无记录</div>'}</div>
        </div>
      </section>
    </div>
  </div>`;
}

/* ---------- 页面：水系统监测 ---------- */
function renderWaterPage(){
  const rooms = waterRoomsInScope();
  if(!rooms.find(r => r.id === state.ui.water.room) && rooms.length) state.ui.water.room = rooms[0].id;
  const cur = waterRoomById(state.ui.water.room);
  const pumps = rooms.flatMap(r => r.pumps.filter(p => p.type !== '稳压泵'));
  const pipes = rooms.flatMap(r => r.pipes);
  const okPipes = pipes.filter(p => p.val >= p.lo && p.val <= p.hi).length;
  const lowTanks = rooms.flatMap(r => r.tanks).filter(t => t.level < t.low).length;
  const wal = state.alarms.filter(a => a.module === 'water' && inScopeOf(a));
  const un = wal.filter(a => a.status !== 'resolved');
  const list = rooms.map(r => { const st = waterStatus(r); const is = waterIssues(r); const hyd = r.pipes.find(p => p.key === 'hyd') || r.pipes[0];
    return `<button class="xw-ri ${r.id === state.ui.water.room ? 'on' : ''} st-${st.key}" data-action="water-room" data-id="${r.id}">
      <div class="xw-ri-t"><b>${esc(r.site)}</b>${badge(st.label, st.tone)}</div>
      <div class="xw-ri-s">${esc(r.region)} · ${esc(r.name)}</div>
      <div class="xw-ri-m"><span>环网 <b class="num ${hyd.val < hyd.lo ? 'text-red' : ''}">${hyd.val.toFixed(2)}</b> MPa</span><span>水池 <b class="num ${r.tanks[0].level < r.tanks[0].low ? 'text-red' : ''}">${r.tanks[0].level.toFixed(2)}</b> m</span><span>泵 <b class="num">${r.pumps.filter(p => p.type !== '稳压泵' && pumpStatus(p).key !== 'fault').length}/${r.pumps.filter(p => p.type !== '稳压泵').length}</b></span></div>
      ${is.length ? `<div class="xw-ri-x">${icon('alert', 12)}${esc(is[0].text)}${is.length > 1 ? ` 等 ${is.length} 项` : ''}</div>` : ''}
    </button>`; }).join('');
  return `
  ${pageHead('FIRE WATER SYSTEM · YUNNAN', '消防水系统监测', '接入云南全省变电站消防泵房：消火栓泵 / 喷淋泵 / 稳压泵运行与电源状态、泵出口与环网压力、最不利点末端压力、消防水池与高位水箱液位、信号阀与报警阀状态；支持远程启停泵、手自动切换与月度启泵测试，异常自动生成报警进入报警中心与工作台待办。',
    `<button class="btn btn-ghost" data-action="goto-sub" data-module="water" data-sub="records">${icon('clipboard', 15)}运行记录</button>
     <button class="btn btn-primary" data-action="water-test" data-id="${cur ? cur.id : ''}">${icon('play', 15)}启泵测试</button>`)}
  <div class="stats">
    ${statCard('接入消防泵房', rooms.length, '座', `${esc(regionScopeLabel())} · 覆盖 ${new Set(rooms.map(r => r.region)).size} 个州市`, 'droplet', 'blue')}
    ${statCard('消防主 / 备泵', pumps.filter(p => pumpStatus(p).key !== 'fault').length, `/ ${pumps.length} 台`, `运行 ${pumps.filter(p => p.run).length} 台 · 故障 <b class="text-red">${pumps.filter(p => pumpStatus(p).key === 'fault').length}</b> 台`, 'fan', 'green', 'val-green')}
    ${statCard('管网压力达标', okPipes, `/ ${pipes.length} 路`, `达标率 <b>${fmtNum(pct(okPipes, pipes.length), 1)}%</b> · 下限 0.35 MPa`, 'gauge', 'cyan')}
    ${statCard('水池液位异常', lowTanks, '处', lowTanks ? '低于下限，需检查补水' : '全部正常', 'activity', lowTanks ? 'amber' : 'green', lowTanks ? 'val-amber' : '')}
    ${statCard('未闭环水系统告警', un.length, '条', `待处置 ${un.filter(a => a.status === 'active').length} · 处置中 ${un.filter(a => a.status === 'ack').length}`, 'bell', 'red', 'val-red')}
  </div>
  <div class="xw-layout">
    <aside class="card xw-list"><div class="card-head"><div class="card-title">消防泵房<span class="count-pill">${rooms.length}</span></div></div><div class="xw-list-b">${list || '<div class="empty-note">当前组织下无接入泵房</div>'}</div></aside>
    <div class="xw-main">${cur ? waterRoomPanelHTML(cur) : ''}</div>
  </div>`;
}
registerSub('water', 'monitor', renderWaterPage);

/* ---------- 页面：运行记录 ---------- */
function renderWaterRecordsPage(){
  const ui = state.ui.water;
  let rows = waterRoomsInScope().flatMap(r => r.records.map(x => Object.assign({ room:r }, x)));
  if(ui.recType !== 'all') rows = rows.filter(x => x.type === ui.recType);
  if(ui.recQ) rows = rows.filter(x => (x.text + x.room.site + x.by).includes(ui.recQ));
  rows.sort((a, b) => b.time.localeCompare(a.time));
  const types = ['all', '告警', '控制', '测试', '巡检', '维修'];
  return `
  ${pageHead('FIRE WATER SYSTEM · RECORDS', '消防水系统运行记录', '泵组远程启停、手自动切换、启泵测试、巡检与告警记录统一留痕，可按类型与关键字检索，支持导出。',
    `<button class="btn btn-ghost" data-action="goto-sub" data-module="water" data-sub="monitor">${icon('gauge', 15)}返回水系统监测</button><button class="btn btn-ghost" data-action="water-export">${icon('download', 15)}导出记录</button>`)}
  <section class="card">
    <div class="card-head"><div class="card-title">运行记录<span class="count-pill">${rows.length}</span></div>
      <div class="card-extra"><div class="tabs">${types.map(t => `<button class="tab ${ui.recType === t ? 'active' : ''}" data-action="water-rectype" data-value="${t}">${t === 'all' ? '全部' : t}</button>`).join('')}</div>
      <div class="input-wrap">${icon('search', 14)}<input class="input" id="water-q" data-input="water-q" placeholder="搜索站点 / 内容 / 人员" value="${esc(ui.recQ)}"></div></div></div>
    <div class="table-wrap"><table class="tbl"><thead><tr><th>时间</th><th>站点 / 泵房</th><th>类型</th><th>内容</th><th>操作人</th></tr></thead><tbody>
      ${rows.map(x => `<tr><td class="num nowrap">${esc(x.time)}</td><td><b>${esc(x.room.site)}</b><div class="cell-sub">${esc(x.room.name)}</div></td><td>${badge(x.type, { '告警':'b-red', '控制':'b-blue', '测试':'b-green', '巡检':'b-cyan', '维修':'b-amber' }[x.type] || 'b-gray')}</td><td>${esc(x.text)}</td><td>${esc(x.by)}</td></tr>`).join('') || emptyRow(5)}
    </tbody></table></div>
  </section>`;
}
registerSub('water', 'records', renderWaterRecordsPage);

/* ---------- 交互 ---------- */
onAction('water-room', el => { state.ui.water.room = el.dataset.id; renderView({ preserve:true }); });
onAction('water-rectype', el => { state.ui.water.recType = el.dataset.value; renderView({ preserve:true }); });
INPUT_HANDLERS['water-q'] = el => { state.ui.water.recQ = el.value; renderView({ preserve:true, focusId:'water-q' }); };
onAction('water-export', () => {
  const rows = state.waterRooms.flatMap(r => r.records.map(x => [x.time, r.site, r.name, x.type, x.text, x.by]));
  downloadCSV('消防水系统运行记录_2026-12-22.csv', ['时间', '站点', '泵房', '类型', '内容', '操作人'], rows);
  toast('运行记录已导出为 CSV。', 'success');
});
onAction('water-pump-open', el => { openDrawer({ type:'waterPump', room: el.dataset.room, pump: el.dataset.pump }); });
DRAWER_BUILDERS.waterPump = ctx => {
  const r = waterRoomById(ctx.room); const p = r && r.pumps.find(x => x.id === ctx.pump); if(!p) return null;
  const s = pumpStatus(p);
  return { eyebrow:'FIRE PUMP', title: p.name, sub:`${esc(r.site)} · ${esc(r.name)}`,
    body:`<div class="hero-block"><div class="hero-main"><div class="hero-name">${badge(s.label, s.tone)} ${badge(p.mode, p.mode === '自动' ? 'b-green' : 'b-amber')} ${badge(p.type, 'b-navy', false)}</div><div class="hero-meta">${esc(r.location)} · 额定功率 ${p.kw} kW</div></div></div>
      ${p.fault ? `<div class="note-box danger">${icon('alert', 15)}<div><b>故障：</b>${esc(p.fault)}</div></div>` : ''}
      <div class="section"><div class="section-title"><span class="st-left">运行参数</span></div><div class="info-grid">
        <div class="info-item"><div class="k">运行状态</div><div class="v">${s.label}</div></div><div class="info-item"><div class="k">电源</div><div class="v">${esc(p.power)}</div></div>
        <div class="info-item"><div class="k">运行电流</div><div class="v num">${p.run ? p.current + ' A' : '—'}</div></div><div class="info-item"><div class="k">流量</div><div class="v num">${p.run ? p.flow + ' L/s' : '—'}</div></div>
        <div class="info-item"><div class="k">电机温度</div><div class="v num">${p.temp} ℃</div></div><div class="info-item"><div class="k">累计运行</div><div class="v num">${p.hours} h</div></div>
        <div class="info-item"><div class="k">上次启泵测试</div><div class="v num">${esc(p.lastTest)}</div></div><div class="info-item"><div class="k">泵组角色</div><div class="v">${esc(p.role)}</div></div>
      </div></div>`,
    foot:`<button class="btn" data-action="close-drawer">关闭</button>${p.type === '稳压泵' ? '' : `<button class="btn btn-primary" data-action="water-pump-ctl" data-room="${r.id}" data-pump="${p.id}" data-op="${p.run ? 'stop' : 'start'}">${icon(p.run ? 'stop' : 'play', 14)}${p.run ? '远程停泵' : '远程启泵'}</button>`}` };
};
onAction('water-pump-ctl', el => {
  const r = waterRoomById(el.dataset.room); const p = r && r.pumps.find(x => x.id === el.dataset.pump); if(!p) return;
  const op = el.dataset.op;
  if(op === 'start' && pumpStatus(p).key === 'fault'){ toast(`${p.name} 电源${p.power}，无法远程启泵，请先排除电源故障。`, 'warn', '启泵被拦截'); return; }
  const txt = op === 'start' ? '远程启泵' : op === 'stop' ? '远程停泵' : `切换为${p.mode === '自动' ? '手动' : '自动'}`;
  openConfirm({ title:`${txt} · ${p.name}`, message:`${esc(r.site)} · ${esc(r.name)}<br>该指令将下发至泵组控制柜并记录操作人与时间，是否确认执行？`, okText:`确认${txt}`, tone: op === 'stop' ? 'danger' : 'info', iconName: op === 'mode' ? 'sliders' : 'play', onOk: () => {
    if(op === 'start'){ p.run = true; p.current = +(p.kw * 1.72).toFixed(1); p.flow = Math.round(p.kw * 0.9); waterRecalc(r); }
    else if(op === 'stop'){ p.run = false; p.current = 0; p.flow = 0; waterRecalc(r); }
    else p.mode = p.mode === '自动' ? '手动' : '自动';
    r.records.unshift({ time: nowStr(), type:'控制', text:`${p.name} ${txt}，指令回执成功`, by:'李明' });
    refreshAll(); toast(`${p.name} ${txt}指令已执行，控制柜回执成功。`, 'success', '指令已下发');
  } });
});
/* 泵组变化后重算管网压力（演示：主/备泵运行时压力恢复） */
function waterRecalc(r){
  const run = r.pumps.some(p => p.run && p.type === '消火栓泵');
  const okSource = r.pumps.filter(p => p.type === '消火栓泵').every(p => pumpStatus(p).key !== 'fault');
  r.pipes.forEach(pp => {
    if(pp.key === 'out') pp.val = run ? 0.62 : okSource ? 0.46 : pp.val;
    if(pp.key === 'hyd') pp.val = run ? 0.58 : okSource ? 0.44 : pp.val;
    if(pp.key === 'end') pp.val = run ? 0.21 : okSource ? 0.15 : pp.val;
  });
}
onAction('water-test', el => {
  const r = waterRoomById(el.dataset.id || state.ui.water.room); if(!r) return;
  openConfirm({ title:`启泵测试 · ${r.name}`, message:'依次手动启动消火栓主 / 备泵与喷淋主 / 备泵各 60 秒，检测出口压力与电流并自动生成测试记录。故障泵将被跳过并记录。', okText:'开始测试', tone:'info', iconName:'play', onOk: () => {
    const ok = r.pumps.filter(p => p.type !== '稳压泵' && pumpStatus(p).key !== 'fault');
    const bad = r.pumps.filter(p => pumpStatus(p).key === 'fault');
    ok.forEach(p => p.lastTest = TODAY);
    r.records.unshift({ time: nowStr(), type:'测试', text:`启泵测试完成：${ok.map(p => p.name).join('、')} 启动正常，出口压力 0.62 MPa${bad.length ? `；${bad.map(p => p.name).join('、')} 因电源故障未测试` : ''}`, by:'李明' });
    refreshAll(); toast(`启泵测试完成：${ok.length} 台正常${bad.length ? `，${bad.length} 台故障未测试` : ''}。`, bad.length ? 'warn' : 'success', '测试完成');
  } });
});

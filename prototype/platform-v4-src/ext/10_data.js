/* ============================================================
   扩展业务数据：消防水系统 / 视频点位 / 隐患 / 特殊作业 / 物资更换 / 巡检规划 / 排班方案
   全部挂在同一个 state 上，与原模块数据互相引用（站点、人员、物资、机器人、报警）
   ============================================================ */

/* ---------- 消防水系统：泵房 ---------- */
function mkPumps(seed, faults={}){
  const r = seededRand(seed);
  const P = (id, name, type, role, kw, run=false) => Object.assign({ id, name, type, role, kw, run, mode:'自动', power:'正常', current: run ? +(kw * 1.72).toFixed(1) : 0, flow: run ? Math.round(kw * 0.9) : 0, hours: 600 + Math.round(r() * 1800), lastTest: '2026-12-' + String(8 + Math.floor(r() * 12)).padStart(2, '0'), temp: 26 + Math.round(r() * 8) }, faults[id] || {});
  return [
    P('P1', '1# 消火栓主泵', '消火栓泵', '主泵', 45),
    P('P2', '2# 消火栓备用泵', '消火栓泵', '备用泵', 45),
    P('P3', '1# 自动喷淋主泵', '喷淋泵', '主泵', 37),
    P('P4', '2# 自动喷淋备用泵', '喷淋泵', '备用泵', 37),
    P('P5', '稳压泵（气压罐）', '稳压泵', '稳压', 5.5, true)
  ];
}
function mkTrend(seed, base, amp, n=24, dip){
  const r = seededRand(seed); const arr = [];
  for(let i = 0; i < n; i++){ let v = base + (r() - 0.5) * amp; if(dip && i >= dip[0]) v -= dip[1] * Math.min(1, (i - dip[0] + 1) / 3); arr.push(+v.toFixed(3)); }
  return arr;
}
const SEED_WATER_ROOMS = [
  {
    id:'WR-01', region:'大理州', site:'500kV 祥云变电站', name:'祥云变消防泵房', location:'站区北侧 · 消防泵房（地下一层）', camId:'VC-XY-PUMP',
    pumps: mkPumps(11, { P2:{ power:'缺相', mode:'自动', fault:'B 相电源缺相，备用泵无法自动投入' } }),
    pipes:[
      { key:'hyd', name:'消火栓环网压力', val:0.31, lo:0.35, hi:0.80, unit:'MPa', trend: mkTrend(3, 0.43, 0.04, 24, [19, 0.12]) },
      { key:'out', name:'泵出口总管压力', val:0.29, lo:0.35, hi:1.00, unit:'MPa', trend: mkTrend(5, 0.45, 0.05, 24, [19, 0.15]) },
      { key:'spr', name:'喷淋管网压力', val:0.42, lo:0.30, hi:0.80, unit:'MPa', trend: mkTrend(7, 0.42, 0.03) },
      { key:'end', name:'最不利点末端压力', val:0.12, lo:0.10, hi:0.50, unit:'MPa', trend: mkTrend(9, 0.15, 0.02, 24, [19, 0.03]) }
    ],
    tanks:[ { name:'消防水池', level:3.62, max:4.20, low:2.80, cap:540, unit:'m' }, { name:'屋顶高位水箱', level:2.18, max:2.50, low:1.50, cap:18, unit:'m' } ],
    valves:[ { name:'消火栓泵出口阀 V-01', state:'开', expect:'开' }, { name:'喷淋泵出口阀 V-02', state:'开', expect:'开' }, { name:'信号蝶阀 SV-03', state:'开', expect:'开' }, { name:'湿式报警阀 ZSFZ-1', state:'伺应', expect:'伺应' }, { name:'末端试水阀 MS-01', state:'关', expect:'关' }, { name:'水池进水电动阀 DV-01', state:'关', expect:'关' } ],
    jockeyStarts:9,
    records:[
      { time:'2026-12-22 15:12', type:'告警', text:'泵出口总管压力 0.29 MPa 低于下限 0.35 MPa；2# 消火栓备用泵 B 相缺相', by:'系统' },
      { time:'2026-12-22 15:10', type:'告警', text:'2# 消火栓备用泵控制柜电源监测：B 相电压 0V，缺相', by:'系统' },
      { time:'2026-12-22 09:00', type:'巡检', text:'泵房日常巡检：泵组外观正常、无渗漏，水池液位 3.65 m', by:'郭文博' },
      { time:'2026-12-15 10:20', type:'测试', text:'消防泵月度启泵测试：1#/2# 消火栓泵、1#/2# 喷淋泵手动启动正常，出口压力 0.62 MPa', by:'郭文博' }
    ]
  },
  {
    id:'WR-02', region:'昆明市', site:'500kV 草铺变电站', name:'草铺变消防泵房', location:'站区东北角 · 综合水泵房', camId:'VC-CP-PUMP',
    pumps: mkPumps(21),
    pipes:[
      { key:'hyd', name:'消火栓环网压力', val:0.46, lo:0.35, hi:0.80, unit:'MPa', trend: mkTrend(13, 0.46, 0.03) },
      { key:'out', name:'泵出口总管压力', val:0.48, lo:0.35, hi:1.00, unit:'MPa', trend: mkTrend(15, 0.48, 0.03) },
      { key:'spr', name:'喷淋管网压力', val:0.40, lo:0.30, hi:0.80, unit:'MPa', trend: mkTrend(17, 0.40, 0.03) },
      { key:'end', name:'最不利点末端压力', val:0.16, lo:0.10, hi:0.50, unit:'MPa', trend: mkTrend(19, 0.16, 0.02) }
    ],
    tanks:[ { name:'消防水池', level:2.64, max:4.00, low:2.80, cap:480, unit:'m' }, { name:'屋顶高位水箱', level:2.05, max:2.50, low:1.50, cap:18, unit:'m' } ],
    valves:[ { name:'消火栓泵出口阀 V-01', state:'开', expect:'开' }, { name:'喷淋泵出口阀 V-02', state:'开', expect:'开' }, { name:'信号蝶阀 SV-03', state:'开', expect:'开' }, { name:'湿式报警阀 ZSFZ-1', state:'伺应', expect:'伺应' }, { name:'水池进水电动阀 DV-01', state:'关', expect:'开' } ],
    jockeyStarts:6,
    records:[ { time:'2026-12-22 13:40', type:'告警', text:'消防水池液位 2.64 m 低于下限 2.80 m，进水电动阀未开启', by:'系统' }, { time:'2026-12-20 10:00', type:'测试', text:'月度启泵测试正常', by:'王林' } ]
  },
  {
    id:'WR-03', region:'曲靖市', site:'500kV 曲靖变电站', name:'曲靖变消防泵房', location:'主控楼西侧 · 消防泵房', camId:'VC-QJ-PUMP',
    pumps: mkPumps(31),
    pipes:[
      { key:'hyd', name:'消火栓环网压力', val:0.44, lo:0.35, hi:0.80, unit:'MPa', trend: mkTrend(23, 0.44, 0.06) },
      { key:'out', name:'泵出口总管压力', val:0.47, lo:0.35, hi:1.00, unit:'MPa', trend: mkTrend(25, 0.47, 0.05) },
      { key:'spr', name:'喷淋管网压力', val:0.39, lo:0.30, hi:0.80, unit:'MPa', trend: mkTrend(27, 0.39, 0.03) },
      { key:'end', name:'最不利点末端压力', val:0.15, lo:0.10, hi:0.50, unit:'MPa', trend: mkTrend(29, 0.15, 0.02) }
    ],
    tanks:[ { name:'消防水池', level:3.80, max:4.20, low:2.80, cap:520, unit:'m' } ],
    valves:[ { name:'消火栓泵出口阀 V-01', state:'开', expect:'开' }, { name:'信号蝶阀 SV-03', state:'开', expect:'开' }, { name:'湿式报警阀 ZSFZ-1', state:'伺应', expect:'伺应' } ],
    jockeyStarts:31,
    records:[ { time:'2026-12-22 11:05', type:'告警', text:'稳压泵 1 小时内启停 31 次，疑似管网渗漏或气压罐失压', by:'系统' } ]
  },
  {
    id:'WR-04', region:'玉溪市', site:'500kV 玉溪变电站', name:'玉溪变消防泵房', location:'站区南侧 · 消防泵房', camId:'VC-YX-PUMP',
    pumps: mkPumps(41),
    pipes:[
      { key:'hyd', name:'消火栓环网压力', val:0.45, lo:0.35, hi:0.80, unit:'MPa', trend: mkTrend(33, 0.45, 0.03) },
      { key:'out', name:'泵出口总管压力', val:0.47, lo:0.35, hi:1.00, unit:'MPa', trend: mkTrend(35, 0.47, 0.03) },
      { key:'spr', name:'喷淋管网压力', val:0.41, lo:0.30, hi:0.80, unit:'MPa', trend: mkTrend(37, 0.41, 0.03) },
      { key:'end', name:'最不利点末端压力', val:0.17, lo:0.10, hi:0.50, unit:'MPa', trend: mkTrend(39, 0.17, 0.02) }
    ],
    tanks:[ { name:'消防水池', level:3.92, max:4.20, low:2.80, cap:500, unit:'m' } ],
    valves:[ { name:'消火栓泵出口阀 V-01', state:'开', expect:'开' }, { name:'信号蝶阀 SV-03', state:'开', expect:'开' } ],
    jockeyStarts:5, records:[ { time:'2026-12-21 09:30', type:'巡检', text:'泵房日常巡检正常', by:'李强' } ]
  },
  {
    id:'WR-05', region:'红河州', site:'500kV 红河变电站', name:'红河变消防泵房', location:'站区西北角 · 消防泵房', camId:'VC-HH-PUMP',
    pumps: mkPumps(51),
    pipes:[
      { key:'hyd', name:'消火栓环网压力', val:0.43, lo:0.35, hi:0.80, unit:'MPa', trend: mkTrend(43, 0.43, 0.03) },
      { key:'out', name:'泵出口总管压力', val:0.46, lo:0.35, hi:1.00, unit:'MPa', trend: mkTrend(45, 0.46, 0.03) },
      { key:'spr', name:'喷淋管网压力', val:0.38, lo:0.30, hi:0.80, unit:'MPa', trend: mkTrend(47, 0.38, 0.03) },
      { key:'end', name:'最不利点末端压力', val:0.14, lo:0.10, hi:0.50, unit:'MPa', trend: mkTrend(49, 0.14, 0.02) }
    ],
    tanks:[ { name:'消防水池', level:3.55, max:4.00, low:2.80, cap:460, unit:'m' } ],
    valves:[ { name:'消火栓泵出口阀 V-01', state:'开', expect:'开' }, { name:'信号蝶阀 SV-03', state:'开', expect:'开' } ],
    jockeyStarts:4, records:[ { time:'2026-12-21 10:10', type:'测试', text:'月度启泵测试正常', by:'杨洪' } ]
  },
  {
    id:'WR-06', region:'大理州', site:'220kV 弥渡变电站', name:'弥渡变消防泵房', location:'主控楼北侧 · 消防泵房', camId:'VC-MD-PUMP',
    pumps: mkPumps(61),
    pipes:[
      { key:'hyd', name:'消火栓环网压力', val:0.41, lo:0.35, hi:0.80, unit:'MPa', trend: mkTrend(53, 0.41, 0.03) },
      { key:'out', name:'泵出口总管压力', val:0.44, lo:0.35, hi:1.00, unit:'MPa', trend: mkTrend(55, 0.44, 0.03) },
      { key:'end', name:'最不利点末端压力', val:0.13, lo:0.10, hi:0.50, unit:'MPa', trend: mkTrend(57, 0.13, 0.02) }
    ],
    tanks:[ { name:'消防水池', level:3.40, max:4.00, low:2.80, cap:360, unit:'m' } ],
    valves:[ { name:'消火栓泵出口阀 V-01', state:'开', expect:'开' }, { name:'信号蝶阀 SV-03', state:'开', expect:'开' } ],
    jockeyStarts:3, records:[ { time:'2026-12-20 09:40', type:'巡检', text:'泵房日常巡检正常', by:'段勇' } ]
  }
];
state.waterRooms = clone(SEED_WATER_ROOMS);
state.ui.water = { room:'WR-01', recQ:'', recType:'all' };
const waterRoomById = id => state.waterRooms.find(r => r.id === id);

/* 消防水系统告警：进入统一报警清单（报警中心、工作台、总览同源） */
state.alarms.unshift(
  { id:'ALM-WAT-001', module:'water', subtype:'pump', level:'critical', title:'祥云变消防泵房 2# 消火栓备用泵电源缺相，泵出口总管压力低',
    detail:'15:10 备用泵控制柜 B 相电压 0V（缺相），15:12 泵出口总管压力降至 0.29 MPa、消火栓环网压力 0.31 MPa，均低于 0.35 MPa 下限；主泵故障时备用泵无法自动投入，需现场核实。',
    location:'500kV 祥云变电站 · 消防泵房（地下一层）', time:'2026-12-22 15:12', status:'active', handler:null, ackAt:null, resolvedAt:null,
    sourceId:'WR-01', sourceKind:'room', region:'大理州', site:'500kV 祥云变电站', records:[] },
  { id:'ALM-WAT-002', module:'water', subtype:'level', level:'major', title:'草铺变消防水池液位 2.64 m 低于下限，进水电动阀未开启',
    detail:'消防水池液位持续下降至 2.64 m（下限 2.80 m，有效储水约 317 m³），进水电动阀 DV-01 处于关闭状态，自动补水未启动。',
    location:'500kV 草铺变电站 · 综合水泵房', time:'2026-12-22 13:40', status:'active', handler:null, ackAt:null, resolvedAt:null,
    sourceId:'WR-02', sourceKind:'room', region:'昆明市', site:'500kV 草铺变电站', records:[] },
  { id:'ALM-WAT-003', module:'water', subtype:'jockey', level:'minor', title:'曲靖变稳压泵 1 小时内启停 31 次',
    detail:'稳压泵启停频次超出阈值（≤ 10 次/小时），疑似管网渗漏或气压罐失压，建议现场排查。',
    location:'500kV 曲靖变电站 · 消防泵房', time:'2026-12-22 11:05', status:'ack', handler:'郭文博', ackAt:'2026-12-22 11:20', ackNote:'已安排运维班排查管网。', resolvedAt:null,
    sourceId:'WR-03', sourceKind:'room', region:'曲靖市', site:'500kV 曲靖变电站', records:[{ time:'2026-12-22 11:20:10', node:'ack', title:'处置受理', by:'郭文博', note:'已安排运维班排查管网。' }] }
);

/* ---------- 视频汇聚：点位目录（原周界摄像头 + 门禁道闸 + 泵房 / 仓库 / 消控室 + 各站点位） ---------- */
const VIDEO_EXTRA = [
  { id:'VC-XY-PUMP', name:'消防泵房全景球机', region:'大理州', site:'500kV 祥云变电站', area:'消防泵房', scene:'pumproom', ptz:true, online:true, model:'DS-2DE4A425IW', ip:'10.36.12.121' },
  { id:'VC-XY-FCR', name:'消防控制室监控', region:'大理州', site:'500kV 祥云变电站', area:'主控楼 1F 消防控制室', scene:'door', ptz:false, online:true, model:'DS-2CD3T47', ip:'10.36.12.122' },
  { id:'VC-XY-CBL', name:'电缆夹层球机', region:'大理州', site:'500kV 祥云变电站', area:'主控楼 1F 电缆夹层', scene:'firelane', ptz:true, online:true, model:'DS-2DE4A425IW', ip:'10.36.12.123' },
  { id:'VC-XY-WH', name:'综合仓库内景', region:'大理州', site:'500kV 祥云变电站', area:'综合仓库', scene:'warehouse', ptz:false, online:true, model:'DS-2CD3T47', ip:'10.36.12.124' },
  { id:'VC-XY-YARD', name:'主变区全景球机', region:'大理州', site:'500kV 祥云变电站', area:'1号 / 2号主变区', scene:'yard', ptz:true, online:true, model:'DS-2DF8C442', ip:'10.36.12.125' }
];
function buildVideoCams(){
  const list = [];
  /* 祥云变：周界摄像头（原台账，保留原调用） */
  state.cameras.forEach(c => { const seg = segmentById(c.segmentId); list.push({ id:c.id, name:c.name, region:'大理州', site:'500kV 祥云变电站', area: seg ? seg.name : '周界', scene:'perimeter', ptz:c.ptz, online:c.online, model:c.model, ip:c.ip, legacy:true, cam:c, seg, video: perimeterVideoKey(c, seg) }); });
  /* 祥云变：门禁道闸点位（原设备台账） */
  state.devices.forEach(d => { list.push({ id:'VC-' + d.id, name:d.name + '摄像机', region:'大理州', site:'500kV 祥云变电站', area:d.location, scene: cctvSceneOfDevice(d), ptz:false, online: d.status === '在线', model:'DS-2CD7A47', ip:d.ip.replace('.31.', '.40.').replace('.32.', '.41.'), legacy:true, device:d, video: d.category === '道闸' ? 'videoBarrier' : 'videoGate' }); });
  VIDEO_EXTRA.forEach(v => list.push(Object.assign({}, v)));
  /* 其余站点：每站 4 路标准点位 + 泵房点位 */
  let n = 0;
  YN_REGIONS.forEach(r => r.sites.forEach(s => {
    if(s.name === '500kV 祥云变电站') return;
    n++;
    const pre = 'VC-' + s.id.replace('S-', '');
    const off = n % 9 === 4;
    list.push({ id: pre + '-G', name:'大门人员通道', region:r.name, site:s.name, area:'大门', scene:'gate', ptz:false, online:true, model:'DS-2CD7A47', ip:`10.${40 + n}.12.11`, video: n % 2 ? 'videoGate' : '' });
    list.push({ id: pre + '-B', name:'车辆道闸', region:r.name, site:s.name, area:'物流门', scene:'barrier', ptz:false, online:!off, model:'DS-2CD7A47', ip:`10.${40 + n}.12.12`, video: n % 3 === 0 ? 'videoBarrier' : '' });
    list.push({ id: pre + '-P', name:'周界球机', region:r.name, site:s.name, area:'站区周界', scene:'perimeter', ptz:true, online:true, model:'DS-2DE7S425', ip:`10.${40 + n}.12.13`, video: ['videoPerimeterSubstation', 'videoPerimeterFence', 'videoPerimeterBarbed'][n % 3] });
    list.push({ id: pre + '-Y', name:'主变区全景', region:r.name, site:s.name, area:'主变区', scene:'yard', ptz:true, online:true, model:'DS-2DF8C442', ip:`10.${40 + n}.12.14` });
    const wr = state.waterRooms.find(w => w.site === s.name);
    if(wr) list.push({ id: wr.camId, name:'消防泵房球机', region:r.name, site:s.name, area: wr.location, scene:'pumproom', ptz:true, online:true, model:'DS-2DE4A425IW', ip:`10.${40 + n}.12.21` });
  }));
  return list;
}
let VIDEO_CACHE = null;
function videoCams(){ if(!VIDEO_CACHE) VIDEO_CACHE = buildVideoCams(); VIDEO_CACHE.forEach(v => { if(v.cam) v.online = v.cam.online !== false; if(v.device) v.online = v.device.status === '在线'; }); return VIDEO_CACHE; }
const videoCamById = id => videoCams().find(c => c.id === id);
state.ui.video = { layout:4, wins:[], sel:0, region:'大理州', site:'500kV 祥云变电站', treeOpen:{ '大理州':true }, ptz:{}, q:'', pb:{ cam:'VC-XY-PUMP', time:'2026-12-22 15:10', playing:false, speed:1 } };
state.snapshots = [];

/* ---------- 隐患治理 ---------- */
const HAZARD_STEPS = ['隐患登记评估', '整改派单', '整改实施', '整改验收', '销号归档'];
const SEED_HAZARDS = [
  { id:'HZ-2026-118', title:'重点单位消防管理问题督办：消防控制室值班记录缺失、灭火器过期 6 具', region:'昆明市', site:'500kV 草铺变电站', location:'主控楼 1F 消防控制室', category:'消防管理', level:'较大', source:'监管督查', finder:'孙晓梅', foundAt:'2026-12-19 10:20', unit:'草铺变运维班', owner:'王林', deadline:'2026-12-26', step:1, supervise:true,
    desc:'省公司专项督查发现：消防控制室 12 月 10—18 日值班记录缺失 4 班次；1F 走廊 6 具 4kg 干粉灭火器超过有效期；要求限期整改并督办闭环。', records:[{ time:'2026-12-19 10:20', step:0, title:'隐患登记评估', by:'孙晓梅', note:'督查发现，定级「较大」，列入督办清单。' }], photos:[] },
  { id:'HZ-2026-121', title:'消防隐患整改结果复核：220kV 弥渡变电缆沟防火封堵缺损', region:'大理州', site:'220kV 弥渡变电站', location:'10kV 配电室电缆沟出口', category:'消防设施', level:'一般', source:'巡检发现', finder:'周明', foundAt:'2026-12-16 14:05', unit:'弥渡变运维班', owner:'段勇', deadline:'2026-12-23', step:3,
    desc:'电缆沟出口防火封堵缺损约 0.3 ㎡，存在火灾蔓延风险。整改班组已完成封堵并提交整改结果，待复核验收。',
    records:[{ time:'2026-12-16 14:05', step:0, title:'隐患登记评估', by:'周明', note:'定级一般隐患。' }, { time:'2026-12-16 16:30', step:1, title:'整改派单', by:'孙晓梅', note:'指派弥渡变运维班 段勇，时限 12-23。' }, { time:'2026-12-21 17:10', step:2, title:'整改实施', by:'段勇', note:'已采用有机防火堵料完成封堵，厚度 ≥ 250mm，附整改照片 2 张。' }], photos:[] },
  { id:'HZ-2026-124', title:'GIS 室 SF6 泄漏报警装置探头失效', region:'大理州', site:'500kV 祥云变电站', location:'500kV GIS室', category:'安防监测', level:'较大', source:'报警转隐患', finder:'刘思远', foundAt:'2026-12-21 09:30', unit:'祥云变检修班', owner:'周明', deadline:'2026-12-25', step:2,
    desc:'GIS 室 3 号 SF6 / O2 监测探头连续 6 小时数据无变化，校验判定失效，需更换探头。', records:[{ time:'2026-12-21 09:30', step:0, title:'隐患登记评估', by:'刘思远', note:'' }, { time:'2026-12-21 10:05', step:1, title:'整改派单', by:'孙晓梅', note:'指派祥云变检修班。' }], photos:[] },
  { id:'HZ-2026-109', title:'消防通道被施工材料占用', region:'大理州', site:'500kV 祥云变电站', location:'主控楼北侧消防通道', category:'消防通道', level:'一般', source:'视频巡查', finder:'李明', foundAt:'2026-12-12 11:00', unit:'外协施工单位', owner:'李文斌', deadline:'2026-12-14', step:5, closedAt:'2026-12-14 09:40',
    desc:'电缆盘与砂浆堆放占用消防通道约 12 m。', records:[{ time:'2026-12-12 11:00', step:0, title:'隐患登记评估', by:'李明', note:'' }, { time:'2026-12-12 11:20', step:1, title:'整改派单', by:'李明', note:'' }, { time:'2026-12-13 16:00', step:2, title:'整改实施', by:'李文斌', note:'已清理。' }, { time:'2026-12-14 09:10', step:3, title:'整改验收', by:'郭文博', note:'复核通过。' }, { time:'2026-12-14 09:40', step:4, title:'销号归档', by:'孙晓梅', note:'' }], photos:[] },
  { id:'HZ-2026-126', title:'主控楼 2F 应急照明灯 4 盏失效', region:'玉溪市', site:'500kV 玉溪变电站', location:'主控楼 2F 走廊', category:'消防设施', level:'一般', source:'巡检发现', finder:'李强', foundAt:'2026-12-22 09:40', unit:'玉溪变运维班', owner:'李强', deadline:'2026-12-28', step:0,
    desc:'应急照明自检发现 4 盏灯具蓄电池失效，断电后照明时间不足 30 分钟。', records:[], photos:[] }
];
state.hazards = clone(SEED_HAZARDS);
state.ui.hazard = { step:'all', level:'all', q:'' };
const hazardById = id => state.hazards.find(h => h.id === id);

/* ---------- 特殊作业许可（动火 / 受限空间 / 高处） ---------- */
const WORK_STEPS = ['作业申请', '安全措施核查', '作业审批', '作业监护', '完工验收', '许可归档'];
const SEED_WORKS = [
  { id:'WP-20261222-036', type:'一级动火', title:'电缆夹层电缆支架切割与焊接（一级动火）', region:'大理州', site:'500kV 祥云变电站', location:'主控楼 1F 电缆夹层', camId:'VC-XY-CBL',
    company:'云南送变电工程有限公司', applicant:'李文斌', people:4, planStart:'2026-12-23 09:00', planEnd:'2026-12-23 17:00', step:1,
    crew:[['陈国华', '焊工（外协负责人）', '熔化焊接与热切割作业证', '2028-06-30'], ['王建', '焊工', '熔化焊接与热切割作业证', '2027-09-12'], ['李志强', '辅助工', '安全培训合格证', '2027-03-01'], ['赵磊', '辅助工', '安全培训合格证', '2027-03-01']],
    content:'更换锈蚀电缆支架 6 组，涉及角钢切割与电焊作业；作业点 5 m 范围内有 10kV 电缆及消防探测器。',
    measures:['作业点 10 m 范围内可燃物清理', '配置 4kg 干粉灭火器 2 具、灭火毯 1 块', '临近电缆加装防火隔离毯', '电缆夹层感烟探测器临时屏蔽（作业期间）并专人值守', '动火前气体检测合格', '设专职监护人，作业结束留守 30 分钟'],
    records:[{ time:'2026-12-22 10:30', step:0, title:'作业申请', by:'李文斌', note:'申请一级动火作业，作业 4 人，持焊工证 2 人。' }], photos:[] },
  { id:'WP-20261222-031', type:'受限空间', title:'消防水池检修（受限空间作业）', region:'大理州', site:'220kV 弥渡变电站', location:'消防泵房 · 消防水池', camId:'VC-MD-PUMP',
    company:'大理供电局检修班', applicant:'段勇', people:3, planStart:'2026-12-22 14:00', planEnd:'2026-12-22 18:00', step:3, guardian:'郭文博', approvedBy:'孙晓梅', gas:{ o2:'20.8', lel:'0', co:'0', h2s:'0' },
    crew:[['段勇', '检修工（负责人）', '有限空间作业证', '2027-11-20'], ['杨帆', '检修工', '有限空间作业证', '2027-05-02'], ['马俊', '辅助工', '安全培训合格证', '2027-08-15']],
    content:'消防水池放空后清淤与内壁防腐检查。', measures:['作业前通风 30 分钟', '气体检测合格（O2 19.5%~23.5%）', '入口设专人监护、配备正压式空气呼吸器', '设置警示围栏'],
    records:[{ time:'2026-12-21 16:00', step:0, title:'作业申请', by:'段勇', note:'' }, { time:'2026-12-22 09:20', step:1, title:'安全措施核查', by:'郭文博', note:'措施落实，气体检测合格。' }, { time:'2026-12-22 10:00', step:2, title:'作业审批', by:'孙晓梅', note:'同意作业。' }], photos:[] },
  { id:'WP-20261220-022', type:'二级动火', title:'主控楼屋面防水卷材热熔施工', region:'昆明市', site:'500kV 草铺变电站', location:'主控楼屋面', camId:'',
    company:'昆明建工', applicant:'张伟', people:5, planStart:'2026-12-20 09:00', planEnd:'2026-12-20 16:00', step:6, closedAt:'2026-12-20 17:10',
    content:'屋面 SBS 卷材热熔铺贴。', measures:['配置灭火器 4 具', '设专职监护人'], records:[], photos:[] }
];
state.works = clone(SEED_WORKS);
state.ui.work = { step:'all', type:'all', q:'' };
const workById = id => state.works.find(w => w.id === id);

/* ---------- 物资临期更换（与物资台账联动） ---------- */
const MATX_STEPS = ['更换申请', '出库更换', '验收确认', '更换归档'];
state.matx = [
  { id:'MX-20261222-01', materialId: (state.materials.find(m => /应急照明|照明/.test(m.name)) || state.materials.find(m => materialFlags(m).some(f => f.key === 'expiring')) || state.materials[0]).id,
    title:'应急照明物资临期更换确认', qty:12, region:'大理州', site:'500kV 祥云变电站', step:0, applicant:'何丽', reason:'物资将于有效期前 30 天内到期，按规则发起临期更换', records:[], photos:[] }
];
const matxById = id => state.matx.find(x => x.id === id);

/* ---------- 智能巡检任务规划（下发后进入巡检任务台账） ---------- */
const PLAN_STEPS = ['任务规划', '规划审核', '任务下发', '规划归档'];
state.inspPlans = [
  { id:'IP-20261222-01', title:'变电站设备智能巡检任务规划（明日全站例行巡检）', region:'大理州', site:'500kV 祥云变电站', step:0, planner:'刘思远',
    date:'2026-12-23', robotId: (state.robots.find(r => r.type === 'dog') || state.robots[0]).id, area:'1号 / 2号主变区 · 500kV GIS室', points:120, start:'09:00', end:'10:30', items:['红外测温', '表计读数', '渗漏油识别', '异物识别'], records:[] }
];
const inspPlanById = id => state.inspPlans.find(x => x.id === id);

/* ---------- 外协人员入场准入（门禁报备审核，WB-003） ---------- */
state.tempStaff.push({
  id:'TP-07', name:'陈国华', company:'云南某工程服务有限公司', reason:'主控楼电缆夹层电缆支架更换（配合动火作业 WP-20261222-036）', phone:'139****2207',
  idNo:'5301**********1129', startDate:'2026-12-23', endDate:'2026-12-25', zones:['F-01'], escort:'刘思远', credential:'临时 IC 卡', code:'TP-2026-1226', gate:'南门访客通道', plate:'—',
  approvedBy:'', review:'pending', members:3, certs:'焊工证 2 本（有效）· 安全培训合格证 3 本', note:'外协施工人员 3 人，作业期间须全程陪同。',
  reviewLogs:[{ time:'2026-12-22 14:20', by:'陈国华（外协单位）', action:'提交报备', note:'外协施工人员 3 人入场申请，附身份证、特种作业证与安全培训记录。' }]
});

/* ---------- 值班值守排班方案（WB-011）：组织资源树 ---------- */
const DUTY_TREE = [
  { id:'ORG-YN', name:'云南电网有限责任公司', kind:'公司', children:[
    { id:'ORG-DL', name:'大理供电局', kind:'单位', children:[
      { id:'ORG-XY', name:'500kV 祥云变电站', kind:'场所', children:[
        { id:'DU-XY-FCR', name:'消防控制室', kind:'值守单元', post:'POST-05', teams:['消控一班', '消控二班', '消控三班', '消控四班'], people:['PER-014', 'PER-021', 'PER-022', 'PER-023', 'PER-024'] },
        { id:'DU-XY-SEC', name:'安防监控室', kind:'值守单元', post:'POST-04', teams:['安防一班', '安防二班', '安防三班'], people:['PER-016', 'PER-017', 'PER-018', 'PER-019'] }
      ]},
      { id:'ORG-MD', name:'220kV 弥渡变电站', kind:'场所', children:[
        { id:'DU-MD-FCR', name:'消防控制室', kind:'值守单元', post:'POST-05', teams:['消控一班', '消控二班', '消控三班'], people:['PER-014', 'PER-021', 'PER-022'] }
      ]}
    ]},
    { id:'ORG-KM', name:'昆明供电局', kind:'单位', children:[
      { id:'ORG-CP', name:'500kV 草铺变电站', kind:'场所', children:[
        { id:'DU-CP-FCR', name:'消防控制室', kind:'值守单元', post:'POST-05', teams:['消控一班', '消控二班', '消控三班', '消控四班'], people:['PER-014', 'PER-021', 'PER-022'] }
      ]}
    ]}
  ]}
];
function dutyNode(id, nodes=DUTY_TREE, path=[]){ for(const n of nodes){ const p = path.concat(n); if(n.id === id) return { node:n, path:p }; if(n.children){ const r = dutyNode(id, n.children, p); if(r) return r; } } return null; }
const SHIFT_PLAN_STEPS = ['排班需求确认', '排班方案生成', '排班方案审核', '排班发布', '排班归档'];
state.shiftPlans = [
  { id:'SP-20261222-01', title:'消防控制室值班值守排班方案编制与审核', region:'大理州', site:'500kV 祥云变电站', unitId:'DU-XY-FCR', system:'four-three', start:'2026-12-23', days:7, step:0, planner:'李明', plan:null, records:[] }
];
const shiftPlanById = id => state.shiftPlans.find(x => x.id === id);

/* ---------- 三班二倒（新增班制） ---------- */
SHIFT_DEFS.push({ code:'白班', time:'08:00 - 20:00', cls:'sh-1' }, { code:'长夜班', time:'20:00 - 08:00', cls:'sh-3' });
SHIFT_SYSTEMS.splice(1, 0, {
  code:'three-two', name:'三班二倒', tag:'两班运转 · 12 小时一班',
  cycle:'白班 → 长夜班 → 休息',
  desc:'3 个班组按「白班 → 长夜班 → 休息」循环轮转，12 小时一班；消防控制室每日白班 + 长夜班各 1 人（持有效消防证），微型消防站常白班；安保门岗按早班 / 中班隔日轮换。',
  postsText:'岗位班次：安保 4 门岗（早班 / 中班） · 消防控制室（白班 + 长夜班） · 微型消防站（常白班）',
  slots: 7
});
SHIFT_SYSTEMS.forEach(s => { if(s.code === 'four-two') s.name = '四班二倒'; });
const _baseAiShiftPlan = aiShiftPlan;
window.aiShiftPlan = function(opts){
  opts = opts || {};
  if(opts.system !== 'three-two'){
    const pl = _baseAiShiftPlan(opts);
    if(opts.system === 'four-three'){ const n = responders().filter(p => personCategory(p) === 'fire' && scheduleEligible(p).ok && fireCertOK(p, certInfo(p))).length; if(n && n < 4) pl.warnings.unshift(`四班三倒需 4 人按「早 → 中 → 夜 → 休」轮转，当前持证可排仅 ${n} 人，无法安排轮休；建议改用「三班二倒」或完成证书复审后重新生成。`); }
    return pl;
  }
  const plan = _baseAiShiftPlan(Object.assign({}, opts, { system:'four-two' }));
  const sys = SHIFT_SYSTEMS.find(s => s.code === 'three-two');
  const roomPool = responders().filter(p => personCategory(p) === 'fire' && scheduleEligible(p).ok && fireCertOK(p, certInfo(p)));
  plan.rows = plan.rows.filter(r => r.postId !== 'POST-05');
  plan.gaps = plan.gaps.filter(g => g.postId !== 'POST-05');
  plan.dates.forEach((date, di) => {
    /* 三人一组循环：第 i 天 白班 = pool[i%3]，长夜班 = pool[(i+2)%3]，第三人休息 */
    const n = roomPool.length;
    if(n){
      const day = roomPool[di % n], night = roomPool[(di + 2) % n];
      plan.rows.push({ id:'AI-D' + di, postId:'POST-05', date, staffId: day.id, shift:'白班', note:'AI 一键排班 · 三班二倒（白班）' });
      if(night && night.id !== day.id) plan.rows.push({ id:'AI-N' + di, postId:'POST-05', date, staffId: night.id, shift:'长夜班', note:'AI 一键排班 · 三班二倒（长夜班）' });
      else plan.gaps.push({ date, postId:'POST-05', shift:'长夜班' });
    } else { plan.gaps.push({ date, postId:'POST-05', shift:'白班' }, { date, postId:'POST-05', shift:'长夜班' }); }
  });
  plan.system = 'three-two'; plan.systemName = sys.name; plan.systemMeta = sys;
  plan.stats.total = plan.rows.length; plan.stats.gap = plan.gaps.length; plan.stats.expected = plan.dates.length * sys.slots;
  plan.warnings = plan.warnings.filter(w => !/消防岗位每日需|四班三倒/.test(w));
  if(roomPool.length < 3) plan.warnings.push(`三班二倒要求消防控制室 3 人循环值守并持有效消防证，当前可排仅 ${roomPool.length} 人，存在人员缺口。`);
  return plan;
};

/* ---------- 工作台已办记录（每次环节提交写入一条，已办详情据此回看） ---------- */
state.wbDone = [
  { id:'DN-001', time:'2026-12-22 14:36', kind:'alarm', refId:'ALM-PER-003', stage:'处置受理', title:'王海涛 高处作业证 45 天后到期', scene:'S03', by:'李明', note:'已受理，转人员持证处置流程。', form:{} },
  { id:'DN-002', time:'2026-12-22 11:20', kind:'alarm', refId:'ALM-WAT-003', stage:'现场核实', title:'曲靖变稳压泵 1 小时内启停 31 次', scene:'S02', by:'郭文博', note:'已安排运维班排查管网。', form:{} },
  { id:'DN-003', time:'2026-12-14 09:40', kind:'hazard', refId:'HZ-2026-109', stage:'销号归档', title:'消防通道被施工材料占用', scene:'S06', by:'孙晓梅', note:'隐患销号归档。', form:{}, final:true },
  { id:'DN-004', time:'2026-12-20 17:10', kind:'work', refId:'WP-20261220-022', stage:'许可归档', title:'主控楼屋面防水卷材热熔施工', scene:'S05', by:'孙晓梅', note:'作业完工验收合格，许可归档。', form:{}, final:true }
];
state.ui.wb = { tab:'all', scene:'all', q:'', level:'all', handling:null, cap:'form', doneQ:'', doneKind:'all', notice:null, sort:'level' };

/* ---------- WB-007：周界入侵联动执行失败人工接管（安消联动响应场景） ---------- */
state.alarms.unshift({ id:'ALM-PZ-LK01', module:'perimeter', subtype:'intrusion', level:'critical', scene:'S07',
  title:'东围墙北段周界入侵联动执行失败，需人工接管', detail:'15:20 振动光纤报警触发「周界入侵联动预案」，其中「球机联动转向 CAM-01 预置位 2」与「声光驱离」2 个动作执行失败（设备回执超时），需值班长人工接管：远程调用球机核查并手动执行驱离。',
  location:'500kV 祥云变电站 · 东侧围墙北段 K0+120', time:'2026-12-22 15:20', status:'active', handler:null, ackAt:null, resolvedAt:null, sourceId:'PZ-01', sourceKind:'segment', region:'大理州', site:'500kV 祥云变电站', records:[] });

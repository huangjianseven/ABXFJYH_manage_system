// v3 监测数据：一张图图层设备状态 + 7 个专业分系统的场所级结构（确定性生成，与事件 E_ESS / E_WATER / E_PERIM / E_WH 保持一致）
import {SITES,EMG,NOW,ago,name,mulberry32,camerasOf} from '../store.js';
import {E_ESS,E_WATER,E_PERIM,E_WH} from '../cases.js';
import {LAYERS} from './mk.js';
export const pad=n=>String(n).padStart(2,'0');
const R=s=>mulberry32(7000+s.id*13);
/* ---------- 事件场所的设备状态与事件一致 ---------- */
const bump=(s,k,f='alarm',n=1)=>{const d=s.dev[k];if(!d)return;if(d[f]<n){d[f]=n;d.on=d.tot-d.alarm-d.fault-d.shield-d.off}};
SITES.forEach(x=>{const d=x.dev['火灾报警'];if(x!==EMG&&d&&d.alarm&&x.id%5!==0){d.fault+=d.alarm;d.alarm=0}});
bump(E_WATER.site,'消防水');bump(E_PERIM.site,'周界围栏');bump(E_WH.site,'电气火灾');bump(EMG,'火灾报警','alarm',2);
/* ---------- 一张图：各图层设备状态 ---------- */
function keyDev(s){if(s._kd)return s._kd;const r=R(s);const tot=4+Math.floor(r()*10);const alarm=s===EMG?1:r()<.08?1:0,fault=r()<.15?1:0,shield=r()<.08?1:0,off=r()<.1?1:0;return s._kd={tot,alarm,fault,shield,off,on:tot-alarm-fault-shield-off}}
export function devOf(s,lk){const L=LAYERS.find(l=>l.k===lk);const z={tot:0,on:0,alarm:0,fault:0,shield:0,off:0,unk:0};
  L.dev.forEach(k=>{const d=k==='重点部位'?keyDev(s):s.dev[k];if(!d)return;['tot','on','alarm','fault','shield','off'].forEach(f=>z[f]+=d[f])});
  if(lk==='access'&&s.id%23===5&&z.tot){z.unk=2;z.on=Math.max(0,z.on-2)}return z}
const ORD=['alarm','fault','off','unk','shield','on'];
export function siteSt(s,ls,sts){let best=null;ls.forEach(k=>{const d=devOf(s,k);if(!d.tot)return;ORD.forEach(f=>{if(d[f]>0&&sts.has(f)&&(best==null||ORD.indexOf(f)<ORD.indexOf(best)))best=f})});return best}
export const hasLayer=(s,k)=>devOf(s,k).tot>0;
/* ---------- 消防主机 ---------- */
const PT=['感烟探测器','感温探测器','手动报警按钮','声光报警器','输入模块','输出模块','排烟阀','送风阀','广播模块','防火卷帘','消火栓按钮'];
export function fireOf(s){if(s._fire)return s._fire;const r=R(s),d=s.dev['火灾报警'];const nh=d.tot>140?2:1;const hosts=[];
  const fires=d.alarm,faults=d.fault,shields=d.shield;let fi=0,fa=0,sh=0;
  for(let h=0;h<nh;h++){const loops=[];const nl=h?3:4;for(let l=0;l<nl;l++){const n=Math.round(d.tot/nh/nl);const pts=[];
      const seq=l%2?['感烟探测器','感温探测器','输入模块','输出模块',l===1?'排烟阀':'送风阀','声光报警器']:['感烟探测器','感烟探测器','手动报警按钮','声光报警器','输入模块',l===2?'广播模块':'防火卷帘'];
      seq.forEach((t,i)=>{let st='normal';if(h===0&&i===1&&fi<fires&&l<fires){st='fire';fi++}else if(i===2&&fa<faults&&l===1){st='fault';fa++}else if(i===4&&l===2&&sh<shields){st='shield';sh++}
        else if(t==='排烟阀'&&fires){st='act'}else if(t==='输出模块'&&fires&&l===1){st='fb'}
        pts.push({id:`${l+1}-${pad(i*4+3+l)}`,type:t,st,loc:`${['主控楼','综合楼','配电楼','储能舱区'][l%4]} ${1+i%3} 层 ${['东','西','南','北'][i%4]}侧`,t:ago(8+i*7+l*3)})});
      loops.push({no:l+1,n,pts,st:pts.some(p=>p.st==='fire')?'fire':pts.some(p=>p.st==='fault')?'fault':'normal'})}
    hosts.push({id:h,name:`${h+1}# 火灾报警控制器`,model:['JB-QB-GST200','JB-TT-JBF-11SF','JB-QG-TC5120'][Math.floor(r()*3)],loops,online:!(h===1&&r()<.2),comm:'正常',beat:new Date(NOW.getTime()-Math.floor(r()*40)*1000),pts:loops.reduce((t,l)=>t+l.n,0)})}
  hosts.forEach(h=>h.loops.forEach(l=>l.pts.forEach(p=>{p.host=h;p.loop=l})));const all=hosts.flatMap(h=>h.loops.flatMap(l=>l.pts));
  const cnt=k=>all.filter(p=>p.st===k).length;
  const sig=[...all.filter(p=>p.st!=='normal').map(p=>({t:p.t,k:p.st,host:p.host.name,lp:p.id,pt:p.type,desc:{fire:'探测到烟雾，触发火警',fault:'探测器通讯故障',act:'联动动作已输出',fb:'收到动作反馈信号',shield:'点位已屏蔽（运维申请）'}[p.st],st:p.st==='fire'?'待处置':p.st==='fault'?'处理中':p.st==='shield'?'已屏蔽':'已确认',p})),
    ...[...Array(5)].map((_,i)=>({t:ago(90+i*70),k:i%2?'fault':'fire',host:hosts[0].name,lp:`${1+i%3}-${pad(10+i*5)}`,pt:i%2?'感温探测器':'感烟探测器',desc:i%2?'探测器污染故障':'探测器报警（核实为灰尘误报）',st:'已恢复',rec:true}))].sort((a,b)=>b.t-a.t);
  const link=[['广播','spk',s===EMG||r()>.3],['门禁','door',true],['喷淋','spray',r()>.4],['排烟','fan',true],['声光','bell',true]].filter(x=>x[2]).map(([n,i])=>({n,i,st:fires?(n==='喷淋'?'待触发':n==='门禁'&&s!==EMG&&r()<.3?'反馈异常':'已启动'):'未动作'}));
  return s._fire={hosts,all,sig,link,cnt:{fire:cnt('fire'),fault:cnt('fault'),act:cnt('act')+(fires?2:0),fb:cnt('fb')+(fires?1:0),shield:d.shield}}}
/* ---------- 消防水 ---------- */
export function waterOf(s){if(s._water)return s._water;const r=R(s),d=s.dev['消防水'];const isA=s===E_WATER.site;
  const pool={n:'消防水池',lv:+(isA?2.62:3.2+r()*1.3).toFixed(2),max:5,lo:2.5,hi:4.8,cap:Math.round(300+r()*300)};const tank={n:'屋顶消防水箱',lv:+(1.6+r()*.6).toFixed(2),max:2.4,lo:1.2,hi:2.3,cap:18};
  if(d.alarm&&!isA&&r()<.5)pool.lv=2.21;
  const pumps=[{n:'1# 消火栓主泵',role:'主泵',st:'停止',mode:'自动',pw:'正常',fault:false,pin:.21,pout:.24},{n:'2# 消火栓备用泵',role:'备用泵',st:'待机',mode:'自动',pw:'正常',fault:false,pin:.21,pout:.22},
    {n:'1# 稳压泵',role:'稳压泵',st:isA?'运行':'运行',mode:'自动',pw:'正常',fault:false,pin:.2,pout:isA?.24:.42,note:isA?'近 1 小时启停 9 次（频繁）':''},{n:'2# 稳压泵',role:'稳压泵',st:'待机',mode:isA?'手动':'自动',pw:'正常',fault:false,pin:.2,pout:.21}];
  if(d.fault&&!isA){pumps[1].fault=true;pumps[1].st='故障';pumps[1].pw='缺相'}
  const pts=[{id:'PT-01',n:'泵出口总管',v:isA?.32:.52,lo:.35,hi:1.0},{id:'PT-02',n:'主楼环网',v:isA?.24:.46,lo:.2,hi:1.0},{id:'PT-03',n:'不利点（屋顶试验栓）',v:isA?.12:.28,lo:.15,hi:.8},{id:'PT-04',n:'储能/主变区环网',v:isA?.22:.44,lo:.2,hi:1.0},{id:'PT-05',n:'喷淋报警阀组',v:+(.38+r()*.1).toFixed(2),lo:.2,hi:1.2}];
  const valves=[{id:'V-01',n:'水池出水阀',open:true,area:'泵房'},{id:'V-02',n:'主泵出水阀',open:true,area:'泵房'},{id:'V-03',n:'环网分段阀',open:!(d.alarm&&!isA&&r()<.4),area:'主楼环网'},{id:'V-04',n:'报警阀组信号阀',open:true,area:'喷淋系统'}];
  const ends=[{id:'FT-01',n:'末端试水装置（主楼）',p:isA?.11:.24,flow:0},{id:'FT-02',n:'末端试水装置（储能/主变区）',p:+(.2+r()*.08).toFixed(2),flow:0}];
  const prSt=p=>p.v<p.lo?(p.v<p.lo*.85?'alarm':'warn'):p.v>p.hi?'warn':'ok';pts.forEach(p=>p.st=prSt(p));const lvSt=x=>x.lv<x.lo?'alarm':x.lv<x.lo*1.1?'warn':'ok';pool.st=lvSt(pool);tank.st=lvSt(tank);
  const sig=[];pts.filter(p=>p.st!=='ok').forEach((p,i)=>sig.push({t:ago(12+i*9),k:p.st==='alarm'?'压力过低':'压力偏低',dev:`${p.id} ${p.n}`,v:`${p.v} MPa`,st:'持续中',lv:p.st,ref:{k:'pt',id:p.id}}));
  if(pool.st!=='ok')sig.push({t:ago(40),k:'水池低水位',dev:pool.n,v:`${pool.lv} m`,st:'持续中',lv:pool.st,ref:{k:'pool'}});if(isA)sig.push({t:ago(55),k:'稳压泵频繁启停',dev:'1# 稳压泵',v:'9 次/小时',st:'持续中',lv:'warn',ref:{k:'pump',id:2}});
  pumps.filter(p=>p.fault).forEach(p=>sig.push({t:ago(30),k:'水泵故障',dev:p.n,v:'电源缺相',st:'待处理',lv:'alarm',ref:{k:'pump',id:pumps.indexOf(p)}}));valves.filter(v=>!v.open).forEach(v=>sig.push({t:ago(25),k:'阀门关闭',dev:`${v.id} ${v.n}`,v:'关闭',st:'待核实',lv:'alarm',ref:{k:'valve',id:v.id}}));
  sig.push({t:ago(200),k:'压力偏低',dev:'PT-02 主楼环网',v:'0.19 MPa',st:'已恢复',lv:'ok',rec:true},{t:ago(420),k:'通讯中断',dev:'液位计 LT-02',v:'—',st:'已恢复',lv:'ok',rec:true});sig.sort((a,b)=>b.t-a.t);
  return s._water={pool,tank,pumps,pts,valves,ends,sig,sys:['消火栓系统','自动喷水灭火系统']}}
/* ---------- 电气火灾 / 可燃气体 ---------- */
export function elecOf(s){if(s._elec)return s._elec;const r=R(s),d=s.dev['电气火灾'];const isW=s===E_WH.site;
  const cab=[{id:'AA1',n:'AA1 进线柜'},{id:'AA2',n:'AA2 动力配电柜'},{id:'AA3',n:'AA3 照明配电柜'},{id:'PD-2',n:isW?'PD-2 2# 库房配电箱':'PD-2 消防控制配电箱'}];let al=d.alarm;
  const cir=[];cab.forEach((c,ci)=>{const n=ci===0?1:3;for(let i=0;i<n;i++){const ma=Math.round(40+r()*150),t=Math.round(30+r()*18);const th=ci===3?{w:200,a:300}:{w:300,a:500};
    const x={id:`${c.id}-${ci===0?'QF0':'QF'+(i+1)}`,cab:c,n:ci===0?'总进线回路':`${['空调','照明','插座','消防泵','UPS','库房'][(ci*3+i)%6]}回路 ${i+1}`,ma,t,th,tw:60,ta:75,pts:[{k:'剩余电流',id:`L${ci}${i}`},{k:'温度',id:`T${ci}${i}`}]};
    if(isW&&c.id==='PD-2'&&i===1){x.ma=860;x.t=82;x.n='库房货架照明回路'}else if(al>0&&!isW&&ci===1&&i===0){x.ma=Math.round(th.a*1.08);al--}else if(r()<.035){x.ma=Math.round(th.w*1.05)}
    x.st=x.ma>=x.th.a||x.t>=x.ta?'alarm':x.ma>=x.th.w||x.t>=x.tw?'warn':'ok';if(d.off&&ci===2&&i===2){x.st='off';x.ma=null;x.t=null}cir.push(x)}});
  const sig=cir.filter(x=>x.st!=='ok').map((x,i)=>({t:ago(6+i*13),k:x.st==='off'?'通信中断':x.ma!=null&&x.ma>=x.th.w?'剩余电流超限':'电缆温度异常',cab:x.cab.n,cir:x.n,pt:x.ma!=null&&x.ma>=x.th.w?'剩余电流 '+x.id:'测温 '+x.id,v:x.st==='off'?'—':x.ma>=x.th.w?`${x.ma} mA`:`${x.t} ℃`,st:x.st==='alarm'?'报警中':x.st==='off'?'离线':'预警中',lv:x.st,ref:x.id}));
  sig.push({t:ago(300),k:'接线端子温度异常',cab:'AA2 动力配电柜',cir:'空调回路 1',pt:'测温 T10',v:'68 ℃',st:'已恢复',lv:'ok',rec:true});sig.sort((a,b)=>b.t-a.t);
  return s._elec={cab,cir,sig}}
export function gasOf(s){if(s._gas)return s._gas;const r=R(s),d=s.dev['可燃气体'];const ess=s.type==='储能电站';
  const areas=(ess?[['蓄电池室','氢气 H₂','%LEL',10,25],['柴油发电机房','甲烷 CH₄','%LEL',10,25],['食堂操作间','甲烷 CH₄','%LEL',10,25]]:[['食堂操作间','甲烷 CH₄','%LEL',10,25],['燃气锅炉房','甲烷 CH₄','%LEL',10,25],['蓄电池室','氢气 H₂','%LEL',10,25],['地下车库','一氧化碳 CO','ppm',24,50]]).map(([n,g,u,w,a],i)=>({i,n,g,u,w,a,x:[.08,.56,.08,.56][i],y:[.1,.1,.56,.56][i],dets:[]}));
  let al=d.alarm;areas.forEach((A,i)=>{const n=2+Math.floor(r()*2);for(let j=0;j<n;j++){let v=+(r()*A.w*.5).toFixed(1);if(al>0&&i===0&&j===0){v=+(A.a*.72+r()*2).toFixed(1);al--}if(s.name.includes('麒麟')&&i===0&&j===0)v=18;
    const det={id:`GD-${i+1}${pad(j+1)}`,n:`${A.n} ${j+1}# 探测器`,A,v,x:A.x+.06+j*.13,y:A.y+.12+(j%2)*.14,online:!(d.off&&i===1&&j===1)};det.st=!det.online?'off':v>=A.a?'alarm':v>=A.w?'warn':'ok';A.dets.push(det)}});
  const dets=areas.flatMap(a=>a.dets);const rel=[{n:'事故排风机（食堂）',st:dets.some(x=>x.A.i===0&&x.st!=='ok'&&x.st!=='off')?'已联动运行':'停止',fb:'反馈正常'},{n:'燃气紧急切断阀',st:dets.some(x=>x.st==='alarm')?'已关闭':'开启',fb:'反馈正常'},{n:'蓄电池室排风',st:'停止',fb:'反馈正常'}];
  const sig=dets.filter(x=>x.st!=='ok').map((x,i)=>({t:ago(5+i*11),k:x.st==='off'?'探测器通信中断':x.st==='alarm'?'浓度超限报警':'浓度预警',g:x.A.g,area:x.A.n,det:x.n,v:x.online?`${x.v} ${x.A.u}`:'—',st:x.st==='off'?'离线':x.st==='alarm'?'报警中':'预警中',lv:x.st,ref:x.id}));
  sig.push({t:ago(260),k:'浓度预警',g:'甲烷 CH₄',area:'食堂操作间',det:'食堂操作间 2# 探测器',v:'11.2 %LEL',st:'已恢复',lv:'ok',rec:true});sig.sort((a,b)=>b.t-a.t);
  return s._gas={areas,dets,rel,sig}}
/* ---------- 周界围栏 ---------- */
export function perimOf(s){if(s._perim)return s._perim;const r=R(s),d=s.dev['周界围栏'];const isB=s===E_PERIM.site;
  const Z=[['南门防区','S',.5],['北侧围栏防区','N',.5],['东侧围栏防区','E',.5],['西侧围栏防区','W',.5],['东北角防区','NE',0],['西北角防区','NW',0],['东南角防区','SE',0],['西南角防区','SW',0],['北侧围栏防区（东段）','N',.8],['东侧围栏防区（北段）','E',.2],['西侧围栏防区（南段）','W',.8],['南侧围栏防区（东段）','S',.82]];
  const n=Math.min(12,Math.max(6,d.tot));const cams=camerasOf(s);const zs=Z.slice(0,n).map(([nm,side,k],i)=>{const sen=i>3?6:12+Math.floor(r()*8);return{id:`防区${pad(i+1)}`,no:i+1,n:nm,side,k,sen,on:sen,st:'正常',kv:+(7.6+r()*1.4).toFixed(1),cams:[cams.find(c=>c.kind==='fence')||cams[0],cams.find(c=>c.kind==='gate')||cams[1]].slice(0,1+(i%2)),last:ago(600+Math.floor(r()*3000))}});
  const set=(z,st,lastMin)=>{z.st=st;z.last=ago(lastMin);if(st==='离线'){z.on=0;z.kv=0}if(st==='故障')z.on=z.sen-1};
  if(isB)set(zs[1],'报警',9);else if(d.alarm)set(zs[2],'报警',14);if(d.fault)set(zs[4%n],'故障',35);if(d.off)set(zs[5%n],'离线',80);if(d.shield)set(zs[6%n],'屏蔽',300);
  const AT=[['入侵告警','报警'],['围栏断线','故障'],['振动告警','报警'],['通信故障','离线'],['防拆告警','报警'],['围栏短路','故障']];
  const alarms=[];zs.filter(z=>z.st!=='正常'&&z.st!=='屏蔽').forEach(z=>alarms.push({t:z.last,k:z.st==='报警'?'入侵告警':z.st==='故障'?'围栏断线':'通信故障',z,st:z===zs[1]&&isB?'待核实':z.st==='报警'?'处理中':'待处理',dev:`${z.id} 张力/脉冲主机`}));
  [[95,'振动告警',2,'已恢复'],[160,'防拆告警',3,'已恢复'],[240,'入侵告警',0,'已移交'],[420,'围栏短路',2,'已恢复']].forEach(([m,k,zi,st])=>alarms.push({t:ago(m),k,z:zs[zi%n],st,dev:`${zs[zi%n].id} 振动光缆`}));alarms.sort((a,b)=>b.t-a.t);
  const trend=[...Array(24)].map((_,i)=>Math.max(0,Math.round(r()*3+(i>18?r()*4:0))));trend[23]=alarms.filter(a=>NOW-a.t<3600000).length+trend[23];
  return s._perim={zs,alarms,trend,cams:cams.filter(c=>c.kind==='fence'||c.kind==='gate')}}
/* ---------- 人车物通行 ---------- */
export function accessOf(s){if(s._acc)return s._acc;const r=R(s);const gates=[{id:'G1',n:'大门车行道闸',k:'car',x:.55,y:.96},{id:'G2',n:'1# 人员通道',k:'person',x:.2,y:.96},{id:'G3',n:'2# 人员通道（东门）',k:'person',x:.97,y:.5},{id:'G4',n:'物资出入口',k:'box',x:.03,y:.62}];
  const devs=[['人脸识别一体机','G2',2],['人脸识别一体机','G3',1],['车牌识别相机','G1',2],['道闸控制器','G1',1],['门禁控制器','G2',2],['物资识别（RFID）','G4',1],['门禁控制器','G4',1]].map(([n,g,k],i)=>({n:`${n}${k>1?' ×'+k:''}`,g:gates.find(x=>x.id===g),st:i===4&&s.dev['门禁道闸'].fault?'故障':i===5&&s.dev['门禁道闸'].off?'离线':'在线',hb:ago(Math.floor(r()*3))}));
  const today={p:Math.round(160+r()*240),c:Math.round(40+r()*80),m:Math.round(6+r()*20)};today.ab=Math.max(1,Math.round(r()*4)+(s.dev['门禁道闸'].alarm?2:0));today.inside={p:Math.round(today.p*.3),c:Math.round(today.c*.25)};
  const AB=[['陌生人员进入','G2','未登记人员（人脸库未命中）'],['未授权车辆闯入','G1','云A·7K3**  黑名单外临时车辆，未预约'],['尾随通行','G3','1 人刷卡 2 人通过'],['物资未登记出库','G4','RFID 识别 3 件未关联出库单'],['道闸强行开启','G1','道闸非授权抬杆']];
  const ab=AB.slice(0,Math.min(AB.length,today.ab+1)).map(([k,g,d],i)=>({t:ago(6+i*37),k,g:gates.find(x=>x.id===g),d,st:i===0?'待核实':i===1?'处理中':'已处置',who:i===0?'未知人员':i===1?'临时车辆':'—'}));
  const recs=[...Array(40)].map((_,i)=>{const k=i%5===4?'物资':i%3===2?'车辆':'人员';const g=k==='车辆'?gates[0]:k==='物资'?gates[3]:gates[1+(i%2)];return{t:ago(2+i*6),k,g,who:k==='人员'?name():k==='车辆'?`云A·${'DFHKM'[i%5]}${10000+Math.floor(r()*89999)}`:`WZ-${53000+s.id}-${pad(i)}`,dir:i%2?'出':'进',how:k==='人员'?'人脸识别':k==='车辆'?'车牌识别':'RFID',res:i===3?'未通过（未授权）':'通过'}});
  const trend=[...Array(7)].map((_,i)=>({p:Math.round(today.p*(.8+r()*.4)),c:Math.round(today.c*(.8+r()*.4)),m:Math.round(today.m*(.6+r()*.8))}));trend[6]={p:today.p,c:today.c,m:today.m};
  return s._acc={gates,devs,today,ab,recs,trend}}
/* ---------- 重点防火部位 ---------- */
export function keyOf(s){if(s._key)return s._key;const r=R(s),kd=keyDev(s);const ess=s.type==='储能电站',sub=/变电站|换流站/.test(s.type);
  const T=(ess?[['蓄电池室','蓄电池室','主控楼'],['10kV 配电室','配电室','主控楼'],['主控室','主控室','主控楼'],['电缆夹层','电缆区域','主控楼']]:sub?[['10kV 配电室','配电室','主控楼'],['电缆夹层','电缆区域','主控楼'],['主控室','主控室','主控楼'],['蓄电池室','蓄电池室','主控楼'],['1# 主变油池区','油品存储区域','主变区']]:[['低压配电室','配电室','主楼'],['弱电机房','主控室','主楼'],['电缆竖井','电缆区域','主楼'],['油品库','油品存储区域','附属楼']]);
  const cams=camerasOf(s);const camFor=t=>{const k={配电室:'switch',电缆区域:'cable',主控室:'control',蓄电池室:ess?'essin':'switch',油品存储区域:'trans'}[t];return cams.find(c=>c.kind===k)||{...cams[0],id:cams[0].id+'k'+t,kind:k,name:t+'摄像机'}};
  let al=kd.alarm;const parts=T.map(([n,t,b],i)=>{const c0=camFor(t);const p={id:`KP-${pad(i+1)}`,n,type:t,b,cams:[c0,{...c0,id:c0.id+'b',name:n+' 2# 摄像机',seed:(c0.seed||9)+77}],temps:[...Array(2+(i%2))].map((_,j)=>({id:`TT-${i+1}${j+1}`,n:`${n} 测温点 ${j+1}`,v:+(24+r()*12).toFixed(1),w:55,a:70,x:.2+j*.3,y:.3+(j%2)*.3})),smokes:[...Array(1+(i%2))].map((_,j)=>({id:`SD-${i+1}${j+1}`,n:`${n} 感烟 ${j+1}`,st:'正常',x:.7-j*.3,y:.55,online:true})),ai:[]};
    if(al>0&&i===0){p.temps[0].v=ess?62.5:58.4;p.smokes[0].st='报警';p.ai.push({k:'疑似烟雾',conf:.91,t:ago(7),st:'待核实'});al--}
    if(i===1&&kd.fault){p.smokes[0].st='故障'}if(i===2&&kd.off){p.cams[1]={...p.cams[1],online:false}}
    p.st=p.temps.some(x=>x.v>=x.a)||p.smokes.some(x=>x.st==='报警')?'alarm':p.temps.some(x=>x.v>=x.w)||p.ai.length?'warn':p.smokes.some(x=>x.st==='故障')?'fault':'ok';return p});
  const sig=[];parts.forEach(p=>{p.temps.filter(x=>x.v>=x.w).forEach(x=>sig.push({t:ago(9),k:x.v>=x.a?'感温报警':'温度预警',p,dev:x.n,v:`${x.v} ℃`,st:'持续中',lv:x.v>=x.a?'alarm':'warn'}));p.smokes.filter(x=>x.st!=='正常').forEach(x=>sig.push({t:ago(8),k:x.st==='报警'?'烟雾传感器报警':'监测设备故障',p,dev:x.n,v:x.st,st:'持续中',lv:x.st==='报警'?'alarm':'fault'}));p.ai.forEach(a=>sig.push({t:a.t,k:'AI 烟雾识别',p,dev:p.cams[0].name,v:`置信度 ${a.conf}`,st:a.st,lv:'warn'}));p.cams.filter(c=>c.online===false).forEach(c=>sig.push({t:ago(50),k:'摄像机离线',p,dev:c.name,v:'离线',st:'持续中',lv:'off'}))});
  sig.push({t:ago(330),k:'AI 明火识别',p:parts[0],dev:parts[0].cams[0].name,v:'置信度 0.62（核实为焊接作业）',st:'已恢复',lv:'ok',rec:true});sig.sort((a,b)=>b.t-a.t);
  return s._key={parts,sig}}
/* ---------- 储能设施 ---------- */
export function essOf(s){if(s._ess)return s._ess;const r=R(s);const isE=s===EMG;const nc=isE?6:4+Math.floor(r()*3);const cabs=[...Array(nc)].map((_,i)=>{const no=i+1;const cls=[...Array(isE?8:6+Math.floor(r()*3))].map((_,j)=>{const t=+(26+r()*5).toFixed(1);return{id:`${no}#-${j+1}`,no:j+1,t,tmax:+(t+r()*1.5).toFixed(1),sens:2,on:2,st:'ok',smoke:'正常'}});return{no,n:`${no}# 储能舱`,cls,smokes:[{id:`${no}#-SD1`,st:'正常',on:true},{id:`${no}#-SD2`,st:'正常',on:true}],st:'ok'}});
  if(isE){const c=cabs[2];c.cls[1].t=68.4;c.cls[1].tmax=68.4;c.cls[1].st='alarm';c.cls[1].smoke='报警';c.cls[0].t=49.6;c.cls[0].st='warn';c.cls[2].t=44.1;c.cls[2].st='warn';c.smokes[0].st='报警';c.smokes[1].st='报警';cabs[0].cls[3].t=36.9;cabs[0].cls[3].st='warn';cabs[4].cls[5].st='off';cabs[4].cls[5].on=0}
  else if(s.dev['储能消防']?.alarm){cabs[1].cls[2].t=52.3;cabs[1].cls[2].st='warn'}
  cabs.forEach(c=>c.st=c.cls.some(x=>x.st==='alarm')||c.smokes.some(x=>x.st==='报警')?'alarm':c.cls.some(x=>x.st==='warn')?'warn':c.cls.some(x=>x.st==='off')?'off':'ok');
  const ai=isE?[{cab:3,cl:2,lv:'高风险',st:'风险提示',t:ago(18),basis:['簇温 68.4℃，10 分钟升温 21.6℃（1.8℃/min）','簇间温差 24.3℃（2 簇与 4 簇）','舱内 2 路感烟报警（SD1、SD2）'],src:['3#-2 簇温度 ×2','3#-1/3 簇温度','3# 舱感烟 ×2'],model:'储能热失控风险模型 v1.3'},{cab:1,cl:4,lv:'关注',st:'持续观察',t:ago(46),basis:['簇温 36.9℃，较同舱均值高 7.2℃'],src:['1#-4 簇温度 ×2'],model:'储能热失控风险模型 v1.3'}]:(s.dev['储能消防']?.alarm?[{cab:2,cl:3,lv:'关注',st:'持续观察',t:ago(30),basis:['簇温 52.3℃，高于同舱均值'],src:['2#-3 簇温度'],model:'储能热失控风险模型 v1.3'}]:[]);
  const sig=[];cabs.forEach(c=>{c.cls.filter(x=>x.st!=='ok').forEach(x=>sig.push({t:ago(x.st==='alarm'?18:x.st==='off'?70:26),k:x.st==='alarm'?'温度报警':x.st==='off'?'传感器离线':'温度预警',cab:c.no,cl:x.no,pt:`${x.id} 簇温`,v:x.st==='off'?'—':`${x.t} ℃`,lv:x.st}));c.smokes.filter(x=>x.st!=='正常').forEach(x=>sig.push({t:ago(16),k:'烟雾报警',cab:c.no,cl:null,pt:x.id,v:'报警',lv:'alarm'}))});
  ai.forEach(a=>sig.push({t:a.t,k:'AI 热失控风险提示',cab:a.cab,cl:a.cl,pt:`${a.cab}#-${a.cl} 簇`,v:a.lv,lv:a.lv==='高风险'?'alarm':'warn'}));sig.sort((a,b)=>b.t-a.t);
  return s._ess={cabs,ai,sig}}
export const essSites=()=>SITES.filter(s=>s.type==='储能电站').sort((a,b)=>(b===EMG)-(a===EMG));

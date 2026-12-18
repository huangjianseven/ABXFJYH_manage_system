// 驾驶舱统一演示数据：标准告警事件、设备、巡检机器人、重大事件
// 所有统计都从这里的记录计算，保证趋势、构成、地图、列表、详情与时间线一致。
import {SITES,CITIES,COUNTIES,EMG,EMG_T,short,personsOf,mulberry32} from './data.js';
export {SITES,CITIES,COUNTIES,EMG};
const rng=mulberry32(1218);
const R=(a,b)=>a+rng()*(b-a),RI=(a,b)=>Math.floor(R(a,b+1)),pick=a=>a[Math.floor(rng()*a.length)];
const wpick=l=>{const s=l.reduce((t,x)=>t+x[1],0);let r=rng()*s;for(const x of l){if((r-=x[1])<0)return x[0]}return l[0][0]};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
export const pad=n=>String(n).padStart(2,'0');
export const NOW=new Date();
const MONTH0=new Date(NOW.getFullYear(),NOW.getMonth(),1);
const SUR='王李张刘陈杨赵黄周吴徐孙马朱胡郭何高林罗郑梁谢宋唐许韩冯邓曹彭曾肖田董袁潘蒋蔡余杜叶程苏魏吕丁任沈姚卢姜崔钟谭陆汪范金石廖贾夏韦付方白邹孟熊秦邱江尹薛段雷侯龙史陶黎贺顾毛郝龚邵万严武戴孔向汤';
const GIV='伟芳娜敏静丽强磊军洋勇艳杰娟涛明超秀霞平刚桂英华建国志红玲斌宇浩凯鹏飞俊峰亮林波辉成文云海龙晨晓光东';
export const pname=()=>SUR[RI(0,SUR.length-1)]+GIV[RI(0,GIV.length-1)]+(rng()<.45?GIV[RI(0,GIV.length-1)]:'');

/* ---------- 组织与单位 ---------- */
export const KM=CITIES.findIndex(c=>c.name==='昆明市');
const ctyIdx=n=>COUNTIES.findIndex(k=>k.name===n);
export const CG=ctyIdx('呈贡区'),GD=ctyIdx('官渡区');
export const cityUnit=ci=>CITIES[ci].name.replace(/市|州$/,'')+'供电局';
export const siteUnit=s=>short(COUNTIES[s.ki].name)+'供电局';
export const AREAS_SEC=['大门出入口','周界东侧','周界西侧','周界南侧','周界北侧','主控楼','储能舱区','主变区','停车区'];
export const AREAS_FIRE=['主控楼','高压室','电缆夹层','蓄电池室','储能舱区','主变区','消防泵房','配电室'];

/* ---------- 角色与权限 ---------- */
export const ROLES=[
  {id:'prov',name:'省公司管理人员',user:'张明',unit:'省公司安全监察部',scope:s=>true,dispatch:true},
  {id:'city',name:'地市/县级管理人员',user:'李华',unit:'昆明供电局安监部',scope:s=>s.ci===KM,dispatch:true},
  {id:'base',name:'供电所/基层管理人员',user:'王磊',unit:'呈贡供电局',scope:s=>s.ki===CG||s.ki===GD,dispatch:true},
  {id:'field',name:'现场执行人员',user:'赵勇',unit:'呈贡供电局运维班',scope:s=>s.ki===CG,dispatch:false},
  {id:'pro',name:'安消专业人员',user:'陈静',unit:'省公司安消专业室',scope:s=>true,dispatch:true},
  {id:'cmd',name:'应急指挥人员',user:'刘建国',unit:'省公司应急指挥中心',scope:s=>true,dispatch:true},
];

/* ---------- 告警分类 ---------- */
export const SEC_TYPES=['周界入侵/防区异常','陌生人员或异常人员','人员异常通行/未授权通行','车辆异常通行','重点区域超时滞留','安防设备异常'];
export const FIRE_TYPES=['火警信号','烟感/温感报警','消防水系统异常','电气火灾超限','可燃气体超限','储能热失控风险','消防设备故障'];
const TYPE_W={sec:[.30,.14,.16,.10,.08,.22],fire:[.05,.24,.18,.16,.08,.03,.26]};
const TYPE_META={
 '周界入侵/防区异常':{n:['周界防区 {z} 触网告警','周界防区 {z} 断线','防区 {z} 入侵报警'],dev:'周界防区 {z}',src:'周界报警系统',devCat:'周界防护设备',area:()=>pick(AREAS_SEC.slice(1,5))},
 '陌生人员或异常人员':{n:['陌生人员人脸识别告警','黑名单人员出现','异常人员徘徊'],dev:'{a}人脸识别机',src:'人脸识别系统',devCat:'人员识别设备',area:()=>pick(['大门出入口','主控楼','储能舱区'])},
 '人员异常通行/未授权通行':{n:['未授权人员刷卡进入','尾随通行','授权时段外通行'],dev:'{a}门禁',src:'门禁系统',devCat:'门禁/道闸设备',area:()=>pick(['大门出入口','主控楼','高压室'])},
 '车辆异常通行':{n:['陌生车辆闯入','车辆逆向通行','车辆超时停放'],dev:'大门车牌识别',src:'车辆识别系统',devCat:'车辆识别设备',area:()=>'大门出入口'},
 '重点区域超时滞留':{n:['储能舱区人员超时滞留','主变区人员超时滞留','周界区域人员徘徊'],dev:'{a}智能球机',src:'视频智能分析',devCat:'视频监控设备',area:()=>pick(['储能舱区','主变区','周界北侧'])},
 '安防设备异常':{n:['摄像机离线','周界控制器故障','门禁控制器通讯中断','视频遮挡'],dev:'{a}{d}',src:'设备运维监测',devCat:'视频监控设备',area:()=>pick(AREAS_SEC)},
 '火警信号':{n:['火灾报警主机火警','手动报警按钮动作'],dev:'{a}感烟探测器 {p}',src:'火灾报警系统',devCat:'火灾报警设备',area:()=>pick(AREAS_FIRE)},
 '烟感/温感报警':{n:['感烟探测器报警','感温探测器报警','视频烟火识别'],dev:'{a}探测器 {p}',src:'火灾报警系统',devCat:'火灾报警设备',area:()=>pick(AREAS_FIRE)},
 '消防水系统异常':{n:['消防水池液位低','管网不利点压力低','消防泵自动启动失败'],dev:'消防泵房 {w}',src:'消防水监测系统',devCat:'消防水系统设备',area:()=>'消防泵房'},
 '电气火灾超限':{n:['剩余电流超限','线缆温度超限'],dev:'{a} {c}# 回路',src:'电气火灾监控系统',devCat:'电气火灾监测设备',area:()=>pick(['配电室','电缆夹层','高压室'])},
 '可燃气体超限':{n:['可燃气体浓度超限','CO 浓度异常'],dev:'{a}可燃气体探测器',src:'可燃气体监测系统',devCat:'可燃气体监测设备',area:()=>pick(['蓄电池室','电缆夹层','储能舱区'])},
 '储能热失控风险':{n:['储能舱簇温异常升高','储能舱烟雾报警'],dev:'储能舱 {c}# 簇级温感',src:'储能消防系统',devCat:'储能消防设备',area:()=>'储能舱区'},
 '消防设备故障':{n:['探测器故障','回路通讯故障','消防广播故障','应急照明故障'],dev:'{a}{p} 号设备',src:'火灾报警系统',devCat:'火灾报警设备',area:()=>pick(AREAS_FIRE)},
};
export const LVN=['','重大风险','较大风险','一般风险','低风险'];
export const LVC=['','#dc3c3d','#f18a59','#fbb315','#338ced'];
// 状态（互斥）
export const ST=['待核实','待派发','待接收','处理中','待复核','已闭环'];
export const ST_GROUP={待核实:'待核实',待派发:'待派发/待接收',待接收:'待派发/待接收',处理中:'处理中',待复核:'待复核',已闭环:'已闭环'};
export const STG=['待核实','待派发/待接收','处理中','待复核','已闭环'];
export const isOpen=a=>a.status!=='已闭环';
// 时间线节点
export const NODES=['告警产生','平台接收','核实/确认','任务派发','人员接收','现场处置','结果反馈','复核','关闭/升级'];
const DONE_N={待核实:2,待派发:3,待接收:4,处理中:6,待复核:7,已闭环:9};

/* ---------- 生成标准告警事件 ---------- */
// 演示口径：安防本月 286（闭环 249，处理中 24 = 处理中 17 + 待复核 7，待处置 13 = 待核实 5 + 待派发 3 + 待接收 5）
//         消防本月 214（闭环 191，处理中 15 = 处理中 11 + 待复核 4，待处置 8 = 待核实 3 + 待派发 2 + 待接收 3）
const PLAN={sec:{total:286,open:{待核实:5,待派发:3,待接收:5,处理中:17,待复核:7},lv:{1:0,2:8,3:17,4:12},over:4},
            fire:{total:214,open:{待核实:3,待派发:2,待接收:3,处理中:11,待复核:4},lv:{1:1,2:5,3:10,4:7},over:2}};
let seq=0;
export const ALARMS=[];
function mkAlarm(cat,status,lv,t,opts={}){
  const types=cat==='sec'?SEC_TYPES:FIRE_TYPES;const type=opts.type||wpick(types.map((x,i)=>[x,TYPE_W[cat][i]]));
  const s=opts.site||wpick(SITES.map(x=>[x,(5-x.risk)*(type==='储能热失控风险'?(x.type==='储能电站'?1:0):1)+.01]));
  const M=TYPE_META[type];const area=M.area();const fill=t=>t.replace('{z}',RI(1,8)).replace('{a}',area).replace('{p}',RI(1,4)+'-0'+RI(10,60)).replace('{w}',pick(['1# 消防水池','管网不利点','1# 消防泵'])).replace('{c}',RI(1,10)).replace('{d}',pick(['摄像机','控制器','门禁']));
  const name=opts.name||fill(pick(M.n));const robot=opts.robot!==undefined?opts.robot:(cat==='sec'?(/周界|滞留|设备异常/.test(type)&&rng()<.32?pick(['巡检无人机','巡检机器狗']):null):(/烟感|设备故障|电气/.test(type)&&rng()<.2?'巡检机器狗':null));
  const t0=t,found=new Date(t0.getTime()+RI(5,90)*1000);
  const a={id:`${cat==='sec'?'AF':'XF'}-${NOW.getFullYear()}${pad(NOW.getMonth()+1)}${pad(t0.getDate())}-${String(++seq).padStart(4,'0')}`,cat,type,name,lv,status,t:t0,found,site:s,area,
    device:fill(M.dev),devCat:M.devCat,src:robot||M.src,robot,unit:siteUnit(s),over:false,owner:null,ownerUnit:null,tl:[],deadline:null,upgraded:false,photos:rng()<.6?RI(1,4):0};
  // 时间线（只记录已经发生的节点）
  const P=personsOf(s).filter(p=>p.qual==='有效');const duty=pname();const owner=P.length?P[RI(0,P.length-1)].name:pname();
  const n=DONE_N[status];let tt=t0.getTime();const step=m=>(tt+=m*60000,new Date(tt));
  const notes=[
    ()=>({who:a.src,note:`${a.device} 上报：${a.name}`,res:'已产生'}),
    ()=>({who:'事件总线',note:`归一为标准${cat==='sec'?'安防':'消防'}告警事件，编号 ${a.id}，定级${LVN[lv]}`,res:'已接收'}),
    ()=>({who:duty+'（值班员）',note:pick(['调阅视频核实，情况属实','现场电话核实，确认异常','结合传感器数据确认']),res:'已确认'}),
    ()=>({who:duty+'（值班员）',note:`派发至 ${a.unit} · ${owner}，时限 ${lv<=2?'30 分钟':'2 小时'}`,res:'已派发'}),
    ()=>({who:owner,note:'已接收任务，前往现场',res:'已接收'}),
    ()=>({who:owner,note:pick(['现场排查并处置','更换故障部件','驱离人员并加强巡查','清理遮挡物','复位设备并观察']),res:'处置中'}),
    ()=>({who:owner,note:pick(['处置完成，附现场照片','已恢复正常','确认为误报，已调整阈值']),res:'已反馈'}),
    ()=>({who:pname()+'（专业主管）',note:'复核通过',res:'复核通过'}),
    ()=>({who:duty+'（值班员）',note:'关闭告警',res:'已关闭'})];
  const gaps=[0,.1,RI(1,6),RI(1,5),RI(2,12),RI(5,30),RI(10,90),RI(10,120),RI(5,60)];
  for(let i=0;i<n;i++){const x=notes[i]();a.tl.push({node:NODES[i],time:step(gaps[i]),...x})}
  if(n>=4){a.owner=owner;a.ownerUnit=a.unit;a.deadline=new Date(a.tl[3].time.getTime()+(lv<=2?30:120)*60000)}
  return a}
function build(cat){const P=PLAN[cat];const open=[];
  Object.entries(P.open).forEach(([st,k])=>{for(let i=0;i<k;i++)open.push(st)});
  const lvs=[];Object.entries(P.lv).forEach(([l,k])=>{for(let i=0;i<k;i++)lvs.push(+l)});shuffle(lvs);
  const spanOpen=30*60;// 近 30 小时内
  open.forEach((st,i)=>{const t=new Date(NOW.getTime()-RI(20,spanOpen)*60000);ALARMS.push(mkAlarm(cat,st,lvs[i],t))});
  const nClosed=P.total-open.length;const span=(NOW-MONTH0)/60000;
  for(let i=0;i<nClosed;i++){const t=new Date(MONTH0.getTime()+R(0,span-360)*60000);ALARMS.push(mkAlarm(cat,'已闭环',wpick([[1,.02],[2,.18],[3,.45],[4,.35]]),t))}
  // 超时：在已派发、尚未闭环的事件中标记
  const cands=ALARMS.filter(a=>a.cat===cat&&isOpen(a)&&a.deadline);shuffle(cands).slice(0,P.over).forEach(a=>{a.over=true;a.deadline=new Date(NOW.getTime()-RI(15,240)*60000)})}
build('sec');
// 消防：重大事件对应的告警（处理中 · 已升级重大事件），先替换一条重大风险的处理中告警
build('fire');
{const lv1=ALARMS.find(a=>a.cat==='fire'&&isOpen(a)&&a.lv===1);let tg=lv1;if(lv1.status!=='处理中'){tg=ALARMS.find(a=>a.cat==='fire'&&a.status==='处理中');const l=tg.lv;tg.lv=1;lv1.lv=l}
  const i=ALARMS.indexOf(tg);const old=tg;
  const a=mkAlarm('fire','处理中',1,EMG_T,{type:'储能热失控风险',site:EMG,name:'3# 储能舱簇温异常升高（68.4℃）',robot:null});
  a.device='3# 储能舱 2 簇温度传感器 T-0312';a.area='储能舱区';a.upgraded=true;a.over=old.over;a.id=old.id.replace(/\d{4}$/,'0001');
  a.tl=[{node:'告警产生',time:EMG_T,who:'储能消防系统',note:'T-0312 上报簇温 68.4℃（阈值 60℃）',res:'已产生'},{node:'平台接收',time:new Date(EMG_T.getTime()+6000),who:'事件总线',note:'归一为标准消防告警事件；视频烟雾、可燃气体同时触发，融合研判定级重大风险',res:'已接收'},
    {node:'核实/确认',time:new Date(EMG_T.getTime()+60000),who:'周海（值班员）',note:'调阅 3# 舱视频确认冒烟迹象',res:'已确认'},{node:'任务派发',time:new Date(EMG_T.getTime()+3*60000),who:'周海（值班员）',note:'派发至 呈贡供电局 · 运维班，时限 10 分钟',res:'已派发'},
    {node:'人员接收',time:new Date(EMG_T.getTime()+4*60000),who:'赵勇',note:'已接收，携带呼吸器前往',res:'已接收'},{node:'现场处置',time:new Date(EMG_T.getTime()+9*60000),who:'赵勇',note:'确认通风启动、气体灭火待命；已升级为重大消防事件，启动二级响应',res:'处置中'}];
  a.owner='赵勇';a.ownerUnit='呈贡供电局';a.deadline=new Date(EMG_T.getTime()+13*60000);ALARMS[i]=a}
ALARMS.sort((a,b)=>b.t-a.t);

/* ---------- 设备 ---------- */
// 安防 2,480 台：在线 2,421 · 告警 18 · 故障 12 · 离线 29（屏蔽 0）；消防 6,320 台：在线 6,188 · 告警 21 · 故障 34 · 屏蔽 22 · 离线 55
export const DEV_CATS={sec:[['视频监控设备',1320,[1289,5,6,0,20]],['周界防护设备',420,[409,6,3,0,2]],['门禁/道闸设备',310,[303,3,2,0,2]],['人员识别设备',240,[236,2,0,0,2]],['车辆识别设备',130,[127,1,1,0,1]],['其他安防设备',60,[57,1,0,0,2]]],
  fire:[['火灾报警设备',3600,[3530,9,18,14,29]],['消防水系统设备',520,[507,3,4,2,4]],['电气火灾监测设备',980,[959,3,6,3,9]],['可燃气体监测设备',420,[411,2,3,1,3]],['储能消防设备',560,[547,3,2,1,7]],['重点部位烟火监测',240,[234,1,1,1,3]]]};
export const DST=['在线','告警','故障','屏蔽','离线'];
export const DSTC={在线:'#0aac23',告警:'#dc3c3d',故障:'#f18a59',屏蔽:'#7d8aa3',离线:'#45526b'};
const CODE={视频监控设备:'SP',周界防护设备:'ZJ',门禁道闸设备:'MJ','门禁/道闸设备':'MJ',人员识别设备:'RL',车辆识别设备:'CP',其他安防设备:'QT',火灾报警设备:'HZ',消防水系统设备:'XS',电气火灾监测设备:'DQ',可燃气体监测设备:'KR',储能消防设备:'CN',重点部位烟火监测:'ZD'};
const DNAME={视频监控设备:['球机','枪机','半球'],周界防护设备:['防区控制器','电子围栏'],'门禁/道闸设备':['门禁控制器','道闸'],人员识别设备:['人脸识别机'],车辆识别设备:['车牌识别仪'],其他安防设备:['报警按钮','声光报警器'],
  火灾报警设备:['感烟探测器','感温探测器','手动报警按钮','火灾报警主机'],消防水系统设备:['液位计','压力变送器','消防泵控制柜'],电气火灾监测设备:['剩余电流探测器','测温探测器'],可燃气体监测设备:['可燃气体探测器'],储能消防设备:['簇级温感','舱级烟感','气体灭火控制器'],重点部位烟火监测:['烟火识别摄像机']};
export const DEVICES=[];
['sec','fire'].forEach(cat=>DEV_CATS[cat].forEach(([c,tot,cnt])=>{const sts=[];DST.forEach((s,i)=>{for(let k=0;k<cnt[i];k++)sts.push(s)});shuffle(sts);
  const ss=SITES.filter(s=>c==='储能消防设备'?s.type==='储能电站':true);
  sts.forEach((st,i)=>{const s=ss[Math.floor(rng()*ss.length)];const area=pick(cat==='sec'?AREAS_SEC:AREAS_FIRE);
    DEVICES.push({id:`${CODE[c]}${String(53000+s.id)}${String(i+1).padStart(4,'0')}`,cat,c,name:`${area}${pick(DNAME[c])} ${pad(1+i%40)}`,site:s,area,st,upd:new Date(NOW.getTime()-RI(1,600)*1000)})})}));
// 告警设备与告警事件关联：把告警设备挂到对应场所的未闭环告警上
ALARMS.filter(isOpen).forEach(a=>{const d=DEVICES.find(x=>x.site===a.site&&x.cat===a.cat&&x.c===a.devCat);if(d){a.devRef=d}});

/* ---------- 统计 ---------- */
export const monthAlarms=(cat,inS)=>ALARMS.filter(a=>(!cat||a.cat===cat)&&inS(a.site));
export function devStat(cat,inS,c){const o={tot:0,在线:0,告警:0,故障:0,屏蔽:0,离线:0};DEVICES.forEach(d=>{if((!cat||d.cat===cat)&&(!c||d.c===c)&&inS(d.site)){o.tot++;o[d.st]++}});o.rate=o.tot?o['在线']/o.tot*100:0;return o}
export function alarmStat(cat,inS){const L=monthAlarms(cat,inS);const o={total:L.length,closed:0,open:0,over:0,g:{}};STG.forEach(k=>o.g[k]=0);
  L.forEach(a=>{o.g[ST_GROUP[a.status]]++;if(isOpen(a)){o.open++;if(a.over)o.over++}else o.closed++});o.rate=o.total?o.closed/o.total*100:0;o.lv=[0,1,2,3,4].map(l=>L.filter(a=>isOpen(a)&&a.lv===l).length);return o}
// 近 6 个月趋势（本月为截至今日）
const MON_BASE={sec:[452,431,468,446,479],fire:[338,352,325,361,344]};
export function trend(cat,inS){const L=monthAlarms(cat,inS);const k=SITES.filter(inS).length/SITES.length;
  const labels=[...Array(6)].map((_,i)=>{const d=new Date(NOW.getFullYear(),NOW.getMonth()-5+i,1);return(d.getMonth()+1)+'月'});
  return{labels,values:[...MON_BASE[cat].map(v=>Math.round(v*k)),L.length],partial:`${NOW.getMonth()+1}月截至${NOW.getDate()}日`}}

/* ---------- 巡检机器人 ---------- */
export const ROBOT={
  dog:{name:'机器狗',fleet:24,online:22,task:412,done:398,points:1840,km:612},
  uav:{name:'无人机',fleet:12,online:11,task:186,done:179,points:1020,km:730},
  save:{dayTarget:1500,dayActual:1286,moneyTarget:120,moneyActual:98.6,acc:93.4}};
export const robotAlarms=kind=>ALARMS.filter(a=>a.robot===(kind==='dog'?'巡检机器狗':'巡检无人机'));
export function robotTasks(kind){const r=mulberry32(kind==='dog'?7:9);const L=[];const n=40;
  for(let i=0;i<n;i++){const s=SITES[Math.floor(r()*SITES.length)];const t=new Date(NOW.getTime()-Math.floor(r()*17*24*60)*60000);const pts=kind==='dog'?18+Math.floor(r()*20):8+Math.floor(r()*14);
    const ab=robotAlarms(kind).filter(a=>a.site===s).length;L.push({id:`${kind==='dog'?'JQ':'WR'}-${pad(t.getMonth()+1)}${pad(t.getDate())}-${String(i+1).padStart(3,'0')}`,t,s,
      route:kind==='dog'?['储能舱区环线','主变区环线','全站综合巡检'][i%3]:['周界全线航线','主变区航线','站区全景航线'][i%3],pts,dev:(kind==='dog'?'机器狗 R-':'无人机 U-')+pad(1+i%(kind==='dog'?24:12)),
      res:i<3?'执行中':ab?`发现异常 ${ab} 处`:'正常',done:i>=3})}
  return L.sort((a,b)=>b.t-a.t)}

/* ---------- 重大事件 ---------- */
export const MAJOR=[{id:'ZD-XF-20261218-01',cat:'fire',name:`${EMG.name} 3# 储能舱热失控风险`,lvl:'二级响应',type:'储能火灾风险',t:EMG_T,site:EMG,state:'现场处置中',lead:'省公司应急指挥中心（指挥长 刘建国）',
    force:'呈贡运维班 6 人、昆明应急抢修队 18 人、属地消防 1 支',progress:'温度回落至 52.1℃，持续监测；气体灭火系统待命',alarmId:null,
    tl:[['事件发现/告警触发',0,'储能消防系统','3# 舱 2 簇 68.4℃'],['事件核实',1,'值班员 周海','视频确认冒烟迹象'],['事件升级与响应启动',4,'值班主管','升级重大消防事件，启动二级响应'],['响应级别及指挥关系确认',5,'省公司应急指挥中心','指挥长 刘建国'],
      ['处置力量/责任人员安排',6,'指挥长','调派昆明应急抢修队、调拨消防物资 6 类'],['现场到达与处置反馈',12,'运维班 赵勇','通风启动、喷淋待命、人员疏散完成'],['事件控制',null,'现场指挥','待温度稳定 30 分钟后确认'],['复核、调查与归档',null,'安消专业室','']]},
  {id:'ZD-AF-20261209-01',cat:'sec',name:'昆明某变电站周界入侵事件',lvl:'三级响应',type:'重大入侵',t:new Date(NOW.getFullYear(),NOW.getMonth(),9,1,42),site:SITES.find(s=>s.ci===KM&&s.type==='变电站')||SITES[0],state:'已归档',lead:'昆明供电局安保部',
    force:'安保队 6 人、属地派出所',progress:'入侵人员已移交公安，围栏已修复',tl:[['事件发现/告警触发',0,'周界报警系统','防区 3 触网 + 视频检测到 2 人'],['事件核实',2,'值班员','确认入侵'],['事件升级与响应启动',5,'值班主管','启动三级响应'],['响应级别及指挥关系确认',6,'昆明供电局安保部',''],['处置力量/责任人员安排',8,'安保部','安保队 6 人出动，联动属地派出所'],['现场到达与处置反馈',21,'安保队','人员控制，移交公安'],['事件控制',38,'安保部','事件控制'],['复核、调查与归档',2880,'安消专业室','调查报告归档']]}];
MAJOR[0].alarmId=ALARMS.find(a=>a.upgraded).id;

/* ---------- 人财物（只给总览，不做台账） ---------- */
export function resource(inS){const S=SITES.filter(inS);const sum=f=>S.reduce((t,s)=>t+f(s),0);
  return{people:sum(s=>s.staff.internal+s.staff.temp+s.staff.fire+s.staff.pro),qual:sum(s=>s.work.qual),certSoon:sum(s=>s.cert.soon+s.cert.expired),
    prop:{sub:sum(s=>s.prop.sub),ess:sum(s=>s.prop.ess),trans:sum(s=>s.prop.trans),key:sum(s=>s.prop.key)},
    mat:{安保:sum(s=>Object.values(s.mat['安全工器具']).reduce((a,b)=>a+b,0)),劳保:sum(s=>Object.values(s.mat['劳保用品']).reduce((a,b)=>a+b,0)),消防:sum(s=>Object.values(s.mat['消防设备']).reduce((a,b)=>a+b,0)+Object.values(s.mat['应急物资']).reduce((a,b)=>a+b,0))}}}
export const HAZARD_OPEN=(inS)=>SITES.filter(inS).reduce((t,s)=>t+(s.risk<=2?2:s.risk===3?1:0),0);

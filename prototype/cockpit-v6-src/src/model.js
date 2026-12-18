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
export const FIRE_TYPES=['火灾报警主机火警信号','感烟/感温探测异常','重点防火部位烟雾/温度异常','电气火灾监测异常','可燃气体浓度异常','消防水池/水箱液位异常','消防管网压力异常','消防水泵运行异常','储能设施温度/烟雾异常','消防设备故障/屏蔽/离线'];
export const FIRE_SYS={'火灾报警主机火警信号':'火灾自动报警系统','感烟/感温探测异常':'火灾自动报警系统','重点防火部位烟雾/温度异常':'重点防火部位监测','电气火灾监测异常':'电气火灾监控系统','可燃气体浓度异常':'可燃气体监测系统','消防水池/水箱液位异常':'消防水系统','消防管网压力异常':'消防水系统','消防水泵运行异常':'消防水系统','储能设施温度/烟雾异常':'储能设施消防监测','消防设备故障/屏蔽/离线':'火灾自动报警系统'};
const TYPE_W={sec:[.30,.14,.16,.10,.08,.22],fire:[.05,.2,.08,.14,.06,.08,.07,.05,.04,.23]};
const TYPE_META={
 '周界入侵/防区异常':{n:['周界防区 {z} 触网告警','周界防区 {z} 断线','防区 {z} 入侵报警'],dev:'周界防区 {z}',src:'周界报警系统',devCat:'周界防护设备',area:()=>pick(AREAS_SEC.slice(1,5))},
 '陌生人员或异常人员':{n:['陌生人员人脸识别告警','黑名单人员出现','异常人员徘徊'],dev:'{a}人脸识别机',src:'人脸识别系统',devCat:'人员识别设备',area:()=>pick(['大门出入口','主控楼','储能舱区'])},
 '人员异常通行/未授权通行':{n:['未授权人员刷卡进入','尾随通行','授权时段外通行'],dev:'{a}门禁',src:'门禁系统',devCat:'门禁/道闸设备',area:()=>pick(['大门出入口','主控楼','高压室'])},
 '车辆异常通行':{n:['陌生车辆闯入','车辆逆向通行','车辆超时停放'],dev:'大门车牌识别',src:'车辆识别系统',devCat:'车辆识别设备',area:()=>'大门出入口'},
 '重点区域超时滞留':{n:['储能舱区人员超时滞留','主变区人员超时滞留','周界区域人员徘徊'],dev:'{a}智能球机',src:'视频智能分析',devCat:'视频监控设备',area:()=>pick(['储能舱区','主变区','周界北侧'])},
 '安防设备异常':{n:['摄像机离线','周界控制器故障','门禁控制器通讯中断','视频遮挡'],dev:'{a}{d}',src:'设备运维监测',devCat:'视频监控设备',area:()=>pick(AREAS_SEC)},
 '火灾报警主机火警信号':{n:['火灾报警主机火警','手动报警按钮动作','联动模块火警'],dev:'{a}感烟探测器 {p}',src:'火灾自动报警系统',devCat:'火灾自动报警系统',area:()=>pick(AREAS_FIRE)},
 '感烟/感温探测异常':{n:['感烟探测器报警','感温探测器报警','探测器污染预警'],dev:'{a}探测器 {p}',src:'火灾自动报警系统',devCat:'火灾自动报警系统',area:()=>pick(AREAS_FIRE)},
 '重点防火部位烟雾/温度异常':{n:['视频烟火识别告警','电缆夹层温度异常','蓄电池室烟雾异常'],dev:'{a}烟火识别摄像机',src:'重点部位监测系统',devCat:'重点防火部位监测',area:()=>pick(['电缆夹层','蓄电池室','高压室','主变区'])},
 '电气火灾监测异常':{n:['剩余电流超限','线路温度超限'],dev:'{a} {c}# 回路监测器',src:'电气火灾监控系统',devCat:'电气火灾监控系统',area:()=>pick(['配电室','电缆夹层','高压室'])},
 '可燃气体浓度异常':{n:['可燃气体浓度超限','CO 浓度异常'],dev:'{a}可燃气体探测器',src:'可燃气体监测系统',devCat:'可燃气体监测系统',area:()=>pick(['蓄电池室','电缆夹层','储能舱区'])},
 '消防水池/水箱液位异常':{n:['消防水池液位低','高位水箱液位低'],dev:'消防泵房 1# 水池液位计',src:'消防水监测系统',devCat:'消防水系统',area:()=>'消防泵房'},
 '消防管网压力异常':{n:['管网不利点压力低','管网压力波动'],dev:'管网不利点压力变送器',src:'消防水监测系统',devCat:'消防水系统',area:()=>'消防泵房'},
 '消防水泵运行异常':{n:['消防泵自动启动失败','稳压泵频繁启停','消防泵控制柜故障'],dev:'消防泵房 {c}# 消防泵控制柜',src:'消防水监测系统',devCat:'消防水系统',area:()=>'消防泵房'},
 '储能设施温度/烟雾异常':{n:['储能舱簇温异常升高','储能舱烟雾报警'],dev:'储能舱 {c}# 簇级温感',src:'储能消防系统',devCat:'储能设施消防监测',area:()=>'储能舱区'},
 '消防设备故障/屏蔽/离线':{n:['探测器故障','回路通讯故障','气体灭火控制器离线','设备屏蔽超时','喷淋末端试水装置异常'],dev:'{a}{p} 号设备',src:'火灾自动报警系统',devCat:'火灾自动报警系统',area:()=>pick(AREAS_FIRE)},
};
export const LVN=['','重大风险','较大风险','一般风险','低风险'];
export const LVC=['','#ff4d4f','#ff8a3d','#ffc53d','#3ba1ff'];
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
const PLAN={sec:{total:286,open:{待核实:5,待派发:3,待接收:5,处理中:17,待复核:7},lv:{1:1,2:8,3:16,4:12},over:4},
            fire:{total:214,open:{待核实:3,待派发:2,待接收:3,处理中:11,待复核:4},lv:{1:1,2:5,3:10,4:7},over:2}};
let seq=0;
export const ALARMS=[];
function mkAlarm(cat,status,lv,t,opts={}){
  const types=cat==='sec'?SEC_TYPES:FIRE_TYPES;const type=opts.type||wpick(types.map((x,i)=>[x,TYPE_W[cat][i]]));
  const s=opts.site||wpick(SITES.map(x=>[x,(5-x.risk)*(type==='储能设施温度/烟雾异常'?(x.type==='储能电站'?1:0):1)+.01]));
  const M=TYPE_META[type];const area=M.area();const fill=t=>t.replace('{z}',RI(1,8)).replace('{a}',area).replace('{p}',RI(1,4)+'-0'+RI(10,60)).replace('{w}',pick(['1# 消防水池','管网不利点','1# 消防泵'])).replace('{c}',RI(1,10)).replace('{d}',pick(['摄像机','控制器','门禁']));
  const name=opts.name||fill(M.n[seq%M.n.length]);
  const devCat=type==='消防设备故障/屏蔽/离线'&&/喷淋|气体灭火/.test(name)?'自动灭火系统':M.devCat;const robot=opts.robot!==undefined?opts.robot:(cat==='sec'?(/周界|滞留|设备异常/.test(type)&&rng()<.32?pick(['巡检无人机','巡检机器狗']):null):(/感烟|故障|电气|部位/.test(type)&&rng()<.2?'巡检机器狗':null));
  const t0=t,found=new Date(t0.getTime()+RI(5,90)*1000);
  const a={id:`${cat==='sec'?'AF':'XF'}-${NOW.getFullYear()}${pad(NOW.getMonth()+1)}${pad(t0.getDate())}-${String(++seq).padStart(4,'0')}`,cat,type,name,lv,status,t:t0,found,site:s,area,
    device:fill(M.dev),devCat,src:robot||M.src,robot,unit:siteUnit(s),over:false,owner:null,ownerUnit:null,tl:[],deadline:null,upgraded:false,photos:rng()<.6?RI(1,4):0};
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
// V6：模拟数据加密——每个县区都有安防、消防未闭环告警，每个场所本月都有安防、消防告警，下钻到任何层级都不出现空白
const OPEN_ST=[['待核实',.14],['待派发',.08],['待接收',.13],['处理中',.46],['待复核',.19]];
const COUNTY_SITES=(()=>{const m={};SITES.forEach(s=>(m[s.ki]=m[s.ki]||[]).push(s));return m})();
const okType=(t,s)=>t!=='储能设施温度/烟雾异常'||s.type==='储能电站';
const typeFor=(cat,s,i)=>{const T=cat==='sec'?SEC_TYPES:FIRE_TYPES;for(let k=0;k<T.length;k++){const t=T[(i+k)%T.length];if(okType(t,s))return t}return T[0]};
const citySeen={};
function build(cat){const TY=cat==='sec'?SEC_TYPES:FIRE_TYPES;let ti=0;const spanOpen=Math.min(9*24*60,(NOW-MONTH0)/60000-60);const span=(NOW-MONTH0)/60000;
  const openSt=()=>wpick(OPEN_ST);
  // 1) 每个场所至少 1 条未闭环；单场所县区再补 1 条（每个州市首条为重大风险）
  Object.values(COUNTY_SITES).forEach(L=>{const list=L.length===1?[L[0],L[0]]:L;list.forEach((x,k)=>{const key=cat+x.ci;let lv;if(!citySeen[key]){lv=1;citySeen[key]=1}else lv=wpick([[2,.3],[3,.42],[4,.28]]);
    ALARMS.push(mkAlarm(cat,lv===1?'处理中':openSt(),lv,new Date(NOW.getTime()-RI(20,spanOpen)*60000),{site:x,type:typeFor(cat,x,ti++)}))})});
  // 2) 每个场所本月至少 2 条已闭环
  SITES.forEach((x,k)=>{for(let j=0;j<2;j++)ALARMS.push(mkAlarm(cat,'已闭环',wpick([[1,.02],[2,.18],[3,.45],[4,.35]]),new Date(MONTH0.getTime()+R(0,span-360)*60000),{site:x,type:typeFor(cat,x,k*3+j*5)}))});
  // 3) 按权重补足本月总量
  const target=cat==='sec'?1686:1386;const have=()=>ALARMS.filter(a=>a.cat===cat).length;
  while(have()<target){const t=new Date(MONTH0.getTime()+R(0,span-360)*60000);ALARMS.push(mkAlarm(cat,'已闭环',wpick([[1,.02],[2,.18],[3,.45],[4,.35]]),t))}
  // 超时：在已派发、尚未闭环的事件中标记
  const cands=ALARMS.filter(a=>a.cat===cat&&isOpen(a)&&a.deadline);shuffle(cands).slice(0,cat==='sec'?18:12).forEach(a=>{a.over=true;a.deadline=new Date(NOW.getTime()-RI(15,240)*60000)})}
build('sec');
// 消防：重大事件对应的告警（处理中 · 已升级重大事件），先替换一条重大风险的处理中告警
build('fire');
{const lv1=ALARMS.find(a=>a.cat==='fire'&&isOpen(a)&&a.lv===1);let tg=lv1;if(lv1.status!=='处理中'){tg=ALARMS.find(a=>a.cat==='fire'&&a.status==='处理中');const l=tg.lv;tg.lv=1;lv1.lv=l}
  const i=ALARMS.indexOf(tg);const old=tg;const keepOld=tg.site.ki!==EMG.ki;
  const a=mkAlarm('fire','处理中',1,EMG_T,{type:'储能设施温度/烟雾异常',site:EMG,name:'3# 储能舱簇温异常升高（68.4℃）',robot:null});
  a.device='3# 储能舱 2 簇温度传感器 T-0312';a.area='储能舱区';a.upgraded=true;a.over=old.over;a.id=old.id.replace(/\d{4}$/,'0001');
  a.tl=[{node:'告警产生',time:EMG_T,who:'储能消防系统',note:'T-0312 上报簇温 68.4℃（阈值 60℃）',res:'已产生'},{node:'平台接收',time:new Date(EMG_T.getTime()+6000),who:'事件总线',note:'归一为标准消防告警事件；视频烟雾、可燃气体同时触发，融合研判定级重大风险',res:'已接收'},
    {node:'核实/确认',time:new Date(EMG_T.getTime()+60000),who:'周海（值班员）',note:'调阅 3# 舱视频确认冒烟迹象',res:'已确认'},{node:'任务派发',time:new Date(EMG_T.getTime()+3*60000),who:'周海（值班员）',note:'派发至 呈贡供电局 · 运维班，时限 10 分钟',res:'已派发'},
    {node:'人员接收',time:new Date(EMG_T.getTime()+4*60000),who:'赵勇',note:'已接收，携带呼吸器前往',res:'已接收'},{node:'现场处置',time:new Date(EMG_T.getTime()+9*60000),who:'赵勇',note:'确认通风启动、气体灭火待命；已升级为重大消防事件，启动二级响应',res:'处置中'}];
  a.owner='赵勇';a.ownerUnit='呈贡供电局';a.deadline=new Date(EMG_T.getTime()+13*60000);if(keepOld){old.lv=2;a.id=a.id.replace(/\d{4}$/,'0001');ALARMS.push(a)}else ALARMS[i]=a}
{const E=()=>ALARMS.filter(a=>a.type==='电气火灾监测异常'&&isOpen(a));if(E().length<2){const a=ALARMS.find(x=>x.type==='感烟/感温探测异常'&&isOpen(x)&&!x.upgraded);
  Object.assign(a,{type:'电气火灾监测异常',name:'剩余电流超限',device:'配电室 3# 回路监测器',devCat:'电气火灾监控系统',area:'配电室',src:'电气火灾监控系统'});a.tl[0].note=`${a.device} 上报：${a.name}`}
  const L=E();L.forEach((a,i)=>{a.name=i%2?'线路温度超限':'剩余电流超限';a.tl[0].note=`${a.device} 上报：${a.name}`})}
{const g=ALARMS.find(a=>a.type==='人员异常通行/未授权通行'&&isOpen(a)&&!/门禁|尾随/.test(a.name));if(g&&!ALARMS.some(a=>isOpen(a)&&/门禁/.test(a.name))){g.name='门禁强行开启';g.tl[0].note=`${g.device} 上报：${g.name}`}}
ALARMS.sort((a,b)=>b.t-a.t);

/* ---------- 设备 ---------- */
// 安防 2,480 台：在线 2,421 · 告警 18 · 故障 12 · 离线 29（屏蔽 0）；消防 6,320 台：在线 6,188 · 告警 21 · 故障 34 · 屏蔽 22 · 离线 55
export const DEV_CATS={sec:[['视频监控设备',1320,[1289,5,4,0,22]],['周界防护设备',420,[410,5,3,0,2]],['门禁/道闸设备',310,[303,3,2,0,2]],['人员识别设备',240,[236,2,1,0,1]],['车辆识别设备',130,[127,1,1,0,1]],['其他安防设备',60,[56,2,1,0,1]]],
  fire:[['火灾自动报警系统',2900,[2840,6,14,10,30]],['消防水系统',520,[507,3,4,2,4]],['自动灭火系统',640,[630,2,3,2,3]],['电气火灾监控系统',980,[960,3,6,3,8]],['可燃气体监测系统',420,[411,2,3,1,3]],['重点防火部位监测',240,[233,2,2,2,1]],['储能设施消防监测',620,[607,3,2,2,6]]]};
export const DST=['在线','告警','故障','屏蔽','离线'];
export const DSTC={在线:'#0aac23',告警:'#dc3c3d',故障:'#f18a59',屏蔽:'#7d8aa3',离线:'#45526b'};
const CODE={视频监控设备:'SP',周界防护设备:'ZJ','门禁/道闸设备':'MJ',人员识别设备:'RL',车辆识别设备:'CP',其他安防设备:'QT',火灾自动报警系统:'HZ',消防水系统:'XS',自动灭火系统:'MH',电气火灾监控系统:'DQ',可燃气体监测系统:'KR',储能设施消防监测:'CN',重点防火部位监测:'ZD'};
const DNAME={视频监控设备:['球机','枪机','半球'],周界防护设备:['防区控制器','电子围栏'],'门禁/道闸设备':['门禁控制器','道闸'],人员识别设备:['人脸识别机'],车辆识别设备:['车牌识别仪'],其他安防设备:['报警按钮','声光报警器'],
  火灾自动报警系统:['感烟探测器','感温探测器','手动报警按钮','火灾报警主机'],消防水系统:['液位计','压力变送器','消防泵控制柜'],自动灭火系统:['喷淋末端试水装置','气体灭火控制器','湿式报警阀'],电气火灾监控系统:['剩余电流探测器','测温探测器'],可燃气体监测系统:['可燃气体探测器'],储能设施消防监测:['簇级温感','舱级烟感','舱级可燃气体探测器'],重点防火部位监测:['烟火识别摄像机','线型感温电缆']};
export const DEVICES=[];
['sec','fire'].forEach(cat=>DEV_CATS[cat].forEach(([c,tot,cnt])=>{const sts=[];DST.forEach((s,i)=>{for(let k=0;k<cnt[i];k++)sts.push(s)});shuffle(sts);
  const ss=SITES.filter(s=>c==='储能设施消防监测'?s.type==='储能电站':true);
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
const MON_BASE={sec:[2678,2863,2760,2932,2850],fire:[2252,2143,2307,2240,2279]};
export function trend(cat,inS){const L=monthAlarms(cat,inS);const k=SITES.filter(inS).length/SITES.length;
  const labels=[...Array(6)].map((_,i)=>{const d=new Date(NOW.getFullYear(),NOW.getMonth()-5+i,1);return(d.getMonth()+1)+'月'});
  return{labels,values:[...MON_BASE[cat].map(v=>Math.round(v*k)),L.length],partial:`${NOW.getMonth()+1}月截至${NOW.getDate()}日`}}

/* ---------- 消防处置时间线（11 节点，由标准记录映射，不伪造） ---------- */
export const FIRE_NODES=['原始信号产生','平台接收','告警归一/事件生成','视频或现场核实','事件确认/风险分级','任务派发','人员接收','现场检查、维修或处置','结果反馈','复核','关闭或升级为重大火灾应急事件'];
const F_MAP=[[0],[1,2],[3,4],[5],[6],[7],[8],[9],[10]];
export function nodesOf(a){if(a.cat!=='fire')return{names:NODES,recs:a.tl.map(r=>({...r}))};
  const recs=[];a.tl.forEach((r,i)=>{const tgt=F_MAP[i];tgt.forEach((k,j)=>{const t=new Date(r.time.getTime()+(j?Math.max(3000,(i===1?4000:40000)):0));
    let note=r.note,res=r.res,who=r.who;if(i===1&&j===0)note='接收主机原始信号与传感器数据';if(i===1&&j===1){note=r.note;res='已生成'}
    if(i===2&&j===0){note=r.note.includes('视频')?r.note:'调阅关联视频与传感器曲线核实';res='已核实'}if(i===2&&j===1){note=`确认为标准消防事件，定级${LVN[a.lv]}`;res='已确认'}
    recs[k]={node:FIRE_NODES[k],time:t,who,note,res}})});
  return{names:FIRE_NODES,recs:recs.filter(Boolean)}}

/* ---------- 月度与日度趋势（全部来自同一组记录 + 历史月份基数） ---------- */
const MON_HIST={sec:[2486,2417,2570,2660,2742,2783,2678,2863,2760,2932,2850],fire:[2043,1975,2107,2181,2147,2198,2252,2143,2307,2240,2279]};
export function trend12(cat,inS){const k=SITES.filter(inS).length/SITES.length;const L=monthAlarms(cat,inS);
  const labels=[...Array(12)].map((_,i)=>{const d=new Date(NOW.getFullYear(),NOW.getMonth()-11+i,1);return(d.getMonth()+1)+'月'});
  return{labels,values:[...MON_HIST[cat].map(v=>Math.round(v*k)),L.length]}}
export function daily(cat,inS,type){const L=monthAlarms(cat,inS).filter(a=>!type||a.type===type);const n=NOW.getDate();const v=Array(n).fill(0);L.forEach(a=>{const d=a.t.getDate()-1;if(d>=0&&d<n)v[d]++});
  return{labels:[...Array(n)].map((_,i)=>(i+1)+'日'),values:v}}

/* ---------- 巡检机器人 ---------- */
export const ROBOT={
  dog:{name:'机器狗',fleet:24,online:22,task:412,done:398,points:1840,km:612,eff:62,cost:196,costTarget:230},
  uav:{name:'无人机',fleet:12,online:11,task:186,done:179,points:1020,km:730,eff:56,cost:104,costTarget:130},
  save:{eff:60,cost:300,costTarget:360,day:2860,dayTarget:3200,acc:93.4}};
export const robotAlarms=kind=>ALARMS.filter(a=>a.robot===(kind==='dog'?'巡检机器狗':'巡检无人机'));
export function robotTasks(kind){const r=mulberry32(kind==='dog'?7:9);const L=[];const n=40;
  for(let i=0;i<n;i++){const s=SITES[Math.floor(r()*SITES.length)];const t=new Date(NOW.getTime()-Math.floor(r()*17*24*60)*60000);const pts=kind==='dog'?18+Math.floor(r()*20):8+Math.floor(r()*14);
    const ab=robotAlarms(kind).filter(a=>a.site===s).length;L.push({id:`${kind==='dog'?'JQ':'WR'}-${pad(t.getMonth()+1)}${pad(t.getDate())}-${String(i+1).padStart(3,'0')}`,t,s,
      route:kind==='dog'?['储能舱区环线','主变区环线','全站综合巡检'][i%3]:['周界全线航线','主变区航线','站区全景航线'][i%3],pts,dev:(kind==='dog'?'机器狗 R-':'无人机 U-')+pad(1+i%(kind==='dog'?24:12)),
      res:i<3?'执行中':ab?`发现异常 ${ab} 处`:'正常',done:i>=3})}
  return L.sort((a,b)=>b.t-a.t)}

/* ---------- 专业巡检任务（安防 / 消防） ---------- */
export function inspTasks(cat){const r=mulberry32(cat==='sec'?31:37);const L=[];const SRC=cat==='sec'?['人工巡检','视频智能巡检','机器狗/无人机']:['人工消防巡检','视频智能巡检','机器狗参与'];
  const RT=cat==='sec'?['周界全线','大门出入口','主控楼及重点区域','储能舱区'] :['消防泵房及水池','电缆夹层','蓄电池室','储能舱区','主控楼消防设施'];
  for(let i=0;i<SITES.length*2;i++){const s=SITES[i%SITES.length];const t=new Date(NOW.getTime()-Math.floor(r()*18*24*60)*60000);const src=SRC[i%3];const ab=r()<.22;
    L.push({id:`${cat==='sec'?'AX':'XX'}-${pad(t.getMonth()+1)}${pad(t.getDate())}-${String(i+1).padStart(4,'0')}`,t,s,src,route:RT[i%RT.length],pts:6+Math.floor(r()*24),
      who:src.startsWith('人工')?pname():src.includes('视频')?'视频巡检任务':(i%2?'机器狗 R-'+pad(1+i%24):'无人机 U-'+pad(1+i%12)),res:i<4?'执行中':ab?'发现异常':'正常',done:i>=4})}
  return L.sort((a,b)=>b.t-a.t)}
export const INSP={sec:{plan:3260,done:3101,src:[1695,978,587]},fire:{plan:3480,done:3352,src:[2227,626,627]}};
export const FIRE_HZ=(()=>{const r=mulberry32(77);const T=['灭火器压力不足','疏散指示标志损坏','防火门闭门器失效','电缆孔洞封堵不严','消防通道占用','喷淋头遮挡','消防水泵手自动状态异常','应急照明不亮'];const L=[];
  SITES.forEach((s,i)=>{if(i%5===4)return;const k=r();const st=k<.04?'超期未整改':k<.22?'待整改':k<.32?'待复核':'已整改';const due=new Date(NOW.getTime()+((st==='超期未整改'?-1:1)*(1+Math.floor(r()*9)))*864e5);
    L.push({id:'YH-'+pad(NOW.getMonth()+1)+String(i+1).padStart(4,'0'),type:T[i%T.length],site:s,area:pick(AREAS_FIRE),unit:siteUnit(s),due,st,who:pname(),review:st==='已整改'?'复核通过':st==='待复核'?'待复核':'—'})});
  Object.values(COUNTY_SITES).forEach(Ls=>{if(!L.some(h=>Ls.includes(h.site)&&h.st!=='已整改')){const s=Ls[0];L.push({id:'YH-X'+s.id,type:'灭火器压力不足',site:s,area:'主控楼',unit:siteUnit(s),due:new Date(NOW.getTime()+3*864e5),st:'待整改',who:pname(),review:'—'})}});
  return L})();

/* ---------- 重大事件（日常告警与重大事件分开；只有完成确认/升级的事件进入） ---------- */
export const SEC_MNODES=['事件发现/告警触发','事件核实','事件升级与响应启动','响应级别及指挥关系确认','处置力量/责任人员安排','现场到达与处置反馈','事件控制','复核、调查与归档'];
export const FIRE_MNODES=['火警信号/事件发现','现场核实与事件确认','事件升级及响应启动','响应级别、指挥关系和参与岗位确认','消防联动预案匹配及执行状态','消防队伍/人员/装备/物资调度','消防水源和现场保障','现场处置与进展回传','火情受控','复核、调查、报送和归档'];
const upg=(cat,st,lv,not)=>{const a=ALARMS.find(x=>x.cat===cat&&x.status===st&&x.lv===lv&&!x.upgraded&&!(not||[]).includes(x.site));a.upgraded=true;return a};
const aS1=upg('sec','处理中',2),aS2=upg('sec','待复核',2,[aS1.site]),aF2=upg('fire','处理中',2,[EMG]);
const aF3=ALARMS.find(x=>x.cat==='fire'&&x.status==='待核实'&&x.site!==EMG);aF3.pendingUp=true;
const M=(o)=>({...o,t:o.alarm?o.alarm.t:o.t,site:o.alarm?o.alarm.site:o.site,alarmId:o.alarm?o.alarm.id:null});
const mt=(arr)=>arr;
export const MAJOR=[
  M({id:'ZD-XF-'+NOW.getFullYear()+pad(NOW.getMonth()+1)+pad(NOW.getDate())+'-01',cat:'fire',name:`${EMG.name} 3# 储能舱热失控风险`,lvl:'二级响应',type:'储能设施火灾风险',alarm:ALARMS.find(a=>a.site===EMG&&a.upgraded),state:'现场处置中',area:'储能舱区 3# 舱',
    lead:'省公司应急指挥中心（指挥长 刘建国）',force:'呈贡运维班 6 人、昆明应急抢修队 18 人',mat:'正压式呼吸器 8 套、移动排烟机 2 台、灭火毯 20 条',water:'1# 消防水池液位 4.6 m，管网压力 0.42 MPa，正常',
    ext:'已电话通报属地消防救援站，联络状态：已联络，等待到场反馈（演示）',progress:'簇温回落至 52.1℃，持续监测；气体灭火系统待命',
    tl:[[0,'储能消防系统','3# 舱 2 簇 68.4℃，视频烟雾、可燃气体同时触发'],[1,'值班员 周海','调阅视频确认冒烟迹象'],[4,'值班主管','升级为重大消防事件，启动二级响应'],[5,'省公司应急指挥中心','指挥长 刘建国；参与岗位：运维、安消、调度'],
      [6,'储能消防系统','匹配《储能电站火灾专项预案》；联动 5 项，1 项超时（见联动执行）'],[7,'指挥长','调派昆明应急抢修队，调拨物资 3 类'],[8,'运维班 赵勇','水池液位、管网压力正常'],[12,'运维班 赵勇','通风启动、人员疏散完成，回传现场画面'],[null,'现场指挥','待温度稳定 30 分钟后确认'],[null,'安消专业室','']],
    link:[['视频复核','视频监控系统',0.2,'成功',0.3,''],['门禁解锁/疏散通行','门禁系统',1.1,'成功',1.2,''],['应急广播','广播系统',1.1,'超时',null,'储能舱区分区 2 无回执；已由值班员人工喊话接管'],['声光告警','火灾报警系统',0.1,'成功',0.1,''],['喷淋/气体灭火系统动作','气体灭火控制器',null,'待命',null,'未达启动条件，保持自动待命']]}),
  M({id:'ZD-XF-'+NOW.getFullYear()+pad(NOW.getMonth()+1)+'-02',cat:'fire',name:`${aF2.site.name} 电缆夹层火情`,lvl:'三级响应',type:'电气火灾',alarm:aF2,state:'已控制/待复核',area:'电缆夹层',
    lead:`${cityUnit(aF2.site.ci)}安监部`,force:`${siteUnit(aF2.site)}运维班 5 人`,mat:'干粉灭火器 12 具、红外测温仪 2 台',water:'管网压力 0.38 MPa，正常',ext:'未请求属地消防救援力量',progress:'明火已扑灭，过火电缆已隔离，待专业复核',
    tl:[[0,'电气火灾监控系统','线路温度 96℃ + 感烟探测器报警'],[2,'值班员','视频确认有烟'],[6,'值班主管','启动三级响应'],[7,`${cityUnit(aF2.site.ci)}安监部`,'牵头处置'],[8,'火灾报警系统','声光告警、广播联动完成'],[10,'安监部','运维班 5 人出动'],[12,'运维班','消防水系统正常'],[26,'运维班','扑灭明火，隔离过火电缆'],[48,'现场负责人','火情受控'],[null,'安消专业室','']],
    link:[['视频复核','视频监控系统',0.3,'成功',0.4,''],['门禁解锁/疏散通行','门禁系统',1.0,'成功',1.1,''],['应急广播','广播系统',1.0,'成功',1.1,''],['声光告警','火灾报警系统',0.1,'成功',0.1,''],['喷淋系统动作','自动灭火系统',null,'未触发',null,'电缆夹层为气体保护区，未达动作条件']]}),
  M({id:'ZD-XF-'+NOW.getFullYear()+pad(NOW.getMonth()+1)+'-03',cat:'fire',name:`${aF3.site.name} ${aF3.name}（待确认是否升级）`,lvl:'待定级',type:'待确认事件',alarm:aF3,state:'待确认/待启动',area:aF3.area,
    lead:'值班主管（待指定）',force:'—',mat:'—',water:'正常',ext:'—',progress:'等待视频与现场核实，满足条件后由有权限人员启动响应',tl:[[0,aF3.src,aF3.name],[null,'值班员','现场核实'],[null,'值班主管',''],[null,'',''],[null,'',''],[null,'',''],[null,'',''],[null,'',''],[null,'',''],[null,'','']],link:[]}),
  M({id:'ZD-XF-'+NOW.getFullYear()+pad(NOW.getMonth()+1)+'-00',cat:'fire',name:(SITES.find(s=>CITIES[s.ci].name==='曲靖市'&&s.type==='变电站')||SITES[5]).name+' 主变区火情',lvl:'三级响应',type:'设备火灾',t:new Date(NOW.getFullYear(),NOW.getMonth(),6,15,12),site:SITES.find(s=>CITIES[s.ci].name==='曲靖市'&&s.type==='变电站')||SITES[5],state:'已归档',area:'主变区',
    lead:'曲靖供电局安监部',force:'运维班 8 人、属地消防 1 支',mat:'泡沫灭火剂 2 t',water:'正常',ext:'属地消防救援站到场协助（已归档记录）',progress:'已归档',tl:[[0,'火灾报警系统','主变区感温报警'],[2,'值班员','确认'],[5,'值班主管','启动三级响应'],[6,'安监部',''],[7,'',''],[9,'',''],[10,'',''],[30,'',''],[55,'','火情受控'],[4320,'安消专业室','调查报告归档']],link:[]}),
  M({id:'ZD-AF-'+NOW.getFullYear()+pad(NOW.getMonth()+1)+'-01',cat:'sec',name:`${aS1.site.name} 周界多人翻越入侵`,lvl:'三级响应',type:'重大入侵',alarm:aS1,state:'现场处置中',area:aS1.area,
    lead:`${cityUnit(aS1.site.ci)}安保部`,force:`${siteUnit(aS1.site)}安保队 6 人，已通报属地派出所`,progress:'1 人已控制，另 1 人沿周界北侧逃离，正在搜索；视频持续跟踪',
    tl:[[0,'周界报警系统','防区 3 触网 + 视频检测到 2 人翻越'],[2,'值班员','视频确认入侵'],[5,'值班主管','升级重大安防事件，启动三级响应'],[6,`${cityUnit(aS1.site.ci)}安保部`,'牵头处置'],[8,'安保部','安保队 6 人出动'],[19,'安保队','到达现场，控制 1 人'],[null,'安保部',''],[null,'安消专业室','']]}),
  M({id:'ZD-AF-'+NOW.getFullYear()+pad(NOW.getMonth()+1)+'-02',cat:'sec',name:`${aS2.site.name} 重点区域人员闯入`,lvl:'四级响应',type:'重点区域安全事件',alarm:aS2,state:'已控制/待复核',area:aS2.area,
    lead:`${siteUnit(aS2.site)}安保队`,force:'安保队 3 人',progress:'闯入人员为外包施工人员走错区域，已带离并补登记，待复核',
    tl:[[0,'视频智能分析','重点区域闯入'],[3,'值班员','确认'],[6,'值班主管','启动四级响应'],[7,'安保队',''],[8,'安保队','3 人出动'],[17,'安保队','人员带离'],[35,'安保队','事件控制'],[null,'安消专业室','']]}),
  M({id:'ZD-AF-'+NOW.getFullYear()+pad(NOW.getMonth()+1)+'-00',cat:'sec',name:(SITES.find(s=>s.ci===KM&&s.type==='变电站')||SITES[0]).name+' 周界入侵事件',lvl:'三级响应',type:'重大入侵',t:new Date(NOW.getFullYear(),NOW.getMonth(),9,1,42),site:SITES.find(s=>s.ci===KM&&s.type==='变电站')||SITES[0],state:'已归档',area:'周界东侧',lead:'昆明供电局安保部',
    force:'安保队 6 人、属地派出所',progress:'入侵人员已移交公安，围栏已修复',tl:[[0,'周界报警系统','防区 3 触网'],[2,'值班员','确认入侵'],[5,'值班主管','启动三级响应'],[6,'安保部',''],[8,'安保部','安保队 6 人出动'],[21,'安保队','移交公安'],[38,'安保部','事件控制'],[2880,'安消专业室','调查报告归档']]})];
export const majorNodes=m=>m.cat==='fire'?FIRE_MNODES:SEC_MNODES;

/* ---------- 人财物总览（只给总览，详情进后台） ---------- */
export function resource(inS){const S=SITES.filter(inS);const sum=f=>S.reduce((t,s)=>t+f(s),0);const k=Math.max(.02,S.length/SITES.length);
  const people=sum(s=>s.staff.internal+s.staff.temp+s.staff.fire+s.staff.pro);
  const mat=c=>sum(s=>Object.values(s.mat[c]).reduce((a,b)=>a+b,0));
  return{people:{total:people,sec:sum(s=>s.staff.internal),fire:sum(s=>s.staff.fire),pro:sum(s=>s.staff.pro),temp:sum(s=>s.staff.temp),certValid:sum(s=>s.cert.valid),certSoon:sum(s=>s.cert.soon),certExp:sum(s=>s.cert.expired)+Math.max(1,Math.round(9*k)),qual:Math.max(1,sum(s=>s.work.qual)),onduty:Math.round(people*.32)},
    prop:[['变电站/换流站',sum(s=>s.prop.sub)],['变压器',sum(s=>s.prop.trans)],['储能电站',sum(s=>s.prop.ess)],['重点设备',sum(s=>s.prop.key)],['重点设备异常',Math.max(1,sum(s=>s.prop.abn))]],
    mat:{sec:mat('安全工器具'),fire:mat('消防设备'),emg:mat('应急物资'),lab:mat('劳保用品'),warn:Math.max(2,Math.round(46*k)),soon:Math.max(1,Math.round(23*k))}}}
export const HAZARD_OPEN=(inS)=>SITES.filter(inS).reduce((t,s)=>t+(s.risk<=2?2:s.risk===3?1:0),0);

/* ---------- 消防水系统 / 重点部位 / 储能（异常数与未闭环告警一致） ---------- */
const openOf=(t,inS)=>ALARMS.filter(a=>a.type===t&&isOpen(a)&&inS(a.site));
export function waterStat(inS){const S=SITES.filter(inS);const n=S.length;const tank=n+Math.round(n*.45),pump=n*2,pipe=n*2;
  const tA=openOf('消防水池/水箱液位异常',inS),pA=openOf('消防管网压力异常',inS),uA=openOf('消防水泵运行异常',inS);const d=devStat('fire',inS,'消防水系统');
  return{tank,tankAb:tA.length,pipe,pipeAb:pA.length,pump,pumpRun:Math.max(1,Math.round(n*.08)),pumpFault:uA.length,alarms:tA.length+pA.length+uA.length,mon:d,A:{tank:tA,pipe:pA,pump:uA},
    month:ALARMS.filter(a=>/液位|管网|水泵/.test(a.type)&&inS(a.site)).length}}
export function keyStat(inS){const S=SITES.filter(inS);const kp=openOf('重点防火部位烟雾/温度异常',inS);const el=openOf('电气火灾监测异常',inS),gas=openOf('可燃气体浓度异常',inS),es=openOf('储能设施温度/烟雾异常',inS);
  const ESS=S.filter(s=>s.type==='储能电站');
  return{parts:S.length*4+S.filter(s=>s.type==='储能电站').length*2,partAb:kp.length,video:ALARMS.filter(a=>inS(a.site)&&/视频烟火/.test(a.name)).length,verify:ALARMS.filter(a=>a.cat==='fire'&&a.status==='待核实'&&inS(a.site)).length,
    leak:el.filter(a=>/剩余电流/.test(a.name)).length,wire:el.filter(a=>/线路温度/.test(a.name)).length,gas:gas.length,over:el.length+gas.length,A:{part:kp,el,gas,es},
    ess:ESS.length,cab:ESS.length*6,clu:ESS.length*6*10,tempAb:es.filter(a=>/簇温|温度/.test(a.name)).length,smokeAb:Math.max(1,es.filter(a=>/烟雾/.test(a.name)).length),essAlarm:es.length}}
// 储能站 → 舱 → 簇 → 传感器（演示结构）
export function essTree(s){const r=mulberry32(500+s.id);const hot=s===EMG;const A=ALARMS.filter(a=>a.site===s&&a.type==='储能设施温度/烟雾异常'&&isOpen(a));
  return[...Array(6)].map((_,i)=>{const cab=i+1;const abn=hot?cab===3:A.length&&cab===1+(s.id%6);
    return{name:`${cab}# 储能舱`,abn,clusters:[...Array(10)].map((_,j)=>{const hc=abn&&j===1;const t=hc?(hot?52.1:61.2):+(26+r()*6).toFixed(1);
      return{name:`${j+1} 簇`,abn:hc,temp:t,smoke:hc&&!hot?'报警':'正常',gas:hc?(hot?6.8:3.1):+(r()*1.2).toFixed(1),sensors:[['簇级温感',t,'℃',60],['舱级烟感',hc&&!hot?'报警':'正常','',null],['可燃气体',hc?(hot?6.8:3.1):+(r()*1.2).toFixed(1),'%LEL',20]]}})}})}

/* ---------- 隐患（V6：按场所生成，每个县区都有） ---------- */
export const HZ=(()=>{const r=mulberry32(91);const T=['消防通道堆放杂物','灭火器过期','周界围栏破损','监控盲区','疏散指示损坏','电缆沟积水','门禁失效','应急照明不亮'];const L=[];
  SITES.forEach((s,i)=>{if(i%7===6)return;const lv=1+Math.floor(r()*r()*4);L.push({id:'YH-'+String(i+1).padStart(4,'0'),lv,type:T[i%T.length],site:s,due:Math.round(r()*14)-3,prog:Math.round(r()*90)})});
  Object.values(COUNTY_SITES).forEach(Ls=>{if(!L.some(h=>Ls.includes(h.site)))L.push({id:'YH-X'+Ls[0].id,lv:3,type:'监控盲区',site:Ls[0],due:6,prog:30})});return L})();

/* ---------- 日度趋势（当月为真实记录；历史月份按月度总量拆分，演示） ---------- */
export function monthDaily(cat,inS,offset){if(offset===0)return daily(cat,inS);const d0=new Date(NOW.getFullYear(),NOW.getMonth()-offset,1);const nd=new Date(d0.getFullYear(),d0.getMonth()+1,0).getDate();
  const all=monthAlarms(cat,()=>true).length||1;const k=monthAlarms(cat,inS).length/all;const tot=MON_HIST[cat][11-offset]*k;const r=mulberry32(offset*131+(cat==='sec'?7:9));const w=[...Array(nd)].map((_,i)=>.75+r()*.5+(i%7===1?.15:0));const sw=w.reduce((a,b)=>a+b,0);
  let acc=0,prev=0;const v=w.map(x=>{acc+=x/sw*tot;const c=Math.round(acc)-prev;prev+=c;return c});return{labels:v.map((_,i)=>(i+1)+'日'),values:v}}
export function rangeWeekly(cat,inS,months){const L=[],V=[];for(let o=months-1;o>=0;o--){const m=monthDaily(cat,inS,o);const d0=new Date(NOW.getFullYear(),NOW.getMonth()-o,1);
  for(let i=0;i<m.values.length;i+=7){V.push(m.values.slice(i,i+7).reduce((a,b)=>a+b,0)*(7/Math.min(7,m.values.length-i)));L.push(`${d0.getMonth()+1}/${i+1}`)}}
  return{labels:L,values:V.map(Math.round)}}
export const monthOpts=()=>[...Array(12)].map((_,o)=>{const d=new Date(NOW.getFullYear(),NOW.getMonth()-o,1);return[o,`${d.getFullYear()}年${d.getMonth()+1}月`]});

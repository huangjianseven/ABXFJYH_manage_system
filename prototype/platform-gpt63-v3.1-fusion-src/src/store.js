// 平台模拟数据（与驾驶舱共用场所、州市、县区与告警数据）
import {SITES,CITIES,COUNTIES,EMG,EMG_T,ALARMS,HZ,SYS,MATC,MATS,RISK,LV,mulberry32,short,personsOf} from './data.js';
export {SITES,CITIES,COUNTIES,EMG,EMG_T,ALARMS,HZ,SYS,MATC,MATS,RISK,LV,personsOf,mulberry32};
const rng=mulberry32(77);
export const R=(a,b)=>a+rng()*(b-a), RI=(a,b)=>Math.floor(R(a,b+1)), pick=a=>a[Math.floor(rng()*a.length)];
export const wpick=l=>{const s=l.reduce((t,x)=>t+x[1],0);let r=rng()*s;for(const x of l){if((r-=x[1])<0)return x[0]}return l[0][0]};
export const NOW=new Date();
export const ago=min=>new Date(NOW.getTime()-min*60000);
export const later=min=>new Date(NOW.getTime()+min*60000);
const SUR='王李张刘陈杨赵黄周吴徐孙马朱胡郭何高林罗郑梁谢宋唐许韩冯邓曹彭曾肖田董袁潘蒋蔡余杜叶程苏魏吕丁任沈姚卢姜崔钟谭陆汪范金石廖贾夏韦付方白邹孟熊秦邱江尹薛段雷侯龙史陶黎贺顾毛郝龚邵万严武戴孔向汤';
const GIV='伟芳娜敏静丽强磊军洋勇艳杰娟涛明超秀霞平刚桂英华建国志红玲斌宇浩凯鹏飞俊峰亮林波辉成文云海龙晨晓光东';
export const name=()=>SUR[RI(0,SUR.length-1)]+GIV[RI(0,GIV.length-1)]+(rng()<.45?GIV[RI(0,GIV.length-1)]:'');
const pad=n=>String(n).padStart(2,'0');
const ymd=`${NOW.getFullYear()}${pad(NOW.getMonth()+1)}${pad(NOW.getDate())}`;
let seq=100;export const no=p=>`${p}-${ymd.slice(2)}-${String(seq++).padStart(4,'0')}`;
export const KM=CITIES.findIndex(c=>c.name==='昆明市');
const ctyIdx=n=>COUNTIES.findIndex(k=>k.name===n);
export const CG=ctyIdx('呈贡区'),GD=ctyIdx('官渡区');

/* ---------- 角色 ---------- */
export const ROLES=[
  {id:'prov',name:'各级管理者',user:'张明',unit:'省公司安全监察部',scope:s=>true},
  {id:'mon',name:'监控值班员',user:'李志远',unit:'省集中监控中心 · 坐席 03',scope:s=>true},
  {id:'judge',name:'预警研判岗 / 值班主管',user:'周敏',unit:'省集中预警中心',scope:s=>true},
  {id:'disp',name:'运维调度员',user:'孙浩',unit:'省集中管控运维中心',scope:s=>true},
  {id:'field',name:'现场执行人',user:'赵勇',unit:'呈贡供电所运维班',scope:s=>s.ki===CG},
  {id:'res',name:'资源管理员 / 作业审批人',user:'何静',unit:'昆明供电局物资与安监',scope:s=>s.ci===KM},
  {id:'opr',name:'设备操作员 / 复核员',user:'马军',unit:'省集中管控运维中心',scope:s=>true},
  {id:'pro',name:'联动配置员 / 发布人',user:'陈静',unit:'省公司安消专业室',scope:s=>true},
  {id:'cmd',name:'应急指挥员',user:'刘建国',unit:'省公司应急指挥中心',scope:s=>true},
  {id:'sup',name:'监管考核员',user:'黄伟',unit:'省公司安全监察部',scope:s=>true},
  {id:'plat',name:'平台运维员',user:'吴涛',unit:'信息中心运维组',scope:s=>true},
];
export const state={role:'judge'};
export const role=()=>ROLES.find(r=>r.id===state.role);
export const mySites=()=>SITES.filter(role().scope);

/* ---------- 七大中心（任务来源） ---------- */
export const CENTERS={cockpit:'安消综合驾驶舱',monitor:'集中监控中心',warn:'集中预警中心',ops:'集中管控运维中心',linkage:'联动编排中心',emergency:'应急指挥调度中心',supervise:'监管考核中心'};
export const CENTER_MOD={cockpit:'supervise',monitor:'monitor',warn:'warn',ops:'ops',linkage:'linkage',emergency:'emergency',supervise:'supervise'};
export const PRI=[['紧急','crit'],['高','serious'],['中','warn'],['低','info']];
export const priTone=p=>PRI.find(x=>x[0]===p)[1];
export const PRICOL={紧急:'#e5484d',高:'#f18a59',中:'#fbb315',低:'#338ced'};

/* ---------- 工作台：待办 ---------- */
// [中心, 业务类型, 待办状态, 标题, 跳转路由, 角色]
const TODO_T=[
 ['cockpit','管理督办','待办理',s=>`督办：${s.name}重大风险隐患整改进度`,'supervise/sup-event',['prov','city']],
 ['cockpit','协同任务','待接收',s=>`协同：配合开展${CITIES[s.ci].name}储能电站专项检查`,'ops/task',['prov','city','pro']],
 ['monitor','监控异常跟进','待办理',s=>`${s.name}消防水池液位持续下降，请确认现场情况`,'monitor/water',['base','field','pro']],
 ['monitor','视频离线核实','待反馈',s=>`${s.name} 3 路摄像机离线，请反馈原因`,'monitor/video',['base','field']],
 ['warn','预警核查','待办理',s=>`【二级预警】${s.name}周界入侵报警核查`,'warn/desk',['base','field','pro','city']],
 ['warn','隐患整改','待反馈',s=>`${s.name}消防通道堆放杂物整改`,'warn/hazard',['base','field']],
 ['warn','整改复核','待复核',s=>`${s.name}疏散指示标志不亮整改复核`,'warn/hazard',['pro','city','prov']],
 ['warn','风险处置','待办理',s=>`${s.name}可燃气体浓度超限风险处置`,'warn/desk',['pro','field']],
 ['ops','设备运维','待接收',s=>`${s.name}消防水泵控制柜故障维修`,'ops/command',['base','field','pro']],
 ['ops','值班交接','待办理',s=>`${s.name}夜班交接班确认`,'ops/duty',['base','field']],
 ['ops','巡检任务','待办理',s=>`${s.name}储能舱区例行巡检（机器狗 R-01）`,'ops/task',['field','base']],
 ['ops','动火审批','待审批',s=>`${s.name} 2# 主变检修动火作业申请`,'ops/hotwork',['base','city','pro']],
 ['ops','物资采购审批','待审批',s=>`${CITIES[s.ci].name} 2027 年消防物资采购需求计划`,'ops/material',['prov','city']],
 ['linkage','联动异常确认','待办理',s=>`${s.name}门禁疏散联动执行失败，需人工确认`,'linkage/monitor',['pro','base']],
 ['linkage','人工接管','待接收',s=>`${s.name}喷淋联动回执超时，请人工接管`,'linkage/monitor',['pro','cmd']],
 ['emergency','事件处置','待办理',s=>`【二级响应】${EMG.name} 3# 舱热失控处置`,'emergency/command',['cmd','field','prov','city']],
 ['emergency','指挥协同','待反馈',s=>`呈贡事件：应急物资调拨到场情况反馈`,'emergency/resource',['cmd','base']],
 ['supervise','监管督办','待办理',s=>`${CITIES[s.ci].name}本周值班到岗率低于 95%，请说明原因`,'supervise/sup-event',['city','base']],
 ['supervise','问题整改','待反馈',s=>`数据质量：${s.name}设备编码重复 6 条`,'supervise/data',['base','pro']],
 ['supervise','考核反馈','待复核',s=>`11 月安消一体化考核结果确认`,'supervise/assess',['prov','city']],
];
export const TODO_ST=['待接收','待办理','待审批','待反馈','待复核'];
const TODOS={};
export function todos(){const r=state.role;if(TODOS[r])return TODOS[r];const ss=mySites();const L=[];
  TODO_T.filter(t=>t[5].includes(r)).forEach(([c,type,st,title,route])=>{const n=RI(1,3);for(let i=0;i<n;i++){const s=pick(ss);
    const pr=wpick([['紧急',1],['高',2],['中',3],['低',2]]);const due=wpick([[-RI(30,900),1],[RI(20,110),1.4],[RI(180,1400),2],[RI(1500,7000),2]]);
    L.push({id:no('DB'),title:title(s),center:c,type,status:st,pri:pr,site:s,created:ago(RI(10,2600)),due:later(due),from:name(),fromUnit:pick(['集中预警中心值班台','昆明供电局安监部','省公司安消专业室','呈贡供电所','系统自动派发']),
      summary:`${type}：${title(s)}。请在时限内完成${st.slice(1)}，结果将同步回${CENTERS[c]}。`,route,read:rng()<.6})}});
  L.sort((a,b)=>a.due-b.due);return TODOS[r]=L}

/* ---------- 工作台：我的任务 ---------- */
const TASK_T=[['储能电站消防专项检查','专项检查','cockpit'],['周界防区断线集中整治','隐患整改','warn'],['冬季消防安全大检查','专项检查','supervise'],['主变区巡检路线优化','巡检计划','ops'],
 ['2# 主变检修动火作业监护','动火作业','ops'],['储能热失控应急演练筹备','应急演练','emergency'],['临期灭火器批量更换','物资更换','ops'],['设备编码数据治理','数据治理','supervise'],
 ['门禁疏散联动预案复核','联动预案','linkage'],['重点防火部位视频补点','设备改造','monitor'],['值班人员持证复训','人员培训','ops'],['电缆沟封堵专项整改','隐患整改','warn']];
export const TASK_ST=[['待启动','neutral'],['进行中','info'],['待验收','cyan'],['已完成','good'],['已逾期','crit'],['已暂停','warn']];
const TASKS={};
export function tasks(){const r=state.role;if(TASKS[r])return TASKS[r];const ss=mySites();const me=role().user;
  const L=TASK_T.flatMap(([n,type,c])=>[0,1].map(k=>{const s=pick(ss);const my=wpick([['发起',1],['负责',2],['参与',2]]);const st=wpick([['进行中',4],['待启动',1],['待验收',1],['已完成',1.5],['已逾期',1.2],['已暂停',.4]]);
    const p=st==='已完成'?100:st==='待启动'?0:st==='待验收'?100:RI(15,90);const start=ago(RI(1440,30000)),end=st==='已逾期'?ago(RI(600,8000)):later(RI(600,20000));
    const owner=my==='负责'?me:name();const parts=[...Array(RI(2,5))].map(name);if(my==='参与')parts[0]=me;
    const ms=['任务下发','现场排查','问题整改','复核验收','归档'].map((m,i)=>({m,done:p>=(i+1)*20||st==='已完成'}));
    return{id:no('RW'),title:(k?CITIES[s.ci].name.replace(/市|州/,''):short(COUNTIES[s.ki].name))+n,type,center:c,my,owner,initiator:my==='发起'?me:name(),parts,progress:p,status:st,start,end,updated:ago(RI(5,4000)),site:s,ms,
      desc:`围绕“${n}”开展工作，范围：${CITIES[s.ci].name}${short(COUNTIES[s.ki].name)}及下辖场所。`}}));
  return TASKS[r]=L}

/* ---------- 工作台：我的已办 ---------- */
const DONE={};
export function dones(){const r=state.role;if(DONE[r])return DONE[r];const base=TODO_T.filter(t=>t[5].includes(r));const ss=mySites();
  const L=[...Array(46)].map((_,i)=>{const[c,type,st,title,route]=pick(base);const s=pick(ss);const act={待接收:'接收',待办理:'办理',待审批:'审批',待反馈:'反馈',待复核:'复核'}[st];
    const res={接收:['已接收'],办理:['已处置','已转派'],审批:['同意','驳回'],反馈:['已反馈'],复核:['复核通过','复核不通过']}[act];const t=ago(RI(60,60*24*40));
    return{id:no('YB'),title:title(s),center:c,type,act,result:pick(res),time:t,cost:RI(5,600),flow:rng()<.62?'流程已结束':'流转中',site:s,route,
      opinion:pick(['情况属实，已按要求处置完毕。','同意，请按计划实施并做好现场监护。','整改材料不完整，请补充现场照片后重新提交。','已现场核实，系误报，建议优化阈值。','已安排运维班当日处理。'])}});
  L.sort((a,b)=>b.time-a.time);return DONE[r]=L}

/* ---------- 工作台：消息 ---------- */
export const MSG_C=['任务提醒','业务通知','预警通知','系统消息'];
const MSGS={};
export function msgs(){const r=state.role;if(MSGS[r])return MSGS[r];const ss=mySites();const td=todos();
  const L=[...Array(32)].map((_,i)=>{const c=wpick([['任务提醒',3],['业务通知',2],['预警通知',2.5],['系统消息',1]]);const s=pick(ss);let title,body,route;
    if(c==='任务提醒'){const t=pick(td);title=`${t.due<NOW?'已超期':'即将到期'}：${t.title}`;body=`待办「${t.title}」${t.due<NOW?'已超过办理时限':'将于 2 小时内到期'}，请尽快处理。`;route='workbench/todo'}
    else if(c==='业务通知'){title=pick([`${s.name}动火作业申请已审批通过`,`您参与的任务“冬季消防安全大检查”进度更新为 60%`,`${CITIES[s.ci].name} 11 月考核结果已发布`,`${s.name}隐患整改已提交复核`]);body=title+'。可点击前往查看详情。';route=pick(['ops/hotwork','workbench/task','supervise/assess','warn/hazard'])}
    else if(c==='预警通知'){title=pick([`【一级】${EMG.name} 3# 储能舱温度异常`,`【二级】${s.name}周界入侵报警`,`【二级】${s.name}视频烟火识别`,`【三级】${s.name}管网水压低`]);body=title+'，已推送至您所在责任链，请关注处置进展。';route='warn/desk'}
    else{title=pick(['平台将于今晚 23:00–23:30 进行例行维护','您的账号已开通“视频调阅”权限','消息接收设置已更新','新版本上线：监控中心新增储能簇级监测']);body=title+'。';route=''}
    return{id:'M'+i,cat:c,title,body,time:ago(RI(1,60*24*7)),read:rng()<.45,route,lv:c==='预警通知'?(title.includes('一级')?'crit':title.includes('二级')?'serious':'warn'):null}});
  L.sort((a,b)=>b.time-a.time);return MSGS[r]=L}
export const resetRoleCache=()=>{};

/* ---------- 监控：视频 ---------- */
const CAM_T={
  sub:[['大门','大门出入口枪机','gate','安防视频','车牌识别'],['主控楼','主控楼一层走廊','corridor','安防视频','人员识别'],['周界','东侧围栏枪机','fence','安防视频','入侵检测'],['主控楼','主控室全景','control','安防视频','人员聚集'],['高压室','10kV 高压室','switch','消防视频','烟火识别'],['主变区','1# 主变区球机','trans','安防视频','烟火识别'],['泵房','消防泵房','pump','消防视频','烟火识别'],['电缆层','电缆夹层','cable','消防视频','烟火识别'],['周界','北侧围栏球机','fence','安防视频','入侵检测'],['大门','人员通道','pgate','安防视频','人脸识别']],
  ess:[['储能舱区','储能舱区全景球机','essout','消防视频','烟火识别'],['储能舱区','3# 舱内部','essin','消防视频','烟火识别'],['储能舱区','1# 舱内部','essin','消防视频','烟火识别'],['大门','大门出入口','gate','安防视频','车牌识别'],['周界','南侧围栏','fence','安防视频','入侵检测'],['主控楼','主控室','control','安防视频','人员聚集'],['泵房','消防泵房','pump','消防视频','烟火识别'],['高压室','升压站配电室','switch','消防视频','烟火识别']],
  wh:[['大门','大门出入口','gate','安防视频','车牌识别'],['库房','1# 库房货架区','ware','安防视频','烟火识别'],['库房','2# 库房货架区','ware','安防视频','烟火识别'],['配电间','2# 库房配电间','switch','消防视频','烟火识别'],['周界','西侧围墙','fence','安防视频','入侵检测'],['屋顶','屋顶设备区','roof','安防视频','烟火识别']],
  bld:[['大门','大门出入口','gate','安防视频','车牌识别'],['主楼','一层大厅走廊','corridor','安防视频','人员聚集'],['主楼','调度监控室','control','安防视频','人员聚集'],['配电室','低压配电室','switch','消防视频','烟火识别'],['泵房','消防泵房','pump','消防视频','烟火识别'],['屋顶','屋顶设备区','roof','安防视频','烟火识别'],['周界','周界围墙','fence','安防视频','入侵检测']]};
export function camerasOf(s){if(s._cams)return s._cams;const r=mulberry32(500+s.id);const T=s.type==='储能电站'?CAM_T.ess:s.type==='物资仓库'?CAM_T.wh:/变电站|换流站/.test(s.type)?CAM_T.sub:CAM_T.bld;const n=Math.min(T.length,5+Math.floor(r()*4));
  const pick=T.slice(0,n);if(s.dev&&s.dev['消防水']&&!pick.some(x=>x[2]==='pump')){const pp=T.find(x=>x[2]==='pump');if(pp)pick.push(pp)}const L=pick.map(([area,nm,kind,sys,ai],i)=>({id:`${s.id}-${i}`,code:`53${String(1000+s.id).slice(-4)}${pad(i+1)}`,name:nm,area,kind,site:s,online:i<2||r()>.1,sys,ai,ptz:/球机/.test(nm),seed:Math.floor(r()*1e6)}));return s._cams=L}
export const canView=s=>role().scope(s)||state.role==='prov'||state.role==='pro'||state.role==='cmd';

/* ---------- 监控：原始信号 ---------- */
const SIG_T=[['火灾报警','火警','感烟探测器 2-031 火警'],['火灾报警','故障','回路 3 通讯故障'],['火灾报警','屏蔽','手报 1-012 已屏蔽'],['消防水','液位低','消防水池液位 2.1 m（低于 2.5 m）'],['消防水','压力低','不利点水压 0.12 MPa'],
 ['电气火灾','超限','剩余电流 486 mA（阈值 300 mA）'],['可燃气体','超限','可燃气体 18 %LEL'],['周界围栏','断线','防区 3 断线'],['周界围栏','告警','防区 5 触网告警'],['门禁道闸','异常','道闸 2 强行开启'],
 ['视频监控','离线','球机离线'],['视频监控','烟火','AI 识别疑似烟火'],['储能消防','温度高','3# 舱 2 簇温度 68.4℃']];
export const SIGNALS=[...Array(60)].map((_,i)=>{const[sys,kind,txt]=pick(SIG_T);const s=sys==='储能消防'?EMG:pick(SITES);
  const tx=sys==='储能消防'?pick(['3# 舱 2 簇温度 68.4℃','3# 舱烟感报警','3# 舱 CO 浓度 36 ppm','1# 舱 4 簇温差 7.2℃']):txt;return{id:'XH'+(9000+i),sys,kind,txt:tx,site:s,time:ago(RI(0,600)),st:wpick([['待核实',3],['已转交预警',2],['已关联事件',1],['已恢复',2]])}}).sort((a,b)=>b.time-a.time);

/* ---------- 监控：各系统 ---------- */
export function fireHosts(){return SITES.slice(0,40).map((s,i)=>{const r=mulberry32(900+s.id);const pts=200+Math.floor(r()*600);
  return{s,host:`${s.name} 火灾报警主机`,model:pick(['JB-QB-GST200','JB-QG-TC5120','JB-TT-JBF-11SF']),loops:4+Math.floor(r()*6),pts,fire:r()<.06?1:0,fault:Math.floor(r()*4),act:Math.floor(r()*3),fb:Math.floor(r()*3),shield:Math.floor(r()*5),online:r()>.05}})}
export function waterSys(){return SITES.slice(0,36).map(s=>{const r=mulberry32(1200+s.id);const lv=+(1.8+r()*3).toFixed(2);const pr=+(.1+r()*.5).toFixed(2);
  return{s,pool:`${short(COUNTIES[s.ki].name)}消防水池`,cap:300+Math.floor(r()*500),lv,lvMax:5,lvPct:Math.round(lv/5*100),tank:Math.round(70+r()*30),pr,prMin:.15,pumps:[r()>.08?'运行正常':'故障',r()>.03?'自动备用':'手动',r()>.1?'自动备用':'停机']}})}
export function elecSys(){return SITES.slice(0,40).flatMap(s=>{const r=mulberry32(1500+s.id);return[...Array(2+Math.floor(r()*2))].map((_,i)=>{const ma=Math.round(40+r()*420),t=Math.round(28+r()*50),gas=+(r()*24).toFixed(1);
  return{s,circuit:`${['配电室','控制楼','储能舱','电缆层'][i%4]} ${i+1}# 回路`,ma,t,gas,st:ma>300||t>70||gas>20?'超限':ma>220||t>60||gas>12?'预警':'正常'}})})}
export function perimeter(){return SITES.slice(0,30).flatMap(s=>{const r=mulberry32(1800+s.id);return[...Array(4+Math.floor(r()*5))].map((_,i)=>{const st=r()<.06?'断线':r()<.05?'短路':r()<.04?'离线':r()<.05?'告警':'正常';
  return{s,zone:`防区 ${i+1}`,kv:st==='离线'?0:+(7+r()*2.5).toFixed(1),armed:r()>.1,st,len:Math.round(60+r()*180)}})})}
export const ACCESS=[...Array(80)].map((_,i)=>{const s=pick(SITES.filter(x=>x.ci===KM));const kind=wpick([['人员',3],['车辆',2]]);
  return{time:ago(RI(0,720)),s,kind,who:kind==='人员'?name():`云A·${String.fromCharCode(65+RI(0,20))}${RI(10000,99999)}`,gate:pick(['大门道闸','人员通道 1','人员通道 2','侧门']),dir:pick(['进','出']),
    way:kind==='人员'?pick(['人脸识别','刷卡','临时登记']):pick(['车牌识别','临时放行']),res:wpick([['通过',12],['拒绝',1],['陌生人员',.6],['超时滞留',.5]])}}).sort((a,b)=>b.time-a.time);
export function keyPoints(){return SITES.slice(0,24).flatMap(s=>{const r=mulberry32(2100+s.id);return[...Array(2+Math.floor(r()*2))].map((_,i)=>{const t=Math.round(22+r()*40),smoke=+(r()*.12).toFixed(3);
  return{s,name:['电缆夹层','蓄电池室','主变散热区','档案室','储能舱 PCS 区'][Math.floor(r()*5)],t,smoke,fire:r()<.04,cam:`${s.name} ${['北','南'][i%2]}侧枪机`,st:r()<.05||t>55?'告警':t>48?'关注':'正常'}})})}
export function essSites(){return SITES.filter(s=>s.type==='储能电站').map(s=>{const r=mulberry32(2400+s.id);const hot=s===EMG;
  const cabins=[...Array(10)].map((_,c)=>({no:c+1,clusters:[...Array(12)].map((_,k)=>{let t=26+r()*8;if(hot&&c===2)t=k===1?68.4:k===2||k===0?52+r()*6:38+r()*6;return{no:k+1,t:+t.toFixed(1),smoke:hot&&c===2&&k===1?'报警':'正常'}})}));
  cabins.forEach(c=>{c.max=Math.max(...c.clusters.map(k=>k.t));c.st=c.max>60?'告警':c.max>45?'关注':'正常'});
  return{s,cabins,soc:Math.round(40+r()*50),power:+(r()*20).toFixed(1),max:Math.max(...cabins.map(c=>c.max)),st:cabins.some(c=>c.st==='告警')?'告警':cabins.some(c=>c.st==='关注')?'关注':'正常'}})}

/* ---------- 巡检作业 ---------- */
export const INSP=[...Array(26)].map((_,i)=>{const s=pick(SITES);const kind=wpick([['人工巡检',3],['机器狗',1.5],['无人机',1.2]]);const st=wpick([['执行中',2],['待执行',2],['已完成',3],['异常中止',.4]]);const total=RI(12,40);const done=st==='已完成'?total:st==='待执行'?0:RI(2,total-1);
  return{id:no('XJ'),name:`${s.name}${pick(['例行巡检','夜间巡检','专项巡检','节前巡检'])}`,kind,s,exec:kind==='人工巡检'?name():kind==='机器狗'?'巡检机器狗 R-0'+RI(1,6):'巡检无人机 U-0'+RI(1,4),total,done,abn:st==='待执行'?0:RI(0,3),st,plan:later(RI(-600,2000)),route:pick(['储能舱区环线','主变区环线','周界全线','全站综合'])}});
export const HOTWORK=[...Array(16)].map((_,i)=>{const s=pick(SITES);const st=wpick([['待审核',2],['审核通过',1.5],['作业中',2],['停工整改',.6],['待验收',1],['已完成',2]]);
  return{id:no('DH'),s,place:pick(['2# 主变本体','电缆夹层','消防泵房管道','围墙钢构件','储能舱支架']),level:wpick([['一级动火',1],['二级动火',2],['三级动火',1.5]]),applicant:name(),guard:name(),unit:pick(['呈贡供电所运维班','外包施工单位（某建设公司）','变电检修班']),
    start:later(RI(-600,2000)),hours:RI(2,8),st,mats:'灭火器 4 具、灭火毯 2 条、防火隔板',steps:['申请','审核','现场监督','完工验收']}});
export const SHIFTS=['白班 08:00–16:00','中班 16:00–24:00','夜班 00:00–08:00'];

/* ---------- 预警 ---------- */
export const WARNS=ALARMS.map((a,i)=>({id:a.emg?`W-${ymd.slice(2)}-0001`:no('W'),a,site:a.site,cat:a.cat,type:a.type,lv:a.lv,t:a.t,status:a.emg?'已升级应急':a.status==='待确认'?'待确认':a.status==='已派单'?'已派单':a.status==='处置中'?'处置中':'联动执行中',
  src:{fire:'火灾报警系统',sec:'周界/门禁系统',person:'人员管理系统',mat:'物资管理系统'}[a.cat],owner:name(),merged:a.emg?4:RI(1,3)}));
export const RULES=[['火警信号','火灾报警','任一火警点位动作','一级',true],['多源烟火联合','火灾报警+视频','感烟+AI 烟火 2 分钟内同时触发','一级',true],['储能舱温度','储能消防','簇温 ≥ 60℃ 或 5 分钟升温 ≥ 8℃','一级',true],
 ['可燃气体超限','可燃气体','浓度 ≥ 20 %LEL','二级',true],['剩余电流超限','电气火灾','剩余电流 ≥ 300 mA 持续 30 秒','二级',true],['周界入侵','周界围栏','防区触网告警且视频检测到人员','二级',true],
 ['消防水池液位低','消防水','液位 ≤ 设计值 50%','三级',true],['管网压力低','消防水','不利点压力 ≤ 0.15 MPa','三级',true],['证书到期','人员资质','到期前 30 天','四级',true],
 ['值班脱岗','值班值守','在岗打卡缺失 > 15 分钟','三级',true],['物资临期','物资台账','到期前 30 天','四级',true],['陌生人员','门禁','非授权人员人脸识别 2 次','三级',false]].map(([n,src,cond,lv,on],i)=>({id:'GZ'+(101+i),n,src,cond,lv,on,hits:RI(0,180),upd:ago(RI(600,40000))}));
export const PUSH=[...Array(40)].map((_,i)=>{const w=pick(WARNS);const ch=pick(['大屏','PC','移动应用','语音','短信（已审批渠道）']);const st=wpick([['已读',5],['已送达',2],['未读超时',1],['发送失败',.3]]);
  return{t:new Date(w.t.getTime()+RI(0,5)*60000),w,ch,to:name()+'（'+pick(['值班员','场所负责人','运维班长','专业主管'])+'）',st}}).sort((a,b)=>b.t-a.t);
export const HAZARDS=HZ.map((h,i)=>({id:no('H'),...h,st:h.prog>=100?'已销号':h.due<0?'超期未改':h.prog>80?'待复核':'整改中',finder:name(),owner:name(),found:ago(RI(1440,30000))}));

/* ---------- 管控运维 ---------- */
export const PEOPLE=SITES.slice(0,40).flatMap(s=>personsOf(s).slice(0,4).map(p=>({...p,s,type:pick(['内部人员','临时人员','消防人员','专业人员'])}))).map((p,i)=>({...p,id:'RY'+(10001+i)}));
export const PROPS=SITES.map(s=>({s,code:'ZC-'+String(53000+s.id),type:s.type,trans:s.prop.trans,key:s.prop.key,abn:s.prop.abn,risk:s.risk,owner:name(),check:ago(RI(1440,40000))}));
export const MATERIALS=SITES.slice(0,40).flatMap(s=>MATC.map(c=>{const m=s.mat[c];const tot=Object.values(m).reduce((a,b)=>a+b,0);return{s,c,code:'WZ-'+(53000+s.id)+'-'+String(MATC.indexOf(c)+1).padStart(2,'0'),tot,...m,place:s.name+(c==='消防设备'?'消防器材室':'物资库'),owner:name()}}));
export const PLACES=SITES.map(s=>({s,code:'CS-'+String(10000+s.id),bld:RI(2,7),key:RI(3,12),draw:rng()<.85,dev:Object.values(s.dev).reduce((t,d)=>t+d.tot,0)}));
export const AUTHS=[...Array(30)].map((_,i)=>{const s=pick(SITES.filter(x=>x.ci===KM));const temp=rng()<.4;return{id:no('SQ'),who:name(),kind:temp?'临时人员':'内部人员',unit:temp?pick(['外包施工单位','设备厂家','检测机构']):pick(['运维班','检修班','安保队']),s,
  area:pick(['全站','主控楼','储能舱区','主变区','高压室']),time:temp?'08:00–18:00（当日）':'长期 · 07:00–22:00',inT:temp?ago(RI(30,500)):null,outT:temp&&rng()<.5?ago(RI(1,29)):null,st:temp?(rng()<.5?'已离场':'在场'):'有效'}});
export const CMDS=[...Array(50)].map((_,i)=>{const s=pick(SITES);const dev=pick(['火灾报警主机','周界围栏','门禁道闸']);const op={火灾报警主机:pick(['消音','复位','屏蔽','取消屏蔽']),周界围栏:pick(['布防','撤防','电压调节']),门禁道闸:pick(['远程开闸','锁闭','放行','疏散授权'])}[dev];
  const st=wpick([['执行成功',8],['执行失败',.8],['超时未回执',.6],['已补偿',.4]]);return{id:`CMD-${ymd}-${String(300+i).padStart(4,'0')}`,t:ago(RI(1,3000)),s,dev,op,who:name(),auth:pick(['值班员 · 二级授权','管理员 · 一级授权']),st,cost:+(R(.8,6)).toFixed(1),
  reason:st==='执行失败'?pick(['设备离线','权限校验未通过','设备返回拒绝']):st==='超时未回执'?'30 秒内未收到回读':''}}).sort((a,b)=>b.t-a.t);

/* ---------- 联动 ---------- */
export const PLANS=[['火警安消联动','火警信号确认（一级）',['视频复核','门禁疏散开启','应急广播','声光告警','喷淋联动'],'消防'],['周界入侵联动','周界触网 + 视频检测到人',['视频聚焦预置位','抓拍取证','现场广播驱离','门禁锁闭'],'安保'],
 ['人车通行联动','陌生人员 / 超时滞留',['抓拍','声光提示','道闸拦截','推送现场复核'],'安保'],['重点防火部位联动','重点部位烟火 + 温度',['声光告警','通风停止','喷淋/气体灭火待命','门禁管控','视频复核'],'消防'],
 ['储能热失控联动','簇温 ≥ 60℃ 或升温过快',['舱体通风','视频复核','声光告警','气体灭火待命','推送处置卡'],'消防'],['人机协同巡检联动','巡检异常识别',['机器狗前往复核','无人机空中复核','图像回传','人工接管'],'协同']]
  .map(([n,trig,acts,cat],i)=>({id:'YA'+(201+i),n,trig,acts,cat,on:i!==5||true,ver:'V'+RI(1,4)+'.'+RI(0,9),runs:RI(4,90),ok:R(.86,.99),upd:ago(RI(1440,30000))}));
export const RUNS=[...Array(30)].map((_,i)=>{const p=i===0?PLANS[4]:pick(PLANS);const s=i===0?EMG:pick(SITES);const res=i===0?'执行成功':wpick([['执行成功',8],['部分失败',1.2],['已转人工',.8]]);
  return{id:no('LD'),p,s,t:i===0?new Date(EMG_T.getTime()+2*60000):ago(RI(5,8000)),res,cost:RI(8,140),acts:p.acts.map((a,k)=>({a,st:res==='执行成功'?'成功':k===p.acts.length-1&&res!=='执行成功'?(res==='已转人工'?'转人工':'失败'):'成功',ms:RI(300,9000)}))}}).sort((a,b)=>b.t-a.t);

/* ---------- 应急 ---------- */
export const EVENTS=[{id:`R-${ymd.slice(2)}-003`,title:`${EMG.name} 3# 储能舱热失控风险`,s:EMG,lv:'二级响应',st:'处置中',t:new Date(EMG_T.getTime()+4*60000),cmd:'省公司应急指挥中心 · 刘建国'},
 ...[...Array(7)].map((_,i)=>{const s=pick(SITES);return{id:'R-26'+pad(12-Math.floor(i/3))+pad(RI(1,28))+'-00'+(i+2),title:`${s.name}${pick(['电缆沟火情','周界入侵','暴雨内涝','消防主机误报群发','主变冒烟'])}`,s,lv:pick(['三级响应','四级响应']),st:'已闭环',t:ago(RI(3000,90000)),cmd:CITIES[s.ci].name+'应急值班'}})];
export const RESOURCES=[...CITIES.map((c,i)=>({kind:'应急队伍',n:c.name.replace(/市|州/,'')+'应急抢修队',ci:i,cnt:RI(12,40),st:pick(['待命','待命','出动中'])})),...CITIES.map((c,i)=>({kind:'物资库',n:c.name.replace(/市|州/,'')+'中心物资库',ci:i,cnt:RI(120,600),st:'可调用'}))];
export const DRILLS=[...Array(10)].map((_,i)=>{const s=pick(SITES);return{id:no('YL'),n:`${s.name}${pick(['储能火灾应急演练','变电站火灾疏散演练','周界入侵处置演练','防汛应急演练'])}`,s,plan:later(RI(-40000,40000)),st:pick(['计划中','待审批','筹备中','已完成','整改中']),score:RI(78,96)}});
export const EPLANS=[['储能电站火灾专项应急预案','专项','V3.2','有效'],['变电站火灾现场处置方案','现场处置','V2.6','有效'],['周界入侵应急处置方案','现场处置','V1.8','修订中'],['防汛防地质灾害专项预案','专项','V4.0','有效'],['大面积停电综合应急预案','综合','V5.1','有效'],['人员伤亡事件处置方案','现场处置','V2.1','待审批']]
  .map(([n,t,v,st],i)=>({id:'YA-E'+(10+i),n,t,v,st,upd:ago(RI(1440,90000)),org:'省公司应急指挥中心'}));

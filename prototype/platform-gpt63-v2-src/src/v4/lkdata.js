// 联动中心共用数据：场景、预案库、动作分档、场景流程（按版本）、执行记录 —— 预案编号 / 版本号 / 设备编码 / 执行记录编号 / 事件编号互相关联
import {SITES,CITIES,NOW,ago,name,RI,pick} from '../store.js';
import {CASES,E_ESS,E_PERIM,YMD} from '../cases.js';
export const SCENES=[{id:'l03',n:'火警安消联动',evt:'火灾报警'},{id:'l04',n:'周界入侵联动',evt:'周界入侵'},{id:'l05',n:'人车通行联动',evt:'人员 / 车辆通行异常'},{id:'l06',n:'重点防火部位联动',evt:'重点部位烟温异常'},{id:'l07',n:'人机协同联动',evt:'设备异常 / 巡检异常'}];
export const sceneN=id=>SCENES.find(s=>s.id===id)?.n||id;
const N=(id,type,x,y,name,props={})=>({id,type,x,y,name,props});const E=(from,fp,to)=>({id:from+'-'+fp+'-'+to,from,fp,to});
/* ---------- 动作分档（L09）：同一动作在不同场站可有不同执行模式 ---------- */
const ST=[['昆明供电局','呈贡储能电站','储能电站'],['昆明供电局','官渡变电站','变电站'],['曲靖供电局','麒麟变电站','变电站'],['玉溪供电局','红塔换流站','换流站'],['昆明供电局','盘龙物资仓库','物资仓库'],['大理供电局','下关调度大楼','调度大楼']];
const ACTDEF=[['l03','视频复核调取','视频监控平台','摄像机','获批自动执行'],['l03','告警与处置卡推送','消息中心','岗位终端','获批自动执行'],['l03','应急广播','应急广播系统','广播主机','人工确认'],['l03','门禁疏散开启','门禁平台','门禁控制器','人工确认'],['l03','声光报警','火灾报警控制器','声光报警器','仅监视'],['l03','喷淋及气体灭火','消防控制系统','灭火控制盘','仅监视'],
  ['l04','调取预置位','视频监控平台','球机','获批自动执行'],['l04','抓拍留存','视频监控平台','摄像机','获批自动执行'],['l04','现场广播驱离','广播系统','广播终端','人工确认'],['l04','门禁策略调整','门禁平台','门禁控制器','人工确认'],
  ['l05','抓拍与比对','通行平台','人脸 / 车牌相机','获批自动执行'],['l05','道闸拦截','通行平台','道闸','人工确认'],['l06','部位视频调取','视频监控平台','摄像机','获批自动执行'],['l06','通风停止','楼宇控制系统','风机控制箱','人工确认'],['l06','设备断电','配电监控系统','断路器','人工确认']];
export const ACTS=[];let ai=1;
ST.forEach(([unit,st,stType],si)=>ACTDEF.forEach(([sc,act,sys,dev,mode],k)=>{if(stType!=='储能电站'&&/储能/.test(act))return;if((si+k)%3===2&&k>5)return;
  let m=mode;if(stType==='储能电站'&&act==='应急广播')m='获批自动执行';if(stType==='物资仓库'&&act==='门禁疏散开启')m='仅监视';if(stType==='调度大楼'&&act==='道闸拦截')m='仅监视';
  ACTS.push({id:`AC-${String(ai++).padStart(3,'0')}`,unit,station:st,stType,devType:dev,dev:`${st.slice(0,2)}${dev}${(k%3)+1}#`,scene:sc,act,sys,mode:m,roles:m==='人工确认'?'值班主管 / 设备操作员':m==='获批自动执行'?'联动执行引擎（已审批）':'—',confirm:m==='人工确认',
    checks:['设备在线状态','联动触发条件',m==='仅监视'?'—':'设备安全联锁','执行权限'].filter(x=>x!=='—'),order:k+1,timeout:m==='人工确认'?120:15,receipt:m==='仅监视'?'状态回读':'执行回执 + 状态回读',fail:m==='获批自动执行'?'重试 1 次后转人工':'通知责任岗位',retry:m==='获批自动执行'?'明确失败且可安全重复':'不重试',takeover:'值班主管',
    ver:`v${1+(k%3)}`,st:(si*7+k)%17===5?'待审核':(si*5+k)%23===7?'已停用':'生效',log:[[ago(RI(2000,40000)),'陈静','新增配置'],[ago(RI(200,1900)),'周敏','审核通过']]})}));
export const actFor=(scene,act,stType='储能电站')=>ACTS.find(a=>a.scene===scene&&a.act===act&&a.stType===stType)||ACTS.find(a=>a.scene===scene&&a.act===act);
/* ---------- 场景流程（按版本） ---------- */
export function flowFor(sc,ver){const v=+String(ver||'v4').replace('v','');
  if(sc==='l03'){const nodes=[N('t','trigger',20,200,'火警触发',{name:'火警触发',source:'消防主机 / 烟温感',scene:'火警安消联动',etype:'火灾报警',level:'一级、二级',cond:v>=3?'双探测器报警或主机火警 + 人工确认':'主机火警',mode:'自动',desc:'接收消防主机或经确认的火灾探测报警'}),
      N('pc','precheck',230,200,v>=3?'事件有效性校验':'设备在线校验',{device:'报警点位关联设备',online:'在线',run:'正常',perm:'联动执行权限',lock:'消防联锁正常',timeout:'10',onfail:'通知运维 + 转人工'}),
      N('par','parallel',440,200,'并行分支'),
      N('a1','action',650,40,'视频复核调取',{kind:'视频联动',scene:'火警安消联动',device:'报警点位附近摄像机',system:'视频监控平台',mode:'获批自动执行',param:'预置位 3 · 录像回溯 2 分钟',order:'1',timeout:'15',receipt:'画面调取成功',onfail:'切换备用镜头'}),
      N('a2','action',650,130,'告警与处置卡推送',{kind:'信息推送',scene:'火警安消联动',device:'值班岗位终端',system:'消息中心',mode:'获批自动执行',param:'推送消防处置卡 FC-01',order:'2',timeout:'10',receipt:'送达回执',onfail:'改用短信补发'}),
      ...(v>=4?[N('a3','action',650,220,'应急广播',{kind:'应急广播',scene:'火警安消联动',device:'报警区域广播分区',system:'应急广播系统',mode:'人工确认',param:'火警疏散广播 · 循环 3 次',order:'3',timeout:'120',receipt:'播放回执',onfail:'通知现场人工广播'})]:[]),
      ...(v>=2?[N('a5','action',650,310,'声光报警',{kind:'声光报警',scene:'火警安消联动',device:'声光报警器',system:'火灾报警控制器',mode:'仅监视',param:'由专业系统联锁启动',order:'4',timeout:'30',receipt:'状态回读',onfail:'记录并提示'})]:[]),
      N('a6','action',650,400,'喷淋及气体灭火',{kind:'喷淋控制',scene:'火警安消联动',device:'灭火控制盘',system:'消防控制系统',mode:'仅监视',param:'仅展示专业系统联动状态',order:'5',timeout:'60',receipt:'状态回读',onfail:'记录并提示'}),
      N('mg','merge',860,200,'汇聚合流',{mode:'全部完成'}),
      N('w','wait',1070,200,'等待回执',{target:'全部动作',rtype:'执行回执 + 状态回读',wait:'60',ok:'全部成功',to:'任一超时',none:'转失败处理'}),
      N('c','cond',1280,110,'人工确认疏散',{obj:'值班主管确认',field:'确认结果',op:'=',value:'通过',combo:'且',yes:'执行门禁疏散',no:'记录原因并结束'}),
      N('a4','action',1490,40,'门禁疏散开启',{kind:'门禁控制',scene:'火警安消联动',device:'疏散通道门禁',system:'门禁平台',mode:'人工确认',param:'疏散通道常开',order:'6',timeout:'20',receipt:'门状态回读',onfail:'通知现场人工开启'}),
      N('end','end',1700,110,'正常结束'),N('end2','end',1490,170,'结束（记录原因）'),
      N('f','fail',1280,320,'失败处理',{ftype:'超时 / 设备离线 / 动作失败',count:'1',retry:'是',maxRetry:'2',gap:'10',notify:'值班主管、运维班',takeover:'是'}),
      N('r','recover',1490,320,'恢复条件',{cond:'火警复位 + 设备恢复正常',dev:'消防主机、门禁',confirm:'现场确认',done:'全部动作复位',onfail:'人工跟踪'})];
    const has=id=>nodes.some(n=>n.id===id);const edges=[E('t','out','pc'),E('pc','ok','par'),E('pc','fail','f'),...['a1','a2','a3','a5','a6'].filter(has).flatMap(a=>[E('par','out',a),E(a,'out','mg')]),E('mg','out','w'),E('w','ok','c'),E('w','timeout','f'),E('c','yes','a4'),E('c','no','end2'),E('a4','out','end'),E('f','out','r'),E('r','out','end')];
    nodes.forEach(n=>n.x=Math.round(n.x*.92/10)*10);return{nodes,edges}}
  const A={l04:[['调取预置位','视频联动','获批自动执行'],['抓拍留存','视频联动','获批自动执行'],['推送岗位处置卡','信息推送','获批自动执行'],['现场广播驱离','应急广播','人工确认']],l05:[['抓拍与比对','视频联动','获批自动执行'],['门岗提示复核','信息推送','获批自动执行'],['道闸拦截','门禁控制','人工确认']],l06:[['部位视频调取','视频联动','获批自动执行'],['声光提示','声光报警','人工确认'],['通风停止','通风排烟','人工确认'],['喷淋','喷淋控制','仅监视']]}[sc]||[];
  const nodes=[N('t','trigger',20,170,SCENES.find(s=>s.id===sc).evt,{source:'感知网关',etype:SCENES.find(s=>s.id===sc).evt,level:'二级以上'}),N('pc','precheck',230,170,'前置校验',{device:'关联设备',timeout:'10',onfail:'通知运维'}),N('par','parallel',440,170,'并行分支'),
    ...A.map(([n,k,m],i)=>N('a'+i,'action',650,30+i*(340/Math.max(1,A.length-1||1)),n,{kind:k,mode:m,device:'关联设备',system:'专业系统',timeout:m==='人工确认'?'120':'15'})),N('mg','merge',860,170,'汇聚合流'),N('w','wait',1070,170,'等待回执',{wait:'60'}),N('end','end',1280,120,'正常结束'),N('f','fail',1280,250,'失败处理',{retry:'否',takeover:'是'}),N('r','recover',1490,250,'恢复条件',{cond:'设备恢复'})];
  const edges=[E('t','out','pc'),E('pc','ok','par'),E('pc','fail','f'),...A.flatMap((_,i)=>[E('par','out','a'+i),E('a'+i,'out','mg')]),E('mg','out','w'),E('w','ok','end'),E('w','timeout','f'),E('f','out','r'),E('r','out','end')];
  return{nodes,edges}}
export const actsOf=(sc,ver)=>flowFor(sc,ver).nodes.filter(n=>n.type==='action');
/* ---------- 场景版本 ---------- */
export const VERS={};SCENES.slice(0,4).forEach((s,k)=>{VERS[s.id]=[
  {v:'v5',st:'草稿',ct:ago(60*20),who:'陈静',rv:'—',pub:null,note:'新增储能站自动广播适用范围（待校验）',sites:s.id==='l03'?92:60,exec:0,rate:null},
  {v:'v4',st:'生效中',ct:ago(60*24*40),who:'陈静',rv:'周敏',pub:ago(60*24*38),note:'新增应急广播（人工确认）；门禁疏散改为人工确认',sites:s.id==='l03'?86:58,exec:142-k*20,rate:96.4},
  {v:'v3',st:'历史版本',ct:ago(60*24*120),who:'陈静',rv:'周敏',pub:ago(60*24*118),note:'触发条件改为双探测器或主机火警 + 人工确认',sites:s.id==='l03'?71:50,exec:388,rate:93.1},
  {v:'v2',st:'历史版本',ct:ago(60*24*220),who:'李强',rv:'周敏',pub:ago(60*24*215),note:'新增声光报警联动状态监视',sites:s.id==='l03'?54:41,exec:251,rate:90.2},
  {v:'v1',st:'已停用',ct:ago(60*24*330),who:'李强',rv:'王建华',pub:ago(60*24*325),note:'首版',sites:s.id==='l03'?32:28,exec:120,rate:86.5}]});
export const curVer=sc=>(VERS[sc]||[]).find(v=>v.st==='生效中')?.v||'v4';
/* ---------- 预案库 ---------- */
const PDEF=[['l03','储能电站火警安消联动','储能电站','已发布','v4'],['l03','变电站火警安消联动','变电站','已发布','v4'],['l03','调度大楼火警安消联动','办公场所','待审核','v2'],['l03','物资仓库火警安消联动','物资仓库','已发布','v3'],
  ['l04','变电站周界入侵联动','变电站','已发布','v2'],['l04','换流站周界入侵联动','换流站','草稿','v1'],['l05','人员通行异常联动','变电站','已发布','v1'],['l05','车辆通行异常联动','物资仓库','待审核','v1'],
  ['l06','电缆夹层重点部位联动','变电站','已发布','v2'],['l06','储能舱重点部位联动','储能电站','已发布','v3'],['l07','机器狗巡检异常协同','储能电站','草稿','v1'],['l07','无人机周界巡查协同','变电站','已停用','v2'],['l03','营业厅火警安消联动','办公场所','已停用','v1'],['l04','储能电站周界入侵联动','储能电站','已发布','v1']];
export const PLANS=PDEF.map(([sc,n,place,st,ver],i)=>({id:`LP-2026-${String(i+1).padStart(3,'0')}`,scene:sc,n,place,st,ver,evt:SCENES.find(s=>s.id===sc).evt,units:i%3===0?'云南电网公司（全省）':pick(['昆明供电局','曲靖供电局','玉溪供电局','大理供电局']),
  upd:ago(RI(300,60000)),exec:st==='已发布'?RI(20,180):0,owner:pick(['陈静','李强']),trigger:SCENES.find(s=>s.id===sc).evt+(sc==='l03'?'（双探测器或主机火警）':'（二级以上）'),
  acts:actsOf(sc==='l07'?'l06':sc).map(a=>a.name),missing:i===2?['门禁疏散开启（下关调度大楼未配置）']:[]}));
/* ---------- 执行记录 ---------- */
const RST=['执行完成','执行完成','执行完成','部分成功','等待人工确认','执行中','执行失败','人工接管','执行完成','待执行'];
export const RUNS=[];
SCENES.slice(0,4).forEach((s,si)=>{for(let i=0;i<14;i++){const site=si===0&&i===0?E_ESS.site:si===1&&i===0?E_PERIM.site:SITES[(i*13+si*7)%SITES.length];const st=si===0&&i===0?'等待人工确认':si===1&&i===0?'部分成功':RST[(i+si)%RST.length];const t=si<2&&i===0?(si===0?E_ESS.t0:E_PERIM.t0):ago(60*(i*9+si*3+2)+RI(1,50));
  const acts=actsOf(s.id,i>8?'v3':'v4');const steps=acts.map((a,k)=>{let r='成功';if(st==='部分成功'&&k===0)r='失败';if(st==='等待人工确认'&&a.props.mode==='人工确认')r='等待确认';if(st==='执行失败'&&k===1)r='失败';if(st==='执行中'&&k>=acts.length-1)r='执行中';if(st==='待执行')r='待执行';if(a.props.mode==='仅监视'&&r==='成功')r='已反馈';if(st==='人工接管'&&k===acts.length-1)r='人工接管';
      const ts=new Date(+t+(k+1)*4000);return{n:a.name,mode:a.props.mode,target:a.props.device+' · '+a.props.system,ts,te:/执行中|等待|待执行/.test(r)?null:new Date(+ts+RI(800,9000)),r,receipt:r==='成功'?'执行回执 + 状态回读一致':r==='已反馈'?'专业系统状态反馈':r==='失败'?(s.id==='l04'?'镜头离线，无回执':'超时未回执'):'—'}});
  RUNS.push({id:`LR-${YMD}-${s.id.slice(1)}${String(i+1).padStart(2,'0')}`,scene:s.id,t,site,unit:CITIES[site.ci].name.replace(/市|州$/,'')+'供电局',dev:s.id==='l03'?pick(['感烟探测器 2-031','感温探测器 1-014','手报 3-002','消防主机回路 4']):s.id==='l04'?pick(['防区 2','防区 5','防区 7']):s.id==='l05'?pick(['北门道闸','人员通道 1']):pick(['电缆夹层烟感','储能舱温感']),
    loc:pick(['主控楼一层','电缆夹层','3# 储能舱','北侧围墙','大门']),plan:PLANS.find(p=>p.scene===s.id)?.id,ver:i>8?'v3':'v4',trig:i%4===1?'人工确认触发':'自动触发',st,res:st==='执行完成'?'已处置':st==='执行失败'?'转人工处置':st==='待执行'?'—':st==='部分成功'?'处置中':'处置中',cost:/执行中|等待|待执行/.test(st)?null:RI(18,240),steps,
    ev:si===0&&i===0?E_ESS.id:si===1&&i===0?E_PERIM.id:CASES[(i*3+si)%CASES.length].id,
    manual:steps.filter(x=>x.mode==='人工确认').map(x=>({n:x.n,who:'周敏（值班主管）',push:x.ts,cf:x.r==='等待确认'?null:new Date(+x.ts+RI(20,90)*1000),fb:x.r==='等待确认'?'—':'现场确认后执行',res:x.r==='等待确认'?'待确认':'已执行'})),
    exc:steps.filter(x=>/失败|人工接管/.test(x.r)).map(x=>({t:x.ts,k:x.r==='失败'?(s.id==='l04'?'设备离线':'超时未回执'):'人工接管',m:x.r==='失败'?'切换备用设备 / 通知运维':'值班主管接管后续动作',res:x.r==='失败'?'已转人工':'处理中'}))})}});
export const runById=id=>RUNS.find(r=>r.id===id);

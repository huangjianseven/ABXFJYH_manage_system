import GEO from './geo.json';
export function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rng=mulberry32(20261217);
export const R=(a,b)=>a+rng()*(b-a), RI=(a,b)=>Math.floor(R(a,b+1)), pick=a=>a[Math.floor(rng()*a.length)];
export const wpick=l=>{const s=l.reduce((t,x)=>t+x[1],0);let r=rng()*s;for(const x of l){if((r-=x[1])<0)return x[0]}return l[0][0]};
export const sum=(a,f)=>a.reduce((t,x)=>t+(f?f(x):x),0);
export const pct=(a,b)=>b?a/b*100:0;
export const fmt=n=>n.toLocaleString('zh-CN');
export const pad=n=>String(n).padStart(2,'0');
export const hm=d=>pad(d.getHours())+':'+pad(d.getMinutes());
export function inPoly(p,r){let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[x,y]=r[j];if((b>p[1])!==(y>p[1])&&p[0]<(x-a)*(p[1]-b)/(y-b)+a)c=!c}return c}
export const RISK=['','重大风险','较大风险','一般风险','低风险'];
export const RISKHEX=['','#dc3c3d','#f18a59','#fbb315','#338ced'];
export const LV=['','一级','二级','三级','四级'];

export const OUTLINE=GEO.outline;
export const CITIES=GEO.cities.map((c,i)=>({...c,i,counties:[]}));
export const COUNTIES=GEO.counties.map((c,i)=>({...c,i}));
COUNTIES.forEach(k=>CITIES[k.city].counties.push(k.i));
const bbox=polys=>{const pts=polys.flat();const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]};
CITIES.forEach(c=>c.bbox=bbox(c.polys));COUNTIES.forEach(c=>c.bbox=bbox(c.polys));
function randIn(poly,avoid,minD){const b=bbox([poly]);for(let t=0;t<400;t++){const p=[b[0]+rng()*(b[2]-b[0]),b[1]+rng()*(b[3]-b[1])];
  if(inPoly(p,poly)&&avoid.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>minD))return p}return[(b[0]+b[2])/2,(b[1]+b[3])/2]}

export const SYS=['火灾报警','消防水','电气火灾','可燃气体','储能消防','周界围栏','门禁道闸','视频监控'];
export const SYS_CAT={火灾报警:'fire',消防水:'fire',电气火灾:'fire',可燃气体:'fire',储能消防:'fire',周界围栏:'sec',门禁道闸:'sec',视频监控:'sec'};
export const MATC=['安全工器具','消防设备','应急物资','劳保用品'];
export const MATS=['可用','待检','临期待换','缺损','调拨中'];
const TYPES=[['变电站',6],['储能电站',2],['换流站',1],['调度大楼',1],['物资仓库',1],['供电营业厅',1]];
const PLACE=['湖滨','新港','城北','金山','青石','白沙','长岭','红旗','东湖','望江','龙泉','桂园','云台','柳营','松林','清河','石门','凤鸣','玉屏','翠湖','鹤庆','滨江','瑞丰','安宁'];
const SUR='王李张刘陈杨赵黄周吴徐孙马朱胡郭何高林罗郑梁谢宋唐许韩冯邓曹彭曾肖田董袁潘于蒋蔡余杜叶程苏魏吕丁任沈姚卢姜崔钟谭陆汪范金石廖贾夏韦付方白邹孟熊秦邱江尹薛闫段雷侯龙史陶黎贺顾毛郝龚邵万钱严覃武戴莫孔向汤';
const GIV='伟芳娜敏静丽强磊军洋勇艳杰娟涛明超秀霞平刚桂英华建国志红玲斌宇浩凯鹏飞俊峰亮林波辉成文云海龙晨晓光东';
const JOB=['值班员','运维工','安保员','消防专职','检修工','动火作业人','高处作业人','电工','监护人','外包施工'];
const FACE=['主变区','储能舱区','高压室','电缆层','消防泵房','控制楼','围墙周界','配电间'];
let pidx=0;
export function mkName(){return SUR[RI(0,SUR.length-1)]+GIV[RI(0,GIV.length-1)]+(rng()<.4?GIV[RI(0,GIV.length-1)]:'')}

export const SITES=[];
function mkSite(name,type,ci,ki,x,y,risk){
  const ess=type==='储能电站',sub=type==='变电站'||type==='换流站';
  const dev={};SYS.forEach(s=>{if(s==='储能消防'&&!ess)return;
    const tot={火灾报警:RI(60,220),消防水:RI(6,18),电气火灾:RI(10,60),可燃气体:RI(4,20),周界围栏:RI(4,16),门禁道闸:RI(4,14),视频监控:RI(20,90),储能消防:RI(40,120)}[s];
    const alarm=rng()<.12?RI(1,2):0,fault=rng()<.3?RI(1,3):0,shield=rng()<.2?RI(1,4):0,off=rng()<.25?RI(1,3):0;
    dev[s]={tot,alarm,fault,shield,off,on:tot-alarm-fault-shield-off}});
  const workers=RI(4,26);
  const work={workers,high:rng()<.35?RI(1,3):0,qual:rng()<.22?RI(1,2):0,guard:rng()<.15?1:0};
  const mat={};MATC.forEach(c=>{const tot=RI(40,220);const due=rng()<.4?RI(1,6):0,dmg=rng()<.25?RI(1,4):0,chk=rng()<.35?RI(1,8):0,mov=rng()<.15?RI(2,10):0;
    mat[c]={可用:tot-due-dmg-chk-mov,待检:chk,临期待换:due,缺损:dmg,调拨中:mov}});
  return{id:SITES.length,name,type,ci,ki,x,y,risk,dev,work,
    staff:{internal:RI(16,70),temp:RI(0,14),fire:RI(4,12),pro:RI(3,10)},
    cert:{valid:RI(20,60),soon:rng()<.45?RI(1,4):0,expired:rng()<.15?1:0},
    prop:{sub:sub?1:0,ess:ess?1:0,trans:sub?RI(2,8):(ess?RI(1,2):0),key:RI(6,30),abn:rng()<.25?RI(1,2):0},
    mat,std:{level:wpick([[1,2],[2,4],[3,3]]),inner:rng()<.9,gov:rng()<.86},duty:{plan:RI(3,8)}};
}
let pi=0;
export const short=n=>{let s=n.replace(/(彝族|回族|苗族|哈尼族|傣族|白族|纳西族|藏族|傈僳族|拉祜族|佤族|景颇族|布朗族|独龙族|怒族|普米族|壮族|瑶族|阿昌族|德昂族|基诺族)+/g,'').replace(/(自治县|自治州|区|县|市|州)$/,'');return s.length>=2?s:n.replace(/(区|县|市)$/,'')};
const used=new Set();
COUNTIES.forEach(k=>{const n=rng()<.45?2:1,pts=[];
  for(let i=0;i<n;i++){const p=randIn(k.poly,pts,1.3);pts.push(p);const type=wpick(TYPES);let nm=short(k.name)+type.replace('供电','');
    if(used.has(nm))nm=short(k.name)+PLACE[(pi++*7)%PLACE.length]+type.replace('供电','');used.add(nm);
    SITES.push(mkSite(nm,type,k.city,k.i,p[0],p[1],wpick([[1,.35],[2,1.4],[3,3],[4,5]])))}});
// 重大事件场所
const EK=COUNTIES.find(k=>k.name==='呈贡区');
export const EMG=mkSite('昆明呈贡储能电站','储能电站',EK.city,EK.i,EK.seed[0],EK.seed[1],1);
export const EMG_LOC=()=>CITIES[EMG.ci].name+' · '+COUNTIES[EMG.ki].name;
{const d=EMG.dev['储能消防'];d.alarm=3;d.on=d.tot-d.alarm-d.fault-d.shield-d.off;EMG.work={workers:14,high:1,qual:0,guard:0}}
SITES.push(EMG);
// 资源点位
export const WATERS=[],STATIONS=[],MATPTS=[],TEAMS=[],WORKPTS=[];
COUNTIES.forEach(k=>{const p=randIn(k.poly,[],0);WATERS.push({x:p[0],y:p[1],ci:k.city,name:short(k.name)+'消防水池'});
  if(rng()<.5){const q=randIn(k.poly,[],0);MATPTS.push({x:q[0],y:q[1],ci:k.city,name:short(k.name)+pick(['应急物资库','安全工器具库房','消防器材库'])})}});
CITIES.forEach((c,i)=>{const p=randIn(c.poly,[],0);TEAMS.push({x:p[0],y:p[1],ci:i,name:c.name.replace(/市|州/,'')+'应急抢修队'});
  const q=randIn(c.poly,[],0);MATPTS.push({x:q[0],y:q[1],ci:i,name:c.name.replace(/市|州/,'')+'中心物资库'})});
SITES.forEach(s=>{if(rng()<.35)STATIONS.push({x:s.x+.5,y:s.y-.35,ci:s.ci,name:s.name+'微型消防站'});
  const n=Math.ceil(s.work.workers/3);for(let i=0;i<n;i++){const a=rng()*6.28,r=R(.2,.7);WORKPTS.push({x:s.x+Math.cos(a)*r,y:s.y+Math.sin(a)*r,ci:s.ci,site:s,abn:i<s.work.qual+s.work.guard})}});
// 应急调度：就近资源
const near=(arr,n)=>[...arr].sort((a,b)=>Math.hypot(a.x-EMG.x,a.y-EMG.y)-Math.hypot(b.x-EMG.x,b.y-EMG.y)).slice(0,n);
export const LINKS=[...near(TEAMS,2).map(t=>({...t,kind:'team'})),...near(MATPTS,2).map(t=>({...t,kind:'mat'}))];

// 人员清单（下钻用）
export function personsOf(s){if(s._ps)return s._ps;const r=mulberry32(1000+s.id);const P=[];const n=s.work.workers;
  for(let i=0;i<n;i++){const qAbn=i<s.work.qual,gMiss=i>=s.work.qual&&i<s.work.qual+s.work.guard;
    P.push({name:SUR[Math.floor(r()*SUR.length)]+GIV[Math.floor(r()*GIV.length)]+(r()<.4?GIV[Math.floor(r()*GIV.length)]:''),
      job:JOB[Math.floor(r()*JOB.length)],face:FACE[Math.floor(r()*FACE.length)],code:qAbn?'黄码':'绿码',qual:qAbn?(r()<.5?'证书过期':'资质不符'):'有效',
      guard:gMiss?'缺失':'到位',cert:['高压电工作业证','特种作业操作证','消防设施操作员','登高作业证','焊接与热切割作业证'][Math.floor(r()*5)],
      certNo:'TZ'+Math.floor(1e9+r()*8e9),exp:'202'+(qAbn?'6-'+pad(1+Math.floor(r()*11)):'8-'+pad(1+Math.floor(r()*11)))+'-'+pad(1+Math.floor(r()*27)),
      train:Math.floor(r()*30+20)+' 学时',safe:Math.floor(80+r()*20)})}
  P.sort((a,b)=>(b.qual!=='有效')-(a.qual!=='有效')||(b.guard==='缺失')-(a.guard==='缺失'));s._ps=P;return P}

// 告警、隐患
const ATYPE={fire:['火警信号','感烟探测器报警','管网水压低','消防水池液位低','剩余电流超限','可燃气体浓度超限','视频烟火识别'],
  sec:['周界入侵报警','陌生人员识别','车辆异常滞留','门禁强行开启','围栏断线告警'],person:['值班脱岗','资质异常人员入场','作业监护缺失'],mat:['消防物资临期','灭火器缺损','应急物资库存不足']};
const ASTAT=['待确认','已派单','处置中','联动执行中'];
export const NOW=new Date();
export const ALARMS=[];
export function mkAlarm(t,fresh){const site=wpick(SITES.map(s=>[s,5-s.risk+.6]));const cat=wpick([['fire',5],['sec',4],['person',1.4],['mat',1.2]]);
  const type=pick(ATYPE[cat]);const lv=/火警|烟火/.test(type)?wpick([[2,1],[3,1]]):wpick([[2,1],[3,3],[4,4]]);
  return{site,cat,type,lv,t,status:pick(ASTAT),fresh}}
for(let i=0;i<20;i++)ALARMS.push(mkAlarm(new Date(NOW-RI(1,300)*60000)));
export const EMG_T=new Date(NOW-24*60000);
ALARMS.push({site:EMG,cat:'fire',type:'3# 储能舱温度异常 · 热失控风险',lv:1,t:EMG_T,status:'已直达决策层',emg:true});
const HZT=['消防通道堆放杂物','防火门闭门器损坏','疏散指示标志不亮','灭火器压力不足','电缆沟封堵不严','监控探头遮挡','围栏防区断线未修复','消防水泵控制柜故障','应急照明失效'];
export const HZ=[];for(let i=0;i<16;i++){const s=pick(SITES);const d=RI(-4,20);HZ.push({site:s,type:pick(HZT),prog:d<0?RI(20,70):RI(0,95),due:d,lv:wpick([[2,1],[3,3],[4,4]])})}
HZ.sort((a,b)=>a.due-b.due);

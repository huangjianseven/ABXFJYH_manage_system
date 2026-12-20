// 首页：我的工作台（按责任排序，一个待办只有一个处理入口）与消息
import {$,$$,esc,tag,card,mountTable,toast,fmtT,openModal,closeDrawer} from '../ui.js';
import {role,state,SITES,EMG,NOW,later,ago,name,RI,pick,MATERIALS} from '../store.js';
import {CASES,E_ESS,E_WATER,E_PERIM,LV,LVT,FLAG_T,remain,elapsed,can} from '../cases.js';
import {mainAct,stageTag} from './case.js';
import {kp,flagTags,updLine} from './kit.js';

const due=m=>later(m);
/** 非事件类待办：按岗位 */
function extra(r){const S=SITES;const X={
  disp:[[2,S[11],'检修单 待分配：消防水泵控制柜故障','待分配',due(25),'分配','o07'],[3,S[14],'退单：巡检路线受阻（无人机 UAV-02）','退单',due(50),'改派','o07'],[3,S[9],'资源冲突：两张任务占用同一维保组','冲突',due(90),'处理','o07']],
  field:[[3,E_WATER.site,'检修单：更换稳压泵止回阀','执行中',E_WATER.tasks[1].due,'反馈','mobile'],[3,S[20],'巡检任务：储能舱区例行巡检（12 点位）','待接单',due(120),'接单','mobile']],
  res:[[3,S[30],'临期批次：干粉灭火器 MFZ/ABC4 · 24 具 30 天内到期','临期',due(60*24*7),'发起更换','o03'],[2,S[31],'库存差异：防火毯账面 20 / 实盘 17','差异',due(60*24),'核实差异','o03'],[3,S[33],'待审：临时人员入场申请（施工 6 人）','待审批',due(90),'审批','o05'],[2,S[34],'待审：2# 主变检修动火作业申请','待审批',due(70),'审批','o08']],
  opr:[[2,S[12],'待复核：屏蔽烟感 3-014（马军申请需他人复核）','待复核',due(10),'复核','o09'],[2,S[16],'结果未知：门禁锁闭指令无状态回读','结果未知',due(15),'核查','o12']],
  pro:[[3,null,'预案待发布：火警安消联动 v5（试跑通过）','待发布',due(60*24),'审核发布','l09'],[2,E_PERIM.site,'联动失败节点：北侧球机预置位调用失败','失败',due(30),'查看','l08']],
  cmd:[[1,EMG,'应急申请待决定：周界入侵升级申请','待决定',due(20),'决定','esc']],
  sup:[[3,null,'待复评：曲靖局对 11 月考核扣分提出申诉','待复评',due(60*24*2),'复评','g10'],[3,null,'督办回收：昆明局值班到岗率低于 95% 情况说明','待回收',due(60*24),'查看','q07']],
  plat:[[2,null,'技术工单：流媒体节点 SM-03 CPU 持续 92%','处理中',due(40),'处理','a-plat'],[3,null,'接入异常：曲靖网关 GW-11 延迟 > 60 秒','待处理',due(60),'处理','a-data']],
  prov:[[2,null,'督办：昆明局 3 个逾期未改重大隐患','待督办',due(60*24),'督办','g07'],[3,null,'报告：11 月安消运营评价待阅','待阅',due(60*24*3),'查看','g11']]};
  return(X[r]||[]).map(([lv,s,t,st,d,a,go])=>({lv,site:s?s.name:'—',title:t,owner:role().user,st,due:d,act:a,go}))}
export function myItems(){const L=CASES.filter(e=>mainAct(e)[0]!=='查看'&&e.stage!=='已关闭').map(e=>({lv:e.lv,site:e.site.name,title:e.title,id:e.id,e,owner:e.tasks.find(t=>t.st!=='已完成')?.who||e.lead,st:e.stage,due:e.due,act:mainAct(e)[0],go:mainAct(e)[1]==='seat'?'seat/'+e.id:mainAct(e)[1]==='esc'?'esc':mainAct(e)[1]==='mobile'?'mobile':'case/'+e.id}));
  return[...L,...extra(state.role)].sort((a,b)=>a.lv-b.lv||a.due-b.due)}
const MSG=[];const mkMsg=()=>{if(MSG.length)return;[[E_ESS,'紧急','应急响应已启动：二级响应，指挥员 刘建国','签收'],[E_PERIM,'紧急','周界 2 防区入侵：联动部分成功，待人工接管','未读'],[E_WATER,'更新','检修单已接单：王工已出发','已读'],[E_WATER,'抄送','预警 W 已发布（三级）：抄送场所负责人','已读'],[null,'系统','曲靖网关 GW-11 数据延迟，相关点位标记“数据过期”','未读'],[null,'提醒','您负责站点有 24 具灭火器 30 天内到期','未读']].forEach(([e,k,t,st],i)=>MSG.push({e,k,t,st,at:ago(i*7+2),ch:pick(['PC','PC + 移动','大屏 + PC','移动 + 短信'])}))};
export const unread=()=>{mkMsg();return MSG.filter(m=>m.st==='未读').length};

function home(el,ctx){let tab='todo';
  const draw=()=>{const L=myItems();const r=role();const ov=L.filter(x=>x.due<new Date()).length;
    const take=CASES.flatMap(e=>e.link.flatMap(l=>l.steps.filter(s=>/待人工/.test(s[2])).map(s=>({e,l,s}))));
    const tabsL=[['todo','待我处理',L.length],['mine','我发起的',4],['follow','我关注的',5],['shift','当班未结',CASES.filter(e=>e.stage!=='已关闭').length]];
    el.innerHTML=`<div class="ph"><div><div class="crumb">首页</div><h1>我的工作台</h1><div class="desc">${esc(r.user)} · ${esc(r.name)} · ${esc(r.unit)}　按风险、剩余时限排序；抄送消息不占待办</div></div><div class="acts">${updLine()}</div></div>
      <div class="pin">${E_ESS.resp?`<div class="pin-e"><i class="pls"></i><div><b>正在响应 · ${esc(E_ESS.resp.lv)}</b><span>${esc(EMG.name)} ${esc(E_ESS.title)}</span><em class="num">${E_ESS.resp.id} · 指挥员 ${esc(E_ESS.resp.cmd)} · 已历时 ${elapsed(E_ESS)}</em></div><button class="btn danger" data-g="case/${E_ESS.id}">直达现场</button></div>`:''}
        ${take.length?`<div class="pin-t"><div class="pt-h"><b>待人工接管动作 ${take.length}</b><span class="muted sm">自动步骤停在人工节点，需有权人员确认</span></div>${take.slice(0,3).map(x=>`<div class="pt-i"><span>${esc(x.e.site.name)}</span><b>${esc(x.s[0])}</b><span class="muted">${esc(x.l.plan)}</span><button class="btn sm" data-g="l08">接管</button></div>`).join('')}</div>`:''}</div>
      <div class="wbg mt"><div>${card('',`<div class="wb-tabs">${tabsL.map(([k,l,c])=>`<button data-t="${k}" class="${k===tab?'on':''}">${l}<b class="num">${c}</b></button>`).join('')}<span class="sp"></span><div class="views">${['本班次未核实','我负责站点的临期物资','超时未结'].map(v=>`<button class="chip" data-v="${v}">${v}</button>`).join('')}<button class="chip add" id="sv">＋ 保存当前视图</button></div></div><div id="wl"></div>`,'','wbc')}</div>
      <div>${card('本班概况',kp([{per:'当前',l:'待我处理',v:L.length,u:'项'},{per:'当前',l:'已超时',v:ov,u:'项',tone:ov?'crit':''},{per:'本期',l:'今日已办',v:RI(9,23),u:'项',tone:'good'}]).replace('class="kpis"','class="kpis k1"'))}
        ${card('如何处理',`<div class="pd sm muted" style="line-height:1.8">· 每行只有一个主要动作，从短信、移动端、看板进入都定位到同一条记录<br>· 别人已接手时显示处理人和最新进度，仍可补证<br>· 紧急事件在授权范围内单独提醒，不因个人筛选被隐藏</div>`,'','mt')}</div></div>`;
    const rows=tab==='todo'?L:tab==='shift'?CASES.filter(e=>e.stage!=='已关闭').map(e=>({lv:e.lv,site:e.site.name,title:e.title,id:e.id,e,owner:e.lead,st:e.stage,due:e.due,act:'查看',go:'case/'+e.id})).sort((a,b)=>a.lv-b.lv||a.due-b.due):tab==='mine'?CASES.slice(3,7).map(e=>({lv:e.lv,site:e.site.name,title:e.title,id:e.id,e,owner:e.lead,st:e.stage,due:e.due,act:'查看',go:'case/'+e.id})):CASES.slice(0,5).map(e=>({lv:e.lv,site:e.site.name,title:e.title,id:e.id,e,owner:e.lead,st:e.stage,due:e.due,act:'查看',go:'case/'+e.id}));
    mountTable($('#wl',el),{rows,pageSize:10,onRow:x=>ctx.go(x.go),cols:[{t:'等级',w:70,r:x=>tag(LV[x.lv],LVT[x.lv])},{t:'场所',w:170,r:x=>esc(x.site)},{t:'事项',r:x=>`<b>${esc(x.title)}</b>${x.id?`<div class="muted sm num">${x.id}</div>`:''}`},{t:'状态',w:190,r:x=>x.e?stageTag(x.e)+' '+flagTags(x.e,FLAG_T):tag(x.st,'info')},
      {t:'当前负责人',w:130,r:x=>esc(x.owner)},{t:'截止时间',w:130,r:x=>{const m=Math.round((x.due-new Date())/60000);return`<span class="num ${m<0?'c-crit':m<15?'c-warn':''}">${fmtT(x.due).slice(-5)}</span> <span class="muted sm">${m<0?'已超时':m<60?m+' 分钟':m<1440?Math.floor(m/60)+' 小时':Math.floor(m/1440)+' 天'}</span>`}},
      {t:'',w:110,r:x=>`<button class="btn sm ${x.act==='查看'?'':'pri'}" data-g="${x.go}">${esc(x.act)}</button>`}]});
    $$('[data-g]',el).forEach(b=>b.onclick=ev=>{ev.stopPropagation();ctx.go(b.dataset.g)});
    $$('[data-t]',el).forEach(b=>b.onclick=()=>{tab=b.dataset.t;draw()});
    $$('[data-v]',el).forEach(b=>b.onclick=()=>{const v=b.dataset.v;if(v==='本班次未核实')ctx.go('seat');else if(v==='超时未结')ctx.go('cases');else ctx.go('o03')});
    $('#sv',el).onclick=()=>toast('已保存当前视图，下次登录自动带出（紧急事件仍单独提醒）')};
  draw()}

function msg(el,ctx){mkMsg();const draw=()=>{el.innerHTML=`<div class="ph"><div><div class="crumb">首页</div><h1>消息</h1><div class="desc">记录每个渠道的发送、送达、阅读、签收与失败。阅读只表示看过，签收才代表承担工作；无法取得阅读回执时标记“未知”。</div></div><div class="acts"><button class="btn" id="ra">全部标为已读</button></div></div><div id="ml"></div>`;
  mountTable($('#ml',el),{rows:MSG,noPager:true,onRow:m=>{m.st=m.st==='未读'?'已读':m.st;if(m.e)ctx.go('case/'+m.e.id);else draw();ctx.refreshBadges()},cols:[{t:'类型',w:80,r:m=>tag(m.k,m.k==='紧急'?'crit':m.k==='抄送'?'neutral':'info')},{t:'内容',r:m=>`${m.st==='未读'?'<b>':''}${esc(m.t)}${m.st==='未读'?'</b>':''}${m.e?`<div class="muted sm num">${m.e.id}</div>`:''}`},{t:'渠道',w:130,k:'ch'},{t:'时间',w:110,r:m=>fmtT(m.at)},{t:'状态',w:90,r:m=>tag(m.st,m.st==='未读'?'warn':m.st==='签收'?'good':'neutral')}]});
  $('#ra',el).onclick=()=>{MSG.forEach(m=>{if(m.st==='未读')m.st='已读'});ctx.refreshBadges();draw()}};draw()}

export default{home,msg,unread};

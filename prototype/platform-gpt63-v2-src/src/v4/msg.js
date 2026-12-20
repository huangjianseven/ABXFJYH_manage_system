// 消息中心：按类别查看；记录渠道的发送、送达、阅读、签收与失败（阅读不等于签收）
import {$,$$,esc,tag,mountTable,toast,fmtT,openDrawer,closeDrawer,kv} from '../ui.js';
import {ago,pick} from '../store.js';
import {CASES,E_ESS,E_WATER,E_PERIM,E_WH} from '../cases.js';
const L=[];const mk=()=>{if(L.length)return;[[E_ESS,'urgent','应急响应已启动：二级响应，指挥员 刘建国','待签收'],[E_WH,'urgent','应急响应已启动：三级响应，指挥员 杨帆','已签收'],[E_PERIM,'urgent','周界 2 防区入侵：联动部分成功，待人工接管','未读'],[E_PERIM,'sign','应急升级申请待决定：周界入侵','待签收'],[E_WATER,'sign','检修单待验收：消防维保组 王工','待签收'],
  [E_WATER,'cc','预警已发布（三级）：抄送场所负责人','已读'],[E_WATER,'cc','检修单已接单：王工已出发','已读'],[null,'sys','曲靖网关 GW-11 数据延迟，相关点位标记“数据过期”','未读'],[null,'sys','您负责站点有 24 具灭火器 30 天内到期','未读'],[null,'sys','联动预案“火警安消联动 v5”草稿待提交审核','已读'],
  ...CASES.filter(e=>e.lv<=2&&e.stage==='待核实').slice(0,4).map(e=>[e,'urgent',`紧急待核实：${e.site.name} ${e.title}`,'未读'])].forEach(([e,k,t,st],i)=>L.push({e,k,t,st,at:ago(i*6+1),ch:pick(['PC','PC + 移动','大屏 + PC','移动 + 短信','语音 + 移动']),dl:'已送达',rd:st==='未读'?'未读':/短信|语音/.test('')?'未知':'已读'}))};
const KN={all:'全部消息',urgent:'紧急提醒',sign:'待签收',cc:'抄送通知',sys:'系统通知'};
export const count=k=>{mk();return k==='unread'?L.filter(m=>m.st==='未读'||m.st==='待签收').length:k==='all'?L.filter(m=>m.st==='未读'||m.st==='待签收').length:L.filter(m=>m.k===k&&(m.st==='未读'||m.st==='待签收')).length};
export function page(el,ctx){mk();const k=ctx.arg||'all';
  const draw=()=>{const R=L.filter(m=>k==='all'||m.k===k);el.innerHTML=`<div class="ph"><div><h1>${KN[k]}</h1><div class="desc">阅读只表示看过，签收才代表承担工作；无法取得阅读回执时标记“未知”。同一人同一事件的普通更新合并提醒，升级、接管失败和新任务单独触达。</div></div><div class="acts"><button class="btn" id="ra">全部标为已读</button></div></div><div id="ml"></div>`;
    mountTable($('#ml',el),{rows:R,pageSize:14,onRow:m=>detail(m),cols:[{t:'类型',w:90,r:m=>tag(KN[m.k].replace('通知','').replace('提醒',''),m.k==='urgent'?'crit':m.k==='sign'?'warn':m.k==='cc'?'neutral':'info')},{t:'内容',r:m=>`${m.st==='未读'||m.st==='待签收'?'<b>':''}${esc(m.t)}${m.st==='未读'||m.st==='待签收'?'</b>':''}${m.e?`<div class="muted sm num">${m.e.id}</div>`:''}`},{t:'渠道',w:120,k:'ch'},{t:'送达',w:80,k:'dl'},{t:'时间',w:110,r:m=>fmtT(m.at)},{t:'状态',w:90,r:m=>tag(m.st,m.st==='未读'?'warn':m.st==='待签收'?'serious':m.st==='已签收'?'good':'neutral')}]});
    $('#ra',el).onclick=()=>{L.forEach(m=>{if(m.st==='未读')m.st='已读'});ctx.refreshBadges();draw()}};
  const detail=m=>{if(m.st==='未读')m.st='已读';ctx.refreshBadges();openDrawer({title:m.t,sub:`${KN[m.k]} · ${fmtT(m.at)}`,width:520,body:kv([['渠道',m.ch],['送达',m.dl],['阅读',m.st==='未读'?'未读':'已读'],['签收',m.st==='已签收'?'已签收':m.st==='待签收'?'待签收':'不需要'],['关联事件',m.e?m.e.id:'—']]),foot:`<button class="btn" data-close>关闭</button>${m.st==='待签收'?'<button class="btn" id="sg">签收</button>':''}${m.e?'<button class="btn pri" id="go">处理</button>':''}`});
    const s=$('#sg');if(s)s.onclick=()=>{m.st='已签收';closeDrawer();toast('已签收，你已承担该事项');ctx.refreshBadges();draw()};const g=$('#go');if(g)g.onclick=()=>{closeDrawer();ctx.go(m.e.resp?'esc/'+m.e.id:'case/'+m.e.id)};draw()};
  draw()}
export default{page,count};

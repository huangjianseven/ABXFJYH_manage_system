// 集中管控运维中心 · 设备管控：风险分级 + 原因必填 + 高风险双人复核 + 屏蔽到期 + 下发/接收/执行/回读回执
import {$,$$,esc,tag,head,kpis,card,kv,openModal,closeDrawer,toast,steps,fmtT,fmtDT,mountTable} from '../ui.js';
import {SITES,KM,role,state,name,RI} from '../store.js';

const RISK={低:'good',中:'warn',高:'crit'};
const DEV={
  fire:{t:'消防主机远程控制',d:'火灾报警主机',desc:'消音 / 复位 / 屏蔽 / 取消屏蔽。喷淋、气体灭火等灭火设施不开放远程启动，仅监测并提示现场人工确认。',
    ops:[['消音','低','停止主机蜂鸣，不影响报警状态'],['复位','中','清除报警与联动状态；须确认现场已排除'],['屏蔽','高','屏蔽点位后该点不再报警，须设定到期时间'],['取消屏蔽','低','恢复点位监视']]},
  perim:{t:'周界围栏布撤防',d:'周界围栏主机',desc:'布防 / 撤防 / 电压调节。撤防会让防区失去入侵告警能力，须双人复核并设置自动恢复布防时间。',
    ops:[['布防','低','恢复防区入侵告警'],['电压调节','中','调整脉冲电压档位'],['撤防','高','防区失去告警能力，须设定自动恢复时间']]},
  gate:{t:'门禁道闸远程控制',d:'门禁道闸',desc:'远程开闸 / 锁闭 / 疏散授权。疏散授权将常开全部疏散通道，仅在火警确认或应急指令下使用。',
    ops:[['远程开闸','低','单次开闸放行'],['锁闭','中','锁闭通道，禁止通行'],['疏散授权','高','全部疏散通道常开，须关联事件编号']]}};
const CTRL=()=>['prov','city','field'].includes(state.role)||true;
let cmdSeq=520;const pad=n=>String(n).padStart(2,'0');const d0=new Date();const ymd=`${d0.getFullYear()}${pad(d0.getMonth()+1)}${pad(d0.getDate())}`;
const LOG=[];

export const ctlPage=kind=>(el,ctx)=>{const D=DEV[kind];
  const devs=SITES.filter(s=>s.ci===KM).slice(0,16).map((s,i)=>({i,s,n:`${D.d}${kind==='fire'?'':' '+(1+i%3)+'#'}`,
    st:kind==='fire'?(i%5===2?'屏蔽 3 点（2 点 4 小时内到期）':i%7===3?'故障 1 点':'正常监视'):kind==='perim'?(i%4===0?'撤防（18:00 自动恢复）':'布防 · 8.6 kV'):(i%6===1?'锁闭':'常闭'),online:i%9!==4}));
  let cur=devs[0];
  el.innerHTML=head(D.t,D.desc,`<span class="muted">当前身份：${esc(role().user)} · ${esc(role().name)}</span>`)+
    kpis([{l:'可控设备',v:devs.length,u:'台'},{l:'今日操作',v:RI(18,40),u:'次'},{l:'高风险操作待复核',v:kind==='fire'?2:1,u:'条',tone:'warn'},{l:kind==='fire'?'屏蔽点位（含到期提醒）':kind==='perim'?'撤防防区':'锁闭通道',v:kind==='fire'?7:kind==='perim'?4:3,u:'个',tone:'serious'},{l:'回读成功率',v:'99.2',u:'%',tone:'good'}])+
    `<div class="grid mt" style="grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);align-items:start"><div>${card('设备列表',`<div id="dl"></div>`)}</div><div id="dp"></div></div><div class="mt" id="lg"></div>`;
  const drawList=()=>mountTable($('#dl',el),{rows:devs,pageSize:8,onRow:d=>{cur=d;drawList();drawP()},cols:[{t:'场所',r:d=>`${d===cur?'<b style="color:var(--cyan)">▶ </b>':''}${esc(d.s.name)}`},{t:'设备',r:d=>esc(d.n)},{t:'在线',w:80,r:d=>d.online?tag('在线','good'):tag('离线','neutral')},{t:'当前状态',r:d=>tag(d.st,/故障|撤防|屏蔽|锁闭/.test(d.st)?'warn':'info')}]});
  const drawP=()=>{const d=cur;$('#dp',el).innerHTML=card(`${esc(d.s.name)} · ${esc(d.n)}`,`<div style="padding:14px 16px">${kv([['在线状态',d.online?'在线 · 心跳 3 秒前':'<b style="color:#ff6b6b">离线，禁止下发</b>'],['当前状态',esc(d.st)],['控制通道','对接已建控制能力（平台不直连设备）'],['可操作人','经授权值班员 / 管理员']])}
      <div class="ops mt">${D.ops.map(([op,rk,ds])=>`<button class="opb r-${RISK[rk]}" data-op="${op}" ${d.online?'':'disabled'}><b>${op}</b><span>${tag(rk+'风险',RISK[rk])}</span><em>${ds}</em></button>`).join('')}</div>
      <div class="info-box mt">低风险：确认后下发；中风险：须填原因并确认现场已排除；高风险：须选择第二人复核，屏蔽 / 撤防须设定自动恢复时间。</div></div>`);
    $$('[data-op]',el).forEach(b=>b.onclick=()=>act(d,D.ops.find(o=>o[0]===b.dataset.op)))};
  const act=(d,[op,rk])=>{const hi=rk==='高';const exp=/屏蔽|撤防/.test(op);
    openModal({title:`${op} · ${rk}风险操作确认`,body:`${kv([['设备',`${esc(d.s.name)} ${esc(d.n)}`],['操作',`<b>${op}</b> ${tag(rk+'风险',RISK[rk])}`],['操作人',`${esc(role().user)}（${esc(role().name)}）`],['最新状态',`${esc(d.st)} · 采集于 3 秒前`],['影响对象',op==='疏散授权'?'全部疏散通道':op==='撤防'?'该防区入侵告警':op==='屏蔽'?'该点位火警上报':'单台设备']])}
      <div class="form mt"><label class="full">操作原因（必填）<input id="cr" placeholder="${op==='屏蔽'?'例如：探测器故障待更换，已安排明日检修':'例如：现场确认为误报'}"></label>
      ${kind!=='fire'||op!=='消音'?'<label class="full">关联事件主编号（选填）<input id="ce" placeholder="E-…"></label>':''}
      ${exp?`<label>${op==='屏蔽'?'屏蔽到期':'自动恢复布防'}<select id="cx"><option>2 小时后</option><option selected>4 小时后</option><option>今日 18:00</option><option>24 小时后（最长）</option></select></label>`:''}
      ${hi?`<label>复核人<select id="cv"><option>${name()}（值班主管）</option><option>${name()}（安全专责）</option></select></label>`:''}
      ${rk!=='低'?'<label class="full"><input type="checkbox" id="cc"> 我已与现场人员核实，可以执行</label>':''}</div>
      <div class="chkl mt">${['权限','在线状态','数据新鲜度（3 秒前）','现场优先权（无现场操作）','互锁','并发指令'].map(x=>`<span>✓ ${x}</span>`).join('')}</div>${hi?'<div class="warn-box mt">高风险操作会降低现场防护能力。提交后由复核人在其终端确认，复核通过才会下发。</div>':''}`,foot:`<button class="btn" data-close>取消</button><button class="btn pri" id="cgo">${hi?'提交复核':'确认下发'}</button>`});
    $('#cgo').onclick=()=>{const r=$('#cr').value.trim();if(!r){toast('请填写操作原因');$('#cr').focus();return}if(rk!=='低'&&!$('#cc').checked){toast('请先确认已与现场核实');return}
      const id=`C-${ymd.slice(2)}-${String(cmdSeq++).padStart(3,'0')}`;const rv=hi?$('#cv').value.replace(/（.*/,''):'';const ex=exp?$('#cx').value:'';closeDrawer();run(d,op,id,rv,ex,r)}};
  const run=(d,op,id,rv,ex,r)=>{const S=rv?['待校验','待批准','已下发','已接收','执行反馈','结果核验']:['待校验','已下发','已接收','执行反馈','结果核验'];const unk=op==='锁闭';let k=0;const rec={id,d,op,who:role().user,rv,ex,r,t:new Date(),st:'执行中'};LOG.unshift(rec);
    const m=openModal({title:`指令 ${id} · ${op}`,body:`<div id="cs"></div><div id="cm" class="muted mt"></div>`,foot:'<button class="btn" data-close>后台运行</button>'});
    const tick=()=>{const box=$('#cs');if(box){box.innerHTML=steps(S,k)+`<div class="mt">${kv([['设备',`${esc(d.s.name)} ${esc(d.n)}`],['操作',op],['原因',esc(r)],['复核人',rv||'—（低/中风险无需复核）'],['自动恢复',ex||'—']])}</div>`;
        $('#cm').textContent=k<S.length?(rv&&k===1?`等待 ${rv} 批准…`:`${S[k]}…`):unk?'已接收，但无状态回读：结果未知。禁止显示成功，已派现场核查，不自动重发':`已验证成功：回读状态与预期一致（耗时 ${(1.6+Math.random()*1.4).toFixed(1)} 秒）`}
      if(unk&&k===4){k=5;rec.st='结果未知';tick2();return}if(k<S.length){k++;setTimeout(tick,rv&&k===2?1400:700)}else{rec.st='已验证成功';if(op==='屏蔽'||op==='撤防')d.st=`${op==='屏蔽'?'屏蔽 1 点':'撤防'}（${ex}恢复）`;if(op==='布防')d.st='布防 · 8.6 kV';if(op==='锁闭')d.st='锁闭';toast(`${id} 执行成功`);drawLog();drawList();if(cur===d)drawP()}};const tick2=()=>{const box=$('#cs');if(box){box.innerHTML=steps(S,3)+'<div class="warn-box mt">指令已被设备接收，但未取得状态回读：结果未知。</div>';$('#cm').textContent='已派现场核查；迟到回执只更新原记录'}toast(`${id} 结果未知，已派现场核查`);drawLog()};tick()};
  const drawLog=()=>{$('#lg',el).innerHTML=card('本页操作记录（指令回执）',`<div id="lt"></div>`,'<a data-go="ops/command">全部指令 ›</a>');$('[data-go]',el).onclick=()=>ctx.go('ops/command');
    mountTable($('#lt',el),{rows:LOG,noPager:true,cols:[{t:'指令编号',r:x=>`<span class="num">${x.id}</span>`},{t:'设备',r:x=>esc(x.d.s.name+' '+x.d.n)},{t:'操作',k:'op'},{t:'操作人',k:'who'},{t:'复核人',r:x=>x.rv||'—'},{t:'自动恢复',r:x=>x.ex||'—'},{t:'时间',r:x=>fmtT(x.t)},{t:'结果',r:x=>tag(x.st,x.st==='已验证成功'?'good':x.st==='结果未知'?'serious':'cyan')}]});if(!LOG.length)$('#lt',el).innerHTML='<div class="empty">本次尚无操作。选择设备后点击右侧操作按钮。</div>'};
  drawList();drawP();drawLog()};

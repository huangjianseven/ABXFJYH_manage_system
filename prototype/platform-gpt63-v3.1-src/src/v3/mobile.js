// 移动端（现场）：接单 → 执行 → 反馈；弱网暂存，服务器确认后才显示已提交
import {$,$$,esc,tag,toast,fmtT} from '../ui.js';
import {role} from '../store.js';
import {E_WATER,tl} from '../cases.js';
import {sh} from './kit.js';

export function mobilePage(el,ctx){const e=E_WATER,t=e.tasks[1];let net=true,st=t.st==='执行中'?'exec':'recv',chk={},scan='',fb='',sync='';
  const items=['关闭稳压泵进出口阀门并挂牌','更换止回阀（型号 H44X-16 DN50）','恢复阀门，启泵试压','记录恢复后压力'];
  const draw=()=>{el.innerHTML=`<div class="ph"><div><div class="crumb">首页 · 移动端</div><h1>移动端（现场执行）</h1><div class="desc">现场人员只做四件事：接单、到场执行、反馈、复核。下面三屏为同一张任务在手机上的连续操作（演示数据）。</div></div>
    <div class="acts"><label class="chk"><input type="checkbox" id="off" ${net?'':'checked'}> 模拟弱网 / 离线</label></div></div>
    <div class="phones">
      ${phone('接单',`<div class="m-card"><div class="m-t">${esc(t.kind)} · <span class="num">${t.id}</span></div><div class="m-s">${esc(e.site.name)} · 泵房</div>
        <div class="m-kv"><span>任务要求</span><b>${esc(t.std)}</b></div><div class="m-kv"><span>风险提示</span><b class="c-warn">泵房地面湿滑；带电控制柜旁作业</b></div><div class="m-kv"><span>联系人</span><b>周敏（研判岗）138****2210</b></div><div class="m-kv"><span>时限</span><b class="num">${fmtT(t.due)}</b></div></div>
        ${st==='recv'?`<button class="m-btn pri" data-m="acc">接单</button><button class="m-btn" data-m="no">报告无法执行</button>`:`<div class="m-ok">已接单 · ${esc(t.who)}</div>`}`,st==='recv')}
      ${phone('执行',`<div class="m-card"><div class="m-t">扫码核对设备</div>${scan==='ok'?'<div class="m-ok">设备一致：稳压泵 1# · D-530117</div>':scan==='diff'?'<div class="m-warn">设备不符：台账为 1#，现场铭牌为 2#<br><span class="m-s">台账照片 · 位置 泵房东侧</span><button class="m-btn sm" data-m="rep">报告差异</button></div>':'<div class="m-row"><button class="m-btn sm" data-m="scan">扫码</button><button class="m-btn sm" data-m="scan2">模拟不符</button><button class="m-btn sm" data-m="alt">无法扫码</button></div>'}</div>
        <div class="m-card"><div class="m-t">检查项</div>${items.map((x,i)=>`<label class="m-ck"><input type="checkbox" data-c="${i}" ${chk[i]?'checked':''}> ${x}</label>`).join('')}<div class="m-kv"><span>恢复后压力</span><b><input class="m-in num" id="pv" value="0.17"> MPa</b></div><div class="m-row"><button class="m-btn sm">＋ 照片</button><button class="m-btn sm">语音转文字</button></div></div>`,st==='exec')}
      ${phone('反馈',`<div class="m-card"><div class="m-t">处置前后对照</div><div class="m-cmp"><div>处置前<i></i></div><div>处置后<i class="ok"></i></div></div></div>
        <div class="m-card"><div class="m-t">结果</div>${['已处理','仍有风险','需要支援'].map(x=>`<label class="m-ck"><input type="radio" name="fb" value="${x}" ${fb===x?'checked':''}> ${x}</label>`).join('')}${fb==='仍有风险'?'<textarea class="m-in full" rows="2" placeholder="现状与后续需求（必填）"></textarea>':''}</div>
        ${sync?`<div class="${sync==='已提交'?'m-ok':'m-warn'}">${sync==='待同步'?'待同步：已加密暂存，恢复网络后按提交编号补传':sync==='已提交'?'已提交（服务器已确认）· 进入待验收':sync}</div>`:''}
        <button class="m-btn pri" data-m="sub" ${fb?'':'disabled'}>提交反馈</button>`,st==='fb')}
    </div><div class="info-box mt">远程控制、审批、应急启动不允许离线排队执行。普通巡检结果可加密暂存，区分“待同步”“同步失败”“已签收”。</div>`;
    $('#off',el).onchange=x=>{net=!x.target.checked;if(net&&sync==='待同步'){sync='已提交';done()}draw()};
    $$('[data-m]',el).forEach(b=>b.onclick=()=>{const a=b.dataset.m;
      if(a==='acc'){t.acc=true;t.who=role().id==='field'?role().user:'王工';st='exec';tl(e,t.who,'移动端接单');toast('已接单，计时从首次有效派发起算')}
      if(a==='no')toast('已通知调度：资质或条件不符时说明原因');if(a==='scan')scan='ok';if(a==='scan2')scan='diff';if(a==='alt')toast('请按授权提交替代证据（设备照片 + 位置）');if(a==='rep')toast('差异已上报资源管理员核实，不直接改台账');
      if(a==='sub'){if(!net){sync='待同步';toast('网络不可用：已暂存，恢复后自动补传')}else{sync='已提交';done()}}draw()});
    $$('[data-c]',el).forEach(c=>c.onchange=()=>{chk[c.dataset.c]=c.checked;if(Object.values(chk).filter(Boolean).length===items.length&&st==='exec'){st='fb';draw()}});
    $$('[name=fb]',el).forEach(r=>r.onchange=()=>{fb=r.value;draw()})};
  const done=()=>{if(fb==='已处理'){t.st='待验收';t.fb='已更换止回阀，恢复压力 '+($('#pv',el)?.value||'0.17')+' MPa';tl(e,t.who||'王工','移动端提交完工（照片 3 张）');toast('服务器已确认。检修单进入待验收，研判岗将收到提醒')}else toast('已提交，牵头人已收到提醒')};
  function phone(t,body,act){return`<div class="phone ${act?'act':''}"><div class="ph-top"><span class="num">10:24</span><span>${net?'5G':'<b class="c-warn">离线</b>'}</span></div><div class="ph-hd">${t}</div><div class="ph-bd">${body}</div><div class="ph-nav">${['待办','扫码','上报','消息','我的'].map((x,i)=>`<span class="${i===0?'on':''}">${x}</span>`).join('')}</div></div>`}
  draw()}

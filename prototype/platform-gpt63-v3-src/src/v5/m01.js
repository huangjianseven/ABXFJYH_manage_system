// 全域视频汇聚监测（m01）：顶部检索 + 左侧视频资源树 + 中央 1/4/9 多画面 + 右侧摄像机信息 / 关联事件 / 事件前后录像
import {$,$$,esc,openModal,toast} from '../ui.js';
import {SITES,CITIES,COUNTIES,EMG,NOW,ago,camerasOf,canView,SIGNALS} from '../store.js';
import {CASES,E_ESS,E_PERIM,E_WH,E_WATER,LV,LVT,STAGE_T} from '../cases.js';
import {attachVideo,stopAll,pauseVideo,drawFrame,detachVideo} from '../video.js';
import {ic,tg,parseArg,argOf,hms,hm,mdhm,mhead,refresher,siteLoc} from './mk.js';
const site=id=>SITES.find(s=>s.id===+id);
const camById=id=>{if(!id)return null;const [sid]=String(id).split('-');const s=site(sid);return s?camerasOf(s).find(c=>c.id===id):null};
const hash=c=>{let h=0;for(const ch of c.id)h=(h*31+ch.charCodeAt(0))|0;return Math.abs(h)};
export const camSt=c=>!c.online?'off':hash(c)%19===4?'abn':'on';
const STL={on:'在线',off:'离线',abn:'异常'},STC={on:'good',off:'off',abn:'warn'};
/** 事件现场画面效果：与事件对象一致 */
const fx=c=>({...c,hot:(c.site===EMG&&c.kind==='essin'&&/3#/.test(c.name))||(c.site===E_WH.site&&c.kind==='ware'&&/2#/.test(c.name)),intrude:c.site===E_PERIM.site&&c.kind==='fence'});
const EVV=[E_ESS,E_PERIM,E_WH,E_WATER];
const evCams=e=>{const cs=camerasOf(e.site);const pri={[E_ESS.id]:['essin','essout','control','gate'],[E_PERIM.id]:['fence','gate','pgate'],[E_WH.id]:['ware','switch','gate'],[E_WATER.id]:['pump','corridor']}[e.id]||[];return[...cs.filter(c=>pri.includes(c.kind)).sort((a,b)=>pri.indexOf(a.kind)-pri.indexOf(b.kind)),...cs.filter(c=>!pri.includes(c.kind))].slice(0,4)};
const VS={layout:4,prev:4,wins:Array(9).fill(null),sel:0,open:new Set(),F:{q:'',sys:'',st:'',city:''},tour:false,init:false};
function initWins(){if(VS.init)return;VS.init=true;const a=evCams(E_ESS);const others=[E_PERIM,E_WH,E_WATER].map(e=>evCams(e)[0]);const extra=SITES.filter(s=>/变电站/.test(s.type)&&s!==E_PERIM.site).slice(0,3).map((s,i)=>camerasOf(s).find(c=>c.kind===['switch','trans','cable'][i])).filter(Boolean);
  VS.wins=[a[0],a[1],a[2],others[0],a[3],others[1],others[2],...extra].slice(0,9).map(c=>c?c.id:null);while(VS.wins.length<9)VS.wins.push(null);const s=EMG;VS.open.add('c'+s.ci);VS.open.add('k'+s.ki);VS.open.add('s'+s.id)}
function page(el,ctx){initWins();const P=parseArg(ctx.arg);
  if(P.site){const s=site(P.site);if(s){const cs=camerasOf(s);if(P.cam){const c=cs.find(x=>x.id===P.cam)||cs[0];VS.layout=VS.layout===1?1:4;VS.wins[0]=c.id;cs.filter(x=>x!==c).slice(0,3).forEach((x,i)=>VS.wins[i+1]=x.id)}else{VS.layout=4;cs.slice(0,4).forEach((x,i)=>VS.wins[i]=x.id)}VS.sel=0;VS.open.add('c'+s.ci);VS.open.add('k'+s.ki);VS.open.add('s'+s.id)}}
  if(P.ev){const e=CASES.find(x=>x.id===P.ev);if(e){evCams(e).forEach((c,i)=>VS.wins[i]=c.id);VS.layout=4;VS.sel=0}}
  el.innerHTML=`<div class="m01">${mhead('video','全域视频汇聚监测','复用现有视频监控平台及存储资源，按组织、场所、区域统一汇聚全域摄像机，支持跨场所多画面集中调阅、异常事件视频核查与事件前后录像追溯。',`${P.from==='gis'?`<button class="btn sm" id="bk">${ic('back',14)}返回一张图</button>`:P.from?`<button class="btn sm" id="bk">${ic('back',14)}返回</button>`:''}`)}
    <div class="vf"><div class="vf-s">${ic('loc',15)}<input id="vq" placeholder="摄像机名称 / 设备编码 / 所属区域" value="${esc(VS.F.q)}"></div>
      <label class="fl5"><span>所属系统</span><select data-vf="sys"><option value="">全部</option>${['安防视频','消防视频'].map(x=>`<option ${VS.F.sys===x?'selected':''}>${x}</option>`).join('')}</select></label>
      <label class="fl5"><span>在线状态</span><select data-vf="st"><option value="">全部</option>${[['on','在线'],['off','离线'],['abn','异常']].map(([k,l])=>`<option value="${k}" ${VS.F.st===k?'selected':''}>${l}</option>`).join('')}</select></label>
      <label class="fl5"><span>组织区域</span><select data-vf="city"><option value="">省公司（全省）</option>${CITIES.map(c=>`<option value="${c.i}" ${String(VS.F.city)===String(c.i)?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="fl5"><span>事件关联调阅</span><select id="vev"><option value="">选择告警事件…</option>${EVV.map(e=>`<option value="${e.id}">${e.id} · ${esc(e.site.name)} ${esc(e.title)}</option>`).join('')}</select></label>
      <span class="vf-n" id="vfn"></span></div>
    <div class="v3c"><section class="pn vtree"><header><h3>视频资源</h3><div class="ex"><button class="btn xs" id="tcol">全部收起</button></div></header><div class="pb"><div class="tr5" id="tree"></div></div></section>
      <section class="pn vcen"><header><h3>实时视频 <small id="vlay"></small></h3><div class="ex"><div class="kv-ch" id="keyv"></div></div></header><div class="pb"><div class="vgrid" id="vg"></div>
        <div class="vbar"><span class="muted">分屏布局</span>${[[1,'grid1','单画面'],[4,'grid4','四画面'],[9,'grid9','九画面']].map(([n,i,l])=>`<button class="vl" data-l="${n}">${ic(i,15)}${l}</button>`).join('')}<span class="sp"></span><button class="vl" id="tour">${ic('refresh',15)}轮巡</button><button class="vl" id="fav">${ic('star',15)}收藏布局</button><button class="vl" id="clr">${ic('x',15)}全部关闭</button></div></div></section>
      <div class="vright"><section class="pn"><header><h3>摄像机信息</h3><div class="ex" id="cst"></div></header><div class="pb" id="cinfo"></div></section>
        <section class="pn fl1"><header><h3>最近关联事件与信号</h3><div class="ex muted sm">点击调阅事件前后录像</div></header><div class="pb" id="cev"></div></section></div></div></div>`;
  if($('#bk',el))$('#bk',el).onclick=()=>P.from==='gis'?ctx.go('m02/restore=1'):history.back();
  const F=VS.F;const camOk=c=>(!F.q||(c.site.name+c.name+c.code+c.area).includes(F.q))&&(!F.sys||c.sys===F.sys)&&(!F.st||camSt(c)===F.st);
  const sitesF=()=>SITES.filter(s=>F.city===''||s.ci===+F.city);
  function tree(){const ss=sitesF();const by={};let tot=0;ss.forEach(s=>{const cs=camerasOf(s).filter(camOk);if(!cs.length)return;tot+=cs.length;(by[s.ci]=by[s.ci]||{})[s.ki]=(by[s.ci][s.ki]||[]).concat([[s,cs]])});
    const q=!!F.q;let h=`<div class="tn0"><b>云南电网有限责任公司</b><em class="num">${tot}</em></div>`;
    Object.keys(by).forEach(ci=>{const ks=by[ci];const n=Object.values(ks).flat().reduce((t,x)=>t+x[1].length,0);const oc=q||VS.open.has('c'+ci);h+=`<div class="tn1 ${oc?'op':''}" data-n="c${ci}"><i class="tw"></i><span>${esc(CITIES[ci].name)}供电局</span><em class="num">${n}</em></div>`;
      if(oc)Object.keys(ks).forEach(ki=>{const L=ks[ki];const n2=L.reduce((t,x)=>t+x[1].length,0);const ok=q||VS.open.has('k'+ki);h+=`<div class="tn2 ${ok?'op':''}" data-n="k${ki}"><i class="tw"></i><span>${esc(COUNTIES[ki].name)}</span><em class="num">${n2}</em></div>`;
        if(ok)L.forEach(([s,cs])=>{const os=q||VS.open.has('s'+s.id);const offN=cs.filter(c=>camSt(c)!=='on').length;h+=`<div class="tn3 ${os?'op':''}" data-n="s${s.id}"><i class="tw"></i>${ic('site',13)}<span>${esc(s.name)}${canView(s)?'':' 🔒'}</span><em class="num">${cs.length}${offN?`<i class="c-warn"> · ${offN}</i>`:''}</em></div>`;
          if(os)cs.forEach(c=>{const st=camSt(c);const inW=VS.wins.slice(0,VS.layout).includes(c.id);h+=`<div class="tn4 ${inW?'inw':''}" data-cam="${c.id}" draggable="true" title="点击调入当前选中窗口"><i class="cd st-${st}"></i>${ic('cam',13)}<span>${esc(c.name)}</span><em>${c.ptz?'球机':'枪机'}</em></div>`})})})});
    $('#tree',el).innerHTML=tot?h:'<div class="empty sm">无匹配摄像机</div>';$('#vfn',el).innerHTML=`匹配摄像机 <b class="num">${tot}</b> 路`;
    $$('[data-n]',el).forEach(n=>n.onclick=()=>{const k=n.dataset.n;VS.open.has(k)?VS.open.delete(k):VS.open.add(k);tree()});
    $$('[data-cam]',el).forEach(n=>{n.onclick=()=>load(n.dataset.cam);n.ondragstart=e=>e.dataTransfer.setData('text',n.dataset.cam)})}
  function load(id,w){const i=w??VS.sel;VS.wins[i]=id;const nx=VS.wins.slice(0,VS.layout).findIndex((x,j)=>j>i&&!x);if(w==null&&nx>=0)VS.sel=nx;else VS.sel=i;grid();tree()}
  function grid(){stopAll();const n=VS.layout;$('#vlay',el).textContent=`${n===1?'单':n===4?'四':'九'}画面 · ${VS.wins.slice(0,n).filter(Boolean).length}/${n} 路`;$$('[data-l]',el).forEach(b=>b.classList.toggle('on',+b.dataset.l===n));
    const g=$('#vg',el);g.className='vgrid g'+n;g.innerHTML=VS.wins.slice(0,n).map((id,i)=>{const c=camById(id);if(!c)return`<div class="vw empty ${i===VS.sel?'sel':''}" data-w="${i}"><div class="vw-e">${ic('cam',30,1.4)}<span>窗口 ${i+1}</span><em>从左侧资源树点击或拖入摄像机</em></div></div>`;
      const st=camSt(c),ok=canView(c.site);const f=fx(c);
      return`<div class="vw ${i===VS.sel?'sel':''} ${f.hot||f.intrude?'alm':''}" data-w="${i}">${ok&&st==='on'?'<canvas></canvas>':`<div class="vw-x"><b>${ok?(st==='off'?'设备离线':'视频流中断'):'无调阅权限'}</b><span>${esc(c.site.name)} · ${esc(c.name)}</span><em class="num">${c.code}</em><i>${ok?(st==='off'?`最后在线 ${hm(ago(37+hash(c)%120))} · 已通知运维核查`:'正在尝试重连（第 3 次）…'):'请联系管理员申请该场所视频授权'}</i></div>`}
        <div class="osd1"><b>${esc(c.name)}</b><span>${esc(c.site.name)}</span></div><div class="osd2"><i class="cd st-${st}"></i>${STL[st]}${st==='on'?' · <span class="rec">● REC</span>':''}</div><div class="osd3 num">${c.code}</div>
        ${f.hot||f.intrude?`<div class="osd4">${f.hot?'AI 烟火识别告警':'周界入侵告警'}</div>`:''}
        <div class="vctl"><button data-a="pause" title="暂停 / 继续">${ic('pause',14)}</button><button data-a="one" title="${n===1?'恢复多画面':'放大（单画面）'}">${ic(n===1?'grid4':'full',14)}</button><button data-a="close" title="关闭窗口">${ic('x',14)}</button></div></div>`}).join('');
    $$('.vw',g).forEach(w=>{const i=+w.dataset.w;const c=camById(VS.wins[i]);w.onclick=e=>{if(e.target.closest('.vctl'))return;VS.sel=i;$$('.vw',g).forEach(x=>x.classList.toggle('sel',x===w));info()};
      w.ondblclick=()=>one(i);w.ondragover=e=>e.preventDefault();w.ondrop=e=>{e.preventDefault();load(e.dataTransfer.getData('text'),i)};
      const cv=$('canvas',w);if(cv&&c)attachVideo(cv,fx(c));
      $$('[data-a]',w).forEach(b=>b.onclick=ev=>{ev.stopPropagation();const a=b.dataset.a;if(a==='close'){if(cv)detachVideo(cv);VS.wins[i]=null;grid();tree()}else if(a==='one')one(i);else if(a==='pause'&&cv){const p=!w.classList.contains('pz');w.classList.toggle('pz',p);pauseVideo(cv,p);b.innerHTML=ic(p?'play':'pause',14)}})});
    info()}
  function one(i){if(VS.layout===1){VS.layout=VS.prev;VS.wins[0]=VS.wins[0];if(VS.hold!=null){const t=VS.wins[0];VS.wins[0]=VS.wins[VS.hold];VS.wins[VS.hold]=t;VS.sel=VS.hold;VS.hold=null}grid();return}VS.prev=VS.layout;VS.hold=i;const t=VS.wins[0];VS.wins[0]=VS.wins[i];VS.wins[i]=t;VS.layout=1;VS.sel=0;grid()}
  function info(){const c=camById(VS.wins[VS.sel]);if(!c){$('#cinfo',el).innerHTML='<div class="empty sm">选中窗口暂无摄像机</div>';$('#cev',el).innerHTML='';$('#cst',el).innerHTML='';return}
    const st=camSt(c);$('#cst',el).innerHTML=tg(STL[st],STC[st]);
    $('#cinfo',el).innerHTML=`<div class="ci">${[['摄像机名称',esc(c.name)],['设备编码',`<span class="num">${c.code}</span>`],['所属组织',esc(CITIES[c.site.ci].name)+'供电局 · '+esc(COUNTIES[c.site.ki].name)],['所属场所',esc(c.site.name)],['所属区域',esc(c.area)],['所属监控系统',esc(c.sys)],['当前运行状态',`${tg(STL[st],STC[st])} ${st==='on'?'<span class="muted sm">码流 4 Mbps · 25 fps</span>':''}`],['智能分析类型',esc(c.ai)],['关联监测部位',esc({gate:'大门车行出入口',pgate:'人员通道',corridor:'主控楼走廊',control:'主控室',switch:'高压/配电室',trans:'主变区',fence:'周界围栏防区',pump:'消防泵房',cable:'电缆夹层',essout:'储能舱区',essin:'储能舱内部电池簇',ware:'库房货架区',roof:'屋顶设备区'}[c.kind]||c.area)]].map(([k,v])=>`<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
    const evs=[...CASES.filter(e=>e.site===c.site).map(e=>({t:e.t0,k:e.type,lv:e.lv,cat:e.cat,dev:e.obj,st:e.stage,e})),...SIGNALS.filter(x=>x.site===c.site).slice(0,4).map(x=>({t:x.time,k:x.sys+' · '+x.kind,lv:/火警|烟火|温度高/.test(x.kind)?2:3,cat:/周界|门禁|视频/.test(x.sys)?'安防':'消防',dev:x.txt,st:x.st}))];
    if(evs.length<3)evs.push({t:ago(180+hash(c)%300),k:c.kind==='fence'?'周界振动告警':'视频遮挡检测',lv:4,cat:'安防',dev:c.name,st:'已恢复'},{t:ago(1500),k:'设备离线',lv:4,cat:'运维',dev:c.name,st:'已恢复',norec:true});
    evs.sort((a,b)=>b.t-a.t);$('#cev',el).innerHTML=evs.slice(0,8).map((x,i)=>`<div class="cev" data-ev="${i}"><div class="cev-h">${tg(LV[x.lv],LVT[x.lv])}<b>${esc(x.k)}</b><span class="num">${mdhm(x.t)}</span></div><div class="cev-b"><span>${esc(c.site.name)} · ${esc(x.dev)}</span>${tg(x.st,STAGE_T[x.st]||(x.st==='已恢复'?'good':'info'))}</div><div class="cev-r">${x.norec?'<em class="muted">该时段无录像</em>':`<button class="btn xs" data-rec="${i}">${ic('play',12)}事件前后录像</button>`}${x.e?`<button class="btn xs" data-case="${x.e.id}">事件详情</button>`:''}</div></div>`).join('');
    $$('[data-rec]',el).forEach(b=>b.onclick=ev=>{ev.stopPropagation();rec(evs[+b.dataset.rec],c)});$$('[data-ev]',el).forEach(d=>d.onclick=()=>{const x=evs[+d.dataset.ev];if(!x.norec)rec(x,c)});$$('[data-case]',el).forEach(b=>b.onclick=ev=>{ev.stopPropagation();ctx.go('case/'+b.dataset.case)})}
  /** 事件前后录像：事件时间自动匹配关联摄像机；-2 分钟 ~ +3 分钟 */
  function rec(x,c0){const cs=[c0,...(x.e?evCams(x.e):camerasOf(c0.site)).filter(c=>c.id!==c0.id)].slice(0,4);let ci=0,pos=0,play=true,raf=0;const span=300,pre=120;
    const m=openModal({title:`事件前后录像 · ${esc(x.k)}`,body:`<div class="rp"><div class="rp-h">${tg(LV[x.lv],LVT[x.lv])}<b>${esc(c0.site.name)} · ${esc(x.dev)}</b><span class="muted">事件时间 <b class="num">${mdhm(x.t)}:${String(x.t.getSeconds()).padStart(2,'0')}</b> · 录像来源：视频平台存储（保留 30 天）</span></div>
      <div class="rp-c">${cs.map((c,i)=>`<button class="${i?'':'on'}" data-rc="${i}">${esc(c.name)}${camSt(c)==='off'?' · 无录像':''}</button>`).join('')}</div><div class="rp-v"><canvas></canvas><div class="rp-na" hidden></div><div class="osd1"><b id="rpn"></b><span>回放</span></div><div class="rp-t num" id="rpt"></div></div>
      <div class="rp-bar"><button class="btn sm" id="rpp">${ic('pause',14)}</button><div class="rp-tl" id="tl"><div class="rp-fill"></div><i class="rp-ev" style="left:${pre/span*100}%"><em>事件发生</em></i><b class="rp-k"></b></div><span class="num muted" id="rpo"></span></div>
      <div class="muted sm" style="margin-top:6px">时间轴范围：事件前 2 分钟至事件后 3 分钟；可拖动进度定位。无录像时明确提示，不以其他画面替代。</div></div>`,foot:'<button class="btn" data-close>关闭</button>'});
    m.classList.add('mrec');const cv=$('canvas',m),na=$('.rp-na',m),tl=$('#tl',m);
    const set=()=>{const c=cs[ci];$('#rpn',m).textContent=c.name;const has=camSt(c)!=='off'&&canView(c.site);na.hidden=has;cv.style.visibility=has?'visible':'hidden';if(!has)na.innerHTML=`<b>该时段无录像</b><span>${esc(c.name)} 在事件时段处于离线状态，视频平台未存储该时段录像</span>`;
      const k=pos/span;$('.rp-fill',m).style.width=k*100+'%';$('.rp-k',m).style.left=k*100+'%';const at=new Date(x.t.getTime()+(pos-pre)*1000);const d=pos-pre;$('#rpt',m).textContent=`${at.getFullYear()}-${String(at.getMonth()+1).padStart(2,'0')}-${String(at.getDate()).padStart(2,'0')} ${hms(at)}`;$('#rpo',m).textContent=`${d<0?'事件前':'事件后'} ${String(Math.floor(Math.abs(d)/60)).padStart(2,'0')}:${String(Math.floor(Math.abs(d)%60)).padStart(2,'0')}`;
      if(has){const f=fx(c);drawFrame(cv,{...f,hot:f.hot&&pos>pre-10,intrude:f.intrude&&pos>pre-20},pos)}};
    let last=performance.now();const loop=n=>{if(!m.classList.contains('on')||!cv.isConnected){cancelAnimationFrame(raf);return}raf=requestAnimationFrame(loop);if(play&&n-last>90){pos=Math.min(span,pos+(n-last)/1000);last=n;if(pos>=span)play=false;set()}else if(!play)last=n};
    pos=pre-15;set();raf=requestAnimationFrame(loop);
    $('#rpp',m).onclick=()=>{play=!play;if(pos>=span){pos=0}$('#rpp',m).innerHTML=ic(play?'pause':'play',14)};
    const seek=e=>{const r=tl.getBoundingClientRect();pos=Math.max(0,Math.min(span,(e.clientX-r.left)/r.width*span));set()};tl.onmousedown=e=>{seek(e);const mv=ev=>seek(ev),up=()=>{removeEventListener('mousemove',mv);removeEventListener('mouseup',up)};addEventListener('mousemove',mv);addEventListener('mouseup',up)};
    $$('[data-rc]',m).forEach(b=>b.onclick=()=>{ci=+b.dataset.rc;$$('[data-rc]',m).forEach(x=>x.classList.toggle('on',x===b));set()})}
  function keyv(){$('#keyv',el).innerHTML=`<span class="muted sm">重点视频</span>`+[[E_ESS,'储能热失控'],[E_PERIM,'周界入侵'],[E_WH,'库房电气火灾']].map(([e,l])=>`<button class="chip5 ${e.lv<=1?'crit':''}" data-kv="${e.id}">${esc(l)}</button>`).join('');
    $$('[data-kv]',el).forEach(b=>b.onclick=()=>{const e=CASES.find(x=>x.id===b.dataset.kv);evCams(e).forEach((c,i)=>VS.wins[i]=c.id);if(VS.layout===1)VS.layout=4;VS.sel=0;VS.open.add('c'+e.site.ci);VS.open.add('k'+e.site.ki);VS.open.add('s'+e.site.id);grid();tree();toast(`已调入「${e.site.name} ${e.title}」关联的 ${evCams(e).length} 路画面`)})}
  $('#vq',el).oninput=e=>{F.q=e.target.value.trim();tree()};$$('[data-vf]',el).forEach(s=>s.onchange=()=>{F[s.dataset.vf]=s.value;tree()});
  $('#vev',el).onchange=e=>{const ev=CASES.find(x=>x.id===e.target.value);if(!ev)return;evCams(ev).forEach((c,i)=>VS.wins[i]=c.id);if(VS.layout===1)VS.layout=4;VS.sel=0;grid();tree();const c=camById(VS.wins[0]);rec({t:ev.t0,k:ev.type,lv:ev.lv,dev:ev.obj,st:ev.stage,e:ev},c);e.target.value=''};
  $$('[data-l]',el).forEach(b=>b.onclick=()=>{VS.layout=+b.dataset.l;VS.hold=null;if(VS.sel>=VS.layout)VS.sel=0;grid();tree()});
  $('#tcol',el).onclick=()=>{VS.open.clear();tree()};$('#fav',el).onclick=()=>toast('已收藏当前分屏布局与画面组合，可在“收藏”中快速恢复');$('#clr',el).onclick=()=>{VS.wins=Array(9).fill(null);VS.sel=0;grid();tree()};
  let tt=null;$('#tour',el).onclick=()=>{VS.tour=!VS.tour;$('#tour',el).classList.toggle('on',VS.tour);clearInterval(tt);if(VS.tour){toast('已开启轮巡：每 10 秒切换下一组场所画面');let k=0;const ss=SITES.filter(s=>canView(s)).slice(0,30);tt=setInterval(()=>{if(!el.isConnected){clearInterval(tt);return}const s=ss[k++%ss.length];camerasOf(s).slice(0,VS.layout).forEach((c,i)=>VS.wins[i]=c.id);grid()},10000)}};ctx.onLeave(()=>{clearInterval(tt);stopAll()});
  keyv();tree();grid();refresher(el,ctx,()=>{},15)}
export default{page};

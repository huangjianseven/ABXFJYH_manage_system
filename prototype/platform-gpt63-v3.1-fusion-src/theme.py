# 由深色构建产物生成浅色版本：CSS 变量覆盖 + 深色硬编码色映射 + 少量浅色专用规则
import re,sys
src=open('dist/index.html',encoding='utf-8').read()
dark=src.replace('/*LIGHT*/','')
open('dist/dark.html','w',encoding='utf-8').write(dark)
VARS={'--bg':'#eef2f7','--bg2':'#f7f9fc','--panel':'#ffffff','--panel2':'#f4f7fb','--hover':'#eaf1fc','--line':'#e2e8f0','--line2':'#ccd6e4',
 '--text':'#18243a','--text2':'#4a5a73','--text3':'#7f8ca1','--primary':'#1f6feb','--primary2':'#1c66c9','--cyan':'#0a83c0',
 '--good':'#12924a','--warn':'#c98a00','--serious':'#d9622b','--crit':'#d93a3f','--neutral':'#7d8aa3','--off':'#b9c3d1'}
HEX={'#06101e':'#eef2f7','#0a1729':'#f7f9fc','#0d1c32':'#ffffff','#11243f':'#f4f7fb','#15304f':'#eaf1fc','#1b3253':'#e2e8f0','#284a78':'#ccd6e4',
 '#e8f0fb':'#18243a','#a7b8d2':'#4a5a73','#7084a3':'#7f8ca1','#0a172a':'#f5f8fc','#123156':'#e4eefc','#12284a':'#ffffff','#0e2447':'#ffffff','#0a1a33':'#f8fafd',
 '#1a3050':'#e6ecf4','#0f2340':'#f1f5fa','#0b1a2f':'#f6f8fb','#1f3a62':'#e1e8f2','#22406b':'#c3cfdf','#1d3558':'#ccd6e4','#2d5fa3':'#a9c2e6',
 '#ff8f92':'#c62f35','#fcc95c':'#a26c00','#5fd88a':'#11803f','#8cc2ff':'#1c66c9','#bfe3ff':'#1c66c9','#9fd8ff':'#1c66c9','#7fe0ff':'#0a7fb8','#f8ac85':'#c0531f','#4fe0c0':'#0a8a72','#b8c3d6':'#5d6b80',
 '#5c7090':'#8a97ab','#4a5670':'#b9c3d1','#ffd36b':'#a26c00','#36c5ff':'#0a9bd6','#8cc4ff':'#6aa6ec','#cfe3ff':'#18243a','#123764':'#dbe7f6','#10325c':'#d4e2f4','#143d6e':'#e1ebf8','#0f305a':'#d0dff2','#133a68':'#dde8f7','#113561':'#d6e4f5','#153f71':'#e4edf9','#10335d':'#d3e1f3','#12386a':'#dae6f6','#0f2f58':'#cfdef2','#143c6c':'#e0eaf8','#113660':'#d7e4f5','#133965':'#dce7f6','#10325b':'#d2e0f3','#153e6f':'#e2ecf8','#113460':'#d5e3f4','#0b1c33':'#eef2f8','#1d4f8a':'#b9d0ee','#2b5a94':'#a9c0df','#5cbcff':'#4a8fd8','#1a3a66':'#d5e0ee','#0f2546':'#eaf1fa','#081427':'#f7f9fd','#dbe9fa':'#1a2538','#bcd6f2':'#2a3a55'}
s=dark
for k,v in VARS.items(): s=re.sub(r'(:root\{[^}]*?)'+re.escape(k)+r':[^;]+;',lambda m:m.group(1)+k+':'+v+';',s,count=1)
for k,v in HEX.items(): s=re.sub(re.escape(k)+r'(?![0-9a-fA-F])',v,s,flags=re.I)
s=re.sub(r'rgba\(255,\s*255,\s*255,\s*\.0(\d)\)',r'rgba(20,40,80,.0\1)',s)
s=re.sub(r'rgba\(5,13,28,\.\d+\)','rgba(255,255,255,.94)',s)
for k,v in {'#0c1c33':'#ffffff','#132a48':'#eef4fc','#0b1830':'#ffffff','#2a3b55':'#d5deea','#3a475a':'#b9c3d1','#4b5a70':'#9aa8bb','#0f1b2c':'#f4f7fb','#26364c':'#e9eef5','#1a273a':'#dde5ef','#33475f':'#b9c6d6','#4a5d78':'#9fb0c6','#1b2a3f':'#ffffff','#132033':'#f3f6fa','#2b4466':'#c7d3e2','#16271d':'#e5efe6','#0b1a12':'#eef4ef','#14304f':'#d8e2ee','#5f6f82':'#c3ccd7','#768699':'#d5dce5','#8796aa':'#a9b5c4','#2f5a34':'#a7c9a9','#3c4a3f':'#c9d2cb','#0e3a5c':'#e0f0fb','#13253d':'#e8eef6','#596273':'#c5ccd6','#4a1f24':'#fde2e2','#2a1a20':'#fbe9e9','#3a4d66':'#cfd8e4','#8a2a2a':'#f4a3a3','#9fb3cc':'#7f93ad','#081426':'#0b1426'}.items():s=re.sub(re.escape(k)+r'(?![0-9a-fA-F])',v,s,flags=re.I)
s=s.replace('rgba(8,22,48,.7)','rgba(255,255,255,.95)').replace('rgba(8,22,48,.75)','rgba(255,255,255,.92)').replace('rgba(5,13,28,.8)','rgba(255,255,255,.92)')
LIGHT='''
#toast{background:#ffffff!important;color:#1a2538;border-color:#2f7de1;box-shadow:0 8px 24px rgba(20,40,80,.18)}

.tnav .tn{background:#fff;border-color:#bcd3ef;color:#2a4a72}.tnav .tn:hover{border-color:#2f7de1;color:#174ea6;box-shadow:none;background:#f2f7fe}
.tnav .tn.on{background:linear-gradient(180deg,#2a72e0,#174fa8);border-color:#2a72e0;color:#fff}
.mk-loc{color:#0b6fa4;background:#eaf6fc;border-color:#b5dcf0}.mk-site{color:#3e526b;background:#f3f6fa;border-color:#d5deea}
.wst.c-pur b{color:#6d55c7}

/* ===== 浅色主题专用 ===== */
body{color-scheme:light}
.menu a:hover,.ibtn:hover,.side a:hover,.tabs button:hover,.tabs button.on,.steps .s.cur,.x:hover,.sc-it>button:hover,.back-cockpit:hover{color:var(--text)}
.side a.on{background:rgba(31,111,235,.12);color:#174ea6;box-shadow:none}.sc-it.cur{background:#eef3fa;box-shadow:inset 0 0 0 1px #e3eaf4}
.side a.on .code{color:#174ea6}.tree .n.on,.chip.on{color:var(--text)}
.top{box-shadow:0 1px 0 var(--line),0 4px 14px rgba(20,40,80,.06)}.top::after{opacity:.0}
.brand b{color:#14223a}.back-cockpit{color:#1c66c9;border-color:#a9c2e6;background:#f2f7ff}
.card,.kpi{box-shadow:0 1px 2px rgba(20,40,80,.05)}.kpi{background:linear-gradient(160deg,#ffffff,#f6f9fd)}
.kpi::after{display:none}
.gres,.drawer,.modal{box-shadow:0 16px 40px rgba(20,40,80,.18)}.escbar,.popc{box-shadow:0 -4px 18px rgba(20,40,80,.12)}
::-webkit-scrollbar-thumb{background:#c3cfdf}
.emg-pill{background:#fff0f0;border-color:#f2a7aa}.esch{background:linear-gradient(90deg,#fff0f0,#fff 60%);border-color:#f2b4b6}
.pin-e{background:linear-gradient(90deg,#fff0f0,#fff8f8)}.pin-t{border-color:#f0d39a}
.side{background:#fbfcfe}.navsw{background:#fff}
.mask{background:rgba(20,32,52,.35)}
.ph-img{color:#fff}

.k6{box-shadow:0 1px 2px rgba(20,40,80,.05)}.tn.on::after{background:#1c66c9}.crumbbar{background:#fff}
.fn{box-shadow:0 2px 6px rgba(20,40,80,.12)}.fc{background-color:#f4f7fb;background-image:radial-gradient(circle,rgba(80,100,140,.25) 1px,transparent 1px)}
.gside{box-shadow:0 4px 14px rgba(20,40,80,.12)}.gp{box-shadow:0 10px 30px rgba(20,40,80,.18)}
.hmc.m-0{background:#8a97ab}.md.m-w{background:#8a97ab}
'''
s=s.replace('</style>',LIGHT+'</style>',1)
open('dist/light.html','w',encoding='utf-8').write(s)
print('ok',len(dark),len(s))

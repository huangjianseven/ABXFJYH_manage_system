import glob,re,os
B=open('./base.html',encoding='utf-8').read()
css=''.join(open(f,encoding='utf-8').read()+'\n' for f in sorted(glob.glob('./ext/*.css')))
js=''.join('\n/* ===== '+os.path.basename(f)+' ===== */\n'+open(f,encoding='utf-8').read() for f in sorted(glob.glob('./ext/*.js')))
B=B.replace('（四班两倒 / 四班三倒）','（四班三倒 / 三班二倒 / 四班二倒）').replace('四班两倒','四班二倒')
B=B.replace('<title>安消集约平台</title>','<title>安消集约化管理平台</title>',1)
i=B.index('</head>');B=B[:i]+'<style>\n/* ===== 安消集约化管理平台 · 扩展样式 ===== */\n'+css+'</style>\n'+B[i:]
i=B.rindex('</body>');B=B[:i]+'<script>\n"use strict";\n'+js+'\n</script>\n'+B[i:]
open('./dist/index.html','w',encoding='utf-8').write(B)
print(len(B))

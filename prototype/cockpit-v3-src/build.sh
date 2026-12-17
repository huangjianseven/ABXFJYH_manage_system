#!/bin/sh
# 构建：npm i && sh build.sh  → dist/index.html（单文件，内联 three.js）
cd "$(dirname "$0")" && npx esbuild src/main.js --bundle --minify --format=iife --loader:.json=json --outfile=dist/bundle.js --log-level=warning && \
python3 -c "
t=open('template.html',encoding='utf-8').read();b=open('dist/bundle.js',encoding='utf-8').read().replace('</script','<\\\\/script')
open('dist/index.html','w',encoding='utf-8').write(t.replace('/*BUNDLE*/',b))" && ls -la dist

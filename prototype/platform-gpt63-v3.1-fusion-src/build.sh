#!/bin/sh
cd "$(dirname "$0")" && npx esbuild src/app.js --bundle --minify --format=iife --loader:.json=json --loader:.html=base64 --outfile=dist/bundle.js --log-level=warning && \
python3 -c "
t=open('template.html',encoding='utf-8').read();b=open('dist/bundle.js',encoding='utf-8').read().replace('</script','<\\\\/script')
open('dist/index.html','w',encoding='utf-8').write(t.replace('/*BUNDLE*/',b))" && ls -la dist/index.html

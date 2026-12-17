import pc from 'polygon-clipping';
import fs from 'fs';
// 边界数据来自 npm 包 echarts-china-cities-js（npm i -D echarts-china-cities-js@0.1.4）
const DIR='node_modules/echarts-china-cities-js/geojson/shape-with-internal-borders/';
const PREF={bao3_shan1:'保山市',chu3_xiong2_yi2_zu2_zi4_zhi4_zhou1:'楚雄州',da4_li3_bai2_zu2_zi4_zhi4_zhou1:'大理州',de2_hong2_dai3_zu2_jing3_po3_zu2_zi4_zhi4_zhou1:'德宏州',
 di2_qing4_cang2_zu2_zi4_zhi4_zhou1:'迪庆州',hong2_he2_ha1_ni2_zu2_yi2_zu2_zi4_zhi4_zhou1:'红河州',kun1_ming2:'昆明市',li4_jiang1:'丽江市',lin2_cang1:'临沧市',
 nu4_jiang1_li4_su4_zu2_zi4_zhi4_zhou1:'怒江州',pu3_er3:'普洱市',qu1_jing4:'曲靖市',wen2_shan1_zhuang4_zu2_miao2_zu2_zi4_zhi4_zhou1:'文山州',
 xi1_shuang1_ban3_na4_dai3_zu2_zi4_zhi4_zhou1:'西双版纳州',yu4_xi1:'玉溪市',zhao1_tong1:'昭通市'};
const LON0=101.6,LAT0=25.0,K=6.6,CL=Math.cos(LAT0*Math.PI/180);
const P=([lo,la])=>[+((lo-LON0)*K*CL).toFixed(2),+(-(la-LAT0)*K).toFixed(2)];
// Douglas-Peucker
function dp(pts,eps){if(pts.length<4)return pts;const keep=new Uint8Array(pts.length);keep[0]=keep[pts.length-1]=1;const st=[[0,pts.length-1]];
 while(st.length){const[a,b]=st.pop();let md=0,mi=-1;const[x1,y1]=pts[a],[x2,y2]=pts[b];const L=Math.hypot(x2-x1,y2-y1)||1e-9;
  for(let i=a+1;i<b;i++){const d=Math.abs((y2-y1)*pts[i][0]-(x2-x1)*pts[i][1]+x2*y1-y2*x1)/L;if(d>md){md=d;mi=i}}
  if(md>eps){keep[mi]=1;st.push([a,mi],[mi,b])}}return pts.filter((_,i)=>keep[i])}
const dpR=(r,e)=>{const m=Math.floor(r.length/2);return dp(r.slice(0,m+1),e).concat(dp(r.slice(m),e).slice(1))};
const area=r=>{let s=0;for(let i=0;i<r.length-1;i++)s+=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1];return Math.abs(s/2)};
const cities=[],counties=[],allPolys=[];
Object.entries(PREF).forEach(([f,name],ci)=>{const d=JSON.parse(fs.readFileSync(DIR+'yun2_nan2_'+f+'.geojson'));const cp=[];
 d.features.forEach(ft=>{const g=ft.geometry;const mp=g.type==='Polygon'?[g.coordinates]:g.coordinates;
  const proj=mp.map(poly=>poly.map(r=>r.map(P)));cp.push(...proj);
  const all=proj.map(poly=>dpR(poly[0],.035)).filter(r=>r.length>3);const big=all.reduce((a,b)=>area(b)>area(a)?b:a);const outers=all.filter(r=>r===big||area(r)>.004);
  counties.push({name:ft.properties.name,city:ci,seed:P(ft.properties.cp),polys:outers,poly:outers.reduce((a,b)=>area(b)>area(a)?b:a)})});
 const u=pc.union(...cp.map(p=>[p[0]]));const rings=u.map(p=>dpR(p[0],.035)).filter(r=>area(r)>.02);
 cities.push({name,polys:rings,poly:rings.reduce((a,b)=>area(b)>area(a)?b:a)});allPolys.push(...u.map(p=>[p[0]]))});
// 州市标签点：取最大环内的面积质心
function centroid(r){let a=0,x=0,y=0;for(let i=0;i<r.length-1;i++){const c=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1];a+=c;x+=(r[i][0]+r[i+1][0])*c;y+=(r[i][1]+r[i+1][1])*c}return[+(x/(3*a)).toFixed(2),+(y/(3*a)).toFixed(2)]}
cities.forEach(c=>c.seed=centroid(c.poly));
const prov=pc.union(...allPolys);const outline=dpR(prov.reduce((a,b)=>area(b[0])>area(a[0])?b:a)[0],.03);
const xs=outline.map(p=>p[0]),ys=outline.map(p=>p[1]);
console.log('cities',cities.length,'counties',counties.length,'outline pts',outline.length,'bbox',Math.min(...xs).toFixed(1),Math.max(...xs).toFixed(1),Math.min(...ys).toFixed(1),Math.max(...ys).toFixed(1),
 'county pts',counties.reduce((t,c)=>t+c.polys.reduce((s,r)=>s+r.length,0),0),'city pts',cities.reduce((t,c)=>t+c.polys.reduce((s,r)=>s+r.length,0),0),'prov pieces',prov.length);
fs.writeFileSync('src/geo.json',JSON.stringify({outline,cities,counties}));

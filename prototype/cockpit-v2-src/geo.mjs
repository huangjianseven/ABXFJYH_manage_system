import { Delaunay } from 'd3-delaunay';
import pc from 'polygon-clipping';
import fs from 'fs';
let s=7;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
const outline=[];for(let i=0;i<220;i++){const a=i/220*Math.PI*2;
 const r=1-.07*Math.sin(3*a+.5)-.05*Math.sin(5*a+1.3)-.035*Math.sin(8*a+2.1)+.012*Math.sin(19*a)+.006*Math.sin(37*a+1);
 outline.push([45.5*r*Math.cos(a),27.2*r*Math.sin(a)])}
outline.push(outline[0]);
const noise=(x,y)=>Math.sin(x*.9+y*1.3)*.6+Math.sin(x*2.3-y*1.7)*.3+Math.sin(x*5.1+y*4.3)*.15;
function wiggle(ring,amp,step){const out=[];
 for(let i=0;i<ring.length-1;i++){let a=ring[i],b=ring[i+1];const rev=(a[0]>b[0])||(a[0]===b[0]&&a[1]>b[1]);
  const A=rev?b:a,B=rev?a:b;const L=Math.hypot(B[0]-A[0],B[1]-A[1]);const n=Math.max(1,Math.ceil(L/step));
  const nx=-(B[1]-A[1])/L,ny=(B[0]-A[0])/L;const pts=[];
  for(let k=1;k<n;k++){const t=k/n;const px=A[0]+(B[0]-A[0])*t,py=A[1]+(B[1]-A[1])*t;const o=amp*noise(px,py)*Math.sin(Math.PI*t);pts.push([px+nx*o,py+ny*o])}
  if(rev)pts.reverse();out.push(a,...pts)}
 out.push(out[0]);return out}
const largest=mp=>mp.reduce((b,p)=>area(p[0])>area(b[0])?p:b)[0];
function area(r){let s=0;for(let i=0;i<r.length-1;i++)s+=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1];return Math.abs(s/2)}
function inPoly(p,r){let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[x,y]=r[j];if((b>p[1])!==(y>p[1])&&p[0]<(x-a)*(p[1]-b)/(y-b)+a)c=!c}return c}
const CITIES=[['中州市',[0.5,0]],['北岭市',[-4.5,-18]],['临海市',[22,-18]],['东川市',[28,-3]],['江口市',[30,14.5]],['南湖市',[10,17]],['云岭市',[-17,15.5]],['西坪市',[-30,-3.5]]];
const del=Delaunay.from(CITIES.map(c=>c[1]));const vor=del.voronoi([-70,-50,70,50]);
const COUNTY_N={中州市:['中州城区','东岗县','西岭县'],北岭市:['北岭城区','白云县','石门县'],临海市:['临海城区','望海县','金沙县'],东川市:['东川城区','青川县','松溪县'],
 江口市:['江口城区','清河县','凤鸣县'],南湖市:['南湖城区','湖滨县','龙泉县'],云岭市:['云岭城区','桂园县','长岭县'],西坪市:['西坪城区','柳营县','红旗县']};
const cities=[],counties=[];
CITIES.forEach(([name,seed],i)=>{const cell=wiggle(vor.cellPolygon(i),1.6,1.1);const poly=largest(pc.intersection([cell],[outline]));
 cities.push({name,seed,poly});
 const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]);const bb=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
 const sub=[];while(sub.length<3){const p=[bb[0]+rnd()*(bb[2]-bb[0]),bb[1]+rnd()*(bb[3]-bb[1])];if(inPoly(p,poly)&&sub.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>6))sub.push(p)}
 const v2=Delaunay.from(sub).voronoi([bb[0]-5,bb[1]-5,bb[2]+5,bb[3]+5]);
 sub.forEach((p,k)=>{const c=wiggle(v2.cellPolygon(k),.7,.8);const r=pc.intersection([c],[poly]);if(!r.length)return;
  counties.push({name:COUNTY_N[name][k],city:i,seed:p,poly:largest(r)})})});
const r2=a=>a.map(p=>[+p[0].toFixed(2),+p[1].toFixed(2)]);
fs.writeFileSync('src/geo.json',JSON.stringify({outline:r2(outline),cities:cities.map(c=>({...c,poly:r2(c.poly)})),counties:counties.map(c=>({...c,seed:r2([c.seed])[0],poly:r2(c.poly)}))}));
console.log(cities.length,counties.length,cities.map(c=>c.poly.length).join(','));

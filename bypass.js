// 国道8号の本線と側道。地図の接続点は残し、接続点の前後だけ走行帯を広げる。
const norm=Math.hypot;
// 開発店西側。d は北端から南へ、t は西の駐車場へ進む距離。
const length=Math.hypot(3.5,51.4),ux=3.5/length,uz=51.4/length;
export const west=(d,t=0)=>[1701.9+d*ux-t*uz,-2639.8+d*uz+t*ux];
export function parkingCars(park){
 const result=park.filter(([x,z])=>{
  const a=x-1701.9,b=z+2639.8,d=a*ux+b*uz,t=b*ux-a*uz;
  return d< -3||d>63||t<0||t>89
 });
 for(let row=0;row<6;row++)for(let i=0;i<25;i++){
  if((row*97+i*31+i*row*7)%19<7)continue;
  const [x,z]=west(4.5+row*9.72,19.5+i*2.65);
  result.push([x,z,Math.atan2(uz,ux)+(row%2?Math.PI:0)])
 }
 return result
}
function driveway(roads,nodes){
 const join=(r,X)=>{
  if(!r)return;
  for(let i=1;i<r.i.length;i++){
   const [x,z]=nodes[r.i[i-1]],[X1,Z1]=nodes[r.i[i]];
   if((X-x)*(X-X1)>0||x===X1)continue;
   const n=nodes.push([X,z+(Z1-z)*(X-x)/(X1-x)])-1;
   r.i.splice(i,0,n);return n
  }
 };
 const north=roads.find(r=>r.i.some(n=>nodes[n][0]===1740.2&&nodes[n][1]===-2647.6));
 const south=roads.find(r=>r.n==='国道416号'&&r.i.some(n=>nodes[n][0]===1621&&nodes[n][1]===-2566));
 if(!north||!south)return;
 const a=join(north,west(-9,12)[0]),b=join(south,west(66,12)[0]);
 if(a!=null&&b!=null)roads.push({c:7,o:0,w:7.2,l:2,b:0,n:'',lot:true,i:[a,...[2,26,51].map(d=>nodes.push(west(d,12))-1),b]})
}
export function prepare(roads,nodes){
 driveway(roads,nodes);
 const main=new Map();
 for(const r of roads)if(r.n==='国道8号'&&r.o){
   r.eight=true;r.merges=[];
   r.i.forEach((n,j)=>{if(!r.b)main.set(n,[r,j])});
   if(r.b&&nodes[r.i[0]][1]<-1000){
     r.fly=true;
     const ids=[r.i[0]];
     for(let i=1;i<r.i.length;i++){
       const a=nodes[r.i[i-1]],b=nodes[r.i[i]],n=Math.ceil(norm(a[0]-b[0],a[1]-b[1])/8);
       for(let j=1;j<n;j++)ids.push(nodes.push(a.map((v,k)=>v+(b[k]-v)*j/n))-1);
       ids.push(r.i[i]);
     }
     r.i=ids;
   }
 }
 for(const r of roads)if(!r.n&&r.c===0&&r.o){
  r.ramp=true;
  for(const end of [0,1]){
   const n=r.i.at(end?-1:0),join=main.get(n);if(!join)continue;
   const [m,j]=join;if(m.l<2)continue;
   const a=nodes[m.i[Math.max(0,j-1)]],b=nodes[m.i[Math.min(j+1,m.i.length-1)]],l=norm(b[0]-a[0],b[1]-a[1]);
   const u=(b[0]-a[0])/l,v=(b[1]-a[1])/l,t=nodes[n],d=end?-1:1;
   const ids=end?r.i.slice().reverse():r.i.slice(),src=ids.map(i=>nodes[i]);
   // 合流直前は本線と平行に近づけ、短い折れ曲がりをなくす。
   const p=[n];let length=0;
   for(let i=1;i<src.length;i++){
    const A=src[i-1],B=src[i],len=norm(B[0]-A[0],B[1]-A[1]),cnt=length<110?Math.ceil(len/6):1;
    for(let k=1;k<=cnt;k++){
     const x=A[0]+(B[0]-A[0])*k/cnt,z=A[1]+(B[1]-A[1])*k/cnt;
     const s=((x-t[0])*u+(z-t[1])*v)*d,orig=(x-t[0])*v-(z-t[1])*u;
     if(s>0&&s<110&&length<110&&i<src.length-1){
      const f=Math.min(1,s/50),g=Math.max(0,(s-54)/56),offset=(1-g*g*(3-2*g))*(1.85+3.55*f*f*(3-2*f))+g*g*(3-2*g)*orig;
      const pos=[x+v*(offset-orig),z-u*(offset-orig)];
      if(k===cnt){nodes[ids[i]]=pos;p.push(ids[i])}else p.push(nodes.push(pos)-1)
     }else if(k===cnt)p.push(ids[i]);
    }
    length+=len
   }
   r.i=end?p.reverse():p;r.join={end,n};m.merges.push({n,d});break
  }
 }
}
export function grade(r,H){
 const L=r.L.at(-1),a=r.p[0],b=r.p.at(-1);
 return s=>{const t=Math.min(1,Math.max(0,s/L)),q=Math.min(1,Math.min(t,1-t)*2.7);
  return r.y0+(r.y1-r.y0)*t+6.55*q*q*(3-2*q)
 }
}
// 白線は本線と側道で二重に描かず、走行帯の広がりに沿って破線へ移す。
export function markings(r,start,end,gl,gb,H,near,rg,blocked){
 const white=[.92,.93,.89],steel=[.55,.56,.54],dark=[.19,.19,.18];
 const merges=(r.merges||[]).map(({n,d})=>[r.L[r.i.indexOf(n)],d]);
 const len=r.L.at(-1);
 for(let i=start;i<=end;i++){
  const [x,z]=r.p[i-1],l=r.L[i]-r.L[i-1];if(!l)continue;
  const u=(r.p[i][0]-x)/l,v=(r.p[i][1]-z)/l;
  for(let t=0;t<l;t+=2){
   const e=Math.min(t+2,l),mid=(t+e)/2,s=r.L[i-1]+mid,X=x+u*mid,Z=z+v*mid;
   const Y=(a,o)=>r.yf?r.yf(r.L[i-1]+a):H(x+u*a+v*o,z+v*a-u*o);
   const V=(g,a,o,h,c)=>g.v(x+u*a+v*o,Y(a,o)+h,z+v*a-u*o,0,1,0,0,0,c);
   const line=(o,w,c=white)=>gl.q(V(gl,t,o-w,.074,c),V(gl,t,o+w,.074,c),V(gl,e,o+w,.074,c),V(gl,e,o-w,.074,c));
   if(!r.fly&&blocked(X,Z,u,v,r))continue;
   const h=r.w/2-.27;
   if(r.ramp){
    const d=r.join?(r.join.end?len-s:s):999;
    if(d>49)line(-h,.072);
    if(d>6)line(h,.085);
    continue;
   }
   const join=merges.some(([p,d])=>(s-p)*d>=-1&&(s-p)*d<51);
   if(!join||s%4<2)line(h,join?.14:.082);
   line(-h,.088);
   if(r.l>1&&s%10<5)line(0,.075);
   if(!r.b&&r.l>1){
    const o=-r.w/2-.29,px=X+v*o,pz=Z-u*o;
    if(rg.at(px,pz).some(q=>q.r!==r&&!q.r.eight&&near(q,px,pz)[0]<q.r.w/2+2))continue;
    const rail=(a,b,lo,hi,col)=>{const P=(k,y)=>gb.v(x+u*k+v*o,Y(k,o)+y,z+v*k-u*o,v,0,-u,0,0,col);
      gb.q(P(a,lo),P(b,lo),P(b,hi),P(a,hi))};
    rail(t,e,.03,.23,dark);rail(t,e,.46,.7,steel);
    if(e-t>.16)rail(t,t+.1,.17,.73,dark);
    if(s%12<2)rail(t,Math.min(e,t+.14),.71,.85,[1,.46,.038])
   }
  }
 }
}
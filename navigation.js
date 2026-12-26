import * as T from 'three';
import {router,track} from './directions.js';
import {groups,tours} from './sights.js';
const $=s=>document.getElementById(s),len=Math.hypot;
const meters=m=>m>=1000?(m/1000).toFixed(1)+' km':Math.round(m)+' m';
function ribbon(scene,S){
 const g=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(15000*3),3),c=new T.BufferAttribute(new Float32Array(15000*3),3);
 g.setAttribute('position',p.setUsage(T.DynamicDrawUsage));g.setAttribute('color',c.setUsage(T.DynamicDrawUsage));
 const m=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,opacity:.92,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-8,polygonOffsetFactor:-3,fog:false,toneMapped:false});
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=3;mesh.userData.noReflection=true;scene.add(mesh);
 const navy=[.008,.095,.43],blue=[.006,.56,1.4],white=[1.45,1.55,1.65],gold=[1.3,.65,.02];
 return (route,at,car)=>{
  mesh.visible=!!route;if(!route)return;
  const pts=[];let j=0,d=0;
  const add=(x,z,Y)=>{const y=Y??S.H(x,z),b=pts.at(-1);if(b){const l=len(x-b.x,z-b.z);if(l<.025)return;d+=l}pts.push({x,z,y,d})};
  for(let q of route.segs){
   if(q.s+q.l<at)continue;if(q.s>at+190)break;
   const a=Math.max(0,at-q.s),b=Math.min(q.l,at+190-q.s);
   for(let u=a;u<b;u+=1.6)add(...q.pos(u));add(...q.pos(b));
  }
  // ベベル付きの帯。標高を各点で追い、車体や建物の裏には描かない。
  function vert(a,b,w,t,col,h){
   const f=t/(b.d-a.d),dx=b.x-a.x,dz=b.z-a.z,k=w/(b.d-a.d);
   p.setXYZ(j,a.x+dx*f-dz*k,a.y+(b.y-a.y)*f+h,a.z+dz*f+dx*k);
   c.setXYZ(j++,...col)
  }
  let next=car?4:1.8;
  for(let i=1;i<pts.length&&j<14770;i++){
   const a=pts[i-1],b=pts[i],l=b.d-a.d;
   const quad=(w,h,col)=>{for(const [r,t]of [[-w,0],[w,0],[w,l],[-w,0],[w,l],[-w,l]])vert(a,b,r,t,col,h)};
   quad(car?.39:.21,.129,navy);quad(car?.297:.154,.142,blue);
   while(next<=b.d){
    const t=next-a.d,k=car?1:.58;
    for(const side of [-1,1])for(const [x,y]of [[0,.88],[.81,-.12],[.81,-.94],[0,.88],[.81,-.94],[0,.09]])
      vert(a,b,side*k*x,t+y*k,d-next<6&&route.total-at<180?gold:white,.171);
    next+=car?6:3.2
   }
  }
  if(route.total-at<170&&pts.length){
   const q=pts.at(-1);
   for(let i=0;i<32;i++)for(let [n,r] of [[i,1],[i+1,1],[i+1,.67],[i,1],[i+1,.67],[i,.67]]){
    p.setXYZ(j,q.x+Math.cos(n*Math.PI/16)*r,q.y+.19,q.z+Math.sin(n*Math.PI/16)*r);c.setXYZ(j++,...gold)
   }
  }
  g.setDrawRange(0,j);p.clearUpdateRanges();c.clearUpdateRanges();p.addUpdateRange(0,j*3);c.addUpdateRange(0,j*3);p.needsUpdate=c.needsUpdate=true;
 }
}
export function navigation({S,D,scene,P,C,walks,menu,list,big,say,found,store}){
 const plan=router(S,walks),draw=ribbon(scene,S),courses=tours(D);
 let target=null,route=null,progress=0,car=false,queue=[],size=0,title='',last=0,hold=0,filter=0,leg=0;
 const actor=()=>P.car?C:P;
 function reset(){
  route=null;target=null;progress=0;queue=[];title='';size=0;leg=0;draw(null);
  $('routeOff').hidden=true;$('routeNow').textContent='';$('guide').hidden=true;document.body.classList.remove('guided')
 }
 function make(){
  car=P.car;progress=0;hold=0;route=plan(actor(),target,car);
  if(!route){reset();say('経路が見つかりません','近くの道からもう一度選択してください');return false}
  document.body.classList.add('guided');$('guide').hidden=false;$('routeOff').hidden=false;
  $('routeNow').textContent=(title?title+'　'+leg+'/'+size+'　':'')+'目的地　'+target[0];
  draw(route,0,car);return true
 }
 function go(i,tour=false){
  if(!tour)reset();
  target=Array.isArray(i)?i:D.pl[i];if(!target)return;
  $('msg').classList.remove('on');menu(false);if(make())tick(0,true);
 }
 function arrive(){
  const name=target[0];if(D.pl.includes(target)){found[name]=1;store.set('found',found)}
  if(queue.length){
   const id=queue.shift();leg++;target=D.pl[id];say(name+' に到着','次は '+target[0]);if(make())tick(0,true);
  }else{const t=title;reset();say(t?t+' 走破！':name+' 付近に到着',t?'最後の目的地　'+name:'案内を終了しました')}
 }
 function tick(dt,force=false){
  if(!route)return;
  last+=dt;if(!force&&car===P.car&&last<.095)return;
  const delta=last;last=0;const F=actor();
  if(car!==P.car&&!make())return;
  let hit=track(route,F.x,F.z,Math.max(0,progress-4));
  const threshold=car?10:6;
  if(hit.dist>threshold)hold+=delta;else hold=0;
  if(hold>.7){if(!make())return;hit=track(route,F.x,F.z)}
  progress=hit.d;
  let remain=route.total-progress,dist=len(F.x-target[1],F.z-target[2]);
  if(dist<(car?18:8)||(remain<(car?9:4)&&hit.dist<threshold)){arrive();return}
  const q=hit.q;let angle=Math.atan2(q.u*-1,-q.v)-F.yaw;
  let text='直進',icon='↑';
  if(hit.dist>threshold){
    const [tx,tz]=q.pos(hit.d-q.s);angle=Math.atan2(F.x-tx,F.z-tz)-F.yaw;text='案内線まで '+meters(hit.dist)
  }else if(remain<28){icon='◎';text='目的地付近'}
  else{
    for(const b of route.segs){
     if(b.s<=progress+.5||b.s>progress+240)continue;
     let cross=q.u*b.v-q.v*b.u,dot=q.u*b.u+q.v*b.v;
     if(dot<.68){icon=dot<-.79?'↶':cross>0?'↱':'↰';text=meters(b.s-progress)+' 先 '+(dot<-.79?'折り返し':cross>0?'右折':'左折');break}
    }
  }
  if(Math.cos(angle)<.48||hit.dist>threshold)icon=['↑','↖','←','↙','↓','↘','→','↗'][(Math.round(angle*4/Math.PI)%8+8)%8];
  $('turn').textContent=icon;$('action').textContent=text;$('goal').textContent=(title?leg+'/'+size+'　':'')+target[0]+'　'+meters(remain+hit.dist);
  draw(route,progress,car)
 }
 function paint(g,X,Z,mini=false){
  if(!route)return;
  g.save();g.beginPath();
  for(const q of route.segs){
   if(q.s+q.l<progress)continue;
   for(const t of [Math.max(0,progress-q.s),q.l]){const [x,z]=q.pos(t);g.lineTo(X(x),Z(z))}
  }
  g.lineJoin='round';g.lineCap='round';g.strokeStyle='#073478';g.lineWidth=mini?5:10;g.stroke();g.strokeStyle='#07c5ff';g.lineWidth=mini?2.8:6;g.stroke();
  g.beginPath();g.arc(X(target[1]),Z(target[2]),mini?6:16,0,7);g.fillStyle='#ffb321';g.fill();g.restore()
 }
 $('routeOff').onclick=()=>{reset();list();big()};
 $('categories').innerHTML=groups.concat('未訪問').map((n,i)=>'<button data-filter="'+i+'">'+n+'</button>').join('');
 $('categories').onclick=e=>{if(!e.target.dataset.filter)return;filter=+e.target.dataset.filter;list();big()};
 $('courses').innerHTML=courses.map(([n,l],i)=>'<button data-tour="'+i+'">'+n+'　'+l.length+'か所</button>').join('');
 $('courses').onclick=e=>{if(!e.target.dataset.tour)return;reset();const [name,ids]=courses[+e.target.dataset.tour];title=name;size=ids.length;queue=ids.slice();leg=1;go(queue.shift(),true)};
 function visible(p){return (!filter||(filter===groups.length?!found[p[0]]:p[4]===filter))&&p[0].toLowerCase().includes($('findPlace').value.trim().toLowerCase())}
 $('findPlace').oninput=()=>{list();big()};
 function mark(){for(let b of $('categories').children)b.classList.toggle('on',+b.dataset.filter===filter)}
 return {go,tick,paint,reset,visible,mark,get target(){return target},get route(){return route},get progress(){return progress}}
}
// 運転席。視線を動かしても車体側にメーターを固定する。
import * as T from 'three';
import {box,cyl,merge,paint} from './models.js';
import {cv,tex,mobile} from './tex.js';
const TAU=Math.PI*2,V=T.Vector3;
function cluster(){
 const c=cv(1024,384),g=c.getContext('2d');
 const grad=g.createLinearGradient(0,0,0,384);grad.addColorStop(0,'#050609');grad.addColorStop(.85,'#14171b');grad.addColorStop(1,'#080b11');
 g.fillStyle=grad;g.fillRect(0,0,1024,384);
 g.textAlign='center';g.textBaseline='middle';
 for(let i=0;i<2;i++){
  const x=i?837:187,y=191;
  const radial=g.createRadialGradient(x,y,25,x,y,179);radial.addColorStop(0,'#111217');radial.addColorStop(.8,'#08090c');radial.addColorStop(.96,'#272c32');radial.addColorStop(1,'#53565b');
  g.beginPath();g.arc(x,y,176,0,TAU);g.fillStyle=radial;g.fill();
  const arc=(r,color,w,s,e)=>{g.beginPath();g.arc(x,y,r,s,e);g.lineWidth=w;g.strokeStyle=color;g.stroke()};
  arc(176,'#878b92',4,0,TAU);arc(170,'#1e2228',6,0,TAU);arc(161,'#bfc3c8',1,.78*Math.PI,2.25*Math.PI);
  const count=i?9:8;
  for(let j=0;j<=count*5;j++){
   const a=Math.PI*(.77+j/(count*5)*1.46),red=!i&&j>=32,major=j%5===0;
   const at=r=>[x+r*Math.cos(a),y+r*Math.sin(a)];
   g.lineWidth=major?5:2;g.strokeStyle=red?'#ff3b21':'#f2f4fa';
   g.beginPath();g.moveTo(...at(157));g.lineTo(...at(major?136:148));g.stroke();
   if(!major)continue;
   g.fillStyle=g.strokeStyle;g.font='italic bold 29px Arial';g.fillText(String(i?j*4:j/5),...at(113))
  }
  g.fillStyle='#afb7c0';g.font='19px Arial';g.fillText(i?'km/h':'×1000 r/min',x,y+66);
  arc(53,'#66717a',4,.21,2.92);arc(53,'#bddfff',5,i?.61:1.1,2.76);
  g.fillStyle='#dfe9ef';g.font='bold 15px Arial';g.fillText(i?'E        F':'C        H',x,y+87)
 }
 g.fillStyle='#141d22';g.fillRect(390,62,244,255);g.strokeStyle='#627278';g.lineWidth=2;g.strokeRect(390,62,244,255);
 g.fillStyle='#358ebb';g.fillRect(392,74,240,5);g.fillRect(392,243,240,3);
 g.fillStyle='#dee7e9';g.font='20px Arial';g.fillText('km/h',512,214);
 g.font='25px Arial';g.fillText('ODO   00291 km',512,279);
 const base=cv(1024,384);base.getContext('2d').drawImage(c,0,0);
 const t=tex(c,true,false);t.generateMipmaps=true;t.anisotropy=4;
 let prev='',rpm=850;
 function update(C,dt){
  const kph=Math.round(Math.abs(C.v)*3.6),gear=C.v<-.12?'R':kph?'D':'D',r=840+kph*(C.v<0?98:kph<28?69:kph<55?44:32);
  rpm+=(r-rpm)*Math.min(1,dt*7);const h=gear+kph+' '+Math.round(rpm/40);if(h===prev)return;prev=h;
  g.drawImage(base,0,0);
  g.fillStyle='#eef8fd';g.font='bold 90px Arial';g.fillText(kph,516,155);
  g.fillStyle=C.v<-.12?'#f9a54c':'#cde8f2';g.font='bold 34px Arial';g.fillText(gear,422,107);
  for(let i=0;i<2;i++){
    g.save();g.translate(i?837:187,191);
    g.rotate(Math.PI*(.77+1.46*(i?kph/180:rpm/8000)));
    g.shadowColor='#ed462a';g.shadowBlur=8;g.fillStyle='#ff5434';
    g.beginPath();g.moveTo(-23,-6);g.lineTo(147,-1.4);g.lineTo(147,1.4);g.lineTo(-23,6);g.fill();
    g.shadowBlur=0;g.fillStyle='#22252b';g.beginPath();g.arc(0,0,24,0,TAU);g.fill();
    g.strokeStyle='#606268';g.lineWidth=3;g.stroke();g.restore()
  }
  t.needsUpdate=true
 }
 return {t,update}
}
// フロントガラスの小さな水滴。払拭した範囲には時間差で新たな水滴が付着。
function glass(){
 const u={wet:{value:0},time:{value:0},night:{value:0},angle:{value:0}};
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,side:T.DoubleSide,depthWrite:false,
 vertexShader:`varying vec2 glass;void main(){glass=position.xy;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec2 glass;uniform float wet,time,night,angle;
 float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.107,.0981));a+=dot(a,a.zyx+33.33);return fract((a.x+a.y)*a.z);}
 float swept(vec2 p,float r){
   float a=atan(p.y,p.x);
   float f=clamp((a-.10)/1.84,0.,1.);
   float age=.5*(1.-cos(angle));
   float delta=abs(f-age);
   float wipe=smoothstep(.06,.16,a)*(1.-smoothstep(1.89,1.95,a))*smoothstep(.09,.14,length(p))*(1.-smoothstep(r-.008,r,length(p)));
   return mix(1.,smoothstep(.02,.43,delta)*.42,wipe);
 }
 vec2 drops(vec2 p,float speed){
  vec2 tile=floor(p);float n=hash(tile);
  float d=fract(time*speed+n*5.);
  vec2 v=fract(p)-vec2(.22+.56*fract(n*7.),.65-.33*d+.16*fract(n*9.));
  v.y*=.63+n*.28;float r=length(v)/(.045+.185*n);
  float a=(1.-smoothstep(.66,1.,r))*smoothstep(.02,.2,d)*(1.-smoothstep(.7,.99,d));
  return vec2(a,smoothstep(-.06,.06,v.y)*a);
 }
 void main(){
  vec2 p=glass;
  float q=min(swept(p-vec2(-.20,-.31),.65),swept(p-vec2(-.82,-.31),.63));
  float m=wet*(.075+.92*q);
  vec2 a=drops(p*vec2(34.,23.),.33)+drops(p*vec2(74.,55.),.46)*.7;
  gl_FragColor=vec4(mix(vec3(.015,.025,.033),vec3(.93,1.,1.05)*(1.-night*.69),a.y/max(.01,a.x)),.54*m*a.x);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 const g=new T.PlaneGeometry(1.57,.87);g.translate(-.3,.045,0);
 const pane=new T.Mesh(g,m);pane.renderOrder=7;return {pane,u};
}
export function cockpit(scene,S){
 const root=new T.Group();root.visible=false;root.userData.noReflection=true;scene.add(root);
 const dark='#23262a',rubber='#14161a',trim='#a4aab2',rim='#41474f';
 const mat=(opt={})=>new T.MeshStandardMaterial({vertexColors:true,roughness:.73,metalness:.08,envMapIntensity:.47,...opt});
 const leather=mat({emissive:0x1c2127,emissiveIntensity:.024}),metal=mat({metalness:.53,roughness:.27,envMapIntensity:.94});
 leather.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 surface;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsurface=position;');
   s.fragmentShader='varying vec3 surface;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 q=fract(floor(surface*834.)*.1031);q+=dot(q,q.zyx+33.33);
   diffuseColor.rgb*=.84+.32*fract((q.x+q.y)*q.z);`)
 };
 const add=(g,m,parent=root)=>{const obj=new T.Mesh(g,m);parent.add(obj);return obj};
 const panel=[],edge=[];
 const rod=(a,b,r,c,seg=8)=>{
  const p=new V(...a),q=new V(...b),d=q.clone().sub(p),g=new T.CylinderGeometry(r,r,d.length(),seg);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),d.normalize()));g.translate(...p.lerp(q,.5).toArray());return paint(g,c)
 };
 const ell=(x,y,z,w,h,d,c)=>{const g=new T.SphereGeometry(1,24,12);g.scale(w,h,d);g.translate(x,y,z);return paint(g,c)};
 // ダッシュボードのふくらみ、送風口、左右のピラー
 panel.push(ell(-.35,-.47,-.864,.915,.129,.35,dark),
  box(1.62,.4,.44,-.348,-.545,-.899,rubber),box(1.57,.22,.11,-.35,-.48,-.683,dark));
 edge.push(box(1.55,.009,.016,-.35,-.375,-.626,trim));
 for(const x of [-.58,-.42,-.265,.303]){
  panel.push(box(.135,.076,.076,x,-.356,-.674,rubber));
  for(const t of[-1,1])edge.push(box(.003,.08,.005,x+.067*t,-.356,-.631,trim));
  for(let i=-2;i<3;i++)panel.push(box(.122,.006,.019,x,-.356+i*.012,-.633,rim));
  edge.push(box(.025,.008,.006,x,-.356,-.619,trim))
 }
 for(const s of[-1,1]){
  const x=-.302+s*.841;
  for(let j=0;j<3;j++){
    const z=j*.025;panel.push(rod([x,-.409,-1.063+z],[-.312+s*(.757-j*.006),.39,-.303+z],.029,j===0?'#121316':j===1?'#46464a':'#656465',10))
  }
  panel.push(box(.08,.46,1.33,x,-.514,-.412,dark));
  edge.push(box(.019,.011,1.19,x-s*.046,-.309,-.453,rim));
 }
 // メーターフード。円弧の板を肉厚にして、文字盤の上を覆う。
 for(let i=0;i<20;i++){
  const a=Math.PI*i/20,b=Math.PI*(i+1)/20;
  const p=t=>[Math.cos(t)*.201,-.31+Math.sin(t)*.125,-.722];
  const l=p(a),r=p(b);
  panel.push(rod(l,r,.013,rubber,8));panel.push(rod([l[0],l[1],-.832],[r[0],r[1],-.832],.025,dark,8))
 }
 panel.push(ell(0,-.321,-.817,.213,.134,.107,rubber));
 panel.push(box(.337,.145,.03,0,-.28,-.669,rubber));
 add(merge(panel),leather);add(merge(edge),metal);
 const dial=cluster(),d=add(new T.PlaneGeometry(.286,.107),new T.MeshBasicMaterial({map:dial.t,toneMapped:false}));d.position.set(0,-.268,-.641);d.rotation.x=-.21;
 const wheel=new T.Group();wheel.position.set(0,-.326,-.49);root.add(wheel);wheel.rotation.x=-.366;
 const a=[],b=[];
 a.push(paint(new T.TorusGeometry(.176,.015,12,72),rubber));
 b.push(paint(new T.TorusGeometry(.1603,.0014,5,72),rim));
 a.push(ell(0,-.008,.004,.085,.063,.038,dark));
 b.push(ell(0,.001,.046,.023,.011,.002,trim));a.push(ell(0,.001,.048,.019,.008,.002,rubber));
 for(const s of[-1,1]){
  a.push(rod([.061*s,-.007,.012],[.169*s,.017,.0],.023,dark,10));
  b.push(rod([.07*s,-.025,.027],[.159*s,.002,.019],.0045,trim));
  b.push(rod([.044*s,-.047,.013],[.019*s,-.165,.0],.009,trim));
  a.push(rod([.028*s,-.046,.012],[.012*s,-.166,0],.013,dark));
  for(let j=0;j<3;j++){
    a.push(box(.014,.019,.011,(.09+j*.017)*s,.004+j*.003,.029,rubber));
    b.push(box(.007,.0015,.003,(.09+j*.017)*s,.004+j*.003,.035,trim))
  }
  a.push(ell(.159*s,.061,.001,.017,.026,.015,rubber))
 }
 add(merge(a),leather,wheel);add(merge(b),metal,wheel);
 add(ell(-.34,-.54,-1.415,.844,.079,.542,'#194887'),mat({envMapIntensity:1.1,roughness:.23,metalness:.45}));
 const glassRig=new T.Group();root.add(glassRig);glassRig.position.z=-.703;glassRig.rotation.x=.51;
 const {pane,u}=glass();glassRig.add(pane);
 const wipers=[];
 for(let i=0;i<2;i++){
  const w=new T.Group();w.position.set(-.2-.62*i,-.31,-.016);glassRig.add(w);
  const len=i?.63:.65;
  add(merge([rod([0,0,0],[.35,.012,.001],.006,'#323337'),rod([.134,0,.003],[len,0,.003],.008,rubber),rod([.134,.002,.006],[len,.002,.006],.0022,rim)]),leather,w);
  wipers.push(w)
 }
 const mm=add(box(.247,.074,.027,0,0,0,dark),leather);mm.position.set(-.307,.159,-.571);
 const mirrorT=new T.WebGLRenderTarget(mobile?192:324,mobile?54:90),rear=new T.PerspectiveCamera(24,3.6,.3,160);
 const mirror=add(new T.PlaneGeometry(.233,.061),new T.MeshBasicMaterial({map:mirrorT.texture,color:0xdee3e6}));mirror.position.set(-.307,.159,-.553);
 mirror.geometry.scale(-1,1,1);mirror.material.side=T.DoubleSide;
 const brace=add(rod([-.302,.167,-.584],[-.321,.222,-.598],.009,dark),leather);
 let last=-2,previous=0,angle=0;
 function update(active,C,cam,t,weather){
   root.visible=active;if(!active)return;
   const dt=Math.min(.075,Math.max(0,t-previous));previous=t;
   root.position.copy(cam.position);
   root.rotation.set(C.pit,C.yaw,C.rol*.64,'YXZ');
   // たて長の時も視界と指をさまたげない範囲に合わせる。
   root.scale.y=cam.aspect<1?1.14:1;
   wheel.rotation.z=-C.st*10.6;
   dial.update(C,dt);
   const rain=weather===2||weather===3;
   angle=rain?(angle+dt*(weather===2?5.65:3.26))%TAU:0;
   const a=.10+1.84*(1.-Math.cos(angle))*.5;
   wipers.forEach(w=>w.rotation.z=a);
   pane.visible=rain;u.angle.value=angle;u.time.value=t;u.night.value=S.WU.night.value;u.wet.value=S.WU.wet.value;
   d.material.color.setScalar(.93+S.WU.night.value*.1);
   leather.emissiveIntensity=.024+.54*S.WU.night.value;
   // 画面の左上にある道路名を避ける。横幅の狭い端末ほど中央へ寄せる。
   const mx=-Math.min(.286,Math.max(.025,.19*cam.aspect-.224));
   mirror.position.x=mx;mm.position.x=mx;brace.position.x=mx+.307;
   const show=cam.aspect>1.12;mm.visible=mirror.visible=brace.visible=show
 }
 function drawRear(renderer,C,t,q){
   if(!root.visible||!mirror.visible)return;
   if(t-last<(q<1?.28:mobile?.12:.076))return;
   last=t;const rt=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate;
   rear.position.copy(root.position);rear.position.y+=.085;rear.rotation.set(-C.pit-.025,C.yaw+Math.PI,0,'YXZ');
   root.visible=false;renderer.shadowMap.autoUpdate=false;
   try{renderer.setRenderTarget(mirrorT);renderer.render(scene,rear)}
   finally{renderer.setRenderTarget(rt);root.visible=true;renderer.shadowMap.autoUpdate=auto}
 }
 return {root,update,drawRear};
}
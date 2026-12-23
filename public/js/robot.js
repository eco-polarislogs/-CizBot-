// 3B robot. BOT.mood('idle'|'think'|'win'|'lose'), BOT.look(x,y) -1..1, BOT.talk()
import "../vendor/three.min.js";
const THREE = globalThis.THREE;
export const BOT=(()=>{
const box=document.getElementById('bot'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// Yüz ekranı: 2B tuvale çizilir, sonra kavisli cama yansıtılır
const F=document.createElement('canvas');F.width=640;F.height=440;const g=F.getContext('2d');
// h göz boyu, h2 sağ göz boyu, arc gülen göz, tilt endişe, smile ağız kavisi, open ağız açıklığı
const P={idle:{h:112,h2:112,arc:0,tilt:0,smile:26,open:0,c:[110,225,255]},think:{h:44,h2:86,arc:0,tilt:-.1,smile:0,open:0,c:[255,205,90]},hide:{h:12,h2:12,arc:0,tilt:0,smile:30,open:0,c:[110,225,255]},win:{h:100,h2:100,arc:1,tilt:0,smile:46,open:1,c:[120,255,190]},lose:{h:128,h2:128,arc:0,tilt:.3,smile:-34,open:0,c:[255,130,150]}};
let m='idle',v=structuredClone(P.idle),lx=0,ly=0,tx=0,ty=0,talk=0,since=0;
const mix=(a,b,k)=>a+(b-a)*k;
function face(t){const p=P[m];for(const k in p)v[k]=k=='c'?v.c.map((a,i)=>mix(a,p.c[i],.14)):mix(v[k],p[k],.18);
 const col=`rgb(${v.c.map(Math.round)})`,bl=t%4.1<.13?.08:1;g.fillStyle='#070b26';g.fillRect(0,0,640,440);
 g.fillStyle=g.strokeStyle=col;g.shadowColor=col;g.shadowBlur=34;g.lineCap='round';
 for(const s of[-1,1]){g.save();g.translate(320+s*116+lx*40,170-ly*26);g.rotate(s*v.tilt);const h=(s<0?v.h:v.h2)*bl;
  if(v.arc>.5){g.lineWidth=28;g.beginPath();g.arc(0,30,46,Math.PI*1.08,Math.PI*1.92);g.stroke()}
  else{g.beginPath();g.roundRect(-40,-h/2,80,h,Math.min(38,h/2));g.fill();if(h>70){g.shadowBlur=0;g.fillStyle='#fff';g.globalAlpha=.85;g.beginPath();g.ellipse(14,-h*.24,12,14,0,0,7);g.fill();g.globalAlpha=1;g.fillStyle=col;g.shadowBlur=34}}g.restore()}
 g.save();g.translate(320+lx*30,316-ly*18);const say=talk>t?Math.abs(Math.sin(t*17))*30:0;g.lineWidth=17;g.beginPath();
 if(v.open>.4||say>6){const w=v.open>.4?78:44,d=v.open>.4?62+say*.5:say+8;g.moveTo(-w,-12);g.quadraticCurveTo(0,d*1.7,w,-12);g.closePath();g.fill()}
 else{g.moveTo(-58,-v.smile/2);g.quadraticCurveTo(0,v.smile*1.3,58,-v.smile/2);g.stroke()}g.restore();
 if(m=='think')for(let i=0;i<3;i++){g.globalAlpha=.3+.7*Math.max(0,Math.sin(t*5-i));g.beginPath();g.arc(286+i*34,390,8,0,7);g.fill()}g.globalAlpha=1;
 g.shadowBlur=0;g.fillStyle='#0003';for(let y=0;y<440;y+=6)g.fillRect(0,y,640,2)}
const api={mood(x){if(x!=m){m=x;since=performance.now()/1e3}},look(x,y){tx=x;ty=y},talk(){talk=performance.now()/1e3+.9}};
let R;try{R=new THREE.WebGLRenderer({antialias:true,alpha:true})}catch{}
if(!R){box.className='flat';box.append(F);(function f(n){requestAnimationFrame(f);lx=mix(lx,tx,.1);ly=mix(ly,ty,.1);face(n/1e3)})(0);return api}
box.append(R.domElement);R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.12;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const S=new THREE.Scene,C=new THREE.PerspectiveCamera(27,1,.1,60);
// Stüdyo yansımaları: ışık panelleri olan küçük bir oda
{const e=new THREE.Scene,pan=(c,i,x,y,z,w,h)=>{const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:2}));q.position.set(x,y,z);q.lookAt(0,0,0);e.add(q)};
 e.add(new THREE.Mesh(new THREE.SphereGeometry(20,24,16),new THREE.MeshBasicMaterial({color:'#9fc3ea',side:1})));pan('#fff',9,-6,7,6,5,4);pan('#fff',6,8,3,4,1.6,8);pan('#d8f0ff',4,0,10,-2,9,5);pan('#ff6fb0',2.5,0,-8,3,12,5);
 S.environment=new THREE.PMREMGenerator(R).fromScene(e,.03).texture}
const key=new THREE.DirectionalLight('#ffffff',2.4);key.position.set(-3.5,6,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.radius=7;key.shadow.bias=-.0006;key.shadow.normalBias=.03;Object.assign(key.shadow.camera,{left:-3,right:3,top:3.4,bottom:-3});S.add(key);
const rim=new THREE.DirectionalLight('#ff8ad0',2.2);rim.position.set(4,2,-4);S.add(rim);
// Yumuşak köşeli kutu (süperelipsoid)
function soft(x,y,z,n=4){const q=new THREE.SphereGeometry(1,72,48);q.rotateY(-Math.PI/2);const a=q.attributes.position,b=q.attributes.normal,u=q.attributes.uv;for(let i=0;i<a.count;i++){let p=[a.getX(i),a.getY(i),a.getZ(i)];const r=(p.reduce((s,k)=>s+Math.abs(k)**n,0))**(-1/n);p=p.map(k=>k*r);const d=p.map((k,j)=>Math.sign(k)*Math.abs(k)**(n-1)/[x,y,z][j]),l=Math.hypot(...d);a.setXYZ(i,p[0]*x,p[1]*y,p[2]*z);b.setXYZ(i,...d.map(k=>k/l));u.setXY(i,(p[0]+1)/2,(p[1]+1)/2)}return q}
const mat=(color,o)=>new THREE.MeshPhysicalMaterial({color,roughness:.34,clearcoat:1,clearcoatRoughness:.08,...o});
const blue=mat('#0f3cff'),cream=mat('#ffffff',{roughness:.42}),red=mat('#ffc400'),dark=mat('#181b33',{roughness:.5}),metal=new THREE.MeshStandardMaterial({color:'#e9e2d8',metalness:1,roughness:.22});
const add=(par,geo,ma,x=0,y=0,z=0)=>{const q=new THREE.Mesh(geo,ma);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;par.add(q);return q};
const bot=new THREE.Group,head=new THREE.Group;S.add(bot);bot.add(head);head.position.y=.62;
add(head,soft(1.28,.94,.86),blue);add(head,soft(1.1,.77,.3,5),cream,0,0,.68);
const tex=new THREE.CanvasTexture(F);tex.colorSpace=THREE.SRGBColorSpace;
add(head,soft(1,.67,.26,5),new THREE.MeshPhysicalMaterial({color:'#04061a',roughness:.2,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:.55,emissive:'#fff',emissiveMap:tex,emissiveIntensity:1.05}),0,0,.8).castShadow=false;
for(const s of[-1,1]){const cy=(r,h)=>{const q=new THREE.CylinderGeometry(r,r,h,48);q.rotateZ(Math.PI/2);return q};add(head,cy(.36,.2),cream,s*1.32,0,0);const t=add(head,new THREE.TorusGeometry(.33,.085,20,48),red,s*1.42,0,0);t.rotation.y=Math.PI/2;add(head,cy(.2,.1),metal,s*1.42,0,0)}
add(head,new THREE.CylinderGeometry(.16,.22,.12,32),cream,0,.96,0);const ant=new THREE.Group;ant.position.y=1;head.add(ant);add(ant,new THREE.CylinderGeometry(.03,.03,.36,16),metal,0,.18,0);
const lamp=add(ant,new THREE.SphereGeometry(.12,32,24),new THREE.MeshStandardMaterial({color:'#ff4f9a',emissive:'#ff2f8a',emissiveIntensity:1.6,roughness:.3}),0,.42,0);
const body=new THREE.Group;bot.add(body);body.position.y=-.84;add(body,new THREE.CylinderGeometry(.2,.24,.3,32),metal,0,.48,0);add(body,soft(.64,.46,.48,2.8),blue);add(body,soft(.4,.27,.12,3),cream,0,.02,.42);
const heart=add(body,new THREE.SphereGeometry(.09,24,16),lamp.material,0,.03,.54);
const hands=[-1,1].map(s=>{const h=new THREE.Group;bot.add(h);add(h,soft(.2,.23,.2,2.6),cream);const t=add(h,soft(.075,.13,.08,2.2),cream,-s*.19,.06,.04);t.rotation.z=s*.7;const w=add(h,new THREE.TorusGeometry(.13,.05,16,36),red,0,-.22,0);w.rotation.x=Math.PI/2;return h});
// Podyum
const pod=new THREE.Group;S.add(pod);pod.position.y=-1.62;add(pod,new THREE.CylinderGeometry(1.35,1.42,.2,72),cream);const ring=add(pod,new THREE.TorusGeometry(1.37,.035,14,90),new THREE.MeshStandardMaterial({color:'#fff',emissive:'#ffb52e',emissiveIntensity:2}),0,-.02,0);ring.rotation.x=Math.PI/2;
const HP={idle:[[1.12,-.85,.25,0]],think:[[1.12,-.85,.25,0],[.62,-.36,1.02,-.5]],hide:[[.45,.74,1.3,-.25]],win:[[1.55,.95,.2,.2]],lose:[[1.12,1.28,.55,.9]]};
const cur=[-1,1].map(s=>new THREE.Vector4(s*1.1,-.8,.2,0));
let W=0,H=0,pr=Math.min(devicePixelRatio||1,2),slow=0,last=0;
function size(){W=box.clientWidth;H=box.clientHeight;if(!W||!H)return;R.setPixelRatio(pr);R.setSize(W,H,false);C.aspect=W/H;const need=Math.max(4.25,3.9/C.aspect);C.position.set(0,.35,need/2/Math.tan(13.5*Math.PI/180)+.6);C.lookAt(0,.14,0);C.updateProjectionMatrix()}
new ResizeObserver(size).observe(box);size();
function tick(n){requestAnimationFrame(tick);const t=n/1e3,dt=t-last;last=t;if(!W||document.hidden)return;
 if(dt>.045&&dt<.5){if(++slow>50&&pr>.7){pr*=.75;slow=0;if(pr<1)R.shadowMap.autoUpdate=false;size()}}else slow=Math.max(0,slow-1); // zayıf bilgisayarda çözünürlüğü düşür
 lx=mix(lx,tx,.09);ly=mix(ly,ty,.09);face(t);tex.needsUpdate=true;const a=calm?0:1,e=t-since,early=Math.exp(-e*1.6)*a;
 head.rotation.set(-ly*.24+(m=='lose'?.12:0),lx*.42+(m=='lose'?Math.sin(t*26)*.2*early:0),-lx*.05+(m=='think'?.1+Math.sin(t*1.7)*.03*a:m=='win'?Math.sin(t*9)*.11*a:0));
 bot.position.y=Math.sin(t*1.8)*.045*a+(m=='win'?Math.abs(Math.sin(t*6.5))*.2*a:0);bot.rotation.y=lx*.12+(m=='win'?Math.max(0,1-e/.8)**2*Math.PI*2*a:0);body.rotation.z=Math.sin(t*1.8)*.03*a;ant.rotation.z=Math.sin(t*3.1)*.07*a+(m=='lose'?Math.sin(t*22)*.5*early:0);
 lamp.material.emissiveIntensity=m=='think'?1+Math.sin(t*9)*.9:1.5;ring.material.emissive.setRGB(...v.c.map(c=>(c/255)**2.2));
 hands.forEach((h,i)=>{const s=i?1:-1,q=HP[m][Math.min(i,HP[m].length-1)],w=m=='win'?Math.sin(t*11+i*2)*.13*a:Math.sin(t*1.8+i)*.05*a;cur[i].lerp(new THREE.Vector4(s*q[0],q[1]+w,q[2],s*q[3]),.13);h.position.set(cur[i].x,cur[i].y,cur[i].z);h.rotation.z=cur[i].w+(m=='win'?w*2:0)});
 R.render(S,C)}
requestAnimationFrame(tick);return api})();

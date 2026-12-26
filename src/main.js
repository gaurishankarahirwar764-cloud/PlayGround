import * as THREE from 'three';

const canvas=document.querySelector('#game'), scene=new THREE.Scene();
scene.background=new THREE.Color(0x6f8791); scene.fog=new THREE.FogExp2(0x728894,.0019);
const camera=new THREE.PerspectiveCamera(74,innerWidth/innerHeight,.1,1800); camera.rotation.order='YXZ';
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
const hemi=new THREE.HemisphereLight(0xbfd9e8,0x27323a,2.2);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffe7b5,3.5);sun.position.set(-180,260,-120);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-260;sun.shadow.camera.right=260;sun.shadow.camera.top=260;sun.shadow.camera.bottom=-260;scene.add(sun);

const mats={concrete:new THREE.MeshStandardMaterial({color:0x667077,roughness:.78,metalness:.12}),dark:new THREE.MeshStandardMaterial({color:0x253038,roughness:.55,metalness:.25}),glass:new THREE.MeshStandardMaterial({color:0x1d5a70,roughness:.18,metalness:.35,transparent:true,opacity:.78}),orange:new THREE.MeshStandardMaterial({color:0xffaa28,emissive:0x842500,emissiveIntensity:.15}),red:new THREE.MeshStandardMaterial({color:0x9f2c20}),white:new THREE.MeshStandardMaterial({color:0xbec7c5}),roof:new THREE.MeshStandardMaterial({color:0x49545a,roughness:.9})};
function box(x,y,z,w,h,d,mat,mx=0,my=0,mz=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);if(w>0&&h>0&&d>0)surfaces.push({x:x-w/2,z:z-d/2,ex:x+w/2,ez:z+d/2,y:y+h/2});return m}
const surfaces=[];
// Ground and distant city
box(0,-5,0,1400,10,1400,new THREE.MeshStandardMaterial({color:0x303d3e,roughness:1}),0,-5,0); surfaces.length=0;
for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){if(Math.abs(i)<2&&Math.abs(j)<2)continue;let x=i*90+((j%2)*14),z=j*90;let h=25+((i*17+j*31)&63)*.7;if(h>65&&Math.random()<.5)continue;box(x,h/2-5,z,48,h,48,Math.random()<.55?mats.concrete:mats.dark);}
// Main rooftop course
box(0,0,0,65,10,65,mats.concrete,0,5,0);box(95,8,0,90,16,55,mats.concrete);box(205,18,-8,105,36,50,mats.concrete);box(320,28,-28,95,56,70,mats.concrete);box(430,38,-18,90,76,65,mats.concrete);box(535,48,-38,110,96,55,mats.concrete);
// bridge/stepping course
box(48,8,0,28,2,10,mats.dark);box(148,12,-5,28,2,9,mats.dark);box(262,22,-10,25,2,10,mats.dark);box(372,32,-22,30,3,12,mats.dark);box(475,42,-18,35,3,12,mats.dark);
// Roof details and railings
function rail(x,z,w,d,y=11){for(let i=0;i<=w;i+=12){box(x-w/2+i,y,z-d/2,.25,1.4,.25,mats.dark);box(x-w/2+i,y,z+d/2,.25,1.4,.25,mats.dark)}box(x,y+.7,z-d/2,w,.18,.18,mats.dark);box(x,y+.7,z+d/2,w,.18,.18,mats.dark)}
rail(95,27,90,0,16);rail(205,17,105,0,36);rail(320,-63,95,0,56);rail(430,-50,90,0,76);rail(535,-65,110,0,96);
// HVAC units and vents
function ac(x,y,z){box(x,y+.9,z,12,1.8,8,mats.dark);box(x,y+2.2,z,9,.8,7,mats.concrete)} ac(-18,11,-18);ac(78,17,-15);ac(210,37,-10);ac(315,57,-20);ac(420,77,-10);ac(530,98,-38);
// Orange crane arm and tower
box(535,105,-38,18,3,18,mats.orange);box(535,126,-38,3,40,3,mats.orange);box(535,145,-38,16,16,16,mats.orange);box(535,153,-38,24,2,24,mats.orange);
for(let i=0;i<5;i++){box(535+i*10,155,-38,1,1,30,mats.orange)}
// tower windows and antenna
for(let i=0;i<8;i++)box(535,99+i*7,-10,28,3,.5,mats.glass);
for(let i=0;i<8;i++)box(535-i*3,145-i*4,-38,1,18,1,mats.orange);

// Buildings and environmental props
for(let i=-420;i<=420;i+=70){for(let j=-420;j<=420;j+=70){if(Math.abs(i)<220&&Math.abs(j)<220)continue;let h=35+((i+j)/10%25+25)%25;box(i,h/2-5,j,38,h,38,Math.random()>.5?mats.concrete:mats.dark)}}

// Character capsule + visible arms/legs
const player=new THREE.Group();const suit=new THREE.MeshStandardMaterial({color:0x11191d,roughness:.55,metalness:.2});
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.55,1.05,5,8),suit);torso.position.y=1.35;torso.castShadow=true;player.add(torso);const pack=new THREE.Mesh(new THREE.BoxGeometry(.75,.9,.28),mats.orange);pack.position.set(0,1.35,-.52);player.add(pack);const head=new THREE.Mesh(new THREE.SphereGeometry(.35,12,8),new THREE.MeshStandardMaterial({color:0xc69b79,roughness:.65}));head.position.y=2.45;head.castShadow=true;player.add(head);const visor=new THREE.Mesh(new THREE.BoxGeometry(.55,.12,.12),mats.glass);visor.position.set(0,2.48,.28);player.add(visor);
const limbs=[];function limb(name,x,y,z,rx,ry,rz){const m=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.65,4,6),suit);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;player.add(m);limbs.push(m)}limb('la',-.65,1.25,.05,0,0,-.12);limb('ra',.65,1.25,.05,0,0,.12);limb('ll',-.25,.45,.02,.08,0,.03);limb('rl',.25,.45,.02,.08,0,-.03);scene.add(player);

let pos=new THREE.Vector3(-18,11,-18),vel=new THREE.Vector3(),yaw=0,pitch=-.08,grounded=false,started=false,jumpQueued=false,sprinting=false,runTime=0;camera.position.set(pos.x,pos.y+2.05,pos.z);
const keys={};addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space')jumpQueued=true});addEventListener('keyup',e=>keys[e.code]=false);
canvas.addEventListener('mousedown',()=>{if(started)canvas.requestPointerLock()});document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas){yaw-=e.movementX*.0022;pitch-=e.movementY*.0021;pitch=Math.max(-1.25,Math.min(.9,pitch))}});
const start=document.querySelector('#start');document.querySelector('#play').onclick=()=>{started=true;start.style.opacity=0;setTimeout(()=>start.remove(),800);canvas.requestPointerLock?.()};
// Touch joystick
let touchMove={x:0,y:0};const stick=document.querySelector('#stick'),stickDot=stick.querySelector('i');stick.addEventListener('touchmove',e=>{e.preventEvent?.();let t=e.touches[0],r=stick.getBoundingRect?.()});
stick.addEventListener('touchstart',touchStick);stick.addEventListener('touchmove',touchStick);stick.addEventListener('touchend',()=>{touchMove={x:0,y:0};stickDot.style.transform=''});
function touchStick(e){e.preventDefault();let r=stick.getBoundingClientRect(),t=e.touches[0],dx=t.clientX-(r.left+r.width/2),dy=t.clientY-(r.top+r.height/2),l=Math.min(32,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);touchMove.x=Math.cos(a)*l/32;touchMove.y=Math.sin(a)*l/32;stickDot.style.transform=`translate(${Math.cos(a)*l}px,${Math.sin(a)*l}px)`}
document.querySelector('#jumpBtn').ontouchstart=e=>{e.preventDefault();jumpQueued=true};document.querySelector('#sprintBtn').ontouchstart=e=>{e.preventDefault();sprinting=true};document.querySelector('#sprintBtn').ontouchend=()=>sprinting=false;

const clock=new THREE.Clock();let checkpointShown=false;
function getFloor(x,z){let floor=-20;for(const s of surfaces)if(x>s.x&&x<s.ex&&z>s.z&&z<s.ez&&s.y>floor)floor=s.y;return floor}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.033);if(started){let forward=(keys.KeyW||touchMove.y<-.15?1:0)-(keys.KeyS||touchMove.y>.15?1:0);let side=(keys.KeyD||touchMove.x>.15?1:0)-(keys.KeyA||touchMove.x<-.15?1:0);let dir=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));let right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));let move=dir.clone().multiplyScalar(forward).add(right.multiplyScalar(side));if(move.lengthSq()>1)move.normalize();sprinting=keys.ShiftLeft||keys.ShiftRight||sprinting;let speed=sprinting?13:8.2;if(move.lengthSq()){vel.x=THREE.MathUtils.lerp(vel.x,move.x*speed,.18);vel.z=THREE.MathUtils.lerp(vel.z,move.z*speed,.18)}else{vel.x*=.82;vel.z*=.82}
 if(jumpQueued&&grounded){vel.y=10.5;jumpQueued=false;grounded=false}jumpQueued=false;vel.y-=24*dt;pos.addScaledVector(vel,dt);
 let floor=getFloor(pos.x,pos.z);if(pos.y<=floor){pos.y=floor;vel.y=0;grounded=true}else grounded=false;if(pos.y<-35){pos.set(-18,11,-18);vel.set(0,0,0)}
 yaw=THREE.MathUtils.lerp(yaw,yaw,1);let moving=move.lengthSq()>.05;if(moving){runTime+=dt*(sprinting?10:6);const swing=Math.sin(runTime)*.55;limbs[0].rotation.z=-.12+swing;limbs[1].rotation.z=.12-swing;limbs[2].rotation.x=.08+swing*.7;limbs[3].rotation.x=.08-swing*.7}else{limbs.forEach(l=>l.rotation.z*=.9);limbs[2].rotation.x*=.9;limbs[3].rotation.x*=.9}
 player.position.copy(pos);player.position.y-=.05;player.rotation.y=yaw+Math.PI;
 camera.position.lerp(new THREE.Vector3(pos.x,pos.y+2.05,pos.z),.45);camera.rotation.set(pitch,yaw,0);
 document.querySelector('#speedVal').textContent=String(Math.round(move.length()*speed*9)).padStart(3,'0');document.querySelector('#progress i').style.width=Math.min(100,(pos.x+20)/555*100+12)+'%';
 if(pos.x>500&&!checkpointShown){checkpointShown=true;let c=document.querySelector('#checkpoint');c.style.opacity=1;setTimeout(()=>c.style.opacity=0,2200)} }
 sun.position.set(pos.x-180,260,pos.z-120);sun.target.position.copy(pos);scene.add(sun.target);
 renderer.render(scene,camera)}animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
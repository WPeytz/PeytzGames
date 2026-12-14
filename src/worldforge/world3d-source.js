import * as THREE from 'three';

const mount=document.querySelector('#world3d');
const scene=new THREE.Scene();


const camera=new THREE.OrthographicCamera(-6,6,6,-6,.1,50);
camera.position.set(8.6,8.4,10.8);
camera.lookAt(0,.51,0);

const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.05;
mount.append(renderer.domElement);

const hemi=new THREE.HemisphereLight(0xdcecff,0x9062bb,2.35);
scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffe4b8,4.1);
sun.position.set(-7,11,8);
sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
sun.shadow.camera.left=-8;sun.shadow.camera.right=8;sun.shadow.camera.top=8;sun.shadow.camera.bottom=-8;
sun.shadow.camera.near=1;sun.shadow.camera.far=28;sun.shadow.bias=-.0007;
scene.add(sun);
const rim=new THREE.DirectionalLight(0x76dbff,2.7);rim.position.set(7,4,-8);scene.add(rim);

const mat=(color,roughness=.82,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const grass=mat(0x7fa43d,.92),soil=mat(0x9b6436,.96),stone=mat(0xb88a55,.95),stoneDark=mat(0x363453,.98);
const wood=mat(0x9c673d,.9),woodDark=mat(0x5b3825,.94),plaster=mat(0xc7a46c,.92),roof=mat(0xb84326,.9);
const leaf=mat(0x527d35,.92),leafLight=mat(0x759b42,.9),crop=mat(0xb7a54d,.94),pathMat=mat(0xba8b55,.98);
const waterMat=new THREE.MeshPhysicalMaterial({color:0x17cef4,roughness:.18,metalness:.04,transmission:0,transparent:true,opacity:.93,clearcoat:.8,clearcoatRoughness:.22,side:THREE.DoubleSide});

function mesh(geometry,material,{cast=true,receive=true}={}){
  const item=new THREE.Mesh(geometry,material);item.castShadow=cast;item.receiveShadow=receive;return item;
}

const worldRoot=new THREE.Group();worldRoot.rotation.y=-.08;scene.add(worldRoot);

// Fixed seed keeps the coastline and paths in place across replays.
let seed=71031;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const tau=2*Math.PI;
const polar=(a,r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];
const facets=[],tints=[];
function triangle(a,b,c,color,shade){
  facets.push(...a,...b,...c);
  const rgb=new THREE.Color(color).multiplyScalar(shade).toArray();
  tints.push(...rgb,...rgb,...rgb);
}
// Build connected rings, from the meadow down to the underside of the crag.
const n=56;
let previous=Array.from({length:n},()=>[0,1.38,0]);
const edge=previous.map((_,i)=>4.46+.15*Math.sin(i*.68)+random()*.32);
for(const [radius,height,jitter,color] of [
  [.17,1.38,0,0x88be65],[.38,1.38,0,0x77b663],[.62,1.38,0,0x63ac62],
  [.86,1.38,0,0x549b56],[1,1.38,.14,0x82bd52],[1.015,1.13,.25,0x367747],
  [.98,.84,.38,0x674653],[.96,.28,.65,0x474261],[.79,-.56,.86,0x313353],
  [.55,-1.16,1.14,0x252447],[.28,-1.98,.86,0x30285c],[0,-2.8,0,0x6357a8]
]){
  const row=edge.map((r,i)=>polar(tau*i/n,r*radius,height+(random()-.5)*jitter));
  row.forEach((v,i)=>{
    const j=(i+1)%n;
    if(radius)triangle(previous[i],row[j],v,color,.68+random()*.54);
    if(radius!==.17)triangle(previous[i],previous[j],row[j],color,.65+random()*.5);
  });
  previous=row;
}
const cliff=new THREE.BufferGeometry();
cliff.setAttribute('position',new THREE.Float32BufferAttribute(facets,3));
cliff.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
cliff.computeVertexNormals();
worldRoot.add(mesh(cliff,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true})));

// Batch small details so the meadow costs one draw call.
function scatter(geometry,count,place){
  const batch=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({flatShading:true}),count);
  for(let i=0;i<count;i++){
    const obj=new THREE.Object3D();
    const color=place(obj,i);
    obj.updateMatrix();batch.setMatrixAt(i,obj.matrix);batch.setColorAt(i,new THREE.Color(color));
  }
  batch.receiveShadow=true;worldRoot.add(batch);return batch;
}
scatter(new THREE.DodecahedronGeometry(1),68,(o,i)=>{
  const a=i*tau/68,h=.35+random()*1.08;
  o.position.set(...polar(a,4.14+random()*.27,1.17-h));
  o.scale.set(.32+random()*.36,h,.47);o.rotation.set(random()*.22,-a,.14);
  return [0x514565,0x423958,0x363654,0x626183][i%4];
});
scatter(new THREE.ConeGeometry(1,1,4),1050,(o,i)=>{
  const a=random()*tau,r=1.28+3.16*Math.sqrt(random()),h=.035+random()**3*.17;
  o.position.set(...polar(a,r,1.36+h*.5));o.scale.set(.033,h,.035);o.rotation.z=random()-.5;
  return [0xb2de64,0x49853d,0x79cb53,0xffdb77,0x318e64][i%5];
});
scatter(new THREE.DodecahedronGeometry(1),56,(o,i)=>{
  const a=random()*tau,s=.08+random()**3*.42;
  o.position.set(...polar(a,4.19+random()*.25,1.38));o.scale.set(s,s*(.6+random()),s*.79);
  o.rotation.y=a;return i%2?0x637681:0x86909b;
});
const glow=color=>new THREE.MeshBasicMaterial({color,toneMapped:false});
const gold=glow(0xffe6a3);
const origin=new THREE.Group();worldRoot.add(origin);
function circle(parent,r,y,material,width=.018){
  const band=mesh(new THREE.TorusGeometry(r,width,6,96),material,{cast:false});
  band.rotation.x=Math.PI/2;band.position.y=y;parent.add(band);return band;
}
const dais=mesh(new THREE.CylinderGeometry(1.13,1.27,.12,12),stoneDark);
dais.position.y=1.43;origin.add(dais);
circle(origin,1.03,1.50,gold);circle(origin,.63,1.51,gold,.009);
const core=mesh(new THREE.OctahedronGeometry(.42),new THREE.MeshStandardMaterial({color:0x62fff3,emissive:0x087a99,flatShading:true}));
core.scale.y=1.75;origin.add(core);
const halo=circle(origin,.69,2.52,gold,.014);
halo.rotation.set(.28,.65,.3);
for(let i=0;i<8;i++){
  const glyph=mesh(new THREE.OctahedronGeometry(.081),gold);
  glyph.position.set(...polar(i*tau/8,.84,1.51));origin.add(glyph);
}
const dust=[];
for(let i=0;i<115;i++)dust.push(...polar(random()*tau,3.8+random()*2.2,random()*5.6-2));
const motes=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(dust,3)),new THREE.PointsMaterial({color:0xffe497,size:.035,transparent:true,opacity:.87}));
worldRoot.add(motes);
const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
function pebble(x,z,s=.16){
  const p=mesh(new THREE.DodecahedronGeometry(s,0),mat(0xcbb37f,.96));p.position.set(x,1.52,z);p.scale.y=.55;p.rotation.y=x*z;worldRoot.add(p);
}
[[-3.2,-1.6,.2],[3.15,-1.35,.17],[2.8,1.65,.13],[-2.9,2.0,.12],[.2,-3.6,.16],[3.4,.3,.12]].forEach(v=>pebble(...v));

function revealable(name){const g=new THREE.Group();g.name=name;g.visible=false;g.userData.reveal=0;worldRoot.add(g);return g;}
const waterGroup=revealable('water-zone');
const lifeGroup=revealable('life-zone');
const machineGroup=revealable('machine-zone');
const mindGroup=revealable('mind-zone');
const fireGroup=revealable('fire-zone');
const magicGroup=revealable('magic-zone');
const eggGroup=revealable('egg-zone');
const meteorGroup=revealable('meteor-zone');

function ribbon(curve,width,material,segments=72){
  const positions=[],uvs=[],indices=[];
  for(let i=0;i<=segments;i++){
    const t=i/segments,p=curve.getPoint(t),tangent=curve.getTangent(t).normalize();
    const side=new THREE.Vector3(-tangent.z,0,tangent.x).normalize().multiplyScalar(width);
    positions.push(p.x+side.x,p.y,p.z+side.z,p.x-side.x,p.y,p.z-side.z);
    uvs.push(0,t,1,t);
    if(i<segments){const a=i*2,b=a+1,c=a+2,d=a+3;indices.push(a,c,b,c,d,b);}
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();
  return mesh(geometry,material,{cast:false});
}

const riverCurve=new THREE.CatmullRomCurve3([
  new THREE.Vector3(-2.25,1.47,-3.95),new THREE.Vector3(-2.05,1.47,-2.65),new THREE.Vector3(-1.3,1.47,-1.5),
  new THREE.Vector3(-1.45,1.47,-.25),new THREE.Vector3(-.75,1.47,.78),new THREE.Vector3(-1.15,1.47,2.35)
]);
const river=ribbon(riverCurve,.39,waterMat);waterGroup.add(river);
const pond=mesh(new THREE.CircleGeometry(1.35,48),waterMat,{cast:false});pond.rotation.x=-Math.PI/2;pond.position.set(-1.18,1.48,2.27);pond.scale.y=.64;waterGroup.add(pond);
const spring=mesh(new THREE.CylinderGeometry(.62,.73,.16,32),waterMat,{cast:false});spring.position.set(-2.25,1.47,-3.5);waterGroup.add(spring);
for(let i=0;i<12;i++){
  const rock=mesh(new THREE.DodecahedronGeometry(.13+(i%3)*.035,0),stoneDark);
  const t=i/11,p=riverCurve.getPoint(t);rock.position.set(p.x+(i%2?.42:-.42),1.54,p.z);rock.scale.y=.6;waterGroup.add(rock);
}

const trees=[];
function tree(x,z,scale=1,tone=0){
  const g=new THREE.Group();g.position.set(x,1.42,z);g.scale.setScalar(scale);
  const trunk=mesh(new THREE.CylinderGeometry(.11,.16,.72,8),woodDark);trunk.position.y=.36;g.add(trunk);
  const crownA=mesh(new THREE.IcosahedronGeometry(.48,1),tone?leafLight:leaf);crownA.position.set(0,.92,0);crownA.scale.set(1,.92,1);g.add(crownA);
  const crownB=mesh(new THREE.IcosahedronGeometry(.34,1),tone?leaf:leafLight);crownB.position.set(.2,1.05,.03);g.add(crownB);
  lifeGroup.add(g);trees.push(g);
}
[
  [-3.05,-2.25,.85,0],[-2.7,-1.2,1.05,1],[-2.55,.15,.92,0],[-2.75,1.25,.8,1],[-2.45,2.25,1.02,0],
  [-.85,-2.2,.76,1],[-.55,-1.25,.88,0],[-2.0,3.0,.72,1],[-3.35,.55,.72,0]
].forEach(v=>tree(...v));

for(let i=0;i<18;i++){
  const side=i%2?-1:1,t=i/17,p=riverCurve.getPoint(t);
  const reed=mesh(new THREE.CylinderGeometry(.018,.025,.3+(i%4)*.06,5),leafLight);
  reed.position.set(p.x+side*(.5+(i%3)*.08),1.58,p.z+(i%2)*.12);reed.rotation.z=side*.1;lifeGroup.add(reed);
}

function gableRoof(width,depth,height,material){
  const w=width/2,d=depth/2,h=height;
  const vertices=new Float32Array([-w,0,-d,w,0,-d,-w,0,d,w,0,d,0,h,-d,0,h,d]);
  const indices=[0,1,4,2,5,3,0,4,5,0,5,2,1,3,5,1,5,4,0,2,3,0,3,1];
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  return mesh(geometry,material);
}

function building({x,z,width=.9,depth=1.05,height=.7,wall=plaster,roofMat=roof,rotation=0}){
  const g=new THREE.Group();g.position.set(x,1.42,z);g.rotation.y=rotation;
  const body=mesh(new THREE.BoxGeometry(width,height,depth),wall);body.position.y=height/2;g.add(body);
  const cap=gableRoof(width+0.18,depth+0.18,.42,roofMat);cap.position.y=height;g.add(cap);
  const door=mesh(new THREE.BoxGeometry(.2,.36,.035),woodDark);door.position.set(0,.18,depth/2+.02);g.add(door);
  const windowMat=new THREE.MeshStandardMaterial({color:0xf4c875,emissive:0x7e4a1d,emissiveIntensity:.8,roughness:.5});
  const win=mesh(new THREE.BoxGeometry(.18,.18,.04),windowMat,{cast:false});win.position.set(width*.27,height*.58,depth/2+.025);g.add(win);
  return g;
}

const workshop=building({x:.2,z:-.4,width:1.35,depth:1.5,height:.9,wall:wood,roofMat:roof,rotation:-.06});machineGroup.add(workshop);
const chimney=mesh(new THREE.CylinderGeometry(.13,.16,1.15,8),stoneDark);chimney.position.set(.64,2.05,-.72);machineGroup.add(chimney);
const smoke=[];
for(let i=0;i<3;i++){const puff=mesh(new THREE.IcosahedronGeometry(.13+i*.045,1),new THREE.MeshStandardMaterial({color:0xb8b4a6,transparent:true,opacity:.45}),{cast:false});puff.position.set(.64,2.7+i*.28,-.72);machineGroup.add(puff);smoke.push(puff);}
for(let i=0;i<5;i++){const log=mesh(new THREE.CylinderGeometry(.07,.07,.58,7),woodDark);log.rotation.z=Math.PI/2;log.position.set(.85+(i%2)*.16,1.52,-1.32+Math.floor(i/2)*.14);machineGroup.add(log);}

const wheelAssembly=new THREE.Group();wheelAssembly.position.set(-.62,1.9,-.1);wheelAssembly.rotation.y=Math.PI/2;machineGroup.add(wheelAssembly);
const wheelSpinner=new THREE.Group();wheelAssembly.add(wheelSpinner);
const wheel=mesh(new THREE.TorusGeometry(.61,.09,8,32),woodDark);wheelSpinner.add(wheel);
const hub=mesh(new THREE.CylinderGeometry(.14,.14,.22,10),wood);hub.rotation.x=Math.PI/2;wheelSpinner.add(hub);
for(let i=0;i<8;i++){const spoke=mesh(new THREE.BoxGeometry(.07,1.12,.06),wood);spoke.rotation.z=i*Math.PI/4;wheelSpinner.add(spoke);}
const axle=mesh(new THREE.CylinderGeometry(.08,.08,1.45,10),woodDark);axle.rotation.z=Math.PI/2;axle.position.set(-.12,0,0);wheelAssembly.add(axle);

const roads=[];
function path(points,width=.18){
  const curve=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,1.46,z)));
  const p=ribbon(curve,width,pathMat,36);mindGroup.add(p);roads.push(p);return p;
}
path([[.45,.45],[.7,.9],[.95,1.35],[1.05,1.75]],.14);
path([[1.05,1.72],[1.75,1.65],[2.15,2.15]],.12);
path([[.95,1.5],[.35,1.8],[-.15,2.2]],.11);

const homes=[
  building({x:.78,z:1.4,width:.72,depth:.8,height:.58,rotation:.14}),
  building({x:1.62,z:1.72,width:.62,depth:.7,height:.53,wall:mat(0xb99362,.92),rotation:-.16}),
  building({x:.12,z:2.13,width:.66,depth:.72,height:.55,wall:mat(0xc4a878,.92),rotation:.18})
];homes.forEach(h=>mindGroup.add(h));

const field=new THREE.Group();field.position.set(2.35,1.48,2.3);field.rotation.y=-.18;mindGroup.add(field);
const fieldBase=mesh(new THREE.BoxGeometry(1.25,.08,1.05),mat(0x8e6538,.98),{cast:false});field.add(fieldBase);
for(let i=0;i<5;i++){const row=mesh(new THREE.BoxGeometry(.08,.11,.87),crop);row.position.set(-.43+i*.215,.09,0);field.add(row);}
for(let i=0;i<3;i++){const fence=mesh(new THREE.CylinderGeometry(.025,.035,.45,6),woodDark);fence.position.set(-.62+i*.62,.24,-.55);field.add(fence);}

const villageWell=mesh(new THREE.CylinderGeometry(.23,.26,.26,14),stoneDark);villageWell.position.set(.92,1.61,2.32);mindGroup.add(villageWell);
const wellWater=mesh(new THREE.CircleGeometry(.18,18),waterMat,{cast:false});wellWater.rotation.x=-Math.PI/2;wellWater.position.set(.92,1.75,2.32);mindGroup.add(wellWater);

// FIRE — a restrained high-ground fissure that upgrades nearby systems.
const emberMat=new THREE.MeshStandardMaterial({color:0xd9552d,emissive:0x8d210f,emissiveIntensity:1.35,roughness:.72});
const charMat=mat(0x3d3027,.98);
const firePatch=mesh(new THREE.CircleGeometry(1.05,32),charMat,{cast:false});firePatch.rotation.x=-Math.PI/2;firePatch.position.set(2.78,1.445,-1.65);firePatch.scale.z=.68;fireGroup.add(firePatch);
const fissureCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(2.15,1.48,-1.95),new THREE.Vector3(2.58,1.49,-1.6),new THREE.Vector3(2.95,1.49,-1.78),new THREE.Vector3(3.43,1.48,-1.42)]);
fireGroup.add(ribbon(fissureCurve,.055,emberMat,24));
for(let i=0;i<9;i++){
  const a=(i/9)*Math.PI*2,r=.58+(i%2)*.16,rock=mesh(new THREE.DodecahedronGeometry(.14+(i%3)*.035,0),charMat);
  rock.position.set(2.78+Math.cos(a)*r,1.56,-1.67+Math.sin(a)*r*.66);rock.scale.y=.72;fireGroup.add(rock);
}
const embers=[];
for(let i=0;i<7;i++){const e=mesh(new THREE.IcosahedronGeometry(.035+(i%2)*.018,0),emberMat,{cast:false});e.position.set(2.45+(i%4)*.2,1.62+(i%3)*.08,-1.82+(i%2)*.28);fireGroup.add(e);embers.push(e);}
const burntTrees=new THREE.Group();worldRoot.add(burntTrees);burntTrees.visible=false;
[[-3.05,-2.25,.72],[-2.55,.15,.62],[-.85,-2.2,.58]].forEach(([x,z,h])=>{const trunk=mesh(new THREE.CylinderGeometry(.05,.11,h,7),charMat);trunk.position.set(x,1.44+h/2,z);trunk.rotation.z=.08;burntTrees.add(trunk);const branch=mesh(new THREE.CylinderGeometry(.025,.04,.35,6),charMat);branch.position.set(x+.1,1.63+h*.45,z);branch.rotation.z=-.75;burntTrees.add(branch);});

const steamGroup=new THREE.Group();worldRoot.add(steamGroup);steamGroup.visible=false;
const steamPuffs=[];
for(let i=0;i<5;i++){const p=mesh(new THREE.IcosahedronGeometry(.13+i*.016,1),new THREE.MeshStandardMaterial({color:0xd9e3dc,transparent:true,opacity:.32}),{cast:false});p.position.set(-.08+i*.13,1.7+i*.17,-.1+i*.05);steamGroup.add(p);steamPuffs.push(p);}

const forgeUpgrade=new THREE.Group();machineGroup.add(forgeUpgrade);
const furnace=mesh(new THREE.BoxGeometry(.46,.48,.5),stoneDark);furnace.position.set(.72,1.69,-.08);forgeUpgrade.add(furnace);
const furnaceMouth=mesh(new THREE.CircleGeometry(.13,16),emberMat,{cast:false});furnaceMouth.position.set(.72,1.7,.177);forgeUpgrade.add(furnaceMouth);
const forgeBand=mesh(new THREE.BoxGeometry(1.48,.1,1.62),mat(0x71513b,.9));forgeBand.position.set(.2,2.25,-.4);forgeUpgrade.add(forgeBand);

const pumpUpgrade=new THREE.Group();machineGroup.add(pumpUpgrade);
const metal=mat(0x707b78,.55,.22);
for(const [x,z,h] of [[-.62,.62,.74],[-.28,.72,.56]]){const pipe=mesh(new THREE.CylinderGeometry(.075,.075,h,10),metal);pipe.position.set(x,1.46+h/2,z);pumpUpgrade.add(pipe);const cap=mesh(new THREE.TorusGeometry(.18,.055,8,18,Math.PI),metal);cap.rotation.x=Math.PI/2;cap.position.set(x+.18,1.46+h,z);pumpUpgrade.add(cap);}

// MAGIC — geology first, restrained emissive accents second.
const crystalMat=new THREE.MeshStandardMaterial({color:0xb35aff,emissive:0x6a24b6,emissiveIntensity:.42,roughness:.44,metalness:.08});
const crystalLightMat=new THREE.MeshStandardMaterial({color:0xff9aff,emissive:0x514777,emissiveIntensity:.34,roughness:.38});
function crystalCluster(parent,x,z,scale=1,material=crystalMat){
  const g=new THREE.Group();g.position.set(x,1.46,z);g.scale.setScalar(scale);
  [[0,0,.82,0],[-.23,.08,.55,-.14],[.25,.06,.48,.18],[.06,-.18,.36,.08]].forEach(([cx,cz,h,rot],i)=>{const c=mesh(new THREE.ConeGeometry(.19-(i*.012),h,5),i%2?crystalLightMat:material);c.position.set(cx,h/2,cz);c.rotation.z=rot;g.add(c);});
  parent.add(g);return g;
}
const mainCrystals=crystalCluster(magicGroup,3.2,.55,1.05);
for(let i=0;i<5;i++){const vein=mesh(new THREE.BoxGeometry(.52,.035,.05),crystalMat,{cast:false});vein.position.set(2.75+(i%2)*.42,1.49,.15+i*.19);vein.rotation.y=.3+(i%3)*.45;magicGroup.add(vein);}
const crystalMachineUpgrade=new THREE.Group();machineGroup.add(crystalMachineUpgrade);
crystalCluster(crystalMachineUpgrade,.76,-.78,.48);
for(let i=0;i<3;i++){const conduit=mesh(new THREE.CylinderGeometry(.025,.025,.72,7),crystalMat);conduit.rotation.z=Math.PI/2;conduit.position.set(.32,1.83+i*.18,-1.18);crystalMachineUpgrade.add(conduit);}
const arcaneSettlementUpgrade=new THREE.Group();mindGroup.add(arcaneSettlementUpgrade);
crystalCluster(arcaneSettlementUpgrade,.78,1.4,.24);crystalCluster(arcaneSettlementUpgrade,.12,2.13,.2);
const enchantedForestUpgrade=new THREE.Group();lifeGroup.add(enchantedForestUpgrade);
crystalCluster(enchantedForestUpgrade,-2.55,.15,.28);crystalCluster(enchantedForestUpgrade,-2.45,2.25,.22);

// EGG — one nest that changes state or is replaced by a simple creature.
const nest=new THREE.Group();eggGroup.add(nest);nest.position.set(-1.05,1.48,3.05);nest.rotation.y=-.12;
for(let i=0;i<12;i++){const twig=mesh(new THREE.CylinderGeometry(.025,.035,.58,6),woodDark);twig.rotation.z=Math.PI/2;twig.rotation.y=(i/12)*Math.PI*2;twig.position.set(Math.cos(i/12*Math.PI*2)*.28,.08,Math.sin(i/12*Math.PI*2)*.22);nest.add(twig);}
const eggShell=new THREE.MeshStandardMaterial({color:0xd9caa2,roughness:.72});
const egg=mesh(new THREE.SphereGeometry(.31,24,18),eggShell);egg.scale.set(.82,1.28,.82);egg.position.y=.4;nest.add(egg);
const eggCracks=[];
for(let i=0;i<3;i++){const crack=mesh(new THREE.BoxGeometry(.025,.2,.018),charMat);crack.position.set(-.1+i*.1,.45,.255);crack.rotation.z=(i-1)*.5;nest.add(crack);eggCracks.push(crack);}
const heatedEgg=mesh(new THREE.TorusGeometry(.43,.055,8,24),emberMat,{cast:false});heatedEgg.rotation.x=Math.PI/2;heatedEgg.position.set(-1.05,1.54,3.05);eggGroup.add(heatedEgg);
const aquaticEgg=mesh(new THREE.TorusGeometry(.52,.06,8,24),waterMat,{cast:false});aquaticEgg.rotation.x=Math.PI/2;aquaticEgg.position.set(-1.05,1.52,3.05);aquaticEgg.scale.z=.74;eggGroup.add(aquaticEgg);
const magicalEgg=crystalCluster(eggGroup,-1.05,3.05,.42);
const hatchery=new THREE.Group();eggGroup.add(hatchery);
for(let i=0;i<8;i++){const a=(i/8)*Math.PI*2,post=mesh(new THREE.CylinderGeometry(.025,.035,.48,6),woodDark);post.position.set(-1.05+Math.cos(a)*.63,1.69,3.05+Math.sin(a)*.48);hatchery.add(post);}

const creature=new THREE.Group();eggGroup.add(creature);creature.position.set(-1.05,1.58,3.05);
const creatureMat=mat(0x6f8351,.88);
const creatureBody=mesh(new THREE.IcosahedronGeometry(.34,1),creatureMat);creatureBody.scale.set(1.25,.72,.82);creature.add(creatureBody);
const creatureHead=mesh(new THREE.IcosahedronGeometry(.2,1),creatureMat);creatureHead.position.set(.42,.12,0);creature.add(creatureHead);
const tail=mesh(new THREE.ConeGeometry(.09,.55,7),creatureMat);tail.rotation.z=-Math.PI/2;tail.position.set(-.48,0,0);creature.add(tail);
const wings=[];for(const side of [-1,1]){const wing=mesh(new THREE.ConeGeometry(.26,.62,3),mat(0x86584e,.84));wing.rotation.z=side*.85;wing.position.set(-.03,.24,side*.23);creature.add(wing);wings.push(wing);}

// METEOR — one animated strike, then a persistent high-ground crater.
const crater=new THREE.Group();meteorGroup.add(crater);crater.position.set(1.1,1.48,-3.05);crater.visible=false;
const craterFloor=mesh(new THREE.CircleGeometry(.82,32),charMat,{cast:false});craterFloor.rotation.x=-Math.PI/2;crater.add(craterFloor);
for(let i=0;i<14;i++){const a=(i/14)*Math.PI*2,rock=mesh(new THREE.DodecahedronGeometry(.15+(i%3)*.05,0),i%3?stoneDark:charMat);rock.position.set(Math.cos(a)*.78,.05,Math.sin(a)*.58);rock.scale.y=.65;crater.add(rock);}
const meteorStone=mesh(new THREE.DodecahedronGeometry(.26,1),mat(0x393c42,.64,.18));meteorStone.position.set(.08,.16,-.06);crater.add(meteorStone);
const craterLake=mesh(new THREE.CircleGeometry(.62,32),waterMat,{cast:false});craterLake.rotation.x=-Math.PI/2;craterLake.position.y=.035;crater.add(craterLake);
const craterCrystal=crystalCluster(crater,.05,-.04,.5);craterCrystal.position.y=.02;
const observatory=building({x:1.95,z:-2.75,width:.62,depth:.68,height:.52,wall:mat(0x8c8b7d,.8),roofMat:mat(0x56646b,.66),rotation:.15});meteorGroup.add(observatory);
const lens=mesh(new THREE.CylinderGeometry(.09,.13,.65,10),metal);lens.rotation.z=Math.PI/2.8;lens.position.set(1.85,2.35,-2.75);meteorGroup.add(lens);
const starEngine=crystalCluster(machineGroup,.92,-1.15,.38,mat(0x786349,.48,.36));

const meteorFlight=new THREE.Group();worldRoot.add(meteorFlight);meteorFlight.visible=false;
const flyingRock=mesh(new THREE.DodecahedronGeometry(.24,1),mat(0x494348,.62,.18));meteorFlight.add(flyingRock);
const meteorGlow=mesh(new THREE.IcosahedronGeometry(.34,1),new THREE.MeshBasicMaterial({color:0xf19a55,transparent:true,opacity:.34}),{cast:false,receive:false});meteorFlight.add(meteorGlow);
const shock=mesh(new THREE.TorusGeometry(.72,.045,8,40),new THREE.MeshBasicMaterial({color:0xe5c08a,transparent:true,opacity:.6}),{cast:false,receive:false});shock.rotation.x=Math.PI/2;shock.position.set(1.1,1.56,-3.05);shock.visible=false;worldRoot.add(shock);
const meteorState={active:false,progress:0,impactAge:0};

const groups={water:waterGroup,life:lifeGroup,machine:machineGroup,mind:mindGroup,fire:fireGroup,magic:magicGroup,egg:eggGroup,meteor:meteorGroup};
function show(group,visible){
  if(visible&&!group.visible){group.visible=true;group.userData.reveal=.001;group.scale.setScalar(.001);}
  if(!visible){group.visible=false;group.userData.reveal=0;}
}

function update(world){
  origin.visible=world.order.length===0;
  const has=id=>world.order.includes(id);
  const before=(a,b)=>has(a)&&has(b)&&world.order.indexOf(a)<world.order.indexOf(b);
  Object.entries(groups).forEach(([id,group])=>show(group,has(id)));

  const features=world.features;
  const machineType=world.systems.machine.type;
  const vegetationType=world.systems.vegetation.type;
  const creatureType=world.systems.creature.type;
  const waterType=world.systems.water.type;

  wheelAssembly.visible=has('machine')&&has('water')&&before('water','machine');
  pumpUpgrade.visible=has('machine')&&has('water')&&before('machine','water');
  const forged=has('machine')&&has('fire')&&(features.has('forge')||machineType.includes('forge')||machineType.includes('steam'));
  forgeUpgrade.visible=forged;chimney.visible=forged;smoke.forEach(p=>p.visible=forged);
  steamGroup.visible=has('water')&&has('fire');
  crystalMachineUpgrade.visible=has('machine')&&has('magic');
  arcaneSettlementUpgrade.visible=has('mind')&&has('magic');
  enchantedForestUpgrade.visible=has('life')&&has('magic');
  starEngine.visible=has('machine')&&has('meteor');

  roads.forEach(road=>road.visible=has('mind')&&(has('machine')||features.has('roads')));
  field.visible=has('mind')&&(has('life')||features.has('farmland'));
  homes[1].visible=world.systems.settlement.level>1||has('machine');
  homes[2].visible=world.systems.settlement.level>1||has('life');

  if(has('magic')&&before('life','magic')){leaf.color.setHex(0x455396);leafLight.color.setHex(0xf289b9);}
  else if(has('magic')&&before('magic','life')){leaf.color.setHex(0x496f58);leafLight.color.setHex(0x7e9874);}
  else if(vegetationType.includes('alien')){leaf.color.setHex(0x60735c);leafLight.color.setHex(0xa28496);}
  else if(vegetationType.includes('magic')||vegetationType.includes('crystal')||vegetationType.includes('sacred')){leaf.color.setHex(0x247468);leafLight.color.setHex(0x87967b);}
  else if(has('fire')&&before('fire','life')){leaf.color.setHex(0x67713b);leafLight.color.setHex(0x9a7a3e);}
  else{leaf.color.setHex(0x527d35);leafLight.color.setHex(0x759b42);}
  const forestBurned=before('life','fire');
  burntTrees.visible=forestBurned;
  trees.forEach((tree,i)=>tree.visible=!(forestBurned&&i%3===0));

  const hatched=['fire_creature','amphibious_hatchling','amphibious_species','dragon','engineered_species'].includes(creatureType);
  nest.visible=!hatched;creature.visible=hatched;
  heatedEgg.visible=!hatched&&has('fire');
  aquaticEgg.visible=!hatched&&has('water');
  magicalEgg.visible=!hatched&&has('magic');
  hatchery.visible=!hatched&&has('mind');
  eggCracks.forEach(crack=>crack.visible=creatureType!=='mysterious_egg');
  wings.forEach(wing=>wing.visible=creatureType==='dragon');
  creatureMat.color.setHex(creatureType.includes('fire')||creatureType==='dragon'?0x8e5038:creatureType.includes('amphibious')?0x4d786b:0x6f8351);
  eggShell.color.setHex(has('magic')?0xb5acc2:has('water')?0xbac7b1:has('fire')?0xd4ad7a:0xd9caa2);

  if(has('meteor')&&!meteorState.active&&!meteorGroup.userData.impacted){
    meteorState.active=true;meteorState.progress=0;meteorState.impactAge=0;meteorFlight.visible=true;crater.visible=false;shock.visible=false;
  }
  if(!has('meteor')){meteorState.active=false;meteorGroup.userData.impacted=false;meteorFlight.visible=false;crater.visible=false;shock.visible=false;}
  craterLake.visible=before('meteor','water');
  craterCrystal.visible=has('meteor')&&has('magic');
  observatory.visible=has('meteor')&&has('mind');lens.visible=observatory.visible;
}

const clock=new THREE.Clock();
function animate(){
  const elapsed=clock.getElapsedTime();
  const tSky=quiet?0:elapsed;
  core.position.y=2.53+.09*Math.sin(tSky*1.8);
  core.rotation.y=tSky*.85;
  motes.rotation.y=tSky*.055;
  motes.position.y=.12*Math.sin(tSky);
  worldRoot.rotation.y=-.08+.085*Math.sin(tSky*.26);
  waterMat.opacity=.9+Math.sin(elapsed*1.2)*.035;
  if(wheelAssembly.visible)wheelSpinner.rotation.z-=.012;
  smoke.forEach((p,i)=>{p.position.y=2.7+i*.28+Math.sin(elapsed*1.15+i)*.06;p.material.opacity=.36+Math.sin(elapsed*.8+i)*.08;});
  steamPuffs.forEach((p,i)=>{p.position.y=1.7+i*.17+Math.sin(elapsed*1.25+i)*.08;p.material.opacity=.22+Math.sin(elapsed*.9+i)*.08;});
  embers.forEach((e,i)=>{e.position.y=1.62+(i%3)*.08+Math.sin(elapsed*2+i)*.035;});
  mainCrystals.rotation.y=Math.sin(elapsed*.35)*.025;
  creature.position.y=1.58+Math.sin(elapsed*2.1)*.025;
  if(meteorState.active){
    meteorState.progress=Math.min(1,meteorState.progress+.024);
    const t=meteorState.progress,ease=t*t;
    meteorFlight.position.lerpVectors(new THREE.Vector3(-4.5,9,-8),new THREE.Vector3(1.1,1.72,-3.05),ease);
    meteorFlight.rotation.x+=.09;meteorFlight.rotation.z+=.07;
    if(t>=1){meteorState.active=false;meteorState.impactAge=.001;meteorFlight.visible=false;crater.visible=true;meteorGroup.userData.impacted=true;shock.visible=true;shock.scale.setScalar(.2);}
  }
  if(meteorState.impactAge>0&&meteorState.impactAge<1){meteorState.impactAge+=.035;shock.scale.setScalar(.2+meteorState.impactAge*1.8);shock.material.opacity=Math.max(0,.6*(1-meteorState.impactAge));if(meteorState.impactAge>=1)shock.visible=false;}
  Object.values(groups).forEach(group=>{if(group.visible&&group.userData.reveal<1){group.userData.reveal=Math.min(1,group.userData.reveal+.045);const s=1-Math.pow(1-group.userData.reveal,3);group.scale.setScalar(s);}});
  renderer.render(scene,camera);requestAnimationFrame(animate);
}

function resize(){
  const width=mount.clientWidth||640,height=mount.clientHeight||640,aspect=width/height,span=Math.max(4.52,5.25/aspect);
  camera.left=-span*aspect;camera.right=span*aspect;camera.top=span;camera.bottom=-span;camera.updateProjectionMatrix();
  renderer.setSize(width,height,false);
}
new ResizeObserver(resize).observe(mount);resize();animate();

window.WorldforgeScene={update};
// Paint the distant sky only when its viewport changes.
const sky=document.createElement('canvas');
sky.className='sky';sky.setAttribute('aria-hidden','true');document.body.prepend(sky);
function paintSky(){
  const ctx=sky.getContext('2d'),w=sky.clientWidth,h=sky.clientHeight;
  const density=Math.min(devicePixelRatio,2);
  sky.width=w*density;sky.height=h*density;ctx.scale(density,density);
  let state=763;
  const rand=()=>((state=Math.imul(state,16807)>>>0)/4294967296);
  const gradient=ctx.createLinearGradient(0,0,0,h);
  ['#060c20','#162655','#344981','#916799','#f59c87','#342f60','#12142c','#070c19','#070b17'].forEach((v,i)=>gradient.addColorStop(i/8,v));
  ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  function haze(x,y,rx,ry,c){
    ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  haze(w*.44,h*.37,w*.48,h*.36,'#37d5fd9a');
  const mx=w*.81,my=h*.207,r=Math.min(w*.058,h*.064);
  haze(mx,my,r*3.5,r*3.5,'#ffb8b166');
  for(let i=0;i<w*.67;i++){
    const x=rand()*w,y=rand()*h*.46,s=rand()**6*1.6+.38;
    ctx.fillStyle='rgba(243,248,255,'+(.22+rand()*.78)+')';ctx.fillRect(x,y,s,s);
    if(i%36===0){ctx.fillRect(x-3,y,7,.8);ctx.fillRect(x,y-4,.8,9);haze(x,y,9,9,'#a6dfff80')}
  }
  ctx.beginPath();ctx.arc(mx,my,r,0,tau);
  const moon=ctx.createLinearGradient(0,my-r,0,my+r);moon.addColorStop(0,'#fff5cd');moon.addColorStop(1,'#ffb3ae11');
  ctx.fillStyle=moon;ctx.fill();
  ctx.strokeStyle='#ffddb977';ctx.lineWidth=.85;
  ctx.beginPath();ctx.ellipse(mx,my,r*1.75,r*.24,-.39,0,tau);ctx.stroke();
  // Subdivide each mountain ridge at several scales.
  function ridge(x,y,end,alt,spread){
    if(end-x<2){ctx.lineTo(end,alt);return}
    const mid=(x+end)/2,m=(y+alt)/2+(rand()-.5)*spread;
    ridge(x,y,mid,m,spread*.56);ridge(mid,m,end,alt,spread*.56);
  }
  ['#635588','#443e70','#262952','#141a37','#0a1024'].forEach((color,i)=>{
    const y=h*(.41+.062*i);
    ctx.beginPath();ctx.moveTo(0,h);ctx.lineTo(0,y);
    let last=y;
    for(let k=1;k<=12;k++){
      const high=y+h*(.12*Math.sin(k*Math.PI/12)-rand()*.14);
      ridge((k-1)*w/12,last,k*w/12,high,h*.09);last=high;
    }
    ctx.lineTo(w,h);ctx.fillStyle=color;ctx.fill();
    if(i<4)for(let k=0;k<23;k++)haze(w*rand(),y+h*.07*rand(),w*.22,h*.028,'#efaaff24');
  });
  const fade=ctx.createLinearGradient(0,h*.41,0,h*.8);
  fade.addColorStop(0,'#070c1900');fade.addColorStop(1,'#070c19');
  ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
}
new ResizeObserver(paintSky).observe(sky);

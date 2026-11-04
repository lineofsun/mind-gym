// T16 original body and CC0 rig, with original clothing/hair additions only.
const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const root=path.resolve(__dirname,'../../..');
const req=createRequire(fs.realpathSync(path.join(root,'web/node_modules/@gltf-transform/cli/package.json')));
const {NodeIO}=req('@gltf-transform/core'),ext=req('@gltf-transform/extensions'),f=req('@gltf-transform/functions'),mo=req('meshoptimizer');
const count=d=>d.getRoot().listMeshes().reduce((a,m)=>a+m.listPrimitives().reduce((b,p)=>b+p.getIndices().getCount()/3,0),0);
function wardrobe(doc,id){
 const r=doc.getRoot(),buffer=r.listBuffers()[0],mesh=r.listMeshes().find(m=>m.getName()==='BabyBody');
 const srgb=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
 const mat=(name,hex)=>doc.createMaterial(name).setBaseColorFactor([...hex.match(/\w\w/g).map(x=>srgb(parseInt(x,16)/255)),1]).setRoughnessFactor(.95);
 const yoga=id==='trainer_yoga',free=id==='trainer_free';
 const shirt=mat('Original trainer top',id==='trainer_upper'?'f5f3ee':free?'25272b':'929498'),black=mat('Original charcoal shorts','25272b'),white=mat('Original white socks','fffaf0'),hair=mat('Original simple hair',free?'292527':'62483b');
 const skin=r.listMaterials().find(m=>m.getName()==='Milk peach skin');
 for(const p of mesh.listPrimitives()){
  const name=p.getAttribute('POSITION').getName();
  if(['Tummy','Sleeve'].includes(name))p.setMaterial(shirt);
  if(name==='Romper'||(yoga&&name==='Short leg'))p.setMaterial(black);
  if(name==='Bootie')p.setMaterial(yoga?skin:black);
  if(name==='Hair tuft')mesh.removePrimitive(p);
 }
 function sphere(name,c,s,material,joint,cap=false){
  const segments=28,rings=16,p=[],n=[],j=[],w=[],idx=[];
  for(let row=0;row<=rings;row++)for(let col=0;col<=segments;col++){
   const theta=2*Math.PI*col/segments;
   const edge=1.53-.52*Math.sin(theta);
   const phi=(cap?edge:Math.PI)*row/rings;
   const unit=[Math.sin(phi)*Math.cos(theta),Math.cos(phi),Math.sin(phi)*Math.sin(theta)];
   p.push(...unit.map((v,k)=>c[k]+v*s[k]));const normal=unit.map((v,k)=>v/s[k]),len=Math.hypot(...normal);n.push(...normal.map(v=>v/len));j.push(joint,0,0,0);w.push(1,0,0,0);
   if(row<rings&&col<segments){const a=row*(segments+1)+col,b=a+segments+1;if(row>0)idx.push(a,a+1,b);if(cap||row<rings-1)idx.push(a+1,b+1,b);}
  }
  const acc=(type,array)=>doc.createAccessor(name).setType(type).setArray(array).setBuffer(buffer);
  mesh.addPrimitive(doc.createPrimitive().setAttribute('POSITION',acc('VEC3',new Float32Array(p))).setAttribute('NORMAL',acc('VEC3',new Float32Array(n))).setAttribute('JOINTS_0',acc('VEC4',new Uint16Array(j))).setAttribute('WEIGHTS_0',acc('VEC4',new Float32Array(w))).setIndices(acc('SCALAR',new Uint16Array(idx))).setMaterial(material));
 }
 sphere('Hair cap',[0,.491,.005],[.209,.199,.182],hair,6,true);
 for(const side of [-1,1]){
  const arm=side===1?4:5,leg=side===1?1:2;
  if(yoga){
   sphere('Bob side',[side*.180,.484,-.043],[.044,.126,.133],hair,6);
  }else{
   sphere('Shorts leg',[side*.073,.157,-.023],[.046,.038,.048],black,leg);
   sphere('Sock',[side*.073,.074,-.015],[.041,.025,.043],free?black:white,leg);
  }
  if(free)sphere('Wrist band',[side*.173,.287,-.017],[.014,.037,.039],black,arm);
 }
 // T18: closed solid gray top; no separate chest panels.
}
(async()=>{
 await Promise.all([mo.MeshoptEncoder.ready,mo.MeshoptDecoder.ready,mo.MeshoptSimplifier.ready]);
 const io=new NodeIO().registerExtensions(ext.ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':mo.MeshoptEncoder,'meshopt.decoder':mo.MeshoptDecoder});
 const source=path.join(fs.readFileSync(path.join(root,'docs/qa/T16/download-path.txt'),'utf8').trim(),'kenney/Models/GLB format/character-male-a.glb');
 const base=JSON.parse(fs.readFileSync(path.join(root,'docs/qa/T16/model-report-baby.json'),'utf8'))[0],reports=[];
 for(const id of ['trainer_lower','trainer_upper','trainer_free','trainer_yoga','visitor_base'])for(const lod of [0,1]){
  const doc=await io.read(source),r=doc.getRoot();require('./baby-mesh.cjs')(doc);if(id!=='visitor_base')wardrobe(doc,id);
  // Scale every head-weighted vertex around the source rig neck pivot.
  const neck=[0,.34325,-.0023612226];
  for(const p of r.listMeshes().find(m=>m.getName()==='BabyBody').listPrimitives()){const pos=p.getAttribute('POSITION'),j=p.getAttribute('JOINTS_0');for(let v=0;v<pos.getCount();v++)if(j.getElement(v,[])[0]===6)pos.setElement(v,pos.getElement(v,[]).map((x,k)=>neck[k]+(x-neck[k])*.8));}
  for(const a of r.listAnimations())if(!['idle','walk'].includes(a.getName()))a.dispose();
  for(const n of r.listNodes())if(n.getMesh())n.setExtras({mindGymShading:'soft-toon'});
  const scene=r.listScenes()[0],relativeToT16=.7,scale=base.scale*relativeToT16,parent=doc.createNode('TrainerBaby').setScale([scale,scale,scale]).setTranslation([0,-base.sourceBounds.min[1]*scale,0]).setExtras({body:'T16',relativeToT16,headScale:.8});
  for(const child of scene.listChildren()){scene.removeChild(child);parent.addChild(child);}scene.addChild(parent);
  await doc.transform(f.dedup(),f.prune(),f.weld(),f.resample());
  if(lod===1)for(const error of [.005,.02,.08,.2]){if(count(doc)<=7000)break;await doc.transform(f.simplify({simplifier:mo.MeshoptSimplifier,ratio:6700/count(doc),error,lockBorder:false}));}
  // All parts use one skin and one coordinate space. Merge by material, retaining joint weights.
  const body=r.listMeshes().find(m=>m.getName()==='BabyBody'),groups=new Map();
  for(const prim of body.listPrimitives()){
   prim.setAttribute('TEXCOORD_0',null); // Solid-color materials have no texture coordinates.
   const material=prim.getMaterial();if(!groups.has(material))groups.set(material,[]);groups.get(material).push(prim);
  }
  for(const prims of groups.values())if(prims.length>1){const joined=f.joinPrimitives(prims);for(const prim of prims){body.removePrimitive(prim);prim.dispose();}body.addPrimitive(joined);}
  await doc.transform(f.prune());
  await doc.transform(f.meshopt({encoder:mo.MeshoptEncoder,level:'high',quantizePosition:16,quantizeNormal:12,quantizeWeight:12}));
  const file=path.join(__dirname,'candidate',id,`lod${lod}.glb`);fs.mkdirSync(path.dirname(file),{recursive:true});await io.write(file,doc);
  const report={id,lod,triangles:count(doc),bytes:fs.statSync(file).size,scale,relativeToT16,headScale:.8,clips:r.listAnimations().map(a=>a.getName()),textures:r.listTextures().length};
  if(report.triangles>(lod?7000:20000)||report.bytes>1500000)throw Error('Budget exceeded');reports.push(report);
 }
 fs.writeFileSync(path.join(__dirname,'model-report.json'),JSON.stringify(reports,null,2));console.log(reports);
})().catch(e=>{console.error(e);process.exitCode=1});


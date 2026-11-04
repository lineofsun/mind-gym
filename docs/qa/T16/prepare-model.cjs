// Downloaded assets are data only; this locally authored converter retains source motion.
const fs = require('node:fs'), path = require('node:path'), {createRequire} = require('node:module');
const root = path.resolve(__dirname, '../../..');
const req = createRequire(fs.realpathSync(path.join(root, 'web/node_modules/@gltf-transform/cli/package.json')));
const {NodeIO} = req('@gltf-transform/core'), ext = req('@gltf-transform/extensions'), f = req('@gltf-transform/functions'), mo = req('meshoptimizer');
const count = doc => doc.getRoot().listMeshes().reduce((n,m)=>n+m.listPrimitives().reduce((s,p)=>s+p.getIndices().getCount()/3,0),0);
(async()=>{
 await Promise.all([mo.MeshoptEncoder.ready,mo.MeshoptDecoder.ready,mo.MeshoptSimplifier.ready]);
 const io=new NodeIO().registerExtensions(ext.ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':mo.MeshoptEncoder,'meshopt.decoder':mo.MeshoptDecoder});
 const source=path.join(fs.readFileSync(path.join(__dirname,'download-path.txt'),'utf8').trim(),'extracted/Animation Library[Standard]/Godot/AnimationLibrary_Godot_Standard.glb');
 const baby=process.argv[2]==='baby';
 const variant=process.argv[2]==='b'||baby?'b':'a';
 const selected=variant==='b'?path.join(fs.readFileSync(path.join(__dirname,'download-path.txt'),'utf8').trim(),'kenney/Models/GLB format/character-male-a.glb'):source;
 const reports=[];
 for(const lod of [0,1]){
  const doc=await io.read(selected), r=doc.getRoot();
  const babyReport=baby?require('./baby-mesh.cjs')(doc):null;
  for(const a of r.listAnimations()){if(a.getName()==='Idle_Loop'||a.getName()==='idle')a.setName('idle');else if(a.getName()==='Walk_Loop'||a.getName()==='walk')a.setName('walk');else a.dispose();}
  const names={'upper_arm.L':'LeftArm','upper_arm.R':'RightArm','forearm.L':'LeftForeArm','forearm.R':'RightForeArm','hand.L':'LeftHand','hand.R':'RightHand','thigh.L':'LeftUpLeg','thigh.R':'RightUpLeg','shin.L':'LeftLeg','shin.R':'RightLeg'};
  for(const n of r.listNodes()){const name=n.getName().replace(/^DEF-/,'');n.setName(names[name]||name);}
  if(variant==='a')for(const m of r.listMaterials())m.setBaseColorFactor(m.getName()==='M_Joints'?[.11,.13,.16,1]:[.48,.51,.55,1]).setRoughnessFactor(.9);
  for(const n of r.listNodes())if(n.getMesh())n.setExtras({mindGymShading:'soft-toon'});
  let waistVertices=0;
  if(variant==='b'&&!baby)for(const mesh of r.listMeshes())if(mesh.getName()==='body-mesh')for(const prim of mesh.listPrimitives()){
   const uv=prim.getAttribute('TEXCOORD_0'),pos=prim.getAttribute('POSITION');
   for(let i=0;i<uv.getCount();i++){const t=uv.getElement(i,[]),v=pos.getElement(i,[]);
    if(Math.abs(t[0]-.71875)<.001&&t[1]>.75&&v[1]>.17&&v[1]<.22){
     uv.setElement(i,[.21875,.69+( .21468328-v[1])/.03843314*.035]);
     pos.setElement(i,[v[0]*(.12612096/.15112096),v[1],-.02875+(v[2]+.02875)*(.1091113/.1341113)]);waistVertices++;
    }
   }
  }

  const bounds=f.getBounds(r.listScenes()[0]);const scale=1.74/(bounds.max[1]-bounds.min[1]);
  const scene=r.listScenes()[0], parent=doc.createNode('VisitorBase').setScale([scale,scale,scale]).setTranslation([0,-bounds.min[1]*scale,0]);
  for(const child of scene.listChildren()){scene.removeChild(child);parent.addChild(child);}scene.addChild(parent);
  await doc.transform(f.dedup(),f.prune(),f.weld(),f.resample());
  if(lod===1)for(const error of [.005,.02,.08,.2]){if(count(doc)<=6000)break;await doc.transform(f.simplify({simplifier:mo.MeshoptSimplifier,ratio:5700/count(doc),error,lockBorder:false}));}
  if(variant==='b')await doc.transform(f.textureCompress({encoder:req('sharp'),targetFormat:'webp',quality:90}));
  await doc.transform(f.meshopt({encoder:mo.MeshoptEncoder,level:'high',quantizePosition:16,quantizeNormal:12,quantizeWeight:12}));
  const output=path.join(__dirname,variant==='b'?baby?'candidate-baby':'candidate-b':'candidate',`lod${lod}.glb`);fs.mkdirSync(path.dirname(output),{recursive:true});await io.write(output,doc);
  const report={lod,babyReport,waistVertices,triangles:count(doc),bytes:fs.statSync(output).size,sourceBounds:bounds,scale,clips:r.listAnimations().map(a=>a.getName()),textures:r.listTextures().length};
  if(report.triangles>(lod?6000:15000)||report.bytes>1500000)throw Error('Budget exceeded');reports.push(report);
 }
 fs.writeFileSync(path.join(__dirname,baby?'model-report-baby.json':variant==='b'?'model-report-b.json':'model-report.json'),JSON.stringify(reports,null,2));console.log(reports);
})();

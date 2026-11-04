// Node 24. Uses the installed official glTF-Transform implementation.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {createRequire} = require('node:module');
const root = path.resolve(__dirname, '../../../..');
const ids = new Set(['trainer_lower','trainer_upper','trainer_free','trainer_yoga','visitor_male','visitor_female','ai_honeyram']);
function safeChild(parent, child) {
  const resolved = path.resolve(parent, child);
  const relative = path.relative(parent, resolved);
  if (relative.startsWith('..') || path.isAbsolute(relative)) throw Error('Output must stay within its allowed directory');
  return resolved;
}
async function runtime() {
  const fromCli = createRequire(fs.realpathSync(path.join(root,'web/node_modules/@gltf-transform/cli/package.json')));
  const {NodeIO} = fromCli('@gltf-transform/core');
  const extensions = fromCli('@gltf-transform/extensions');
  const meshopt = fromCli('meshoptimizer');
  await Promise.all([meshopt.MeshoptEncoder.ready,meshopt.MeshoptDecoder.ready,meshopt.MeshoptSimplifier.ready]);
  const draco = fromCli('draco3dgltf');
  const io = new NodeIO().registerExtensions(extensions.ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder':meshopt.MeshoptDecoder,'meshopt.encoder':meshopt.MeshoptEncoder,
    'draco3d.decoder':await draco.createDecoderModule(),
  });
  return {io,extensions,meshopt,functions:fromCli('@gltf-transform/functions'),sharp:fromCli('sharp')};
}
function triangles(doc) {
  let count=0;
  for(const mesh of doc.getRoot().listMeshes()) for(const primitive of mesh.listPrimitives()) {
    if(primitive.getMode()!==4) throw Error('Non-triangle primitive requires explicit conversion');
    count+=(primitive.getIndices()?.getCount() ?? primitive.getAttribute('POSITION').getCount())/3;
  }
  return count;
}
async function report(doc,filename,sharp) {
  const textures=[];
  for(const texture of doc.getRoot().listTextures()) {
    const image=texture.getImage();
    const size=image ? await sharp(Buffer.from(image)).metadata() : {};
    textures.push({name:texture.getName(),mimeType:texture.getMimeType(),bytes:image?.byteLength||0,width:size.width,height:size.height,estimatedRgbaMipBytes:size.width&&size.height ? Math.ceil(size.width*size.height*4*4/3):null});
  }
  const nodes=doc.getRoot().listNodes();
  const bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
  for(const node of nodes) {
    const mesh=node.getMesh();if(!mesh)continue;const matrix=node.getWorldMatrix();
    for(const primitive of mesh.listPrimitives()) {
      const position=primitive.getAttribute('POSITION');
      for(let i=0;i<position.getCount();i++) {
        const p=position.getElement(i,[]);
        if(!p.every(Number.isFinite)) throw Error('Non-finite position in input');
        for(let axis=0;axis<3;axis++) {
          const v=matrix[axis]*p[0]+matrix[axis+4]*p[1]+matrix[axis+8]*p[2]+matrix[axis+12];
          bounds.min[axis]=Math.min(bounds.min[axis],v);bounds.max[axis]=Math.max(bounds.max[axis],v);
        }
      }
    }
  }
  if(!bounds.min.every(Number.isFinite)) throw Error('No visible mesh positions');
  return {file:filename,bytes:fs.statSync(filename).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(filename)).digest('hex'),triangles:triangles(doc),bounds,dimensions:bounds.max.map((v,i)=>v-bounds.min[i]),textures,estimatedTextureRgbaMipBytes:textures.reduce((n,t)=>n+(t.estimatedRgbaMipBytes||0),0),skins:doc.getRoot().listSkins().map(s=>({name:s.getName(),joints:s.listJoints().map(j=>j.getName())})),animations:doc.getRoot().listAnimations().map(a=>a.getName()),materials:doc.getRoot().listMaterials().length};
}
function skinAudit(doc) {
  const errors=[];let vertices=0;let maxInfluences=0;
  for(const mesh of doc.getRoot().listMeshes())for(const primitive of mesh.listPrimitives()) {
    const weights=primitive.getAttribute('WEIGHTS_0'),joints=primitive.getAttribute('JOINTS_0');
    if(!weights||!joints){errors.push('Missing weights or joints: '+mesh.getName());continue;}
    for(let i=0;i<weights.getCount();i++) {
      const w=weights.getElement(i,[]);const total=w.reduce((a,b)=>a+b,0);vertices++;
      maxInfluences=Math.max(maxInfluences,w.filter(v=>v>0).length);
      if(!w.every(v=>Number.isFinite(v)&&v>=0)||Math.abs(total-1)>.012)errors.push('Invalid weight sum: '+mesh.getName()+':'+i);
    }
  }
  return {vertices,maxInfluences,errors:errors.slice(0,30),passed:errors.length===0};
}
async function main() {
  const [command,manifestPath,id]=process.argv.slice(2);
  if(!['inspect','optimize','publish'].includes(command)||!manifestPath) {console.log('node glb-tools.cjs inspect|optimize|publish <manifest.json> [character-id]');return;}
  const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
  const candidate=safeChild(root,manifest.candidateDirectory);
  const chosen=manifest.characters.filter(c=>c.enabled&&(!id||c.id===id));
  for(const c of chosen)if(!ids.has(c.id))throw Error('Unknown character id');
  if(!chosen.length)throw Error('No enabled characters selected');
  const {io,functions:f,extensions,meshopt,sharp}=await runtime();const results=[];
  for(const c of chosen) {
    const folder=safeChild(candidate,c.id);fs.mkdirSync(folder,{recursive:true});
    if(command==='inspect') {
      if(!c.input||!fs.existsSync(c.input)) {results.push({id:c.id,status:'waiting_for_input'});continue;}
      const doc=await io.read(c.input);const result=await report(doc,c.input,sharp);
      result.id=c.id;result.orientation={up:c.sourceUp,front:c.sourceFront,reviewed:c.orientationReviewed===true,note:'Geometry bounds do not prove semantic front orientation.'};
      fs.writeFileSync(path.join(folder,'input-report.json'),JSON.stringify(result,null,2));results.push(result);continue;
    }
    if(command==='publish')continue;
    const source=path.join(folder,'rigged.glb');const original=await io.read(source);
    const expectedClips=original.getRoot().listAnimations().map(a=>a.getName());const lods=[];
    for(const [lod,limit,resolution] of [[0,30000,2048],[1,8000,1024]]) {
      const doc=await io.read(source);
      // Beta fallback approved by the coordinator: retain the finger bones and
      // skin weights, but keep their rest curl instead of mismatched source motion.
      for(const animation of doc.getRoot().listAnimations())for(const channel of animation.listChannels()) {
        if(/Hand(Index|Middle|Ring|Pinky|Thumb)/.test(channel.getTargetNode()?.getName()||''))channel.dispose();
      }
      await doc.transform(f.dedup(),f.prune(),f.weld(),f.resample());
      for(const error of [.005,.02,.06,.15]) {
        const count=triangles(doc);if(count<=limit)break;
        await doc.transform(f.simplify({simplifier:meshopt.MeshoptSimplifier,ratio:limit/count*.94,error,lockBorder:false}));
      }
      if(triangles(doc)>limit)throw Error(c.id+' exceeds LOD triangle limit');
      await doc.transform(f.textureCompress({encoder:sharp,targetFormat:'webp',resize:[resolution,resolution],quality:lod===0?90:84}));
      if(manifest.textureMode==='unlit') {
        const extension=doc.createExtension(extensions.KHRMaterialsUnlit);
        for(const material of doc.getRoot().listMaterials())material.setExtension('KHR_materials_unlit',extension.createUnlit());
      }
      for(const node of doc.getRoot().listNodes())if(node.getMesh())node.setExtras({...node.getExtras(),mindGymShading:manifest.textureMode||'soft-toon',trellisSource:true});
      await doc.transform(f.meshopt({encoder:meshopt.MeshoptEncoder,level:'high',quantizePosition:16,quantizeNormal:12,quantizeWeight:12,quantizeTexcoord:14}));
      const filename=path.join(folder,'lod'+lod+'.glb');await io.write(filename,doc);
      const check=await io.read(filename);const result=await report(check,filename,sharp);result.lod=lod;result.skinAudit=c.rig===false?null:skinAudit(check);
      if(c.rig!==false&&(!result.skinAudit.passed||result.skins.some(s=>s.joints.length!==53)||result.skins.length===0))throw Error('Rig/weight validation failed: '+c.id);
      if(expectedClips.some(name=>!result.animations.includes(name)))throw Error('Animation lost during optimization');
      result.validated=true;result.visualReviewRequired=true;lods.push(result);
    }
    const rigReport=JSON.parse(fs.readFileSync(path.join(folder,'rig-report.json'),'utf8'));
    const result={id:c.id,lods,rigReport,reviewed:false,animationPlaybackVerified:false};
    fs.writeFileSync(path.join(folder,'output-report.json'),JSON.stringify(result,null,2));results.push(result);
  }
  if(command==='publish') {
    const packages=chosen.map(c=>({c,folder:safeChild(candidate,c.id)}));let total=0;
    for(const {c,folder}of packages) {
      const result=JSON.parse(fs.readFileSync(path.join(folder,'output-report.json'),'utf8'));
      if(!result.reviewed||!result.animationPlaybackVerified||!c.orientationReviewed||!c.rigFitReviewed)throw Error('Candidate review/playback checks still pending: '+c.id);
      if(result.lods.length!==2||result.lods.some(l=>!l.validated))throw Error('Incomplete output report');
      for(const lod of result.lods){const current=path.join(folder,'lod'+lod.lod+'.glb');const hash=crypto.createHash('sha256').update(fs.readFileSync(current)).digest('hex');if(hash!==lod.sha256)throw Error('Candidate changed since validation');total+=fs.statSync(current).size;}
    }
    if(total>manifest.totalBudgetBytes)throw Error('Combined character package exceeds byte budget');
    for(const {c,folder}of packages) {
      const target=safeChild(path.join(root,'web/public/models/characters'),c.id);fs.mkdirSync(target,{recursive:true});
      for(const lod of [0,1]) {const filename='lod'+lod+'.glb';const destination=path.join(target,filename);if(fs.existsSync(destination))fs.copyFileSync(destination,path.join(folder,'previous-'+filename));fs.copyFileSync(path.join(folder,filename),destination);}
      results.push({id:c.id,published:true});
    }
  }
  fs.mkdirSync(candidate,{recursive:true});fs.writeFileSync(path.join(candidate,command+'-report.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results.map(r=>({id:r.id,status:r.status||command,lods:r.lods?.map(l=>({lod:l.lod,triangles:l.triangles,bytes:l.bytes})),published:r.published})),null,2));
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={safeChild,triangles,skinAudit};

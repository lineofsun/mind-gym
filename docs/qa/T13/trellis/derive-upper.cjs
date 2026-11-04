const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const root=path.resolve(__dirname,'../../../..'),fromCli=createRequire(fs.realpathSync(path.join(root,'web/node_modules/@gltf-transform/cli/package.json')));
async function main(){
 const {NodeIO}=fromCli('@gltf-transform/core'),{ALL_EXTENSIONS}=fromCli('@gltf-transform/extensions'),sharp=fromCli('sharp');
 const {Matrix4,Vector3}=require(path.join(root,'web/node_modules/three'));
 const mf=path.join(__dirname,'manifest.active.json'),manifest=JSON.parse(fs.readFileSync(mf,'utf8')),lower=manifest.characters.find(c=>c.id==='trainer_lower'),upper=manifest.characters.find(c=>c.id==='trainer_upper');
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);const doc=await io.read(lower.input);
 const report=JSON.parse(fs.readFileSync(path.join(__dirname,'candidates/trainer_lower/input-report.json'),'utf8'));const min=report.bounds.min,max=report.bounds.max,H=max[1]-min[1],W=max[0]-min[0],cx=(min[0]+max[0])/2,cz=(min[2]+max[2])/2;
 const masks=new Map();let moved=0,upperBodyMoved=0;
 for(const node of doc.getRoot().listNodes()){
  const mesh=node.getMesh();if(!mesh)continue;const matrix=new Matrix4().fromArray(node.getWorldMatrix()),inverse=matrix.clone().invert();
  for(const p of mesh.listPrimitives()){
   const positions=p.getAttribute('POSITION'),uv=p.getAttribute('TEXCOORD_0'),indices=p.getIndices(),world=[];
   for(let i=0;i<positions.getCount();i++)world.push(new Vector3().fromArray(positions.getElement(i,[])).applyMatrix4(matrix));
   const texture=p.getMaterial()?.getBaseColorTexture();
   if(texture&&uv){
    let entry=masks.get(texture);if(!entry){const result=await sharp(Buffer.from(texture.getImage())).ensureAlpha().raw().toBuffer({resolveWithObject:true});entry={data:result.data,width:result.info.width,height:result.info.height,mask:new Uint8Array(result.info.width*result.info.height),occupied:new Uint8Array(result.info.width*result.info.height),logo:new Uint8Array(result.info.width*result.info.height)};masks.set(texture,entry);}
    const count=indices?indices.getCount():positions.getCount();
    for(let i=0;i<count;i+=3){const ids=[0,1,2].map(k=>indices?indices.getScalar(i+k):i+k);
     const points=ids.map(j=>{const a=uv.getElement(j,[]);return[a[0]*entry.width,a[1]*entry.height];});const [a,b,c]=points;const d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(d)<1e-6)continue;
     const x0=Math.max(0,Math.floor(Math.min(...points.map(p=>p[0])))),x1=Math.min(entry.width-1,Math.ceil(Math.max(...points.map(p=>p[0])))),y0=Math.max(0,Math.floor(Math.min(...points.map(p=>p[1])))),y1=Math.min(entry.height-1,Math.ceil(Math.max(...points.map(p=>p[1]))));
     for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const u=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/d,v=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/d;if(u<-.001||v<-.001||u+v>1.001)continue;
      const j=y*entry.width+x,w=1-u-v,px=world[ids[0]].x*u+world[ids[1]].x*v+world[ids[2]].x*w,py=world[ids[0]].y*u+world[ids[1]].y*v+world[ids[2]].y*w,pz=world[ids[0]].z*u+world[ids[1]].z*v+world[ids[2]].z*w,t=(py-min[1])/H,nx=Math.abs(px-cx)/(W/2),front=pz>cz;
      entry.occupied[j]=1;
      const shirt=t>.497&&t<.885-.05*nx*nx&&(nx<.62||t>.660)&&!(nx<.27&&t>(front?.866:.879));
      if(shirt)entry.mask[j]=1;
      if(front&&px>cx+W*.08&&px<cx+W*.22&&t>.735&&t<.80)entry.logo[j]=1;
     }
    }
   }
   for(let i=0;i<world.length;i++){
    const v=world[i],t=(v.y-min[1])/H;let weight=Math.min(1,Math.max(0,(.55-t)/.055))*Math.min(1,Math.max(0,(t-.085)/.06));
    weight*=Math.min(1,Math.max(0,(W*.43-Math.abs(v.x-cx))/(W*.06)));if(weight<=0)continue;
    weight=weight*weight*(3-2*weight);const thickness=t>.32?.80:.72,scale=1-(1-thickness)*weight,center=cx+Math.sign(v.x-cx)*W*.18;
    v.x=center+(v.x-center)*scale;v.z=cz+(v.z-cz)*scale;positions.setElement(i,v.applyMatrix4(inverse).toArray());moved++;if(t>.56)upperBodyMoved++;
   }
  }
 }
 let changed=0;
 for(const [texture,entry] of masks){
 const painted=new Uint8Array(entry.mask.length);
 for(let i=0;i<entry.mask.length;i++){
  if(!entry.mask[i])continue;const k=i*4,r=entry.data[k],g=entry.data[k+1],b=entry.data[k+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b),l=.2126*r+.7152*g+.0722*b;
  const skinTone=r-g>8&&r>b*1.06&&hi>12;
  if(skinTone||hi-lo>Math.max(24,hi*.22)||entry.data[k+3]<128||(entry.logo[i]&&l<85))continue;
  const white=Math.round(Math.min(249,202+l*.34));entry.data[k]=white;entry.data[k+1]=white;entry.data[k+2]=Math.min(255,white+1);painted[i]=1;changed++;
 }
 // Multi-source gutter fill respects nearby skin/hair islands as well as the shirt.
 const filled=entry.occupied.slice();
 for(let pass=0;pass<4;pass++){const next=filled.slice(),pixels=Buffer.from(entry.data);for(let y=1;y<entry.height-1;y++)for(let x=1;x<entry.width-1;x++){const i=y*entry.width+x;if(filled[i])continue;const n=[i-1,i+1,i-entry.width,i+entry.width].find(j=>filled[j]);if(n!==undefined){for(let c=0;c<3;c++)pixels[i*4+c]=entry.data[n*4+c];next[i]=1;}}filled.set(next);entry.data=pixels;}
 texture.setImage(await sharp(entry.data,{raw:{width:entry.width,height:entry.height,channels:4}}).png().toBuffer()).setMimeType('image/png');}
 if(!changed||upperBodyMoved)throw Error('Upper derivation region check failed');
 const out=path.join(__dirname,'candidates/trainer_upper/derived-input.glb');await io.write(out,doc);upper.input=out;upper.derivation={source:lower.input,changedTexturePixels:changed,movedLegVertices:moved,upperBodyVerticesMoved:upperBodyMoved,shirtOperation:'Neutral gray shirt texels only, within torso/sleeve UV geometry mask',legOperation:'Thigh/calf thickness only; head, hands, torso and shoe vertices excluded'};fs.writeFileSync(mf,JSON.stringify(manifest,null,2));fs.writeFileSync(path.join(__dirname,'candidates/trainer_upper/derivation-report.json'),JSON.stringify(upper.derivation,null,2));console.log(JSON.stringify(upper.derivation,null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});

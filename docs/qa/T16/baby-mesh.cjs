// Original rounded infant geometry. Kenney CC0 supplies only the rig and motion.
module.exports = function replaceWithBaby(doc) {
 const r=doc.getRoot(), buffer=r.listBuffers()[0];
 const srgb=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
 const material=(name,hex)=>doc.createMaterial(name).setBaseColorFactor([...hex.match(/\w\w/g).map(x=>srgb(parseInt(x,16)/255)),1]).setRoughnessFactor(.95);
 const skin=material('Milk peach skin','fff0e5'),mint=material('Mint romper','b5ded1'),cream=material('Cream booties','fffaf0'),eyes=material('Warm charcoal eyes','3f3330'),blush=material('Soft peach cheeks','f5c5bd'),hair=material('Tiny warm tuft','bb987d');
 const mesh=doc.createMesh('BabyBody');
 function sphere(name,center,size,mat,joint,segments=20,rings=12){
  const p=[],n=[],uv=[],j=[],w=[],idx=[];
  for(let row=0;row<=rings;row++)for(let col=0;col<=segments;col++){
   const phi=Math.PI*row/rings,theta=2*Math.PI*col/segments,unit=[Math.sin(phi)*Math.cos(theta),Math.cos(phi),Math.sin(phi)*Math.sin(theta)];
   p.push(...unit.map((v,k)=>center[k]+v*size[k]));const normal=unit.map((v,k)=>v/size[k]),len=Math.hypot(...normal);n.push(...normal.map(v=>v/len));uv.push(col/segments,row/rings);j.push(joint,0,0,0);w.push(1,0,0,0);
   if(row<rings&&col<segments){const a=row*(segments+1)+col,b=a+segments+1;if(row>0)idx.push(a,a+1,b);if(row<rings-1)idx.push(a+1,b+1,b);}
  }
  const acc=(type,array)=>doc.createAccessor(name).setType(type).setArray(array).setBuffer(buffer);
  mesh.addPrimitive(doc.createPrimitive().setAttribute('POSITION',acc('VEC3',new Float32Array(p))).setAttribute('NORMAL',acc('VEC3',new Float32Array(n))).setAttribute('TEXCOORD_0',acc('VEC2',new Float32Array(uv))).setAttribute('JOINTS_0',acc('VEC4',new Uint16Array(j))).setAttribute('WEIGHTS_0',acc('VEC4',new Float32Array(w))).setIndices(acc('SCALAR',new Uint16Array(idx))).setMaterial(mat));
 }
 // Skin joint order: root, left leg, right leg, torso, left arm, right arm, head.
 sphere('Head',[0,.491,.005],[.202,.182,.174],skin,6,28,18);
 sphere('Tummy',[0,.255,-.020],[.115,.106,.084],mint,3);
 sphere('Romper',[0,.168,-.020],[.111,.061,.082],mint,0);
 for(const side of [-1,1]){
  const arm=side===1?4:5,leg=side===1?1:2;
  sphere('Cheek',[side*.075,.452,.157],[.033,.018,.012],blush,6,14,8);
  sphere('Eye',[side*.065,.510,.169],[.013,.018,.008],eyes,6,14,10);
  sphere('Eye glint',[side*.065-.003,.516,.176],[.0034,.004,.002],cream,6,10,6);
  sphere('Ear',[side*.198,.476,.004],[.027,.037,.024],skin,6,14,10);
  sphere('Sleeve',[side*.112,.287,-.017],[.035,.044,.042],mint,arm,16,10);
  sphere('Short arm',[side*.153,.287,-.017],[.050,.035,.037],skin,arm,16,10);
  sphere('Hand',[side*.190,.287,-.017],[.033,.034,.034],skin,arm,16,10);
  sphere('Short leg',[side*.073,.112,-.024],[.042,.062,.044],skin,leg,16,10);
  sphere('Bootie',[side*.073,.039,.010],[.052,.038,.066],cream,leg,18,10);
 }
 sphere('Nose',[0,.476,.177],[.018,.015,.013],skin,6,14,8);
 for(let i=0;i<9;i++){const x=(i-4)*.0045;sphere('Smile',[x,.439+.008*(x/.018)**2,.173],[.0032,.0032,.003],eyes,6,8,6);}
 sphere('Hair tuft',[.011,.672,.01],[.032,.018,.026],hair,6,16,10);
 const body=r.listNodes().find(n=>n.getName()==='body-mesh');body.setMesh(mesh);
 r.listNodes().find(n=>n.getName()==='head-mesh').setMesh(null).setSkin(null);
 return {geometry:'original rounded infant',sourceRig:'Kenney Mini Characters',accessories:'none',armLengthSourceUnits:.12};
};

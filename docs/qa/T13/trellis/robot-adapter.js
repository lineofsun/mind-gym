// QA adapter for the actual NpcMannequin JSX: geometry, materials and frame
// callbacks are evaluated from the owning component, without a second app build.
import * as THREE from 'three';
export const Fragment=Symbol('Fragment');export const jsx=(type,props)=>({type,props});export const jsxs=jsx;
export const useRef=()=>({current:null});const frames=[];export const useFrame=fn=>frames.push(fn);
const geometries={boxGeometry:THREE.BoxGeometry,sphereGeometry:THREE.SphereGeometry,capsuleGeometry:THREE.CapsuleGeometry,torusGeometry:THREE.TorusGeometry};
const materials={meshStandardMaterial:THREE.MeshStandardMaterial,meshBasicMaterial:THREE.MeshBasicMaterial};
export function build(element,parent){
  if(element==null||element===false)return;
  if(Array.isArray(element)){element.forEach(e=>build(e,parent));return;}
  const {type,props={}}=element;
  if(type===Fragment){build(props.children,parent);return;}
  if(geometries[type]){parent.geometry=new geometries[type](...(props.args??[]));return;}
  if(materials[type]){const p={...props};delete p.children;parent.material=new materials[type](p);return;}
  if(typeof type==='function'){build(type(props),parent);return;}
  const node=type==='mesh'?new THREE.Mesh():new THREE.Group();
  for(const name of ['position','rotation','scale'])if(props[name])node[name].set(...props[name]);
  if(props.name)node.name=props.name;if(props.ref)props.ref.current=node;parent.add(node);build(props.children,node);
}
export function pose(){frames.forEach(fn=>fn({clock:{elapsedTime:0}},0));}

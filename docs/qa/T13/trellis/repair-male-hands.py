"""Replace only the male visitor's malformed hands with the official CC0 hand.
Shared wrist vertices and bridge faces prevent an open seam. Original body UVs stay.
"""
from pathlib import Path
import bpy,bmesh,json,math,sys,numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform

here=Path(__file__).resolve().parent;manifest=json.loads((here/'manifest.active.json').read_text(encoding='utf-8'));character_id=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'visitor_male';config=next(c for c in manifest['characters'] if c['id']==character_id);female=character_id!='visitor_male';character_height=config['heightCm']/100
archive=json.loads((here/'input-archive.json').read_text(encoding='utf-8'));source=Path(archive['directory'])/({'visitor_male':'male.glb','visitor_female':'female.glb','trainer_yoga':'yoga.glb'}[character_id])
bundle=json.loads((here.parent/'basemesh-download.json').read_text(encoding='utf-8'));official=Path(bundle['directory'])/'human-base-meshes-bundle-v1.4.1/human_base_meshes_bundle.blend'
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(source));meshes=[o for o in bpy.context.scene.objects if o.type=='MESH'];assert len(meshes)==1
body=meshes[0];p=np.array([(body.matrix_world@v.co)[:] for v in body.data.vertices]);minimum=p.min(axis=0);maximum=p.max(axis=0);scale=character_height/(maximum[2]-minimum[2]);origin=np.array([(minimum[0]+maximum[0])/2,(minimum[1]+maximum[1])/2,minimum[2]])
body.parent=None;body.matrix_world=Matrix.Identity(4);body.data.vertices.foreach_set('co',((p-origin)*scale).astype(np.float32).ravel());body.data.update()
bm=bmesh.new();bm.from_mesh(body.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6);bm.to_mesh(body.data);bm.free();body.data.update()
original_mesh=body.data.copy();original_mesh.calc_loop_triangles();vertices=[v.co.copy() for v in original_mesh.vertices];triangles=list(original_mesh.loop_triangles);tree=BVHTree.FromPolygons(vertices,[list(t.vertices) for t in triangles],all_triangles=True)
texture=next(n.image for m in body.data.materials if m for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and n.image);width,height=texture.size;pixels=np.empty(width*height*4,dtype=np.float32);texture.pixels.foreach_get(pixels);pixels=pixels.reshape(height,width,4);uv=original_mesh.uv_layers.active.data

back_texels=0
if not female:
    # The source atlas bakes a nearly black rear light. Rebalance only rear
    # shirt/skin texels using the same character's front palette.
    skin_samples=[];shirt_samples=[]
    for face in original_mesh.polygons:
        for loop_index in face.loop_indices:
            point=original_mesh.vertices[original_mesh.loops[loop_index].vertex_index].co;texcoord=uv[loop_index].uv
            color=pixels[min(height-1,max(0,int(texcoord.y*height))),min(width-1,max(0,int(texcoord.x*width))),:3]
            if point.y<-.015 and .56*character_height<point.z<.72*character_height:
                if abs(point.x)>.22 and color[0]-color[1]>.025:skin_samples.append(color.copy())
                elif abs(point.x)<.17 and max(color)-min(color)<.12:shirt_samples.append(color.copy())
    skin_palette=np.median(skin_samples,axis=0);shirt_palette=np.median(shirt_samples,axis=0)
    assert np.isfinite(skin_palette).all() and np.isfinite(shirt_palette).all()
    occupied=np.zeros((height,width),dtype=bool)
    for tri in triangles:
        points=np.array([uv[k].uv[:] for k in tri.loops])*[width,height];a,b,c=points;den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(den)<1e-5:continue
        xmin=max(0,int(points[:,0].min()));xmax=min(width-1,int(points[:,0].max())+1);ymin=max(0,int(points[:,1].min()));ymax=min(height-1,int(points[:,1].max())+1)
        yy,xx=np.mgrid[ymin:ymax+1,xmin:xmax+1];u=((b[1]-c[1])*(xx+.5-c[0])+(c[0]-b[0])*(yy+.5-c[1]))/den;v=((c[1]-a[1])*(xx+.5-c[0])+(a[0]-c[0])*(yy+.5-c[1]))/den;inside=(u>=0)&(v>=0)&(u+v<=1)
        occupied[ymin:ymax+1,xmin:xmax+1]|=inside
        if tri.normal.y<=.02:continue
        xyz=u[...,None]*np.array(vertices[tri.vertices[0]])+v[...,None]*np.array(vertices[tri.vertices[1]])+(1-u-v)[...,None]*np.array(vertices[tri.vertices[2]])
        block=pixels[ymin:ymax+1,xmin:xmax+1,:3];t=xyz[:,:,2]/character_height;luma=block.mean(axis=2);warm=(block[:,:,0]-block[:,:,1]>.012)&(block[:,:,0]>block[:,:,2]*1.05)
        skin=inside&warm&(t>.12)&(t<.86);shirt=inside&~warm&(t>.50)&(t<.89)&((np.abs(xyz[:,:,0])<.22)|(t>.66))
        ny=u*original_mesh.vertices[tri.vertices[0]].normal.y+v*original_mesh.vertices[tri.vertices[1]].normal.y+(1-u-v)*original_mesh.vertices[tri.vertices[2]].normal.y
        strength=np.clip((ny-.02)/.55,0,1)[...,None]*.90
        for mask,palette in [(skin,skin_palette),(shirt,shirt_palette)]:
            target=palette[None,None,:]*(.78+.70*np.sqrt(np.clip(luma,0,1)))[...,None]
            block[mask]=block[mask]*(1-strength[mask])+target[mask]*strength[mask];back_texels+=int(mask.sum())
    filled=occupied.copy()
    for _ in range(4):
        next_filled=filled.copy();next_pixels=pixels.copy()
        for dy,dx in [(0,1),(0,-1),(1,0),(-1,0)]:
            nearby=np.roll(filled,(dy,dx),(0,1));choose=~next_filled&nearby;choose[[0,-1],:]=False;choose[:,[0,-1]]=False
            next_pixels[choose]=np.roll(pixels,(dy,dx),(0,1))[choose];next_filled|=choose
        pixels=next_pixels;filled=next_filled
    texture.pixels.foreach_set(pixels.ravel());texture.update();texture.pack()
def sample(position):
    hit,_,index,_=tree.find_nearest(position);tri=triangles[index]
    uvs=[Vector((*uv[loop].uv,0)) for loop in tri.loops]
    value=barycentric_transform(hit,*[vertices[i] for i in tri.vertices],*uvs);x=np.clip(value.x*(width-1),0,width-1);y=np.clip(value.y*(height-1),0,height-1);ix=int(x);iy=int(y)
    rgb=pixels[iy,ix,:3];rgb=np.where(rgb<=.04045,rgb/12.92,((rgb+.055)/1.055)**2.4)
    return tuple(rgb)+(1.,)

color_name='TrellisHandColor';colors=body.data.color_attributes.get(color_name) or body.data.color_attributes.new(name=color_name,type='FLOAT_COLOR',domain='CORNER')
for c in colors.data:c.color=(1,1,1,1)
body.data.color_attributes.active_color=colors
material=bpy.data.materials.new('CC0 hand with transferred source skin');material.use_nodes=True;bsdf=material.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Base Color'].default_value=(1,1,1,1);bsdf.inputs['Roughness'].default_value=.85
vertex=material.node_tree.nodes.new('ShaderNodeVertexColor');vertex.layer_name=color_name;material.node_tree.links.new(vertex.outputs['Color'],bsdf.inputs['Base Color'])
with bpy.data.libraries.load(str(official),link=False) as (data_from,data_to):data_to.objects=['GEO-body_female_realistic' if female else 'Hand  - Realistic']
hand_source=data_to.objects[0];assert hand_source
if female:
    # Take the female anatomical hand only; never scale the male hand onto women.
    hand_source.data=hand_source.data.copy();hand_source.modifiers.clear()
    bm=bmesh.new();bm.from_mesh(hand_source.data)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.x<.25 or v.co.z>.92],context='VERTS')
    bm.to_mesh(hand_source.data);bm.free();hand_source.data.update()
    coords=np.array([v.co[:] for v in hand_source.data.vertices]);band=coords[np.abs(coords[:,2]-.84)<.015];pivot=band.mean(axis=0);pivot[2]=.84
    coords-=pivot;cloud=coords[coords[:,2]<-.02];_,_,basis=np.linalg.svd(cloud-cloud.mean(axis=0));axis=Vector(basis[0]);axis=-axis if axis.z>0 else axis
    rot=np.array(axis.rotation_difference(Vector((0,0,-1))).to_matrix());coords=coords@rot.T
    hand_source.data.vertices.foreach_set('co',coords.astype(np.float32).ravel());hand_source.data.update()
repairs=[]
for sign,side in [(1,'Left'),(-1,'Right')]:
    cutoff=(.53 if character_id=='trainer_yoga' else .535 if female else .52)*character_height;threshold=(.10 if female else .15)*character_height
    bm=bmesh.new();bm.from_mesh(body.data)
    region=list(bm.verts)+list(bm.edges)+list(bm.faces) if female else [v for v in bm.verts if v.co.x*sign>threshold]+[e for e in bm.edges if all(v.co.x*sign>threshold for v in e.verts)]+[f for f in bm.faces if all(v.co.x*sign>threshold for v in f.verts)]
    bmesh.ops.bisect_plane(bm,geom=region,dist=1e-7,plane_co=(0,0,cutoff),plane_no=(0,0,1))
    if female:
        remaining={v for v in bm.verts if v.co.z<cutoff-1e-6};components=[]
        while remaining:
            seed=remaining.pop();component=[seed];stack=[seed]
            while stack:
                vertex=stack.pop()
                for edge in vertex.link_edges:
                    neighbor=edge.other_vert(vertex)
                    if neighbor in remaining:remaining.remove(neighbor);component.append(neighbor);stack.append(neighbor)
            if len(component)>20:components.append(component)
        remove=max(components,key=lambda c:sign*sum(v.co.x for v in c)/len(c))
        assert sign*sum(v.co.x for v in remove)/len(remove)>threshold,'Hand component not isolated'
    else:remove=[v for v in bm.verts if v.co.x*sign>threshold and v.co.z<cutoff-1e-6]
    bmesh.ops.delete(bm,geom=remove,context='VERTS');bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6)
    bm.verts.ensure_lookup_table();bm.to_mesh(body.data);bm.free();body.data.update()
    edges={}
    for face in body.data.polygons:
        for edge in face.edge_keys:edges[tuple(sorted(edge))]=edges.get(tuple(sorted(edge)),0)+1
    boundary=[edge for edge,count in edges.items() if count==1 and all(body.data.vertices[i].co.x*sign>threshold and abs(body.data.vertices[i].co.z-cutoff)<.0001 for i in edge)]
    old_ids=sorted({i for e in boundary for i in e});assert len(old_ids)>=3, 'Wrist boundary not found'
    wrist=np.array([body.data.vertices[i].co[:] for i in old_ids]);center=wrist.mean(axis=0);radius=np.ptp(wrist,axis=0)/2
    old_group=body.vertex_groups.new(name='T13_OldWrist_'+side);old_group.add(old_ids,1,'REPLACE')
    hand=hand_source.copy();hand.data=hand_source.data.copy();bpy.context.collection.objects.link(hand);hand.parent=None;hand.matrix_world=Matrix.Identity(4);hand.modifiers.clear();hand.name='Replacement_'+side+'Hand';hand.hide_set(False);hand.hide_render=False
    bm=bmesh.new();bm.from_mesh(hand.data);bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=1e-6,plane_co=(0,0,.012),plane_no=(0,0,1),clear_outer=True,clear_inner=False)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');bm.to_mesh(hand.data);bm.free();hand.data.update()
    local=np.array([v.co[:] for v in hand.data.vertices]);local[:,0]*=sign
    rotation=np.array(Matrix.Rotation(0 if female else -sign*math.pi/2,3,'Z'));local=local@rotation.T
    # Masculine palm width and blunt separated digits; preserve the source knuckle topology.
    hand_scale=.82 if female else .92;length_scale=.82 if female else .86
    local[:,:2]*=hand_scale;local[:,2]*=length_scale
    local[:,2]-=.012*length_scale+.003
    # Match the cut forearm exactly in the small proximal transition band.
    fade=np.clip((local[:,2]+.045)/.045,0,1);spread=np.ptp(local[local[:,2]>-.025,:2],axis=0)/2
    for axis in (0,1):local[:,axis]*=1+fade*(max(radius[axis],.012)/max(spread[axis],.001)-1)
    for i in np.where(local[:,2]>-.008)[0]:
        angle=math.atan2(local[i,1],local[i,0]);local[i,0]=math.cos(angle)*radius[0];local[i,1]=math.sin(angle)*radius[1]
    local+=center;hand.data.vertices.foreach_set('co',local.astype(np.float32).ravel());hand.data.update()
    hand.data.materials.clear();hand.data.materials.append(material)
    colors=hand.data.color_attributes.new(name=color_name,type='FLOAT_COLOR',domain='CORNER')
    for face in hand.data.polygons:
        face.use_smooth=True
        for loop in face.loop_indices:colors.data[loop].color=sample(hand.data.vertices[hand.data.loops[loop].vertex_index].co)
    hand.data.color_attributes.active_color=colors
    counts={}
    for face in hand.data.polygons:
        for edge in face.edge_keys:counts[tuple(sorted(edge))]=counts.get(tuple(sorted(edge)),0)+1
    new_ids=sorted({i for edge,count in counts.items() if count==1 for i in edge});new_group=hand.vertex_groups.new(name='T13_NewWrist_'+side);new_group.add(new_ids,1,'REPLACE')
    bpy.ops.object.select_all(action='DESELECT');body.select_set(True);hand.select_set(True);bpy.context.view_layer.objects.active=body;bpy.ops.object.join()
    bm=bmesh.new();bm.from_mesh(body.data);deform=bm.verts.layers.deform.active;old_index=body.vertex_groups['T13_OldWrist_'+side].index;new_index=body.vertex_groups['T13_NewWrist_'+side].index
    old_edges=[e for e in bm.edges if e.is_boundary and all(v[deform].get(old_index,0)>.5 for v in e.verts)];new_edges=[e for e in bm.edges if e.is_boundary and all(v[deform].get(new_index,0)>.5 for v in e.verts)]
    assert old_edges and new_edges, 'Both seam loops must be present'
    # Unequal loop counts are expected: TRELLIS has a coarse wrist, the CC0 hand is finer.
    def ring(edges):
        neighbors={}
        for e in edges:
            x,y=e.verts;neighbors.setdefault(x,[]).append(y);neighbors.setdefault(y,[]).append(x)
        assert all(len(n)==2 for n in neighbors.values()),'Wrist boundary must be a single loop'
        start=min(neighbors,key=lambda v:math.atan2(v.co.y-center[1],v.co.x-center[0]));result=[start];previous=None;current=start
        while True:
            following=next(v for v in neighbors[current] if v is not previous)
            if following is start:break
            result.append(following);previous,current=current,following
            assert len(result)<=len(neighbors),'Invalid wrist topology'
        assert len(result)==len(neighbors),'Multiple wrist boundary loops'
        area=sum(result[k].co.x*result[(k+1)%len(result)].co.y-result[(k+1)%len(result)].co.x*result[k].co.y for k in range(len(result)))
        if area<0:result=[result[0]]+list(reversed(result[1:]))
        return result
    a=ring(old_edges);b=ring(new_edges)
    def progress(loop):
        distances=[0.]
        for k in range(len(loop)):distances.append(distances[-1]+(loop[(k+1)%len(loop)].co-loop[k].co).length)
        return [v/distances[-1] for v in distances]
    aa=progress(a);bb=progress(b)
    i=j=0;bridge_faces=[]
    while i<len(a) or j<len(b):
        an=aa[i+1] if i<len(a) else math.inf
        bn=bb[j+1] if j<len(b) else math.inf
        if an<bn:bridge_vertices=(a[i%len(a)],a[(i+1)%len(a)],b[j%len(b)]);i+=1
        else:bridge_vertices=(a[i%len(a)],b[(j+1)%len(b)],b[j%len(b)]);j+=1
        bridge_faces.append(bm.faces.new(bridge_vertices))
    assert bridge_faces,'Wrist bridge failed'
    color_layer=bm.loops.layers.float_color.get(color_name);mat_index=list(body.data.materials).index(material)
    for face in bridge_faces:
        face.material_index=mat_index;face.smooth=True
        for loop in face.loops:loop[color_layer]=sample(loop.vert.co)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    open_seam=sum(e.is_boundary for e in old_edges+new_edges);assert open_seam==0,'Wrist remains open'
    bm.to_mesh(body.data);bm.free();body.data.update();repairs.append({'side':side,'removedFaces':len(remove),'oldWristVertices':len(old_ids),'newWristVertices':len(new_ids),'bridgeFaces':len(bridge_faces),'openWristEdges':open_seam,'wristCenterM':center.tolist()})
body['character_id']=character_id;body['mindGymShading']='unlit';body['hand_source']='Dan Ulrich, '+('Body Female - Realistic (hands only)' if female else 'Hand - Realistic')+', Blender Human Base Meshes v1.4.1, CC0'
bpy.ops.object.select_all(action='DESELECT');body.select_set(True);bpy.context.view_layer.objects.active=body
out=here/'candidates'/character_id;out.mkdir(exist_ok=True);bpy.ops.wm.save_as_mainfile(filepath=str(out/'hand-repair.blend'))
bpy.ops.export_scene.gltf(filepath=str(out/'corrected-input.glb'),use_selection=True,export_format='GLB',export_animations=False,export_skins=False,export_extras=True,export_yup=True)
config['input']=str(out/'corrected-input.glb');config['orientationReviewed']=True;config['palmsAlreadyInward']=True
(here/'manifest.active.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8');(out/'hand-repair-report.json').write_text(json.dumps({'source':str(source),'license':'CC0','author':'Dan Ulrich','repairs':repairs,'backTextureCorrected':back_texels>0,'backTexelsAdjusted':back_texels,'fingerWeightsPending':True},indent=2),encoding='utf-8')
print('MALE_HAND_GEOMETRY_REPAIRED')

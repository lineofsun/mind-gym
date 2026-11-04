"""Deferred TRELLIS conversion. Run only through run-pipeline.ps1 after inputs arrive.

Keeps the original 53-bone rest skeleton and animation actions. A temporary fitted
binding skeleton creates weights, then inverse skinning moves the mesh to the
original rest pose. Source GLB and template blend are never overwritten.
"""
from pathlib import Path
import sys,json,math
import bpy,bmesh,numpy as np
from mathutils import Vector,Matrix

HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[3]
manifest_path,character_id=sys.argv[sys.argv.index('--')+1:][:2]
manifest=json.loads(Path(manifest_path).read_text(encoding='utf-8-sig'))
config=next(c for c in manifest['characters'] if c['id']==character_id and c.get('enabled'))
assert config.get('orientationReviewed'), 'Source front/up orientation must be reviewed before conversion'
source=Path(config['input']).resolve();assert source.is_file() and source.suffix.lower()=='.glb'
candidate=(ROOT/manifest['candidateDirectory']).resolve();assert candidate.is_relative_to(ROOT.resolve())
output=candidate/character_id;output.mkdir(parents=True,exist_ok=True)
height=config['heightCm']/100;assert .5<height<2.5
worktree=Path(manifest['sourceWorktree']);sys.path.insert(0,str(worktree/'assets-src/scripts'))
import beta_animation as animation

bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(source))
bpy.context.scene.render.fps=30
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
assert meshes, 'GLB contains no mesh'
assert not any(o.type=='ARMATURE' for o in bpy.context.scene.objects), 'Already-rigged input needs a separate preservation review'

axes={'+X':Vector((1,0,0)),'-X':Vector((-1,0,0)),'+Y':Vector((0,1,0)),'-Y':Vector((0,-1,0)),'+Z':Vector((0,0,1)),'-Z':Vector((0,0,-1))}
up=axes[config['sourceUp']];front=axes[config['sourceFront']];assert abs(up.dot(front))<.01
# glTF Y-up is imported by Blender as Z-up: (x,y,z) -> (x,-z,y).
gltf_to_blender=Matrix(((1,0,0),(0,0,-1),(0,1,0)))
up=gltf_to_blender@up;front=gltf_to_blender@front
right=up.cross(front).normalized();source_basis=Matrix((right,front,up)).transposed()
target_basis=Matrix((Vector((1,0,0)),Vector((0,-1,0)),Vector((0,0,1)))).transposed()
orientation=target_basis@source_basis.inverted()
world_matrices={obj:obj.matrix_world.copy() for obj in meshes}
for obj in meshes:
    matrix=world_matrices[obj];coords=np.array([(orientation@(matrix@v.co))[:] for v in obj.data.vertices])
    obj.parent=None;obj.matrix_world=Matrix.Identity(4);obj.data.vertices.foreach_set('co',coords.astype(np.float32).ravel());obj.data.update()
all_coords=np.concatenate([np.array([v.co[:] for v in o.data.vertices]) for o in meshes]);minimum=all_coords.min(axis=0);maximum=all_coords.max(axis=0)
assert maximum[2]-minimum[2]>.0001
factor=height/(maximum[2]-minimum[2]);origin=np.array([(minimum[0]+maximum[0])/2,(minimum[1]+maximum[1])/2,minimum[2]])
for obj in meshes:
    p=(np.array([v.co[:] for v in obj.data.vertices])-origin)*factor;obj.data.vertices.foreach_set('co',p.astype(np.float32).ravel());obj.data.update()
    if character_id in ('trainer_yoga','visitor_male','visitor_female') and not config.get('palmsAlreadyInward'):
        cutoff=height*(.50 if character_id=='trainer_yoga' else .52)
        for sign in (-1,1):
            nearby=p[(p[:,0]*sign>height*.15)&(np.abs(p[:,2]-cutoff)<.025)]
            assert len(nearby)>2,'Wrist fitting requires a visible forearm cross-section'
            pivot=nearby.mean(axis=0);pivot[2]=cutoff
            axis=np.array((sign*math.cos(math.radians(config['elbowDownDegrees'])),0,-math.sin(math.radians(config['elbowDownDegrees']))));axis/=np.linalg.norm(axis)
            for i in np.where((p[:,0]*sign>height*.15)&(p[:,2]<height*.62))[0]:
                relative=p[i]-pivot;fade=np.clip((np.dot(relative,axis)+.06)/.06,0,1);fade=fade*fade*(3-2*fade)
                angle=sign*math.pi/2*fade;c=math.cos(angle);s=math.sin(angle)
                p[i]=pivot+relative*c+np.cross(axis,relative)*s+axis*np.dot(axis,relative)*(1-c)
        obj.data.vertices.foreach_set('co',p.astype(np.float32).ravel());obj.data.update()
    bm=bmesh.new();bm.from_mesh(obj.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=height*1e-6);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(obj.data);bm.free();obj.data.update()
normalization={'sourceUp':config['sourceUp'],'sourceFront':config['sourceFront'],'heightMeters':height,'scaleApplied':float(factor),'sourceOrigin':origin.tolist(),'outputGltfUp':'+Y','outputGltfFront':'+Z','footOriginY':0}

def triangle_count(obj):return sum(len(p.vertices)-2 for p in obj.data.polygons)
high_sources=[]
if manifest.get('normalBake'):
    assert len(meshes)==1 and len(meshes[0].data.uv_layers)>0, 'Normal bake currently supports one UV-mapped mesh only'
    high=meshes[0].copy();high.data=meshes[0].data.copy();bpy.context.collection.objects.link(high);high.name='TrellisHighDetail';high_sources=[high]
total=sum(triangle_count(o) for o in meshes);ratio=min(1,29000/max(total,1))
if ratio<1:
    for obj in meshes:
        bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
        modifier=obj.modifiers.new('Trellis LOD0 preparation','DECIMATE');modifier.ratio=ratio;modifier.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=modifier.name)
normal_report={'enabled':bool(high_sources),'baked':False}
if high_sources:
    low=meshes[0];scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=int(manifest.get('normalBakeSamples',16))
    image=bpy.data.images.new('Trellis baked tangent normal',width=2048,height=2048,alpha=False);image.colorspace_settings.name='Non-Color'
    for material in low.data.materials:
        if not material:continue
        material.use_nodes=True;node=material.node_tree.nodes.new('ShaderNodeTexImage');node.image=image;material.node_tree.nodes.active=node
    bpy.ops.object.select_all(action='DESELECT')
    for high in high_sources:high.select_set(True)
    low.select_set(True);bpy.context.view_layer.objects.active=low
    scene.render.bake.use_selected_to_active=True;scene.render.bake.use_clear=True;scene.render.bake.margin=12;scene.render.bake.cage_extrusion=float(manifest.get('normalBakeRayDistanceMeters',.025));scene.render.bake.max_ray_distance=float(manifest.get('normalBakeRayDistanceMeters',.025))*2
    bpy.ops.object.bake(type='NORMAL');image.pack()
    for material in low.data.materials:
        if not material:continue
        texture=material.node_tree.nodes.active;normal=material.node_tree.nodes.new('ShaderNodeNormalMap');material.node_tree.links.new(texture.outputs['Color'],normal.inputs['Color'])
        shader=next((n for n in material.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
        if shader:material.node_tree.links.new(normal.outputs['Normal'],shader.inputs['Normal'])
    for high in high_sources:bpy.data.objects.remove(high,do_unlink=True)
    normal_report['baked']=True

rig_report={'normalization':normalization,'normalBake':normal_report,'rigged':False,'rigFitReviewed':config.get('rigFitReviewed',False),'faceMorphsSynthesized':False,'growthMorphSynthesized':False,'collisionVerified':False,'playbackVerified':False}
rig=None
if config.get('rig',True):
    template=worktree/'assets-src/characters'/character_id/'beta'/f'{character_id}.blend'
    assert template.is_file(), 'Missing authorized animation/skeleton template'
    with bpy.data.libraries.load(str(template),link=False) as (data_from,data_to):
        name=character_id+'_Rig';assert name in data_from.objects;data_to.objects=[name]
    rig=data_to.objects[0];bpy.context.collection.objects.link(rig);rig.hide_set(False);rig.hide_render=False
    assert len(rig.data.bones)==53, 'Template is not the required 53-bone skeleton'
    rig.scale=(1,1,1);rig.location=(0,0,0);rig.rotation_euler=(0,0,0)
    binding=rig.copy();binding.data=rig.data.copy();binding.animation_data_clear();bpy.context.collection.objects.link(binding);binding.name='TrellisTemporaryBindingRig'
    a=math.radians(config['armDownDegrees']);b=math.radians(config['elbowDownDegrees'])
    directions={'LeftArm':(math.cos(a),0,-math.sin(a)),'RightArm':(-math.cos(a),0,-math.sin(a)),'LeftForeArm':(math.cos(b),0,-math.sin(b)),'RightForeArm':(-math.cos(b),0,-math.sin(b)),'LeftHand':(.04,0,-1),'RightHand':(-.04,0,-1)}
    animation.directed_pose(binding,directions)
    # Fingers follow the hand during A-pose fitting. directed_pose otherwise
    # counter-rotates unnamed descendants back into the world-space T pose.
    for bone in binding.pose.bones:
        if any(f in bone.name for f in ('Index','Middle','Ring','Pinky','Thumb')):
            bone.rotation_quaternion=(1,0,0,0)
    bpy.ops.object.select_all(action='DESELECT');binding.select_set(True);bpy.context.view_layer.objects.active=binding;bpy.ops.object.mode_set(mode='POSE');bpy.ops.pose.armature_apply(selected=False);bpy.ops.object.mode_set(mode='OBJECT')
    if config.get('rigLandmarks'):
        landmarks=json.loads(Path(config['rigLandmarks']).read_text(encoding='utf-8-sig'))
        bpy.ops.object.mode_set(mode='EDIT')
        for name,anchor in landmarks.items():
            bone=binding.data.edit_bones.get(name);assert bone is not None, 'Unknown bone in landmarks: '+name
            if 'head' in anchor:bone.head=anchor['head']
            if 'tail' in anchor:bone.tail=anchor['tail']
        bpy.ops.object.mode_set(mode='OBJECT')
    # Automatic heat weights use the fitted rest skeleton, not an animated pose.
    bpy.ops.object.select_all(action='DESELECT')
    for obj in meshes:obj.select_set(True)
    binding.select_set(True);bpy.context.view_layer.objects.active=binding;bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    transforms={name:np.array(binding.data.bones[name].matrix_local@rig.data.bones[name].matrix_local.inverted()) for name in rig.data.bones.keys()}
    audit={'unweightedVertices':0,'invalidVertices':0,'faceRegionSuspiciousVertices':0,'handRegionSuspiciousVertices':0,'maxInfluences':0,'weightsNormalized':True}
    hand_centers=[np.array(binding.data.bones[s+'Hand'].head_local) for s in ('Left','Right')]
    segments={b.name:(np.array(b.head_local),np.array(b.tail_local)) for b in binding.data.bones}
    def bone_distance(name,p):
        a,b=segments[name];d=b-a;t=np.clip(np.dot(p-a,d)/max(np.dot(d,d),1e-10),0,1)
        return float(np.linalg.norm(p-a-d*t))
    def eligible(name,p,skin=False):
        t=p[2]/height;x=abs(p[0])/height;arm=any(part in name for part in ('Shoulder','Arm','Hand'))
        if t>.86:return name in ('Head','Neck')
        if 'Hand' in name:return False
        if skin:return True
        if 'ForeArm' in name and t<.65 and not (.52<t<.63 and x>.14):return False
        if arm and t<.48 and x<.2:return False
        return True
    for obj in meshes:
        coords=np.array([v.co[:] for v in obj.data.vertices]);group_names={g.index:g.name for g in obj.vertex_groups};matrices=np.zeros((len(coords),4,4))
        # Below the wrists, the two hands are separate connected components
        # from the pelvis/legs. This also captures dark nail/UV-border texels.
        adjacency=[[] for _ in coords]
        for edge in obj.data.edges:
            a,b=edge.vertices;adjacency[a].append(b);adjacency[b].append(a)
        remaining=set(np.where(coords[:,2]<height*.54)[0]);hand_sides={}
        while remaining:
            seed=remaining.pop();component=[seed];stack=[seed]
            while stack:
                vertex=stack.pop()
                for neighbor in adjacency[vertex]:
                    if neighbor in remaining:remaining.remove(neighbor);component.append(neighbor);stack.append(neighbor)
            points=coords[component];center=points.mean(axis=0)
            if points[:,2].min()>height*.28 and abs(center[0])>height*.13:
                for index in component:hand_sides[index]='Left' if center[0]>0 else 'Right'
        skin_votes=np.zeros(len(coords));loop_votes=np.zeros(len(coords));images={}
        uv_layer=obj.data.uv_layers.active
        for face in obj.data.polygons:
            material=obj.data.materials[face.material_index] if obj.data.materials else None
            texture=next((node.image for node in material.node_tree.nodes if node.type=='TEX_IMAGE' and node.image),None) if material and material.use_nodes else None
            if texture and texture.name not in images:
                width,rows=texture.size;data=np.empty(width*rows*4,dtype=np.float32);texture.pixels.foreach_get(data);images[texture.name]=(width,rows,data.reshape(rows,width,4))
            for loop_index in face.loop_indices:
                vertex_id=obj.data.loops[loop_index].vertex_index;loop_votes[vertex_id]+=1
                is_skin=bool(material and 'hand' in material.name.lower())
                if texture and uv_layer:
                    width,rows,data=images[texture.name];uv=uv_layer.data[loop_index].uv;r,g,b=data[min(rows-1,max(0,int(uv.y*rows))),min(width-1,max(0,int(uv.x*width))),:3]
                    is_skin=r-g>.012 and r>b*1.05
                if is_skin:skin_votes[vertex_id]+=1
        skin_vertices=skin_votes/np.maximum(loop_votes,1)>.3
        for i,vertex in enumerate(obj.data.vertices):
            merged={}
            for group in vertex.groups:
                name=group_names.get(group.group)
                if name not in transforms or group.weight<=1e-8:continue
                if any(f in name for f in ('Index','Middle','Ring','Pinky','Thumb')):name=name.split('Hand')[0]+'Hand'
                if eligible(name,coords[i],skin_vertices[i]):
                    weight=group.weight
                    if not skin_vertices[i] and ('Arm' in name or 'Shoulder' in name) and coords[i,2]<height*.75:
                        waist={'trainer_lower':.22,'trainer_upper':.22,'trainer_free':.26,'trainer_yoga':.145,'visitor_male':.19,'visitor_female':.16}[character_id]
                        fade=float(np.clip((abs(coords[i,0])-waist+.045)/.09,0,1));weight*=fade*fade*(3-2*fade)
                    index=obj.vertex_groups[name].index;merged[index]=merged.get(index,0)+weight
            weights=sorted([(index,weight) for index,weight in merged.items() if weight>=.01],key=lambda item:item[1],reverse=True)[:4]
            if i in hand_sides:
                side=hand_sides[i]
                fade=float(np.clip((height*.54-coords[i,2])/(height*.035),0,1));fade=fade*fade*(3-2*fade)
                weights=[(obj.vertex_groups[side+'Hand'].index,fade),(obj.vertex_groups[side+'ForeArm'].index,1-fade)]
                weights=[item for item in weights if item[1]>1e-8]
            if not weights:
                candidates=[g for g in obj.vertex_groups if g.name in transforms and eligible(g.name,coords[i],skin_vertices[i])]
                nearest=min(candidates,key=lambda g:bone_distance(g.name,coords[i]));weights=[(nearest.index,1.)]
            total=sum(w for _,w in weights)
            if not total:audit['unweightedVertices']+=1;matrices[i]=np.eye(4);continue
            if not math.isfinite(total):audit['invalidVertices']+=1;continue
            dominant=group_names[weights[0][0]];audit['maxInfluences']=max(audit['maxInfluences'],len(weights))
            if coords[i,2]>height*.86 and dominant not in ('Head','Neck'):audit['faceRegionSuspiciousVertices']+=1
            if min(np.linalg.norm(coords[i]-h) for h in hand_centers)<.09 and 'Hand' not in dominant and 'ForeArm' not in dominant:audit['handRegionSuspiciousVertices']+=1
            for group in obj.vertex_groups:group.remove([i])
            for index,weight in weights:obj.vertex_groups[index].add([i],weight/total,'REPLACE');matrices[i]+=transforms[group_names[index]]*(weight/total)
        assert audit['unweightedVertices']==0 and audit['invalidVertices']==0, 'Automatic weights left invalid/unweighted vertices; inspect rig fitting'
        inverse=np.linalg.inv(matrices);rest=np.einsum('nij,nj->ni',inverse,np.column_stack([coords,np.ones(len(coords))]))[:,:3];assert np.isfinite(rest).all()
        obj.data.vertices.foreach_set('co',rest.astype(np.float32).ravel());obj.data.update();obj.parent=rig;obj.matrix_parent_inverse=Matrix.Identity(4)
        for modifier in obj.modifiers:
            if modifier.type=='ARMATURE':modifier.object=rig
    bpy.data.objects.remove(binding,do_unlink=True)
    # A quiet neutral idle keeps the arms 13 degrees from the torso and does
    # not inherit the source library's pronounced stance/finger curl.
    idle_tracks=[t for t in rig.animation_data.nla_tracks if t.name.lower()=='idle']
    for track in idle_tracks:rig.animation_data.nla_tracks.remove(track)
    def neutral_idle(t):
        d=animation.neutral_directions()
        animation.directed_pose(rig,d,bend=.25*math.sin(t*2*math.pi))
        for bone in rig.pose.bones:
            if any(f in bone.name for f in ('Index','Middle','Ring','Pinky','Thumb')):
                bone.rotation_quaternion=(1,0,0,0)
    idle=animation.original_action(rig,'trellis_idle',3,neutral_idle)
    rig.animation_data.action=None
    track=rig.animation_data.nla_tracks.new();track.name='idle';strip=track.strips.new('idle',0,idle);strip.action_frame_start=0;strip.action_frame_end=90;track.mute=True
    # Keep the neutral hand roll while walking. A fixed local quaternion still
    # inherits the source forearm's roll, so align in armature/world space.
    neutral_idle(0);bpy.context.view_layer.update()
    idle_hand={s:rig.pose.bones[s+'Hand'].matrix.to_quaternion().copy() for s in ('Left','Right')}
    idle_axis={s:(rig.pose.bones[s+'ForeArm'].matrix.to_quaternion()@Vector((0,1,0))).normalized() for s in ('Left','Right')}
    walk_track=next(t for t in rig.animation_data.nla_tracks if t.name=='walk');walk_source=walk_track.strips[0].action;walk_frames=[]
    rig.animation_data.action=walk_source
    for frame in range(int(walk_source.frame_range[0]),int(walk_source.frame_range[1])+1):
        bpy.context.scene.frame_set(frame);bpy.context.view_layer.update()
        rotations={b.name:b.matrix.to_quaternion().copy() for b in rig.pose.bones};location=rig.pose.bones['Hips'].location.copy()
        for side in ('Left','Right'):
            axis=(rotations[side+'ForeArm']@Vector((0,1,0))).normalized();rotations[side+'Hand']=idle_axis[side].rotation_difference(axis)@idle_hand[side]
        walk_frames.append((frame,rotations,location))
    rig.animation_data.nla_tracks.remove(walk_track);walk=animation.new_action(rig,'trellis_walk')
    for frame,rotations,location in walk_frames:
        animation.local_from_world(rig,rotations);rig.pose.bones['Hips'].location=location;animation.key_pose(rig,frame)
    rig.animation_data.action=None;track=rig.animation_data.nla_tracks.new();track.name='walk';strip=track.strips.new('walk',0,walk);strip.action_frame_start=walk.frame_range[0];strip.action_frame_end=walk.frame_range[1];track.mute=True
    animation.clear_pose(rig)
    clips=sorted({strip.action.name for track in rig.animation_data.nla_tracks for strip in track.strips if strip.action}) if rig.animation_data else []
    rig_report.update(rigged=True,bones=list(rig.data.bones.keys()),template=str(template),sourceClips=clips,weightAudit=audit,poseAndYogaCompatibility='Existing bone-name based poses remain addressable; runtime playback must be checked after input conversion.')
    assert all(any(name.lower().endswith(required) or required in name.lower() for name in clips) for required in ('idle','walk','wave')), 'Template missing requested clips'

for obj in meshes:obj['character_id']=character_id;obj['mindGymShading']=manifest.get('textureMode','unlit');obj['trellisSource']=True
bpy.ops.object.select_all(action='DESELECT')
for obj in meshes:obj.select_set(True)
if rig:rig.select_set(True);bpy.context.view_layer.objects.active=rig
else:bpy.context.view_layer.objects.active=meshes[0]
bpy.ops.wm.save_as_mainfile(filepath=str(output/'prepared.blend'))
bpy.ops.export_scene.gltf(filepath=str(output/'rigged.glb'),use_selection=True,export_format='GLB',export_animations=True,export_animation_mode='NLA_TRACKS',export_frame_range=False,export_morph=True,export_skins=True,export_extras=True,export_yup=True,export_force_sampling=True)
(output/'rig-report.json').write_text(json.dumps(rig_report,indent=2),encoding='utf-8')
print(json.dumps({'id':character_id,'prepared':True,'rigged':bool(rig),'reviewStillRequired':True}))

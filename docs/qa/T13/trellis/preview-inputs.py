from pathlib import Path
import bpy,json,sys,numpy as np
from mathutils import Vector,Matrix
here=Path(__file__).resolve().parent;manifest=json.loads((here/'manifest.active.json').read_text(encoding='utf-8'))
requested=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['trainer_lower','trainer_upper']
for config in manifest['characters']:
    if config['id'] not in requested:continue
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=config['input']);meshes=[o for o in bpy.context.scene.objects if o.type=='MESH'];matrices={o:o.matrix_world.copy() for o in meshes}
    coords=np.concatenate([np.array([(matrices[o]@v.co)[:] for v in o.data.vertices]) for o in meshes]);minimum=coords.min(axis=0);maximum=coords.max(axis=0);height=config['heightCm']/100;scale=height/(maximum[2]-minimum[2]);origin=np.array([(minimum[0]+maximum[0])/2,(minimum[1]+maximum[1])/2,minimum[2]])
    for o in meshes:
        p=np.array([(matrices[o]@v.co)[:] for v in o.data.vertices]);o.parent=None;o.matrix_world=Matrix.Identity(4);o.data.vertices.foreach_set('co',((p-origin)*scale).astype(np.float32).ravel());o.data.update()
        for mat in o.data.materials:
            if not mat:continue
            nodes=mat.node_tree.nodes;shader=next((n for n in nodes if n.type=='BSDF_PRINCIPLED'),None);output=next(n for n in nodes if n.type=='OUTPUT_MATERIAL');emission=nodes.new('ShaderNodeEmission');emission.inputs['Strength'].default_value=1
            if shader and shader.inputs['Base Color'].is_linked:mat.node_tree.links.new(shader.inputs['Base Color'].links[0].from_socket,emission.inputs['Color'])
            elif shader:emission.inputs['Color'].default_value=shader.inputs['Base Color'].default_value
            mat.node_tree.links.new(emission.outputs[0],output.inputs['Surface'])
    scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE_NEXT';scene.render.resolution_x=720;scene.render.resolution_y=1100;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='Standard';scene.world=bpy.data.worlds.new('QA world');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.88,.90,.93,1)
    camera=bpy.data.cameras.new('QA camera');camera.type='ORTHO';camera.ortho_scale=2.0;node=bpy.data.objects.new('QA camera',camera);scene.collection.objects.link(node);scene.camera=node
    for angle,loc in [('front',(0,-4,.9)),('back',(0,4,.9)),('45deg',(2.8,-2.8,.95))]:
        node.location=loc;node.rotation_euler=(Vector((0,0,.9))-node.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=str(here/f'raw-{config["id"]}-{angle}.png');bpy.ops.render.render(write_still=True)
print('RAW_PREVIEWS_READY')

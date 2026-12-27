"""Blender 4.3.2. Run with -- source.glb boards/crew/name. See docs/BOARD-TOUR.md."""
import bpy, bmesh, json, struct, pathlib, sys, subprocess
from mathutils import Vector

source, out = sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
rig = next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
obj = next(o for o in bpy.context.scene.objects if o.type=='MESH' and len(o.vertex_groups))
rig.data.pose_position = 'REST'
bpy.context.view_layer.objects.active=obj
# Merge vertices split only for UV islands. Preserve all UVs on the face corners.
bm=bmesh.new()
bm.from_mesh(obj.data)
bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.0001)
bm.to_mesh(obj.data)
bm.free()
obj.modifiers.clear()
mod=obj.modifiers.new('Mobile','DECIMATE')
crowd = out.endswith("-walk")
mod.ratio=.0038 if crowd else .054
bpy.ops.object.modifier_apply(modifier=mod.name)
mesh=obj.data
mesh.calc_loop_triangles()
uv=mesh.uv_layers.active.data
axes=lambda v:(v.x,v.z,-v.y)
bones=[axes(rig.matrix_world@rig.data.bones[g.name].head_local) for g in obj.vertex_groups]
assert len(bones)==24
data=bytearray()
lookup={}
ids=[]
for face in mesh.loop_triangles:
    for loop in face.loops:
        index=mesh.loops[loop].vertex_index
        v=mesh.vertices[index]
        u,t=uv[loop].uv
        key=(index,round(65535*u),round(65535*(1-t)))
        if key not in lookup:
            lookup[key]=len(lookup)
            links=sorted([(g.weight,g.group) for g in v.groups],reverse=True)[:4]
            links.extend([(0.,0)]*(4-len(links)))
            total=sum(k for k,i in links)
            assert total>0
            weights=[round(k/total*255) for k,i in links]
            weights[0]+=255-sum(weights)
            xyz=axes(obj.matrix_world@v.co)
            # Garment mask drives the existing kit colours without tinting skin or shoes.
            mask = any(g in (9,10,11,12,20) and k>.27 for k,g in links)
            mask |= (xyz[1]>.975 and xyz[1]<1.42 and abs(xyz[0])<.233)
            if 'hood' in out:
                mask = .945<xyz[1]<1.43 and abs(xyz[0])<.38 and xyz[2]>-.15
            data.extend(struct.pack('<3h3bB2H8B',*(round(k*16000) for k in xyz),
                *(round(k*127) for k in axes(v.normal)),255*int(mask),key[1]%65536,key[2]%65536,
                *(i for k,i in links),*weights))
        ids.append(lookup[key])
print('SKIN',len(lookup),len(ids)//3,len(data),bones[:4])
assert len(lookup)<65536
with open(out+'.bin','wb') as f:
    f.write(struct.pack('<4s3I',b'SK01',len(lookup),len(ids),len(bones)))
    for v in bones:f.write(struct.pack('<3f',*v))
    f.write(data)
    f.write(struct.pack('<'+'H'*len(ids),*ids))
if crowd: sys.exit(0)  # Shares the full rider texture.
# Convert the embedded base-colour material at its original UV layout.
raw=pathlib.Path(source).read_bytes()
n=struct.unpack_from('<I',raw,12)[0]
meta=json.loads(raw[20:20+n])
idx=meta['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']
image=meta['images'][meta['textures'][idx]['source']]
v=meta['bufferViews'][image['bufferView']]
start=28+n+v.get('byteOffset',0)
subprocess.run(['convert','-','-resize','1024x1024!','-quality','92',out+'.webp'],
               input=raw[start:start+v['byteLength']],check=True)

"""Bake Kenney's UV colour palette into vertex colours, no runtime GLB parser.
blender -b --python tools/boards/pack-traffic.py -- sedan.glb taxi.glb truck.glb
"""
import bpy, sys, struct
with open('boards/crew/traffic.bin','wb') as out:
    for src in sys.argv[sys.argv.index('--')+1:]:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=src)
        verts, ids, cache=[], [], {}
        for o in bpy.context.scene.objects:
            if o.type!='MESH':continue
            bpy.context.view_layer.objects.active=o
            mod=o.modifiers.new('Traffic','DECIMATE')
            mod.ratio=.33
            bpy.ops.object.modifier_apply(modifier=mod.name)
            mesh=o.data
            mesh.calc_loop_triangles()
            img=next(n.image for n in mesh.materials[0].node_tree.nodes if n.type=='TEX_IMAGE')
            w,h=img.size
            pix=img.pixels[:]
            for tri in mesh.loop_triangles:
                for i in tri.loops:
                    u,v=mesh.uv_layers.active.data[i].uv
                    p=4*(int(u*w)%w+int(v*h)%h*w)
                    colour=[round(x*255) for x in pix[p:p+3]]
                    vert=mesh.vertices[mesh.loops[i].vertex_index]
                    a=o.matrix_world@vert.co
                    n=(o.matrix_world.to_3x3().inverted().transposed()@tri.normal).normalized()
                    key=struct.pack('<3h3b3B',*[round(1000*x) for x in (a.x,a.z,-a.y)],
                        *[round(127*x) for x in (n.x,n.z,-n.y)],*colour)
                    if key not in cache:
                        cache[key]=len(verts)
                        verts.append(key)
                    ids.append(cache[key])
        print(src,len(verts),len(ids)//3)
        out.write(struct.pack('<HH',len(verts),len(ids)))
        out.write(b''.join(verts))
        out.write(struct.pack('<%dH'%len(ids),*ids))

"""Convert the MIT-licensed GodotSkate Bowlpark.glb to a compact CPU-readable park.
Usage: python tools/boards/bowl-import.py INPUT.glb boards/bowl-data.mjs
Coordinates stored in mm, divided by 1000 on load. Only geometry and rail
paths are used. All scene art and materials are supplied by Streetline.
"""
import json, struct, sys
from pathlib import Path
raw=Path(sys.argv[1]).read_bytes()
length=struct.unpack_from('<I',raw,12)[0]
d=json.loads(raw[20:20+length])
def read(idx):
 a=d['accessors'][idx];v=d['bufferViews'][a['bufferView']]
 offset=28+length+v.get('byteOffset',0)+a.get('byteOffset',0)
 fmt='<'+{'VEC3':'3','SCALAR':'1'}[a['type']]+{5123:'H',5125:'I',5126:'f',5121:'B'}[a['componentType']]
 return [struct.unpack_from(fmt,raw,offset+i*v.get('byteStride',struct.calcsize(fmt))) for i in range(a['count'])]
def primitive(node):
 return d['meshes'][node['mesh']]['primitives'][0]
def vertex(p):
 return [round((p[0]+3.45)*3000),round(p[1]*2050),round((p[2]-2.5)*3000)]
output='// Adapted from Eric Schubert’s Bowlpark, MIT. See boards/GodotSkate-LICENSE.txt.\n'
for n in d['nodes']:
 name=n['name']
 p=primitive(n)
 points=[vertex(x) for x in read(p['attributes']['POSITION'])]
 indices=[x[0] for x in read(p['indices'])]
 if name.endswith('_Mesh'):
  prefix='deck' if 'Ground' in name else 'pool'
  output+='export const '+prefix+'='+json.dumps([points,indices],separators=(',',':'))+'\n'
 if '_Rail_' in name:
  adjacent=[[] for _ in points]
  for a,b in zip(indices[::2],indices[1::2]):adjacent[a].append(b);adjacent[b].append(a)
  order=[0]
  while len(order)<len(points):
   v=next(i for i in adjacent[order[-1]] if i not in order)
   order.append(v)
  assert 0 in adjacent[order[-1]]
  output+='export const loop'+name[-1]+'='+json.dumps([[points[i][0],points[i][2]] for i in order],separators=(',',':'))+'\n'
Path(sys.argv[2]).write_text(output)

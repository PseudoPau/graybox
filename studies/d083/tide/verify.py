import json, struct
from studio import ROOT, model, validate, CAM
data = model('tide')
glb = (ROOT/'Tide.glb').read_bytes()
assert struct.unpack_from('<4sII',glb)==(b'glTF',2,len(glb))
size, kind = struct.unpack_from('<I4s',glb,12)
assert kind==b'JSON'
doc=json.loads(glb[20:20+size])
assert {m['name'] for m in doc['nodes'] if 'mesh' in m} == {v[0] for v in data}
n=sum(doc['accessors'][p['attributes']['POSITION']]['count'] for m in doc['meshes'] for p in m['primitives'])
assert n==25089*3 and len(data)==28
for key in ('Book','Orrery'):
    node=next(m for m in doc['nodes'] if m['name']==key)
    assert {doc['nodes'][i]['name'] for i in node['children']} == {v[0] for v in data if v[0].startswith(key+'__')}
book=[v for label,_,v,_ in data if label.startswith('Book__')]
left=min(min(v[::3]) for v in book)
right=max(max(v[::3]) for v in book)
top=max(max(v[1::3]) for v in book)
assert left>.423 and right<.757 and top<.858
jobs=[]
for look in ('raw','clay','paper'):
    d=validate(json.loads((ROOT/'evidence'/(look+'.json')).read_text()))
    assert d.pop('look')==look
    jobs.append(d)
assert jobs[0]==jobs[1]==jobs[2]
for p in [ROOT/'proof.png',*(ROOT/'evidence').glob('*.png')]:
    assert struct.unpack('>II',p.read_bytes()[16:24])==(1100,700)
print('Tide OK',len(data),n//3,CAM[jobs[0]['camera']])

"""python3 submit.py '{"camera":"room","sun":2.8}'"""
from studio import ROOT,validate
import json,sys,os,uuid
d=validate(json.loads(sys.argv[1]))
q=ROOT/'queue'
if q.is_symlink():raise ValueError('queue')
q.mkdir(exist_ok=True)
key='shot-'+uuid.uuid4().hex[:12]
tmp=q/(key+'.tmp')
with tmp.open('x') as f:json.dump(d,f)
os.replace(tmp,q/(key+'.json'))
print(ROOT/'renders'/key)

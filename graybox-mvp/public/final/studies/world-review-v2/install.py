"""Install only into an isolated clean worktree pinned to the actual D065 original baseline."""
from pathlib import Path
import sys, subprocess, re, shutil
root=Path(sys.argv[1]).resolve();here=Path(__file__).resolve().parent
base='a1059774933054591d21e47e8e7be0781c864eb6'
head=subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()
if head!=base:raise SystemExit('Use a separate worktree at '+base+'; refuses to patch a different revision.')
p=root/'graybox-mvp/public/final/studies'; dest=p/'world-review-v2';dest.mkdir(exist_ok=True)
s=(p/'production-recollection/passage.js').read_text();s=re.sub(r"(from\s+['\"])\./([^'\"]+)",r'\1../production-recollection/\2',s)
assert 'renderer.render(scene,camera);' in s and 'requestAnimationFrame(tick);' in s
marker="if(new URLSearchParams(location.search).get('ui')==='0')document.body.classList.add('clean');resize();requestAnimationFrame(tick);"
assert marker in s,'Unexpected original entry'
s="import {installV2} from './adapter.js';\n"+s.replace(marker,"await installV2({THREE,scene,camera,renderer,getExponent:()=>exponent,getTime:()=>worldTime});\n"+marker)
(dest/'passage-v2.js').write_text(s)
h=(p/'world-alpha/world.html').read_text().replace('../production-recollection/passage.js','./passage-v2.js').replace('ALPHA · 物质、场域与生成','D070 · REVIEW V2').replace('href="index.html"','href="../world-alpha/index.html"');(dest/'world.html').write_text(h)
for n in ['adapter.js','motions.json','graybox-v2-patch.glb']:shutil.copy2(here/n,dest/n)
print('Installed only:',dest);print('Use the existing preview server: /final/studies/world-review-v2/world.html')

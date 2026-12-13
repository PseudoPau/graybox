"""Run from studies/d084. Extract the frozen Three r182 runtime and scene helpers from 3fa4677. No network."""
from pathlib import Path
p=Path('../d083/FirstVoyage.html')
if not p.exists():p=Path('FirstVoyage.html')
src=p.read_text()
model=src.split('const model=',1)[1].split('\n',1)[0]
runtime=src.split('</script><script>',1)[1].split('function rc(){hi.innerHTML',1)[0]
assert 'Qt.fog=new Os' in runtime and 'var tu=ct' in runtime
page=Path('archive.template').read_text().replace('/*ROOM*/',model).replace('/*ENGINE*/',runtime)
Path('LivingArchive.html').write_text(page)

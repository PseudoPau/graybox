import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {sparkMaterial} from '../scripts/spark-material.mjs';

test('Spark selected article has checked provenance; bad content and paths fail', () => {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'studio-spark-'));
  const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
  try {
    fs.mkdirSync(path.join(root,'writings'));
    const text='# Original\n\nSelected writing.\n', json=JSON.stringify({schema:'spark-reader-v1',collection:'graybox',chapters:[{id:'chapter-04',title:'Selected'}]});
    fs.writeFileSync(path.join(root,'content.json'),json);
    fs.writeFileSync(path.join(root,'writings/04-selected.md'),text);
    const manifest={schema:'spark-export-v1',collection:'graybox',files:{'content.json':sha(json),'writings/04-selected.md':sha(text)}};
    fs.writeFileSync(path.join(root,'manifest.json'),JSON.stringify(manifest));
    const material=sparkMaterial(root,'chapter-04');
    assert.equal(material.text,text);assert.equal(material.title,'Selected');assert(material.source.includes(sha(text)));assert(material.source.includes('export sha256:'));
    assert.throws(()=>sparkMaterial(root,'chapter-03'),/Missing/);
    assert.throws(()=>sparkMaterial(root,'../escape'),/Select/);
    fs.writeFileSync(path.join(root,'writings/04-selected.md'),'corrupted');
    assert.throws(()=>sparkMaterial(root,'chapter-04'),/checksum/);
    manifest.files={'content.json':sha(json),'writings/04-../../escape.md':sha(text)};
    fs.writeFileSync(path.join(root,'manifest.json'),JSON.stringify(manifest));
    assert.throws(()=>sparkMaterial(root,'chapter-04'),/Unsafe/);
  } finally {fs.rmSync(root,{recursive:true,force:true})}
});

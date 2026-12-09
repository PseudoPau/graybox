import test from 'node:test';
import assert from 'node:assert/strict';
import {generatePaperGeology, PRESETS, DEFAULTS, KERNEL_VERSION} from '../public/final/toolkit/paper-geology/kernel.mjs';

for (const preset of Object.keys(PRESETS)) {
  test(preset + ': deterministic, finite, closed and consistently wound', () => {
    const a=generatePaperGeology({preset}), b=generatePaperGeology({preset});
    assert.equal(a.version,KERNEL_VERSION);
    assert.equal(a.layers.length,a.params.layers);
    let triangles=0, vertices=0;
    for (let l=0;l<a.layers.length;l++) {
      const g=a.layers[l], h=b.layers[l], n=g.positions.length/3;
      assert.deepEqual(g.positions,h.positions);
      assert.deepEqual(g.indices,h.indices);
      assert.equal(g.uvs.length,n*2);
      assert.equal(g.topVertexCount*2,n);
      assert.ok(g.uvs.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
      assert.equal(g.edge.length,(a.params.samples+1)*3);
      assert.ok(g.positions.every((x,i)=>Number.isFinite(x)&&x>=a.bounds.min[i%3]&&x<=a.bounds.max[i%3]));
      assert.ok(g.indices.every(x=>x<n));
      const edges=new Map();
      let volume=0;
      for(let i=0;i<g.indices.length;i+=3){
        const [x,y,z]=g.indices.subarray(i,i+3);
        assert.ok(x!==y&&y!==z&&x!==z);
        const A=g.positions.subarray(x*3,x*3+3), B=g.positions.subarray(y*3,y*3+3), C=g.positions.subarray(z*3,z*3+3);
        const u=B.map((v,j)=>v-A[j]),v=C.map((w,j)=>w-A[j]);
        const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
        assert.ok(Math.hypot(...cross)>1e-9,'nondegenerate triangle');
        volume+=(A[0]*cross[0]+A[1]*cross[1]+A[2]*cross[2])/6;
        for(const [m,k] of [[x,y],[y,z],[z,x]]){
          const key=Math.min(m,k)+':'+Math.max(m,k), old=edges.get(key)||[0,0];
          old[0]++;old[1]+=m<k?1:-1;edges.set(key,old);
        }
      }
      assert.ok(volume>0,'outward orientation');
      for(const [count,balance] of edges.values()){assert.equal(count,2);assert.equal(balance,0);}
      for(let k=0;k<g.topVertexCount;k++){
        const t=k*3,bottom=(k+g.topVertexCount)*3;
        assert.equal(g.positions[t],g.positions[bottom]);
        assert.equal(g.positions[t+2],g.positions[bottom+2]);
        assert.ok(g.positions[t+1]>g.positions[bottom+1]);
      }
      vertices+=n;triangles+=g.indices.length/3;
    }
    assert.deepEqual(a.stats,{vertices,triangles,layers:a.layers.length});
  });
}
test('seed changes the specimen; zero damage/overhang/curl remain legal',()=>{
  const a=generatePaperGeology({seed:1}),b=generatePaperGeology({seed:2});
  assert.notDeepEqual(a.layers[0].positions,b.layers[0].positions);
  assert.ok(generatePaperGeology({tear:0,overhang:0,curl:0,relief:0}).layers.length);
});
test('invalid input is rejected before allocation',()=>{
  for(const input of [null,{seed:-1},{samples:193},{rows:3},{layers:33},{width:NaN},{preset:'unknown'},{thickness:DEFAULTS.spacing},{tear:1.1},{foo:1}]) assert.throws(()=>generatePaperGeology(input));
});
test('bounded high-resolution budget',()=>{
  const g=generatePaperGeology({layers:32,samples:192,rows:32});
  assert.equal(g.stats.vertices,32*2*193*33);
  assert.ok(g.stats.triangles<850000);
});

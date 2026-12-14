// Graybox Study 001 — dependency-free paper strata geometry.
export const KERNEL_VERSION = "0.1.0";
export const DEFAULTS = Object.freeze({
  "seed": 20261209,
  "width": 12,
  "depth": 5,
  "layers": 13,
  "samples": 96,
  "rows": 12,
  "spacing": 0.34,
  "thickness": 0.22,
  "relief": 0.34,
  "overhang": 0.55,
  "tear": 0.65,
  "curl": 0.65
});
export const PRESETS = Object.freeze({
  "terraced": {},
  "fractured": {
    "seed": 812,
    "tear": 0.92,
    "overhang": 0.8,
    "curl": 0.38,
    "relief": 0.48
  },
  "delaminated": {
    "seed": 451,
    "layers": 17,
    "spacing": 0.27,
    "thickness": 0.13,
    "tear": 0.35,
    "overhang": 0.4,
    "curl": 1,
    "relief": 0.24
  }
});
function hash(seed,x,y=0){let n=(seed^Math.imul(x,0x9e3779b1)^Math.imul(y,0x85ebca6b))|0;n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return ((n^(n>>>16))>>>0)/4294967295;}
function noise(seed,x,y=0){const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,t=a*a*(3-2*a),v=b*b*(3-2*b);const h=(p,q)=>hash(seed,p,q)*2-1;return (h(i,j)*(1-t)+h(i+1,j)*t)*(1-v)+(h(i,j+1)*(1-t)+h(i+1,j+1)*t)*v;}
export function generatePaperGeology(options={}){
  if(!options||typeof options!=="object"||Array.isArray(options))throw new TypeError("options must be an object");
  const preset=options.preset??"terraced";
  if(!Object.prototype.hasOwnProperty.call(PRESETS,preset))throw new RangeError("unknown preset");
  for(const k of Object.keys(options))if(k!=="preset"&&!Object.prototype.hasOwnProperty.call(DEFAULTS,k))throw new RangeError("unknown option "+k);
  const p={...DEFAULTS,...PRESETS[preset],...options,preset};
  const ranges={seed:[0,4294967295,1],width:[2,30],depth:[2,20],layers:[3,32,1],samples:[24,192,1],rows:[4,32,1],spacing:[.12,.8],thickness:[.04,.5],relief:[0,1],overhang:[0,1],tear:[0,1],curl:[0,1]};
  for(const [k,[lo,hi,integer]] of Object.entries(ranges)){const v=p[k];if(!Number.isFinite(v)||v<lo||v>hi||(integer&&!Number.isInteger(v)))throw new RangeError(k+" outside supported domain");}
  if(p.thickness>p.spacing*.72)throw new RangeError("thickness must be <= 0.72 * spacing");
  const W=p.width,D=p.depth,S=p.samples,R=p.rows,N=(S+1)*(R+1),layers=[],min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  const palette=["#e1dacb","#cbb18c","#c6ab9e","#a1b4c0","#d5a9ad","#e9e3d4"];
  const seed=p.seed|0;
  const height=(x,z)=>p.relief*(.52*noise(seed+11,x*.22,z*.22)+.25*noise(seed+12,x*.63,z*.63)+.1*noise(seed+13,x*1.6,z*1.6));
  let triangles=0,vertices=0;
  for(let l=0;l<p.layers;l++){
    const layerSeed=(seed+Math.imul(l+1,7919))|0;
    const pos=new Float32Array(2*N*3),uvs=new Float32Array(2*N*2),edge=new Float32Array((S+1)*3),idx=[];
    const t=p.thickness*(.86+.14*hash(layerSeed,23));
    const free=(p.spacing-t)*.30;
    const rank=l/(p.layers-1);
    // A shared slow front plus layer-specific ledges and sparse tear notches.
    const dents=Array.from({length:3+Math.floor(hash(layerSeed,8)*5)},(_,i)=>({at:hash(layerSeed,30+i),span:.008+.035*hash(layerSeed,80+i),depth:.04+.16*hash(layerSeed,120+i)}));
    for(let i=0;i<=S;i++){
      const u=i/S,x=(u-.5)*W;
      let notch=0;for(const d of dents){const f=Math.max(0,1-Math.abs(u-d.at)/d.span);notch=Math.max(notch,d.depth*f);}
      const common=.16*noise(seed+21,u*3.4)+.07*noise(seed+22,u*10.5);
      const ledge=p.overhang*(.12+.22*noise(layerSeed,u*3.6)+.11*noise(layerSeed+4,u*8));
      const damage=p.tear*(.065*noise(layerSeed+5,u*37)+.025*noise(layerSeed+6,u*83)-notch);
      const front=D*(.5+common*.25+ledge*.23+damage*.24);
      for(let j=0;j<=R;j++){
        const v=j/R,z=-D/2+(front+D/2)*v;
        // Shared surface in physical x/z coordinates; constrained local departure
        // is bounded by free inter-layer space. Curl is concentrated at free edge.
        const fold=free*(.30*noise(layerSeed+7,u*5,v*3)+.15*noise(layerSeed+8,u*17,v*6));
        const curl=free*p.curl*Math.pow(v,5)*(.55+.45*noise(layerSeed+9,u*7));
        const y=l*p.spacing+height(x,z)+fold+curl;
        const k=j*(S+1)+i;
        for(let side=0;side<2;side++){
          const a=k+side*N, yy=y+(side?-t/2:t/2);pos.set([x,yy,z],a*3);uvs.set([u,v],a*2);
          for(let d=0;d<3;d++){const v0=pos[a*3+d];min[d]=Math.min(min[d],v0);max[d]=Math.max(max[d],v0);}
        }
        if(j===R)edge.set([x,y+t/2,z],i*3);
      }
    }
    for(let j=0;j<R;j++)for(let i=0;i<S;i++){const a=j*(S+1)+i,b=a+1,c=a+S+1,d=c+1;idx.push(a,c,b,b,c,d,a+N,b+N,c+N,b+N,d+N,c+N);}
    const rim=[];for(let i=0;i<=S;i++)rim.push(i);for(let j=1;j<=R;j++)rim.push(j*(S+1)+S);for(let i=S-1;i>=0;i--)rim.push(R*(S+1)+i);for(let j=R-1;j>0;j--)rim.push(j*(S+1));
    for(let i=0;i<rim.length;i++){const a=rim[i],b=rim[(i+1)%rim.length];idx.push(a,b,b+N,a,b+N,a+N);}
    const color=palette[Math.min(palette.length-1,Math.floor(rank*palette.length))];
    layers.push({id:"stratum-"+String(l).padStart(2,"0"),color,positions:pos,uvs,indices:new Uint32Array(idx),topVertexCount:N,edge});vertices+=2*N;triangles+=idx.length/3;
  }
  return {version:KERNEL_VERSION,params:p,layers,bounds:{min,max},anchors:{back:[0,0,-D/2],center:min.map((v,i)=>(v+max[i])/2),front: Array.from(layers.at(-1).edge.slice(Math.floor(S/2)*3,Math.floor(S/2)*3+3))},stats:{vertices,triangles,layers:layers.length}};
}

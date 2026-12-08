// Disposable G1 rules. One tick is 1/8 second of visible, unpaused time.
export function random(s) {
  s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0;
  return s.rng / 4294967296;
}
const adjacency = new WeakMap();
export function neighbors(fixture, index) {
  if (!adjacency.has(fixture)) adjacency.set(fixture, fixture.cells.map(p =>
    fixture.cells.flatMap((c, i) => c.home.reduce((n, v, k) => n + Math.abs(v - p.home[k]), 0) === 1 ? [i] : [])));
  return adjacency.get(fixture)[index];
}
export function createEcology(fixture, seed) {
  const s = {schema:2, seed:seed >>> 0, rng:seed >>> 0, tick:0, seq:0, events:[], actions:[], cells:[]};
  const seam = random(s) * 1.4 - .7;
  s.cells = fixture.cells.map(p => {
    const r = random(s), [x,y,z] = p.home;
    // Related surfaces, rather than a different random material on every cell.
    const kind = x + y * .45 + Math.sin(z + seam) * .55 > 1.25 + seam ? 1 :
      x - y * .4 + z * .3 < -1.3 + seam ? 2 : 0;
    return {id:p.id, kind, health:.85 + random(s) * .15, wet:0,
      alive:Math.abs(x) + Math.abs(y) + Math.abs(z) < 4.3 || r > .28,
      parent:null, scar:0, seeded:false, seedAge:0, growth:0, failed:false};
  });
  return s;
}
// The v1 localStorage entry remains untouched; migrate into a separate v2 slot.
export function upgradeEcology(saved, fixture) {
  if (![1,2].includes(saved?.schema) || saved.cells?.length !== fixture.cells.length ||
      !Number.isInteger(saved.seed) || !Number.isInteger(saved.rng) || !Number.isFinite(saved.tick) ||
      !Array.isArray(saved.events) || !Array.isArray(saved.actions) || !Number.isInteger(saved.seq) ||
      !saved.cells.every((c,i) => c.id === fixture.cells[i].id && Number.isInteger(c.kind) && c.kind >= 0 && c.kind <= 3 &&
        typeof c.alive === 'boolean' && Number.isFinite(c.health) && c.health >= 0 && c.health <= 1 &&
        Number.isFinite(c.wet) && c.wet >= 0 && c.wet <= 1)) return null;
  const s = structuredClone(saved);
  s.cells.forEach(c => {
    if (s.schema === 1) Object.assign(c, {scar:1-c.health, seeded:false, seedAge:0, growth:c.kind===3?Math.max(.08,c.health):0, failed:false});
  });
  if (!s.cells.every(c => Number.isFinite(c.scar) && c.scar >= 0 && c.scar <= 1 &&
      Number.isFinite(c.growth) && c.growth >= 0 && c.growth <= 1 && typeof c.seeded === 'boolean' &&
      Number.isFinite(c.seedAge) && c.seedAge >= 0 && typeof c.failed === 'boolean')) return null;
  s.schema = 2;
  s.events = s.events.slice(-80); s.actions = s.actions.slice(-512);
  return s;
}
function record(s, kind, id, from=null) {
  s.events.push({seq:++s.seq, tick:s.tick, kind, id, from}); s.events = s.events.slice(-80);
}
export function intervene(s, fixture, index, tool) {
  if (!Number.isInteger(index) || index < 0 || index >= s.cells.length || !['touch','wet','seed'].includes(tool)) throw Error('Invalid intervention');
  const cell = s.cells[index], near = neighbors(fixture,index);
  if (!cell.alive || (tool === 'seed' && (cell.seeded || cell.growth > 0))) return false;
  if (tool === 'touch') {
    const damage = cell.kind === 1 ? .045 : cell.kind === 2 ? .12 : .09;
    cell.health = Math.max(0, cell.health-damage);
    cell.scar = Math.min(1, cell.scar+damage); cell.growth = Math.max(0,cell.growth-.08);
  }
  if (tool === 'wet') {
    cell.wet = 1;
    for (const i of near) if (s.cells[i].alive) s.cells[i].wet = Math.min(1,s.cells[i].wet+.14);
  }
  // A seed is a separate deposit, never an instant conversion or free water.
  if (tool === 'seed') Object.assign(cell,{seeded:true,seedAge:0,failed:false,parent:'visitor'});
  s.actions.push({tick:s.tick,index,tool}); s.actions = s.actions.slice(-512);
  record(s,tool,cell.id); return true;
}
export function evolve(s, fixture) {
  s.tick++;
  const old = s.cells.map(c => ({...c}));
  for (let i=0;i<s.cells.length;i++) {
    const cell=s.cells[i], prior=old[i], near=neighbors(fixture,i);
    if (!prior.alive) continue;
    const living=near.filter(j=>old[j].alive);
    const neighborWet=living.reduce((n,j)=>n+old[j].wet,0)/Math.max(living.length,1);
    cell.wet=Math.max(0,Math.min(1,prior.wet*(cell.kind===2?.995:.985)+(neighborWet-prior.wet)*.06));
    if (cell.kind===0 && cell.wet>.25) cell.health-=cell.wet*.003;
    if (cell.kind===1 && cell.wet>.15) cell.health-=cell.wet*.0004;
    if (cell.seeded) {
      cell.seedAge++;
      if (cell.seedAge>=24 && cell.wet>.12) {
        cell.seeded=false; cell.growth=.04; record(s,'germinate',cell.id,cell.parent);
      } else if (cell.seedAge>=80 && cell.wet<=.12) {
        cell.seeded=false; cell.failed=true; record(s,'seed-failed',cell.id,'dry');
      }
    }
    if (cell.growth>0) {
      cell.growth=Math.min(1,Math.max(0,cell.growth+(cell.wet>.08?.014*cell.wet:-.0012)));
      if (cell.growth>.3 && cell.wet>.12 && random(s)<.055) {
        const empty=near.filter(j=>!old[j].alive&&!s.cells[j].alive);
        if (empty.length) {
          const j=empty[Math.floor(random(s)*empty.length)];
          Object.assign(s.cells[j],{alive:true,kind:3,health:.65,wet:cell.wet*.8,growth:.06,parent:cell.id,seeded:false,seedAge:0,failed:false,scar:0});
          cell.wet*=.85; record(s,'sprout',s.cells[j].id,cell.id);
        }
      }
      if (cell.growth===0) record(s,'wither',cell.id);
    }
    if (cell.kind===3) cell.health=cell.growth>0?Math.max(.1,cell.health):cell.health-.01;
    if (cell.health<=.035) {
      Object.assign(cell,{alive:false,health:0,seeded:false,growth:0}); record(s,'fracture',cell.id);
    }
  }
  return s;
}
export function ecologyMatter(fixture,s) {
  return fixture.cells.map((p,i)=>({id:p.id,x:p.home[0]*1.12,y:p.home[1]*1.12,z:p.home[2]*1.12,rank:p.rank,
    material:s.cells[i].kind,alive:s.cells[i].alive,health:s.cells[i].health,wet:s.cells[i].wet,
    growth:s.cells[i].growth,seeded:s.cells[i].seeded,failed:s.cells[i].failed,scar:s.cells[i].scar}));
}

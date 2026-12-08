import {smooth,seeded} from './model.js';
import {scoreCurve,experienceAt} from './experience-score.js';
import {laminaPoint} from './spatial-model.js';
import {MATERIAL_GENE} from './genealogy-config.js';
export function linearCoordinate(e){
  const knots=[[-9,-2.2],[-6,-1.35],[-3,-1],[0,0],[3,1],[6,2],[9,3]];
  if(e<=-9)return -2.2;if(e>=9)return 3;
  for(let i=1;i<knots.length;i++)if(e<=knots[i][0]){const [a,x]=knots[i-1],[b,y]=knots[i];return x+(y-x)*(e-a)/(b-a);}
}
export function carrierPoint(t){return [.32*Math.sin(.75*t),.48*Math.cos(.45*t),t];}
export const materialPoint=(sheet,u,z)=>laminaPoint(MATERIAL_GENE.sheets[sheet],u,z);
export function materialSamples(){
  const r=seeded(MATERIAL_GENE.seed),records=[];
  for(let sheet=0;sheet<4;sheet++)for(let i=0;i<84;i++){
    const u=-5.6+r()*11.2,z=-15+r()*23;
    records.push({id:`${MATERIAL_GENE.id}/${sheet}/${i}`,sheet,u,z,point:materialPoint(sheet,u,z),length:.12+r()*.28});
  }
  return records;
}
export function genealogyAt(e,reduced=false){
  const mapped=e>=0?e:e>=-3?e*.85/3:-.85+(e+3)*1.35/3;
  const inherited=experienceAt(mapped,reduced);
  const extraction=smooth(3.45,5.95,-e),decay=smooth(6.5,8.7,-e);
  const visual=linearCoordinate(e)+(e<0&&e> -6?(inherited.visualExponent-mapped)*.18:0);
  const baseRate=e< -6?.85/3:e< -3?.35/3:1/3;
  const coordinateRate=baseRate+(e<0&&e> -6?(inherited.visualRate-1)*(e>=-3?.85/3:1.35/3)*.18:0);
  return {...inherited,exponent:e,visualCoordinate:visual,
    localPulseRate:inherited.visualRate,coordinateRate,visualRate:coordinateRate/baseRate,
    extraction,sectioning:smooth(3.25,5.4,-e),notation:smooth(4.3,5.95,-e)*(1-decay),decay,
    peel:smooth(.55,2.9,-e),board:smooth(6.3,8.7,-e),
    event:e>6.8?'extent':e>3.6?'organization':e>1.2?'terrain':e>.05?'place':e> -3.05?'material-disclosure':e> -6.2?'structure-extraction':e> -8.2?'traces':'arrival',
    light:scoreCurve([[-9,1.1],[-6,1.15],[-3,.87],[0,1.1],[3,1.1],[6,1.12],[9,.9]],e)*(e<0&&e> -6?inherited.light/1.2:1),
    fov:e<0&&e> -6?inherited.fov:scoreCurve([[-9,43],[-6,49],[0,46],[3,48],[6,51],[9,52]],e),
    pressure:e>=0?scoreCurve([[0,0],[1.1,.12],[2.1,.65],[3,.05],[4.3,.35],[6,.02],[9,0]],e):inherited.pressure,
  };
}
export function genealogyLayer(config,e,score=genealogyAt(e)){
  const scale=10**(linearCoordinate(config.exponent)-score.visualCoordinate);
  const opacity=smooth(config.inner,config.inner+.65,e)*(1-smooth(config.outer-.65,config.outer,e));
  return {scale,opacity};
}
export function genealogyResident(config,e,margin=0){return e<=config.outer+margin&&e>=config.inner-margin;}
export function sectionPoint(sheet,u,center,z,amount){return materialPoint(sheet,u,center+(z-center)*(1-amount*.97));}
export function textFragmentOffset(index,count,amount){return [(index/Math.max(1,count-1)-.5)*amount*2,Math.sin(index*1.73)*amount*1.2,Math.cos(index*.89)*amount*.8];}

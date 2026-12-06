// Seven semantic worlds, nineteen named states, six resident render roots.
// Matter / representation deliberately share one root and one geometric dataset.
export const WORLD_GENEALOGY=[
  {id:'extent',anchor:9,name:'已知世界 / Extent',family:'Square',relation:'containment',child:'organization'},
  {id:'organization',anchor:6,name:'空间组织 / Organization',family:'Square · Fiber & Line',relation:'containment',child:'terrain'},
  {id:'terrain',anchor:3,name:'材料地貌 / Terrain',family:'Surface & Image',relation:'containment',child:'object'},
  {id:'object',anchor:0,name:'黑色物件 / Black square',family:'Square · Surface & Image',relation:'containment',child:'matter'},
  {id:'matter',anchor:-3,name:'材料内部 / Matter',family:'Fiber & Line · Surface & Image',relation:'representation',child:'rules'},
  {id:'rules',anchor:-6,name:'认知与规则 / Rules',family:'Square · Fiber & Line',relation:'generation',child:'human'},
  {id:'human',anchor:-9,name:'留言处 / Human presence',family:'Surface & Image',relation:'return',child:null},
];
const titles=['已知世界的边界 / The known extent','人造宇宙 / An artificial universe','组织的外部 / Outside the order','巨构 / Megastructure','空间的编织 / Woven space','建筑的切面 / Architectural sections','材料地貌 / Material terrain','峡谷与切层 / Canyons and strata','场所的外部 / Outside the place','黑色方块 / Black square','表面成为空间 / A surface becomes space','印迹与纤维 / Ink and fiber','材料内部 / Inside matter','纤维的断面 / Fiber sections','晶体与颗粒 / Samples and order','表征与符号 / Representation and rules','残余的痕迹 / Residual traces','最后的表面 / The last surface','留言处 / The visitors’ ledger'];
export const GENEALOGY_NODES=titles.map((title,i)=>({exponent:9-i,title,world:WORLD_GENEALOGY[Math.min(6,Math.floor(i/3))].id}));
export const GENEALOGY_LAYERS=[
  {exponent:9,genealogy:'extent',seed:109,outer:10,inner:5.5},
  {exponent:6,genealogy:'organization',seed:106,outer:9.5,inner:2.4},
  {exponent:3,genealogy:'terrain',seed:103,outer:6.4,inner:-.7},
  {exponent:0,genealogy:'object',seed:11,outer:3.4,inner:-3.6},
  {exponent:-3,genealogy:'matter',seed:23,outer:.4,inner:-8.7},
  {exponent:-9,genealogy:'human',seed:91,outer:-5.9,inner:-10},
].map(c=>({...c,fibers:0,grains:0,strands:0}));
export const GENEALOGY_RELATIONS=[
  {from:'extent',to:'organization',kind:'containment',parent:9,child:6,ratio:.1,witness:'organization-in-unit',inheritance:'The selected unit contains the actual child structure.'},
  {from:'organization',to:'terrain',kind:'containment',parent:6,child:3,ratio:.1,witness:'terrain-as-constituent-slab',inheritance:'The constituent slab is the actual terrain root.'},
  {from:'terrain',to:'object',kind:'containment',parent:3,child:0,ratio:.1,witness:'place-in-cut',inheritance:'The site and black object occupy the cleft.'},
  {from:'object',to:'matter',kind:'containment',parent:0,child:-3,ratio:.1,witness:'lamina-23-in-black-object',inheritance:'The small weft seam is the same lamina-23 dataset.'},
  {from:'matter',to:'rules',kind:'representation',parent:-3,child:-3,ratio:1,witness:'carrier-knot',inheritance:'One root: strips contract onto their own sampled sections; K centres remain fixed.'},
  {from:'rules',to:'human',kind:'generation',parent:-3,child:-9,inheritance:'The K rule grows cross-sectional frames; spatial text recedes towards an already visible named surface. Family correspondence, not an exact geometric identity.'},
];
export const MATERIAL_GENE={id:'lamina-23',seed:23,
  sheets:[{side:-1,x:1.2,phase:.2},{side:1,x:1.55,phase:2},{side:-1,x:2.35,phase:1.1},{side:1,x:2.8,phase:3.1}],
  sections:[-14,-10,-6,-2,2,6],uMin:-6,uMax:6,zMin:-16,zMax:9,
  formula:'x = ±(a + .28 sin(.48z + φ) + .13 cos(2.4u + .2z))',
  carrierFormula:'K(t) = (.32 sin(.75t), .48 cos(.45t), t)',
};

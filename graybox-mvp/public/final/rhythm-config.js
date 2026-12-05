import {fieldFor} from './field-config.js';
const body=(position,size,color,rotation=[0,0,0])=>({position,size,color,rotation,relation:'still',offset:[0,0,0],rate:1});
export const RHYTHM_FIELDS={
  open:{...fieldFor({kind:'structure'}),square:{side:1.45,color:'#171c18'},detail:10},
  compressed:{square:{side:.72,color:'#242b21'},outline:true,detail:24,bodies:[
    body([-1.25,.1,1],[.3,5.6,3.7],'#c0ad87',[.02,.09,-.025]),
    body([1.3,-.2,.7],[.28,5.8,3.3],'#b5ad96',[-.03,-.08,.035]),
    body([0,2.55,-.1],[2.9,.25,3.8],'#d3bfa1'),
    body([0,-2.6,-.4],[3.2,.22,4.6],'#cbb999'),
  ],lines:[]},
  inscription:{square:{side:1.35,color:'#172220'},outline:true,detail:8,bodies:[
    body([-2.4,.45,-1.3],[1.1,4.4,.035],'#e4e3d8',[0,.18,-.08]),
    body([.3,-1.9,-2],[4.3,.4,.025],'#becbc4',[.06,-.1,.03]),
  ],lines:[
    {points:[[-3,1.7,1],[-1.7,1.7,1],[-1.7,.7,1]],color:'#3b5550'},
    {points:[[1.2,-1.3,-1],[3.7,-1.3,-1],[3.7,1.6,-1]],color:'#596a62'},
  ],notation:[
    {text:'∂ / ∂s',position:[-2.85,1.4,.8],width:2.3},
    {text:'x ↦ 10⁻ˢ · x',position:[1.25,.8,-1.5],width:3},
    {text:'[ a trace of a surface ]',position:[-2.5,-2.2,.5],width:4.7},
  ]},
};

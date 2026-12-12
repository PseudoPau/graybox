import {beatIds} from './scenes.js';
export const STORAGE_KEY='graybox.d082.archive.v1';
export function createArchive(storage){
 let state={schemaVersion:1,unlocked:[],voyage:[],navigation:[]},issue=storage?null:'storage-unavailable';
 try{const raw=storage?.getItem(STORAGE_KEY);if(raw){const parsed=JSON.parse(raw);if(parsed.schemaVersion!==1||!Array.isArray(parsed.unlocked)||!Array.isArray(parsed.voyage))throw Error('unsupported archive');state={schemaVersion:1,navigation:(Array.isArray(parsed.navigation)?parsed.navigation:[]).filter(x=>Number.isFinite(x.scale)&&x.scale>=-9&&x.scale<=9&&typeof x.at==='string').slice(-256),unlocked:[...new Set(parsed.unlocked.filter(id=>beatIds.has(id)))],voyage:parsed.voyage.filter(x=>beatIds.has(x.beatId)&&Number.isFinite(x.scale)).slice(-128)};}}
 catch{issue='archive-reset';}
 const unlocked=new Set(state.unlocked);let lastCell=null;
 function persist(){try{storage?.setItem(STORAGE_KEY,JSON.stringify(state));}catch{issue='storage-unavailable';}}
 return {
  visit(id,scale){if(!beatIds.has(id)||unlocked.has(id))return;unlocked.add(id);state.unlocked=[...unlocked];state.voyage.push({beatId:id,scale:+scale.toFixed(4),at:new Date().toISOString()});state.voyage=state.voyage.slice(-128);persist();},
  track(scale){const cell=Math.round(scale*4);if(cell===lastCell)return;lastCell=cell;state.navigation.push({scale:+scale.toFixed(4),at:new Date().toISOString()});state.navigation=state.navigation.slice(-256);persist();},
  snapshot(){return {...state,navigation:state.navigation.map(x=>({...x})),unlocked:[...unlocked],voyage:state.voyage.map(x=>({...x})),issue};},
  persist
 };
}

import {SITES,ALARMS,HZ,CITIES,COUNTIES,WATERS} from './data.js';
export const state={city:null,county:null,site:null,topic:'all',dim:'3d',tab:'alarm'};
const L=[];export const onChange=f=>L.push(f);
export function set(p){Object.assign(state,p);L.forEach(f=>f(p))}
export const inScope=s=>(state.city==null||s.ci===state.city)&&(state.county==null||s.ki===state.county)&&(state.site==null||s===state.site);
export const scopeSites=()=>SITES.filter(inScope);
export const topicOk=a=>a.emg||state.topic==='all'||state.topic==='emg'?true:state.topic==='power'?/变电站|换流站/.test(a.site.type):a.cat===state.topic;
export const scopeAlarms=()=>ALARMS.filter(a=>inScope(a.site)&&topicOk(a));
export const scopeHz=()=>HZ.filter(h=>inScope(h.site));
export const scopeName=()=>state.site?state.site.name:state.county!=null?CITIES[COUNTIES[state.county].city].name+' · '+COUNTIES[state.county].name:state.city!=null?CITIES[state.city].name:'全省';
export const scopeK=()=>Math.max(.04,scopeSites().length/SITES.length);
export const isTwin=()=>state.dim==='3d'&&!!state.site;

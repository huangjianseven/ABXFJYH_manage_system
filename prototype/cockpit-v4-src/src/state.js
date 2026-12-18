import {SITES,CITIES,COUNTIES,ROLES} from './model.js';
// topic: all 综合 / sec 安防 / fire 消防；lv/stg/type/devCat 为联动筛选；view: map / twin
export const state={city:null,county:null,site:null,topic:'all',role:'prov',lv:null,stg:null,type:null,devCat:null,layers:{},view:'map',sumTab:'sec',catF:null,stTab:null};
const L=[];export const onChange=f=>L.push(f);
export function set(p){Object.assign(state,p);L.forEach(f=>f(p))}
export const role=()=>ROLES.find(r=>r.id===state.role);
export const inScope=s=>(state.city==null||s.ci===state.city)&&(state.county==null||s.ki===state.county)&&(state.site==null||s===state.site);
export const inArea=s=>(state.city==null||s.ci===state.city)&&(state.county==null||s.ki===state.county);
export const topicCat=()=>state.topic==='all'?null:state.topic;
export const scopeName=()=>state.site?state.site.name:state.county!=null?COUNTIES[state.county].name:state.city!=null?CITIES[state.city].name:'全省';
export const canDispatch=s=>role().dispatch&&role().scope(s);

import {readLocal,writeLocal} from '../storage.js';
const key='nagachi.interest-receipts.v50',life=90*86400000;
export function interestHistory(now=Date.now()){
 const rows=readLocal(key,[]);
 return Array.isArray(rows)?rows.filter(x=>x&&typeof x.id==='string'&&x.id.length<=120&&typeof x.name==='string'&&x.name.length<=160&&Number.isFinite(x.at)&&x.at<=now&&now-x.at<life).slice(0,100):[];
}
export function rememberInterest(p,now=Date.now()){
 if(!p||p.isDemo||typeof p.id!=='string'||typeof p.name!=='string')return false;
 return writeLocal(key,[{id:p.id.slice(0,120),name:p.name.slice(0,160),at:now},...interestHistory(now).filter(x=>x.id!==p.id)].slice(0,100));
}
export function clearInterestHistory(){return writeLocal(key,[])}

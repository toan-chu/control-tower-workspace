const prefix = 'cw09:';
const cache = new Map();
export async function loadGroup(name) {if(cache.has(name))return structuredClone(cache.get(name));const response=await fetch(`data/${name}.json`,{cache:'no-store'});if(!response.ok)throw new Error(`Missing sample group: ${name}`);const initial=await response.json(),saved=localStorage.getItem(prefix+name),data=saved?JSON.parse(saved):initial;cache.set(name,data);return structuredClone(data);}
export function saveGroup(name,value){cache.set(name,structuredClone(value));localStorage.setItem(prefix+name,JSON.stringify(value));dispatchEvent(new CustomEvent('sample-change',{detail:{name}}));}
const extraKeys=['ct-contact-edits','ct-user'];
export function resetSamples(){for(const key of Object.keys(localStorage))if(key.startsWith(prefix)||extraKeys.includes(key))localStorage.removeItem(key);cache.clear();dispatchEvent(new Event('sample-change'));}
export function exportFeedback(){const changes=Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith(prefix)).map(k=>[k.slice(prefix.length),JSON.parse(localStorage.getItem(k))]));const file=new Blob([JSON.stringify({exportedAt:new Date().toISOString(),changes},null,2)],{type:'application/json'}),link=document.createElement('a');link.href=URL.createObjectURL(file);link.download='control-tower-gop-y.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);}

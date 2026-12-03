import {h,render,Component as PreactComponent,Fragment} from '../vendor/preact.module.js';
import htm from '../vendor/htm.module.js';
import {resetSamples,exportFeedback,saveGroup} from './store.js';
import {resolve,SLUGS,ROUTES} from './routes.js';

const html=htm.bind(h);
const templates=new Map();
const expression=/{{\s*([^{}]+?)\s*}}/g;
const booleanAttributes=new Set(['checked','disabled','open','selected','multiple','required','readonly','autofocus','hidden','draggable']);
const eventNames={onclick:'onClick',oninput:'onInput',onchange:'onChange',onkeydown:'onKeyDown',onfocus:'onFocus',onblur:'onBlur',ondragstart:'onDragStart',ondragend:'onDragEnd',ondragover:'onDragOver',ondragleave:'onDragLeave',ondrop:'onDrop',onpointerdown:'onPointerDown',onpointermove:'onPointerMove',onpointerup:'onPointerUp',onpointerleave:'onPointerLeave',onpointercancel:'onPointerCancel',onwheel:'onWheel'};

export function valueOf(source,scope){
  const key=source.trim();
  if(key==='true')return true;
  if(key==='false')return false;
  if(key==='null')return null;
  if(/^-?\d+(?:\.\d+)?$/.test(key))return Number(key);
  return key.split('.').reduce((value,part)=>value?.[part],scope);
}
export function interpolate(source,scope){
  const exact=source.match(/^{{\s*([^{}]+?)\s*}}$/);
  if(exact)return valueOf(exact[1],scope);
  return source.replace(expression,(_whole,path)=>String(valueOf(path,scope)??''));
}
export function propName(name){return name.replace(/-([a-z])/g,(_match,letter)=>letter.toUpperCase());}

// HTML's table parser moves unknown sc-for/sc-if tags outside tbody. Native
// template tags are allowed there and retain the row markup in .content.
export function prepareMarkup(source){
  return source.replace(/(<x-dc\b[^>]*>)([\s\S]*?)(<\/x-dc>)/i,(_all,open,body,close)=>
    open+body.replace(/<sc-for(?=[\s>])/gi,'<template data-dc-for').replace(/<\/sc-for\s*>/gi,'</template>')
      .replace(/<sc-if(?=[\s>])/gi,'<template data-dc-if').replace(/<\/sc-if\s*>/gi,'</template>')+close);
}

class DCLogic{
  constructor(props){this.props=props;this.state={};}
  setState(change){
    const next=typeof change==='function'?change(this.state,this.props):change;
    this.state={...this.state,...next};
    if(this.__name==='GopY'&&Object.hasOwn(next,'added'))saveGroup('feedback',this.state.added);
    this.__host?.forceUpdate();
  }
}

function nodesOf(nodes,scope){return Array.from(nodes).flatMap(node=>{
  const result=nodeOf(node,scope);
  return Array.isArray(result)?result:result==null?[]:[result];
});}
function textOf(node,scope){
  const source=node.textContent;
  if(!source.includes('{{')||node.parentElement?.namespaceURI==='http://www.w3.org/2000/svg')return interpolate(source,scope);
  const parts=[];let position=0;
  for(const match of source.matchAll(/{{\s*([^{}]+?)\s*}}/g)){
    if(match.index>position)parts.push(source.slice(position,match.index));
    parts.push(h('span',{class:'sc-interp'},valueOf(match[1],scope)??''));
    position=match.index+match[0].length;
  }
  if(position<source.length)parts.push(source.slice(position));
  return parts;
}
export function nodeOf(node,scope){
  if(node.nodeType===Node.TEXT_NODE)return textOf(node,scope);
  if(node.nodeType!==Node.ELEMENT_NODE)return null;
  const tag=node.localName;
  if(tag==='helmet')return null;
  const children=tag==='template'?node.content.childNodes:node.childNodes;
  if(tag==='sc-if'||tag==='template'&&node.hasAttribute('data-dc-if'))return interpolate(node.getAttribute('value')||'',scope)?nodesOf(children,scope):null;
  if(tag==='sc-for'||tag==='template'&&node.hasAttribute('data-dc-for')){
    const list=interpolate(node.getAttribute('list')||'',scope);
    if(!Array.isArray(list))return null;
    return list.flatMap((item,index)=>{const inner=Object.create(scope);inner[node.getAttribute('as')||'item']=item;inner.$index=index;return nodesOf(children,inner);});
  }
  const props={};
  for(const attribute of node.attributes){
    const name=attribute.name;
    if(name.startsWith('hint-')||name==='name'&&tag==='dc-import')continue;
    let value=interpolate(attribute.value,scope);
    if(booleanAttributes.has(name))value=!!value&&value!=='false';
    props[eventNames[name]||name]=value;
  }
  if(tag==='dc-import'){
    const name=node.getAttribute('name');
    const template=templates.get(name);
    if(!template)throw new Error(`Missing mockup component: ${name}`);
    const importProps=Object.fromEntries(Object.entries(props).map(([key,value])=>[propName(key),value]));
    return h(template.Component,{...template.defaults,...importProps});
  }
  return h(tag,props,...nodesOf(children,scope));
}

async function loadTemplate(name){
  if(!/^[A-Za-z][A-Za-z0-9]*$/.test(name))throw new Error('Invalid mockup name');
  if(templates.has(name)){
    const cached=templates.get(name);
    await cached.ready;
    return cached;
  }
  const response=await fetch(new URL(`../ui/${name}.dc.html`,import.meta.url));
  if(!response.ok)throw new Error(`Missing mockup: ${name}`);
  const source=await response.text();
  const document=new DOMParser().parseFromString(prepareMarkup(source),'text/html');
  const root=document.querySelector('x-dc');
  const script=document.querySelector('script[data-dc-script]');
  if(!root||!script)throw new Error(`Invalid mockup: ${name}`);
  const metadata=JSON.parse(script.getAttribute('data-props')||'{}');
  const defaults=Object.fromEntries(Object.entries(metadata).filter(([key])=>!key.startsWith('$')).map(([key,definition])=>[key,definition.default]));
  const Logic=new Function('DCLogic',`${script.textContent}\nreturn Component;`)(DCLogic);
  class Host extends PreactComponent{
    constructor(props){
      super(props);this.logic=new Logic(props);this.logic.__host=this;this.logic.__name=name;
      if(name==='GopY'){
        try{const added=JSON.parse(localStorage.getItem('cw09:feedback')||'null');if(Array.isArray(added))this.logic.state.added=added;}catch(_error){}
      }
    }
    render(){this.logic.props=this.props;return h(Fragment,null,...nodesOf(root.childNodes,this.logic.renderVals()));}
    componentDidMount(){this.logic.componentDidMount?.();}
    componentDidUpdate(previous){this.logic.componentDidUpdate?.(previous);}
    componentWillUnmount(){this.logic.componentWillUnmount?.();this.logic.__host=null;}
  }
  const imports=[...source.matchAll(/<dc-import\b[^>]*\bname=["']([A-Za-z][A-Za-z0-9]*)["']/g)].map(match=>match[1]);
  const result={Component:Host,defaults,helmet:root.querySelector(':scope > helmet')?.querySelector('style')?.textContent||'',imports};
  templates.set(name,result);
  result.ready=Promise.all(result.imports.map(loadTemplate));
  await result.ready;
  return result;
}

// After the first page is shown, quietly load the other pages of the same size (laptop or phone)
// one at a time while the browser is idle, so moving between pages is instant.
let warmed=false;
function warmUp(current){
  if(warmed)return;warmed=true;
  const phone=current==='Phone'||/^P[A-Z]/.test(current);
  const queue=Object.values(ROUTES).filter(file=>file!==current&&(file==='Phone'||/^P[A-Z]/.test(file))===phone);
  const idle=window.requestIdleCallback||(callback=>setTimeout(callback,200));
  const next=()=>{const file=queue.shift();if(file)loadTemplate(file).catch(()=>{}).finally(()=>idle(next));};
  idle(next);
}

let routeGeneration=0;
export async function route(){
  const generation=++routeGeneration;
  const {file:name,slug}=resolve(location.hash,window.innerWidth<=600);
  if(location.hash!==`#/${slug}`)history.replaceState(history.state,'',`#/${slug}`);
  try{
    const template=await loadTemplate(name);
    if(generation!==routeGeneration)return;
    document.getElementById('mockup-style')?.remove();
    const style=document.createElement('style');style.id='mockup-style';style.textContent=template.helmet;document.head.append(style);
    const app=document.getElementById('app');app.dataset.page=name;
    render(html`<${template.Component} ...${template.defaults} />`,app);
    syncBand();
    document.documentElement.dataset.ready=name;
    warmUp(name);
  }catch(error){
    console.error(error);
    document.getElementById('app').textContent='Không tải được giao diện mẫu.';
  }
}

const nativeFetch=window.fetch.bind(window);
window.fetch=(input,options)=>{
  const path=typeof input==='string'?input:input?.url;
  if(path==='/_blob/3edd4888829d5936355264aa1cdb48d8')return nativeFetch(new URL('../assets/geo/countries.json',import.meta.url),options);
  return nativeFetch(input,options);
};
document.addEventListener('click',event=>{
  const link=event.target.closest?.('a[href$=".dc.html"]');
  if(link){event.preventDefault();const file=link.getAttribute('href').replace(/\.dc\.html$/,'');location.hash=`#/${SLUGS[file]||file}`;}
});
function syncBand(){
  document.documentElement.classList.toggle('dk',localStorage.getItem('ct-dark')==='1');
  const english=localStorage.getItem('ct-lang')==='en';
  document.documentElement.lang=english?'en':'vi';
  document.querySelector('#demo-band strong').textContent=english?'Test build – sample data':'Bản test – dữ liệu giả';
  document.getElementById('reset-demo').textContent=english?'Reset sample data':'Đặt lại dữ liệu mẫu';
  document.getElementById('export-demo').textContent=english?'Export feedback':'Xuất góp ý';
}
document.getElementById('reset-demo').addEventListener('click',()=>{if(confirm(document.documentElement.lang==='en'?'Reset sample data?':'Đặt lại dữ liệu mẫu?')){resetSamples();location.reload();}});
document.getElementById('export-demo').addEventListener('click',exportFeedback);
window.addEventListener('ct-lang',syncBand);
window.addEventListener('ct-dark',syncBand);
window.addEventListener('storage',syncBand);
window.addEventListener('hashchange',route);
syncBand();
route();

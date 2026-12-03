import {escapeHtml as h} from './i18n.js';

export const button=(text,action,cls='')=>`<button type="button" class="btn ${cls}" data-action="${h(action)}">${h(text)}</button>`;

export function select(label,name,options,value=''){
  const items=options.map(x=>({value:String(x.value??x),label:String(x.label??x)}));
  const current=items.find(x=>x.value===String(value))??items[0]??{value:'',label:''};
  return `<div class="field custom-select"><span>${h(label)}</span><div class="dropdown" data-dropdown><button type="button" class="dd-trigger" aria-haspopup="listbox" aria-expanded="false" aria-label="${h(label)}"><span class="dd-value">${h(current.label)}</span><span class="dd-chevron" aria-hidden="true">⌄</span></button><span class="dd-options" role="listbox" aria-label="${h(label)}">${items.map(x=>`<button type="button" role="option" data-dd-option="${h(x.value)}" aria-selected="${x.value===current.value}"><span>${h(x.label)}</span><span aria-hidden="true">${x.value===current.value?'✓':''}</span></button>`).join('')}</span><input type="hidden" name="${h(name)}" value="${h(current.value)}"></div></div>`;
}

export function actionMenu(items,{label,code=''}={}){
  const text=label??(document.documentElement.lang==='en'?'Actions':'Thao tác');
  return `<div class="action-menu" data-action-menu><button type="button" class="am-trigger" aria-haspopup="menu" aria-expanded="false" aria-label="${h(text)} ${h(code)}"><span aria-hidden="true">⋯</span></button><nav class="am-list" role="menu" aria-label="${h(text)} ${h(code)}"><strong>${h(text)}${code?' · '+h(code):''}</strong>${items.map(x=>`<button type="button" role="menuitem" data-action="${h(x.action)}">${h(x.label)}</button>`).join('')}</nav></div>`;
}

function closePopups(except){
  document.querySelectorAll('[data-dropdown].open,[data-action-menu].open').forEach(el=>{
    if(el===except)return;
    el.classList.remove('open');
    el.querySelector('[aria-expanded]')?.setAttribute('aria-expanded','false');
  });
}
document.addEventListener('click',event=>{
  const option=event.target.closest('[data-dd-option]');
  if(option){
    const dd=option.closest('[data-dropdown]'),hidden=dd.querySelector('input[type=hidden]');
    hidden.value=option.dataset.ddOption;
    dd.querySelector('.dd-value').textContent=option.querySelector('span').textContent;
    dd.querySelectorAll('[role=option]').forEach(x=>{const on=x===option;x.setAttribute('aria-selected',String(on));x.lastElementChild.textContent=on?'✓':'';});
    hidden.dispatchEvent(new Event('change',{bubbles:true}));
    closePopups();return;
  }
  const trigger=event.target.closest('.dd-trigger,.am-trigger');
  if(trigger){
    const dd=trigger.closest('[data-dropdown],[data-action-menu]'),wasOpen=dd.classList.contains('open');
    closePopups();dd.classList.toggle('open',!wasOpen);trigger.setAttribute('aria-expanded',String(!wasOpen));return;
  }
  closePopups();
});
document.addEventListener('keydown',event=>{if(event.key==='Escape')closePopups();});

export const upload=(label,name,accept='image/*,.pdf')=>`<label class="upload"><strong>${h(label)}</strong><input type="file" name="${h(name)}" accept="${h(accept)}"><span>↥</span></label>`;
export const phoneField=(label,name)=>`<label class="field"><span>${h(label)}</span><input class="inp" type="tel" name="${h(name)}" inputmode="tel" autocomplete="tel"></label>`;
export const tooltip=text=>`<span class="explain" tabindex="0" data-ex="${h(text)}">?</span>`;
export const modal=(title,body,actions='')=>`<dialog class="modal"><h2>${h(title)}</h2><div>${body}</div><footer>${actions}</footer></dialog>`;
export function tabStrip(items,selected,id='subtabs'){return `<div class="tabs" role="tablist" id="${h(id)}"><span class="tgl" aria-hidden="true"></span>${items.map(x=>`<button type="button" role="tab" data-tab="${h(x.id)}" aria-selected="${x.id===selected}">${h(x.label)}</button>`).join('')}</div>`;}
export function bindTabStrip(root,onChange){const bar=root.querySelector('.tabs');if(!bar)return;const move=()=>{const b=bar.querySelector('[aria-selected="true"]'),g=bar.querySelector('.tgl');if(b&&g){g.style.width=b.offsetWidth+'px';g.style.transform=`translateX(${b.offsetLeft-4}px)`;}};requestAnimationFrame(move);bar.addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)onChange(b.dataset.tab)});bar.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;const bs=[...bar.querySelectorAll('[data-tab]')],i=bs.findIndex(x=>x.getAttribute('aria-selected')==='true'),b=bs[(i+(e.key==='ArrowRight'?1:-1)+bs.length)%bs.length];e.preventDefault();onChange(b.dataset.tab);b.focus();});return move;}
export function toast(message){document.querySelector('.toast')?.remove();const node=document.createElement('div');node.className='toast';node.role='status';node.textContent=message;document.body.append(node);setTimeout(()=>node.remove(),3500);}

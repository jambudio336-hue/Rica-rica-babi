const KEY='dk4:';
const DEF={
  apiKey:'',base:'',provider:'openrouter',engine:'online',model:'',offlineModel:'',
  fx:true,horror:true,news:true,voice:'',persona:'core',deep:false,canvas:false,
  profile:{name:'',age:'',gender:'',photo:''},mem:[],thread:[],seen:{},batteryAlerts:true
};
const read=k=>{try{return JSON.parse(localStorage.getItem(KEY+k))}catch{return null}};

export const S={
  get(k,d){const v=read(k);return v===null||v===undefined?(k in DEF?DEF[k]:d):v},
  set(k,v){try{localStorage.setItem(KEY+k,JSON.stringify(v))}catch{}},
  del(k){try{localStorage.removeItem(KEY+k)}catch{}},
  clear(){Object.keys(localStorage).filter(x=>x.startsWith(KEY)).forEach(x=>localStorage.removeItem(x))}
};

export function cfg(){
  const out={...DEF};
  for(const k of Object.keys(DEF)){const v=read(k);if(v!==null&&v!==undefined)out[k]=v}
  out.profile={...DEF.profile,...(out.profile||{})};
  return out;
}

export const $=(s,r=document)=>r.querySelector(s);
export const $$=(s,r=document)=>[...r.querySelectorAll(s)];
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let tTimer=null;
export function toast(msg,ms=2600){
  const el=$('#toast');if(!el)return;
  el.textContent=msg;el.hidden=false;
  clearTimeout(tTimer);tTimer=setTimeout(()=>el.hidden=true,ms);
}

export const vibrate=p=>{try{navigator.vibrate?.(p)}catch{}};

export function sheet(title,html,onMount){
  const s=$('#sheet');if(!s)return;
  $('#sheetT').textContent=title;
  $('#sheetB').innerHTML=html;
  s.hidden=false;
  $('#sheetX').onclick=()=>s.hidden=true;
  onMount?.($('#sheetB'));
}

export function closeSheet(){$('#sheet').hidden=true}
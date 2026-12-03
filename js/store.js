const P='dk.';
export const S={
  get(k,d){try{const v=localStorage.getItem(P+k);return v===null?d:JSON.parse(v)}catch{return d}},
  set(k,v){try{localStorage.setItem(P+k,JSON.stringify(v))}catch{}},
  del(k){localStorage.removeItem(P+k)},
  clear(){Object.keys(localStorage).filter(k=>k.startsWith(P)).forEach(k=>localStorage.removeItem(k))}
};
export const cfg=()=>({
  engine:S.get('engine','online'),
  apiKey:S.get('apiKey',''),
  base:S.get('base',''),
  voice:S.get('voice',''),
  fx:S.get('fx',true),
  ghToken:S.get('ghToken',''),
  ghRepo:S.get('ghRepo','jambudio336-hue/Rica-rica-babi'),
  ghBranch:S.get('ghBranch','main'),
  drBase:S.get('drBase','https://kisskh.co')
});
export const toast=(m,ms=2200)=>{const t=document.getElementById('toast');t.textContent=m;t.hidden=false;
  clearTimeout(t._x);t._x=setTimeout(()=>t.hidden=true,ms)};
export const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
export const $=s=>document.querySelector(s);

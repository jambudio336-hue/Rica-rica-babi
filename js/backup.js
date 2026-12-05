import {S,cfg,toast,sheet,closeSheet} from './store.js';

const enc=new TextEncoder(),dec=new TextDecoder();
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));

async function derive(pw,salt){
  const k=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}

export async function exportFile(pw){
  if(!pw){sheet('BACKUP',`<label class="fld"><span>Password enkripsi</span><input id="bPw" type="password"></label>
    <button class="btn" id="bGo">UNDUH BACKUP</button>
    <div class="hint">Semua setting, profil, memori, dan API key dibungkus AES-GCM 256. Tanpa password ini, file tidak bisa dibuka.</div>`,
    ()=>$('#bGo').onclick=async()=>{await exportFile($('#bPw').value);closeSheet()});
    return;
  }
  const data={v:4,ts:Date.now(),cfg:cfg(),thread:S.get('thread',[]),mem:S.get('mem',[]),seen:S.get('seen',{})};
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const key=await derive(pw,salt);
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(data)));
  const blob=new Blob([JSON.stringify({salt:b64(salt),iv:b64(iv),ct:b64(ct)})],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='darkk1pl4y-'+new Date().toISOString().slice(0,10)+'.dkbak';a.click();
  toast('backup terenkripsi diunduh');
}

export async function importFile(file,pw){
  const raw=JSON.parse(await file.text());
  const key=await derive(pw,unb64(raw.salt));
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(raw.iv)},key,unb64(raw.ct));
  const d=JSON.parse(dec.decode(pt));
  Object.entries(d.cfg||{}).forEach(([k,v])=>S.set(k,v));
  if(d.thread)S.set('thread',d.thread);
  if(d.mem)S.set('mem',d.mem);
  toast('backup dipulihkan — muat ulang');
  setTimeout(()=>location.reload(),900);
}

export function form(){
  sheet('BACKUP / RESTORE',`
    <button class="btn" id="bE">BUAT BACKUP</button>
    <label class="fld" style="margin-top:10px"><span>File backup</span><input type="file" id="bF" accept=".dkbak,application/json"></label>
    <label class="fld"><span>Password</span><input id="bP" type="password"></label>
    <button class="btn ghost" id="bI">PULIHKAN</button>`,
    ()=>{
      $('#bE').onclick=async()=>{const pw=$('#bP').value;if(!pw)return toast('isi password dulu');await exportFile(pw)};
      $('#bI').onclick=async()=>{
        const f=$('#bF').files[0],pw=$('#bP').value;
        if(!f||!pw)return toast('file + password wajib');
        try{await importFile(f,pw)}catch(e){toast('gagal: '+e.message)}
      };
    });
}
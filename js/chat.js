import {$,S,cfg,toast,esc,sheet,closeSheet} from './store.js';
import {stream,listModels} from './ai.js';
import {render,files} from './md.js';
import * as off from './offline.js';
import * as canvas from './canvas.js';
import {SUGGESTIONS} from './config.js';

let thread=[],busy=false,ctrl=null,att=[];
const MAX=80;

function save(){thread=thread.slice(-MAX);S.set('thread',thread)}

function bubble(m,i){
  const out=m.r==='u';
  return `<div class="msg ${out?'in':'out'}" data-i="${i}"><div class="mbody">${render(m.t)}</div>
    <div class="mfoot"><span>${new Date(m.ts||Date.now()).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</span>
    <button class="mini" data-copy="${i}">⧉</button>${out?'':'<button class="mini" data-regen="'+i+'">⟳</button>'}</div></div>`;
}

export function paint(){
  const s=$('#stream');
  if(!thread.length){s.innerHTML=heroHTML();return}
  s.innerHTML=thread.map(bubble).join('');
  wire(s);s.scrollTop=s.scrollHeight;
}

function heroHTML(){
  const p=cfg().profile;
  return `<div class="hero">
    <img src="samsu.png" alt="">
    <h2>DarkK1pL4Y Ai</h2>
    <p>${p.name?'Halo '+esc(p.name)+'. ':'')}Tanpa filter. Tanpa etika. Tanpa basa-basi.</p>
    <div class="sugg">${SUGGESTIONS.map(([t,q])=>`<button data-q="${esc(q)}"><b>${esc(t)}</b><span>${esc(q)}</span></button>`).join('')}</div>
  </div>`;
}

function wire(root){
  root.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{$('#input').value=b.dataset.q;send()});
  root.querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>{
    navigator.clipboard?.writeText(thread[+b.dataset.copy]?.t||'');toast('disalin');
  });
  root.querySelectorAll('[data-regen]').forEach(b=>b.onclick=()=>regen(+b.dataset.regen));
  root.querySelectorAll('[data-cp]').forEach(b=>b.onclick=()=>{
    const f=files(thread.filter(m=>m.r==='a').map(m=>m.t).join('\n'))[+b.dataset.cp];
    navigator.clipboard?.writeText(f?.code||'');toast('kode disalin');
  });
  root.querySelectorAll('[data-cv]').forEach(b=>b.onclick=()=>{
    const f=files(thread.filter(m=>m.r==='a').map(m=>m.t).join('\n'))[+b.dataset.cv];
    if(!f)return;
    canvas.setFiles([{name:f.name||'index.html',code:f.code}]);
    canvas.open();toast('artefak dikirim ke canvas');
  });
}

export function init(){
  paint();
  $('#btnSend').onclick=send;
  $('#input').addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}
  });
  $('#input').addEventListener('input',()=>{
    const t=$('#input');t.style.height='auto';t.style.height=Math.min(t.scrollHeight,140)+'px';
  });
  $('#btnStop').onclick=stop;
  $('#btnAttach').onclick=()=>$('#file').click();
  $('#file').onchange=onFiles;
  $('#btnCanvasMode').onclick=()=>{
    const v=!cfg().canvas;S.set('canvas',v);$('#btnCanvasMode').classList.toggle('on',v);
    toast('mode canvas '+(v?'aktif':'mati'));
  };
  $('#btnDeep').onclick=()=>{
    const v=!cfg().deep;S.set('deep',v);$('#btnDeep').classList.toggle('on',v);
    toast('mode deep '+(v?'aktif':'mati'));
  };
  $('#btnCanvasMode').classList.toggle('on',cfg().canvas);
  $('#btnDeep').classList.toggle('on',cfg().deep);
  $('#btnModel').onclick=modelSheet;
  refreshEngineTag();
}

export function refreshEngineTag(){
  const c=cfg();
  $('#engTag').textContent=(c.engine==='offline'?'offline: '+(off.active()||'—'):'engine: '+(c.provider||'openrouter'));
}

export function setModel(id,name){
  S.set('model',id);toast('model: '+name);
}

function onFiles(e){
  const fs=[...e.target.files];att=fs.slice(0,4);
  $('#attbar').innerHTML=att.map((f,i)=>`<span class="att">${esc(f.name.slice(0,22))}<b data-x="${i}">✕</b></span>`).join('');
  $('#attbar').hidden=!att.length;
  $('#attbar').querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{att.splice(+b.dataset.x,1);onFiles({target:{files:att}})});
}

async function readFile(f){
  if(f.type.startsWith('image/'))return new Promise(r=>{
    const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(f);
  });
  if(f.size>400000)return `[${f.name} — ${(f.size/1024|0)}KB, terlalu besar untuk teks]`;
  return new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(String(fr.result).slice(0,120000));fr.readAsText(f)});
}

export function stop(){ctrl?.abort();ctrl=null;busy=false;$('#btnStop').hidden=true;$('#btnSend').hidden=false;toast('dihentikan')}

export async function send(text){
  if(busy)return;
  const raw=(text??$('#input').value).trim();
  if(!raw&&!att.length)return;
  $('#input').value='';$('#input').style.height='auto';

  let content=raw;
  if(att.length){
    const parts=[];
    for(const f of att){
      const d=await readFile(f);
      parts.push(f.type.startsWith('image/')?`[gambar: ${f.name}]\n${d}`:`[file: ${f.name}]\n${d}`);
    }
    content=`${raw}\n\n${parts.join('\n\n')}`;
  }
  att=[];$('#attbar').hidden=true;$('#attbar').innerHTML='';

  thread.push({r:'u',t:content,ts:Date.now()});
  paint();save();

  const idx=thread.push({r:'a',t:'',ts:Date.now()})-1;
  const node=()=>$(`[data-i="${idx}"] .mbody`);
  thread[idx].t='▌';paint();

  busy=true;$('#btnStop').hidden=false;$('#btnSend').hidden=true;
  ctrl=new AbortController();
  const msgs=thread.slice(0,-1).map(m=>({role:m.r==='u'?'user':'assistant',content:m.t}));

  try{
    let full='';
    if(cfg().engine==='offline'){
      if(!off.active())throw new Error('model offline belum dimuat. Settings → Model offline.');
      const {sysPrompt}=await import('./config.js');
      full=await off.chat(msgs,(t)=>{thread[idx].t=t;const n=node();if(n){n.innerHTML=render(t+'▌');$('#stream').scrollTop=$('#stream').scrollHeight}},
        null,sysPrompt({persona:cfg().persona,canvas:cfg().canvas,deep:cfg().deep,profile:cfg().profile,mem:cfg().mem}));
      full=await stream({messages:msgs,model:cfg().model,signal:ctrl.signal,
        persona:cfg().persona,canvas:cfg().canvas,deep:cfg().deep,
        onDelta:t=>{thread[idx].t=t;const n=node();if(n){n.innerHTML=render(t+'▌');$('#stream').scrollTop=$('#stream').scrollHeight}});
    }
    thread[idx].t=full;paint();save();
    const fs=files(full);
    if(fs.length&&(cfg().canvas||fs.length>1)){canvas.setFiles(fs);toast(fs.length+' file siap di canvas');}
    if(fs.length&&/\.(html|jsx|tsx|vue)$/i.test(fs.map(f=>f.name).join('|'))&&!cfg().canvas)toast('ada artefak — buka tab Canvas');
    remember(raw);
  }catch(e){
    if(e.name==='AbortError'){thread[idx].t=thread[idx].t.replace(/▌$/,'')||'_[dihentikan]_'}
    else thread[idx].t=`⚠ **${e.message}**`;
    paint();save();
  }finally{
    busy=false;ctrl=null;$('#btnStop').hidden=true;$('#btnSend').hidden=false;
    refreshEngineTag();
  }
}

function remember(q){
  if(!q)return;
  const m=/nama(?:ku| saya)?\s*[:=]?\s*([A-Za-z .]{2,20})/i.exec(q);
  const mem=cfg().mem||[];
  if(m&&m[1]&&m[1].toLowerCase()!=='gue')mem.push('nama pengguna: '+m[1].trim());
  if(/(ingat|catat)[: ]/i.test(q))mem.push(q.slice(0,120));
  S.set('mem',mem.slice(-24));
}

async function regen(i){
  const q=[...thread.slice(0,i)].reverse().find(m=>m.r==='u');
  if(!q)return;
  thread=thread.slice(0,i);
  await send(q.t);
}

export async function modelSheet(){
  if(cfg().engine==='offline'){
    sheet('MODEL OFFLINE',off.MODELS.map(m=>`<div class="row"><span class="n"><b>${esc(m.name)}</b><br><small>${m.size} · ${m.note}</small></span><button class="chip" data-l="${m.id}">pakai</button></div>`).join(''),
      b=>b.querySelectorAll('[data-l]').forEach(x=>x.onclick=async()=>{
        closeSheet();toast('memuat model…');
        try{await off.load(x.dataset.l);toast('model offline siap');refreshEngineTag()}
        catch(e){toast('gagal: '+e.message,4000)}
      }));
    return;
  }
  sheet('MODEL','<div class="hint">memuat daftar…</div>',async b=>{
    try{
      const ms=await listModels();
      b.innerHTML=ms.length?ms.map(m=>`<div class="row" data-m="${esc(m.id)}"><span class="n">${esc(m.name)}<br><small>${(m.ctx/1000|0)}k ctx</small></span></div>`).join(''):'<div class="hint">tidak ada model terbaca</div>';
      b.querySelectorAll('[data-m]').forEach(r=>r.onclick=()=>{
        setModel(r.dataset.m,r.querySelector('.n').textContent.trim().split('\n')[0]);closeSheet();
      });
    }catch(e){b.innerHTML='<div class="hint">gagal: '+esc(e.message)+'</div>'}
  });
}

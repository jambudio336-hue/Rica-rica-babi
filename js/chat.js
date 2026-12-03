import {$,esc,cfg,S,toast} from './store.js';
import * as ai from './ai.js';
import * as off from './offline.js';

const stream=$('#stream'),input=$('#input'),send=$('#btnSend'),attbar=$('#attbar'),fileEl=$('#file');
export const hist=[];
let atts=[],abort=null,busy=false,model=S.get('model','')||null;

export function setModel(id,name){model=id;S.set('model',id);$('#btnModel').textContent=name||'pilih model'}
export const getModel=()=>model;

function scroll(){requestAnimationFrame(()=>stream.scrollTop=stream.scrollHeight)}

function add(cls,text){
  const d=document.createElement('div');d.className='msg '+cls;
  d.innerHTML=text;stream.appendChild(d);scroll();return d;
}

export function sys(t){add('sys',esc(t))}

/* ---------- markdown mini ---------- */
function md(t){
  let h=esc(t);
  h=h.replace(/```(\w*)\n?([\s\S]*?)```/g,(_,l,c)=>
    `<pre class="code" data-lang="${l}">${c.replace(/\n$/,'')}</pre>`);
  h=h.replace(/`([^`\n]+)`/g,'<code class="code" style="display:inline;padding:1px 4px">$1</code>');
  h=h.replace(/^### (.*)$/gm,'<b style="font-size:15px">$1</b>');
  h=h.replace(/^## (.*)$/gm,'<b style="font-size:16px">$1</b>');
  h=h.replace(/^# (.*)$/gm,'<b style="font-size:17px">$1</b>');
  h=h.replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');
  h=h.replace(/^- (.*)$/gm,'• $1');
  return h;
}

/* ---------- attachments ---------- */
fileEl.onchange=async()=>{
  for(const f of fileEl.files){
    const o={name:f.name,type:f.type,size:f.size};
    if(f.type.startsWith('image/')||f.type.startsWith('video/')){
      o.url=URL.createObjectURL(f);
    }else if(f.size<400000){
      o.text=await f.text();
    }
    atts.push(o);
  }
  fileEl.value='';renderAtts();
};
function renderAtts(){
  attbar.hidden=!atts.length;
  attbar.innerHTML=atts.map((a,i)=>{
    if(a.url&&a.type.startsWith('image/'))return `<img src="${a.url}" data-i="${i}">`;
    return `<div class="fl" data-i="${i}">${esc(a.name.slice(0,10))}<br>${(a.size/1024|0)}k</div>`;
  }).join('');
  attbar.querySelectorAll('[data-i]').forEach(el=>el.onclick=()=>{atts.splice(+el.dataset.i,1);renderAtts()});
}

/* ---------- send ---------- */
export async function sendNow(text){
  if(busy) return;
  text=(text??input.value).trim();
  if(!text&&!atts.length) return;
  input.value='';input.style.height='auto';
  $('#hero')?.classList.add('hide');

  const visual=atts.filter(a=>a.url);
  let userText=text;
  for(const a of atts) if(a.text) userText+=`\n\n[FILE ${a.name}]\n\`\`\`\n${a.text.slice(0,20000)}\n\`\`\``;

  add('me',esc(text||'(lampiran)')+(visual.length?'<span class="meta">'+visual.length+' lampiran</span>':''));
  atts=[];renderAtts();

  const useOff=cfg().engine==='offline';
  busy=true;send.disabled=true;

  const outEl=add('ai','<span class="cursor"></span>');
  let full='';

  const paint=t=>{full=t;outEl.innerHTML=md(full)+'<span class="cursor"></span>';scroll()};

  try{
    if(useOff){
      const msgs=[{role:'system',content:ai.sysPrompt()},
        ...hist.slice(-6),{role:'user',content:userText}];
      const r=await off.chat(msgs,t=>paint(full+t));
      full=r;outEl.innerHTML=md(full);
    }else{
      if(!model) throw new Error('pilih model dulu di tombol kanan atas');
      const msgs=[{role:'system',content:ai.sysPrompt()},...hist.slice(-14)];
      if(visual.length){
        const parts=[{type:'text',text:userText||'Analisa lampiran ini.'}];
        for(const v of visual) parts.push({type:'image_url',image_url:{url:v.url}});
        msgs.push({role:'user',content:parts});
      }else msgs.push({role:'user',content:userText});

      abort=new AbortController();
      full=await ai.stream({messages:msgs,model,signal:abort.signal,onDelta:(_,f)=>paint(f)});
      outEl.innerHTML=md(full);
    }
    hist.push({role:'user',content:userText},{role:'assistant',content:full});
    if(hist.length>30) hist.splice(0,hist.length-30);
    const acts=document.createElement('div');acts.className='acts';
    acts.innerHTML='<button>⧉ salin</button><button>🖼 canvas</button><button>🔊 baca</button>';
    acts.children[0].onclick=()=>{navigator.clipboard.writeText(full);toast('disalin')};
    acts.children[1].onclick=()=>window.__cv?.(full);
    acts.children[2].onclick=()=>window.__speak?.(full);
    outEl.appendChild(acts);
    outEl.querySelector('.cursor')?.remove();
  }catch(e){
    outEl.innerHTML=md(full)+`<span class="meta" style="opacity:1;color:#000">⚠ ${esc(e.message)}</span>`;
    if(e.status===429||e.status===402) toast('limit model habis, ganti model');
  }finally{busy=false;send.disabled=false;abort=null;scroll()}
}

let chatRecognition=null,chatRecording=false;

function toggleChatMic(){
  if(chatRecording){
    try{chatRecognition?.stop()}catch{}
    chatRecording=false;
    $('#btnMic').textContent='🎙';
    return;
  }
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR)return toast('browser ini belum mendukung input suara');
  try{
    chatRecognition=new SR();
    chatRecognition.lang='id-ID';
    chatRecognition.continuous=false;
    chatRecognition.interimResults=false;
    chatRecognition.onstart=()=>{chatRecording=true;$('#btnMic').textContent='⏹';toast('mendengarkan…')};
    chatRecognition.onresult=e=>{
      const heard=Array.from(e.results||[]).map(x=>x[0]?.transcript||'').join(' ').trim();
      if(heard){
        input.value=(input.value?input.value+' ':'')+heard;
        input.dispatchEvent(new Event('input'));
        input.focus();
      }
    };
    chatRecognition.onerror=e=>toast('mic: '+(e.error||'gagal'));
    chatRecognition.onend=()=>{
      chatRecording=false;$('#btnMic').textContent='🎙';
    };
    chatRecognition.start();
  }catch(e){
    chatRecording=false;$('#btnMic').textContent='🎙';
    toast('mic gagal: '+e.message);
  }
}

export function init(){
  if(model)$('#btnModel').textContent=model;
  input.addEventListener('input',()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,120)+'px'});
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.ctrlKey){e.preventDefault();sendNow()}});
  send.onclick=()=>sendNow();
  $('#btnAttach').onclick=()=>fileEl.click();
  $('#btnMic').onclick=toggleChatMic;
  document.querySelectorAll('.sugg button').forEach(b=>b.onclick=()=>sendNow(b.dataset.q));
}

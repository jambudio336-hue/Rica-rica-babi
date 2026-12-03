import {$,esc,cfg,toast} from './store.js';

const PX='https://api.allorigins.win/raw?url=';
const j=async u=>{const r=await fetch(PX+encodeURIComponent(u));if(!r.ok)throw new Error(r.status);return r.json()};
const img=u=>PX+encodeURIComponent(u);

let cur=null;

export async function browse(q=''){
  const b=cfg().drBase;
  const g=$('#drGrid');g.innerHTML='<div class="hint" style="padding:10px">memuat…</div>';
  try{
    const d=await j(`${b}/api/DramaList/Search?q=${encodeURIComponent(q)}&type=0`);
    const list=(d||[]).slice(0,40);
    if(!list.length)throw new Error('kosong');
    g.innerHTML=list.map(x=>`<div class="card" data-id="${x.id}"><img loading="lazy" src="${img(x.thumbnail)}"><b>${esc(x.title)}</b></div>`).join('');
    g.querySelectorAll('.card').forEach(c=>c.onclick=()=>detail(c.dataset.id));
  }catch(e){
    g.innerHTML=`<div class="hint" style="padding:10px">sumber nggak jawab (${esc(e.message)}). Coba tombol cari lagi, atau ganti sumber di Set.</div>`;
  }
}

async function detail(id){
  const b=cfg().drBase;
  try{
    const d=await j(`${b}/api/DramaList/Drama/${id}?isq=false`);
    cur=d;
    $('#drTitle').textContent=d.title||'';
    $('#drPlayer').hidden=false;
    $('#drEps').innerHTML=(d.episodes||[]).map(e=>
      `<button data-e="${e.id}">Ep ${e.number}</button>`).join('');
    $('#drEps').querySelectorAll('[data-e]').forEach(x=>x.onclick=()=>play(x.dataset.e,x));
    const first=$('#drEps button');if(first)first.click();
  }catch(e){toast('gagal buka: '+e.message)}
}

async function play(eid,btn){
  $('#drEps').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===btn));
  const v=$('#drVideo');
  try{
    const r=await fetch(PX+encodeURIComponent(`${cfg().drBase}/api/DramaList/Episode/${eid}.png?err=false&ts=${Date.now()}`));
    const j2=await r.json();
    const url=j2.Video||j2.video;
    if(!url)throw new Error('tanpa stream');
    if(url.includes('.m3u8')){
      const {default:Hls}=await import('https://cdn.jsdelivr.net/npm/hls.js@1.5.13/dist/hls.min.js');
      if(Hls.isSupported()){const h=new Hls();h.loadSource(url);h.attachMedia(v)}else v.src=url;
    }else v.src=url;
    v.play().catch(()=>{});
  }catch(e){toast('stream gagal: '+e.message)}
}

export function init(){
  $('#drGo').onclick=()=>browse($('#drq').value.trim());
  $('#drq').onkeydown=e=>{if(e.key==='Enter')browse($('#drq').value.trim())};
  $('#drBack').onclick=()=>{$('#drPlayer').hidden=true;$('#drVideo').pause();$('#drVideo').src=''};
  browse();
}

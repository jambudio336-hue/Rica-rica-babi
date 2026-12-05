import {$,esc,toast} from './store.js';

const SRC={
  dramabox:{label:'DRAMABOX',home:'https://www.dramabox.com/in',proxy:'https://r.jina.ai/https://www.dramabox.com/in'},
  bstation:{label:'ANIME BSTATION',home:'https://www.bilibili.tv/id/anime',proxy:'https://r.jina.ai/https://www.bilibili.tv/id/anime'}
};
let cur='dramabox';

export function init(){
  browse();
  $('#drGo').onclick=()=>browse($('#drq').value.trim());
  $('#drBack').onclick=()=>{$('#drPlayer').hidden=true;$('#drGrid').hidden=false};
  $('#drOpen').onclick=()=>window.open(SRC[cur].home,'_blank');
}

export function source(k){cur=k;browse()}

export async function browse(q=''){
  $('#drPlayer').hidden=true;$('#drGrid').hidden=false;
  const g=$('#drGrid');
  g.innerHTML='<div class="hint">memuat katalog…</div>';
  try{
    const url=q?`https://r.jina.ai/https://www.google.com/search?q=${encodeURIComponent(q+' site:'+new URL(SRC[cur].home).hostname)}`:SRC[cur].proxy;
    const txt=await (await fetch(url)).text();
    const items=[...txt.matchAll(/!\\[([^\\]]*)\\]\\((https?:\\/\\/[^)\\s]+\\.(?:jpg|jpeg|png|webp)[^)\\s]*)\\)/g)]
      .map(m=>({t:m[1]||'judul',img:m[2]}))
      .filter((v,i,a)=>a.findIndex(x=>x.img===v.img)===i).slice(0,40);
    if(!items.length){g.innerHTML='<div class="hint">katalog tidak terbaca — pakai tombol BUKA WEB di bawah</div>';return}
    g.innerHTML=items.map((it,i)=>`<button class="card" data-i="${i}"><img src="${esc(it.img)}" loading="lazy" alt=""><span>${esc(it.t.slice(0,60))}</span></button>`).join('');
    g.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>play(items[+b.dataset.i]));
  }catch(e){g.innerHTML='<div class="hint">gagal: '+esc(e.message)+'</div>'}
}

function play(it){
  $('#drGrid').hidden=true;
  $('#drPlayer').hidden=false;
  $('#drTitle').textContent=it.t;
  $('#drFrame').src=SRC[cur].home;
  toast('kalau player kosong, pakai BUKA WEB');
}
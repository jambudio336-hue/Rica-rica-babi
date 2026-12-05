import {$,toast,sheet} from './store.js';

let files=[];
export function init(){
  $('#cvRun').onclick=run;
  $('#cvZip').onclick=zip;
  $('#cvFiles').onclick=list;
  $('#cvCopy').onclick=()=>{navigator.clipboard?.writeText(files.map(f=>'// '+f.name+'\n'+f.code).join('\n\n'));toast('disalin')};
  document.querySelectorAll('#scCanvas .tab').forEach(t=>t.onclick=()=>{
    document.querySelectorAll('#scCanvas .tab').forEach(x=>x.classList.toggle('on',x===t));
    document.querySelectorAll('.pane').forEach(p=>p.classList.toggle('on',p.id==='pane'+(t.dataset.pane==='prev'?'Prev':'Code')));
    if(t.dataset.pane==='code')draw();
  });
}
export function setFiles(f){files=f.map(x=>({name:x.name||'index.html',code:x.code||''}));draw();info()}
export function open(){document.querySelector('.nav [data-sc="scCanvas"]')?.click()}
function info(){const e=$('#cvInfo');if(e)e.textContent=files.length?files.map(f=>f.name).join(' · '):'belum ada artefak'}
function draw(){$('#cvCode').textContent=files.map(f=>'/* ===== '+f.name+' ===== */\n'+f.code).join('\n\n')||'// kosong'}
const entry=()=>files.find(f=>/index\.html$/i.test(f.name))||files.find(f=>/\.html$/i.test(f.name))||files[0];

function doc(){
  const m=entry();if(!m)return '<h1>kosong</h1>';
  if(/\.html?$/i.test(m.name)){
    let h=m.code;
    files.filter(f=>f!==m).forEach(f=>{
      const n=f.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      if(/\.css$/.test(f.name))h=h.replace(new RegExp('<link[^>]+href=["\'](?:\\./)?'+n+'["\'][^>]*>'),'<style>'+f.code+'</style>');
      if(/\.js$/.test(f.name))h=h.replace(new RegExp('<script[^>]+src=["\'](?:\\./)?'+n+'["\'][^>]*><\\/script>'),'<script>'+f.code+'<\/script>');
    });
    return h;
  }
  return '<!doctype html><meta charset="utf-8"><style>'+files.filter(f=>/\.css$/.test(f.name)).map(f=>f.code).join('\n')+
    '</style><body>'+m.code+'</body><script>'+files.filter(f=>/\.js$/.test(f.name)).map(f=>f.code).join('\n;\n')+'<\/script>';
}

function run(){
  if(!files.length)return toast('belum ada artefak');
  $('#cvFrame').srcdoc=doc();
  document.querySelector('#scCanvas .tab[data-pane="prev"]').click();
}

function list(){
  sheet('ARTEFAK',files.map((f,i)=>'<div class="row"><span class="n">'+f.name+'</span><button class="chip" data-d="'+i+'">unduh</button></div>').join(''),
    b=>b.querySelectorAll('[data-d]').forEach(x=>x.onclick=()=>{
      const f=files[+x.dataset.d];
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([f.code],{type:'text/plain'}));a.download=f.name.split('/').pop();a.click();
    }));
}

async function zip(){
  if(!files.length)return toast('belum ada artefak');
  const {default:JSZip}=await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm');
  const z=new JSZip();
  files.forEach(f=>z.file(f.name,f.code));
  const a=document.createElement('a');
  a.href=URL.createObjectURL(await z.generateAsync({type:'blob'}));a.download='darkk1pl4y-artefak.zip';a.click();
}

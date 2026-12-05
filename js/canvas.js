import {$,toast,sheet,closeSheet} from './store.js';

let files=[];

export function init(){
  $('#cvRun').onclick=run;
  $('#cvZip').onclick=zip;
  $('#cvCopy').onclick=()=>{
    navigator.clipboard?.writeText(files.map(f=>`// ${f.name}\n${f.code}`).join('\n\n'));toast('semua source disalin');
  };
  $('#cvFiles').onclick=list;
  document.querySelectorAll('#scCanvas .tab').forEach(t=>t.onclick=()=>{
    document.querySelectorAll('#scCanvas .tab').forEach(x=>x.classList.toggle('on',x===t));
    document.querySelectorAll('.pane').forEach(p=>p.classList.toggle('on',p.id==='pane'+(t.dataset.pane==='prev'?'Prev':'Code')));
    if(t.dataset.pane==='code')render();
  });
}

export function setFiles(f){
  files=f.map(x=>({name:x.name||'index.html',code:x.code||''}));
  render();info();
}
export function open(){
  document.querySelector('.nav [data-sc="scCanvas"]')?.click();
}
function info(){const el=$('#cvInfo');if(el)el.textContent=files.length?files.map(f=>f.name).join(' · '):'belum ada artefak'}
function render(){
  $('#cvCode').textContent=files.map(f=>`/* ===== ${f.name} ===== */\n${f.code}`).join('\n\n')||'// kosong';
}

function entry(){
  return files.find(f=>/index\.html$/i.test(f.name))||files.find(f=>/\.html$/i.test(f.name))||files[0];
}

function buildDoc(){
  const main=entry();if(!main)return '<h1>kosong</h1>';
  if(/\.html?$/i.test(main.name)){
    let html=main.code;
    files.filter(f=>f!==main).forEach(f=>{
      if(/\.css$/i.test(f.name))html=html.replace(new RegExp(`<link[^>]+href=["'](?:\\./)?${f.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}["'][^>]*>`,'<style>'+f.code+'</style>');
      if(/\.js$/i.test(f.name))html=html.replace(new RegExp(`<script[^>]+src=["'](?:\\./)?${f.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}["'][^>]*><\\/script>`,'<script>'+f.code+'<\/script>');
    });
    return html;
  }
  const css=files.filter(f=>/\.css$/.test(f.name)).map(f=>f.code).join('\n');
  const js=files.filter(f=>/\.js$/.test(f.name)).map(f=>f.code).join('\n;\n');
  return `<!doctype html><meta charset="utf-8"><style>${css}</style><body>${main.code}</body><script>${js}<\/script>`;
}

function run(){
  if(!files.length)return toast('belum ada artefak');
  $('#cvFrame').srcdoc=buildDoc();
  document.querySelector('#scCanvas .tab[data-pane="prev"]').click();
}

function list(){
  sheet('ARTEFAK',files.map((f,i)=>`<div class="row"><span class="n">${f.name}</span><button class="chip" data-d="${i}">unduh</button></div>`).join(''),b=>{
    b.querySelectorAll('[data-d]').forEach(x=>x.onclick=()=>{
      const f=files[+x.dataset.d];
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([f.code],{type:'text/plain'}));
      a.download=f.name.split('/').pop();a.click();
    });
  });
}

async function zip(){
  if(!files.length)return toast('belum ada artefak');
  const {default:JSZip}=await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm');
  const z=new JSZip();
  files.forEach(f=>z.file(f.name,f.code));
  const blob=await z.generateAsync({type:'blob'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download='darkk1pl4y-artefak.zip';a.click();
  toast('zip dibuat');
}
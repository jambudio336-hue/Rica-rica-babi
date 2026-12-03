import {$,esc,toast} from './store.js';

let files={},cur=null;

export function extract(text){
  const fs={};
  const re=/```(\w+)?\n([\s\S]*?)```/g;let m,i=0;
  while((m=re.exec(text))){
    const body=m[2];
    const named=body.match(/^\s*(?:\/\/|#|<!--)\s*([\w./-]+\.[a-z0-9]{1,6})\s*(?:-->)?\s*\n/i);
    const name=named?named[1]:`file-${++i}.${ext(m[1])}`;
    fs[name]=named?body.slice(named[0].length):body;
  }
  return fs;
}
const ext=l=>({html:'html',javascript:'js',js:'js',css:'css',python:'py',py:'py',json:'json',bash:'sh',sh:'sh',typescript:'ts',jsx:'jsx',tsx:'tsx'}[l]||'txt');

export function open(text){
  const fs=extract(text);
  const keys=Object.keys(fs);
  if(!keys.length){toast('nggak ada blok kode di balasan itu');return}
  files=fs;cur=keys[0];
  const idx=keys.find(k=>/index\.html$|main\.html$/.test(k))||keys[0];
  cur=idx;
  renderTree(keys);
  $('#cvInfo').textContent=`${keys.length} file · ${keys.join(' · ').slice(0,90)}`;
  run();
  document.querySelector('.nav [data-sc="scCanvas"]').click();
}

function renderTree(keys){
  $('#cvCode').innerHTML=keys.map(k=>
    `<a href="#" data-f="${esc(k)}" style="color:${k===cur?'#ff6a6a':'#8d7679'};display:block;padding:3px 0">${esc(k)}</a>`).join('');
  $('#cvCode').querySelectorAll('[data-f]').forEach(a=>a.onclick=e=>{
    e.preventDefault();cur=a.dataset.f;renderTree(keys);run();
  });
}

function run(){
  const html=files['index.html']||files[cur];
  if(!html||!cur) return;
  if(/\.html?$/.test(cur)||files['index.html']){
    let doc=files['index.html']||'<!DOCTYPE html><html><body></body></html>';
    doc=doc.replace(/<link[^>]+href="([^"]+\.css)"[^>]*>/g,(m,p)=>{
      const k=Object.keys(files).find(f=>f.endsWith(p.replace('./','')));
      return k?`<style>${files[k]}</style>`:m;
    });
    doc=doc.replace(/<script[^>]+src="([^"]+\.js)"[^>]*><\/script>/g,(m,p)=>{
      const k=Object.keys(files).find(f=>f.endsWith(p.replace('./','')));
      return k?`<script>${files[k]}<\/script>`:m;
    });
    $('#cvFrame').srcdoc=doc;
    document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.dataset.pane==='prev'));
    document.querySelectorAll('.pane').forEach(p=>p.classList.toggle('on',p.id==='panePrev'));
  }else{
    showCode();
  }
}
function showCode(){
  $('#cvCode').textContent=files[cur]||'';
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.dataset.pane==='code'));
  document.querySelectorAll('.pane').forEach(p=>p.classList.toggle('on',p.id==='paneCode'));
}

export function init(){
  document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{
    document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',x===t));
    document.querySelectorAll('.pane').forEach(p=>p.classList.toggle('on',p.id==='pane'+t.dataset.pane.replace(/^\w/,c=>c.toUpperCase())));
    if(t.dataset.pane==='code')showCode();
  });
  $('#cvRun').onclick=run;
  $('#cvCopy').onclick=()=>{navigator.clipboard.writeText(files[cur]||'');toast('file disalin')};
  $('#cvZip').onclick=async()=>{
    if(!Object.keys(files).length)return toast('kosong');
    const {default:JSZip}=await import('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
    const z=new JSZip();
    Object.entries(files).forEach(([k,v])=>z.file(k,v));
    const b=await z.generateAsync({type:'blob'});
    const a=document.createElement('a');a.href=URL.createObjectURL(b);
    a.download='darkk1pl4y-artefak.zip';a.click();toast('zip dibuat');
  };
}

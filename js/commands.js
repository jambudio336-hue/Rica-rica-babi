import {$,S,cfg,toast,closeSheet} from './store.js';

const HELP=`/img <prompt> — buat gambar
/tts <teks> — suara + unduh
/pdf <judul>|<isi> — pdf
/news — intel pasar sekarang
/report — laporan kerentanan
/shell <cmd> — shell lokal
/scan <target> — brief OSINT
/model — pilih model
/clear — hapus thread
/save — backup cepat
/help — daftar ini`;

async function run(line){
  const [cmd,...rest]=line.slice(1).split(/\\s+/);
  const arg=line.slice(cmd.length+2).trim();
  const tools=await import('./tools.js');
  switch(cmd.toLowerCase()){
    case 'help':return toast(HELP,9000);
    case 'img':return tools.runPublic?.('img')??tools.init(), document.querySelector('[data-tool="img"]')?.click();
    case 'tts':document.querySelector('[data-tool="tts"]')?.click();return;
    case 'pdf':document.querySelector('[data-tool="pdf"]')?.click();return;
    case 'report':document.querySelector('[data-tool="report"]')?.click();return;
    case 'shell':document.querySelector('[data-tool="shell"]')?.click();return;
    case 'news':{
      const n=await import('./news.js');
      const b=await n.brief();
      const chat=await import('./chat.js');
      chat.send?.('/news');return;
    }
    case 'model':return $('#btnModel').click();
    case 'clear':S.set('thread',[]);return location.reload();
    case 'save':{
      const b=await import('./backup.js');return b.exportFile('cmd');
    }
    default:toast('command tidak dikenal: /'+cmd)
  }
}

export function init(){
  document.addEventListener('click',e=>{
    const b=e.target.closest('#btnSend');
    if(!b)return;
    const v=$('#input').value.trim();
    if(!v.startsWith('/'))return;
    e.stopPropagation();e.preventDefault();
    $('#input').value='';$('#input').style.height='auto';
    run(v);
  },true);
  addEventListener('keydown',e=>{
    if(e.key==='/'&&document.activeElement===$('#input')&&!$('#input').value)setTimeout(()=>toast(HELP,6000),50);
  });
}